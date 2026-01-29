import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db, getNextSequenceNumber } from '../../db/db';
import { logAudit } from '../../services/auditService';
import StopManager from './StopManager';
import AssignedShipments from './AssignedShipments';
import SearchableSelectModal from '../Common/SearchableSelectModal';

export default function TripForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = !!id;

    const [activeTab, setActiveTab] = useState('details');
    const [loading, setLoading] = useState(false);
    const [dataLoaded, setDataLoaded] = useState(false);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        tripNumber: '',
        status: 'Planned',
        vehicleId: '',
        trailerId: '',
        driverId: '',
        plannedStartDate: '',
        actualStartDate: '',
        notes: ''
    });

    const [stops, setStops] = useState([]);
    const [assignedShipments, setAssignedShipments] = useState([]);

    // Lookup data
    const [vehicles, setVehicles] = useState([]);
    const [trailers, setTrailers] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [locations, setLocations] = useState([]);

    // Modals
    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        type: null, // 'vehicle', 'trailer', 'driver'
        title: '',
        data: [],
        columns: [],
        onSelect: null
    });

    useEffect(() => {
        loadLookups();
    }, []);

    useEffect(() => {
        if (dataLoaded) {
            if (isEditMode) {
                loadTripData();
            } else {
                initializeNewTrip();
            }
        }
    }, [id, dataLoaded]);

    async function loadLookups() {
        try {
            // Load ALL vehicles (not just isActive) to ensure data is available
            const allVehicles = await db.vehicles.toArray();
            const activeVehicles = allVehicles.filter(v => v.isActive !== false);
            setVehicles(activeVehicles.length > 0 ? activeVehicles : allVehicles);

            const allTrailers = await db.trailers.toArray();
            const activeTrailers = allTrailers.filter(t => t.isActive !== false);
            setTrailers(activeTrailers.length > 0 ? activeTrailers : allTrailers);

            const allDrivers = await db.drivers.toArray();
            const activeDrivers = allDrivers.filter(d => d.isActive !== false);
            setDrivers(activeDrivers.length > 0 ? activeDrivers : allDrivers);

            setLocations(await db.locations.toArray());

            setDataLoaded(true);
        } catch (err) {
            console.error("Error loading lookup data:", err);
            setDataLoaded(true);
        }
    }

    async function initializeNewTrip() {
        const nextNum = await getNextSequenceNumber('trip');
        setFormData(prev => ({ ...prev, tripNumber: nextNum }));
    }

    async function loadTripData() {
        setLoading(true);
        try {
            const trip = await db.trips.get(parseInt(id));
            if (!trip) {
                navigate('/trips');
                return;
            }
            setFormData(trip);

            // Load stops
            const tripStops = await db.stops.where('tripId').equals(trip.id).sortBy('sequence');
            setStops(tripStops);

            // Load shipments
            const links = await db.shipmentTrips.where('tripId').equals(trip.id).toArray();
            const shipmentIds = links.map(l => l.shipmentId);
            if (shipmentIds.length > 0) {
                const shipments = await db.shipments.bulkGet(shipmentIds);
                setAssignedShipments(shipments.filter(Boolean));
            }

        } catch (err) {
            console.error("Error loading trip", err);
        } finally {
            setLoading(false);
        }
    }

    function validateForm() {
        const newErrors = {};
        if (!formData.vehicleId) {
            newErrors.vehicleId = 'Vehicle is required';
        }
        if (!formData.driverId) {
            newErrors.driverId = 'Driver is required';
        }
        if (!formData.plannedStartDate) {
            newErrors.plannedStartDate = 'Planned Start Date is required';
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
            let tripId = isEditMode ? parseInt(id) : null;

            if (isEditMode) {
                await db.trips.update(tripId, {
                    ...formData,
                    updatedAt: new Date().toISOString()
                });
                await logAudit('UPDATE', 'trip', tripId, 1, { tripNumber: formData.tripNumber });
            } else {
                tripId = await db.trips.add({
                    ...formData,
                    createdAt: new Date().toISOString()
                });
                await logAudit('CREATE', 'trip', tripId, 1, { tripNumber: formData.tripNumber });
            }

            // Handle Stops - simplistic replace strategy
            // 1. Delete existing stops for this trip
            if (isEditMode) {
                const existingStopIds = await db.stops.where('tripId').equals(tripId).primaryKeys();
                await db.stops.bulkDelete(existingStopIds);
            }
            // 2. Add current stops
            const stopsToSave = stops.map((s, idx) => ({
                tripId,
                sequence: idx + 1,
                type: s.type,
                locationId: parseInt(s.locationId),
                plannedTime: s.plannedTime,
                instructions: s.instructions || ''
            }));
            if (stopsToSave.length > 0) await db.stops.bulkAdd(stopsToSave);

            // Handle Shipment Links
            if (isEditMode) {
                const existingLinks = await db.shipmentTrips.where('tripId').equals(tripId).primaryKeys();
                await db.shipmentTrips.bulkDelete(existingLinks);
            }
            const linksToSave = assignedShipments.map(s => ({
                tripId,
                shipmentId: s.id
            }));
            if (linksToSave.length > 0) await db.shipmentTrips.bulkAdd(linksToSave);

            navigate('/trips');

        } catch (err) {
            console.error("Error saving trip", err);
            alert("Failed to save trip. Check console.");
        } finally {
            setLoading(false);
        }
    }

    function openVehicleModal() {
        if (vehicles.length === 0) {
            alert('No vehicles available. Please add vehicles in Master Data first.');
            return;
        }
        setModalConfig({
            isOpen: true,
            type: 'vehicle',
            title: 'Select Vehicle',
            data: vehicles,
            columns: [
                { header: 'Reg Number', accessor: 'registrationNumber' },
                { header: 'Type', accessor: 'vehicleType' },
                { header: 'Capacity (kg)', accessor: 'capacity' }
            ],
            onSelect: (item) => {
                setFormData(prev => ({ ...prev, vehicleId: item.registrationNumber }));
                setErrors(prev => ({ ...prev, vehicleId: null }));
            }
        });
    }

    function openTrailerModal() {
        if (trailers.length === 0) {
            alert('No trailers available. Please add trailers in Master Data first.');
            return;
        }
        setModalConfig({
            isOpen: true,
            type: 'trailer',
            title: 'Select Trailer',
            data: trailers,
            columns: [
                { header: 'Reg Number', accessor: 'registrationNumber' },
                { header: 'Type', accessor: 'trailerType' },
                { header: 'Capacity (kg)', accessor: 'capacity' }
            ],
            onSelect: (item) => setFormData(prev => ({ ...prev, trailerId: item.registrationNumber }))
        });
    }

    function openDriverModal() {
        if (drivers.length === 0) {
            alert('No drivers available. Please add drivers in Master Data first.');
            return;
        }
        setModalConfig({
            isOpen: true,
            type: 'driver',
            title: 'Select Driver',
            data: drivers,
            columns: [
                { header: 'Code', accessor: 'driverCode' },
                { header: 'Name', accessor: 'firstName', render: d => `${d.firstName} ${d.lastName}` },
                { header: 'Phone', accessor: 'phone' }
            ],
            onSelect: (item) => {
                setFormData(prev => ({ ...prev, driverId: `${item.firstName} ${item.lastName}` }));
                setErrors(prev => ({ ...prev, driverId: null }));
            }
        });
    }

    function closeModal() {
        setModalConfig(prev => ({ ...prev, isOpen: false }));
    }

    if (loading && !dataLoaded) return <div className="p-6">Loading...</div>;

    return (
        <div className="container pb-12">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <div className="flex items-center gap-2 text-sm text-secondary mb-1">
                        <span className="cursor-pointer hover:text-primary" onClick={() => navigate('/trips')}>Trips</span>
                        <span>/</span>
                        <span>{isEditMode ? formData.tripNumber : 'New Trip'}</span>
                    </div>
                    <h1>{isEditMode ? 'Edit Trip' : 'New Trip'}</h1>
                </div>
                <div className="flex gap-2">
                    <button type="button" className="btn btn-secondary" onClick={() => navigate('/trips')}>Cancel</button>
                    <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
                        {loading ? 'Saving...' : 'Save Trip'}
                    </button>
                </div>
            </div>

            <div className="tabs">
                <ul className="tabs-list">
                    <li className={`tab-button ${activeTab === 'details' ? 'active' : ''}`} onClick={() => setActiveTab('details')}>Trip Details</li>
                    <li className={`tab-button ${activeTab === 'stops' ? 'active' : ''}`} onClick={() => setActiveTab('stops')}>Stops & Routing</li>
                    <li className={`tab-button ${activeTab === 'shipments' ? 'active' : ''}`} onClick={() => setActiveTab('shipments')}>Assigned Shipments</li>
                    {/* Future tabs: Documents, Costing */}
                </ul>
            </div>

            <form onSubmit={handleSubmit} className="animate-[fadeIn_0.3s]">
                {/* TAB 1: DETAILS */}
                {activeTab === 'details' && (
                    <div className="card p-6 grid grid-cols-2 gap-6">
                        <div>
                            <label className="form-label">Trip Number</label>
                            <input type="text" className="form-input" value={formData.tripNumber} disabled />
                        </div>
                        <div>
                            <label className="form-label">Status</label>
                            <select
                                className="form-select"
                                value={formData.status}
                                onChange={e => setFormData({ ...formData, status: e.target.value })}
                            >
                                <option>Draft</option>
                                <option>Planned</option>
                                <option>In Transit</option>
                                <option>Completed</option>
                                <option>Cancelled</option>
                            </select>
                        </div>

                        <div>
                            <label className="form-label form-label-required">Vehicle (Truck)</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    className={`form-input bg-bg-tertiary cursor-pointer ${errors.vehicleId ? 'border-danger' : ''}`}
                                    value={formData.vehicleId || ''}
                                    readOnly
                                    onClick={openVehicleModal}
                                    placeholder="Click to select truck"
                                />
                                <button type="button" className="btn btn-secondary btn-sm" onClick={openVehicleModal}>
                                    🔍
                                </button>
                            </div>
                            {errors.vehicleId && <span className="text-danger text-sm">{errors.vehicleId}</span>}
                            <div className="text-xs text-secondary mt-1">
                                {vehicles.length} vehicle(s) available
                            </div>
                        </div>

                        <div>
                            <label className="form-label">Trailer (Optional)</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    className="form-input bg-bg-tertiary cursor-pointer"
                                    value={formData.trailerId || ''}
                                    readOnly
                                    onClick={openTrailerModal}
                                    placeholder="Click to select trailer"
                                />
                                <button type="button" className="btn btn-secondary btn-sm" onClick={openTrailerModal}>
                                    🔍
                                </button>
                                {formData.trailerId && (
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-sm text-danger"
                                        onClick={() => setFormData({ ...formData, trailerId: '' })}
                                    >✕</button>
                                )}
                            </div>
                            <div className="text-xs text-secondary mt-1">
                                {trailers.length} trailer(s) available
                            </div>
                        </div>

                        <div>
                            <label className="form-label form-label-required">Driver</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    className={`form-input bg-bg-tertiary cursor-pointer ${errors.driverId ? 'border-danger' : ''}`}
                                    value={formData.driverId || ''}
                                    readOnly
                                    onClick={openDriverModal}
                                    placeholder="Click to select driver"
                                />
                                <button type="button" className="btn btn-secondary btn-sm" onClick={openDriverModal}>
                                    🔍
                                </button>
                            </div>
                            {errors.driverId && <span className="text-danger text-sm">{errors.driverId}</span>}
                            <div className="text-xs text-secondary mt-1">
                                {drivers.length} driver(s) available
                            </div>
                        </div>

                        <div>
                            <label className="form-label form-label-required">Planned Start</label>
                            <input
                                type="datetime-local"
                                className={`form-input ${errors.plannedStartDate ? 'border-danger' : ''}`}
                                value={formData.plannedStartDate}
                                onChange={e => {
                                    setFormData({ ...formData, plannedStartDate: e.target.value });
                                    setErrors(prev => ({ ...prev, plannedStartDate: null }));
                                }}
                            />
                            {errors.plannedStartDate && <span className="text-danger text-sm">{errors.plannedStartDate}</span>}
                        </div>
                        <div>
                            <label className="form-label">Actual Start</label>
                            <input
                                type="datetime-local"
                                className="form-input"
                                value={formData.actualStartDate || ''}
                                onChange={e => setFormData({ ...formData, actualStartDate: e.target.value })}
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="form-label">Notes</label>
                            <textarea
                                className="form-textarea"
                                value={formData.notes || ''}
                                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                            />
                        </div>
                    </div>
                )}

                {/* TAB 2: STOPS */}
                {activeTab === 'stops' && (
                    <StopManager
                        stops={stops}
                        setStops={setStops}
                        locations={locations}
                    />
                )}

                {/* TAB 3: SHIPMENTS */}
                {activeTab === 'shipments' && (
                    <AssignedShipments
                        tripId={isEditMode ? parseInt(id) : null}
                        assignedShipments={assignedShipments}
                        setAssignedShipments={setAssignedShipments}
                    />
                )}

            </form>

            <SearchableSelectModal
                isOpen={modalConfig.isOpen}
                onClose={closeModal}
                title={modalConfig.title}
                data={modalConfig.data}
                columns={modalConfig.columns}
                onSelect={modalConfig.onSelect}
            />
        </div>
    );
}
