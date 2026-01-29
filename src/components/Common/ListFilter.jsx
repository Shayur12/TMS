import React from 'react';

/**
 * Reusable filter and search component for list views
 * @param {Object} props
 * @param {string} props.searchTerm - Current search term
 * @param {Function} props.onSearchChange - Callback when search changes
 * @param {Array} props.filterButtons - Array of filter button configs: [{ label, value, active }]
 * @param {Function} props.onFilterChange - Callback when filter changes
 * @param {string} props.placeholder - Search input placeholder
 */
export default function ListFilter({
    searchTerm = '',
    onSearchChange,
    filterButtons = [],
    onFilterChange,
    placeholder = 'Search...'
}) {
    return (
        <div className="card-header flex justify-between items-center" style={{ gap: 'var(--space-4)' }}>
            {/* Filter Buttons */}
            {filterButtons.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                    {filterButtons.map(filter => (
                        <button
                            key={filter.value}
                            className={`btn btn-sm ${filter.active ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={() => onFilterChange && onFilterChange(filter.value)}
                            style={{
                                transition: 'all var(--transition-base)',
                                position: 'relative'
                            }}
                        >
                            {filter.label}
                            {filter.count !== undefined && (
                                <span
                                    className="badge badge-secondary"
                                    style={{
                                        marginLeft: 'var(--space-2)',
                                        fontSize: 'var(--font-size-xs)'
                                    }}
                                >
                                    {filter.count}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
            )}

            {/* Search Input */}
            <div style={{ position: 'relative', minWidth: '250px' }}>
                <input
                    type="text"
                    placeholder={placeholder}
                    className="form-input"
                    value={searchTerm}
                    onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
                    style={{
                        width: '100%',
                        paddingLeft: '2.5rem'
                    }}
                />
                <svg
                    style={{
                        position: 'absolute',
                        left: '0.75rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: '1.25rem',
                        height: '1.25rem',
                        color: 'var(--color-text-tertiary)',
                        pointerEvents: 'none'
                    }}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                </svg>
            </div>
        </div>
    );
}
