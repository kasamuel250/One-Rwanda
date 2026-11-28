const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');
const {
  loadAccountRow,
  ensureAccount,
  findByUsernameOrMobile,
  findAccountByPhone,
  findAccountByUsername,
  getAccountTable,
} = require('../services/profiles');
const { getUserRoles, assignRole } = require('../services/rbac');

const router = express.Router();

/* ────────────────────────────────────────────────────────────
   In-memory rate limiter (no extra dependencies).
   ──────────────────────────────────────────────────────────── */
const rateBuckets = new Map();

function rateLimit({ windowMs, max, name }) {
  return (req, res, next) => {
    const key = `${name}:${req.ip}`;
    const now = Date.now();
    let bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      rateBuckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) {
      const waitSec = Math.ceil((bucket.resetAt - now) / 1000);
      return res
        .status(429)
        .json({ message: `Too many attempts. Please try again in about ${waitSec} seconds.` });
    }
    next();
  };
}

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets) {
    if (now > bucket.resetAt) rateBuckets.delete(key);
  }
}, 60 * 1000).unref?.();

/* ────────────────────────────────────────────────────────────
   Role policy — self-registration is limited to known roles.
   ──────────────────────────────────────────────────────────── */
const SELF_REGISTER_ROLES = new Set([
  'citizen',
  'job_seeker',
  'employer',
  'farmer',
  'trader',
  'student',
  'youth',
  'service_provider',
  'driver',
  'driver_rider',
  'artist_creator',
  'tourist',
  'business',
  'health_worker',
]);

