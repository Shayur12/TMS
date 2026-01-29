import React from 'react';

export default function Header({ onMenuClick }) {
    return (
        <header style={{
            height: '70px',
            backgroundColor: 'var(--color-bg-secondary)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 var(--space-8)',
            position: 'sticky',
            top: 0,
            zIndex: 'var(--z-sticky)'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                <button
                    onClick={onMenuClick}
                    className="btn btn-ghost"
                    style={{ padding: 'var(--space-2)' }}
                    aria-label="Toggle menu"
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="3" y1="12" x2="21" y2="12"></line>
                        <line x1="3" y1="6" x2="21" y2="6"></line>
                        <line x1="3" y1="18" x2="21" y2="18"></line>
                    </svg>
                </button>

                <div>
                    <h2 style={{
                        margin: 0,
                        fontSize: 'var(--font-size-xl)',
                        fontWeight: 'var(--font-weight-extrabold)',
                        fontFamily: 'var(--font-family-display)',
                        letterSpacing: '0.02em'
                    }}>
                        <span style={{
                            background: 'linear-gradient(135deg, hsl(158, 100%, 50%), hsl(165, 90%, 45%))',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                            textShadow: '0 0 20px hsla(158, 100%, 50%, 0.3)'
                        }}>Ship</span>
                        <span style={{ marginLeft: '0.3rem', color: 'var(--color-text-primary)' }}>Happens</span>
                    </h2>
                    <p style={{
                        margin: 0,
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--color-text-tertiary)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.1em',
                        fontWeight: 'var(--font-weight-medium)'
                    }}>
                        Transport Management System
                    </p>
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                {/* Quick Stats */}
                <div style={{
                    display: 'flex',
                    gap: 'var(--space-6)',
                    padding: '0 var(--space-4)',
                    borderRight: '1px solid var(--color-border)'
                }}>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{
                            fontSize: 'var(--font-size-xs)',
                            color: 'var(--color-text-tertiary)'
                        }}>
                            Active Trips
                        </div>
                        <div style={{
                            fontSize: 'var(--font-size-lg)',
                            fontWeight: 'var(--font-weight-bold)',
                            color: 'var(--color-primary)'
                        }}>
                            0
                        </div>
                    </div>

                    <div style={{ textAlign: 'center' }}>
                        <div style={{
                            fontSize: 'var(--font-size-xs)',
                            color: 'var(--color-text-tertiary)'
                        }}>
                            Pending Invoices
                        </div>
                        <div style={{
                            fontSize: 'var(--font-size-lg)',
                            fontWeight: 'var(--font-weight-bold)',
                            color: 'var(--color-warning)'
                        }}>
                            0
                        </div>
                    </div>
                </div>

                {/* User Menu */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)'
                }}>
                    <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: 'var(--font-weight-semibold)',
                        fontSize: 'var(--font-size-sm)'
                    }}>
                        SA
                    </div>
                    <div>
                        <div style={{
                            fontSize: 'var(--font-size-sm)',
                            fontWeight: 'var(--font-weight-medium)'
                        }}>
                            System Admin
                        </div>
                        <div style={{
                            fontSize: 'var(--font-size-xs)',
                            color: 'var(--color-text-tertiary)'
                        }}>
                            Administrator
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
