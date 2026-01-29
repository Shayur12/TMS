import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db, getNextSequenceNumber } from '../../db/db';
import { logAudit } from '../../services/auditService';
import SearchableSelectModal from '../Common/SearchableSelectModal';

export default function InvoiceForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = !!id;
    const [loading, setLoading] = useState(false);
    const [dataLoaded, setDataLoaded] = useState(false);
    const [errors, setErrors] = useState({});

    const [formData, setFormData] = useState({
        invoiceNumber: '',
        customerId: '',
        shipmentId: '',
        invoiceDate: new Date().toISOString().split('T')[0],
        dueDate: '',
        status: 'Draft',
        notes: ''
    });

    const [lines, setLines] = useState([]);

    // Lookups
    const [customers, setCustomers] = useState([]);
    const [chargeCodes, setChargeCodes] = useState([]);
    const [taxRates, setTaxRates] = useState([]);
    const [shipments, setShipments] = useState([]);

    // Modal state
    const [showShipmentModal, setShowShipmentModal] = useState(false);
    const [showCustomerModal, setShowCustomerModal] = useState(false);

    useEffect(() => {
        loadLookups();
    }, []);

    useEffect(() => {
        if (dataLoaded) {
            if (isEditMode) {
                loadInvoice();
            } else {
                initializeNewInvoice();
            }
        }
    }, [id, dataLoaded]);

    async function loadLookups() {
        try {
            const allCustomers = await db.customers.toArray();
            setCustomers(allCustomers.filter(c => c.isActive !== false));

            const allChargeCodes = await db.chargeCodes.toArray();
            setChargeCodes(allChargeCodes.filter(cc => cc.isActive !== false));

            const allTaxRates = await db.taxRates.toArray();
            setTaxRates(allTaxRates.filter(tr => tr.isActive !== false));

            // Load all shipments for linking
            const allShipments = await db.shipments.toArray();
            setShipments(allShipments);

            setDataLoaded(true);
        } catch (error) {
            console.error("Error loading lookups:", error);
            setDataLoaded(true);
        }
    }

    async function initializeNewInvoice() {
        const nextNum = await getNextSequenceNumber('invoice');
        setFormData(prev => ({
            ...prev,
            invoiceNumber: nextNum,
            // Default due date 30 days from now
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }));
    }

    async function loadInvoice() {
        try {
            const inv = await db.invoices.get(parseInt(id));
            if (!inv) return navigate('/invoices');

            if (inv.isPosted) {
                alert("Posted invoices cannot be edited.");
                return navigate(`/invoices/${id}`);
            }

            setFormData(inv);
            const invLines = await db.invoiceLines.where('invoiceId').equals(inv.id).toArray();
            setLines(invLines);
        } catch (e) {
            console.error(e);
        }
    }

    function addLine() {
        setLines([...lines, {
            id: Date.now(), // temporary ID
            chargeCodeId: '',
            description: '',
            quantity: 1,
            rate: 0,
            taxRateId: taxRates.length > 0 ? taxRates.find(t => t.rate === 15)?.id || taxRates[0].id : '',
            amount: 0
        }]);
    }

    function removeLine(index) {
        const newLines = [...lines];
        newLines.splice(index, 1);
        setLines(newLines);
    }

    function updateLine(index, field, value) {
        const newLines = [...lines];
        const line = { ...newLines[index], [field]: value };

        // Auto-fill description/rate if charge code changes
        if (field === 'chargeCodeId') {
            const code = chargeCodes.find(c => c.id === parseInt(value));
            if (code) {
                line.description = code.description;
                line.rate = code.defaultRate;
                // Default to Standard VAT (usually first or specific code search)
                const vat = taxRates.find(t => t.rate === 15);
                if (vat) line.taxRateId = vat.id;
            }
        }

        // Recalculate line total
        if (['quantity', 'rate'].includes(field) || field === 'chargeCodeId') {
            line.amount = line.quantity * line.rate;
        }

        newLines[index] = line;
        setLines(newLines);
    }

    // Get selected shipment and customer details
    const selectedShipment = shipments.find(s => s.id === parseInt(formData.shipmentId));
    const selectedCustomer = customers.find(c => c.id === parseInt(formData.customerId));

    // Calculations
    const subtotal = lines.reduce((sum, line) => sum + (line.quantity * line.rate), 0);
    const totalTax = lines.reduce((sum, line) => {
        const tax = taxRates.find(t => t.id === parseInt(line.taxRateId));
        const rate = tax ? tax.rate : 0;
        return sum + ((line.quantity * line.rate) * rate / 100);
    }, 0);
    const grandTotal = subtotal + totalTax;

    function validateForm() {
        const newErrors = {};

        if (!formData.customerId) {
            newErrors.customerId = 'Customer is required';
        }
        if (!formData.invoiceDate) {
            newErrors.invoiceDate = 'Invoice Date is required';
        }
        if (!formData.dueDate) {
            newErrors.dueDate = 'Due Date is required';
        }
        if (lines.length === 0) {
            newErrors.lines = 'At least one line item is required';
        } else {
            // Check each line has required fields
            lines.forEach((line, idx) => {
                if (!line.chargeCodeId) {
                    newErrors[`line_${idx}_chargeCode`] = 'Charge code required';
                }
            });
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();

        if (!validateForm()) {
            alert('Please fill in all required fields and add at least one line item.');
            return;
        }

        setLoading(true);

        try {
            const invoiceData = {
                ...formData,
                customerId: parseInt(formData.customerId),
                shipmentId: formData.shipmentId ? parseInt(formData.shipmentId) : null,
                totalAmount: grandTotal,
                updatedAt: new Date().toISOString()
            };

            let invoiceId = isEditMode ? parseInt(id) : null;

            if (isEditMode) {
                await db.invoices.update(invoiceId, invoiceData);
                // Delete existing lines to replace
                const existingLines = await db.invoiceLines.where('invoiceId').equals(invoiceId).primaryKeys();
                await db.invoiceLines.bulkDelete(existingLines);
                await logAudit('UPDATE', 'invoice', invoiceId, 1, { invoiceNumber: formData.invoiceNumber });
            } else {
                invoiceId = await db.invoices.add({
                    ...invoiceData,
                    createdAt: new Date().toISOString(),
                    isPosted: false
                });
                await logAudit('CREATE', 'invoice', invoiceId, 1, { invoiceNumber: formData.invoiceNumber });
            }

            // Save lines
            const linesToSave = lines.map(l => ({
                invoiceId,
                chargeCodeId: parseInt(l.chargeCodeId),
                description: l.description,
                quantity: parseFloat(l.quantity),
                rate: parseFloat(l.rate),
                taxRateId: parseInt(l.taxRateId) || null,
                amount: parseFloat(l.quantity) * parseFloat(l.rate)
            }));

            if (linesToSave.length > 0) await db.invoiceLines.bulkAdd(linesToSave);

            navigate(`/invoices/${invoiceId}`);
        } catch (e) {
            console.error("Error saving invoice", e);
            alert("Failed to save invoice");
        } finally {
            setLoading(false);
        }
    }

    function handleSelectShipment(shipment) {
        setFormData(prev => ({
            ...prev,
            shipmentId: shipment.id,
            // Auto-set customer from shipment if not already set
            customerId: prev.customerId || shipment.customerId
        }));
        setErrors(prev => ({ ...prev, shipmentId: null }));
        setShowShipmentModal(false);
    }

    function handleSelectCustomer(customer) {
        setFormData(prev => ({
            ...prev,
            customerId: customer.id
        }));
        setErrors(prev => ({ ...prev, customerId: null }));
        setShowCustomerModal(false);
    }

    if (!dataLoaded) return <div className="p-6">Loading...</div>;

    return (
        <div className="container pb-12">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2 text-sm text-secondary mb-1">
                    <span className="cursor-pointer hover:text-primary" onClick={() => navigate('/invoices')}>Invoices</span>
                    <span>/</span>
                    <span>{isEditMode ? formData.invoiceNumber : 'New Invoice'}</span>
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-3 gap-6">
                    {/* Header Section */}
                    <div className="col-span-2 card p-6">
                        <h3 className="mb-4">Invoice Details</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="form-label">Invoice Number</label>
                                <input type="text" className="form-input" value={formData.invoiceNumber} disabled />
                            </div>
                            <div>
                                <label className="form-label form-label-required">Customer</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        className={`form-input bg-bg-tertiary cursor-pointer ${errors.customerId ? 'border-danger' : ''}`}
                                        value={selectedCustomer?.customerName || ''}
                                        readOnly
                                        onClick={() => setShowCustomerModal(true)}
                                        placeholder="Click to select customer"
                                    />
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCustomerModal(true)}>
                                        🔍
                                    </button>
                                </div>
                                {errors.customerId && <span className="text-danger text-sm">{errors.customerId}</span>}
                                <div className="text-xs text-secondary mt-1">{customers.length} customer(s) available</div>
                            </div>
                            <div>
                                <label className="form-label">Linked Shipment (Optional)</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        className="form-input bg-bg-tertiary cursor-pointer"
                                        value={selectedShipment ? selectedShipment.shipmentNumber : ''}
                                        readOnly
                                        onClick={() => setShowShipmentModal(true)}
                                        placeholder="Click to select shipment"
                                    />
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowShipmentModal(true)}>
                                        🔍
                                    </button>
                                    {formData.shipmentId && (
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-sm text-danger"
                                            onClick={() => setFormData({ ...formData, shipmentId: '' })}
                                        >
                                            ✕
                                        </button>
                                    )}
                                </div>
                                <div className="text-xs text-secondary mt-1">{shipments.length} shipment(s) available</div>
                            </div>
                            <div>
                                <label className="form-label form-label-required">Invoice Date</label>
                                <input
                                    type="date"
                                    className={`form-input ${errors.invoiceDate ? 'border-danger' : ''}`}
                                    value={formData.invoiceDate}
                                    onChange={e => {
                                        setFormData({ ...formData, invoiceDate: e.target.value });
                                        setErrors(prev => ({ ...prev, invoiceDate: null }));
                                    }}
                                />
                                {errors.invoiceDate && <span className="text-danger text-sm">{errors.invoiceDate}</span>}
                            </div>
                            <div>
                                <label className="form-label form-label-required">Due Date</label>
                                <input
                                    type="date"
                                    className={`form-input ${errors.dueDate ? 'border-danger' : ''}`}
                                    value={formData.dueDate}
                                    onChange={e => {
                                        setFormData({ ...formData, dueDate: e.target.value });
                                        setErrors(prev => ({ ...prev, dueDate: null }));
                                    }}
                                />
                                {errors.dueDate && <span className="text-danger text-sm">{errors.dueDate}</span>}
                            </div>
                        </div>
                    </div>

                    {/* Summary Sidebar */}
                    <div className="card p-6 h-fit">
                        <h3 className="mb-4">Summary</h3>
                        <div className="flex justify-between mb-2 text-sm">
                            <span className="text-secondary">Subtotal</span>
                            <span>R {subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between mb-4 text-sm">
                            <span className="text-secondary">VAT</span>
                            <span>R {totalTax.toFixed(2)}</span>
                        </div>
                        <div className="border-t border-color-border pt-4 flex justify-between font-bold text-lg">
                            <span>Total</span>
                            <span className="text-primary">R {grandTotal.toFixed(2)}</span>
                        </div>

                        <div className="mt-8 flex flex-col gap-3">
                            <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                                {loading ? 'Saving...' : 'Save Draft'}
                            </button>
                            <button type="button" className="btn btn-secondary w-full" onClick={() => navigate('/invoices')}>
                                Cancel
                            </button>
                        </div>
                    </div>

                    {/* Line Items Section */}
                    <div className="col-span-3 card p-6">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <h3>Line Items</h3>
                                {errors.lines && <span className="text-danger text-sm">{errors.lines}</span>}
                            </div>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={addLine}>
                                + Add Line
                            </button>
                        </div>

                        {chargeCodes.length === 0 && (
                            <div className="bg-warning-bg border border-warning text-warning p-4 rounded mb-4">
                                No charge codes available. Please add charge codes in Master Data → Charge Codes first.
                            </div>
                        )}

                        <table className="table">
                            <thead>
                                <tr>
                                    <th style={{ width: '20%' }}>Charge Type</th>
                                    <th style={{ width: '30%' }}>Description</th>
                                    <th style={{ width: '10%' }}>Qty</th>
                                    <th style={{ width: '15%' }}>Rate</th>
                                    <th style={{ width: '10%' }}>VAT</th>
                                    <th style={{ width: '10%' }} className="text-right">Amount</th>
                                    <th style={{ width: '5%' }}></th>
                                </tr>
                            </thead>
                            <tbody>
                                {lines.map((line, idx) => (
                                    <tr key={line.id || idx}>
                                        <td>
                                            <select
                                                className={`form-select ${errors[`line_${idx}_chargeCode`] ? 'border-danger' : ''}`}
                                                value={line.chargeCodeId}
                                                onChange={e => updateLine(idx, 'chargeCodeId', e.target.value)}
                                            >
                                                <option value="">Select...</option>
                                                {chargeCodes.map(c => (
                                                    <option key={c.id} value={c.id}>{c.code}</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td>
                                            <input
                                                type="text"
                                                className="form-input"
                                                value={line.description}
                                                onChange={e => updateLine(idx, 'description', e.target.value)}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                className="form-input"
                                                value={line.quantity}
                                                onChange={e => updateLine(idx, 'quantity', parseFloat(e.target.value) || 0)}
                                                min="0.01" step="0.01"
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                className="form-input"
                                                value={line.rate}
                                                onChange={e => updateLine(idx, 'rate', parseFloat(e.target.value) || 0)}
                                                step="0.01"
                                            />
                                        </td>
                                        <td>
                                            <select
                                                className="form-select"
                                                value={line.taxRateId}
                                                onChange={e => updateLine(idx, 'taxRateId', e.target.value)}
                                            >
                                                <option value="">No Tax</option>
                                                {taxRates.map(t => (
                                                    <option key={t.id} value={t.id}>{t.code} ({t.rate}%)</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="text-right">
                                            {(line.quantity * line.rate).toFixed(2)}
                                        </td>
                                        <td className="text-center">
                                            <button type="button" className="text-danger p-2 hover:bg-danger-bg rounded" onClick={() => removeLine(idx)}>
                                                ✕
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {lines.length === 0 && (
                            <div className="text-center p-8 text-secondary border border-dashed border-color-border mt-4 rounded">
                                No line items added. Click "+ Add Line" to start.
                            </div>
                        )}
                    </div>
                </div>
            </form>

            {/* Customer Selection Modal */}
            <SearchableSelectModal
                isOpen={showCustomerModal}
                onClose={() => setShowCustomerModal(false)}
                title="Select Customer"
                data={customers}
                columns={[
                    { header: 'Code', accessor: 'customerCode' },
                    { header: 'Name', accessor: 'customerName' },
                    { header: 'Email', accessor: 'email' }
                ]}
                onSelect={handleSelectCustomer}
            />

            {/* Shipment Selection Modal */}
            <SearchableSelectModal
                isOpen={showShipmentModal}
                onClose={() => setShowShipmentModal(false)}
                title="Select Shipment"
                data={shipments}
                columns={[
                    { header: 'Shipment #', accessor: 'shipmentNumber' },
                    { header: 'Origin', accessor: 'origin' },
                    { header: 'Destination', accessor: 'destination' },
                    { header: 'Status', accessor: 'status' }
                ]}
                onSelect={handleSelectShipment}
            />
        </div>
    );
}
