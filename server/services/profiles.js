const supabase = require('../supabase');
const { resolveTable, resolveTableSafe, isMissingSchemaError } = require('./schema');

/*
 * Account/profile adapter.
 *
 * `users` is preferred when it exists because it carries the legacy auth
 * columns (email, username, mobile, role, approval_status, status). When it
 * does not exist we use the canonical `profiles` table described in the
 * database handover. Reads are always normalised to one shape so routes and
 * the frontend do not need to know which table is in use.
 */

const USERS_ALLOWED = new Set([
  'name', 'email', 'username', 'mobile', 'phone', 'national_id', 'role',
  'approval_status', 'status', 'school_id', 'province', 'district', 'sector',
  'cell', 'village', 'address', 'consent_flags', 'updated_at',
]);

const PROFILES_ALLOWED = new Set([
  'full_name', 'phone', 'avatar_url', 'province', 'district', 'sector',
  'account_status', 'updated_at',
]);

const CITIZEN_ALLOWED = new Set([
  'user_id', 'date_of_birth', 'gender', 'province', 'district', 'sector',
  'cell', 'village', 'coordinates', 'profile_complete', 'avatar_url', 'phone',
  'updated_at',
]);

function pickAllowed(source, allowed) {
  const out = {};
  for (const key of Object.keys(source)) {
    if (source[key] !== undefined && allowed.has(key)) out[key] = source[key];
  }
  return out;
}

function statusFromRow(row) {
  if (!row) return 'active';
  return row.account_status || row.approval_status || row.status || 'active';
}

function normalizeAccount(table, row, authUser) {
  if (!row) {
    const email = authUser?.email || '';
    const metadataName = authUser?.user_metadata?.name;
    return {
      id: authUser?.id || null,
      email,
      name: metadataName || (email ? email.split('@')[0] : 'User'),
      full_name: metadataName || (email ? email.split('@')[0] : 'User'),
      phone: '',
      mobile: '',
      username: '',
      avatar_url: '',
      province: '',
      district: '',
      sector: '',
      cell: '',
      village: '',
      role: null,
      roles: [],
      account_status: 'active',
      approval_status: 'approved',
      status: 'active',
      created_at: null,
      _table: table,
    };
  }

  const fullName = row.full_name || row.name || authUser?.user_metadata?.name || (authUser?.email || '').split('@')[0] || 'User';
  const accountStatus = statusFromRow(row);

  return {
    id: row.id || authUser?.id || null,
    email: row.email || authUser?.email || '',
    name: fullName,
    full_name: fullName,
    phone: row.phone || row.mobile || '',
    mobile: row.mobile || row.phone || '',
    username: row.username || '',
    avatar_url: row.avatar_url || '',
    national_id: row.national_id || '',
    province: row.province || '',
    district: row.district || '',
    sector: row.sector || '',
    cell: row.cell || '',
    village: row.village || '',
    school_id: row.school_id || null,
    role: row.role || null,
    roles: [],
    account_status: accountStatus,
    approval_status: row.approval_status || (accountStatus === 'active' ? 'approved' : accountStatus),
    status: row.status || (accountStatus === 'active' ? 'active' : accountStatus),
    created_at: row.created_at || null,
    updated_at: row.updated_at || null,
    _table: table,
    _raw: row,
  };
}

async function getAccountTable() {
  return resolveTable('accounts');
}

async function loadAccountRow(userId, authUser) {
  const table = await getAccountTable();
  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    if (isMissingSchemaError(error)) {
      return { table, row: null, account: normalizeAccount(table, null, authUser), error };
    }
    throw error;
  }

  return { table, row: data || null, account: normalizeAccount(table, data, authUser), error: null };
}

function buildAccountPayload(table, input) {
  if (table === 'profiles') {
    const payload = {};
    if (input.full_name !== undefined || input.name !== undefined) {
      payload.full_name = input.full_name ?? input.name;
    }
    if (input.phone !== undefined || input.mobile !== undefined) {
      payload.phone = input.phone ?? input.mobile;
    }
    if (input.avatar_url !== undefined) payload.avatar_url = input.avatar_url;
    if (input.province !== undefined) payload.province = input.province;
    if (input.district !== undefined) payload.district = input.district;
    if (input.sector !== undefined) payload.sector = input.sector;
    if (input.account_status !== undefined || input.approval_status !== undefined) {
      payload.account_status = input.account_status ?? input.approval_status;
    }
    if (input.updated_at !== undefined) payload.updated_at = input.updated_at;
    return pickAllowed(payload, PROFILES_ALLOWED);
  }

  const payload = {};
  if (input.name !== undefined || input.full_name !== undefined) {
    payload.name = input.name ?? input.full_name;
  }
  if (input.email !== undefined) payload.email = input.email;
  if (input.username !== undefined) payload.username = input.username;
  if (input.mobile !== undefined || input.phone !== undefined) {
    payload.mobile = input.mobile ?? input.phone;
    payload.phone = input.phone ?? input.mobile;
  }
  if (input.national_id !== undefined) payload.national_id = input.national_id;
  if (input.role !== undefined) payload.role = input.role;
  if (input.approval_status !== undefined || input.account_status !== undefined) {
    payload.approval_status = input.approval_status ?? input.account_status;
  }
  if (input.status !== undefined) payload.status = input.status;
  if (input.school_id !== undefined) payload.school_id = input.school_id;
  if (input.province !== undefined) payload.province = input.province;
  if (input.district !== undefined) payload.district = input.district;
  if (input.sector !== undefined) payload.sector = input.sector;
  if (input.cell !== undefined) payload.cell = input.cell;
  if (input.village !== undefined) payload.village = input.village;
  if (input.updated_at !== undefined) payload.updated_at = input.updated_at;
  return pickAllowed(payload, USERS_ALLOWED);
}

