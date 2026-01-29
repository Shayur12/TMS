import React, { useEffect, useState } from 'react';
import { db } from '../../db/db';

export default function DriversList() {
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        driverCode: '',
        firstName: '',
        lastName: '',
        licenseNumber: '',
        phone: '',
        isActive: true
    });

    useEffect(() => {
        loadDrivers();
    }, []);

    async function loadDrivers() {
        try {
            setLoading(true);
            const data = await db.drivers.toArray();
            setDrivers(data);
        } catch (error) {
            console.error("Error loading drivers:", error);
        } finally {
            setLoading(false);
        }
    }

    function openAddForm() {
        setEditingId(null);
        setErrors({});
        setFormData({
            driverCode: '',
            firstName: '',
            lastName: '',
            licenseNumber: '',
            phone: '',
            isActive: true
        });
        setShowForm(true);
    }

    function openEditForm(driver) {
        setEditingId(driver.id);
        setErrors({});
        setFormData(driver);
        setShowForm(true);
    }

    function validateForm() {
        const newErrors = {};
        if (!formData.driverCode.trim()) {
            newErrors.driverCode = 'Driver Code is required';
        }
        if (!formData.firstName.trim()) {
            newErrors.firstName = 'First Name is required';
        }
        if (!formData.lastName.trim()) {
            newErrors.lastName = 'Last Name is required';
        }
        if (!formData.licenseNumber.trim()) {
            newErrors.licenseNumber = 'License Number is required';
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
                await db.drivers.update(editingId, formData);
            } else {
                await db.drivers.add(formData);
            }
            setShowForm(false);
            loadDrivers();
        } catch (error) {
            console.error("Error saving driver:", error);
            alert("Failed to save driver. Please try again.");
        }
    }

    async function handleDelete(id) {
        if (window.confirm('Are you sure you want to delete this driver?')) {
            try {
                await db.drivers.delete(id);
                loadDrivers();
            } catch (error) {
                console.error("Error deleting driver:", error);
                alert("Failed to delete driver.");
            }
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h2>Drivers</h2>
                <button className="btn btn-primary" onClick={openAddForm}>Add Driver</button>
            </div>

            {showForm && (
                <div className="card p-4 mb-4">
                    <h3 className="mb-4">{editingId ? 'Edit Driver' : 'Add Driver'}</h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="form-label form-label-required">Driver Code</label>
                            <input
                                type="text"
                                className={`form-input ${errors.driverCode ? 'border-danger' : ''}`}
                                value={formData.driverCode}
                                onChange={e => setFormData({ ...formData, driverCode: e.target.value })}
                                placeholder="e.g. DRV001"
                            />
                            {errors.driverCode && <span className="text-danger text-sm">{errors.driverCode}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">License Number</label>
                            <input
                                type="text"
                                className={`form-input ${errors.licenseNumber ? 'border-danger' : ''}`}
                                value={formData.licenseNumber}
                                onChange={e => setFormData({ ...formData, licenseNumber: e.target.value })}
                                placeholder="e.g. 8901015012089"
                            />
                            {errors.licenseNumber && <span className="text-danger text-sm">{errors.licenseNumber}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">First Name</label>
                            <input
                                type="text"
                                className={`form-input ${errors.firstName ? 'border-danger' : ''}`}
                                value={formData.firstName}
                                onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                                placeholder="e.g. John"
                            />
                            {errors.firstName && <span className="text-danger text-sm">{errors.firstName}</span>}
                        </div>
                        <div>
                            <label className="form-label form-label-required">Last Name</label>
                            <input
                                type="text"
                                className={`form-input ${errors.lastName ? 'border-danger' : ''}`}
                                value={formData.lastName}
                                onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                                placeholder="e.g. Smith"
                            />
                            {errors.lastName && <span className="text-danger text-sm">{errors.lastName}</span>}
                        </div>
                        <div>
                            <label className="form-label">Phone</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.phone}
                                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                placeholder="e.g. +27 82 123 4567"
                            />
                        </div>
                        <div className="flex items-center gap-2 pt-6">
                            <input
                                type="checkbox"
                                id="driverActive"
                                checked={formData.isActive}
                                onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                            />
                            <label htmlFor="driverActive">Active</label>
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
                            <th>License #</th>
                            <th>Phone</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="6" className="text-center text-secondary p-8">Loading drivers...</td>
                            </tr>
                        ) : drivers.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="text-center text-secondary p-8">No drivers found. Click "Add Driver" to create one.</td>
                            </tr>
                        ) : (
                            drivers.map(d => (
                                <tr key={d.id}>
                                    <td className="font-medium">{d.driverCode}</td>
                                    <td>{d.firstName} {d.lastName}</td>
                                    <td>{d.licenseNumber}</td>
                                    <td>{d.phone}</td>
                                    <td>
                                        <span className={`badge ${d.isActive ? 'badge-success' : 'badge-secondary'}`}>
                                            {d.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td>
                                        <button className="btn btn-ghost btn-sm" onClick={() => openEditForm(d)}>Edit</button>
                                        <button className="btn btn-ghost btn-sm text-danger" onClick={() => handleDelete(d.id)}>Delete</button>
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
