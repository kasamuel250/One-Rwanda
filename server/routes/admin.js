const express = require('express');
const supabase = require('../supabase');
const { protect, requireAdmin, requirePlatformAdmin } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');
const { isMissingSchemaError } = require('../services/schema');
const { getAccountTable, updateAccount } = require('../services/profiles');
const {
  listRoles,
  assignRole,
  revokeRole,
  getUserRoles,
  getUserAssignmentsDetailed,
  countActiveSuperAdmins,
  isAdmin,
} = require('../services/rbac');

const router = express.Router();

router.use(protect, requireAdmin);

function presentAccount(table, row) {
  if (!row) return row;
  const accountStatus =
    row.account_status || row.approval_status || row.status || 'active';
  return {
    ...row,
    name: row.name || row.full_name || '',
    full_name: row.full_name || row.name || '',
    phone: row.phone || row.mobile || '',
    mobile: row.mobile || row.phone || '',
    account_status: accountStatus,
    approval_status: row.approval_status || (accountStatus === 'active' ? 'approved' : accountStatus),
    status: row.status || (accountStatus === 'active' ? 'active' : accountStatus),
    _table: table,
  };
}

async function countRows(build) {
  try {
    const { count, error } = await build();
    if (error) return 0;
    return count || 0;
  } catch (_) {
    return 0;
  }
}

async function enforceLastAdmin(targetId, nextRole) {
  const targetRoles = await getUserRoles(targetId);
  const wasAdmin = targetRoles.isAdmin;
  const willBeAdmin = isAdmin([nextRole]);
  if (wasAdmin && !willBeAdmin) {
    const total = await countActiveSuperAdmins();
    if (total !== null && total <= 1) {
      const error = new Error('You cannot remove the last administrator account.');
      error.statusCode = 409;
      throw error;
    }
  }
}

router.get('/stats', async (req, res) => {
  try {
    const table = await getAccountTable();
    const profileSchema = table === 'profiles';

    const totalUsers = await countRows(() =>
      supabase.from(table).select('*', { count: 'exact', head: true })
    );

    const pendingUsers = await countRows(() => {
      const query = supabase.from(table).select('*', { count: 'exact', head: true });
      return profileSchema
        ? query.eq('account_status', 'pending')
        : query.eq('approval_status', 'pending');
    });

    const bannedUsers = await countRows(() => {
      const query = supabase.from(table).select('*', { count: 'exact', head: true });
      return profileSchema
        ? query.in('account_status', ['suspended', 'banned', 'rejected'])
        : query.eq('status', 'banned');
    });

    const totalRequests = await countRows(() =>
      supabase.from('requests').select('*', { count: 'exact', head: true })
    );

    const admins = await countActiveSuperAdmins();

    return res.json({
      stats: {
        totalUsers,
        pendingUsers,
        bannedUsers,
        totalRequests,
        totalAdmins: admins === null ? 0 : admins,
      },
      schema: table,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Could not load admin statistics.',
      detail: error.message,
    });
  }
});

