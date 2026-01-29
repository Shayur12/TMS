import db, { getNextSequenceNumber, isPeriodLocked } from '../db/db';
import { logAudit } from './auditService';

/**
 * Financial Service
 * Core accounting logic for posting invoices, credit notes, and payments
 */

// ===================================
// INVOICE POSTING
// ===================================

export async function postInvoice(invoiceId, userId) {
    const invoice = await db.invoices.get(invoiceId);

    if (!invoice) {
        throw new Error('Invoice not found');
    }

    if (invoice.isPosted) {
        throw new Error('Invoice is already posted');
    }

    if (invoice.status !== 'Finalized') {
        throw new Error('Only finalized invoices can be posted');
    }

    // Check if period is locked
    const locked = await isPeriodLocked(invoice.invoiceDate);
    if (locked) {
        throw new Error('Cannot post invoice in a locked accounting period');
    }

    // Get invoice lines
    const invoiceLines = await db.invoiceLines.where('invoiceId').equals(invoiceId).toArray();

    if (invoiceLines.length === 0) {
        throw new Error('Invoice has no line items');
    }

    // Get AR account
    const arAccount = await db.glAccounts.where('accountCode').equals('1100').first();
    const vatAccount = await db.glAccounts.where('accountCode').equals('2100').first();

    if (!arAccount || !vatAccount) {
        throw new Error('Required GL accounts not found');
    }

    // Calculate totals
    let totalRevenue = 0;
    let totalVAT = 0;
    const revenueByAccount = {};

    for (const line of invoiceLines) {
        const chargeCode = await db.chargeCodes.get(line.chargeCodeId);
        const taxRate = line.taxRateId ? await db.taxRates.get(line.taxRateId) : null;

        const lineAmount = line.quantity * line.rate;
        const taxAmount = taxRate ? (lineAmount * taxRate.rate / 100) : 0;

        totalRevenue += lineAmount;
        totalVAT += taxAmount;

        // Group by GL account
        if (!revenueByAccount[chargeCode.glAccountId]) {
            revenueByAccount[chargeCode.glAccountId] = 0;
        }
        revenueByAccount[chargeCode.glAccountId] += lineAmount;
    }

    const totalAmount = totalRevenue + totalVAT;

    // Create journal entry
    const journalNumber = await getNextSequenceNumber('journal');
    const journalEntryId = await db.journalEntries.add({
        entryNumber: journalNumber,
        entryDate: invoice.invoiceDate,
        sourceType: 'Invoice',
        sourceId: invoiceId,
        description: `Invoice ${invoice.invoiceNumber}`,
        isPosted: true,
        createdAt: new Date().toISOString(),
        createdBy: userId
    });

    // DR Accounts Receivable
    await db.journalEntryLines.add({
        journalEntryId,
        glAccountId: arAccount.id,
        debit: totalAmount,
        credit: 0,
        description: `AR - ${invoice.invoiceNumber}`
    });

    // CR Revenue accounts (by charge code)
    for (const [glAccountId, amount] of Object.entries(revenueByAccount)) {
        await db.journalEntryLines.add({
            journalEntryId,
            glAccountId: parseInt(glAccountId),
            debit: 0,
            credit: amount,
            description: `Revenue - ${invoice.invoiceNumber}`
        });
    }

    // CR VAT Payable
    if (totalVAT > 0) {
        await db.journalEntryLines.add({
            journalEntryId,
            glAccountId: vatAccount.id,
            debit: 0,
            credit: totalVAT,
            description: `VAT - ${invoice.invoiceNumber}`
        });
    }

    // Update invoice status
    await db.invoices.update(invoiceId, {
        status: 'Posted',
        isPosted: true,
        postedDate: new Date().toISOString(),
        postedBy: userId,
        journalEntryId
    });

    // Log audit
    await logAudit('POST_INVOICE', 'invoice', invoiceId, userId, {
        invoiceNumber: invoice.invoiceNumber,
        amount: totalAmount,
        journalNumber
    });

    return { success: true, journalEntryId, journalNumber };
}

// ===================================
// CREDIT NOTE POSTING
// ===================================

