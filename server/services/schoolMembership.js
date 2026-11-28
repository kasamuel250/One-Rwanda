const supabase = require('../supabase');
const { resolveTableSafe, isMissingSchemaError } = require('./schema');

/*
 * School membership adapter.
 *
 * Writes to the canonical `school_memberships(school_role, membership_status)`
 * shape first, then falls back to the legacy
 * `school_user_memberships(role, status)` shape. Reads are normalised so both
 * look identical to callers.
 */

function normalizeMembership(row) {
  if (!row) return null;
  return {
    ...row,
    role: row.school_role || row.role || null,
    status: row.membership_status || row.status || 'ACTIVE',
    is_primary: row.is_primary !== undefined ? row.is_primary : true,
  };
}

async function membershipTable() {
  return resolveTableSafe('memberships', 'school_memberships');
}

function canonicalPayload(schoolId, userId, role, status) {
  return {
    school_id: schoolId,
    user_id: userId,
    school_role: role,
    membership_status: String(status || 'ACTIVE').toLowerCase(),
  };
}

function legacyPayload(schoolId, userId, role, status) {
  return {
    school_id: schoolId,
    user_id: userId,
    role,
    status: String(status || 'ACTIVE').toUpperCase(),
    is_primary: true,
  };
}

async function insertMembership({ schoolId, userId, role, status = 'ACTIVE' }) {
  const table = await membershipTable();
  const attempts = [
    canonicalPayload(schoolId, userId, role, status),
    legacyPayload(schoolId, userId, role, status),
  ];

  let lastError = null;
  for (const payload of attempts) {
    const { data, error } = await supabase.from(table).insert(payload).select();
    if (!error) return normalizeMembership(Array.isArray(data) ? data[0] : data);
    lastError = error;
    if (isMissingSchemaError(error)) break;
  }
  throw lastError || new Error('Membership could not be created.');
}

async function assignMembership(schoolId, userId, role, status = 'ACTIVE') {
  const table = await membershipTable();
  const attempts = [
    canonicalPayload(schoolId, userId, role, status),
    legacyPayload(schoolId, userId, role, status),
  ];

  let lastError = null;
  for (const payload of attempts) {
    const { data, error } = await supabase
      .from(table)
      .upsert(payload, { onConflict: 'school_id,user_id' })
      .select();
    if (!error) return normalizeMembership(Array.isArray(data) ? data[0] : data);
    lastError = error;
    if (isMissingSchemaError(error)) break;
  }
  throw lastError || new Error('Membership could not be assigned.');
}

async function updateMembershipStatus(id, schoolId, status) {
  const table = await membershipTable();
  const attempts = [
    { membership_status: String(status || 'ACTIVE').toLowerCase() },
    { status: String(status || 'ACTIVE').toUpperCase() },
  ];

  let lastError = null;
  for (const payload of attempts) {
    const { data, error } = await supabase
      .from(table)
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('school_id', schoolId)
      .select();
    if (!error) return normalizeMembership(Array.isArray(data) ? data[0] : data);
    lastError = error;
    if (isMissingSchemaError(error)) break;
  }
  throw lastError || new Error('Membership could not be updated.');
}

async function loadMemberships(schoolId) {
  const table = await membershipTable();
  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq('school_id', schoolId);
  if (error) throw error;
  return (data || []).map(normalizeMembership);
}

module.exports = {
  normalizeMembership,
  membershipTable,
  insertMembership,
  assignMembership,
  updateMembershipStatus,
  loadMemberships,
};
