import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../db/db';
import ListFilter from '../Common/ListFilter';

export default function TripList() {
    const navigate = useNavigate();
    const [trips, setTrips] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadTrips();
    }, []);

    async function loadTrips() {
        try {
            const allTrips = await db.trips.toArray();
            // Enrich with driver and vehicle names if needed (not implemented here for performance, usually join or lookup)
            setTrips(allTrips);
        } catch (error) {
            console.error("Failed to load trips", error);
        } finally {
            setLoading(false);
        }
    }

    // Filter and search logic
    const filteredTrips = useMemo(() => {
        let result = trips;

        // Apply status filter
        if (filter !== 'All') {
            result = result.filter(t => t.status === filter);
        }

        // Apply search filter
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            result = result.filter(t =>
                t.tripNumber.toLowerCase().includes(lowerSearch) ||
                (t.vehicleId || '').toString().toLowerCase().includes(lowerSearch) ||
                (t.driverId || '').toString().toLowerCase().includes(lowerSearch) ||
                (t.trailerId || '').toString().toLowerCase().includes(lowerSearch)
            );
        }

        return result;
    }, [trips, filter, searchTerm]);

    // Calculate counts for filter buttons
    const filterCounts = useMemo(() => {
        const counts = {
            All: trips.length,
            Draft: 0,
            Planned: 0,
            'In Transit': 0,
            Completed: 0
        };
        trips.forEach(t => {
            if (counts[t.status] !== undefined) {
                counts[t.status]++;
            }
        });
        return counts;
    }, [trips]);

    const filterButtons = ['All', 'Draft', 'Planned', 'In Transit', 'Completed'].map(status => ({
        label: status,
        value: status,
        active: filter === status,
        count: filterCounts[status]
    }));

    function getStatusColor(status) {
        switch (status) {
            case 'Planned': return 'badge-info';
            case 'In Transit': return 'badge-warning';
            case 'Completed': return 'badge-success';
            case 'Cancelled': return 'badge-danger';
            default: return 'badge-secondary';
        }
    }

    if (loading) return <div className="p-6">Loading Trips...</div>;

    return (
        <div className="container">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1>Transport Planning</h1>
                    <p>Manage fleet journeys and operational schedules</p>
                </div>
                <button className="btn btn-primary" onClick={() => navigate('/trips/new')}>
                    <span>+</span> New Trip
                </button>
            </div>

            <div className="card">
                <ListFilter
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    filterButtons={filterButtons}
                    onFilterChange={setFilter}
                    placeholder="Search trips..."
                />
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Trip #</th>
                                <th>Status</th>
                                <th>Vehicle</th>
                                <th>Trailer</th>
                                <th>Driver</th>
                                <th>Planned Start</th>
                                <th>Last Update</th>
                                <th className="text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredTrips.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-8 text-secondary">
                                        {searchTerm ? 'No trips match your search.' : 'No trips found. Create one to get started.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredTrips.map(trip => (
                                    <tr key={trip.id} onClick={() => navigate(`/trips/${trip.id}/edit`)} style={{ cursor: 'pointer' }}>
                                        <td className="font-medium text-primary">{trip.tripNumber}</td>
                                        <td><span className={`badge ${getStatusColor(trip.status)}`}>{trip.status}</span></td>
                                        <td>{trip.vehicleId || '-'}</td>
                                        <td>{trip.trailerId || '-'}</td>
                                        <td>{trip.driverId || '-'}</td>
                                        <td>{trip.plannedStartDate ? new Date(trip.plannedStartDate).toLocaleDateString() : '-'}</td>
                                        <td>{new Date(trip.createdAt).toLocaleDateString()}</td>
                                        <td className="text-right">
                                            <button className="btn btn-sm btn-ghost">Edit</button>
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
