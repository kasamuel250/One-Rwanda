const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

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

    // Auto-create public.users row (migration may not be run yet)
    try {
      await supabase.from('users').upsert({
        id: authData.user.id,
        name,
        email,
      }, { onConflict: 'id' });
    } catch (_) {
      // Table may not exist yet — auth user is still created
    }

    // Service role key may not return a session; sign in to get token
    let token = authData.session?.access_token || authData.user?.access_token || '';
    if (!token) {
      const { data: loginData } = await supabase.auth.signInWithPassword({ email, password });
      if (loginData?.session) {
        token = loginData.session.access_token;
      }
    }

    res.status(201).json({
      token,
      user: { id: authData.user.id, name, email },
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

    res.json({
      token: authData.session.access_token,
      user: {
        id: authData.user.id,
        name: authData.user.user_metadata?.name || authData.user.email?.split('@')[0] || 'User',
        email: authData.user.email,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
