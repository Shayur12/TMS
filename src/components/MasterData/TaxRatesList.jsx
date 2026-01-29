import React, { useEffect, useState } from 'react';
import { db } from '../../db/db';

export default function TaxRatesList() {
    const [taxRates, setTaxRates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        code: '',
        description: '',
        rate: '',
        isActive: true
    });

    useEffect(() => {
        loadTaxRates();
    }, []);

    async function loadTaxRates() {
        setLoading(true);
        const data = await db.taxRates.toArray();
        setTaxRates(data);
        setLoading(false);
    }

    function openAddForm() {
        setEditingId(null);
        setFormData({ code: '', description: '', rate: '', isActive: true });
        setShowForm(true);
    }

    function openEditForm(rate) {
        setEditingId(rate.id);
        setFormData(rate);
        setShowForm(true);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        const data = {
            ...formData,
            rate: parseFloat(formData.rate) || 0
        };

        if (editingId) {
            await db.taxRates.update(editingId, data);
        } else {
            await db.taxRates.add(data);
        }
        setShowForm(false);
        loadTaxRates();
    }

    async function handleDelete(id) {
        if (window.confirm('Are you sure you want to delete this tax rate?')) {
            await db.taxRates.delete(id);
            loadTaxRates();
        }
    }

    if (loading) return <div className="p-4">Loading tax rates...</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h2>Tax Rates</h2>
                <button className="btn btn-primary" onClick={openAddForm}>Add Tax Rate</button>
            </div>

            {showForm && (
                <div className="card p-4 mb-4">
                    <h3 className="mb-4">{editingId ? 'Edit Tax Rate' : 'Add Tax Rate'}</h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="form-label">Code</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.code}
                                onChange={e => setFormData({ ...formData, code: e.target.value })}
                                required
                                placeholder="e.g. VAT15"
                            />
                        </div>
                        <div>
                            <label className="form-label">Rate (%)</label>
                            <input
                                type="number"
                                className="form-input"
                                value={formData.rate}
                                onChange={e => setFormData({ ...formData, rate: e.target.value })}
                                step="0.01"
                                required
                            />
                        </div>
                        <div className="col-span-2">
                            <label className="form-label">Description</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.description}
                                onChange={e => setFormData({ ...formData, description: e.target.value })}
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="isActive"
                                checked={formData.isActive}
                                onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                            />
                            <label htmlFor="isActive">Active</label>
                        </div>
                        <div className="col-span-2 flex gap-2">
                            <button type="submit" className="btn btn-primary">Save</button>
                            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="table-container">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Code</th>
                            <th>Description</th>
                            <th>Rate</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {taxRates.map(t => (
                            <tr key={t.id}>
                                <td className="font-medium">{t.code}</td>
                                <td>{t.description}</td>
                                <td>{t.rate}%</td>
                                <td>
                                    <span className={`badge ${t.isActive ? 'badge-success' : 'badge-secondary'}`}>
                                        {t.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td>
                                    <button className="btn btn-ghost btn-sm" onClick={() => openEditForm(t)}>Edit</button>
                                    <button className="btn btn-ghost btn-sm text-danger" onClick={() => handleDelete(t.id)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                        {taxRates.length === 0 && (
                            <tr>
                                <td colSpan="5" className="text-center text-secondary p-8">No tax rates found.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
