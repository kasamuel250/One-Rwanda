const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });

    if (authError) {
      if (authError.message?.includes('already') || authError.message?.includes('registered')) {
        return res.status(400).json({ message: 'Email already registered' });
      }
      return res.status(400).json({ message: authError.message || 'Registration failed' });
    }

    if (!authData?.user) {
      return res.status(400).json({ message: 'Registration failed — no user returned' });
    }

    const userRole = role || 'citizen';

    try {
      await supabase.from('users').upsert({
        id: authData.user.id,
        name,
        email,
        role: userRole,
        approval_status: 'pending',
        status: 'active',
      }, { onConflict: 'id' });

    } catch (_) {}

    let token = authData.session?.access_token || authData.user?.access_token || '';
    if (!token) {
      const { data: loginData } = await supabase.auth.signInWithPassword({ email, password });
      if (loginData?.session) {
        token = loginData.session.access_token;
      }
    }

    res.status(201).json({
      token,
      user: { id: authData.user.id, name, email, role: userRole, approval_status: 'pending' },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    let role = 'citizen';
    let approval_status = 'approved';
    let user_status = 'active';
    try {
      const { data: userData } = await supabase
        .from('users')
        .select('role, approval_status, status')
        .eq('id', authData.user.id)
        .single();
      if (userData?.role) role = userData.role;
      if (userData?.approval_status) approval_status = userData.approval_status;
      if (userData?.status) user_status = userData.status;
    } catch (_) {}

    if (user_status === 'banned') {
      return res.status(403).json({ message: 'Your account has been banned. Contact support.' });
    }

    if (approval_status === 'pending') {
      return res.status(403).json({ message: 'Your account is pending approval. Please wait for an admin to approve your account.' });
    }

    if (approval_status === 'rejected') {
      return res.status(403).json({ message: 'Your account registration was rejected. Contact support.' });
    }

    res.json({
      token: authData.session.access_token,
      user: {
        id: authData.user.id,
        name: authData.user.user_metadata?.name || authData.user.email?.split('@')[0] || 'User',
        email: authData.user.email,
        role,
        approval_status,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/me', protect, async (req, res) => {
  let role = 'citizen';
  let approval_status = 'approved';
  let user_status = 'active';
  try {
    const { data: userData } = await supabase
      .from('users')
      .select('role, approval_status, status')
      .eq('id', req.user.id)
      .single();
    if (userData?.role) role = userData.role;
    if (userData?.approval_status) approval_status = userData.approval_status;
    if (userData?.status) user_status = userData.status;
  } catch (_) {}
  res.json({ user: { ...req.user, role, approval_status, status: user_status } });
});

module.exports = router;
