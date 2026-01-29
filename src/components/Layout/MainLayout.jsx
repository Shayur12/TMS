import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function MainLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(true);

    return (
        <div style={{ display: 'flex', minHeight: '100vh' }}>
            <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />

            <div style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                marginLeft: sidebarOpen ? '260px' : '0',
                transition: 'margin-left var(--transition-base)'
            }}>
                <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />

                <main style={{
                    flex: 1,
                    padding: 'var(--space-8)',
                    backgroundColor: 'var(--color-bg-primary)',
                    overflowY: 'auto'
                }}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
