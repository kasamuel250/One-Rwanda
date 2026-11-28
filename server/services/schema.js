const supabase = require('../supabase');

/*
 * Dual-schema compatibility layer.
 *
 * The project has been described with two naming conventions:
 *   - canonical: profiles, roles, user_roles, school_memberships,
 *     staff, enrollments, marks
 *   - legacy:    users, school_user_memberships, employees,
 *     student_enrollments, student_marks
 *
 * Nothing is renamed or dropped. Each logical table is resolved once at
 * runtime by probing the candidates in priority order. The resolved mapping is
 * cached only when detection succeeds, so a temporarily unreachable database
 * does not poison the cache with a wrong guess.
 */

const TABLE_CANDIDATES = {
  accounts: ['users', 'profiles'],
  profiles: ['profiles', 'users'],
  legacy_users: ['users'],
  citizen_profiles: ['citizen_profiles'],
  roles: ['roles'],
  user_roles: ['user_roles'],
  memberships: ['school_memberships', 'school_user_memberships'],
  school_applications: ['school_applications'],
  school_registration_applications: ['school_registration_applications'],
  staff: ['staff', 'employees'],
  enrollments: ['enrollments', 'student_enrollments'],
  marks: ['marks', 'student_marks'],
  audit_logs: ['audit_logs'],
};

const resolved = {};
const inflight = {};
let detectionUnavailableLogged = false;

function errorText(error) {
  if (!error) return '';
  return `${error.message || ''} ${error.details || ''} ${error.hint || ''} ${error.code || ''}`.toLowerCase();
}

function isMissingSchemaError(error) {
  if (!error) return false;
  const msg = errorText(error);
  return (
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('could not find the relation') ||
    msg.includes('schema cache') ||
    msg.includes('pgrst205') ||
    msg.includes('undefined table') ||
    error.code === '42P01'
  );
}

function isNetworkError(error) {
  if (!error) return false;
  if (isMissingSchemaError(error)) return false;
  const msg = errorText(error);
  return (
    msg.includes('fetch failed') ||
    msg.includes('enotfound') ||
    msg.includes('econnrefused') ||
    msg.includes('etimedout') ||
    msg.includes('network') ||
    msg.includes('getaddrinfo') ||
    msg.includes('failed to fetch')
  );
}

async function tableExists(table) {
  const { error } = await supabase.from(table).select('id').limit(1);
  if (!error) return true;
  if (isMissingSchemaError(error)) return false;
  throw error;
}

/**
 * Resolve a logical table name to the physical table that actually exists.
 * Throws on connectivity errors so callers can surface a real outage instead
 * of silently reading the wrong table. On a genuine "none of the candidates
 * exist" result, returns the last candidate (callers will then get the normal
 * missing-table error and can handle it).
 */
async function resolveTable(logicalName) {
  const candidates = TABLE_CANDIDATES[logicalName] || [logicalName];
  if (resolved[logicalName]) return resolved[logicalName];
  if (inflight[logicalName]) return inflight[logicalName];

  inflight[logicalName] = (async () => {
    let networkError = null;
    for (const candidate of candidates) {
      try {
        if (await tableExists(candidate)) {
          resolved[logicalName] = candidate;
          return candidate;
        }
      } catch (error) {
        networkError = error;
        break;
      }
    }
    if (networkError) {
      if (!detectionUnavailableLogged) {
        detectionUnavailableLogged = true;
        console.error('Schema detection unavailable (database unreachable):', networkError.message);
      }
      throw networkError;
    }
    resolved[logicalName] = candidates[candidates.length - 1];
    return resolved[logicalName];
  })().finally(() => {
    delete inflight[logicalName];
  });

  return inflight[logicalName];
}

async function resolveTableSafe(logicalName, fallback) {
  try {
    return await resolveTable(logicalName);
  } catch (_) {
    return fallback || (TABLE_CANDIDATES[logicalName] || [logicalName])[0];
  }
}

function clearCache() {
  for (const key of Object.keys(resolved)) delete resolved[key];
}

module.exports = {
  TABLE_CANDIDATES,
  resolveTable,
  resolveTableSafe,
  isMissingSchemaError,
  isNetworkError,
  clearCache,
};
