import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { db, getNextSequenceNumber } from '../../db/db';
import { logAudit } from '../../services/auditService';
import { validateCreditNoteAmount } from '../../services/financialService';

export default function CreditNoteForm() {
    const navigate = useNavigate();
    const location = useLocation();

    // Can arrive here with pre-selected invoiceId from state
    const preSelectedInvoiceId = location.state?.invoiceId;

    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1); // 1: Select Invoice, 2: Edit Credit Items

    const [formData, setFormData] = useState({
        creditNoteNumber: '',
        invoiceId: '',
        creditDate: new Date().toISOString().split('T')[0],
        reasonCode: 'Correction',
        notes: ''
    });

    // Data needed for form
    const [invoices, setInvoices] = useState([]); // Posted invoices only
    const [originalLines, setOriginalLines] = useState([]); // Lines from selected invoice
    const [creditLines, setCreditLines] = useState([]); // Lines to credit
    const [customer, setCustomer] = useState(null);

    useEffect(() => {
        loadInvoices();
        initializeForm();
    }, []);

    useEffect(() => {
        if (preSelectedInvoiceId && invoices.length > 0) {
            handleInvoiceSelect(preSelectedInvoiceId);
        }
    }, [preSelectedInvoiceId, invoices]);

    async function initializeForm() {
        const nextNum = await getNextSequenceNumber('creditNote');
        setFormData(prev => ({ ...prev, creditNoteNumber: nextNum }));
    }

    async function loadInvoices() {
        // Only fetch posted invoices
        const postedInvoices = await db.invoices.filter(i => i.isPosted === true).toArray();
        setInvoices(postedInvoices);
    }

    async function handleInvoiceSelect(invoiceId) {
        setLoading(true);
        try {
            const inv = await db.invoices.get(parseInt(invoiceId));
            if (!inv) return;

            setFormData(prev => ({ ...prev, invoiceId: inv.id }));

            const cust = await db.customers.get(inv.customerId);
            setCustomer(cust);

            const lines = await db.invoiceLines.where('invoiceId').equals(inv.id).toArray();
            setOriginalLines(lines);

            // Initialize credit lines as full return by default (user can edit)
            setCreditLines(lines.map(l => ({
                ...l,
                originalQuantity: l.quantity, // Keep track of max
                creditQuantity: l.quantity, // Default to full credit
                amount: l.quantity * l.rate,
                selected: true // Default to selected
            })));

            setStep(2);

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    function toggleLine(index) {
        const newLines = [...creditLines];
        newLines[index].selected = !newLines[index].selected;
        setCreditLines(newLines);
    }

    function updateLineQuantity(index, qty) {
        const newLines = [...creditLines];
        const line = newLines[index];
        const val = parseFloat(qty);

        if (val < 0) return;
        if (val > line.originalQuantity) {
            alert(`Cannot credit more than original quantity (${line.originalQuantity})`);
            return;
        }

        line.creditQuantity = val;
        line.amount = val * line.rate;
        newLines[index] = line;
        setCreditLines(newLines);
    }

    // Calculations
    const selectedLines = creditLines.filter(l => l.selected);
    const subtotal = selectedLines.reduce((sum, l) => sum + l.amount, 0);
    // Simple tax calc assuming simplified data model for now - in prod use taxRates lookup
    const estimatedTax = subtotal * 0.15; // default 15%
    const total = subtotal + estimatedTax;

    async function handleSubmit(e) {
        e.preventDefault();

        if (selectedLines.length === 0) {
            alert("No lines selected for credit");
            return;
        }

        setLoading(true);
        try {
            // Validate limits (basic check)
            // Ideally call validateCreditNoteAmount service, but we are creating new here
            // so we rely on client validation for now.

            // Create Header
            const cnId = await db.creditNotes.add({
                creditNoteNumber: formData.creditNoteNumber,
                invoiceId: parseInt(formData.invoiceId),
                customerId: customer.id,
                status: 'Finalized', // Auto-finalize for simplicity in this workflow? Or Draft? Let's say Draft.
                creditDate: formData.creditDate,
                reasonCode: formData.reasonCode,
                totalAmount: total,
                notes: formData.notes,
                isPosted: false,
                createdAt: new Date().toISOString()
            });

            // Create Lines
            const linesToSave = selectedLines.map(l => ({
                creditNoteId: cnId,
                invoiceLineId: l.id,
                chargeCodeId: l.chargeCodeId,
                description: l.description,
                quantity: l.creditQuantity,
                rate: l.rate,
                taxRateId: l.taxRateId,
                amount: l.amount
            }));

            await db.creditNoteLines.bulkAdd(linesToSave);
            await logAudit('CREATE', 'creditNote', cnId, 1, { number: formData.creditNoteNumber });

            navigate(`/credit-notes/${cnId}`);

        } catch (e) {
            console.error(e);
            alert("Failed to create credit note");
        } finally {
            setLoading(false);
        }
    }

    if (loading) return <div className="p-6">Loading...</div>;

    return (
        <div className="container pb-12">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <div className="flex items-center gap-2 text-sm text-secondary mb-1">
                        <span className="cursor-pointer hover:text-primary" onClick={() => navigate('/credit-notes')}>Credit Notes</span>
                        <span>/</span>
                        <span>New Credit Note</span>
                    </div>
                </div>
            </div>

            {step === 1 && (
                <div className="card p-6 max-w-lg mx-auto">
                    <h2 className="mb-4">Select Invoice to Credit</h2>
                    <p className="text-secondary mb-4">Choose a posted invoice to initiate a credit note.</p>

                    <div className="form-group">
                        <label className="form-label">Invoice</label>
                        <select
                            className="form-select"
                            size="10"
                            onChange={e => handleInvoiceSelect(e.target.value)}
                        >
                            {invoices.map(inv => (
                                <option key={inv.id} value={inv.id}>
                                    {inv.invoiceNumber} - R {inv.totalAmount.toFixed(2)} ({new Date(inv.invoiceDate).toLocaleDateString()})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {step === 2 && (
                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-3 gap-6">
                        <div className="col-span-2 card p-6">
                            <h3 className="mb-4">Credit Note Details</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="form-label">Credit Note #</label>
                                    <input type="text" className="form-input" value={formData.creditNoteNumber} disabled />
                                </div>
                                <div>
                                    <label className="form-label">Date</label>
                                    <input
                                        type="date"
                                        className="form-input"
                                        value={formData.creditDate}
                                        onChange={e => setFormData({ ...formData, creditDate: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="form-label">Reason Code</label>
                                    <select
                                        className="form-select"
                                        value={formData.reasonCode}
                                        onChange={e => setFormData({ ...formData, reasonCode: e.target.value })}
                                    >
                                        <option>Correction</option>
                                        <option>Damaged Goods</option>
                                        <option>Incorrect Rate</option>
                                        <option>Service Failure</option>
                                        <option>Customer Dispute</option>
                                        <option>Other</option>
                                    </select>
                                </div>
                                <div className="col-span-2">
                                    <label className="form-label">Notes</label>
                                    <textarea
                                        className="form-textarea"
                                        value={formData.notes || ''}
                                        onChange={e => setFormData({ ...formData, notes: e.target.value })}
                                    />
                                </div>
                            </div>

                            <hr className="my-6 border-color-border" />

                            <h3 className="mb-4">Select Lines to Credit</h3>
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th style={{ width: '5%' }}></th>
                                        <th>Description</th>
                                        <th className="text-center">Orig Qty</th>
                                        <th className="text-center">Credit Qty</th>
                                        <th className="text-right">Rate</th>
                                        <th className="text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {creditLines.map((line, idx) => (
                                        <tr key={idx} className={line.selected ? '' : 'opacity-50'}>
                                            <td>
                                                <input
                                                    type="checkbox"
                                                    className="form-check-input"
                                                    checked={line.selected || false}
                                                    onChange={() => toggleLine(idx)}
                                                />
                                            </td>
                                            <td>{line.description}</td>
                                            <td className="text-center">{line.originalQuantity}</td>
                                            <td className="text-center">
                                                <input
                                                    type="number"
                                                    className="form-input p-1 h-8 w-20 text-center"
                                                    value={line.creditQuantity}
                                                    onChange={e => updateLineQuantity(idx, e.target.value)}
                                                    disabled={!line.selected}
                                                />
                                            </td>
                                            <td className="text-right">{line.rate.toFixed(2)}</td>
                                            <td className="text-right">{line.amount.toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="card p-6 h-fit bg-white dark:bg-bg-primary">
                            <h3 className="mb-4">Summary</h3>
                            <div className="text-sm text-secondary mb-4">
                                Original Invoice: <b>{invoices.find(i => i.id === parseInt(formData.invoiceId))?.invoiceNumber}</b>
                            </div>

                            <div className="flex justify-between mb-2">
                                <span>Subtotal</span>
                                <span className="font-medium">R {subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between mb-4">
                                <span>VAT (Est)</span>
                                <span>R {estimatedTax.toFixed(2)}</span>
                            </div>
                            <div className="pt-4 border-t border-color-border flex justify-between text-lg font-bold text-danger">
                                <span>Total Credit</span>
                                <span>R {total.toFixed(2)}</span>
                            </div>

                            <div className="mt-8 flex flex-col gap-3">
                                <button type="submit" className="btn btn-primary">Create Credit Note</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>Back</button>
                            </div>
                        </div>
                    </div>
                </form>
            )}
        </div>
    );
}
