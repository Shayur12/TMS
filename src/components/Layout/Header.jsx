import React, { useState, useRef, useEffect } from 'react';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';
import SettingsModal from '../Common/SettingsModal';

export default function Header({ onMenuClick }) {
    const { user, logout } = useAuth();
    const [showDropdown, setShowDropdown] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const dropdownRef = useRef(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const getInitials = () => {
        if (!user) return '??';
        return `${(user.firstName || '?')[0]}${(user.lastName || '?')[0]}`.toUpperCase();
    };

    const handleLogout = () => {
        setShowDropdown(false);
        logout();
    };

    const handleSettings = () => {
        setShowDropdown(false);
        setShowSettings(true);
    };

    return (
        <>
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

                    {/* User Menu with Dropdown */}
                    <div ref={dropdownRef} style={{ position: 'relative' }}>
                        <button
                            onClick={() => setShowDropdown(!showDropdown)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-3)',
                                padding: 'var(--space-2) var(--space-3)',
                                background: showDropdown ? 'var(--color-bg-tertiary)' : 'transparent',
                                border: 'none',
                                borderRadius: '12px',
                                cursor: 'pointer',
                                transition: 'background 0.2s ease'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-bg-tertiary)'}
                            onMouseLeave={(e) => {
                                if (!showDropdown) e.currentTarget.style.background = 'transparent';
                            }}
                        >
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
                                {getInitials()}
                            </div>
                            <div style={{ textAlign: 'left' }}>
                                <div style={{
                                    fontSize: 'var(--font-size-sm)',
                                    fontWeight: 'var(--font-weight-medium)',
                                    color: 'var(--color-text-primary)'
                                }}>
                                    {user?.firstName} {user?.lastName}
                                </div>
                                <div style={{
                                    fontSize: 'var(--font-size-xs)',
                                    color: 'var(--color-text-tertiary)'
                                }}>
                                    {ROLE_LABELS[user?.role] || user?.role}
                                </div>
                            </div>
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                style={{
                                    color: 'var(--color-text-tertiary)',
                                    marginLeft: 'var(--space-2)',
                                    transition: 'transform 0.2s ease',
                                    transform: showDropdown ? 'rotate(180deg)' : 'rotate(0deg)'
                                }}
                            >
                                <polyline points="6 9 12 15 18 9"></polyline>
                            </svg>
                        </button>

                        {/* Dropdown Menu */}
                        {showDropdown && (
                            <div style={{
                                position: 'absolute',
                                top: '100%',
                                right: 0,
                                marginTop: 'var(--space-2)',
                                width: '220px',
                                background: 'var(--color-bg-secondary)',
                                border: '1px solid var(--color-border)',
                                borderRadius: '12px',
                                boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
                                overflow: 'hidden',
                                animation: 'dropdown-appear 0.2s ease'
                            }}>
                                {/* User Info Header */}
                                <div style={{
                                    padding: 'var(--space-4)',
                                    borderBottom: '1px solid var(--color-border)',
                                    background: 'var(--color-bg-tertiary)'
                                }}>
                                    <div style={{ fontWeight: 'var(--font-weight-medium)', marginBottom: '2px' }}>
                                        {user?.firstName} {user?.lastName}
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                                        {user?.email}
                                    </div>
                                </div>

                                {/* Menu Items */}
                                <div style={{ padding: 'var(--space-2)' }}>
                                    <button
                                        onClick={handleSettings}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 'var(--space-3)',
                                            width: '100%',
                                            padding: 'var(--space-3) var(--space-3)',
                                            background: 'transparent',
                                            border: 'none',
                                            borderRadius: '8px',
                                            color: 'var(--color-text-primary)',
                                            fontSize: 'var(--font-size-sm)',
                                            cursor: 'pointer',
                                            transition: 'background 0.2s ease',
                                            textAlign: 'left'
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-bg-tertiary)'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                    >
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <circle cx="12" cy="12" r="3"></circle>
                                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                                        </svg>
                                        Settings
                                    </button>

                                    <div style={{
                                        height: '1px',
                                        background: 'var(--color-border)',
                                        margin: 'var(--space-2) 0'
                                    }}></div>

                                    <button
                                        onClick={handleLogout}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 'var(--space-3)',
                                            width: '100%',
                                            padding: 'var(--space-3) var(--space-3)',
                                            background: 'transparent',
                                            border: 'none',
                                            borderRadius: '8px',
                                            color: 'hsl(0, 70%, 60%)',
                                            fontSize: 'var(--font-size-sm)',
                                            cursor: 'pointer',
                                            transition: 'background 0.2s ease',
                                            textAlign: 'left'
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = 'hsla(0, 70%, 50%, 0.1)'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                    >
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                                            <polyline points="16 17 21 12 16 7"></polyline>
                                            <line x1="21" y1="12" x2="9" y2="12"></line>
                                        </svg>
                                        Sign Out
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Settings Modal */}
            <SettingsModal
                isOpen={showSettings}
                onClose={() => setShowSettings(false)}
            />

            <style>{`
                @keyframes dropdown-appear {
                    from {
                        opacity: 0;
                        transform: translateY(-10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `}</style>
        </>
    );
}
