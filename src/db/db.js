import Dexie from 'dexie';

// Initialize Dexie database
export const db = new Dexie('TransportManagementSystem');

// Define database schema
db.version(1).stores({
    // Core tables
    users: '++id, email, username, role',
    auditLogs: '++id, timestamp, userId, entityType, entityId, action',

    // Transport operations
    trips: '++id, tripNumber, status, vehicleId, trailerId, driverId, plannedStartDate, actualStartDate, createdAt',
    stops: '++id, tripId, sequence, type, locationId, plannedTime, actualTime',
    shipments: '++id, shipmentNumber, customerId, status, origin, destination, createdAt',
    shipmentTrips: '++id, shipmentId, tripId',

    // Financial configuration
    glAccounts: '++id, accountCode, accountName, accountType, isActive',
    chargeCodes: '++id, code, description, glAccountId, defaultRate',
    taxRates: '++id, code, description, rate, isActive',

    // Financial transactions
    invoices: '++id, invoiceNumber, customerId, status, invoiceDate, dueDate, totalAmount, isPosted, createdAt',
    invoiceLines: '++id, invoiceId, chargeCodeId, description, quantity, rate, taxRateId, amount',
    creditNotes: '++id, creditNoteNumber, invoiceId, customerId, status, creditDate, totalAmount, reasonCode, isPosted, createdAt',
    creditNoteLines: '++id, creditNoteId, invoiceLineId, chargeCodeId, description, quantity, rate, taxRateId, amount',
    journalEntries: '++id, entryNumber, entryDate, sourceType, sourceId, description, isPosted, createdAt',
    journalEntryLines: '++id, journalEntryId, glAccountId, debit, credit, description',
    payments: '++id, paymentNumber, customerId, paymentDate, amount, paymentMethod, reference, createdAt',
    paymentAllocations: '++id, paymentId, invoiceId, amount',

    // Document management
    documents: '++id, fileName, fileType, fileSize, fileData, uploadedBy, uploadedAt',
    documentLinks: '++id, documentId, entityType, entityId',

    // System configuration
    customers: '++id, customerCode, customerName, email, phone, address, creditLimit, isActive',
    locations: '++id, locationCode, locationName, address, contactName, contactPhone',
    vehicles: '++id, registrationNumber, vehicleType, capacity, isActive',
    trailers: '++id, registrationNumber, trailerType, capacity, isActive',
    drivers: '++id, driverCode, firstName, lastName, licenseNumber, phone, isActive',
    accountingPeriods: '++id, periodName, startDate, endDate, isLocked',

    // User preferences
    userPreferences: '++id, &userId'
});

// ===================================
// INITIAL DATA SEEDING
// ===================================

