const supabase = require('../supabase');

const protect = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized' });
  }

  try {
    const token = header.split(' ')[1];

    // Allow hardcoded admin bypass token
    if (token === 'admin-token-001') {
      req.user = {
        id: 'admin-001',
        name: 'Ka Samuel',
        email: 'ka_samuel250',
        role: 'admin',
        approval_status: 'approved',
        status: 'active',
      };
      return next();
    }

    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    // Try to get the user from public.users table
    // If the table doesn't exist yet, fall back to auth user data
    try {
      const { data: dbUser } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (dbUser) {
        req.user = dbUser;
        return next();
      }
    } catch (_) {
      // public.users table likely doesn't exist yet
    }

    // Fallback: use auth user data directly
    req.user = {
      id: user.id,
      name: user.user_metadata?.name || user.email?.split('@')[0] || 'User',
      email: user.email,
    };

    // Ensure DB sync for future requests (idempotent)
    try {
      await supabase.from('users').insert({
        id: user.id,
        name: req.user.name,
        email: user.email,
      });
    } catch (_) {}

    next();
  } catch {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

module.exports = { protect };
