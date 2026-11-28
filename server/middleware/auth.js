const supabase = require('../supabase');
const { loadAccountRow } = require('../services/profiles');
const { getUserRoles, isAdmin, isPlatformAdmin } = require('../services/rbac');

function unauthorized(res) {
  return res.status(401).json({ message: 'Not authorized' });
}

function blockedStatus(account) {
  const status = String(account?.status || '').toLowerCase();
  const accountStatus = String(account?.account_status || '').toLowerCase();
  return (
    ['banned', 'suspended', 'inactive', 'disabled'].includes(status) ||
    ['suspended', 'rejected', 'banned', 'inactive'].includes(accountStatus)
  );
}

/*
 * Verifies the Supabase access token, then loads the account + trusted roles
 * from the database. No request body, username, user metadata or hardcoded
 * token can grant a role.
 */
const protect = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return unauthorized(res);
  }

  const token = header.split(' ')[1];
  if (!token) return unauthorized(res);

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    const authUser = data.user;

    let loaded;
    try {
      loaded = await loadAccountRow(authUser.id, authUser);
    } catch (error) {
      if (error?.name === 'TypeError' || /fetch failed|enotfound|getaddrinfo|econnrefused/i.test(error?.message || '')) {
        return res.status(503).json({ message: 'Database is currently unreachable. Please try again shortly.' });
      }
      throw error;
    }

    const account = loaded.account;
    if (blockedStatus(account)) {
      return res.status(403).json({ message: 'Your account is suspended or inactive. Contact support.' });
    }

    const rbac = await getUserRoles(authUser.id, account.role);
    account.roles = rbac.roles;
    account.role = rbac.primary;
    account.isAdmin = rbac.isAdmin;
    account.isPlatformAdmin = rbac.isPlatformAdmin;

    req.authUser = authUser;
    req.user = account;
    return next();
  } catch (error) {
    console.error('Auth verification failed:', error?.message || error);
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const requireAdmin = (req, res, next) => {
  if (isAdmin(req.user?.roles || [req.user?.role])) return next();
  return res.status(403).json({ message: 'Admin access only' });
};

const requirePlatformAdmin = (req, res, next) => {
  if (isPlatformAdmin(req.user?.roles || [req.user?.role])) return next();
  return res.status(403).json({ message: 'Platform administrator access required.' });
};

const requireRole = (...roles) => (req, res, next) => {
  const owned = new Set((req.user?.roles || [req.user?.role]).map((r) => String(r).toLowerCase()));
  if (roles.map((r) => String(r).toLowerCase()).some((r) => owned.has(r))) return next();
  return res.status(403).json({ message: 'You do not have access to this resource.' });
};

module.exports = { protect, requireAdmin, requirePlatformAdmin, requireRole };