export async function seedInitialData() {
    // Check if data already exists
    const userCount = await db.users.count();
    if (userCount > 0) {
        console.log('Database already seeded');

        // MIGRATION: Add passwords to existing users if they don't have them
        const usersWithoutPasswords = await db.users.filter(u => !u.password).toArray();
        if (usersWithoutPasswords.length > 0) {
            console.log('Migrating users: adding default passwords...');
            for (const user of usersWithoutPasswords) {
                // Set default password based on username or role
                let defaultPassword = 'password123';
                if (user.username === 'admin' || user.role === 'admin') {
                    defaultPassword = 'admin123';
                } else if (user.username) {
                    defaultPassword = user.username + '123';
                }
                await db.users.update(user.id, { password: defaultPassword });
                console.log(`Added password to user: ${user.username}`);
            }
        }
        return;
    }


    console.log('Seeding initial data...');

    // Create default users with different roles
    await db.users.bulkAdd([
        {
            email: 'admin@tms.com',
            username: 'admin',
            password: 'admin123',
            role: 'admin',
            firstName: 'System',
            lastName: 'Administrator',
            isActive: true,
            createdAt: new Date().toISOString()
        },
        {
            email: 'manager@tms.com',
            username: 'manager',
            password: 'manager123',
            role: 'manager',
            firstName: 'John',
            lastName: 'Manager',
            isActive: true,
            createdAt: new Date().toISOString()
        },
        {
            email: 'operator@tms.com',
            username: 'operator',
            password: 'operator123',
            role: 'operator',
            firstName: 'Jane',
            lastName: 'Operator',
            isActive: true,
            createdAt: new Date().toISOString()
        },
        {
            email: 'accountant@tms.com',
            username: 'accountant',
            password: 'accountant123',
            role: 'accountant',
            firstName: 'Mike',
            lastName: 'Finance',
            isActive: true,
            createdAt: new Date().toISOString()
        },
        {
            email: 'viewer@tms.com',
            username: 'viewer',
            password: 'viewer123',
            role: 'viewer',
            firstName: 'Sarah',
            lastName: 'Read',
            isActive: true,
            createdAt: new Date().toISOString()
        }
    ]);

    // Create Chart of Accounts
    const glAccounts = [
        { accountCode: '1100', accountName: 'Accounts Receivable', accountType: 'Asset', isActive: true },
        { accountCode: '1200', accountName: 'Bank Account', accountType: 'Asset', isActive: true },
        { accountCode: '2100', accountName: 'VAT Payable', accountType: 'Liability', isActive: true },
        { accountCode: '4000', accountName: 'Freight Revenue', accountType: 'Revenue', isActive: true },
        { accountCode: '4100', accountName: 'Fuel Surcharge Revenue', accountType: 'Revenue', isActive: true },
        { accountCode: '4200', accountName: 'Handling Revenue', accountType: 'Revenue', isActive: true },
        { accountCode: '4300', accountName: 'Waiting Time Revenue', accountType: 'Revenue', isActive: true },
        { accountCode: '5000', accountName: 'Cost of Sales', accountType: 'Expense', isActive: true },
    ];

    for (const account of glAccounts) {
        await db.glAccounts.add(account);
    }

    // Create Tax Rates
    await db.taxRates.bulkAdd([
        { code: 'VAT15', description: 'Standard VAT 15%', rate: 15, isActive: true },
        { code: 'VAT0', description: 'Zero-rated VAT', rate: 0, isActive: true },
        { code: 'EXEMPT', description: 'VAT Exempt', rate: 0, isActive: true }
    ]);

    // Create Charge Codes
    const freightAccount = await db.glAccounts.where('accountCode').equals('4000').first();
    const fuelAccount = await db.glAccounts.where('accountCode').equals('4100').first();
    const handlingAccount = await db.glAccounts.where('accountCode').equals('4200').first();
    const waitingAccount = await db.glAccounts.where('accountCode').equals('4300').first();

    await db.chargeCodes.bulkAdd([
        { code: 'FREIGHT', description: 'Freight Charges', glAccountId: freightAccount.id, defaultRate: 0, isActive: true },
        { code: 'FUEL', description: 'Fuel Surcharge', glAccountId: fuelAccount.id, defaultRate: 0, isActive: true },
        { code: 'HANDLING', description: 'Handling Fee', glAccountId: handlingAccount.id, defaultRate: 50, isActive: true },
        { code: 'WAITING', description: 'Waiting Time', glAccountId: waitingAccount.id, defaultRate: 100, isActive: true },
        { code: 'STORAGE', description: 'Storage Fee', glAccountId: handlingAccount.id, defaultRate: 75, isActive: true },
    ]);

    // Create sample customers
    await db.customers.bulkAdd([
        {
            customerCode: 'CUST001',
            customerName: 'ABC Logistics Ltd',
            email: 'accounts@abclogistics.com',
            phone: '+27 11 123 4567',
            address: '123 Main Road, Johannesburg, 2000',
            creditLimit: 50000,
            isActive: true,
            createdAt: new Date().toISOString()
        },
        {
            customerCode: 'CUST002',
            customerName: 'XYZ Trading Co',
            email: 'finance@xyztrading.com',
            phone: '+27 21 987 6543',
            address: '456 Industrial Ave, Cape Town, 8001',
            creditLimit: 75000,
            isActive: true,
            createdAt: new Date().toISOString()
        },
        {
            customerCode: 'CUST003',
            customerName: 'Global Freight Solutions',
            email: 'billing@globalfreight.com',
            phone: '+27 31 555 1234',
            address: '789 Harbor Road, Durban, 4001',
            creditLimit: 100000,
            isActive: true,
            createdAt: new Date().toISOString()
        }
    ]);

    // Create sample locations
    await db.locations.bulkAdd([
        {
            locationCode: 'JHB-DEPOT',
            locationName: 'Johannesburg Main Depot',
            address: '100 Depot Street, Johannesburg, 2001',
            contactName: 'John Smith',
            contactPhone: '+27 11 111 1111'
        },
        {
            locationCode: 'CPT-DEPOT',
            locationName: 'Cape Town Depot',
            address: '200 Port Road, Cape Town, 8002',
            contactName: 'Sarah Jones',
            contactPhone: '+27 21 222 2222'
        },
        {
            locationCode: 'DBN-DEPOT',
            locationName: 'Durban Depot',
            address: '300 Wharf Street, Durban, 4002',
            contactName: 'Mike Brown',
            contactPhone: '+27 31 333 3333'
        },
        {
            locationCode: 'WAREHOUSE-A',
            locationName: 'Customer Warehouse A',
            address: '50 Industrial Park, Midrand, 1685',
            contactName: 'Lisa White',
            contactPhone: '+27 11 444 4444'
        }
    ]);

    // Create sample vehicles
    await db.vehicles.bulkAdd([
        {
            registrationNumber: 'ABC 123 GP',
            vehicleType: 'Truck - 10 Ton',
            capacity: 10000,
            isActive: true
        },
        {
            registrationNumber: 'XYZ 456 GP',
            vehicleType: 'Truck - 20 Ton',
            capacity: 20000,
            isActive: true
        },
        {
            registrationNumber: 'DEF 789 WC',
            vehicleType: 'Van - 3 Ton',
            capacity: 3000,
            isActive: true
        }
    ]);

    // Create sample trailers
    await db.trailers.bulkAdd([
        {
            registrationNumber: 'TRL 001 GP',
            trailerType: 'Flatbed - 12m',
            capacity: 30000,
            isActive: true
        },
        {
            registrationNumber: 'TRL 002 GP',
            trailerType: 'Refrigerated - 12m',
            capacity: 28000,
            isActive: true
        },
        {
            registrationNumber: 'TRL 003 WC',
            trailerType: 'Tautliner - Superlink',
            capacity: 36000,
            isActive: true
        }
    ]);

    // Create sample drivers
    await db.drivers.bulkAdd([
        {
            driverCode: 'DRV001',
            firstName: 'James',
            lastName: 'Wilson',
            licenseNumber: 'LIC123456',
            phone: '+27 82 111 1111',
            isActive: true
        },
        {
            driverCode: 'DRV002',
            firstName: 'Mary',
            lastName: 'Johnson',
            licenseNumber: 'LIC789012',
            phone: '+27 82 222 2222',
            isActive: true
        },
        {
            driverCode: 'DRV003',
            firstName: 'David',
            lastName: 'Miller',
            licenseNumber: 'LIC345678',
            phone: '+27 82 333 3333',
            isActive: true
        }
    ]);

    // More dummy drivers
    await db.drivers.bulkAdd([
        {
            driverCode: 'DRV004',
            firstName: 'Sarah',
            lastName: 'Connor',
            licenseNumber: 'LIC998877',
            phone: '+27 82 444 4444',
            isActive: true
        },
        {
            driverCode: 'DRV005',
            firstName: 'John',
            lastName: 'Rambo',
            licenseNumber: 'LIC556677',
            phone: '+27 82 555 5555',
            isActive: true
        }
    ]);

    // Create accounting period
    const currentYear = new Date().getFullYear();
    await db.accountingPeriods.add({
        periodName: `${currentYear} - Period 1`,
        startDate: `${currentYear}-01-01`,
        endDate: `${currentYear}-12-31`,
        isLocked: false
    });

    console.log('Initial data seeded successfully');
}

