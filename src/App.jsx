import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { db, seedInitialData } from './db/db';
import { seedTestData } from './db/seedTestData';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PreferencesProvider } from './context/PreferencesContext';
import LoadingAnimation from './components/Common/LoadingAnimation';
import CustomCursor from './components/Common/CustomCursor';
import LoginPage from './components/Auth/LoginPage';

// Layout
import MainLayout from './components/Layout/MainLayout';

// Pages
import Dashboard from './components/Dashboard/Dashboard';
import TripList from './components/Trips/TripList';
import TripForm from './components/Trips/TripForm';
import ShipmentList from './components/Shipments/ShipmentList';
import ShipmentForm from './components/Shipments/ShipmentForm';
import InvoiceList from './components/Invoicing/InvoiceList';
import InvoiceForm from './components/Invoicing/InvoiceForm';
import InvoiceDetails from './components/Invoicing/InvoiceDetails';
import CreditNoteList from './components/CreditNotes/CreditNoteList';
import CreditNoteForm from './components/CreditNotes/CreditNoteForm';
import CreditNoteDetails from './components/CreditNotes/CreditNoteDetails';
import ChartOfAccounts from './components/Accounting/Setup/ChartOfAccounts';
import ChargeCodeMapping from './components/Accounting/Setup/ChargeCodeMapping';
import JournalEntries from './components/Accounting/JournalEntries';
import AccountsReceivable from './components/Accounting/AccountsReceivable';
import PaymentEntry from './components/Accounting/PaymentEntry';
import ReportDashboard from './components/Reports/ReportDashboard';
import CustomerList from './components/Customers/CustomerList';
import SettingsPage from './components/Settings/SettingsPage';

// Master Data
import {
    MasterDataLayout,
    VehiclesList,
    TrailersList,
    DriversList,
    LocationsList,
    TaxRatesList,
    UsersList
} from './components/MasterData';

// Protected Route wrapper
function ProtectedRoute({ children }) {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return null; // Will be handled by parent loading state
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return children;
}

