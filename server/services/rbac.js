const supabase = require('../supabase');
const { resolveTable, resolveTableSafe, isMissingSchemaError } = require('./schema');

/*
 * Central role / permission resolution.
 *
 * Trusted sources, in order:
 *   1. public.user_roles + public.roles (multi-role assignments)
 *   2. the legacy single `role` column on the account row
 *
 * Request bodies, user metadata and usernames are never consulted.
 */

const ADMIN_ROLES = new Set(['admin', 'super_admin', 'platform_admin']);
const PLATFORM_ADMIN_ROLES = new Set(['super_admin', 'platform_admin']);
const SCHOOL_ADMIN_ROLES = new Set(['head_teacher', 'school_admin', 'master', 'deputy_headteacher']);
const RESTRICTED_ROLES = new Set([
  'government_official', 'head_teacher', 'master', 'doctor', 'police_officer',
]);

function normalizeRoleCode(value) {
  if (!value) return null;
  return String(value).trim().toLowerCase();
}

function roleCodeFromRow(row) {
  if (!row) return null;
  return normalizeRoleCode(
    row.code || row.role_code || row.name || row.slug || row.role || null
  );
}

async function loadRoleCatalog() {
  const rolesTable = await resolveTableSafe('roles', null);
  if (!rolesTable) return { table: null, byId: new Map(), byCode: new Map(), rows: [] };

  const { data, error } = await supabase.from(rolesTable).select('*');
  if (error) {
    if (isMissingSchemaError(error)) return { table: null, byId: new Map(), byCode: new Map(), rows: [] };
    throw error;
  }

  const byId = new Map();
  const byCode = new Map();
  for (const row of data || []) {
    const code = roleCodeFromRow(row);
    if (row.id !== undefined && row.id !== null) byId.set(String(row.id), code);
    if (code) byCode.set(code, row);
  }
  return { table: rolesTable, byId, byCode, rows: data || [] };
}

async function loadAssignments(userId) {
  const userRolesTable = await resolveTableSafe('user_roles', null);
  if (!userRolesTable) return [];

  const { data, error } = await supabase
    .from(userRolesTable)
    .select('*')
    .eq('user_id', userId);
  if (error) {
    if (isMissingSchemaError(error)) return [];
    throw error;
  }
  return data || [];
}

/**
 * Resolve every role for a user. `legacyRole` is the account row's `role`
 * column, used as a backward-compatible fallback when user_roles is absent.
 */
async function getUserRoles(userId, legacyRole = null) {
  const codes = new Set();
  let catalog = { byId: new Map(), byCode: new Map(), rows: [], table: null };

  try {
    catalog = await loadRoleCatalog();
    const assignments = await loadAssignments(userId);
    for (const assignment of assignments) {
      const direct = roleCodeFromRow(assignment);
      if (direct) {
        codes.add(direct);
        continue;
      }
      const roleId = assignment.role_id ?? assignment.roleId ?? assignment.role;
      if (roleId !== undefined && roleId !== null) {
        const fromCatalog = catalog.byId.get(String(roleId));
        if (fromCatalog) codes.add(fromCatalog);
      }
    }
  } catch (error) {
    if (!isMissingSchemaError(error)) {
      console.error('RBAC load failed:', error.message);
    }
  }

  const legacy = normalizeRoleCode(legacyRole);
  if (legacy) codes.add(legacy);

  const roles = [...codes].filter(Boolean);
  return {
    roles,
    primary: roles[0] || 'citizen',
    isAdmin: roles.some((r) => ADMIN_ROLES.has(r)),
    isPlatformAdmin: roles.some((r) => PLATFORM_ADMIN_ROLES.has(r)),
    schoolRoles: roles.filter((r) => SCHOOL_ADMIN_ROLES.has(r)),
    rolesTable: catalog.table,
    catalog,
  };
}

function isAdmin(roles = []) {
  return roles.some((r) => ADMIN_ROLES.has(normalizeRoleCode(r)));
}

function isPlatformAdmin(roles = []) {
  return roles.some((r) => PLATFORM_ADMIN_ROLES.has(normalizeRoleCode(r)));
}

function hasRole(roles = [], ...wanted) {
  const normalized = new Set(roles.map(normalizeRoleCode));
  return wanted.flat().map(normalizeRoleCode).some((r) => normalized.has(r));
}

async function listRoles() {
  const catalog = await loadRoleCatalog();
  if (!catalog.table) return [];
  return catalog.rows
    .map((row) => ({
      id: row.id,
      code: roleCodeFromRow(row),
      name: row.name || row.code || row.role_code || null,
      raw: row,
    }))
    .sort((a, b) => String(a.code || '').localeCompare(String(b.code || '')));
}

