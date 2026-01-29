import jsPDF from 'jspdf';
import 'jspdf-autotable';
import db from '../db/db';

/**
 * PDF Service
 * Generate professional PDF documents for invoices and credit notes
 */

// Company information (in production, this would come from settings)
const COMPANY_INFO = {
    name: 'Ship Happens TMS',
    address: '123 Logistics Avenue',
    city: 'Johannesburg, 2000',
    country: 'South Africa',
    phone: '+27 11 123 4567',
    email: 'accounts@shiphappens.co.za',
    website: 'www.shiphappens.co.za',
    vatNumber: 'VAT123456789'
};

// ===================================
// INVOICE PDF GENERATION
// ===================================

export async function generateInvoicePDF(invoiceId) {
    const invoice = await db.invoices.get(invoiceId);

    if (!invoice) {
        throw new Error('Invoice not found');
    }

    const customer = await db.customers.get(invoice.customerId);
    const invoiceLines = await db.invoiceLines.where('invoiceId').equals(invoiceId).toArray();

    // Load shipment if linked
    let shipment = null;
    if (invoice.shipmentId) {
        shipment = await db.shipments.get(invoice.shipmentId);
    }

    // Create PDF
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Header - Company Info
    doc.setFontSize(20);
    doc.setFont(undefined, 'bold');
    doc.text(COMPANY_INFO.name, 20, 20);

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(COMPANY_INFO.address, 20, 28);
    doc.text(COMPANY_INFO.city, 20, 33);
    doc.text(`Tel: ${COMPANY_INFO.phone}`, 20, 38);
    doc.text(`Email: ${COMPANY_INFO.email}`, 20, 43);
    doc.text(`VAT No: ${COMPANY_INFO.vatNumber}`, 20, 48);

    // Invoice Title
    doc.setFontSize(24);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(37, 99, 235); // Primary blue
    doc.text('INVOICE', pageWidth - 20, 20, { align: 'right' });

    // Invoice Details Box
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(0, 0, 0);

    const invoiceDetailsX = pageWidth - 80;
    doc.text(`Invoice No:`, invoiceDetailsX, 30);
    doc.setFont(undefined, 'bold');
    doc.text(invoice.invoiceNumber, invoiceDetailsX + 30, 30);

    doc.setFont(undefined, 'normal');
    doc.text(`Invoice Date:`, invoiceDetailsX, 36);
    doc.text(formatDate(invoice.invoiceDate), invoiceDetailsX + 30, 36);

    doc.text(`Due Date:`, invoiceDetailsX, 42);
    doc.text(formatDate(invoice.dueDate), invoiceDetailsX + 30, 42);

    // Show shipment reference if linked
    if (shipment) {
        doc.text(`Shipment Ref:`, invoiceDetailsX, 48);
        doc.text(shipment.shipmentNumber, invoiceDetailsX + 30, 48);
    }

    if (invoice.isPosted) {
        doc.setTextColor(34, 197, 94); // Green
        doc.setFont(undefined, 'bold');
        doc.text('POSTED', invoiceDetailsX + 30, shipment ? 54 : 48);
        doc.setTextColor(0, 0, 0);
    }

    // Customer Details
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text('Bill To:', 20, 65);

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(customer.customerName, 20, 72);
    doc.text(customer.address || '', 20, 77);
    doc.text(`Tel: ${customer.phone || ''}`, 20, 82);
    doc.text(`Email: ${customer.email || ''}`, 20, 87);

    // Line Items Table
    const tableStartY = 100;

    const tableData = [];
    let subtotal = 0;
    let totalTax = 0;

    for (const line of invoiceLines) {
        const chargeCode = await db.chargeCodes.get(line.chargeCodeId);
        const taxRate = line.taxRateId ? await db.taxRates.get(line.taxRateId) : null;

        const lineAmount = line.quantity * line.rate;
        const taxAmount = taxRate ? (lineAmount * taxRate.rate / 100) : 0;
        const lineTotal = lineAmount + taxAmount;

        subtotal += lineAmount;
        totalTax += taxAmount;

        tableData.push([
            line.description || chargeCode.description,
            line.quantity.toString(),
            formatCurrency(line.rate),
            taxRate ? `${taxRate.rate}%` : '0%',
            formatCurrency(lineTotal)
        ]);
    }

    doc.autoTable({
        startY: tableStartY,
        head: [['Description', 'Qty', 'Rate', 'Tax', 'Amount']],
        body: tableData,
        theme: 'striped',
        headStyles: {
            fillColor: [37, 99, 235],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 10
        },
        styles: {
            fontSize: 9,
            cellPadding: 5
        },
        columnStyles: {
            0: { cellWidth: 80 },
            1: { halign: 'center', cellWidth: 20 },
            2: { halign: 'right', cellWidth: 30 },
            3: { halign: 'center', cellWidth: 20 },
            4: { halign: 'right', cellWidth: 35 }
        }
    });

    // Totals
    const finalY = doc.lastAutoTable.finalY + 10;
    const totalsX = pageWidth - 70;

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text('Subtotal:', totalsX, finalY);
    doc.text(formatCurrency(subtotal), totalsX + 40, finalY, { align: 'right' });

    doc.text('VAT:', totalsX, finalY + 6);
    doc.text(formatCurrency(totalTax), totalsX + 40, finalY + 6, { align: 'right' });

    // Draw line above total
    doc.setLineWidth(0.5);
    doc.line(totalsX, finalY + 10, totalsX + 40, finalY + 10);

    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('Total:', totalsX, finalY + 16);
    doc.text(formatCurrency(subtotal + totalTax), totalsX + 40, finalY + 16, { align: 'right' });

    // Payment Terms
    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text('Payment Terms: Net 30 days', 20, finalY + 20);
    doc.text('Please reference invoice number on payment', 20, finalY + 25);

    // Footer
    const footerY = pageHeight - 20;
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('Thank you for your business!', pageWidth / 2, footerY, { align: 'center' });
    doc.text(`Page 1 of 1`, pageWidth - 20, footerY, { align: 'right' });

    return doc;
}

