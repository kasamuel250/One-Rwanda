const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/me', protect, async (req, res) => {
  try {
    const { data: profile } = await supabase.from('citizen_profiles').select('*').eq('user_id', req.user.id).single();
    const { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', req.user.id).single();
    const { data: recentTx } = await supabase.from('transactions').select('*').eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(5);
    res.json({ user: req.user, profile: profile || {}, wallet: wallet || { balance: 0 }, recentTransactions: recentTx || [] });
  } catch (err) {
    res.json({ user: req.user, profile: {}, wallet: { balance: 0 }, recentTransactions: [] });
  }
});

router.put('/me', protect, async (req, res) => {
  try {
    const { dateOfBirth, gender, province, sector, cell, village, phone, nationalId, address } = req.body;
    const updates = {};
    if (dateOfBirth) updates.date_of_birth = dateOfBirth;
    if (gender) updates.gender = gender;
    if (province) updates.province = province;
    if (sector) updates.sector = sector;
    if (cell) updates.cell = cell;
    if (village) updates.village = village;
    if (phone) updates.phone = phone;
    if (address) updates.address = address;

    const { data, error } = await supabase.from('citizen_profiles').upsert({ user_id: req.user.id, ...updates, profile_complete: true }).select().single();
    if (error) return res.status(500).json({ message: error.message });

    if (phone) await supabase.from('users').update({ phone }).eq('id', req.user.id);
    if (nationalId) await supabase.from('users').update({ national_id: nationalId }).eq('id', req.user.id);

    res.json({ message: 'Profile updated', profile: data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/wallet', protect, async (req, res) => {
  const { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', req.user.id).single();
  res.json({ wallet: wallet || { balance: 0, currency: 'RWF' } });
});

module.exports = router;
