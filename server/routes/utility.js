const express = require('express');
const supabase = require('../supabase');

const router = express.Router();

const DEMO_BILLS = [
  { id: 'demo-bill-1', utility_type: 'electricity', provider: 'REG (Rwanda Energy Group)', account_number: 'REG-872345', amount: 18500, due_date: '2026-06-15', status: 'unpaid' },
  { id: 'demo-bill-2', utility_type: 'water', provider: 'WASAC Rwanda', account_number: 'WAS-234567', amount: 8200, due_date: '2026-06-10', status: 'unpaid' },
  { id: 'demo-bill-3', utility_type: 'internet', provider: 'MTN Rwanda', account_number: 'MTN-678901', amount: 35000, due_date: '2026-06-20', status: 'unpaid' },
  { id: 'demo-bill-4', utility_type: 'electricity', provider: 'REG (Rwanda Energy Group)', account_number: 'REG-872345', amount: 18500, due_date: '2026-05-15', status: 'paid' },
  { id: 'demo-bill-5', utility_type: 'water', provider: 'WASAC Rwanda', account_number: 'WAS-234567', amount: 7600, due_date: '2026-05-10', status: 'paid' },
  { id: 'demo-bill-6', utility_type: 'internet', provider: 'Airtel Rwanda', account_number: 'AIR-345678', amount: 25000, due_date: '2026-06-25', status: 'unpaid' },
  { id: 'demo-bill-7', utility_type: 'water', provider: 'A Nesa Services', account_number: 'AN-890123', amount: 5500, due_date: '2026-06-18', status: 'unpaid' },
  { id: 'demo-bill-8', utility_type: 'water', provider: 'A Nesa Services', account_number: 'AN-456789', amount: 4800, due_date: '2026-05-22', status: 'paid' },
];

const providers = [
  { id: 'reg', name: 'REG (Rwanda Energy Group)', type: 'electricity', icon: 'bolt' },
  { id: 'anesa', name: 'A Nesa Services', type: 'water', icon: 'droplet' },
  { id: 'wasac', name: 'WASAC Rwanda', type: 'water', icon: 'droplet' },
  { id: 'mtn', name: 'MTN Rwanda', type: 'internet', icon: 'wifi' },
  { id: 'airtel', name: 'Airtel Rwanda', type: 'internet', icon: 'wifi' },
  { id: 'liquid', name: 'Liquid Telecom', type: 'internet', icon: 'wifi' },
];

router.get('/providers', (req, res) => res.json({ providers }));

router.get('/bills', async (req, res) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.json({ bills: DEMO_BILLS });
  }
  try {
    const token = header.split(' ')[1];
    const { data: { user } } = await supabase.auth.getUser(token);
    if (user && user.id) {
      const { data } = await supabase.from('utility_bills').select('*').eq('user_id', user.id).order('due_date', { ascending: true });
      if (data && data.length > 0) return res.json({ bills: data });
    }
  } catch (_) {}
  res.json({ bills: DEMO_BILLS });
});

async function getUserIdFromToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  try {
    const token = header.split(' ')[1];
    const { data: { user } } = await supabase.auth.getUser(token);
    return user?.id || null;
  } catch { return null; }
}

router.post('/bills/pay', async (req, res) => {
  try {
    const { billId, accountNumber, amount, provider } = req.body;
    if (!billId && !accountNumber) return res.status(400).json({ message: 'Bill ID or account number required' });

    const userId = await getUserIdFromToken(req);
    const ref = `UTL-${Date.now().toString(36).toUpperCase()}`;

    if (userId) {
      try {
        const { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', userId).single();
        if (wallet && wallet.balance >= (amount || 0)) {
          await supabase.from('wallets').update({ balance: wallet.balance - amount }).eq('id', wallet.id);
          if (billId) await supabase.from('utility_bills').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', billId);
          await supabase.from('transactions').insert({
            user_id: userId, service: 'utility', type: 'bill_payment', amount: amount || 0,
            details: { billId, accountNumber, provider }, reference: ref,
          });
        }
      } catch (_) {}
    }

    const bill = DEMO_BILLS.find((b) => b.id === billId);
    res.json({
      message: `Payment of ${(amount || bill?.amount || 0).toLocaleString()} RWF to ${provider || bill?.provider || 'Utility'} completed`,
      reference: ref,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