// ===================================
// CREDIT NOTE PDF GENERATION
// ===================================

export async function generateCreditNotePDF(creditNoteId) {
    const creditNote = await db.creditNotes.get(creditNoteId);

    if (!creditNote) {
        throw new Error('Credit note not found');
    }

    const customer = await db.customers.get(creditNote.customerId);
    const invoice = await db.invoices.get(creditNote.invoiceId);
    const creditNoteLines = await db.creditNoteLines.where('creditNoteId').equals(creditNoteId).toArray();

    // Create PDF
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Header - Company Info
    doc.setFontSize(20);
    doc.setFont(undefined, 'bold');
    doc.text(COMPANY_INFO.name, 20, 20);

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(COMPANY_INFO.address, 20, 28);
    doc.text(COMPANY_INFO.city, 20, 33);
    doc.text(`Tel: ${COMPANY_INFO.phone}`, 20, 38);
    doc.text(`Email: ${COMPANY_INFO.email}`, 20, 43);
    doc.text(`VAT No: ${COMPANY_INFO.vatNumber}`, 20, 48);

    // Credit Note Title
    doc.setFontSize(24);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(239, 68, 68); // Red
    doc.text('CREDIT NOTE', pageWidth - 20, 20, { align: 'right' });

    // Credit Note Details Box
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(0, 0, 0);

    const detailsX = pageWidth - 80;
    doc.text(`Credit Note No:`, detailsX, 30);
    doc.setFont(undefined, 'bold');
    doc.text(creditNote.creditNoteNumber, detailsX + 35, 30);

    doc.setFont(undefined, 'normal');
    doc.text(`Credit Date:`, detailsX, 36);
    doc.text(formatDate(creditNote.creditDate), detailsX + 35, 36);

    doc.text(`Original Invoice:`, detailsX, 42);
    doc.text(invoice.invoiceNumber, detailsX + 35, 42);

    doc.text(`Reason:`, detailsX, 48);
    doc.text(creditNote.reasonCode || 'N/A', detailsX + 35, 48);

    if (creditNote.isPosted) {
        doc.setTextColor(34, 197, 94); // Green
        doc.setFont(undefined, 'bold');
        doc.text('POSTED', detailsX + 35, 54);
        doc.setTextColor(0, 0, 0);
    }

    // Customer Details
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text('Credit To:', 20, 65);

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(customer.customerName, 20, 72);
    doc.text(customer.address || '', 20, 77);
    doc.text(`Tel: ${customer.phone || ''}`, 20, 82);
    doc.text(`Email: ${customer.email || ''}`, 20, 87);

    // Line Items Table
    const tableStartY = 100;

    const tableData = [];
    let subtotal = 0;
    let totalTax = 0;

    for (const line of creditNoteLines) {
        const chargeCode = await db.chargeCodes.get(line.chargeCodeId);
        const taxRate = line.taxRateId ? await db.taxRates.get(line.taxRateId) : null;

        const lineAmount = line.quantity * line.rate;
        const taxAmount = taxRate ? (lineAmount * taxRate.rate / 100) : 0;
        const lineTotal = lineAmount + taxAmount;

        subtotal += lineAmount;
        totalTax += taxAmount;

        tableData.push([
            line.description || chargeCode.description,
            line.quantity.toString(),
            formatCurrency(line.rate),
            taxRate ? `${taxRate.rate}%` : '0%',
            formatCurrency(lineTotal)
        ]);
    }

    doc.autoTable({
        startY: tableStartY,
        head: [['Description', 'Qty', 'Rate', 'Tax', 'Amount']],
        body: tableData,
        theme: 'striped',
        headStyles: {
            fillColor: [239, 68, 68],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 10
        },
        styles: {
            fontSize: 9,
            cellPadding: 5
        },
        columnStyles: {
            0: { cellWidth: 80 },
            1: { halign: 'center', cellWidth: 20 },
            2: { halign: 'right', cellWidth: 30 },
            3: { halign: 'center', cellWidth: 20 },
            4: { halign: 'right', cellWidth: 35 }
        }
    });

    // Totals
    const finalY = doc.lastAutoTable.finalY + 10;
    const totalsX = pageWidth - 70;

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text('Subtotal:', totalsX, finalY);
    doc.text(formatCurrency(subtotal), totalsX + 40, finalY, { align: 'right' });

    doc.text('VAT:', totalsX, finalY + 6);
    doc.text(formatCurrency(totalTax), totalsX + 40, finalY + 6, { align: 'right' });

    // Draw line above total
    doc.setLineWidth(0.5);
    doc.line(totalsX, finalY + 10, totalsX + 40, finalY + 10);

    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('Total Credit:', totalsX, finalY + 16);
    doc.text(formatCurrency(subtotal + totalTax), totalsX + 40, finalY + 16, { align: 'right' });

    // Notes
    if (creditNote.notes) {
        doc.setFontSize(9);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text('Notes:', 20, finalY + 20);
        doc.text(creditNote.notes, 20, finalY + 25, { maxWidth: 170 });
    }

    // Footer
    const footerY = pageHeight - 20;
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('This credit note will be applied to your account', pageWidth / 2, footerY, { align: 'center' });
    doc.text(`Page 1 of 1`, pageWidth - 20, footerY, { align: 'right' });

    return doc;
}

// ===================================
// HELPER FUNCTIONS
// ===================================

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-ZA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function formatCurrency(amount) {
    return 'R ' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// ===================================
// EXPORT FUNCTIONS
// ===================================

export function downloadPDF(doc, filename) {
    doc.save(filename);
}

export function printPDF(doc) {
    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
}

export function getPDFBlob(doc) {
    return doc.output('blob');
}

export default {
    generateInvoicePDF,
    generateCreditNotePDF,
    downloadPDF,
    printPDF,
    getPDFBlob
};
