import React, { useEffect, useState } from 'react';
import { db } from '../../../db/db';

export default function ChargeCodeMapping() {
    const [chargeCodes, setChargeCodes] = useState([]);
    const [glAccounts, setGlAccounts] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        const [codes, accounts] = await Promise.all([
            db.chargeCodes.toArray(),
            db.glAccounts.filter(a => a.accountType === 'Revenue').toArray()
        ]);
        setChargeCodes(codes);
        setGlAccounts(accounts);
    }

    async function updateMapping(id, glAccountId) {
        await db.chargeCodes.update(id, { glAccountId: parseInt(glAccountId) });
        loadData(); // Reload to refresh UI (or optimistic update)
    }

    return (
        <div className="container">
            <h1>Charge Codes Configuration</h1>
            <p className="mb-6">Map operational service charges to financial revenue accounts.</p>

            <div className="card">
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Description</th>
                                <th>Default Rate</th>
                                <th>GL Account (Revenue)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {chargeCodes.map(code => (
                                <tr key={code.id}>
                                    <td className="font-bold">{code.code}</td>
                                    <td>{code.description}</td>
                                    <td>R {code.defaultRate.toFixed(2)}</td>
                                    <td>
                                        <select
                                            className="form-select text-sm py-1"
                                            value={code.glAccountId}
                                            onChange={(e) => updateMapping(code.id, e.target.value)}
                                        >
                                            {glAccounts.map(acc => (
                                                <option key={acc.id} value={acc.id}>
                                                    {acc.accountCode} - {acc.accountName}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