async function resolveRoleId(roleCode) {
  const catalog = await loadRoleCatalog();
  if (!catalog.table) {
    throw Object.assign(new Error('The roles table is not available in this database.'), {
      statusCode: 503,
      code: 'RBAC_SCHEMA_MISSING',
    });
  }
  const code = normalizeRoleCode(roleCode);
  const row = catalog.byCode.get(code);
  if (!row) {
    throw Object.assign(new Error(`Unknown role: ${roleCode}`), {
      statusCode: 400,
      code: 'UNKNOWN_ROLE',
    });
  }
  return { roleId: row.id, code, row };
}

async function insertAssignment(userId, roleId, roleCode) {
  const userRolesTable = await resolveTableSafe('user_roles', null);
  const attempts = [
    { user_id: userId, role_id: roleId },
    { user_id: userId, role: roleCode },
    { user_id: userId, role_code: roleCode },
  ];

  let lastError = null;
  for (const payload of attempts) {
    const { data, error } = await supabase.from(userRolesTable).insert(payload).select().maybeSingle();
    if (!error) return data;
    lastError = error;
    if (isMissingSchemaError(error)) break;
  }
  throw lastError || new Error('Could not assign role');
}

/**
 * Assign a role. Callers must already have authorised the actor as an
 * administrator. Self-assignment is always rejected.
 */
async function assignRole({ targetUserId, roleCode, actorUserId }) {
  if (!targetUserId || !roleCode) {
    throw Object.assign(new Error('targetUserId and roleCode are required'), { statusCode: 400 });
  }
  if (actorUserId && String(actorUserId) === String(targetUserId)) {
    throw Object.assign(new Error('You cannot assign a role to your own account.'), {
      statusCode: 403,
      code: 'SELF_ASSIGNMENT_FORBIDDEN',
    });
  }
  const { roleId, code } = await resolveRoleId(roleCode);
  return insertAssignment(targetUserId, roleId, code);
}

async function revokeRole({ targetUserId, roleCode, roleId }) {
  if (!targetUserId || (!roleCode && !roleId)) {
    throw Object.assign(new Error('targetUserId and roleCode are required'), { statusCode: 400 });
  }
  const userRolesTable = await resolveTableSafe('user_roles', null);
  let resolvedId = roleId;
  let code = normalizeRoleCode(roleCode);
  if (!resolvedId && code) {
    const resolved = await resolveRoleId(code);
    resolvedId = resolved.roleId;
  }

  const filters = [];
  if (resolvedId !== undefined && resolvedId !== null) filters.push(['role_id', resolvedId]);
  if (code) filters.push(['role', code], ['role_code', code]);

  let lastError = null;
  for (const [column, value] of filters) {
    const { error } = await supabase
      .from(userRolesTable)
      .delete()
      .eq('user_id', targetUserId)
      .eq(column, value);
    if (!error) return true;
    lastError = error;
    if (isMissingSchemaError(error)) break;
  }
  throw lastError || new Error('Could not revoke role');
}

async function getUserAssignmentsDetailed(userId) {
  const catalog = await loadRoleCatalog();
  const assignments = await loadAssignments(userId);
  return assignments.map((row) => {
    const direct = roleCodeFromRow(row);
    const roleId = row.role_id ?? row.roleId ?? null;
    return {
      id: row.id,
      role_id: roleId,
      code: direct || (roleId !== null ? catalog.byId.get(String(roleId)) : null) || null,
      created_at: row.created_at || null,
    };
  });
}

async function countActiveSuperAdmins() {
  const catalog = await loadRoleCatalog();
  if (!catalog.table) return null;
  const superCodes = ['super_admin', 'platform_admin', 'admin'];
  const superRoleIds = catalog.rows
    .filter((row) => superCodes.includes(roleCodeFromRow(row)))
    .map((row) => row.id)
    .filter((id) => id !== undefined && id !== null);
  if (!superRoleIds.length) return 0;

  const userRolesTable = await resolveTableSafe('user_roles', null);
  const { data, error } = await supabase
    .from(userRolesTable)
    .select('user_id')
    .in('role_id', superRoleIds);
  if (error) return null;
  return new Set((data || []).map((row) => String(row.user_id))).size;
}

module.exports = {
  ADMIN_ROLES,
  PLATFORM_ADMIN_ROLES,
  SCHOOL_ADMIN_ROLES,
  RESTRICTED_ROLES,
  normalizeRoleCode,
  getUserRoles,
  getUserAssignmentsDetailed,
  listRoles,
  assignRole,
  revokeRole,
  isAdmin,
  isPlatformAdmin,
  hasRole,
  countActiveSuperAdmins,
  resolveTable,
};
