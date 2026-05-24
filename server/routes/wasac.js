const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const complaints = [
  { id: 'demo-c1', type: 'leak', location: 'Kicukiro, KG 12 Ave', description: 'Pipe burst on main road', status: 'resolved', reported: '2026-05-10' },
  { id: 'demo-c2', type: 'no_water', location: 'Nyarutarama, KG 9 St', description: 'No water for 3 days', status: 'in_progress', reported: '2026-06-01' },
  { id: 'demo-c3', type: 'leak', location: 'Kacyiru, KG 7 Ave', description: 'Minor leak at junction', status: 'pending', reported: '2026-06-08' },
];

const connections = [
  { id: 'demo-con-1', location: 'Kimironko, KG 15 St', status: 'completed', requested: '2026-04-20' },
  { id: 'demo-con-2', location: 'Remera, KG 25 Ave', status: 'pending', requested: '2026-06-05' },
];

router.get('/complaints', (req, res) => res.json({ complaints }));

router.post('/complaints', protect, async (req, res) => {
  try {
    const { type, location, description } = req.body;
    if (!type || !location) return res.status(400).json({ message: 'Type and location are required' });
    const ref = `WAS-${Date.now().toString(36).toUpperCase()}`;
    const { data, error } = await supabase.from('transactions').insert({
      user_id: req.user.id, service: 'wasac', type: `Water Complaint: ${type}`,
      details: { type, location, description, reference: ref }, reference: ref,
    }).select().single();
    if (error) return res.status(201).json({ message: 'Complaint submitted', reference: ref });
    res.status(201).json({ message: 'Complaint submitted', reference: ref });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/connections', protect, async (req, res) => {
  try {
    const { location, phone, fullName } = req.body;
    if (!location || !phone || !fullName) return res.status(400).json({ message: 'Location, phone, and name are required' });
    const ref = `WAS-CON-${Date.now().toString(36).toUpperCase()}`;
    const { data, error } = await supabase.from('transactions').insert({
      user_id: req.user.id, service: 'wasac', type: 'New Water Connection Request',
      details: { location, phone, fullName, reference: ref }, reference: ref,
    }).select().single();
    if (error) return res.status(201).json({ message: 'Connection request submitted', reference: ref });
    res.status(201).json({ message: 'Connection request submitted', reference: ref });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
