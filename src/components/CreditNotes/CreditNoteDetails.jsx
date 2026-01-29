import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../../db/db';
import { postCreditNote } from '../../services/financialService';
import { generateCreditNotePDF, downloadPDF, printPDF } from '../../services/pdfService';

export default function CreditNoteDetails() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [creditNote, setCreditNote] = useState(null);
    const [invoice, setInvoice] = useState(null);
    const [customer, setCustomer] = useState(null);
    const [lines, setLines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        loadData();
    }, [id]);

    async function loadData() {
        try {
            const cn = await db.creditNotes.get(parseInt(id));
            if (!cn) return navigate('/credit-notes');
            setCreditNote(cn);

            const inv = await db.invoices.get(cn.invoiceId);
            setInvoice(inv);

            const cust = await db.customers.get(cn.customerId);
            setCustomer(cust);

            const cnLines = await db.creditNoteLines.where('creditNoteId').equals(cn.id).toArray();
            setLines(cnLines);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    async function handleFinalize() {
        // Logic for finalizing (status change)
        // Already set to finalized on create in this simplified flow, but kept for consistency
        if (!window.confirm("Finalize credit note?")) return;
        await db.creditNotes.update(creditNote.id, { status: 'Finalized' });
        loadData();
    }

    async function handlePost() {
        if (!window.confirm("Post this credit note? This will REVERSE accounting entries.")) return;
        setProcessing(true);
        try {
            const result = await postCreditNote(creditNote.id, 1);
            alert(`Credit Note Posted! Reversal Journal: ${result.journalNumber}`);
            loadData();
        } catch (e) {
            console.error(e);
            alert(`Error posting credit note: ${e.message}`);
        } finally {
            setProcessing(false);
        }
    }

    async function handleDownloadPDF() {
        try {
            const doc = await generateCreditNotePDF(creditNote.id);
            downloadPDF(doc, `CreditNote_${creditNote.creditNoteNumber}.pdf`);
        } catch (e) {
            console.error(e);
            alert("Error generating PDF");
        }
    }

    if (loading || !creditNote) return <div className="p-6">Loading...</div>;

    const isPosted = creditNote.status === 'Posted';

    return (
        <div className="container pb-12">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2 text-sm text-secondary mb-1">
                    <span className="cursor-pointer hover:text-primary" onClick={() => navigate('/credit-notes')}>Credit Notes</span>
                    <span>/</span>
                    <span>{creditNote.creditNoteNumber}</span>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2">
                    <div className="card mb-6">
                        <div className="card-header flex justify-between items-start">
                            <div>
                                <h1 className="text-2xl font-bold mb-1 text-danger">Credit Note {creditNote.creditNoteNumber}</h1>
                                <div className="flex gap-2">
                                    <span className={`badge ${isPosted ? 'badge-success' : 'badge-secondary'
                                        }`}>
                                        {creditNote.status}
                                    </span>
                                    {isPosted && <span className="badge badge-primary">Journal: {creditNote.journalEntryId}</span>}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-sm text-secondary">Original Invoice</div>
                                <div className="font-medium cursor-pointer text-primary" onClick={() => navigate(`/invoices/${invoice.id}`)}>
                                    {invoice.invoiceNumber}
                                </div>
                            </div>
                        </div>
                        <div className="card-body">
                            <div className="grid grid-cols-2 gap-8 mb-6">
                                <div>
                                    <h4 className="text-xs uppercase text-secondary font-bold mb-2">Credit To</h4>
                                    <p className="font-medium mb-0">{customer?.customerName}</p>
                                </div>
                                <div className="text-right">
                                    <h4 className="text-xs uppercase text-secondary font-bold mb-2">Details</h4>
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                                        <span className="text-secondary">Date:</span>
                                        <span>{new Date(creditNote.creditDate).toLocaleDateString()}</span>
                                        <span className="text-secondary">Reason:</span>
                                        <span>{creditNote.reasonCode}</span>
                                    </div>
                                </div>
                            </div>

                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Description</th>
                                        <th className="text-center">Qty Credit</th>
                                        <th className="text-right">Rate</th>
                                        <th className="text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {lines.map((line, idx) => (
                                        <tr key={idx}>
                                            <td>{line.description}</td>
                                            <td className="text-center">{line.quantity}</td>
                                            <td className="text-right">{line.rate.toFixed(2)}</td>
                                            <td className="text-right">{line.amount.toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="card-footer">
                            <div className="flex justify-end">
                                <div className="w-1/2">
                                    <div className="flex justify-between py-2 text-lg font-bold text-danger">
                                        <span>Total Credit</span>
                                        <span>R {creditNote.totalAmount.toFixed(2)}</span>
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
                            {creditNote.status === 'Draft' && (
                                <button className="btn btn-info" onClick={handleFinalize}>Finalize</button>
                            )}

                            {!isPosted && (
                                <button className="btn btn-success" onClick={handlePost} disabled={processing}>
                                    {processing ? 'Posting...' : 'Post to Ledger'}
                                </button>
                            )}

                            <button className="btn btn-secondary" onClick={handleDownloadPDF}>Download PDF</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