export async function postCreditNote(creditNoteId, userId) {
    const creditNote = await db.creditNotes.get(creditNoteId);

    if (!creditNote) {
        throw new Error('Credit note not found');
    }

    if (creditNote.isPosted) {
        throw new Error('Credit note is already posted');
    }

    if (creditNote.status !== 'Finalized') {
        throw new Error('Only finalized credit notes can be posted');
    }

    // Check if period is locked
    const locked = await isPeriodLocked(creditNote.creditDate);
    if (locked) {
        throw new Error('Cannot post credit note in a locked accounting period');
    }

    // Get credit note lines
    const creditNoteLines = await db.creditNoteLines.where('creditNoteId').equals(creditNoteId).toArray();

    if (creditNoteLines.length === 0) {
        throw new Error('Credit note has no line items');
    }

    // Get GL accounts
    const arAccount = await db.glAccounts.where('accountCode').equals('1100').first();
    const vatAccount = await db.glAccounts.where('accountCode').equals('2100').first();

    // Calculate totals
    let totalRevenue = 0;
    let totalVAT = 0;
    const revenueByAccount = {};

    for (const line of creditNoteLines) {
        const chargeCode = await db.chargeCodes.get(line.chargeCodeId);
        const taxRate = line.taxRateId ? await db.taxRates.get(line.taxRateId) : null;

        const lineAmount = line.quantity * line.rate;
        const taxAmount = taxRate ? (lineAmount * taxRate.rate / 100) : 0;

        totalRevenue += lineAmount;
        totalVAT += taxAmount;

        if (!revenueByAccount[chargeCode.glAccountId]) {
            revenueByAccount[chargeCode.glAccountId] = 0;
        }
        revenueByAccount[chargeCode.glAccountId] += lineAmount;
    }

    const totalAmount = totalRevenue + totalVAT;

    // Create reversing journal entry
    const journalNumber = await getNextSequenceNumber('journal');
    const journalEntryId = await db.journalEntries.add({
        entryNumber: journalNumber,
        entryDate: creditNote.creditDate,
        sourceType: 'CreditNote',
        sourceId: creditNoteId,
        description: `Credit Note ${creditNote.creditNoteNumber}`,
        isPosted: true,
        createdAt: new Date().toISOString(),
        createdBy: userId
    });

    // DR Revenue accounts (reversing)
    for (const [glAccountId, amount] of Object.entries(revenueByAccount)) {
        await db.journalEntryLines.add({
            journalEntryId,
            glAccountId: parseInt(glAccountId),
            debit: amount,
            credit: 0,
            description: `Revenue Reversal - ${creditNote.creditNoteNumber}`
        });
    }

    // DR VAT Payable (reversing)
    if (totalVAT > 0) {
        await db.journalEntryLines.add({
            journalEntryId,
            glAccountId: vatAccount.id,
            debit: totalVAT,
            credit: 0,
            description: `VAT Reversal - ${creditNote.creditNoteNumber}`
        });
    }

    // CR Accounts Receivable (reversing)
    await db.journalEntryLines.add({
        journalEntryId,
        glAccountId: arAccount.id,
        debit: 0,
        credit: totalAmount,
        description: `AR Reversal - ${creditNote.creditNoteNumber}`
    });

    // Update credit note status
    await db.creditNotes.update(creditNoteId, {
        status: 'Posted',
        isPosted: true,
        postedDate: new Date().toISOString(),
        postedBy: userId,
        journalEntryId
    });

    // Log audit
    await logAudit('POST_CREDIT_NOTE', 'creditNote', creditNoteId, userId, {
        creditNoteNumber: creditNote.creditNoteNumber,
        amount: totalAmount,
        journalNumber
    });

    return { success: true, journalEntryId, journalNumber };
}

// ===================================
// PAYMENT POSTING
// ===================================

export async function postPayment(paymentId, allocations, userId) {
    const payment = await db.payments.get(paymentId);

    if (!payment) {
        throw new Error('Payment not found');
    }

    // Validate allocations
    const totalAllocated = allocations.reduce((sum, alloc) => sum + alloc.amount, 0);

    if (totalAllocated > payment.amount) {
        throw new Error('Total allocated amount exceeds payment amount');
    }

    // Get GL accounts
    const arAccount = await db.glAccounts.where('accountCode').equals('1100').first();
    const bankAccount = await db.glAccounts.where('accountCode').equals('1200').first();

    // Create journal entry
    const journalNumber = await getNextSequenceNumber('journal');
    const journalEntryId = await db.journalEntries.add({
        entryNumber: journalNumber,
        entryDate: payment.paymentDate,
        sourceType: 'Payment',
        sourceId: paymentId,
        description: `Payment ${payment.paymentNumber}`,
        isPosted: true,
        createdAt: new Date().toISOString(),
        createdBy: userId
    });

    // DR Bank
    await db.journalEntryLines.add({
        journalEntryId,
        glAccountId: bankAccount.id,
        debit: payment.amount,
        credit: 0,
        description: `Bank - ${payment.paymentNumber}`
    });

    // CR Accounts Receivable
    await db.journalEntryLines.add({
        journalEntryId,
        glAccountId: arAccount.id,
        debit: 0,
        credit: totalAllocated,
        description: `AR - ${payment.paymentNumber}`
    });

    // Create payment allocations
    for (const allocation of allocations) {
        await db.paymentAllocations.add({
            paymentId,
            invoiceId: allocation.invoiceId,
            amount: allocation.amount,
            createdAt: new Date().toISOString()
        });
    }

    // Update payment
    await db.payments.update(paymentId, {
        isPosted: true,
        postedDate: new Date().toISOString(),
        postedBy: userId,
        journalEntryId
    });

    // Log audit
    await logAudit('POST_PAYMENT', 'payment', paymentId, userId, {
        paymentNumber: payment.paymentNumber,
        amount: payment.amount,
        allocatedAmount: totalAllocated,
        journalNumber
    });

    return { success: true, journalEntryId, journalNumber };
}

