import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../db/db';
import ListFilter from '../Common/ListFilter';

export default function ShipmentList() {
    const navigate = useNavigate();
    const [shipments, setShipments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadShipments();
    }, []);

    async function loadShipments() {
        try {
            const allShipments = await db.shipments.toArray();
            // Enrich with customer names if needed
            // For now we just show IDs or raw data
            setShipments(allShipments);
        } catch (error) {
            console.error("Failed to load shipments", error);
        } finally {
            setLoading(false);
        }
    }

    // Filter and search logic
    const filteredShipments = useMemo(() => {
        let result = shipments;

        // Apply status filter
        if (filter !== 'All') {
            result = result.filter(s => s.status === filter);
        }

        // Apply search filter
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            result = result.filter(s =>
                s.shipmentNumber.toLowerCase().includes(lowerSearch) ||
                (s.customerName || '').toLowerCase().includes(lowerSearch) ||
                s.origin.toLowerCase().includes(lowerSearch) ||
                s.destination.toLowerCase().includes(lowerSearch)
            );
        }

        return result;
    }, [shipments, filter, searchTerm]);

    // Calculate counts for filter buttons
    const filterCounts = useMemo(() => {
        const counts = {
            All: shipments.length,
            Created: 0,
            Planned: 0,
            'In Transit': 0,
            Delivered: 0,
            Invoiced: 0
        };
        shipments.forEach(s => {
            if (counts[s.status] !== undefined) {
                counts[s.status]++;
            }
        });
        return counts;
    }, [shipments]);

    const filterButtons = ['All', 'Created', 'Planned', 'In Transit', 'Delivered', 'Invoiced'].map(status => ({
        label: status,
        value: status,
        active: filter === status,
        count: filterCounts[status]
    }));

    function getStatusStyle(status) {
        switch (status) {
            case 'Created': return 'badge-secondary';
            case 'Planned': return 'badge-info';
            case 'In Transit': return 'badge-warning';
            case 'Delivered': return 'badge-success';
            case 'Invoiced': return 'badge-success';
            default: return 'badge-secondary';
        }
    }

    if (loading) return <div className="p-6">Loading Shipments...</div>;

    return (
        <div className="container">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1>Shipments</h1>
                    <p>Manage customer orders and job files</p>
                </div>
                <button className="btn btn-primary" onClick={() => navigate('/shipments/new')}>
                    <span>+</span> New Shipment
                </button>
            </div>

            <div className="card">
                <ListFilter
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    filterButtons={filterButtons}
                    onFilterChange={setFilter}
                    placeholder="Search shipments..."
                />
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Shipment #</th>
                                <th>Customer</th>
                                <th>Origin</th>
                                <th>Destination</th>
                                <th>Status</th>
                                <th>Created Date</th>
                                <th className="text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredShipments.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-8 text-secondary">
                                        {searchTerm ? 'No shipments match your search.' : 'No shipments found.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredShipments.map(shipment => (
                                    <tr key={shipment.id} onClick={() => navigate(`/shipments/${shipment.id}/edit`)} style={{ cursor: 'pointer' }}>
                                        <td className="font-medium text-primary">{shipment.shipmentNumber}</td>
                                        <td>{shipment.customerName || `ID: ${shipment.customerId}`}</td>
                                        <td>{shipment.origin}</td>
                                        <td>{shipment.destination}</td>
                                        <td><span className={`badge ${getStatusStyle(shipment.status)}`}>{shipment.status}</span></td>
                                        <td>{new Date(shipment.createdAt).toLocaleDateString()}</td>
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
