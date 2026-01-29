import db from '../db/db';

/**
 * Audit Service
 * Provides immutable audit trail for all operations
 */

export async function logAudit(action, entityType, entityId, userId, details = {}) {
    try {
        await db.auditLogs.add({
            timestamp: new Date().toISOString(),
            userId: userId || 1, // Default to admin if no user
            action, // CREATE, UPDATE, DELETE, POST, REVERSE, etc.
            entityType, // trip, shipment, invoice, creditNote, etc.
            entityId,
            details: JSON.stringify(details),
            ipAddress: 'localhost', // In production, capture real IP
            userAgent: navigator.userAgent
        });
    } catch (error) {
        console.error('Failed to log audit:', error);
        // Don't throw - audit logging should not break operations
    }
}

export async function getAuditTrail(entityType, entityId) {
    return await db.auditLogs
        .where('entityType').equals(entityType)
        .and(log => log.entityId === entityId)
        .reverse()
        .sortBy('timestamp');
}

export async function getRecentAuditLogs(limit = 100) {
    return await db.auditLogs
        .orderBy('timestamp')
        .reverse()
        .limit(limit)
        .toArray();
}

export default {
    logAudit,
    getAuditTrail,
    getRecentAuditLogs
};