// ===================================
// DATABASE HELPER FUNCTIONS
// ===================================

// Generate next sequence number for entities
export async function getNextSequenceNumber(entityType) {
    const prefix = {
        trip: 'TRP',
        shipment: 'SHP',
        invoice: 'INV',
        creditNote: 'CN',
        payment: 'PMT',
        journal: 'JE'
    }[entityType] || 'DOC';

    const year = new Date().getFullYear();
    const table = {
        trip: db.trips,
        shipment: db.shipments,
        invoice: db.invoices,
        creditNote: db.creditNotes,
        payment: db.payments,
        journal: db.journalEntries
    }[entityType];

    const count = await table.count();
    const sequence = String(count + 1).padStart(6, '0');

    return `${prefix}${year}${sequence}`;
}

// Check if accounting period is locked
export async function isPeriodLocked(date) {
    const period = await db.accountingPeriods
        .where('startDate').belowOrEqual(date)
        .and(p => p.endDate >= date)
        .first();

    return period ? period.isLocked : false;
}

// Validate referential integrity
export async function canDeleteEntity(entityType, entityId) {
    const checks = {
        trip: async (id) => {
            const shipmentCount = await db.shipmentTrips.where('tripId').equals(id).count();
            return { canDelete: shipmentCount === 0, reason: 'Trip has linked shipments' };
        },
        shipment: async (id) => {
            const invoiceLines = await db.invoiceLines.toArray();
            const hasInvoices = invoiceLines.some(line => {
                // Check if any invoice line references this shipment
                return line.description && line.description.includes(`SHP${id}`);
            });
            return { canDelete: !hasInvoices, reason: 'Shipment has generated invoices' };
        },
        invoice: async (id) => {
            const invoice = await db.invoices.get(id);
            return { canDelete: !invoice.isPosted, reason: 'Posted invoices cannot be deleted' };
        },
        creditNote: async (id) => {
            const creditNote = await db.creditNotes.get(id);
            return { canDelete: !creditNote.isPosted, reason: 'Posted credit notes cannot be deleted' };
        }
    };

    if (checks[entityType]) {
        return await checks[entityType](entityId);
    }

    return { canDelete: true };
}

export default db;
