import React, { useEffect, useState } from 'react';
import { db } from '../../../db/db';

export default function ChartOfAccounts() {
    const [accounts, setAccounts] = useState([]);

    useEffect(() => {
        async function loadAccounts() {
            const all = await db.glAccounts.orderBy('accountCode').toArray();
            setAccounts(all);
        }
        loadAccounts();
    }, []);

    return (
        <div className="container">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1>Chart of Accounts</h1>
                    <p>General Ledger Accounts Configuration</p>
                </div>
                <button className="btn btn-primary" disabled>+ New Account</button>
            </div>

            <div className="card">
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Account Name</th>
                                <th>Type</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {accounts.map(acc => (
                                <tr key={acc.id}>
                                    <td className="font-mono font-medium">{acc.accountCode}</td>
                                    <td>{acc.accountName}</td>
                                    <td><span className="badge badge-secondary">{acc.accountType}</span></td>
                                    <td>{acc.isActive ? 'Active' : 'Inactive'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
