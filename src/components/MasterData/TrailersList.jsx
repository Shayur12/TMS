import React, { useEffect, useState } from 'react';
import { db } from '../../db/db';

export default function TrailersList() {
    const [trailers, setTrailers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        registrationNumber: '',
        trailerType: '',
        capacity: '',
        isActive: true
    });

    useEffect(() => {
        loadTrailers();
    }, []);

    async function loadTrailers() {
        try {
            setLoading(true);
            const data = await db.trailers.toArray();
            setTrailers(data);
        } catch (error) {
            console.error("Error loading trailers:", error);
        } finally {
            setLoading(false);
        }
    }

    function openAddForm() {
        setEditingId(null);
        setErrors({});
        setFormData({ registrationNumber: '', trailerType: '', capacity: '', isActive: true });
        setShowForm(true);
    }

    function openEditForm(trailer) {
        setEditingId(trailer.id);
        setErrors({});
        setFormData(trailer);
        setShowForm(true);
    }

    function validateForm() {
        const newErrors = {};
        if (!formData.registrationNumber.trim()) {
            newErrors.registrationNumber = 'Registration Number is required';
        }
        if (!formData.trailerType) {
            newErrors.trailerType = 'Trailer Type is required';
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
                capacity: parseFloat(formData.capacity) || 0
            };

            if (editingId) {
                await db.trailers.update(editingId, data);
            } else {
                await db.trailers.add(data);
            }
            setShowForm(false);
            loadTrailers();
        } catch (error) {
            console.error("Error saving trailer:", error);
            alert("Failed to save trailer. Please try again.");
        }
    }

    async function handleDelete(id) {
        if (window.confirm('Are you sure you want to delete this trailer?')) {
            try {
                await db.trailers.delete(id);
                loadTrailers();
            } catch (error) {
                console.error("Error deleting trailer:", error);
                alert("Failed to delete trailer.");
            }
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h2>Trailers</h2>
                <button className="btn btn-primary" onClick={openAddForm}>Add Trailer</button>
            </div>

            {showForm && (
                <div className="card p-4 mb-4">
                    <h3 className="mb-4">{editingId ? 'Edit Trailer' : 'Add Trailer'}</h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="form-label form-label-required">Registration Number</label>
                            <input
                                type="text"
                                className={`form-input ${errors.registrationNumber ? 'border-danger' : ''}`}
                                value={formData.registrationNumber}
                                onChange={e => setFormData({ ...formData, registrationNumber: e.target.value })}
                                placeholder="e.g. ABC 123 GP"
                            />
                            {errors.registrationNumber && <span className="text-danger text-sm">{errors.registrationNumber}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">Trailer Type</label>
                            <select
                                className={`form-select ${errors.trailerType ? 'border-danger' : ''}`}
                                value={formData.trailerType}
                                onChange={e => setFormData({ ...formData, trailerType: e.target.value })}
                            >
                                <option value="">Select Type</option>
                                <option>Flatbed - 12m</option>
                                <option>Flatbed - 6m</option>
                                <option>Tautliner - 12m</option>
                                <option>Tautliner - Superlink</option>
                                <option>Refrigerated - 12m</option>
                                <option>Refrigerated - 6m</option>
                                <option>Tanker - Fuel</option>
                                <option>Tanker - Food Grade</option>
                                <option>Container - 12m</option>
                                <option>Lowbed</option>
                            </select>
                            {errors.trailerType && <span className="text-danger text-sm">{errors.trailerType}</span>}
                        </div>
                        <div>
                            <label className="form-label">Capacity (kg)</label>
                            <input
                                type="number"
                                className="form-input"
                                value={formData.capacity}
                                onChange={e => setFormData({ ...formData, capacity: e.target.value })}
                                placeholder="e.g. 30000"
                            />
                        </div>
                        <div className="flex items-center gap-2 pt-6">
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
                            <th>Registration</th>
                            <th>Type</th>
                            <th>Capacity (kg)</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="5" className="text-center text-secondary p-8">Loading trailers...</td>
                            </tr>
                        ) : trailers.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="text-center text-secondary p-8">No trailers found. Click "Add Trailer" to create one.</td>
                            </tr>
                        ) : (
                            trailers.map(t => (
                                <tr key={t.id}>
                                    <td className="font-medium">{t.registrationNumber}</td>
                                    <td>{t.trailerType}</td>
                                    <td>{t.capacity?.toLocaleString()}</td>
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
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
