import React, { useState } from 'react';

export default function ReportFilters({ onFilterChange }) {
    const [filters, setFilters] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0], // Start of month
        endDate: new Date().toISOString().split('T')[0], // Today
        customerId: '',
        status: 'All'
    });

    function handleChange(field, value) {
        const newFilters = { ...filters, [field]: value };
        setFilters(newFilters);
        onFilterChange(newFilters);
    }

    return (
        <div className="card p-4 mb-6 bg-bg-tertiary">
            <div className="flex gap-4 items-end flex-wrap">
                <div>
                    <label className="form-label text-xs">Start Date</label>
                    <input
                        type="date"
                        className="form-input text-sm py-1"
                        value={filters.startDate}
                        onChange={e => handleChange('startDate', e.target.value)}
                    />
                </div>
                <div>
                    <label className="form-label text-xs">End Date</label>
                    <input
                        type="date"
                        className="form-input text-sm py-1"
                        value={filters.endDate}
                        onChange={e => handleChange('endDate', e.target.value)}
                    />
                </div>

                {/* Can be extended dynamically based on report type, keeping simple for now */}

                <div>
                    <button
                        className="btn btn-primary btn-sm h-[30px] mb-[1px]"
                        onClick={() => onFilterChange(filters)}
                    >
                        Apply Filters
                    </button>
                </div>
            </div>
        </div>
    );
}