// Main App Content (separated for AuthProvider context access)
function AppContent() {
    const { isAuthenticated, isLoading: authLoading, logout } = useAuth();
    const [isDbReady, setIsDbReady] = useState(false);
    const [error, setError] = useState(null);
    const [showInitialLoading, setShowInitialLoading] = useState(true);
    const [showAppLoading, setShowAppLoading] = useState(false);

    // Listen for auto-logout event from PreferencesContext
    useEffect(() => {
        const handleAutoLogout = () => {
            console.log('Auto-logout triggered due to inactivity');
            logout();
        };

        window.addEventListener('auto-logout', handleAutoLogout);
        return () => window.removeEventListener('auto-logout', handleAutoLogout);
    }, [logout]);

    useEffect(() => {
        async function initializeDatabase() {
            try {
                // Open database and seed initial data
                await db.open();
                await seedInitialData();

                // Seed comprehensive test data for dashboard and accounting testing
                await seedTestData();

                setIsDbReady(true);
            } catch (err) {
                console.error('Database initialization error:', err);
                setError(err.message);
                setShowInitialLoading(false);
            }
        }

        initializeDatabase();
    }, []);

    // Handle initial loading animation completion
    const handleInitialLoadingComplete = () => {
        setShowInitialLoading(false);
    };

    // Show loading when transitioning from login to app
    useEffect(() => {
        if (isAuthenticated && isDbReady && !showInitialLoading) {
            setShowAppLoading(true);
            // Short delay to show loading then transition to app
            const timer = setTimeout(() => {
                setShowAppLoading(false);
            }, 800);
            return () => clearTimeout(timer);
        }
    }, [isAuthenticated]);

    if (error) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                padding: '2rem'
            }}>
                <div className="card" style={{ maxWidth: '500px' }}>
                    <div className="card-body">
                        <h2 style={{ color: 'var(--color-danger)' }}>Database Error</h2>
                        <p>{error}</p>
                        <button className="btn btn-primary" onClick={() => window.location.reload()}>
                            Reload Application
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Show initial branded loading animation (only on first load/refresh)
    if (!isDbReady || showInitialLoading) {
        return <LoadingAnimation onComplete={handleInitialLoadingComplete} />;
    }

    // Still checking auth state
    if (authLoading) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                background: 'var(--color-bg-primary)'
            }}>
                <div className="spinner" style={{
                    width: '40px',
                    height: '40px',
                    border: '3px solid var(--color-border)',
                    borderTopColor: 'var(--color-primary)',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite'
                }}></div>
            </div>
        );
    }

    // Quick loading transition after login
    if (showAppLoading) {
        return (
            <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                background: 'var(--color-bg-primary)',
                gap: '1rem'
            }}>
                <div className="spinner" style={{
                    width: '40px',
                    height: '40px',
                    border: '3px solid var(--color-border)',
                    borderTopColor: 'var(--color-primary)',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite'
                }}></div>
                <p style={{ color: 'var(--color-text-secondary)' }}>Loading dashboard...</p>
            </div>
        );
    }

    return (
        <>
            <CustomCursor />
            <Routes>
                {/* Login Route - accessible when not authenticated */}
                <Route
                    path="/login"
                    element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
                />

                {/* Protected Routes */}
                <Route path="/" element={
                    <ProtectedRoute>
                        <MainLayout />
                    </ProtectedRoute>
                }>
                    <Route index element={<Dashboard />} />

                    {/* Trips */}
                    <Route path="trips" element={<TripList />} />
                    <Route path="trips/new" element={<TripForm />} />
                    <Route path="trips/:id/edit" element={<TripForm />} />

                    {/* Shipments */}
                    <Route path="shipments" element={<ShipmentList />} />
                    <Route path="shipments/new" element={<ShipmentForm />} />
                    <Route path="shipments/:id/edit" element={<ShipmentForm />} />

                    {/* Invoicing */}
                    <Route path="invoices" element={<InvoiceList />} />
                    <Route path="invoices/new" element={<InvoiceForm />} />
                    <Route path="invoices/:id" element={<InvoiceDetails />} />
                    <Route path="invoices/:id/edit" element={<InvoiceForm />} />

                    {/* Credit Notes */}
                    <Route path="credit-notes" element={<CreditNoteList />} />
                    <Route path="credit-notes/new" element={<CreditNoteForm />} />
                    <Route path="credit-notes/:id" element={<CreditNoteDetails />} />

                    {/* Accounting */}
                    <Route path="accounting/chart-of-accounts" element={<ChartOfAccounts />} />
                    <Route path="accounting/charge-codes" element={<ChargeCodeMapping />} />
                    <Route path="accounting/journal-entries" element={<JournalEntries />} />
                    <Route path="accounting/accounts-receivable" element={<AccountsReceivable />} />
                    <Route path="accounting/payments" element={<PaymentEntry />} />

                    {/* Reports */}
                    <Route path="reports" element={<ReportDashboard />} />

                    {/* Customers */}
                    <Route path="customers" element={<CustomerList />} />

                    {/* Master Data */}
                    <Route path="master-data" element={<MasterDataLayout />}>
                        <Route index element={null} />
                        <Route path="vehicles" element={<VehiclesList />} />
                        <Route path="trailers" element={<TrailersList />} />
                        <Route path="drivers" element={<DriversList />} />
                        <Route path="locations" element={<LocationsList />} />
                        <Route path="customers" element={<CustomerList />} />
                        <Route path="charge-codes" element={<ChargeCodeMapping />} />
                        <Route path="tax-rates" element={<TaxRatesList />} />
                        <Route path="gl-accounts" element={<ChartOfAccounts />} />
                        <Route path="users" element={<UsersList />} />
                    </Route>

                    {/* Settings */}
                    <Route path="settings" element={<SettingsPage />} />

                    {/* Catch all */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>

            <style>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <PreferencesProvider>
                    <AppContent />
                </PreferencesProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
