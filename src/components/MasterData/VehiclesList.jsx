import React, { useEffect, useState } from 'react';
import { db } from '../../db/db';

export default function VehiclesList() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        registrationNumber: '',
        vehicleType: '',
        capacity: '',
        isActive: true
    });

    useEffect(() => {
        loadVehicles();
    }, []);

    async function loadVehicles() {
        try {
            setLoading(true);
            const data = await db.vehicles.toArray();
            setVehicles(data);
        } catch (error) {
            console.error("Error loading vehicles:", error);
        } finally {
            setLoading(false);
        }
    }

    function openAddForm() {
        setEditingId(null);
        setErrors({});
        setFormData({ registrationNumber: '', vehicleType: '', capacity: '', isActive: true });
        setShowForm(true);
    }

    function openEditForm(vehicle) {
        setEditingId(vehicle.id);
        setErrors({});
        setFormData(vehicle);
        setShowForm(true);
    }

    function validateForm() {
        const newErrors = {};
        if (!formData.registrationNumber.trim()) {
            newErrors.registrationNumber = 'Registration Number is required';
        }
        if (!formData.vehicleType) {
            newErrors.vehicleType = 'Vehicle Type is required';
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
                await db.vehicles.update(editingId, data);
            } else {
                await db.vehicles.add(data);
            }
            setShowForm(false);
            loadVehicles();
        } catch (error) {
            console.error("Error saving vehicle:", error);
            alert("Failed to save vehicle. Please try again.");
        }
    }

    async function handleDelete(id) {
        if (window.confirm('Are you sure you want to delete this vehicle?')) {
            try {
                await db.vehicles.delete(id);
                loadVehicles();
            } catch (error) {
                console.error("Error deleting vehicle:", error);
                alert("Failed to delete vehicle.");
            }
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h2>Vehicles</h2>
                <button className="btn btn-primary" onClick={openAddForm}>Add Vehicle</button>
            </div>

            {showForm && (
                <div className="card p-4 mb-4">
                    <h3 className="mb-4">{editingId ? 'Edit Vehicle' : 'Add Vehicle'}</h3>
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
                            <label className="form-label form-label-required">Vehicle Type</label>
                            <select
                                className={`form-select ${errors.vehicleType ? 'border-danger' : ''}`}
                                value={formData.vehicleType}
                                onChange={e => setFormData({ ...formData, vehicleType: e.target.value })}
                            >
                                <option value="">Select Type</option>
                                <option>Truck - 3 Ton</option>
                                <option>Truck - 5 Ton</option>
                                <option>Truck - 8 Ton</option>
                                <option>Truck - 10 Ton</option>
                                <option>Truck - 14 Ton</option>
                                <option>Truck - 20 Ton</option>
                                <option>Van - 1 Ton</option>
                                <option>Van - 3 Ton</option>
                                <option>Horse - Single</option>
                                <option>Horse - Interlink</option>
                            </select>
                            {errors.vehicleType && <span className="text-danger text-sm">{errors.vehicleType}</span>}
                        </div>
                        <div>
                            <label className="form-label">Capacity (kg)</label>
                            <input
                                type="number"
                                className="form-input"
                                value={formData.capacity}
                                onChange={e => setFormData({ ...formData, capacity: e.target.value })}
                                placeholder="e.g. 10000"
                            />
                        </div>
                        <div className="flex items-center gap-2 pt-6">
                            <input
                                type="checkbox"
                                id="vehicleActive"
                                checked={formData.isActive}
                                onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                            />
                            <label htmlFor="vehicleActive">Active</label>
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
                                <td colSpan="5" className="text-center text-secondary p-8">Loading vehicles...</td>
                            </tr>
                        ) : vehicles.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="text-center text-secondary p-8">No vehicles found. Click "Add Vehicle" to create one.</td>
                            </tr>
                        ) : (
                            vehicles.map(v => (
                                <tr key={v.id}>
                                    <td className="font-medium">{v.registrationNumber}</td>
                                    <td>{v.vehicleType}</td>
                                    <td>{v.capacity?.toLocaleString()}</td>
                                    <td>
                                        <span className={`badge ${v.isActive ? 'badge-success' : 'badge-secondary'}`}>
                                            {v.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td>
                                        <button className="btn btn-ghost btn-sm" onClick={() => openEditForm(v)}>Edit</button>
                                        <button className="btn btn-ghost btn-sm text-danger" onClick={() => handleDelete(v.id)}>Delete</button>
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
