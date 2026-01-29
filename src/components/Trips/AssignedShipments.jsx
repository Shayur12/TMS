import React, { useState, useEffect } from 'react';
import { db } from '../../db/db';
import SearchableSelectModal from '../Common/SearchableSelectModal';

export default function AssignedShipments({ tripId, assignedShipments, setAssignedShipments }) {
    const [availableShipments, setAvailableShipments] = useState([]);
    const [showPicker, setShowPicker] = useState(false);

    useEffect(() => {
        loadAvailableShipments();
    }, []);

    async function loadAvailableShipments() {
        // Shipments that are Created or Planned but not yet on a trip (simplified logic)
        // In a real app we'd do a more complex query to exclude those already taken
        const all = await db.shipments.filter(s => s.status === 'Created' || s.status === 'Planned').toArray();
        setAvailableShipments(all);
    }

    function handleAdd(shipment) {
        if (!assignedShipments.find(s => s.id === shipment.id)) {
            setAssignedShipments([...assignedShipments, shipment]);
        }
        setShowPicker(false);
    }

    function handleRemove(id) {
        setAssignedShipments(assignedShipments.filter(s => s.id !== id));
    }

    return (
        <div className="mt-6">
            <div className="flex justify-between items-center mb-4">
                <h3>Assigned Shipments</h3>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowPicker(!showPicker)}>
                    {showPicker ? 'Cancel' : '+ Link Shipment'}
                </button>
            </div>

            <SearchableSelectModal
                isOpen={showPicker}
                onClose={() => setShowPicker(false)}
                title="Link Shipment"
                data={availableShipments}
                columns={[
                    { header: 'Shipment #', accessor: 'shipmentNumber' },
                    { header: 'Origin', accessor: 'origin' },
                    { header: 'Destination', accessor: 'destination' }
                ]}
                onSelect={handleAdd}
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
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {assignedShipments.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="text-center py-4 text-secondary">No shipments linked to this trip.</td>
                            </tr>
                        ) : (
                            assignedShipments.map(s => (
                                <tr key={s.id}>
                                    <td className="font-medium">{s.shipmentNumber}</td>
                                    <td>{s.customerId || '-'}</td>
                                    <td>{s.origin}</td>
                                    <td>{s.destination}</td>
                                    <td><span className="badge badge-secondary">{s.status}</span></td>
                                    <td className="text-right">
                                        <button
                                            type="button"
                                            className="text-danger btn btn-ghost btn-sm"
                                            onClick={() => handleRemove(s.id)}
                                        >
                                            Unlink
                                        </button>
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
