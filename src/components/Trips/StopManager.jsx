import React from 'react';
import { db } from '../../db/db';

export default function StopManager({ stops, setStops, locations }) {

    function addStop() {
        setStops([
            ...stops,
            {
                id: Date.now(), // Temp ID for new stops
                sequence: stops.length + 1,
                type: 'Pickup',
                locationId: '',
                plannedTime: '',
                instructions: ''
            }
        ]);
    }

    function _removeStop(stop) {
        // In a real app we might track deleted IDs to remove from DB on save
        const newStops = stops.filter(s => s !== stop);
        // Re-sequence
        newStops.forEach((s, idx) => s.sequence = idx + 1);
        setStops(newStops);
    }

    function updateStop(index, field, value) {
        const newStops = [...stops];
        newStops[index] = { ...newStops[index], [field]: value };
        setStops(newStops);
    }

    return (
        <div className="mt-4">
            <div className="flex justify-between items-center mb-4">
                <h3>Route & Stops</h3>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addStop}>
                    + Add Stop
                </button>
            </div>

            <div className="grid gap-4">
                {stops.map((stop, index) => (
                    <div key={stop.id || index} className="card p-4 flex gap-4 items-start bg-tertiary">
                        <div className="flex flex-col items-center gap-2 mt-2">
                            <div style={{
                                width: '24px', height: '24px',
                                borderRadius: '50%', background: 'var(--color-primary)',
                                color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '0.75rem', fontWeight: 'bold'
                            }}>
                                {stop.sequence}
                            </div>
                            {index < stops.length - 1 && <div style={{ width: '2px', flex: 1, background: 'var(--color-border)', minHeight: '40px' }}></div>}
                        </div>

                        <div className="flex-1 grid grid-cols-4 gap-4">
                            <div>
                                <label className="form-label">Type</label>
                                <select
                                    className="form-select"
                                    value={stop.type}
                                    onChange={(e) => updateStop(index, 'type', e.target.value)}
                                >
                                    <option>Pickup</option>
                                    <option>Delivery</option>
                                    <option>Stopover</option>
                                    <option>Cross-dock</option>
                                </select>
                            </div>
                            <div className="col-span-2">
                                <label className="form-label">Location</label>
                                <select
                                    className="form-select"
                                    value={stop.locationId}
                                    onChange={(e) => updateStop(index, 'locationId', e.target.value)}
                                >
                                    <option value="">Select Location</option>
                                    {locations.map(loc => (
                                        <option key={loc.id} value={loc.id}>{loc.locationName} ({loc.locationCode})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="form-label">Planned Time</label>
                                <input
                                    type="datetime-local"
                                    className="form-input"
                                    value={stop.plannedTime || ''}
                                    onChange={(e) => updateStop(index, 'plannedTime', e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="form-label">Actual Time</label>
                                <input
                                    type="datetime-local"
                                    className="form-input"
                                    value={stop.actualTime || ''}
                                    onChange={(e) => updateStop(index, 'actualTime', e.target.value)}
                                />
                            </div>
                            <div className="col-span-4">
                                <label className="form-label">Instructions / Notes</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="e.g. Contact security at gate"
                                    value={stop.instructions || ''}
                                    onChange={(e) => updateStop(index, 'instructions', e.target.value)}
                                />
                            </div>
                        </div>

                        <button type="button" className="btn btn-ghost text-danger pt-2" onClick={() => _removeStop(stop)}>
                            ✕
                        </button>
                    </div>
                ))}

                {stops.length === 0 && (
                    <div className="text-center p-8 border border-dashed border-secondary rounded-lg text-secondary">
                        No stops added to this trip yet.
                    </div>
                )}
            </div>
        </div>
    );
}