router.get('/roles', async (req, res) => {
  try {
    const roles = await listRoles();
    return res.json({ roles });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.get('/users', async (req, res) => {
  try {
    const table = await getAccountTable();
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return res.status(400).json({ message: error.message });
    return res.json({ users: (data || []).map((row) => presentAccount(table, row)) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.get('/users/:id', async (req, res) => {
  try {
    const table = await getAccountTable();
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (error) return res.status(400).json({ message: error.message });
    if (!data) return res.status(404).json({ message: 'User not found' });

    const rbac = await getUserRoles(req.params.id, data.role);
    const assignments = await getUserAssignmentsDetailed(req.params.id).catch(() => []);

    return res.json({
      user: { ...presentAccount(table, data), roles: rbac.roles },
      roles: assignments,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.patch('/users/:id', async (req, res) => {
  try {
    const body = req.body || {};
    const allowed = ['name', 'full_name', 'email', 'username', 'mobile', 'phone', 'role',
      'province', 'district', 'sector', 'cell', 'village', 'national_id',
      'approval_status', 'account_status', 'status', 'avatar_url'];

    const updates = {};
    for (const key of allowed) {
      if (body[key] !== undefined) updates[key] = body[key];
    }

    const nextRole = body.role !== undefined ? String(body.role).toLowerCase() : null;
    delete updates.role;

    if (nextRole) {
      await enforceLastAdmin(req.params.id, nextRole);
      const current = await getUserAssignmentsDetailed(req.params.id).catch(() => []);
      for (const assignment of current) {
        if (assignment.code) {
          await revokeRole({ targetUserId: req.params.id, roleCode: assignment.code }).catch(() => {});
        }
      }
      await assignRole({
        targetUserId: req.params.id,
        roleCode: nextRole,
        actorUserId: req.user.id,
      });
    }

    let account = null;
    if (Object.keys(updates).length) {
      account = await updateAccount(req.params.id, updates, null);
    } else {
      const table = await getAccountTable();
      const { data } = await supabase.from(table).select('*').eq('id', req.params.id).maybeSingle();
      account = data;
    }

    await logAudit({
      req,
      actorUserId: req.user.id,
      actionType: 'ADMIN_USER_UPDATED',
      targetType: 'user',
      targetId: req.params.id,
      status: 'success',
      metadata: { fields: Object.keys(updates), role: nextRole },
    });

    return res.json({ user: account });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ message: error.message });
  }
});

router.patch('/users/:id/approve', async (req, res) => {
  try {
    const { approval_status } = req.body || {};
    if (!['approved', 'rejected', 'pending'].includes(approval_status)) {
      return res.status(400).json({
        message: 'Invalid status. Use "approved", "rejected", or "pending".',
      });
    }

    const account = await updateAccount(
      req.params.id,
      {
        approval_status,
        account_status: approval_status,
        status: approval_status === 'approved' ? 'active' : undefined,
      },
      null
    );

    await logAudit({
      req,
      actorUserId: req.user.id,
      actionType:
        approval_status === 'approved'
          ? 'ADMIN_USER_APPROVED'
          : approval_status === 'rejected'
            ? 'ADMIN_USER_REJECTED'
            : 'ADMIN_USER_SET_PENDING',
      targetType: 'user',
      targetId: req.params.id,
      status: 'success',
    });

    return res.json({ user: account });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.patch('/users/:id/ban', async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['active', 'banned'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Use "active" or "banned".' });
    }
    if (String(req.params.id) === String(req.user.id)) {
      return res.status(403).json({ message: 'You cannot change the status of your own account.' });
    }

    const account = await updateAccount(
      req.params.id,
      {
        status,
        account_status: status === 'banned' ? 'suspended' : 'active',
      },
      null
    );

    await logAudit({
      req,
      actorUserId: req.user.id,
      actionType: status === 'banned' ? 'ADMIN_USER_BANNED' : 'ADMIN_USER_UNBANNED',
      targetType: 'user',
      targetId: req.params.id,
      status: 'success',
    });

    return res.json({ user: account });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user.id)) {
      return res.status(403).json({ message: 'You cannot delete your own account.' });
    }

    const targetRoles = await getUserRoles(req.params.id);
    if (targetRoles.isAdmin) {
      const total = await countActiveSuperAdmins();
      if (total !== null && total <= 1) {
        return res.status(409).json({ message: 'You cannot delete the last administrator account.' });
      }
    }

    const table = await getAccountTable();
    const { error: dbError } = await supabase.from(table).delete().eq('id', req.params.id);
    if (dbError) return res.status(400).json({ message: dbError.message });

    try {
      await supabase.from('user_roles').delete().eq('user_id', req.params.id);
    } catch (_) {}

    try {
      await supabase.auth.admin.deleteUser(req.params.id);
    } catch (_) {}

    await logAudit({
      req,
      actorUserId: req.user.id,
      actionType: 'ADMIN_USER_DELETED',
      targetType: 'user',
      targetId: req.params.id,
      status: 'success',
    });

    return res.json({ message: 'User deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

/* ── Role assignment ─────────────────────────────────────── */

router.post('/users/:id/roles', requirePlatformAdmin, async (req, res) => {
  try {
    const roleCode = req.body?.role || req.body?.roleCode;
    if (!roleCode) return res.status(400).json({ message: 'role is required' });
    const nextRole = String(roleCode).toLowerCase();

    await enforceLastAdmin(req.params.id, nextRole);
    await assignRole({ targetUserId: req.params.id, roleCode: nextRole, actorUserId: req.user.id });

    await logAudit({
      req,
      actorUserId: req.user.id,
      actionType: 'ADMIN_ROLE_ASSIGNED',
      targetType: 'user_role',
      targetId: req.params.id,
      status: 'success',
      metadata: { role: nextRole },
    });

    const rbac = await getUserRoles(req.params.id);
    return res.status(201).json({ roles: rbac.roles });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ message: error.message });
  }
});

router.delete('/users/:id/roles/:roleCode', requirePlatformAdmin, async (req, res) => {
  try {
    const roleCode = String(req.params.roleCode).toLowerCase();
    await enforceLastAdmin(req.params.id, 'citizen');

    await revokeRole({
      targetUserId: req.params.id,
      roleCode,
      actorUserId: req.user.id,
    });

    await logAudit({
      req,
      actorUserId: req.user.id,
      actionType: 'ADMIN_ROLE_REVOKED',
      targetType: 'user_role',
      targetId: req.params.id,
      status: 'success',
      metadata: { role: roleCode },
    });

    const rbac = await getUserRoles(req.params.id);
    return res.json({ roles: rbac.roles });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ message: error.message });
  }
});

/* ── Requests (optional table) ───────────────────────────── */

router.get('/requests', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      if (isMissingSchemaError(error)) return res.json({ requests: [] });
      return res.status(400).json({ message: error.message });
    }
    return res.json({ requests: data || [] });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.patch('/requests/:id', async (req, res) => {
  try {
    const { status } = req.body || {};
    const { data, error } = await supabase
      .from('requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .maybeSingle();
    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(503).json({ message: 'The requests table is not available in this database.' });
      }
      return res.status(400).json({ message: error.message });
    }
    return res.json({ request: data });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.delete('/requests/:id', async (req, res) => {
  try {
    const { error } = await supabase.from('requests').delete().eq('id', req.params.id);
    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(503).json({ message: 'The requests table is not available in this database.' });
      }
      return res.status(400).json({ message: error.message });
    }
    return res.json({ message: 'Request deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
