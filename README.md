# Transport Management System (TMS)

A production-grade, web-based TMS with integrated accounting.

## Features

### Transport Operations
- **Trips**: Manage fleet journeys, multi-stop routing, and driver assignment.
- **Shipments**: Track customer orders and link them to trips.
- **Documents**: Attach PODs and instructions (simulated).

### Financial Management (ERP Loop)
- **Invoicing**: Generate invoices from operations. Multi-line items with tax.
- **Credit Notes**: Issue full or partial credits. Auto-reverses financial data.
- **Accounts Receivable**: Track aging balances and outstanding invoices.
- **Payments**: Record payments and allocate to invoices. Updates GL automatically.
- **General Ledger**: Automatic double-entry accounting for all transactions.

### Reporting
- **Dashboards**: Real-time operational and revenue stats.
- **PDF Generation**: Professional Invoices and Credit Notes.
- **Analytics**: Revenue by customer and service type.

## Getting Started

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Run Application**
   ```bash
   npm run dev
   ```

3. **Login**
   - No login required for this demo version (Auto-admin).

## Usage Workflow

1. **Create a Customer** in the Customers module.
2. **Create a Shipment** for that customer.
3. **Plan a Trip** and link the shipment to it.
4. **Create an Invoice** for the shipment.
   - Go to Invoices -> New.
   - Save as Draft -> Finalize -> **Post**.
   - *Check Journal Entries to see the Revenue posting.*
5. **Receive Payment**.
   - Go to Accounting -> Payments.
   - Select Customer and allocate payment to the invoice.
   - *Check Journal Entries to see the Bank/AR posting.*
   - *Check Invoice status is now 'Paid'.*

## Tech Stack
- React + Vite
- IndexedDB (Dexie.js) for client-side persistence
- Tailwind-like custom CSS (Dark Theme)
- Chart.js & jsPDF
