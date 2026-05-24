const express = require('express');
const supabase = require('../supabase');
const router = express.Router();

const FALLBACK_STATIONS = [
  { id: 'ps1', name: 'Kigali Central Police Station', location: 'Kacyiru', district: 'Gasabo', province: 'Kigali City', phone: '112', image: 'https://images.unsplash.com/photo-1593111774240-cb70d9f5f029?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Traffic', 'Criminal Investigation', 'Community Policing'] },
  { id: 'ps2', name: 'Remera Police Station', location: 'Remera', district: 'Gasabo', province: 'Kigali City', phone: '112', image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Traffic', 'Reporting'] },
  { id: 'ps3', name: 'Nyamirambo Police Station', location: 'Nyamirambo', district: 'Nyarugenge', province: 'Kigali City', phone: '112', image: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Community Policing'] },
  { id: 'ps4', name: 'Musanze Police Station', location: 'Musanze Town', district: 'Musanze', province: 'Northern', phone: '112', image: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Traffic', 'Tourist Security'] },
  { id: 'ps5', name: 'Huye Police Station', location: 'Butare', district: 'Huye', province: 'Southern', phone: '112', image: 'https://images.unsplash.com/photo-1568043210543-94a8da154ae2?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Traffic', 'Criminal Investigation'] },
  { id: 'ps6', name: 'Rubavu Police Station', location: 'Gisenyi', district: 'Rubavu', province: 'Western', phone: '112', image: 'https://images.unsplash.com/photo-1589396575655-c2b158b5a1b8?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Border Security', 'Traffic'] },
];

router.get('/stations', async (req, res) => {
  try {
    const { data, error } = await supabase.from('police_stations').select('*').order('name');
    if (error || !data || data.length === 0) return res.json(FALLBACK_STATIONS);
    res.json(data);
  } catch (_) {
    res.json(FALLBACK_STATIONS);
  }
});

router.post('/reports', async (req, res) => {
  try {
    const { user_id, user_name, user_email, user_phone, incident_type, description, location, date_time } = req.body;
    if (!user_name || !incident_type || !description) return res.status(400).json({ message: 'Name, incident type and description required' });
    const { data, error } = await supabase.from('police_reports').insert({
      user_id, user_name, user_email, user_phone, incident_type, description, location, date_time, status: 'pending'
    }).select().single();
    if (error) return res.status(500).json({ message: error.message });
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/reports', async (req, res) => {
  try {
    const { data, error } = await supabase.from('police_reports').select('*').order('created_at', { ascending: false });
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
