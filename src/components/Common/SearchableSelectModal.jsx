import React, { useState, useMemo } from 'react';

export default function SearchableSelectModal({ isOpen, onClose, title, data = [], columns, onSelect }) {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredData = useMemo(() => {
        if (!data || data.length === 0) return [];
        if (!searchTerm) return data;
        const lowerTerm = searchTerm.toLowerCase();
        return data.filter(item =>
            columns.some(col => {
                const val = item[col.accessor];
                return val && String(val).toLowerCase().includes(lowerTerm);
            })
        );
    }, [data, searchTerm, columns]);

    if (!isOpen) return null;

    const hasData = data && data.length > 0;
    const hasResults = filteredData.length > 0;

    return (
        <div className="modal-backdrop">
            <div className="modal modal-lg">
                <div className="modal-header">
                    <h3 className="modal-title">{title}</h3>
                    <button className="modal-close" onClick={onClose}>&times;</button>
                </div>
                <div className="p-4 border-b border-color-border">
                    <input
                        type="text"
                        placeholder="Search..."
                        className="form-input"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        autoFocus
                    />
                    <div className="text-xs text-secondary mt-1">
                        {hasData ? `${filteredData.length} of ${data.length} item(s)` : 'No items available'}
                    </div>
                </div>
                <div className="modal-body p-0">
                    <div className="table-container rounded-none border-x-0 border-y-0">
                        <table className="table">
                            <thead>
                                <tr>
                                    {columns.map((col, idx) => (
                                        <th key={idx}>{col.header}</th>
                                    ))}
                                    <th className="w-20">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {!hasData ? (
                                    <tr>
                                        <td colSpan={columns.length + 1} className="text-center py-8 text-secondary">
                                            <div className="flex flex-col items-center gap-2">
                                                <span className="text-2xl">📭</span>
                                                <span>No records available.</span>
                                                <span className="text-sm">Please add items in Master Data first.</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : !hasResults ? (
                                    <tr>
                                        <td colSpan={columns.length + 1} className="text-center py-8 text-secondary">
                                            No results found for "{searchTerm}"
                                        </td>
                                    </tr>
                                ) : (
                                    filteredData.map((item, idx) => (
                                        <tr key={item.id || idx} className="hover:bg-bg-tertiary cursor-pointer" onClick={() => {
                                            onSelect(item);
                                            onClose();
                                        }}>
                                            {columns.map((col, cIdx) => (
                                                <td key={cIdx}>
                                                    {col.render ? col.render(item) : item[col.accessor]}
                                                </td>
                                            ))}
                                            <td className="text-right">
                                                <button
                                                    className="btn btn-sm btn-primary"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onSelect(item);
                                                        onClose();
                                                    }}
                                                >
                                                    Select
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="btn btn-secondary" onClick={onClose}>Close</button>
                </div>
            </div>
        </div>
    );
}

