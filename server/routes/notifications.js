const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');
const { emitToUser } = require('../socket');
const router = express.Router();

router.use(protect);

// GET /api/notifications?userId=<id>&limit=50
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (userId) query = query.eq('user_id', String(userId));
    const { data, error } = await query;
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/notifications/unread-count/:userId
router.get('/unread-count/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('id')
      .eq('user_id', String(req.params.userId))
      .eq('read', false);
    if (error) return res.status(500).json({ message: error.message });
    res.json({ count: (data || []).length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/notifications/read-all  { userId }
router.patch('/read-all', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: 'userId required' });
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', String(userId))
      .eq('read', false);
    if (error) return res.status(500).json({ message: error.message });
    emitToUser(userId, 'notifications:read', { cleared: true });
    res.json({ message: 'All marked read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req, res) => {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', req.params.id);
    if (error) return res.status(500).json({ message: error.message });
    res.json({ message: 'Read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;