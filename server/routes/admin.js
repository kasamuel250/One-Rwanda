const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/requests', protect, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return res.status(400).json({ message: error.message });
    res.json({ requests: data || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/users', protect, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return res.status(400).json({ message: error.message });
    res.json({ users: data || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/requests/:id', protect, async (req, res) => {
  try {
    const { status } = req.body;
    const { data, error } = await supabase
      .from('requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .single();
    if (error) return res.status(400).json({ message: error.message });
    res.json({ request: data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: approve or reject a user
router.patch('/users/:id/approve', protect, async (req, res) => {
  try {
    const { approval_status } = req.body;
    if (!['approved', 'rejected'].includes(approval_status)) {
      return res.status(400).json({ message: 'Invalid status. Use "approved" or "rejected".' });
    }
    const { data, error } = await supabase
      .from('users')
      .update({ approval_status })
      .eq('id', req.params.id)
      .select()
      .single();
    if (error) return res.status(400).json({ message: error.message });
    res.json({ user: data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: ban or unban a user
router.patch('/users/:id/ban', protect, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'banned'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Use "active" or "banned".' });
    }
    const { data, error } = await supabase
      .from('users')
      .update({ status })
      .eq('id', req.params.id)
      .select()
      .single();
    if (error) return res.status(400).json({ message: error.message });
    res.json({ user: data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: delete a user
router.delete('/users/:id', protect, async (req, res) => {
  try {
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', req.params.id);
    if (error) return res.status(400).json({ message: error.message });
    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
