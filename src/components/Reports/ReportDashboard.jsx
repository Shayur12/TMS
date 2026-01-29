import React, { useState, useEffect } from 'react';
import { db } from '../../db/db';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import ReportFilters from './ReportFilters';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

export default function ReportDashboard() {
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0]
    });

    const [revenueData, setRevenueData] = useState(null);
    const [customerData, setCustomerData] = useState(null);
    const [totals, setTotals] = useState({ revenue: 0, cost: 0, profit: 0 });

    useEffect(() => {
        loadReports(filters);
    }, []); // Initial load

    async function loadReports(currentFilters) {
        setLoading(true);
        try {
            const start = new Date(currentFilters.startDate);
            const end = new Date(currentFilters.endDate);
            // Add one day to end to include the full day
            end.setDate(end.getDate() + 1);

            // 1. Revenue by Charge Code
            const invoices = await db.invoices
                .where('invoiceDate')
                .between(currentFilters.startDate, end.toISOString().split('T')[0])
                .filter(i => i.isPosted === true)
                .toArray();

            const invIds = invoices.map(i => i.id);
            const lines = await db.invoiceLines.where('invoiceId').anyOf(invIds).toArray();

            // Group by Charge Code description (or look up code)
            const revenueByCode = {};
            let totalRev = 0;

            for (const line of lines) {
                if (!revenueByCode[line.description]) revenueByCode[line.description] = 0;
                const amount = line.quantity * line.rate;
                revenueByCode[line.description] += amount;
                totalRev += amount;
            }

            setRevenueData({
                labels: Object.keys(revenueByCode),
                datasets: [{
                    label: 'Revenue',
                    data: Object.values(revenueByCode),
                    backgroundColor: [
                        'rgba(59, 130, 246, 0.7)',
                        'rgba(16, 185, 129, 0.7)',
                        'rgba(245, 158, 11, 0.7)',
                        'rgba(239, 68, 68, 0.7)',
                        'rgba(139, 92, 246, 0.7)',
                    ]
                }]
            });

            // 2. Top Customers
            const revenueByCust = {};
            const customers = await db.customers.toArray();
            const customerMap = {};
            customers.forEach(c => customerMap[c.id] = c.customerName);

            for (const inv of invoices) {
                const name = customerMap[inv.customerId] || 'Unknown';
                if (!revenueByCust[name]) revenueByCust[name] = 0;
                revenueByCust[name] += inv.totalAmount; // Using total amount (inc tax) for simple breakdown
            }

            // Sort Top 5
            const sortedCusts = Object.entries(revenueByCust).sort((a, b) => b[1] - a[1]).slice(0, 5);

            setCustomerData({
                labels: sortedCusts.map(i => i[0]),
                datasets: [{
                    label: 'Revenue',
                    data: sortedCusts.map(i => i[1]),
                    backgroundColor: 'rgba(59, 130, 246, 0.8)',
                }]
            });

            setTotals({
                revenue: totalRev,
                cost: 0, // Mock cost for now as we don't have expense module fully wired
                profit: totalRev
            });

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    function handleFilterChange(newFilters) {
        setFilters(newFilters);
        loadReports(newFilters);
    }

    return (
        <div className="container pb-12">
            <h1>Reports & Analytics</h1>
            <p className="mb-6">Financial performance and operational insights</p>

            <ReportFilters onFilterChange={handleFilterChange} />

            <div className="grid grid-cols-4 gap-6 mb-8">
                <div className="card p-6 border-l-4 border-l-primary">
                    <div className="text-secondary text-xs uppercase font-bold">Total Revenue (Ex VAT)</div>
                    <div className="text-2xl font-bold mt-2">R {totals.revenue.toLocaleString()}</div>
                </div>
                <div className="card p-6 border-l-4 border-l-warning">
                    <div className="text-secondary text-xs uppercase font-bold">Total Invoices</div>
                    <div className="text-2xl font-bold mt-2">{revenueData?.datasets[0].data.length > 0 ? 'Data Loaded' : '0'}</div>
                </div>
                {/* Placeholders for future metrics */}
            </div>

            <div className="grid grid-cols-2 gap-6">
                <div className="card p-6">
                    <h3 className="mb-4">Revenue by Service Type</h3>
                    <div className="h-[300px] flex justify-center">
                        {revenueData ? <Doughnut data={revenueData} options={{ maintainAspectRatio: false }} /> : 'No Data'}
                    </div>
                </div>

                <div className="card p-6">
                    <h3 className="mb-4">Top Customers Revenue</h3>
                    <div className="h-[300px]">
                        {customerData ? <Bar data={customerData} options={{ maintainAspectRatio: false, indexAxis: 'y' }} /> : 'No Data'}
                    </div>
                </div>
            </div>
        </div>
    );
}
