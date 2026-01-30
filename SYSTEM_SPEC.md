# Ship Happens TMS - System Specification

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [System Architecture](#2-system-architecture)
3. [Core Modules](#3-core-modules)
4. [Data Model & Relationships](#4-data-model--relationships)
5. [Business Logic & Workflows](#5-business-logic--workflows)
6. [User Interface & Experience](#6-user-interface--experience)
7. [Security & Audit](#7-security--audit)
8. [Technical Implementation](#8-technical-implementation)

---

## 1. Executive Summary

### 1.1 Purpose
**Ship Happens TMS** is a comprehensive Transport Management System designed for fleet operators, logistics companies, and freight forwarders. The system provides end-to-end management of transportation operations, from shipment booking through invoicing and payment collection.

### 1.2 Key Capabilities
- **Fleet Management**: Track vehicles, trailers, and drivers
- **Trip Planning**: Create and manage transport journeys with multiple stops
- **Shipment Tracking**: Manage customer cargo from pickup to delivery
- **Integrated Invoicing**: Generate invoices linked to shipments with full accounting
- **Financial Reporting**: AR aging, revenue tracking, and general ledger integration
- **Audit Trail**: Complete tracking of all system changes

### 1.3 Target Users
| Role | Responsibilities |
|------|------------------|
| Operations Manager | Trip planning, resource allocation, shipment oversight |
| Dispatcher | Real-time trip monitoring, driver communication |
| Accounts Clerk | Invoice generation, payment processing, credit notes |
| Finance Manager | Financial reporting, period management, GL reconciliation |
| Administrator | User management, master data maintenance |

---

## 2. System Architecture

### 2.1 Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | React 18+ | UI Component Library |
| **Build Tool** | Vite | Fast development & bundling |
| **Routing** | React Router v6 | SPA navigation |
| **Database** | IndexedDB + Dexie.js | Browser-based persistent storage |
| **Styling** | Vanilla CSS3 | Custom design system |
| **PDF Generation** | jsPDF | Invoice & report printing |

### 2.2 Architecture Pattern
```
┌─────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                    │
│  React Components │ CSS Design System │ Custom Cursor   │
├─────────────────────────────────────────────────────────┤
│                    BUSINESS LOGIC LAYER                  │
│  Services (Financial, Audit, PDF) │ Validation Logic    │
├─────────────────────────────────────────────────────────┤
│                    DATA ACCESS LAYER                     │
│  Dexie.js ORM │ IndexedDB │ Sequence Generators         │
└─────────────────────────────────────────────────────────┘
```

### 2.3 Local-First Architecture
The system operates entirely in the browser with no server dependency:
- **Offline Capable**: All data stored in IndexedDB
- **Instant Performance**: No network latency for operations
- **Data Ownership**: User data never leaves the browser
- **Export Options**: Data can be exported to JSON/CSV

---

## 3. Core Modules

### 3.1 Dashboard Module
**Purpose**: Provide at-a-glance operational and financial metrics.

**Features**:
- Active trips count and status breakdown
- Revenue summary (current period)
- Outstanding receivables
- Recent activity feed
- Quick-action buttons

**Key Metrics Displayed**:
| Metric | Calculation |
|--------|-------------|
| Active Trips | COUNT(trips WHERE status IN ('Planned', 'In Transit')) |
| Revenue MTD | SUM(invoices.totalAmount WHERE status = 'Posted' AND invoiceDate >= firstOfMonth) |
| Outstanding AR | SUM(invoices.totalAmount) - SUM(payments.amount) - SUM(creditNotes.totalAmount) |

---

### 3.2 Trip Management Module
**Purpose**: Plan and execute transport journeys.

**Entities**:
- **Trip**: A journey from origin to destination using a vehicle
- **Stop**: A waypoint on a trip (pickup, delivery, or intermediate)
- **Assigned Shipments**: Cargo being transported on this trip

**Trip Lifecycle**:
```
┌──────────┐    ┌──────────┐    ┌────────────┐    ┌───────────┐
│  Draft   │ -> │ Planned  │ -> │ In Transit │ -> │ Completed │
└──────────┘    └──────────┘    └────────────┘    └───────────┘
                      │                                  │
                      v                                  v
               ┌────────────┐                    ┌────────────┐
               │ Cancelled  │                    │  Invoiced  │
               └────────────┘                    └────────────┘
```

**Business Rules**:
1. A trip must have a vehicle and driver before changing to "Planned"
2. A trip can have 0 or more trailers attached
3. Shipments are linked to trips via the `shipmentTrips` junction table
4. One shipment can be split across multiple trips
5. Stops have planned and actual times for tracking delays

**Required Fields**:
- Vehicle (Truck)
- Driver
- Planned Start Date

---

### 3.3 Shipment Management Module
**Purpose**: Track customer cargo movement from booking to delivery.

**Shipment Lifecycle**:
```
┌──────────┐    ┌──────────┐    ┌────────────┐    ┌───────────┐
│ Created  │ -> │ Planned  │ -> │ In Transit │ -> │ Delivered │
└──────────┘    └──────────┘    └────────────┘    └───────────┘
                                                        │
                                                        v
                                                 ┌───────────┐
                                                 │ Invoiced  │
                                                 └───────────┘
```

**Key Fields**:
| Field | Description | Required |
|-------|-------------|----------|
| Shipment Number | Auto-generated sequence (SHP-000001) | System |
| Customer | The party being billed | Yes |
| Origin | Pickup location | Yes |
| Destination | Delivery location | Yes |
| Status | Current state in lifecycle | System |

**Business Rules**:
1. Shipment numbers are auto-generated and immutable
2. Customer must exist before shipment creation
3. Shipments can be linked to multiple trips
4. Status updates trigger audit log entries

---

### 3.4 Customer Management Module
**Purpose**: Maintain customer master data and credit limits.

**Customer Fields**:
| Field | Description | Required |
|-------|-------------|----------|
| Customer Code | Unique identifier (e.g., CUST001) | Yes |
| Customer Name | Legal/trading name | Yes |
| Email | Contact email | No |
| Phone | Contact number | No |
| Address | Billing address | No |
| Credit Limit | Maximum outstanding balance | No (default: R50,000) |
| Is Active | Whether customer can create new orders | Yes |

**Business Rules**:
1. Inactive customers cannot have new shipments created
2. Credit limit warnings appear when AR balance approaches limit
3. Customer code must be unique

---

### 3.5 Invoicing Module
**Purpose**: Bill customers for transport services.

**Invoice Lifecycle**:
```
┌──────────┐    ┌────────────┐    ┌──────────┐    ┌──────────┐
│  Draft   │ -> │ Finalized  │ -> │  Posted  │ -> │   Paid   │
└──────────┘    └────────────┘    └──────────┘    └──────────┘
                      │                 │
                      v                 v
               ┌────────────┐    ┌────────────┐
               │   Void     │    │  Credited  │
               └────────────┘    └────────────┘
```

**Invoice Structure**:
```
INVOICE HEADER
├── Invoice Number (auto-generated: INV-000001)
├── Customer (required)
├── Invoice Date (required)
├── Due Date (required, default: Invoice Date + 30 days)
├── Linked Shipment (optional)
└── Status

INVOICE LINES (1 or more required for finalization)
├── Charge Code (maps to GL account)
├── Description
├── Quantity
├── Rate
├── Tax Rate (VAT 15%)
└── Line Amount
```

**Charge Codes**:
| Code | Description | GL Account |
|------|-------------|------------|
| FREIGHT | Standard freight charges | 4100 - Freight Revenue |
| FUEL | Fuel surcharge | 4200 - Fuel Revenue |
| HANDLING | Loading/unloading fees | 4300 - Handling Revenue |
| STORAGE | Warehousing charges | 4400 - Storage Revenue |
| OTHER | Miscellaneous charges | 4900 - Other Revenue |

**Business Rules**:
1. Draft invoices can be edited freely
2. Finalized invoices are locked but can be voided
3. Posted invoices create immutable journal entries
4. Posted invoices cannot be edited - only credited
5. An invoice is "Paid" when outstanding balance = 0

---

### 3.6 Credit Note Module
**Purpose**: Issue refunds or corrections against posted invoices.

**Credit Note Fields**:
| Field | Description |
|-------|-------------|
| Credit Note Number | Auto-generated (CN-000001) |
| Original Invoice | The invoice being credited |
| Credit Date | Date of the credit |
| Reason Code | Why credit was issued |
| Total Amount | Must not exceed invoice remaining balance |

**Reason Codes**:
- Pricing Error
- Service Failure
- Customer Complaint
- Duplicate Invoice
- Other

**Business Rules**:
1. Credits can only be issued against posted invoices
2. Credit amount cannot exceed remaining balance
3. Posting creates reversal journal entry
4. Credits reduce AR balance for the customer

---

### 3.7 Payments Module
**Purpose**: Record customer payments and allocate to invoices.

**Payment Allocation Logic**:
```
Payment Amount: R10,000
├── Invoice INV-000001: R5,000 (fully allocated)
├── Invoice INV-000002: R3,500 (fully allocated)
└── Invoice INV-000003: R1,500 (partial allocation)
```

**Business Rules**:
1. Payments must be allocated to specific invoices
2. Partial allocations are supported
3. Over-payment creates a credit balance
4. Posting creates journal entry crediting AR, debiting Bank

---

### 3.8 Master Data Module
**Purpose**: Centralized management of reference data.

**Sub-Modules**:
| Entity | Description | Key Fields |
|--------|-------------|------------|
| Vehicles | Fleet trucks | Registration, Type, Capacity |
| Trailers | Attachable cargo units | Registration, Type, Capacity |
| Drivers | Authorized operators | Code, Name, License, Phone |
| Locations | Pickup/delivery points | Code, Name, Address, Contact |
| Customers | Client accounts | Code, Name, Credit Limit |
| Tax Rates | VAT and other taxes | Code, Rate, Is Active |
| Charge Codes | Billing categories | Code, GL Account, Default Rate |
| Chart of Accounts | GL structure | Account Code, Type, Name |

---

## 4. Data Model & Relationships

### 4.1 Entity Relationship Diagram (Conceptual)

```
                    ┌─────────────┐
                    │  CUSTOMERS  │
                    └──────┬──────┘
                           │ 1:N
           ┌───────────────┼───────────────┐
           │               │               │
           v               v               v
    ┌────────────┐  ┌────────────┐  ┌────────────┐
    │ SHIPMENTS  │  │  INVOICES  │  │  PAYMENTS  │
    └─────┬──────┘  └─────┬──────┘  └────────────┘
          │               │
          │ M:N           │ 1:N
          v               v
    ┌────────────┐  ┌────────────────┐
    │   TRIPS    │  │ INVOICE LINES  │
    └─────┬──────┘  └────────────────┘
          │
          │ 1:N
          v
    ┌────────────┐
    │   STOPS    │
    └────────────┘
```

### 4.2 Database Tables

#### Transport Operations
```javascript
trips: '++id, tripNumber, status, vehicleId, trailerId, driverId, plannedStartDate'
stops: '++id, tripId, sequence, type, locationId, plannedTime, actualTime'
shipments: '++id, shipmentNumber, customerId, status, origin, destination'
shipmentTrips: '++id, shipmentId, tripId'  // Junction table
```

#### Financial
```javascript
invoices: '++id, invoiceNumber, customerId, shipmentId, status, totalAmount, isPosted'
invoiceLines: '++id, invoiceId, chargeCodeId, description, quantity, rate, taxRateId'
creditNotes: '++id, creditNoteNumber, invoiceId, customerId, status, totalAmount'
creditNoteLines: '++id, creditNoteId, chargeCodeId, description, quantity, rate'
payments: '++id, paymentNumber, customerId, amount, paymentMethod, isPosted'
paymentAllocations: '++id, paymentId, invoiceId, amount'
```

#### Accounting
```javascript
journalEntries: '++id, entryNumber, entryDate, sourceType, sourceId, description'
generalLedger: '++id, journalEntryId, accountId, debit, credit, balance'
glAccounts: '++id, accountCode, accountName, accountType, isActive'
accountingPeriods: '++id, periodName, startDate, endDate, isClosed'
```

#### Reference Data
```javascript
customers: '++id, customerCode, customerName, email, creditLimit, isActive'
vehicles: '++id, registrationNumber, vehicleType, capacity, isActive'
trailers: '++id, registrationNumber, trailerType, capacity, isActive'
drivers: '++id, driverCode, firstName, lastName, licenseNumber, isActive'
locations: '++id, locationCode, locationName, address, contactName'
chargeCodes: '++id, code, description, glAccountId, defaultRate, isActive'
taxRates: '++id, code, description, rate, isActive'
```

---

## 5. Business Logic & Workflows

### 5.1 Invoice Posting Logic (Double-Entry Accounting)

When an invoice is posted, the system creates journal entries:

**Example**: Invoice for R10,000 + R1,500 VAT = R11,500

| Account | Debit | Credit |
|---------|-------|--------|
| 1100 - Accounts Receivable | R11,500 | |
| 4100 - Freight Revenue | | R10,000 |
| 2100 - VAT Payable | | R1,500 |

```javascript
// Simplified posting logic
async function postInvoice(invoiceId) {
  const invoice = await db.invoices.get(invoiceId);
  const lines = await db.invoiceLines.where('invoiceId').equals(invoiceId).toArray();
  
  // Calculate totals
  let subtotal = 0, totalVat = 0;
  for (const line of lines) {
    subtotal += line.amount;
    const taxRate = await db.taxRates.get(line.taxRateId);
    totalVat += line.amount * (taxRate.rate / 100);
  }
  
  // Create journal entry
  const journalId = await db.journalEntries.add({
    entryNumber: await getNextSequenceNumber('journal'),
    entryDate: new Date().toISOString(),
    sourceType: 'INVOICE',
    sourceId: invoiceId,
    description: `Invoice ${invoice.invoiceNumber}`
  });
  
  // Post to General Ledger
  await db.generalLedger.bulkAdd([
    { journalEntryId: journalId, accountId: AR_ACCOUNT, debit: subtotal + totalVat, credit: 0 },
    { journalEntryId: journalId, accountId: REVENUE_ACCOUNT, debit: 0, credit: subtotal },
    { journalEntryId: journalId, accountId: VAT_ACCOUNT, debit: 0, credit: totalVat }
  ]);
  
  // Update invoice status
  await db.invoices.update(invoiceId, { status: 'Posted', isPosted: true, journalEntryId: journalId });
}
```

### 5.2 Payment Allocation Logic

```javascript
async function postPayment(paymentId, allocations) {
  const payment = await db.payments.get(paymentId);
  
  // Create journal entry: DR Bank, CR Accounts Receivable
  const journalId = await db.journalEntries.add({
    sourceType: 'PAYMENT',
    sourceId: paymentId,
    description: `Payment ${payment.paymentNumber}`
  });
  
  await db.generalLedger.bulkAdd([
    { accountId: BANK_ACCOUNT, debit: payment.amount, credit: 0 },
    { accountId: AR_ACCOUNT, debit: 0, credit: payment.amount }
  ]);
  
  // Apply allocations and update invoice statuses
  for (const alloc of allocations) {
    await db.paymentAllocations.add({ paymentId, ...alloc });
    
    const invoice = await db.invoices.get(alloc.invoiceId);
    const totalPaid = await calculateTotalPaid(alloc.invoiceId);
    
    if (totalPaid >= invoice.totalAmount) {
      await db.invoices.update(alloc.invoiceId, { status: 'Paid' });
    }
  }
}
```

### 5.3 Credit Note Posting Logic (Reversal)

```javascript
// Credit Note reverses the original invoice entries
// DR Revenue, DR VAT, CR Accounts Receivable
```

### 5.4 AR Aging Calculation

```javascript
function calculateAging(customer) {
  const today = new Date();
  const invoices = await db.invoices
    .where('customerId').equals(customer.id)
    .and(inv => inv.status !== 'Paid')
    .toArray();
  
  const buckets = { current: 0, days30: 0, days60: 0, days90: 0, over90: 0 };
  
  for (const inv of invoices) {
    const daysOld = daysDifference(today, inv.dueDate);
    const balance = inv.totalAmount - getCredits(inv.id) - getPayments(inv.id);
    
    if (daysOld <= 0) buckets.current += balance;
    else if (daysOld <= 30) buckets.days30 += balance;
    else if (daysOld <= 60) buckets.days60 += balance;
    else if (daysOld <= 90) buckets.days90 += balance;
    else buckets.over90 += balance;
  }
  
  return buckets;
}
```

### 5.5 Sequence Number Generation

All business documents use auto-generated sequence numbers:

| Entity | Format | Example |
|--------|--------|---------|
| Trip | TRP-NNNNNN | TRP-000042 |
| Shipment | SHP-NNNNNN | SHP-000108 |
| Invoice | INV-NNNNNN | INV-000023 |
| Credit Note | CN-NNNNNN | CN-000005 |
| Payment | PAY-NNNNNN | PAY-000017 |
| Journal Entry | JE-NNNNNN | JE-000089 |

```javascript
async function getNextSequenceNumber(type) {
  const seq = await db.sequences.get(type) || { type, lastNumber: 0 };
  seq.lastNumber += 1;
  await db.sequences.put(seq);
  
  const prefixes = { trip: 'TRP', shipment: 'SHP', invoice: 'INV', creditNote: 'CN', payment: 'PAY', journal: 'JE' };
  return `${prefixes[type]}-${String(seq.lastNumber).padStart(6, '0')}`;
}
```

---

## 6. User Interface & Experience

### 6.1 Design System

**Theme**: Premium Dark Mode ("Coinstax-Inspired")

| Element | Value |
|---------|-------|
| Primary Color | `hsl(158, 100%, 50%)` - Neon Green |
| Background Primary | `hsl(210, 20%, 6%)` - Near Black |
| Background Secondary | `hsl(210, 18%, 9%)` - Dark Navy |
| Text Primary | `hsl(0, 0%, 98%)` - White |
| Text Secondary | `hsl(0, 0%, 70%)` - Light Gray |
| Border Color | `hsl(210, 18%, 18%)` - Subtle Gray |
| Heading Font | Michroma (Google Fonts) |
| Body Font | Inter (Google Fonts) |

### 6.2 Component Library

| Component | Description |
|-----------|-------------|
| Cards | Glass-morphism panels with subtle borders |
| Tables | Striped rows with hover highlights |
| Buttons | Primary (green gradient), Secondary (gray), Ghost (transparent) |
| Forms | Dark inputs with green focus glow |
| Modals | Centered overlays with backdrop blur |
| Badges | Status indicators (success, warning, danger) |
| Tabs | Underlined navigation for sub-sections |

### 6.3 Interactive Features

1. **Custom Cursor**: Small neon green circle cursor (no hover animation)
2. **Loading Animation**: 3D ship on waves during initialization
3. **Searchable Modals**: Pop-up grids for selecting vehicles, drivers, customers
4. **Real-time Validation**: Red borders and error messages on required fields
5. **Toast Notifications**: Success/error feedback (planned)

### 6.4 Navigation Structure

```
Sidebar Navigation
├── Dashboard
├── Operations
│   ├── Trips
│   └── Shipments
├── Customers
├── Invoicing
│   ├── Invoices
│   ├── Credit Notes
│   └── Payments
├── Accounting
│   ├── General Ledger
│   ├── Chart of Accounts
│   └── AR Aging
├── Reports
│   ├── Revenue Report
│   ├── Customer Statements
│   └── Trip Summary
└── Master Data
    ├── Vehicles
    ├── Trailers
    ├── Drivers
    ├── Locations
    ├── Customers
    ├── Tax Rates
    └── Charge Codes
```

---

## 7. Security & Audit

### 7.1 Audit Logging

Every significant action is logged:

```javascript
{
  id: 1,
  timestamp: '2026-01-29T12:00:00Z',
  userId: 1,
  action: 'CREATE',
  entityType: 'invoice',
  entityId: 23,
  metadata: { invoiceNumber: 'INV-000023' }
}
```

**Logged Actions**:
- CREATE, UPDATE, DELETE for all entities
- POST for invoices, credit notes, payments
- LOGIN, LOGOUT for users

### 7.2 Data Integrity Rules

1. **Posted Documents**: Cannot be edited or deleted
2. **Period Locks**: Closed accounting periods prevent new entries
3. **Cascade Protection**: Cannot delete customers with invoices
4. **Required Fields**: Enforced at UI and database levels

### 7.3 User Roles (Future)

| Role | Permissions |
|------|-------------|
| Admin | Full access |
| Operations | Trips, Shipments, read-only financials |
| Accounting | Invoices, Payments, Credit Notes, GL |
| Viewer | Read-only access |

---

## 8. Technical Implementation

### 8.1 Key Services

| Service | File | Purpose |
|---------|------|---------|
| Database | `src/db/db.js` | Dexie schema, sequences, period locks |
| Seed Data | `src/db/seedData.js` | Initial reference data |
| Test Data | `src/db/seedTestData.js` | Sample transactions for testing |
| Financial | `src/services/financialService.js` | Invoice/payment/credit posting |
| Audit | `src/services/auditService.js` | Action logging |
| PDF | `src/services/pdfService.js` | Invoice/credit note generation |

### 8.2 State Management

- **Local Component State**: `useState` for UI state
- **Memoization**: `useMemo` for expensive calculations
- **Side Effects**: `useEffect` for data loading
- **No Redux**: Simplified architecture using React hooks

### 8.3 Performance Optimizations

1. **Debounced Search**: 300ms delay on filter inputs
2. **Virtualized Lists**: For tables with 1000+ rows (planned)
3. **Lazy Loading**: Components loaded on demand via React Router
4. **Indexed Queries**: Dexie indexes on frequently queried fields

### 8.4 File Structure

```
src/
├── components/
│   ├── Common/          # Shared UI components
│   ├── Dashboard/       # Dashboard widgets
│   ├── Trips/           # Trip management
│   ├── Shipments/       # Shipment management
│   ├── Customers/       # Customer management
│   ├── Invoicing/       # Invoice, Credit Note, Payment
│   ├── Accounting/      # GL, Chart of Accounts
│   ├── Reports/         # Report components
│   ├── MasterData/      # Reference data management
│   └── Layout/          # Header, Sidebar, Footer
├── db/
│   ├── db.js            # Database schema
│   ├── seedData.js      # Initial seed data
│   └── seedTestData.js  # Test transaction data
├── services/
│   ├── financialService.js
│   ├── auditService.js
│   └── pdfService.js
├── App.jsx              # Root component with routing
├── main.jsx             # Entry point
└── index.css            # Global styles
```

---

## Appendix A: Glossary

| Term | Definition |
|------|------------|
| AR | Accounts Receivable - money owed by customers |
| GL | General Ledger - the master accounting record |
| Journal Entry | A record of a financial transaction with debits and credits |
| Posting | The act of making a document permanent and creating GL entries |
| Charge Code | A billing category that maps to a GL revenue account |
| Aging | Categorizing receivables by how overdue they are |

---

## Appendix B: Keyboard Shortcuts (Planned)

| Shortcut | Action |
|----------|--------|
| `Ctrl + N` | New (context-dependent) |
| `Ctrl + S` | Save |
| `Ctrl + P` | Print/PDF |
| `Escape` | Close modal |
| `/` | Focus search |

---

*Document Version: 2.0*  
*Last Updated: 2026-01-29*  
*Author: Ship Happens TMS Development Team*
