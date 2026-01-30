import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';

// SVG Icons for master data categories
const Icons = {
    Truck: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 3h15v13H1z"></path>
            <path d="M16 8h4l3 3v5h-7V8z"></path>
            <circle cx="5.5" cy="18.5" r="2.5"></circle>
            <circle cx="18.5" cy="18.5" r="2.5"></circle>
        </svg>
    ),
    Trailer: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="6" width="18" height="10" rx="2"></rect>
            <circle cx="5" cy="18" r="2"></circle>
            <circle cx="15" cy="18" r="2"></circle>
            <path d="M19 11h3"></path>
        </svg>
    ),
    Driver: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
        </svg>
    ),
    Location: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
        </svg>
    ),
    Customer: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
    ),
    ChargeCodes: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
            <line x1="7" y1="7" x2="7.01" y2="7"></line>
        </svg>
    ),
    TaxRates: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="1" x2="12" y2="23"></line>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
        </svg>
    ),
    GLAccounts: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
            <line x1="9" y1="10" x2="15" y2="10"></line>
            <line x1="9" y1="14" x2="15" y2="14"></line>
            <line x1="9" y1="18" x2="12" y2="18"></line>
        </svg>
    ),
    Users: () => (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="8.5" cy="7" r="4"></circle>
            <line x1="20" y1="8" x2="20" y2="14"></line>
            <line x1="23" y1="11" x2="17" y2="11"></line>
        </svg>
    )
};

const categories = [
    {
        path: '/master-data/vehicles',
        label: 'Vehicles',
        icon: Icons.Truck,
        description: 'Manage trucks and transport vehicles'
    },
    {
        path: '/master-data/trailers',
        label: 'Trailers',
        icon: Icons.Trailer,
        description: 'Manage trailers and equipment'
    },
    {
        path: '/master-data/drivers',
        label: 'Drivers',
        icon: Icons.Driver,
        description: 'Manage driver information'
    },
    {
        path: '/master-data/locations',
        label: 'Locations',
        icon: Icons.Location,
        description: 'Depots, warehouses, and stops'
    },
    {
        path: '/master-data/customers',
        label: 'Customers',
        icon: Icons.Customer,
        description: 'Customer accounts and contacts'
    },
    {
        path: '/master-data/charge-codes',
        label: 'Charge Codes',
        icon: Icons.ChargeCodes,
        description: 'Billing charge types'
    },
    {
        path: '/master-data/tax-rates',
        label: 'Tax Rates',
        icon: Icons.TaxRates,
        description: 'VAT and tax configurations'
    },
    {
        path: '/master-data/gl-accounts',
        label: 'GL Accounts',
        icon: Icons.GLAccounts,
        description: 'Chart of accounts'
    },
    {
        path: '/master-data/users',
        label: 'Users',
        icon: Icons.Users,
        description: 'System users and roles'
    }
];

export default function MasterDataLayout() {
    const location = useLocation();
    const isIndexPage = location.pathname === '/master-data';

    return (
        <div className="container pb-12">
            <div className="mb-6">
                <h1>Master Data</h1>
                <p className="text-secondary">Manage all system reference data in one place</p>
            </div>

            {isIndexPage ? (
                // Show category cards on index page
                <div className="grid grid-cols-4 gap-4">
                    {categories.map((cat, idx) => (
                        <NavLink
                            key={idx}
                            to={cat.path}
                            className="card p-6 hover:border-primary transition-all"
                            style={{ textDecoration: 'none' }}
                        >
                            <div style={{
                                color: 'var(--color-primary)',
                                marginBottom: 'var(--space-4)'
                            }}>
                                <cat.icon />
                            </div>
                            <h3 style={{
                                marginBottom: 'var(--space-2)',
                                fontSize: 'var(--font-size-lg)'
                            }}>
                                {cat.label}
                            </h3>
                            <p style={{
                                color: 'var(--color-text-tertiary)',
                                fontSize: 'var(--font-size-sm)',
                                margin: 0
                            }}>
                                {cat.description}
                            </p>
                        </NavLink>
                    ))}
                </div>
            ) : (
                // Show sub-navigation and outlet for detail pages
                <div className="flex gap-6">
                    <div style={{ width: '200px', flexShrink: 0 }}>
                        <div className="card p-4">
                            <nav className="flex flex-col gap-1">
                                {categories.map((cat, idx) => (
                                    <NavLink
                                        key={idx}
                                        to={cat.path}
                                        style={({ isActive }) => ({
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 'var(--space-2)',
                                            padding: 'var(--space-2) var(--space-3)',
                                            fontSize: 'var(--font-size-sm)',
                                            color: isActive ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                                            backgroundColor: isActive ? 'var(--color-primary-glow)' : 'transparent',
                                            borderRadius: 'var(--radius-md)',
                                            textDecoration: 'none',
                                            transition: 'all var(--transition-fast)'
                                        })}
                                    >
                                        <span style={{ display: 'flex' }}><cat.icon /></span>
                                        <span>{cat.label}</span>
                                    </NavLink>
                                ))}
                            </nav>
                        </div>
                    </div>
                    <div style={{ flex: 1 }}>
                        <Outlet />
                    </div>
                </div>
            )}
        </div>
    );
}
