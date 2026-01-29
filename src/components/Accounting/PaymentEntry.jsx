import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, getNextSequenceNumber } from '../../db/db';
import { postPayment, getCustomerBalance } from '../../services/financialService';

export default function PaymentEntry() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState([]);
    const [openInvoices, setOpenInvoices] = useState([]);

    const [formData, setFormData] = useState({
        paymentNumber: '',
        customerId: '',
        paymentDate: new Date().toISOString().split('T')[0],
        amount: 0,
        paymentMethod: 'EFT',
        reference: '',
        notes: ''
    });

    // Allocations: { invoiceId: amount }
    const [allocations, setAllocations] = useState({});

    useEffect(() => {
        loadLookups();
        initializeForm();
    }, []);

    useEffect(() => {
        if (formData.customerId) {
            loadOpenInvoices(formData.customerId);
        } else {
            setOpenInvoices([]);
            setAllocations({});
        }
    }, [formData.customerId]);

    async function initializeForm() {
        const nextNum = await getNextSequenceNumber('payment');
        setFormData(prev => ({ ...prev, paymentNumber: nextNum }));
    }

    async function loadLookups() {
        const custs = await db.customers.where('isActive').equals(true).toArray();
        setCustomers(custs);
    }

    async function loadOpenInvoices(customerId) {
        // Find Posted invoices that are not fully paid
        const postedInvoices = await db.invoices
            .where('customerId').equals(parseInt(customerId))
            .filter(i => i.isPosted === true && i.status !== 'Paid')
            .toArray();

        // Calculate outstanding balance for each
        const invoicesWithBalance = [];

        for (const inv of postedInvoices) {
            // Get existing payments
            const payments = await db.paymentAllocations.where('invoiceId').equals(inv.id).toArray();
            const paidAmount = payments.reduce((sum, p) => sum + p.amount, 0);

            // Get existing credit notes
            const credits = await db.creditNotes.where('invoiceId').equals(inv.id)
                .filter(cn => cn.isPosted === true).toArray();
            const creditedAmount = credits.reduce((sum, cn) => sum + cn.totalAmount, 0);

            const outstanding = inv.totalAmount - paidAmount - creditedAmount;

            if (outstanding > 0.01) { // Floating point tolerance
                invoicesWithBalance.push({
                    ...inv,
                    outstanding
                });
            }
        }

        setOpenInvoices(invoicesWithBalance);
    }

    function handleAutoAllocate() {
        let remaining = parseFloat(formData.amount);
        const newAllocations = {};

        // Sort by due date (oldest first)
        const sortedInvoices = [...openInvoices].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

        for (const inv of sortedInvoices) {
            if (remaining <= 0) break;

            const allocate = Math.min(remaining, inv.outstanding);
            newAllocations[inv.id] = allocate;
            remaining -= allocate;
        }

        setAllocations(newAllocations);
    }

    function handleAllocationChange(invoiceId, amount) {
        setAllocations(prev => ({
            ...prev,
            [invoiceId]: parseFloat(amount)
        }));
    }

    const totalAllocated = Object.values(allocations).reduce((sum, val) => sum + (val || 0), 0);
    const unallocated = formData.amount - totalAllocated;

    async function handleSubmit(e) {
        e.preventDefault();

        if (Math.abs(unallocated) > 0.01) {
            alert(`Please fully allocate the payment amount. Unallocated: ${unallocated.toFixed(2)}`);
            return;
        }

        setLoading(true);
        try {
            // 1. Create Payment Record
            const paymentId = await db.payments.add({
                ...formData,
                customerId: parseInt(formData.customerId),
                amount: parseFloat(formData.amount),
                createdAt: new Date().toISOString(),
                isPosted: false
            });

            // 2. Prepare allocations array
            const allocationList = Object.entries(allocations)
                .filter(([_, amount]) => amount > 0)
                .map(([invId, amount]) => ({
                    invoiceId: parseInt(invId),
                    amount: amount
                }));

            // 3. Post Payment (Financial Service handles Journal + Allocations + Status updates)
            const result = await postPayment(paymentId, allocationList, 1);

            // 4. Update Invoice Statuses (if fully paid)
            for (const alloc of allocationList) {
                const inv = openInvoices.find(i => i.id === alloc.invoiceId);
                if (Math.abs(inv.outstanding - alloc.amount) < 0.01) {
                    await db.invoices.update(inv.id, { status: 'Paid' });
                }
            }

            alert(`Payment Posted Successfully! Journal: ${result.journalNumber}`);

            // Reset form
            setFormData({
                paymentNumber: '',
                customerId: '',
                paymentDate: new Date().toISOString().split('T')[0],
                amount: 0,
                paymentMethod: 'EFT',
                reference: '',
                notes: ''
            });
            setAllocations({});
            setOpenInvoices([]);
            initializeForm();

        } catch (err) {
            console.error(err);
            alert(`Error posting payment: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="container pb-12">
            <h1>Receive Payment</h1>
            <p className="mb-6">Record customer payment and allocate to invoices</p>

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-3 gap-6">
                    {/* Payment Header */}
                    <div className="card p-6 col-span-1 h-fit">
                        <h3 className="mb-4">Payment Details</h3>
                        <div className="flex flex-col gap-4">
                            <div>
                                <label className="form-label">Payment Number</label>
                                <input type="text" className="form-input" value={formData.paymentNumber} disabled />
                            </div>
                            <div>
                                <label className="form-label form-label-required">Customer</label>
                                <select
                                    className="form-select"
                                    value={formData.customerId}
                                    onChange={e => setFormData({ ...formData, customerId: e.target.value })}
                                    required
                                >
                                    <option value="">Select Customer</option>
                                    {customers.map(c => (
                                        <option key={c.id} value={c.id}>{c.customerName}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="form-label form-label-required">Date</label>
                                <input
                                    type="date"
                                    className="form-input"
                                    value={formData.paymentDate}
                                    onChange={e => setFormData({ ...formData, paymentDate: e.target.value })}
                                    required
                                />
                            </div>
                            <div>
                                <label className="form-label form-label-required">Amount</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-2.5 text-secondary">R</span>
                                    <input
                                        type="number"
                                        className="form-input pl-8 font-bold text-lg"
                                        value={formData.amount}
                                        onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                                        min="0.01" step="0.01"
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="form-label">Method</label>
                                <select
                                    className="form-select"
                                    value={formData.paymentMethod}
                                    onChange={e => setFormData({ ...formData, paymentMethod: e.target.value })}
                                >
                                    <option>EFT</option>
                                    <option>Credit Card</option>
                                    <option>Cash</option>
                                    <option>Cheque</option>
                                </select>
                            </div>
                            <div>
                                <label className="form-label">Reference</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.reference}
                                    onChange={e => setFormData({ ...formData, reference: e.target.value })}
                                    placeholder="Bank Ref / Cheque #"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Allocation Section */}
                    <div className="card p-6 col-span-2">
                        <div className="flex justify-between items-center mb-4">
                            <h3>Allocate to Invoices</h3>
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={handleAutoAllocate}
                                disabled={formData.amount <= 0 || openInvoices.length === 0}
                            >
                                Auto Allocate (Oldest First)
                            </button>
                        </div>

                        {openInvoices.length === 0 ? (
                            <div className="text-secondary text-center py-8 bg-bg-tertiary rounded">
                                {formData.customerId ? 'No outstanding invoices for this customer.' : 'Select a customer to view invoices.'}
                            </div>
                        ) : (
                            <div className="table-container max-h-[500px] overflow-y-auto">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>Invoice</th>
                                            <th>Due Date</th>
                                            <th className="text-right">Total</th>
                                            <th className="text-right">Outstanding</th>
                                            <th className="text-right w-32">Allocate</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {openInvoices.map(inv => (
                                            <tr key={inv.id}>
                                                <td>{inv.invoiceNumber}</td>
                                                <td>{new Date(inv.dueDate).toLocaleDateString()}</td>
                                                <td className="text-right">{inv.totalAmount.toFixed(2)}</td>
                                                <td className="text-right font-medium">{inv.outstanding.toFixed(2)}</td>
                                                <td className="text-right">
                                                    <input
                                                        type="number"
                                                        className="form-input py-1 px-2 text-right h-8"
                                                        value={allocations[inv.id] || ''}
                                                        onChange={e => handleAllocationChange(inv.id, e.target.value)}
                                                        max={inv.outstanding}
                                                        min="0"
                                                        step="0.01"
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div className="mt-6 pt-4 border-t border-color-border">
                            <div className="flex justify-between items-center text-sm mb-2">
                                <span>Payment Amount:</span>
                                <span className="font-bold">R {formData.amount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm mb-2">
                                <span>Allocated:</span>
                                <span className={`font-bold ${totalAllocated > formData.amount ? 'text-danger' : 'text-success'}`}>
                                    R {totalAllocated.toFixed(2)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center text-lg font-bold">
                                <span>Remaining:</span>
                                <span className={unallocated !== 0 ? 'text-warning' : 'text-secondary'}>
                                    R {unallocated.toFixed(2)}
                                </span>
                            </div>

                            <div className="mt-6 flex justify-end gap-3">
                                <button type="submit" className="btn btn-primary" disabled={loading || Math.abs(unallocated) > 0.01}>
                                    {loading ? 'Posting...' : 'Post Payment'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}
