const supabase = require('../supabase');
const { resolveTableSafe, isMissingSchemaError } = require('../services/schema');
const { isAdmin } = require('../services/rbac');

/*
 * School-scoped authorization.
 *
 * Memberships are read through the dual-schema adapter so both
 * `school_memberships(school_role, membership_status)` and the legacy
 * `school_user_memberships(role, status)` work. Legacy `users.role` values are
 * mapped on the fly, but platform administration is decided by trusted roles
 * resolved in the auth middleware.
 */

const LEGACY_ROLE_MAP = {
  admin: 'PLATFORM_SUPER_ADMIN',
  head_teacher: 'SCHOOL_ADMIN',
  master: 'SCHOOL_ADMIN',
  teacher: 'TEACHER',
  student: 'STUDENT',
  parent: 'PARENT',
};

const SCHOOL_ADMIN_ROLES = ['SCHOOL_ADMIN', 'PLATFORM_SUPER_ADMIN'];
const SCHOOL_MANAGER_ROLES = ['SCHOOL_ADMIN', 'DEPUTY_HEADTEACHER', 'PLATFORM_SUPER_ADMIN'];
const SCHOOL_READ_ROLES = [
  'SCHOOL_ADMIN',
  'DEPUTY_HEADTEACHER',
  'TEACHER',
  'SCHOOL_STAFF',
  'PLATFORM_SUPER_ADMIN',
];

function schemaMissing(res) {
  return res.status(503).json({
    code: 'EDU_SCHEMA_MISSING',
    message:
      'The education module database schema has not been initialised yet. Run the reviewed migrations in server/supabase/migrations/.',
  });
}

function normalizeRole(role) {
  if (!role) return null;
  return LEGACY_ROLE_MAP[String(role).toLowerCase()] || String(role).toUpperCase();
}

function normalizeMembership(row) {
  if (!row) return null;
  return {
    ...row,
    school_id: row.school_id,
    role: row.school_role || row.role || null,
    status: row.membership_status || row.status || 'ACTIVE',
    is_primary: row.is_primary !== undefined ? row.is_primary : true,
  };
}

async function loadMemberships(userId) {
  if (!userId) return [];
  try {
    const table = await resolveTableSafe('memberships', 'school_memberships');
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('user_id', userId);
    if (error) return [];
    return (data || [])
      .map(normalizeMembership)
      .filter((row) => String(row.status || '').toUpperCase() === 'ACTIVE');
  } catch (_) {
    return [];
  }
}

async function attachSchoolContext(req, res, next) {
  try {
    const user = req.user || {};
    const roles = user.roles || (user.role ? [user.role] : []);
    const isPlatformAdmin = Boolean(user.isPlatformAdmin || isAdmin(roles));

    const memberships = await loadMemberships(user.id);
    const requestedSchoolId =
      req.params.schoolId || req.query.schoolId || req.body?.schoolId || null;

    let membership = null;
    if (requestedSchoolId) {
      membership = memberships.find((m) => String(m.school_id) === String(requestedSchoolId)) || null;
    }
    if (!membership) membership = memberships.find((m) => m.is_primary) || memberships[0] || null;

    const legacySchoolId = user.school_id || null;
    const legacyRole = normalizeRole(user.role);

    let schoolId = membership?.school_id || null;
    let role = membership ? normalizeRole(membership.role) : null;

    if (!schoolId && legacySchoolId) {
      schoolId = legacySchoolId;
      role = legacyRole || 'SCHOOL_STAFF';
    }

    if (isPlatformAdmin) role = 'PLATFORM_SUPER_ADMIN';

    req.schoolContext = {
      user,
      role,
      schoolId,
      memberships,
      isPlatformAdmin,
      requestedSchoolId,
    };

    next();
  } catch (error) {
    next(error);
  }
}

function requirePlatformAdmin(req, res, next) {
  const ctx = req.schoolContext || {};
  if (ctx.isPlatformAdmin) return next();
  return res.status(403).json({ message: 'Platform administrator access required.' });
}

function requireSchoolIdFromRequest(req, res, next) {
  const ctx = req.schoolContext || {};
  const supplied =
    ctx.requestedSchoolId || req.params.schoolId || req.query.schoolId || req.body?.schoolId;
  if (!supplied) {
    return res.status(400).json({
      message: 'schoolId is required when acting as a platform administrator.',
    });
  }
  ctx.schoolId = supplied;
  req.schoolContext = ctx;
  next();
}

function requireRole(...allowed) {
  const allowedSet = new Set(allowed);
  return (req, res, next) => {
    const ctx = req.schoolContext || {};
    if (ctx.isPlatformAdmin) {
      if (!ctx.schoolId && allowedSet.has('PLATFORM_SUPER_ADMIN')) {
        return requireSchoolIdFromRequest(req, res, next);
      }
      return next();
    }
    if (!ctx.role || !allowedSet.has(ctx.role)) {
      return res.status(403).json({ message: 'You do not have access to this school resource.' });
    }
    if (!ctx.schoolId) {
      return res.status(403).json({
        message: 'No school is linked to your account. Contact a platform administrator.',
      });
    }
    return next();
  };
}

const requireSchoolAdmin = [attachSchoolContext, requireRole(...SCHOOL_ADMIN_ROLES)];
const requireSchoolManager = [attachSchoolContext, requireRole(...SCHOOL_MANAGER_ROLES)];
const requireSchoolMember = [attachSchoolContext, requireRole(...SCHOOL_READ_ROLES)];

module.exports = {
  attachSchoolContext,
  requirePlatformAdmin,
  requireRole,
  requireSchoolAdmin,
  requireSchoolManager,
  requireSchoolMember,
  isMissingSchemaError,
  schemaMissing,
  normalizeRole,
  normalizeMembership,
  LOAD: loadMemberships,
  ROLE_GROUPS: {
    SCHOOL_ADMIN_ROLES,
    SCHOOL_MANAGER_ROLES,
    SCHOOL_READ_ROLES,
  },
};
