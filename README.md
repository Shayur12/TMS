# Transport Management System (TMS)

A production-grade, web-based TMS with integrated accounting and user authentication.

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

### User Management
- **Authentication**: Secure login with session persistence.
- **Role-Based Access**: Admin, Manager, Operator, Accountant, and Viewer roles.
- **User Management**: Create, edit, and manage system users.
- **Profile Settings**: Users can update their profile and change passwords.

### Reporting
- **Dashboards**: Real-time operational and revenue stats.
- **PDF Generation**: Professional Invoices and Credit Notes.
- **Analytics**: Revenue by customer and service type.

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Application
```bash
npm run dev
```

### 3. Open in Browser
Navigate to: **http://localhost:3000**

### 4. Login
Use one of the following demo accounts:

| Username    | Password       | Role          |
|-------------|----------------|---------------|
| `admin`     | `admin123`     | Administrator |
| `manager`   | `manager123`   | Manager       |
| `operator`  | `operator123`  | Operator      |
| `accountant`| `accountant123`| Accountant    |
| `viewer`    | `viewer123`    | Viewer        |

---

## Usage Workflow

1. **Login** with one of the demo accounts above.
2. **Create a Customer** in the Customers module.
3. **Create a Shipment** for that customer.
4. **Plan a Trip** and link the shipment to it.
5. **Create an Invoice** for the shipment.
   - Go to Invoices -> New.
   - Save as Draft -> Finalize -> **Post**.
   - *Check Journal Entries to see the Revenue posting.*
6. **Receive Payment**.
   - Go to Accounting -> Payments.
   - Select Customer and allocate payment to the invoice.
   - *Check Journal Entries to see the Bank/AR posting.*
   - *Check Invoice status is now 'Paid'.*

---

## Managing Users

1. Go to **Master Data** -> **Users**.
2. Click **Add User** to create a new user.
3. Assign a role: Admin, Manager, Operator, Accountant, or Viewer.
4. The user can now login with their credentials.

---

## Tech Stack

- **Frontend**: React 18 + Vite
- **Database**: IndexedDB (Dexie.js) for client-side persistence
- **Styling**: Custom CSS (Dark Theme)
- **Charts**: Chart.js + react-chartjs-2
- **PDF**: jsPDF + jspdf-autotable

---

## Build for Production

```bash
npm run build
```

The production files will be in the `dist/` folder.

---

## License

MIT License
