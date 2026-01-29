import { db, getNextSequenceNumber } from './db';
import { postInvoice, postPayment } from '../services/financialService';

/**
 * Seeds comprehensive test data for dashboard and accounting system testing
 * This creates a realistic scenario with trips, shipments, invoices, and payments
 */
export async function seedTestData() {
    console.log('Starting test data seeding...');

    try {
        // Check if test data already exists
        const tripCount = await db.trips.count();
        if (tripCount > 0) {
            console.log('Test data already exists. Skipping...');
            return;
        }

        // Get reference data
        const customers = await db.customers.toArray();
        const locations = await db.locations.toArray();
        const vehicles = await db.vehicles.toArray();
        const drivers = await db.drivers.toArray();
        const chargeCodes = await db.chargeCodes.toArray();
        const taxRates = await db.taxRates.toArray();
        const vatRate = taxRates.find(t => t.code === 'VAT15');

        // Helper function to get random date in the past
        const getRandomPastDate = (daysAgo) => {
            const date = new Date();
            date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo));
            return date.toISOString().split('T')[0];
        };

        // Helper to get datetime
        const getRandomDateTime = (daysAgo) => {
            const date = new Date();
            date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo));
            date.setHours(Math.floor(Math.random() * 24));
            return date.toISOString();
        };

        // ========================================
        // CREATE SHIPMENTS (20 shipments)
        // ========================================
        console.log('Creating shipments...');
        const shipmentIds = [];

        for (let i = 0; i < 20; i++) {
            const customer = customers[i % customers.length];
            const status = i < 5 ? 'Created' : i < 10 ? 'Planned' : i < 15 ? 'In Transit' : 'Delivered';
            const createdDate = getRandomDateTime(60);

            const shipmentId = await db.shipments.add({
                shipmentNumber: await getNextSequenceNumber('shipment'),
                customerId: customer.id,
                customerName: customer.customerName,
                status: status,
                origin: locations[0].locationName,
                destination: locations[Math.floor(Math.random() * locations.length)].locationName,
                notes: `Test shipment ${i + 1}`,
                createdAt: createdDate,
                updatedAt: createdDate
            });

            shipmentIds.push(shipmentId);
        }

        // ========================================
        // CREATE TRIPS (15 trips)
        // ========================================
        console.log('Creating trips...');
        const tripIds = [];

        for (let i = 0; i < 15; i++) {
            const vehicle = vehicles[i % vehicles.length];
            const driver = drivers[i % drivers.length];
            const status = i < 3 ? 'Planned' : i < 8 ? 'In Transit' : 'Completed';
            const plannedDate = getRandomDateTime(45);

            const tripId = await db.trips.add({
                tripNumber: await getNextSequenceNumber('trip'),
                status: status,
                vehicleId: vehicle.registrationNumber,
                driverId: driver.lastName,
                plannedStartDate: plannedDate,
                actualStartDate: status !== 'Planned' ? plannedDate : null,
                notes: `Test trip ${i + 1}`,
                createdAt: plannedDate,
                updatedAt: plannedDate
            });

            tripIds.push(tripId);

            // Add stops to trip
            const numStops = 2 + Math.floor(Math.random() * 3); // 2-4 stops
            for (let s = 0; s < numStops; s++) {
                await db.stops.add({
                    tripId: tripId,
                    sequence: s + 1,
                    type: s === 0 ? 'Pickup' : s === numStops - 1 ? 'Delivery' : 'Waypoint',
                    locationId: locations[s % locations.length].id,
                    plannedTime: getRandomDateTime(40),
                    instructions: `Stop ${s + 1} instructions`
                });
            }

            // Link 1-3 shipments to this trip
            const numShipments = 1 + Math.floor(Math.random() * 3);
            for (let s = 0; s < numShipments && shipmentIds.length > 0; s++) {
                const shipmentId = shipmentIds.pop();
                await db.shipmentTrips.add({
                    tripId: tripId,
                    shipmentId: shipmentId
                });
            }
        }

        // ========================================
        // CREATE INVOICES (12 invoices with varying statuses)
        // ========================================
        console.log('Creating invoices...');
        const invoiceIds = [];

        // Get all shipments to link to invoices
        const allShipments = await db.shipments.toArray();

        for (let i = 0; i < 12; i++) {
            const customer = customers[i % customers.length];
            const invoiceDate = getRandomPastDate(90);
            const dueDate = new Date(invoiceDate);
            dueDate.setDate(dueDate.getDate() + 30);

            // Find a shipment for this customer to link
            const customerShipments = allShipments.filter(s => s.customerId === customer.id);
            const linkedShipment = customerShipments.length > 0
                ? customerShipments[i % customerShipments.length]
                : allShipments[i % allShipments.length];

            // Calculate amounts
            const freightCharge = chargeCodes.find(c => c.code === 'FREIGHT');
            const fuelCharge = chargeCodes.find(c => c.code === 'FUEL');
            const handlingCharge = chargeCodes.find(c => c.code === 'HANDLING');

            const freightAmount = 5000 + Math.random() * 15000;
            const fuelAmount = 500 + Math.random() * 2000;
            const handlingAmount = handlingCharge.defaultRate;

            const subtotal = freightAmount + fuelAmount + handlingAmount;
            const vat = subtotal * (vatRate.rate / 100);
            const total = subtotal + vat;

            const invoiceId = await db.invoices.add({
                invoiceNumber: await getNextSequenceNumber('invoice'),
                customerId: customer.id,
                shipmentId: linkedShipment ? linkedShipment.id : null, // Link to shipment
                status: 'Draft', // Will update after posting
                invoiceDate: invoiceDate,
                dueDate: dueDate.toISOString().split('T')[0],
                totalAmount: total,
                isPosted: false,
                createdAt: invoiceDate,
                updatedAt: invoiceDate
            });

            invoiceIds.push(invoiceId);

            // Add invoice lines
            await db.invoiceLines.bulkAdd([
                {
                    invoiceId: invoiceId,
                    chargeCodeId: freightCharge.id,
                    description: 'Freight Charges - Long Distance',
                    quantity: 1,
                    rate: freightAmount,
                    taxRateId: vatRate.id,
                    amount: freightAmount
                },
                {
                    invoiceId: invoiceId,
                    chargeCodeId: fuelCharge.id,
                    description: 'Fuel Surcharge',
                    quantity: 1,
                    rate: fuelAmount,
                    taxRateId: vatRate.id,
                    amount: fuelAmount
                },
                {
                    invoiceId: invoiceId,
                    chargeCodeId: handlingCharge.id,
                    description: 'Handling Fee',
                    quantity: 1,
                    rate: handlingAmount,
                    taxRateId: vatRate.id,
                    amount: handlingAmount
                }
            ]);

            // Finalize and Post some invoices (8 out of 12)
            if (i < 8) {
                await db.invoices.update(invoiceId, { status: 'Finalized' });

                try {
                    await postInvoice(invoiceId, 1); // Post with user ID 1
                    console.log(`Posted invoice ${i + 1}`);
                } catch (err) {
                    console.error(`Error posting invoice ${i + 1}:`, err);
                }
            }
        }

        // ========================================
        // CREATE PAYMENTS (5 payments)
        // ========================================
        console.log('Creating payments...');

        // Get posted invoices
        const postedInvoices = await db.invoices.filter(inv => inv.isPosted === true).toArray();

        for (let i = 0; i < 5 && i < postedInvoices.length; i++) {
            const invoice = postedInvoices[i];
            const paymentDate = getRandomPastDate(30);

            // Create payment for 100% of invoice amount
            const paymentAmount = invoice.totalAmount;

            const paymentId = await db.payments.add({
                paymentNumber: await getNextSequenceNumber('payment'),
                customerId: invoice.customerId,
                paymentDate: paymentDate,
                amount: paymentAmount,
                paymentMethod: i % 2 === 0 ? 'EFT' : 'Credit Card',
                reference: `REF${Math.floor(Math.random() * 100000)}`,
                notes: `Payment for invoice ${invoice.invoiceNumber}`,
                createdAt: paymentDate,
                isPosted: false
            });

            // Post payment
            try {
                await postPayment(paymentId, [{ invoiceId: invoice.id, amount: paymentAmount }], 1);

                // Update invoice status to Paid
                await db.invoices.update(invoice.id, { status: 'Paid' });

                console.log(`Posted payment ${i + 1}`);
            } catch (err) {
                console.error(`Error posting payment ${i + 1}:`, err);
            }
        }

        // ========================================
        // CREATE CREDIT NOTES (2 credit notes)
        // ========================================
        console.log('Creating credit notes...');

        const invoicesForCredit = postedInvoices.slice(5, 7); // Get 2 invoices

        for (let i = 0; i < invoicesForCredit.length; i++) {
            const invoice = invoicesForCredit[i];
            const invoiceLines = await db.invoiceLines.where('invoiceId').equals(invoice.id).toArray();

            // Credit 50% of the invoice
            const creditAmount = invoice.totalAmount * 0.5;

            const creditNoteId = await db.creditNotes.add({
                creditNoteNumber: await getNextSequenceNumber('creditNote'),
                invoiceId: invoice.id,
                customerId: invoice.customerId,
                status: 'Finalized',
                creditDate: getRandomPastDate(20),
                totalAmount: creditAmount,
                reasonCode: 'Service Failure',
                notes: 'Partial credit for service issues',
                isPosted: false,
                createdAt: new Date().toISOString()
            });

            // Add credit note lines (50% of each invoice line)
            const creditLines = invoiceLines.map(line => ({
                creditNoteId: creditNoteId,
                invoiceLineId: line.id,
                chargeCodeId: line.chargeCodeId,
                description: line.description,
                quantity: line.quantity * 0.5,
                rate: line.rate,
                taxRateId: line.taxRateId,
                amount: line.amount * 0.5
            }));

            await db.creditNoteLines.bulkAdd(creditLines);

            // Post credit note
            try {
                const { postCreditNote } = await import('../services/financialService');
                await postCreditNote(creditNoteId, 1);
                console.log(`Posted credit note ${i + 1}`);
            } catch (err) {
                console.error(`Error posting credit note ${i + 1}:`, err);
            }
        }

        console.log('Test data seeding completed successfully!');
        console.log(`Created: ${shipmentIds.length} shipments, ${tripIds.length} trips, ${invoiceIds.length} invoices`);

    } catch (error) {
        console.error('Error seeding test data:', error);
        throw error;
    }
}