const RESTRICTED_ROLES = new Set([
  'government_official',
  'head_teacher',
  'master',
  'doctor',
  'police_officer',
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^[\d\s+\-()]{7,15}$/;

function publicUser(account, roles) {
  return {
    id: account.id,
    name: account.name || account.full_name,
    full_name: account.full_name || account.name,
    email: account.email,
    username: account.username || '',
    mobile: account.mobile || account.phone || '',
    phone: account.phone || account.mobile || '',
    avatar_url: account.avatar_url || '',
    role: roles[0] || account.role || 'citizen',
    roles,
    approval_status: account.approval_status || 'approved',
    account_status: account.account_status || 'active',
    status: account.status || 'active',
    province: account.province || '',
    district: account.district || '',
    sector: account.sector || '',
    cell: account.cell || '',
    village: account.village || '',
    created_at: account.created_at || null,
  };
}

/* ────────────────────────────────────────────────────────────
   POST /auth/register
   ──────────────────────────────────────────────────────────── */
router.post(
  '/register',
  rateLimit({ windowMs: 60 * 60 * 1000, max: 10, name: 'register' }),
  async (req, res) => {
    try {
      const { name, email, password, role, username, mobile, province, district, sector, cell, village } = req.body || {};

      if (!name || !email || !password) {
        await logAudit({
          req,
          actorUserId: null,
          actionType: 'AUTH_REGISTER_FAILED',
          targetType: 'auth',
          targetId: null,
          status: 'failed',
          errorMessage: 'Missing required fields',
          metadata: { missing: ['name/email/password'] },
        });
        return res.status(400).json({ message: 'Name, email, and password are required' });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      if (!EMAIL_RE.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Please provide a valid email address' });
      }
      if (String(password).length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters long' });
      }
      if (mobile && !MOBILE_RE.test(String(mobile).trim())) {
        return res.status(400).json({ message: 'Please provide a valid mobile number' });
      }

      const requestedRole = String(role || 'citizen').toLowerCase().trim();
      if (requestedRole === 'admin' || requestedRole.includes('admin')) {
        return res.status(403).json({ message: 'Administrator accounts cannot be self-registered.' });
      }
      if (!SELF_REGISTER_ROLES.has(requestedRole) && !RESTRICTED_ROLES.has(requestedRole)) {
        return res.status(403).json({ message: 'That role cannot be self-registered.' });
      }

      const userRole = requestedRole;
      const approvalStatus = RESTRICTED_ROLES.has(userRole) ? 'pending' : 'approved';

      if (username) {
        const existing = await findAccountByUsername(username);
        if (existing) return res.status(400).json({ message: 'Username already taken' });
      }
      if (mobile) {
        const existing = await findAccountByPhone(mobile);
        if (existing) return res.status(400).json({ message: 'Mobile number already registered' });
      }

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: { data: { name } },
      });

      if (authError) {
        const msg = String(authError.message || '');
        if (msg.includes('already') || msg.includes('registered')) {
          return res.status(400).json({ message: 'Email already registered' });
        }
        return res.status(400).json({ message: msg || 'Registration failed' });
      }

      if (!authData?.user?.id) {
        return res.status(400).json({
          message:
            'Registration failed — no user ID returned. If email confirmation is enabled, confirm your email and then sign in.',
        });
      }

      const accountTable = await getAccountTable();

      await ensureAccount(
        {
          id: authData.user.id,
          name,
          full_name: name,
          email: normalizedEmail,
          username: username || undefined,
          mobile: mobile || undefined,
          phone: mobile || undefined,
          role: accountTable === 'users' ? userRole : undefined,
          approval_status: approvalStatus,
          account_status: approvalStatus,
          status: 'active',
          province: province || undefined,
          district: district || undefined,
          sector: sector || undefined,
          cell: cell || undefined,
          village: village || undefined,
        },
        authData.user
      );

      // Canonical schema: roles live in user_roles. Self-assignment is allowed
      // only for the validated self-registration role chosen above.
      if (accountTable !== 'users') {
        try {
          await assignRole({ targetUserId: authData.user.id, roleCode: userRole, actorUserId: null });
        } catch (error) {
          console.error('Initial role assignment failed:', error.message);
        }
      }

      let token = '';
      if (approvalStatus === 'approved') {
        token = authData.session?.access_token || '';
        if (!token) {
          const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password,
          });
          if (!loginError && loginData?.session) token = loginData.session.access_token;
        }
      }

      const { account } = await loadAccountRow(authData.user.id, authData.user);
      const rbac = await getUserRoles(authData.user.id, account.role);

      await logAudit({
        req,
        actorUserId: authData.user.id,
        actionType: 'AUTH_REGISTER_SUCCESS',
        targetType: 'user',
        targetId: authData.user.id,
        status: 'success',
        metadata: { role: userRole, approval_status: approvalStatus },
      });

      return res.status(approvalStatus === 'approved' ? 201 : 202).json({
        token,
        user: publicUser(account, rbac.roles),
        message:
          approvalStatus === 'pending'
            ? 'Account created. This role requires administrator approval before you can sign in.'
            : token
              ? undefined
              : 'Account created. Confirm your email address, then sign in.',
      });
    } catch (error) {
      await logAudit({
        req,
        actorUserId: null,
        actionType: 'AUTH_REGISTER_FAILED',
        targetType: 'auth',
        targetId: null,
        status: 'failed',
        errorMessage: error?.message || 'Unknown error',
        metadata: { endpoint: '/register' },
      });
      return res.status(500).json({ message: error.message });
    }
  }
);

/* ────────────────────────────────────────────────────────────
   POST /auth/login
   ──────────────────────────────────────────────────────────── */
