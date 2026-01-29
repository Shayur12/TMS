import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../db/db';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, ArcElement);

export default function Dashboard() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        activeTrips: 0,
        pendingShipments: 0,
        outstandingRevenue: 0,
        monthlyRevenue: 0,
        totalInvoices: 0,
        paidInvoices: 0,
        overdueInvoices: 0
    });

    const [invoiceStatusData, setInvoiceStatusData] = useState(null);
    const [revenueChartData, setRevenueChartData] = useState(null);
    const [recentActivity, setRecentActivity] = useState([]);

    useEffect(() => {
        loadDashboardData();
    }, []);

    async function loadDashboardData() {
        try {
            // Active Trips (Planned or In Transit)
            const activeTrips = await db.trips
                .filter(t => t.status === 'Planned' || t.status === 'In Transit')
                .count();

            // Pending Shipments (Created or Planned)
            const pendingShipments = await db.shipments
                .filter(s => s.status === 'Created' || s.status === 'Planned')
                .count();

            // Outstanding Revenue (Posted but not Paid invoices)
            const unpaidInvoices = await db.invoices
                .filter(i => i.isPosted === true && i.status !== 'Paid')
                .toArray();

            const outstandingRevenue = unpaidInvoices.reduce((sum, inv) => {
                return sum + inv.totalAmount;
            }, 0);

            // Monthly Revenue (current month, posted invoices)
            const now = new Date();
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

            const monthlyInvoices = await db.invoices
                .filter(i => {
                    const invDate = new Date(i.invoiceDate);
                    return i.isPosted === true && invDate >= monthStart && invDate <= monthEnd;
                })
                .toArray();

            const monthlyRevenue = monthlyInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

            // Invoice Statistics
            const allInvoices = await db.invoices.toArray();
            const totalInvoices = allInvoices.length;
            const paidInvoices = allInvoices.filter(i => i.status === 'Paid').length;

            // Overdue invoices
            const today = new Date().toISOString().split('T')[0];
            const overdueInvoices = unpaidInvoices.filter(i => i.dueDate < today).length;

            setStats({
                activeTrips,
                pendingShipments,
                outstandingRevenue,
                monthlyRevenue,
                totalInvoices,
                paidInvoices,
                overdueInvoices
            });

            // Invoice Status Distribution
            const statusCounts = {
                Draft: allInvoices.filter(i => i.status === 'Draft').length,
                Finalized: allInvoices.filter(i => i.status === 'Finalized').length,
                Posted: allInvoices.filter(i => i.status === 'Posted').length,
                Paid: paidInvoices
            };

            setInvoiceStatusData({
                labels: Object.keys(statusCounts),
                datasets: [{
                    label: 'Invoices',
                    data: Object.values(statusCounts),
                    backgroundColor: [
                        'rgba(156, 163, 175, 0.7)',
                        'rgba(59, 130, 246, 0.7)',
                        'rgba(16, 185, 129, 0.7)',
                        'rgba(34, 197, 94, 0.7)'
                    ],
                    borderColor: [
                        'rgba(156, 163, 175, 1)',
                        'rgba(59, 130, 246, 1)',
                        'rgba(16, 185, 129, 1)',
                        'rgba(34, 197, 94, 1)'
                    ],
                    borderWidth: 2
                }]
            });

            // Revenue Trend (last 6 months)
            const revenueByMonth = {};
            for (let i = 5; i >= 0; i--) {
                const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                revenueByMonth[monthKey] = 0;
            }

            const last6MonthsInvoices = await db.invoices
                .filter(i => {
                    const invDate = new Date(i.invoiceDate);
                    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
                    return i.isPosted === true && invDate >= sixMonthsAgo;
                })
                .toArray();

            last6MonthsInvoices.forEach(inv => {
                const invDate = new Date(inv.invoiceDate);
                const monthKey = invDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                if (revenueByMonth[monthKey] !== undefined) {
                    revenueByMonth[monthKey] += inv.totalAmount;
                }
            });

            setRevenueChartData({
                labels: Object.keys(revenueByMonth),
                datasets: [{
                    label: 'Revenue (R)',
                    data: Object.values(revenueByMonth),
                    borderColor: 'rgba(59, 130, 246, 1)',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            });

            // Recent Activity
            const recentInvoices = await db.invoices.reverse().limit(5).toArray();
            const recentPayments = await db.payments.reverse().limit(5).toArray();
            const recentTrips = await db.trips.reverse().limit(5).toArray();

            const activities = [
                ...recentInvoices.map(i => ({
                    type: 'invoice',
                    description: `Invoice ${i.invoiceNumber} - ${i.status}`,
                    date: i.createdAt,
                    icon: '📄'
                })),
                ...recentPayments.map(p => ({
                    type: 'payment',
                    description: `Payment ${p.paymentNumber} - R ${p.amount.toFixed(2)}`,
                    date: p.createdAt,
                    icon: '💰'
                })),
                ...recentTrips.map(t => ({
                    type: 'trip',
                    description: `Trip ${t.tripNumber} - ${t.status}`,
                    date: t.createdAt,
                    icon: '🚛'
                }))
            ];

            activities.sort((a, b) => new Date(b.date) - new Date(a.date));
            setRecentActivity(activities.slice(0, 10));

        } catch (error) {
            console.error('Error loading dashboard data:', error);
        } finally {
            setLoading(false);
        }
    }

    if (loading) {
        return (
            <div className="container">
                <div className="flex items-center justify-center" style={{ minHeight: '400px' }}>
                    <div className="text-center">
                        <div className="spinner mb-4" style={{ width: '3rem', height: '3rem', margin: '0 auto' }}></div>
                        <p className="text-secondary">Loading dashboard...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="container pb-12">
            <div className="mb-8">
                <h1 className="mb-2">Dashboard</h1>
                <p className="text-secondary">Transport Management System Overview</p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-4 gap-6 mb-8">
                <div className="card p-6 border-l-4 border-l-primary hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/trips')}>
                    <div className="flex justify-between items-start mb-2">
                        <div className="text-secondary text-xs uppercase font-bold">Active Trips</div>
                        <span className="text-2xl">🚛</span>
                    </div>
                    <div className="text-3xl font-bold text-primary">{stats.activeTrips}</div>
                    <div className="text-xs text-secondary mt-2">In Transit or Planned</div>
                </div>

                <div className="card p-6 border-l-4 border-l-warning hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/shipments')}>
                    <div className="flex justify-between items-start mb-2">
                        <div className="text-secondary text-xs uppercase font-bold">Pending Shipments</div>
                        <span className="text-2xl">📦</span>
                    </div>
                    <div className="text-3xl font-bold text-warning">{stats.pendingShipments}</div>
                    <div className="text-xs text-secondary mt-2">Awaiting Assignment</div>
                </div>

                <div className="card p-6 border-l-4 border-l-danger hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/accounting/accounts-receivable')}>
                    <div className="flex justify-between items-start mb-2">
                        <div className="text-secondary text-xs uppercase font-bold">Outstanding AR</div>
                        <span className="text-2xl">💵</span>
                    </div>
                    <div className="text-3xl font-bold text-danger">R {stats.outstandingRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    <div className="text-xs text-secondary mt-2">{stats.overdueInvoices} Overdue</div>
                </div>

                <div className="card p-6 border-l-4 border-l-success hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/reports')}>
                    <div className="flex justify-between items-start mb-2">
                        <div className="text-secondary text-xs uppercase font-bold">Monthly Revenue</div>
                        <span className="text-2xl">📊</span>
                    </div>
                    <div className="text-3xl font-bold text-success">R {stats.monthlyRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    <div className="text-xs text-secondary mt-2">Current Month (Posted)</div>
                </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-3 gap-6 mb-8">
                <div className="card p-6 col-span-2">
                    <h3 className="mb-4">Revenue Trend (Last 6 Months)</h3>
                    <div style={{ height: '300px' }}>
                        {revenueChartData ? (
                            <Line
                                data={revenueChartData}
                                options={{
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: {
                                            display: false
                                        }
                                    },
                                    scales: {
                                        y: {
                                            beginAtZero: true,
                                            ticks: {
                                                callback: function (value) {
                                                    return 'R ' + value.toLocaleString();
                                                }
                                            }
                                        }
                                    }
                                }}
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full text-secondary">No data available</div>
                        )}
                    </div>
                </div>

                <div className="card p-6">
                    <h3 className="mb-4">Invoice Status</h3>
                    <div style={{ height: '300px' }}>
                        {invoiceStatusData ? (
                            <Doughnut
                                data={invoiceStatusData}
                                options={{
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: {
                                            position: 'bottom'
                                        }
                                    }
                                }}
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full text-secondary">No data available</div>
                        )}
                    </div>
                </div>
            </div>

            {/* Secondary Stats */}
            <div className="grid grid-cols-3 gap-6 mb-8">
                <div className="card p-4 bg-bg-tertiary">
                    <div className="text-sm text-secondary mb-1">Total Invoices</div>
                    <div className="text-2xl font-bold">{stats.totalInvoices}</div>
                </div>
                <div className="card p-4 bg-bg-tertiary">
                    <div className="text-sm text-secondary mb-1">Paid Invoices</div>
                    <div className="text-2xl font-bold text-success">{stats.paidInvoices}</div>
                </div>
                <div className="card p-4 bg-bg-tertiary">
                    <div className="text-sm text-secondary mb-1">Collection Rate</div>
                    <div className="text-2xl font-bold text-info">
                        {stats.totalInvoices > 0 ? ((stats.paidInvoices / stats.totalInvoices) * 100).toFixed(1) : 0}%
                    </div>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="card">
                <div className="card-header flex justify-between items-center">
                    <h3 className="card-title">Recent Activity</h3>
                    <button className="btn btn-sm btn-ghost">View All</button>
                </div>
                <div className="divide-y divide-color-border">
                    {recentActivity.length === 0 ? (
                        <div className="p-8 text-center text-secondary">No recent activity</div>
                    ) : (
                        recentActivity.map((activity, idx) => (
                            <div key={idx} className="p-4 hover:bg-bg-tertiary transition-colors flex items-center gap-4">
                                <span className="text-2xl">{activity.icon}</span>
                                <div className="flex-1">
                                    <div className="font-medium">{activity.description}</div>
                                    <div className="text-xs text-secondary">{new Date(activity.date).toLocaleString()}</div>
                                </div>
                                <span className={`badge ${activity.type === 'invoice' ? 'badge-info' :
                                        activity.type === 'payment' ? 'badge-success' :
                                            'badge-secondary'
                                    }`}>
                                    {activity.type}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
