const AuditLog = require('../models/AuditLog');

// Writes an audit trail entry for every important state change.
// Never throws — a logging failure must not break the business action.
async function logAudit({ actor = null, action, entityType, entityId, previousState = null, newState = null }) {
  try {
    await AuditLog.create({ actor: actor || null, action, entityType, entityId, previousState, newState });
  } catch (e) {
    console.error('[audit] failed to write log:', e.message);
  }
}

module.exports = { logAudit };
