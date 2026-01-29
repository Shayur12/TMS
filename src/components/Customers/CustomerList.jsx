import React, { useEffect, useState, useMemo } from 'react';
import { db } from '../../db/db';
import ListFilter from '../Common/ListFilter';

export default function CustomerList() {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');

    // Form state
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        customerCode: '',
        customerName: '',
        email: '',
        phone: '',
        address: '',
        creditLimit: 50000,
        isActive: true
    });

    useEffect(() => {
        loadCustomers();
    }, []);

    async function loadCustomers() {
        try {
            const all = await db.customers.toArray();
            setCustomers(all);
        } catch (error) {
            console.error("Failed to load customers", error);
        } finally {
            setLoading(false);
        }
    }

    function openAddForm() {
        setEditingId(null);
        setErrors({});
        setFormData({
            customerCode: '',
            customerName: '',
            email: '',
            phone: '',
            address: '',
            creditLimit: 50000,
            isActive: true
        });
        setShowForm(true);
    }

    function openEditForm(customer) {
        setEditingId(customer.id);
        setErrors({});
        setFormData(customer);
        setShowForm(true);
    }

    function validateForm() {
        const newErrors = {};
        if (!formData.customerCode.trim()) {
            newErrors.customerCode = 'Customer Code is required';
        }
        if (!formData.customerName.trim()) {
            newErrors.customerName = 'Customer Name is required';
        }
        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Invalid email format';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validateForm()) {
            return;
        }

        try {
            const data = {
                ...formData,
                creditLimit: parseFloat(formData.creditLimit) || 0
            };

            if (editingId) {
                await db.customers.update(editingId, data);
            } else {
                await db.customers.add(data);
            }
            setShowForm(false);
            loadCustomers();
        } catch (error) {
            console.error("Error saving customer:", error);
            alert("Failed to save customer. Please try again.");
        }
    }

    async function handleDelete(id) {
        if (window.confirm('Are you sure you want to delete this customer?')) {
            await db.customers.delete(id);
            loadCustomers();
        }
    }

    // Filter and search logic
    const filteredCustomers = useMemo(() => {
        let result = customers;

        // Apply status filter
        if (statusFilter === 'Active') {
            result = result.filter(c => c.isActive);
        } else if (statusFilter === 'Inactive') {
            result = result.filter(c => !c.isActive);
        }

        // Apply search filter
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            result = result.filter(c =>
                (c.customerCode || '').toLowerCase().includes(lowerSearch) ||
                (c.customerName || '').toLowerCase().includes(lowerSearch) ||
                (c.email || '').toLowerCase().includes(lowerSearch) ||
                (c.phone || '').toLowerCase().includes(lowerSearch)
            );
        }

        return result;
    }, [customers, statusFilter, searchTerm]);

    // Calculate counts for filter buttons
    const filterCounts = useMemo(() => ({
        All: customers.length,
        Active: customers.filter(c => c.isActive).length,
        Inactive: customers.filter(c => !c.isActive).length
    }), [customers]);

    const filterButtons = ['All', 'Active', 'Inactive'].map(status => ({
        label: status,
        value: status,
        active: statusFilter === status,
        count: filterCounts[status]
    }));

    if (loading) return <div className="p-6">Loading customers...</div>;

    return (
        <div className="container">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1>Customers</h1>
                    <p>Manage client accounts and credit limits</p>
                </div>
                <button className="btn btn-primary" onClick={openAddForm}>
                    <span>+</span> New Customer
                </button>
            </div>

            {/* Add/Edit Form Modal */}
            {showForm && (
                <div className="card p-6 mb-6">
                    <h3 className="mb-4">{editingId ? 'Edit Customer' : 'Add New Customer'}</h3>
                    <form onSubmit={handleSubmit}>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="form-label form-label-required">Customer Code</label>
                                <input
                                    type="text"
                                    className={`form-input ${errors.customerCode ? 'border-danger' : ''}`}
                                    value={formData.customerCode}
                                    onChange={e => setFormData({ ...formData, customerCode: e.target.value })}
                                    placeholder="e.g. CUST001"
                                />
                                {errors.customerCode && <span className="text-danger text-sm">{errors.customerCode}</span>}
                            </div>
                            <div>
                                <label className="form-label form-label-required">Customer Name</label>
                                <input
                                    type="text"
                                    className={`form-input ${errors.customerName ? 'border-danger' : ''}`}
                                    value={formData.customerName}
                                    onChange={e => setFormData({ ...formData, customerName: e.target.value })}
                                    placeholder="e.g. Acme Corporation"
                                />
                                {errors.customerName && <span className="text-danger text-sm">{errors.customerName}</span>}
                            </div>
                            <div>
                                <label className="form-label">Email</label>
                                <input
                                    type="email"
                                    className={`form-input ${errors.email ? 'border-danger' : ''}`}
                                    value={formData.email}
                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="e.g. accounts@company.com"
                                />
                                {errors.email && <span className="text-danger text-sm">{errors.email}</span>}
                            </div>
                            <div>
                                <label className="form-label">Phone</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.phone}
                                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                    placeholder="e.g. +27 11 123 4567"
                                />
                            </div>
                            <div className="col-span-2">
                                <label className="form-label">Address</label>
                                <textarea
                                    className="form-textarea"
                                    value={formData.address}
                                    onChange={e => setFormData({ ...formData, address: e.target.value })}
                                    placeholder="Full billing address"
                                    rows={3}
                                />
                            </div>
                            <div>
                                <label className="form-label">Credit Limit (R)</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.creditLimit}
                                    onChange={e => setFormData({ ...formData, creditLimit: e.target.value })}
                                />
                            </div>
                            <div className="flex items-center gap-2 pt-6">
                                <input
                                    type="checkbox"
                                    id="customerActive"
                                    checked={formData.isActive}
                                    onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                                />
                                <label htmlFor="customerActive">Active</label>
                            </div>
                        </div>
                        <div className="flex gap-2 mt-6">
                            <button type="submit" className="btn btn-primary">
                                {editingId ? 'Update Customer' : 'Create Customer'}
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="card">
                <ListFilter
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    filterButtons={filterButtons}
                    onFilterChange={setStatusFilter}
                    placeholder="Search customers..."
                />

                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Credit Limit</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCustomers.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-8 text-secondary">
                                        {searchTerm ? 'No customers match your search.' : 'No customers found. Click "New Customer" to add one.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredCustomers.map(c => (
                                    <tr key={c.id}>
                                        <td className="font-medium text-primary">{c.customerCode}</td>
                                        <td>{c.customerName}</td>
                                        <td>{c.email}</td>
                                        <td>{c.phone}</td>
                                        <td>R {c.creditLimit?.toLocaleString()}</td>
                                        <td>
                                            <span className={`badge ${c.isActive ? 'badge-success' : 'badge-secondary'}`}>
                                                {c.isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td>
                                            <button className="btn btn-ghost btn-sm" onClick={() => openEditForm(c)}>Edit</button>
                                            <button className="btn btn-ghost btn-sm text-danger" onClick={() => handleDelete(c.id)}>Delete</button>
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
