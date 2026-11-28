const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');
const { resolveTableSafe, isMissingSchemaError } = require('../services/schema');
const { loadAccountRow, updateAccount } = require('../services/profiles');

const router = express.Router();

async function loadExtendedProfile(userId) {
  const table = await resolveTableSafe('citizen_profiles', null);
  if (!table) return null;
  try {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) return null;
    return data || null;
  } catch (_) {
    return null;
  }
}

async function loadWallet(userId) {
  try {
    const { data, error } = await supabase
      .from('wallets')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) return null;
    return data || null;
  } catch (_) {
    return null;
  }
}

router.get('/me', protect, async (req, res) => {
  try {
    const { account } = await loadAccountRow(req.user.id, req.authUser);
    const [extended, wallet] = await Promise.all([
      loadExtendedProfile(req.user.id),
      loadWallet(req.user.id),
    ]);

    let recentTx = [];
    try {
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false })
        .limit(5);
      recentTx = data || [];
    } catch (_) {}

    return res.json({
      user: account,
      profile: extended || account,
      wallet: wallet || { balance: 0, currency: 'RWF' },
      recentTransactions: recentTx,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.put('/me', protect, async (req, res) => {
  try {
    const {
      full_name, name, dateOfBirth, gender, province, district, sector,
      cell, village, phone, mobile, nationalId, address, avatar_url,
    } = req.body || {};

    const input = {
      full_name: full_name ?? name,
      date_of_birth: dateOfBirth,
      gender,
      province,
      district,
      sector,
      cell,
      village,
      phone: phone ?? mobile,
      mobile: mobile ?? phone,
      national_id: nationalId,
      address,
      avatar_url,
    };

    const account = await updateAccount(req.user.id, input, req.authUser);

    await logAudit({
      req,
      actorUserId: req.user.id,
      actionType: 'PROFILE_UPDATED',
      targetType: 'user',
      targetId: req.user.id,
      status: 'success',
      metadata: { fields: Object.keys(input).filter((key) => input[key] !== undefined && input[key] !== '') },
    });

    return res.json({ message: 'Profile updated', profile: account, user: account });
  } catch (error) {
    if (isMissingSchemaError(error)) {
      return res.status(503).json({ message: 'Profile storage is not initialised yet.' });
    }
    return res.status(500).json({ message: error.message });
  }
});

router.get('/wallet', protect, async (req, res) => {
  const wallet = await loadWallet(req.user.id);
  return res.json({ wallet: wallet || { balance: 0, currency: 'RWF' } });
});

module.exports = router;
