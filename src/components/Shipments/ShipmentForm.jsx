import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db, getNextSequenceNumber } from '../../db/db';
import { logAudit } from '../../services/auditService';
import SearchableSelectModal from '../Common/SearchableSelectModal';

export default function ShipmentForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = !!id;
    const [loading, setLoading] = useState(false);
    const [dataLoaded, setDataLoaded] = useState(false);
    const [errors, setErrors] = useState({});

    const [formData, setFormData] = useState({
        shipmentNumber: '',
        customerId: '',
        customerName: '', // denormalized for easier display
        status: 'Created',
        origin: '',
        destination: '',
        notes: ''
    });

    const [customers, setCustomers] = useState([]);
    const [locations, setLocations] = useState([]);
    const [showCustomerModal, setShowCustomerModal] = useState(false);

    useEffect(() => {
        loadLookups();
    }, []);

    useEffect(() => {
        if (dataLoaded) {
            if (isEditMode) {
                loadShipment();
            } else {
                initializeNewShipment();
            }
        }
    }, [id, dataLoaded]);

    async function loadLookups() {
        try {
            // Load all customers (prefer active)
            const allCustomers = await db.customers.toArray();
            const activeCustomers = allCustomers.filter(c => c.isActive !== false);
            setCustomers(activeCustomers.length > 0 ? activeCustomers : allCustomers);

            // Load locations for origin/destination suggestions
            const allLocations = await db.locations.toArray();
            setLocations(allLocations);

            setDataLoaded(true);
        } catch (error) {
            console.error("Error loading lookups:", error);
            setDataLoaded(true);
        }
    }

    async function initializeNewShipment() {
        const nextNum = await getNextSequenceNumber('shipment');
        setFormData(prev => ({ ...prev, shipmentNumber: nextNum }));
    }

    async function loadShipment() {
        try {
            const s = await db.shipments.get(parseInt(id));
            if (s) setFormData(s);
        } catch (e) {
            console.error("Error loading shipment", e);
        }
    }

    function validateForm() {
        const newErrors = {};
        if (!formData.customerId) {
            newErrors.customerId = 'Customer is required';
        }
        if (!formData.origin.trim()) {
            newErrors.origin = 'Origin is required';
        }
        if (!formData.destination.trim()) {
            newErrors.destination = 'Destination is required';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();

        if (!validateForm()) {
            alert('Please fill in all required fields.');
            return;
        }

        setLoading(true);
        try {
            const customer = customers.find(c => c.id === parseInt(formData.customerId));
            const data = {
                ...formData,
                customerId: parseInt(formData.customerId),
                customerName: customer ? customer.customerName : '',
                updatedAt: new Date().toISOString()
            };

            if (isEditMode) {
                await db.shipments.update(parseInt(id), data);
                await logAudit('UPDATE', 'shipment', parseInt(id), 1, { shipmentNumber: data.shipmentNumber });
            } else {
                const newId = await db.shipments.add({
                    ...data,
                    createdAt: new Date().toISOString()
                });
                await logAudit('CREATE', 'shipment', newId, 1, { shipmentNumber: data.shipmentNumber });
            }
            navigate('/shipments');
        } catch (err) {
            console.error("Error saving shipment", err);
            alert("Failed to save shipment. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    function handleSelectCustomer(customer) {
        setFormData(prev => ({
            ...prev,
            customerId: customer.id,
            customerName: customer.customerName
        }));
        setErrors(prev => ({ ...prev, customerId: null }));
        setShowCustomerModal(false);
    }

    const selectedCustomer = customers.find(c => c.id === parseInt(formData.customerId));

    if (!dataLoaded) return <div className="p-6">Loading...</div>;

    return (
        <div className="container" style={{ maxWidth: '800px' }}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2 text-sm text-secondary mb-1">
                    <span className="cursor-pointer hover:text-primary" onClick={() => navigate('/shipments')}>Shipments</span>
                    <span>/</span>
                    <span>{isEditMode ? formData.shipmentNumber : 'New Shipment'}</span>
                </div>
            </div>

            <div className="card">
                <div className="card-header">
                    <h1 className="card-title">{isEditMode ? 'Edit Shipment' : 'New Shipment'}</h1>
                </div>
                <div className="card-body">
                    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="form-label">Shipment Number</label>
                            <input type="text" className="form-input" value={formData.shipmentNumber} disabled />
                        </div>
                        <div>
                            <label className="form-label">Status</label>
                            <select
                                className="form-select"
                                value={formData.status}
                                onChange={e => setFormData({ ...formData, status: e.target.value })}
                            >
                                <option>Created</option>
                                <option>Planned</option>
                                <option>In Transit</option>
                                <option>Delivered</option>
                                <option>Invoiced</option>
                                <option>Closed</option>
                            </select>
                        </div>

                        <div className="col-span-2">
                            <label className="form-label form-label-required">Customer</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    className={`form-input bg-bg-tertiary cursor-pointer ${errors.customerId ? 'border-danger' : ''}`}
                                    value={selectedCustomer ? `${selectedCustomer.customerName} (${selectedCustomer.customerCode})` : ''}
                                    readOnly
                                    onClick={() => setShowCustomerModal(true)}
                                    placeholder="Click to select customer"
                                />
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCustomerModal(true)}>
                                    🔍
                                </button>
                            </div>
                            {errors.customerId && <span className="text-danger text-sm">{errors.customerId}</span>}
                            <div className="text-xs text-secondary mt-1">{customers.length} customer(s) available</div>
                        </div>

                        <div>
                            <label className="form-label form-label-required">Origin</label>
                            <input
                                type="text"
                                className={`form-input ${errors.origin ? 'border-danger' : ''}`}
                                placeholder="City or Location"
                                value={formData.origin}
                                onChange={e => {
                                    setFormData({ ...formData, origin: e.target.value });
                                    setErrors(prev => ({ ...prev, origin: null }));
                                }}
                                list="locations-list"
                            />
                            {errors.origin && <span className="text-danger text-sm">{errors.origin}</span>}
                        </div>

                        <div>
                            <label className="form-label form-label-required">Destination</label>
                            <input
                                type="text"
                                className={`form-input ${errors.destination ? 'border-danger' : ''}`}
                                placeholder="City or Location"
                                value={formData.destination}
                                onChange={e => {
                                    setFormData({ ...formData, destination: e.target.value });
                                    setErrors(prev => ({ ...prev, destination: null }));
                                }}
                                list="locations-list"
                            />
                            {errors.destination && <span className="text-danger text-sm">{errors.destination}</span>}
                        </div>

                        {/* Datalist for location suggestions */}
                        <datalist id="locations-list">
                            {locations.map(l => (
                                <option key={l.id} value={l.locationName} />
                            ))}
                        </datalist>

                        <div className="col-span-2">
                            <label className="form-label">Notes</label>
                            <textarea
                                className="form-textarea"
                                value={formData.notes || ''}
                                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                            />
                        </div>

                        <div className="col-span-2 flex justify-end gap-3 mt-4 border-t pt-4 border-color-border">
                            <button type="button" className="btn btn-secondary" onClick={() => navigate('/shipments')}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary" disabled={loading}>
                                {loading ? 'Saving...' : 'Save Shipment'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Customer Selection Modal */}
            <SearchableSelectModal
                isOpen={showCustomerModal}
                onClose={() => setShowCustomerModal(false)}
                title="Select Customer"
                data={customers}
                columns={[
                    { header: 'Code', accessor: 'customerCode' },
                    { header: 'Name', accessor: 'customerName' },
                    { header: 'Email', accessor: 'email' }
                ]}
                onSelect={handleSelectCustomer}
            />
        </div>
    );
}
