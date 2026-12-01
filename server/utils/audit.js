import { AuditLog } from '../models/AuditLog.js';

export const logAudit = async ({
  actor = null,
  actorRole = 'system',
  action,
  targetType,
  targetId = '',
  details = {},
  ipAddress = '',
  severity = 'INFO',
}) => {
  try {
    await AuditLog.create({
      actor,
      actorRole,
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      details,
      ipAddress,
      severity,
    });
  } catch (err) {
    // Audit logging should never crash a primary operation
    console.error('AuditLog write error:', err.message);
  }
};
