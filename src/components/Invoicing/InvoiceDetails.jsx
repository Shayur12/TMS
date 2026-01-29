import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../../db/db';
import { postInvoice } from '../../services/financialService';
import { generateInvoicePDF, downloadPDF, printPDF } from '../../services/pdfService';

export default function InvoiceDetails() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [invoice, setInvoice] = useState(null);
    const [customer, setCustomer] = useState(null);
    const [shipment, setShipment] = useState(null);
    const [lines, setLines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        loadInvoice();
    }, [id]);

    async function loadInvoice() {
        try {
            const inv = await db.invoices.get(parseInt(id));
            if (!inv) return navigate('/invoices');
            setInvoice(inv);

            const cust = await db.customers.get(inv.customerId);
            setCustomer(cust);

            // Load shipment if linked
            if (inv.shipmentId) {
                const ship = await db.shipments.get(inv.shipmentId);
                setShipment(ship);
            }

            const invLines = await db.invoiceLines.where('invoiceId').equals(inv.id).toArray();
            setLines(invLines);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    async function handleFinalize() {
        if (!window.confirm("Are you sure you want to finalize this invoice? It will be locked for editing.")) return;
        try {
            await db.invoices.update(invoice.id, { status: 'Finalized' });
            loadInvoice();
        } catch (e) {
            alert("Error finalizing invoice");
        }
    }

    async function handlePost() {
        if (!window.confirm("Are you sure you want to POST this invoice? This will create immutable accounting entries.")) return;
        setProcessing(true);
        try {
            const result = await postInvoice(invoice.id, 1); // User ID hardcoded for now
            alert(`Invoice Posted Successfully! Journal Entry: ${result.journalNumber}`);
            loadInvoice();
        } catch (e) {
            console.error(e);
            alert(`Error posting invoice: ${e.message}`);
        } finally {
            setProcessing(false);
        }
    }

    async function handleDownloadPDF() {
        try {
            const doc = await generateInvoicePDF(invoice.id);
            downloadPDF(doc, `Invoice_${invoice.invoiceNumber}.pdf`);
        } catch (e) {
            console.error(e);
            alert("Error generating PDF");
        }
    }

    async function handlePrintPDF() {
        try {
            const doc = await generateInvoicePDF(invoice.id);
            printPDF(doc);
        } catch (e) {
            console.error(e);
            alert("Error printing PDF");
        }
    }

    if (loading || !invoice) return <div className="p-6">Loading Invoice...</div>;

    const isDraft = invoice.status === 'Draft';
    const isFinalized = invoice.status === 'Finalized';
    const isPosted = invoice.status === 'Posted';

    return (
        <div className="container pb-12">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2 text-sm text-secondary mb-1">
                    <span className="cursor-pointer hover:text-primary" onClick={() => navigate('/invoices')}>Invoices</span>
                    <span>/</span>
                    <span>{invoice.invoiceNumber}</span>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2">
                    <div className="card mb-6">
                        <div className="card-header flex justify-between items-start">
                            <div>
                                <h1 className="text-2xl font-bold mb-1">Invoice {invoice.invoiceNumber}</h1>
                                <div className="flex gap-2">
                                    <span className={`badge ${isPosted ? 'badge-success' :
                                        invoice.status === 'Finalized' ? 'badge-info' : 'badge-secondary'
                                        }`}>
                                        {invoice.status}
                                    </span>
                                    {isPosted && <span className="badge badge-primary">Journal: {invoice.journalEntryId}</span>}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-sm text-secondary">Due Date</div>
                                <div className="font-medium">{new Date(invoice.dueDate).toLocaleDateString()}</div>
                            </div>
                        </div>
                        <div className="card-body border-b border-color-border">
                            <div className="grid grid-cols-2 gap-8">
                                <div>
                                    <h4 className="text-xs uppercase text-secondary font-bold mb-2">Bill To</h4>
                                    <p className="font-medium mb-0">{customer?.customerName}</p>
                                    <p className="text-sm text-secondary whitespace-pre-wrap">{customer?.address}</p>
                                    <p className="text-sm text-secondary mt-1">{customer?.email}</p>
                                </div>
                                <div className="text-right">
                                    <h4 className="text-xs uppercase text-secondary font-bold mb-2">Invoice Details</h4>
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                                        <span className="text-secondary">Date:</span>
                                        <span>{new Date(invoice.invoiceDate).toLocaleDateString()}</span>
                                        <span className="text-secondary">Reference:</span>
                                        <span>{shipment ? shipment.shipmentNumber : '-'}</span>
                                        {shipment && (
                                            <>
                                                <span className="text-secondary">Route:</span>
                                                <span>{shipment.origin} → {shipment.destination}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="table-container rounded-none border-x-0 border-b-0">
                            <table className="table">
                                <thead className="bg-bg-tertiary">
                                    <tr>
                                        <th>Description</th>
                                        <th className="text-center">Qty</th>
                                        <th className="text-right">Rate</th>
                                        <th className="text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {lines.map((line, idx) => (
                                        <tr key={idx}>
                                            <td>
                                                <div className="font-medium">{line.description}</div>
                                                {/* <div className="text-xs text-secondary">Charge Code: {line.chargeCodeId}</div> */}
                                            </td>
                                            <td className="text-center">{line.quantity}</td>
                                            <td className="text-right">{line.rate.toFixed(2)}</td>
                                            <td className="text-right">{line.amount.toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="card-footer bg-white dark:bg-bg-primary">
                            <div className="flex justify-end">
                                <div className="w-1/2">
                                    <div className="flex justify-between py-2 border-b border-color-border">
                                        <span className="text-secondary">Subtotal</span>
                                        <span>R {(invoice.totalAmount - (invoice.totalAmount * 0.15 / 1.15)).toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between py-2 border-b border-color-border">
                                        <span className="text-secondary">VAT</span>
                                        <span>R {(invoice.totalAmount * 0.15 / 1.15).toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between py-2 text-lg font-bold">
                                        <span>Total</span>
                                        <span>R {invoice.totalAmount.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-6">
                    <div className="card p-6">
                        <h3 className="mb-4">Actions</h3>
                        <div className="flex flex-col gap-3">
                            {isDraft && (
                                <>
                                    <button className="btn btn-primary" onClick={() => navigate(`/invoices/${id}/edit`)}>
                                        Edit Invoice
                                    </button>
                                    <button className="btn btn-info" onClick={handleFinalize}>
                                        Finalize Invoice
                                    </button>
                                </>
                            )}

                            {isFinalized && (
                                <button
                                    className="btn btn-success"
                                    onClick={handlePost}
                                    disabled={processing}
                                >
                                    {processing ? 'Posting...' : 'Post to Ledger'}
                                </button>
                            )}

                            <button className="btn btn-secondary" onClick={handleDownloadPDF}>
                                Download PDF
                            </button>
                            <button className="btn btn-secondary" onClick={handlePrintPDF}>
                                Print
                            </button>

                            {isPosted && (
                                <button className="btn btn-ghost text-danger border-danger" onClick={() => navigate('/credit-notes/new', { state: { invoiceId: invoice.id } })}>
                                    Issue Credit Note
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Audit Trail or Related Info could go here */}
                    {/* <div className="card p-6">
                    <h3>History</h3>
                    <p className="text-sm text-secondary">Created on {new Date(invoice.createdAt).toLocaleDateString()}</p>
                </div> */}
                </div>
            </div>
        </div>
    );
}
