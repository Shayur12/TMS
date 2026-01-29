import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../db/db';
import ListFilter from '../Common/ListFilter';

export default function CreditNoteList() {
    const navigate = useNavigate();
    const [creditNotes, setCreditNotes] = useState([]);
    const [invoices, setInvoices] = useState({});
    const [customers, setCustomers] = useState({});
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        try {
            const allCNs = await db.creditNotes.reverse().sortBy('createdAt');
            setCreditNotes(allCNs);

            const [allInvoices, allCustomers] = await Promise.all([
                db.invoices.toArray(),
                db.customers.toArray()
            ]);

            const invMap = {};
            allInvoices.forEach(i => invMap[i.id] = i.invoiceNumber);
            setInvoices(invMap);

            const custMap = {};
            allCustomers.forEach(c => custMap[c.id] = c.customerName);
            setCustomers(custMap);

        } catch (error) {
            console.error("Failed to load credit notes", error);
        } finally {
            setLoading(false);
        }
    }

    // Filter and search logic
    const filteredCreditNotes = useMemo(() => {
        let result = creditNotes;

        // Apply status filter
        if (statusFilter !== 'All') {
            result = result.filter(cn => cn.status === statusFilter);
        }

        // Apply search filter
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            result = result.filter(cn =>
                cn.creditNoteNumber.toLowerCase().includes(lowerSearch) ||
                (invoices[cn.invoiceId] || '').toLowerCase().includes(lowerSearch) ||
                (customers[cn.customerId] || '').toLowerCase().includes(lowerSearch) ||
                cn.reasonCode.toLowerCase().includes(lowerSearch)
            );
        }

        return result;
    }, [creditNotes, statusFilter, searchTerm, invoices, customers]);

    // Calculate counts for filter buttons
    const filterCounts = useMemo(() => {
        const counts = {
            All: creditNotes.length,
            Draft: 0,
            Finalized: 0,
            Posted: 0
        };
        creditNotes.forEach(cn => {
            if (counts[cn.status] !== undefined) {
                counts[cn.status]++;
            }
        });
        return counts;
    }, [creditNotes]);

    const filterButtons = ['All', 'Draft', 'Finalized', 'Posted'].map(status => ({
        label: status,
        value: status,
        active: statusFilter === status,
        count: filterCounts[status]
    }));

    if (loading) return <div className="p-6">Loading Credit Notes...</div>;

    return (
        <div className="container">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1>Credit Notes</h1>
                    <p>Financial adjustments and return credits</p>
                </div>
                <button className="btn btn-primary" onClick={() => navigate('/credit-notes/new')}>
                    <span>+</span> New Credit Note
                </button>
            </div>

            <div className="card">
                <ListFilter
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    filterButtons={filterButtons}
                    onFilterChange={setStatusFilter}
                    placeholder="Search credit notes..."
                />

                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>CN #</th>
                                <th>Date</th>
                                <th>Original Invoice</th>
                                <th>Customer</th>
                                <th>Reason</th>
                                <th>Status</th>
                                <th className="text-right">Amount</th>
                                <th className="text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCreditNotes.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-8 text-secondary">
                                        {searchTerm ? 'No credit notes match your search.' : 'No credit notes found.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredCreditNotes.map(cn => (
                                    <tr key={cn.id} onClick={() => navigate(`/credit-notes/${cn.id}`)} style={{ cursor: 'pointer' }}>
                                        <td className="font-medium text-danger">{cn.creditNoteNumber}</td>
                                        <td>{new Date(cn.creditDate).toLocaleDateString()}</td>
                                        <td>{invoices[cn.invoiceId] || cn.invoiceId}</td>
                                        <td>{customers[cn.customerId]}</td>
                                        <td>{cn.reasonCode}</td>
                                        <td>
                                            <span className={`badge ${cn.status === 'Posted' ? 'badge-success' : 'badge-secondary'
                                                }`}>
                                                {cn.status}
                                            </span>
                                        </td>
                                        <td className="text-right font-medium">R {cn.totalAmount.toFixed(2)}</td>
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
