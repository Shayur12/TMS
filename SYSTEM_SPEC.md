# Ship Happens TMS - System Specification

## 1. System Overview
**Ship Happens TMS** is a modern Transport Management System designed for fleet operators and logistics companies. It provides a comprehensive solution for managing trips, shipments, customers, and integrated accounting. The system operates with a **local-first** architecture, ensuring high performance and offline capabilities using browser-based storage.

## 2. Technology Stack

### Core Framework
- **Frontend Library**: React 18+
- **Build Tool**: Vite (High-performance bundler)
- **Routing**: React Router v6
- **Language**: JavaScript (ES6+)

### Data Persistence
- **Database**: IndexedDB (Browser-native database)
- **ORM/Wrapper**: Dexie.js
- **Architecture**: Local-first/Offline-capable

### Styling & UI
- **Styling**: Vanilla CSS3 with CSS Variables (Custom Properties)
- **Design System**: "Coinstax-inspired" Dark Theme (Neon Green/Black)
- **Animations**: CSS Transitions & Keyframes (GPU Accelerated)
- **Icons**: SVG / FontAwesome

## 3. Database Architecture (Schema)

The system uses a relational schema implemented within IndexedDB/Dexie.

### Core Tables
| Table | Description | Key Fields |
|-------|-------------|------------|
| `users` | System users and roles | id, username, role |
| `auditLogs` | System-wide audit trail | id, entityType, action, timestamp |

### Transport Operations
| Table | Description | Key Fields |
|-------|-------------|------------|
| `trips` | Fleet journeys | tripNumber, status, vehicleId, driverId, dates |
| `stops` | Trip execution points | tripId, sequence, locationId, times |
| `shipments` | Customer cargo orders | shipmentNumber, customerId, origin, destination |
| `shipmentTrips` | Link between cargo & trips | shipmentId, tripId |

### Financial & Accounting
| Table | Description | Key Fields |
|-------|-------------|------------|
| `invoices` | Customer billing | invoiceNumber, customerId, status, totalAmount |
| `creditNotes` | Returns & adjustments | creditNoteNumber, invoiceId, reasonCode |
| `journalEntries` | General Ledger entries | entryNumber, debits, credits, sourceId |
| `glAccounts` | Chart of Accounts | accountCode, accountType (Asset/Liability/Revenue/Expense) |
| `payments` | Customer receipts | paymentNumber, paymentMethod, amount |

## 4. Core Business Logic

### A. Trip & Shipment Management
- **Workflow**: `Draft` -> `Planned` -> `In Transit` -> `Completed`
- **Logic**: 
  - Shipments are linked to Trips via `shipmentTrips`.
  - One trip can carry multiple shipments.
  - Resource validation ensures vehicles and drivers are assigned before dispatch.

### B. Invoicing Engine
- **Workflow**: `Draft` -> `Finalized` -> `Posted` -> `Paid`
- **Validation**:
  - Invoices can only be finalized if they have line items.
  - Invoices can only be posted if the accounting period is open.
  - **Posting Logic (Double-Entry)**:
    - **Debit**: Accounts Receivable (1100)
    - **Credit**: Revenue Accounts (4000-4999) based on Charge Codes
    - **Credit**: VAT Payable (2100)

### C. Credit Note System
- **Purpose**: Reversing full or partial invoice amounts.
- **Validations**:
  - Cannot credit more than the remaining invoice balance.
  - Must link to an existing posted invoice.
- **Posting Logic (Reversal)**:
  - **Debit**: Revenue Accounts (Reversal)
  - **Debit**: VAT Payable (Reversal)
  - **Credit**: Accounts Receivable (Reversal)

### D. Accounts Receivable (AR)
- **Payment Allocation**: Payments are recorded against the customer and allocated to specific invoices.
- **Aging Logic**: Calculates overdue amounts in buckets:
  - Current (Not due)
  - 30 Days
  - 60 Days
  - 90 Days
  - 90+ Days
- **Balance Calculation**: `Total Invoiced - Total Credited - Total Paid`

## 5. UI/UX Design System

### Visual Identity
- **Theme**: Premium Dark Mode
- **Primary Color**: Neon Green (`hsl(158, 100%, 50%)`) for actions and highlights.
- **Backgrounds**: Deep Navy/Black gradients (`hsl(210, 20%, 5%)`).
- **Glassmorphism**: Semi-transparent panels with borders for modern depth.

### Interactive Elements
- **Custom Cursor**: A geometric cursor that expands and glows when hovering over interactive elements.
- **3D Loading**: A custom 3D CSS animation of a ship on waves during system initialization.
- **Micro-interactions**: buttons and rows glow/scale subtly on interaction.

### System Performance
- **Search**: Real-time filtering with debounce and memoization (`useMemo`).
- **Loading**: Slower, smoother transitions (600ms) for a premium feel.
- **Rendering**: React functional components with hook-based state management.

## 6. Future Roadmap
- Cloud synchronization integration.
- Driver mobile app for real-time status updates.
- Advanced routing algorithms for trip optimization.