async function saveExtendedProfile(userId, input) {
  const table = await resolveTableSafe('citizen_profiles', null);
  if (!table) return null;
  const payload = { user_id: userId };
  if (input.date_of_birth !== undefined) payload.date_of_birth = input.date_of_birth;
  if (input.gender !== undefined) payload.gender = input.gender;
  if (input.province !== undefined) payload.province = input.province;
  if (input.district !== undefined) payload.district = input.district;
  if (input.sector !== undefined) payload.sector = input.sector;
  if (input.cell !== undefined) payload.cell = input.cell;
  if (input.village !== undefined) payload.village = input.village;
  if (input.avatar_url !== undefined) payload.avatar_url = input.avatar_url;
  if (input.phone !== undefined) payload.phone = input.phone;
  if (input.profile_complete !== undefined) payload.profile_complete = input.profile_complete;
  payload.updated_at = new Date().toISOString();

  const filtered = pickAllowed(payload, CITIZEN_ALLOWED);
  if (Object.keys(filtered).length <= 1) return null;

  const { data, error } = await supabase
    .from(table)
    .upsert(filtered, { onConflict: 'user_id' })
    .select()
    .maybeSingle();
  if (error) return null;
  return data;
}

async function ensureAccount(input, authUser) {
  const table = await getAccountTable();
  const payload = buildAccountPayload(table, input);
  payload.id = input.id || authUser?.id;
  if (!payload.id) throw new Error('Account id is required');
  if (table === 'profiles' && !payload.full_name) {
    payload.full_name = authUser?.user_metadata?.name || (authUser?.email || '').split('@')[0] || 'User';
  }
  payload.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from(table)
    .upsert(payload, { onConflict: 'id' })
    .select()
    .maybeSingle();
  if (error) throw error;
  return normalizeAccount(table, data, authUser);
}

async function updateAccount(userId, input, authUser) {
  const table = await getAccountTable();
  const payload = buildAccountPayload(table, input);
  payload.updated_at = new Date().toISOString();

  if (Object.keys(payload).length > 1) {
    const { error } = await supabase.from(table).update(payload).eq('id', userId);
    if (error) throw error;
  }

  // Extended profile fields (only when the table exists).
  await saveExtendedProfile(userId, input);

  const { account } = await loadAccountRow(userId, authUser);
  return account;
}

async function findByUsernameOrMobile(identifier) {
  const usersTable = await resolveTableSafe('legacy_users', 'users');
  try {
    const { data, error } = await supabase
      .from(usersTable)
      .select('id,email,username,mobile')
      .or(`username.eq.${identifier},mobile.eq.${identifier}`)
      .maybeSingle();
    if (error) return null;
    return data || null;
  } catch (_) {
    return null;
  }
}

async function findAccountByEmail(email) {
  const table = await getAccountTable();
  const column = table === 'profiles' ? 'email' : 'email';
  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq(column, email)
    .maybeSingle();
  if (error) return null;
  return normalizeAccount(table, data, null);
}

async function findAccountByPhone(phone) {
  const table = await getAccountTable();
  const column = table === 'profiles' ? 'phone' : 'mobile';
  const { data, error } = await supabase
    .from(table)
    .select('id')
    .eq(column, phone)
    .maybeSingle();
  if (error) return null;
  return data || null;
}

async function findAccountByUsername(username) {
  const usersTable = await resolveTableSafe('legacy_users', 'users');
  try {
    const { data, error } = await supabase
      .from(usersTable)
      .select('id')
      .eq('username', username)
      .maybeSingle();
    if (error) return null;
    return data || null;
  } catch (_) {
    return null;
  }
}

module.exports = {
  getAccountTable,
  loadAccountRow,
  normalizeAccount,
  normalizeProfile: normalizeAccount,
  buildAccountPayload,
  ensureAccount,
  updateAccount,
  saveExtendedProfile,
  findByUsernameOrMobile,
  findAccountByEmail,
  findAccountByPhone,
  findAccountByUsername,
  USERS_ALLOWED,
  PROFILES_ALLOWED,
  CITIZEN_ALLOWED,
};
