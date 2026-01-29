import React, { useEffect, useState } from 'react';
import { db } from '../../db/db';
import { getInvoiceAging } from '../../services/financialService';

export default function AccountsReceivable() {
    const [aging, setAging] = useState(null);
    const [customers, setCustomers] = useState([]);

    useEffect(() => {
        async function load() {
            const report = await getInvoiceAging();
            setAging(report);

            // Load customer balances would go here
            const custs = await db.customers.toArray();
            setCustomers(custs);
        }
        load();
    }, []);

    if (!aging) return <div className="p-6">Loading AR...</div>;

    return (
        <div className="container">
            <h1>Accounts Receivable</h1>

            <div className="grid grid-cols-5 gap-4 mb-8">
                <div className="card p-4 text-center">
                    <div className="text-secondary text-xs uppercase font-bold">Current</div>
                    <div className="text-xl font-bold mt-1 text-success">R {aging.current.toFixed(2)}</div>
                </div>
                <div className="card p-4 text-center">
                    <div className="text-secondary text-xs uppercase font-bold">30 Days</div>
                    <div className="text-xl font-bold mt-1 text-info">R {aging.days30.toFixed(2)}</div>
                </div>
                <div className="card p-4 text-center">
                    <div className="text-secondary text-xs uppercase font-bold">60 Days</div>
                    <div className="text-xl font-bold mt-1 text-warning">R {aging.days60.toFixed(2)}</div>
                </div>
                <div className="card p-4 text-center">
                    <div className="text-secondary text-xs uppercase font-bold">90 Days</div>
                    <div className="text-xl font-bold mt-1 text-danger">R {aging.days90.toFixed(2)}</div>
                </div>
                <div className="card p-4 text-center">
                    <div className="text-secondary text-xs uppercase font-bold">90+ Days</div>
                    <div className="text-xl font-bold mt-1 text-danger">R {aging.days90Plus.toFixed(2)}</div>
                </div>
            </div>

            <div className="card">
                <div className="card-header">Customer Balances</div>
                <div className="p-6 text-center text-secondary">
                    Detailed customer aging list would appear here.
                </div>
            </div>
        </div>
    );
}
