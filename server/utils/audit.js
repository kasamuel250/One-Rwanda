const supabase = require('../supabase');

async function logAudit({
  req,
  actorUserId,
  actionType,
  targetType,
  targetId,
  status,
  errorMessage,
  metadata = {},
}) {
  // Never break the main request because auditing failed.
  try {
    await supabase.from('audit_logs').insert({
      request_id: req?.requestId || null,
      actor_user_id: actorUserId || null,
      action_type: actionType,
      target_type: targetType || null,
      target_id: targetId || null,
      status,
      error_message: errorMessage || null,
      metadata,
    });
  } catch (e) {
    console.error('Audit log failed:', e.message);
  }
}

module.exports = { logAudit };

