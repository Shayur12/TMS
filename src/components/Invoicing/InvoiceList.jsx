import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../db/db';
import ListFilter from '../Common/ListFilter';

export default function InvoiceList() {
    const navigate = useNavigate();
    const [invoices, setInvoices] = useState([]);
    const [customers, setCustomers] = useState({});
    const [shipments, setShipments] = useState({});
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadInvoices();
    }, []);

    async function loadInvoices() {
        try {
            const allInvoices = await db.invoices.reverse().sortBy('createdAt');
            setInvoices(allInvoices);

            // Load customers for name lookup
            const custs = await db.customers.toArray();
            const custMap = {};
            custs.forEach(c => custMap[c.id] = c.customerName);
            setCustomers(custMap);

            // Load shipments for number lookup
            const ships = await db.shipments.toArray();
            const shipMap = {};
            ships.forEach(s => shipMap[s.id] = s.shipmentNumber);
            setShipments(shipMap);

        } catch (error) {
            console.error("Failed to load invoices", error);
        } finally {
            setLoading(false);
        }
    }

    // Filter and search logic
    const filteredInvoices = useMemo(() => {
        let result = invoices;

        // Apply status filter
        if (filter !== 'All') {
            result = result.filter(i => i.status === filter);
        }

        // Apply search filter
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            result = result.filter(inv =>
                inv.invoiceNumber.toLowerCase().includes(lowerSearch) ||
                (customers[inv.customerId] || '').toLowerCase().includes(lowerSearch) ||
                (shipments[inv.shipmentId] || '').toLowerCase().includes(lowerSearch) ||
                inv.totalAmount.toString().includes(lowerSearch)
            );
        }

        return result;
    }, [invoices, filter, searchTerm, customers, shipments]);

    // Calculate counts for filter buttons
    const filterCounts = useMemo(() => {
        const counts = {
            All: invoices.length,
            Draft: 0,
            Finalized: 0,
            Posted: 0,
            Paid: 0
        };
        invoices.forEach(inv => {
            if (counts[inv.status] !== undefined) {
                counts[inv.status]++;
            }
        });
        return counts;
    }, [invoices]);

    const filterButtons = ['All', 'Draft', 'Finalized', 'Posted', 'Paid'].map(status => ({
        label: status,
        value: status,
        active: filter === status,
        count: filterCounts[status]
    }));

    function getStatusStyle(status) {
        switch (status) {
            case 'Draft': return 'badge-secondary';
            case 'Finalized': return 'badge-info';
            case 'Posted': return 'badge-success';
            case 'Paid': return 'badge-primary';
            case 'Cancelled': return 'badge-danger';
            default: return 'badge-secondary';
        }
    }

    if (loading) return <div className="p-6">Loading Invoices...</div>;

    return (
        <div className="container">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1>Invoicing</h1>
                    <p>Manage customer billing and revenue</p>
                </div>
                <button className="btn btn-primary" onClick={() => navigate('/invoices/new')}>
                    <span>+</span> New Invoice
                </button>
            </div>

            <div className="card">
                <ListFilter
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    filterButtons={filterButtons}
                    onFilterChange={setFilter}
                    placeholder="Search invoices..."
                />

                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Invoice #</th>
                                <th>Shipment #</th>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Due Date</th>
                                <th>Status</th>
                                <th className="text-right">Amount</th>
                                <th className="text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredInvoices.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-8 text-secondary">
                                        {searchTerm ? 'No invoices match your search.' : 'No invoices found.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredInvoices.map(inv => (
                                    <tr key={inv.id} onClick={() => navigate(`/invoices/${inv.id}`)} style={{ cursor: 'pointer' }}>
                                        <td className="font-medium text-primary">{inv.invoiceNumber}</td>
                                        <td className="text-secondary">{shipments[inv.shipmentId] || '-'}</td>
                                        <td>{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                                        <td>{customers[inv.customerId] || 'Unknown'}</td>
                                        <td>{new Date(inv.dueDate).toLocaleDateString()}</td>
                                        <td><span className={`badge ${getStatusStyle(inv.status)}`}>{inv.status}</span></td>
                                        <td className="text-right font-medium">R {inv.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                        <td className="text-right">
                                            <button className="btn btn-sm btn-ghost">View</button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

