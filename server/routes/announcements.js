const express = require('express');
const supabase = require('../supabase');
const router = express.Router();

const fallbackStore = [];

router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Announcements query error (using fallback):', error.message);
      return res.json(fallbackStore);
    }
    const merged = [...(data || [])];
    fallbackStore.forEach((f) => {
      if (!merged.find((m) => m.id === f.id)) merged.push(f);
    });
    merged.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    res.json(merged);
  } catch (error) {
    console.error('Announcements route error (using fallback):', error.message);
    res.json(fallbackStore);
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;
    if (!name || !message) return res.status(400).json({ message: 'Name and message required' });
    const payload = { name, email, phone: phone || '', message, status: 'active' };
    const { data, error } = await supabase.from('announcements').insert(payload).select().single();
    if (error) {
      console.error('Announcements insert error (saving locally):', error.message);
      const localEntry = { id: `local_${Date.now()}`, ...payload, created_at: new Date().toISOString() };
      fallbackStore.unshift(localEntry);
      return res.status(201).json(localEntry);
    }
    res.status(201).json(data);
  } catch (error) {
    console.error('Announcements insert error (saving locally):', error.message);
    const localEntry = { id: `local_${Date.now()}`, name: req.body.name || 'Admin', email: req.body.email || '', phone: req.body.phone || '', message: req.body.message || '', status: 'active', created_at: new Date().toISOString() };
    fallbackStore.unshift(localEntry);
    res.status(201).json(localEntry);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const idx = fallbackStore.findIndex((f) => f.id === req.params.id);
    if (idx !== -1) fallbackStore.splice(idx, 1);
    const { error } = await supabase.from('announcements').delete().eq('id', req.params.id);
    if (error) console.error('Announcements delete error (removed locally):', error.message);
    res.json({ message: 'Announcement deleted' });
  } catch (error) {
    console.error('Announcements delete error (removed locally):', error.message);
    res.json({ message: 'Announcement deleted' });
  }
});

module.exports = router;
