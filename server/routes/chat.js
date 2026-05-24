const express = require('express');
const supabase = require('../supabase');
const router = express.Router();

router.get('/conversations/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .or(`sender_id.eq.${req.params.userId},receiver_id.eq.${req.params.userId}`)
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ message: error.message });
    const conversations = {};
    (data || []).forEach((msg) => {
      const key = [msg.sender_id, msg.receiver_id].sort().join('_');
      if (!conversations[key] || new Date(msg.created_at) > new Date(conversations[key].created_at)) {
        conversations[key] = msg;
      }
    });
    res.json(Object.values(conversations));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/messages/:userId/:otherUserId', async (req, res) => {
  try {
    const { userId, otherUserId } = req.params;
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .or(`and(sender_id.eq.${userId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${userId})`)
      .order('created_at', { ascending: true });
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/messages', async (req, res) => {
  try {
    const { sender_id, sender_name, receiver_id, receiver_name, message } = req.body;
    if (!sender_id || !receiver_id || !message) return res.status(400).json({ message: 'Sender, receiver and message required' });
    const { data, error } = await supabase.from('chat_messages').insert({
      sender_id, sender_name, receiver_id, receiver_name, message, read: false
    }).select().single();
    if (error) return res.status(500).json({ message: error.message });
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/messages/:id/read', async (req, res) => {
  try {
    const { error } = await supabase.from('chat_messages').update({ read: true }).eq('id', req.params.id);
    if (error) return res.status(500).json({ message: error.message });
    res.json({ message: 'Read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/users', async (req, res) => {
  try {
    const { data, error } = await supabase.from('users').select('id, name, email, role').neq('role', 'admin');
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
