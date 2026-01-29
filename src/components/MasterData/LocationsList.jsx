import React, { useEffect, useState } from 'react';
import { db } from '../../db/db';

export default function LocationsList() {
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        locationCode: '',
        locationName: '',
        address: '',
        contactName: '',
        contactPhone: ''
    });

    useEffect(() => {
        loadLocations();
    }, []);

    async function loadLocations() {
        try {
            setLoading(true);
            const data = await db.locations.toArray();
            setLocations(data);
        } catch (error) {
            console.error("Error loading locations:", error);
        } finally {
            setLoading(false);
        }
    }

    function openAddForm() {
        setEditingId(null);
        setErrors({});
        setFormData({
            locationCode: '',
            locationName: '',
            address: '',
            contactName: '',
            contactPhone: ''
        });
        setShowForm(true);
    }

    function openEditForm(location) {
        setEditingId(location.id);
        setErrors({});
        setFormData(location);
        setShowForm(true);
    }

    function validateForm() {
        const newErrors = {};
        if (!formData.locationCode.trim()) {
            newErrors.locationCode = 'Location Code is required';
        }
        if (!formData.locationName.trim()) {
            newErrors.locationName = 'Location Name is required';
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
            if (editingId) {
                await db.locations.update(editingId, formData);
            } else {
                await db.locations.add(formData);
            }
            setShowForm(false);
            loadLocations();
        } catch (error) {
            console.error("Error saving location:", error);
            alert("Failed to save location. Please try again.");
        }
    }

    async function handleDelete(id) {
        if (window.confirm('Are you sure you want to delete this location?')) {
            try {
                await db.locations.delete(id);
                loadLocations();
            } catch (error) {
                console.error("Error deleting location:", error);
                alert("Failed to delete location.");
            }
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h2>Locations</h2>
                <button className="btn btn-primary" onClick={openAddForm}>Add Location</button>
            </div>

            {showForm && (
                <div className="card p-4 mb-4">
                    <h3 className="mb-4">{editingId ? 'Edit Location' : 'Add Location'}</h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="form-label form-label-required">Location Code</label>
                            <input
                                type="text"
                                className={`form-input ${errors.locationCode ? 'border-danger' : ''}`}
                                value={formData.locationCode}
                                onChange={e => setFormData({ ...formData, locationCode: e.target.value })}
                                placeholder="e.g. JHB-DEPOT"
                            />
                            {errors.locationCode && <span className="text-danger text-sm">{errors.locationCode}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">Location Name</label>
                            <input
                                type="text"
                                className={`form-input ${errors.locationName ? 'border-danger' : ''}`}
                                value={formData.locationName}
                                onChange={e => setFormData({ ...formData, locationName: e.target.value })}
                                placeholder="e.g. Johannesburg Main Depot"
                            />
                            {errors.locationName && <span className="text-danger text-sm">{errors.locationName}</span>}
                        </div>
                        <div className="col-span-2">
                            <label className="form-label">Address</label>
                            <textarea
                                className="form-textarea"
                                value={formData.address}
                                onChange={e => setFormData({ ...formData, address: e.target.value })}
                                placeholder="Full street address"
                                rows={2}
                            />
                        </div>
                        <div>
                            <label className="form-label">Contact Name</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.contactName}
                                onChange={e => setFormData({ ...formData, contactName: e.target.value })}
                                placeholder="e.g. John Smith"
                            />
                        </div>
                        <div>
                            <label className="form-label">Contact Phone</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.contactPhone}
                                onChange={e => setFormData({ ...formData, contactPhone: e.target.value })}
                                placeholder="e.g. +27 11 123 4567"
                            />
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
                            <th>Name</th>
                            <th>Address</th>
                            <th>Contact</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="5" className="text-center text-secondary p-8">Loading locations...</td>
                            </tr>
                        ) : locations.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="text-center text-secondary p-8">No locations found. Click "Add Location" to create one.</td>
                            </tr>
                        ) : (
                            locations.map(l => (
                                <tr key={l.id}>
                                    <td className="font-medium">{l.locationCode}</td>
                                    <td>{l.locationName}</td>
                                    <td className="max-w-xs truncate">{l.address}</td>
                                    <td>{l.contactName}{l.contactPhone ? ` (${l.contactPhone})` : ''}</td>
                                    <td>
                                        <button className="btn btn-ghost btn-sm" onClick={() => openEditForm(l)}>Edit</button>
                                        <button className="btn btn-ghost btn-sm text-danger" onClick={() => handleDelete(l.id)}>Delete</button>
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