// ===================================
// ACCOUNTS RECEIVABLE
// ===================================

export async function getCustomerBalance(customerId) {
    // Get all posted invoices for customer
    const invoices = await db.invoices
        .where('customerId').equals(customerId)
        .and(inv => inv.isPosted === true)
        .toArray();

    // Get all posted credit notes for customer
    const creditNotes = await db.creditNotes
        .where('customerId').equals(customerId)
        .and(cn => cn.isPosted === true)
        .toArray();

    // Get all payment allocations
    const allAllocations = await db.paymentAllocations.toArray();

    let totalInvoiced = 0;
    let totalCredited = 0;
    let totalPaid = 0;

    for (const invoice of invoices) {
        totalInvoiced += invoice.totalAmount;

        // Sum payments allocated to this invoice
        const invoicePayments = allAllocations
            .filter(alloc => alloc.invoiceId === invoice.id)
            .reduce((sum, alloc) => sum + alloc.amount, 0);

        totalPaid += invoicePayments;
    }

    for (const creditNote of creditNotes) {
        totalCredited += creditNote.totalAmount;
    }

    const balance = totalInvoiced - totalCredited - totalPaid;

    return {
        customerId,
        totalInvoiced,
        totalCredited,
        totalPaid,
        balance
    };
}

export async function getInvoiceAging(customerId = null) {
    const query = customerId
        ? db.invoices.where('customerId').equals(customerId)
        : db.invoices.toCollection();

    const invoices = await query
        .filter(inv => inv.isPosted === true)
        .toArray();

    const today = new Date();
    const aging = {
        current: 0,
        days30: 0,
        days60: 0,
        days90: 0,
        days90Plus: 0
    };

    for (const invoice of invoices) {
        // Get payments for this invoice
        const payments = await db.paymentAllocations
            .where('invoiceId').equals(invoice.id)
            .toArray();

        const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
        const outstanding = invoice.totalAmount - totalPaid;

        if (outstanding <= 0) continue;

        const dueDate = new Date(invoice.dueDate);
        const daysOverdue = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));

        if (daysOverdue < 0) {
            aging.current += outstanding;
        } else if (daysOverdue < 30) {
            aging.days30 += outstanding;
        } else if (daysOverdue < 60) {
            aging.days60 += outstanding;
        } else if (daysOverdue < 90) {
            aging.days90 += outstanding;
        } else {
            aging.days90Plus += outstanding;
        }
    }

    return aging;
}

// ===================================
// VALIDATION
// ===================================

export async function validateInvoiceForPosting(invoiceId) {
    const invoice = await db.invoices.get(invoiceId);
    const errors = [];

    if (!invoice) {
        errors.push('Invoice not found');
        return { valid: false, errors };
    }

    if (invoice.isPosted) {
        errors.push('Invoice is already posted');
    }

    if (invoice.status !== 'Finalized') {
        errors.push('Invoice must be finalized before posting');
    }

    const lines = await db.invoiceLines.where('invoiceId').equals(invoiceId).toArray();
    if (lines.length === 0) {
        errors.push('Invoice has no line items');
    }

    const locked = await isPeriodLocked(invoice.invoiceDate);
    if (locked) {
        errors.push('Accounting period is locked');
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

export async function validateCreditNoteAmount(creditNoteId) {
    const creditNote = await db.creditNotes.get(creditNoteId);

    if (!creditNote) {
        return { valid: false, error: 'Credit note not found' };
    }

    const invoice = await db.invoices.get(creditNote.invoiceId);

    if (!invoice) {
        return { valid: false, error: 'Original invoice not found' };
    }

    // Get all credit notes for this invoice
    const existingCredits = await db.creditNotes
        .where('invoiceId').equals(invoice.id)
        .and(cn => cn.isPosted === true && cn.id !== creditNoteId)
        .toArray();

    const totalCredited = existingCredits.reduce((sum, cn) => sum + cn.totalAmount, 0);
    const availableToCredit = invoice.totalAmount - totalCredited;

    if (creditNote.totalAmount > availableToCredit) {
        return {
            valid: false,
            error: `Credit amount exceeds available balance. Available: ${availableToCredit.toFixed(2)}`
        };
    }

    return { valid: true };
}

export default {
    postInvoice,
    postCreditNote,
    postPayment,
    getCustomerBalance,
    getInvoiceAging,
    validateInvoiceForPosting,
    validateCreditNoteAmount
};