router.post(
  '/login',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 20, name: 'login' }),
  async (req, res) => {
    try {
      const { identifier, password } = req.body || {};
      if (!identifier || !password) {
        await logAudit({
          req,
          actorUserId: null,
          actionType: 'AUTH_LOGIN_FAILED',
          targetType: 'auth',
          targetId: null,
          status: 'failed',
          errorMessage: 'Missing identifier/password',
        });
        return res.status(400).json({ message: 'Identifier and password are required' });
      }

      let email = String(identifier).trim();
      if (!email.includes('@')) {
        const legacy = await findByUsernameOrMobile(email);
        if (!legacy?.email) return res.status(400).json({ message: 'Invalid credentials' });
        email = legacy.email;
      }

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError || !authData?.user || !authData?.session) {
        await logAudit({
          req,
          actorUserId: null,
          actionType: 'AUTH_LOGIN_FAILED',
          targetType: 'auth',
          targetId: null,
          status: 'failed',
          errorMessage: 'Invalid credentials',
        });
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      const { account } = await loadAccountRow(authData.user.id, authData.user);
      const rbac = await getUserRoles(authData.user.id, account.role);

      const status = String(account.status || '').toLowerCase();
      const accountStatus = String(account.account_status || '').toLowerCase();
      const approval = String(account.approval_status || '').toLowerCase();

      if (['banned', 'suspended', 'inactive'].includes(status) || ['suspended', 'banned', 'inactive'].includes(accountStatus)) {
        return res.status(403).json({ message: 'Your account is suspended. Contact support.' });
      }
      if (approval === 'pending' || accountStatus === 'pending') {
        return res.status(403).json({
          message: 'Your account is pending approval. Please wait for an administrator to approve it.',
        });
      }
      if (approval === 'rejected' || accountStatus === 'rejected') {
        return res.status(403).json({ message: 'Your account registration was rejected. Contact support.' });
      }

      await logAudit({
        req,
        actorUserId: authData.user.id,
        actionType: 'AUTH_LOGIN_SUCCESS',
        targetType: 'user',
        targetId: authData.user.id,
        status: 'success',
        metadata: { role: rbac.primary },
      });

      return res.json({
        token: authData.session.access_token,
        user: publicUser(account, rbac.roles),
      });
    } catch (error) {
      await logAudit({
        req,
        actorUserId: null,
        actionType: 'AUTH_LOGIN_FAILED',
        targetType: 'auth',
        targetId: null,
        status: 'failed',
        errorMessage: error?.message || 'Unknown error',
      });
      return res.status(500).json({ message: error.message });
    }
  }
);

/* ────────────────────────────────────────────────────────────
   POST /auth/forgot-password
   Always answers 200 so accounts cannot be enumerated.
   ──────────────────────────────────────────────────────────── */
router.post(
  '/forgot-password',
  rateLimit({ windowMs: 60 * 60 * 1000, max: 5, name: 'forgot' }),
  async (req, res) => {
    try {
      const email = String(req.body?.email || '').trim().toLowerCase();
      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ message: 'Please provide a valid email address' });
      }

      const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${clientUrl.replace(/\/$/, '')}/reset-password`,
      });
      if (error) console.error('resetPasswordForEmail failed:', error.message);

      await logAudit({
        req,
        actorUserId: null,
        actionType: 'AUTH_FORGOT_PASSWORD',
        targetType: 'auth',
        targetId: null,
        status: 'success',
        metadata: { endpoint: '/forgot-password' },
      });

      return res.json({
        message: 'If that email is registered, a password reset link has been sent. Check your inbox.',
      });
    } catch (_) {
      return res.status(500).json({ message: 'Could not process the request. Please try again later.' });
    }
  }
);

/* ────────────────────────────────────────────────────────────
   POST /auth/logout
   ──────────────────────────────────────────────────────────── */
router.post('/logout', protect, async (req, res) => {
  await logAudit({
    req,
    actorUserId: req.user.id,
    actionType: 'AUTH_LOGOUT',
    targetType: 'user',
    targetId: req.user.id,
    status: 'success',
  });
  return res.json({ message: 'Signed out.' });
});

/* ────────────────────────────────────────────────────────────
   GET /auth/me
   ──────────────────────────────────────────────────────────── */
router.get('/me', protect, async (req, res) => {
  try {
    const { account } = await loadAccountRow(req.user.id, req.authUser);
    const rbac = await getUserRoles(req.user.id, account.role);
    return res.json({ user: publicUser(account, rbac.roles) });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
