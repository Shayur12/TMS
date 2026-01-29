import React, { useEffect, useState } from 'react';
import { db } from '../../db/db';

export default function JournalEntries() {
    const [entries, setEntries] = useState([]);
    const [accounts, setAccounts] = useState({});

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        // Load last 50 entries
        const journalEntries = await db.journalEntries.reverse().limit(50).toArray();

        // Load accounts for names
        const accs = await db.glAccounts.toArray();
        const accMap = {};
        accs.forEach(a => accMap[a.id] = a.accountName);
        setAccounts(accMap);

        // Load lines for these entries
        const entryIds = journalEntries.map(e => e.id);
        const lines = await db.journalEntryLines.where('journalEntryId').anyOf(entryIds).toArray();

        // Attach lines to entries
        const entriesWithLines = journalEntries.map(e => ({
            ...e,
            lines: lines.filter(l => l.journalEntryId === e.id)
        }));

        setEntries(entriesWithLines);
    }

    return (
        <div className="container">
            <h1>Journal Entries</h1>
            <p className="mb-6">Financial Audit Trail (Recent 50 transactions)</p>

            <div className="flex flex-col gap-4">
                {entries.length === 0 && <div className="card p-6">No journal entries posted yet.</div>}

                {entries.map(entry => (
                    <div key={entry.id} className="card overflow-hidden">
                        <div className="card-header bg-bg-tertiary py-3 flex justify-between items-center">
                            <div>
                                <span className="font-bold mr-4">{entry.entryNumber}</span>
                                <span className="text-sm text-secondary">{new Date(entry.entryDate).toLocaleDateString()}</span>
                            </div>
                            <div className="text-sm font-medium">{entry.description}</div>
                        </div>
                        <table className="table w-full">
                            <thead>
                                <tr className="text-xs text-secondary border-b border-color-border">
                                    <th className="pl-6 w-1/2 text-left py-2 font-normal">Account</th>
                                    <th className="text-left py-2 font-normal">Description</th>
                                    <th className="text-right py-2 font-normal">Debit</th>
                                    <th className="pr-6 text-right py-2 font-normal">Credit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {entry.lines.map((line, idx) => (
                                    <tr key={idx} className="text-sm">
                                        <td className="pl-6 py-2">{accounts[line.glAccountId]}</td>
                                        <td className="py-2 text-secondary">{line.description}</td>
                                        <td className="text-right py-2">{line.debit > 0 ? line.debit.toFixed(2) : '-'}</td>
                                        <td className="pr-6 text-right py-2">{line.credit > 0 ? line.credit.toFixed(2) : '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ))}
            </div>
        </div>
    );
}
