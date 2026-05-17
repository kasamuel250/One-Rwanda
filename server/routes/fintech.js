const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/wallet', protect, async (req, res) => {
  const { data } = await supabase.from('wallets').select('*').eq('user_id', req.user.id).single();
  res.json({ wallet: data || { balance: 0, currency: 'RWF', daily_limit: 500000 } });
});

router.post('/wallet/topup', protect, async (req, res) => {
  try {
    const { amount, momoNumber } = req.body;
    if (!amount || amount <= 0) return res.status(400).json({ message: 'Invalid amount' });
    const ref = `TOP-${Date.now().toString(36).toUpperCase()}`;
    const { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', req.user.id).single();
    if (!wallet) return res.status(404).json({ message: 'Wallet not found' });
    await supabase.from('wallets').update({ balance: wallet.balance + amount }).eq('id', wallet.id);
    await supabase.from('transactions').insert({
      user_id: req.user.id, from_wallet: null, to_wallet: wallet.id,
      service: 'fintech', type: 'topup', amount, fee: 0,
      details: { method: 'momo', momoNumber: momoNumber || wallet.momo_number },
      reference: ref,
    });
    res.json({ message: `Top-up of ${amount.toLocaleString()} RWF successful`, reference: ref });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/transfer', protect, async (req, res) => {
  try {
    const { toPhone, amount, note } = req.body;
    if (!toPhone || !amount || amount <= 0) return res.status(400).json({ message: 'Recipient phone and amount required' });
    const ref = `P2P-${Date.now().toString(36).toUpperCase()}`;
    const { data: fromWallet } = await supabase.from('wallets').select('*').eq('user_id', req.user.id).single();
    if (!fromWallet || fromWallet.balance < amount) return res.status(400).json({ message: 'Insufficient balance' });
    const { data: recipient } = await supabase.from('users').select('id').eq('phone', toPhone).single();
    if (!recipient) return res.status(404).json({ message: 'Recipient not found' });
    const { data: toWallet } = await supabase.from('wallets').select('*').eq('user_id', recipient.id).single();
    if (!toWallet) return res.status(404).json({ message: 'Recipient wallet not found' });
    await supabase.from('wallets').update({ balance: fromWallet.balance - amount }).eq('id', fromWallet.id);
    await supabase.from('wallets').update({ balance: toWallet.balance + amount }).eq('id', toWallet.id);
    await supabase.from('transactions').insert({
      user_id: req.user.id, from_wallet: fromWallet.id, to_wallet: toWallet.id,
      service: 'fintech', type: 'p2p', amount, fee: Math.round(amount * 0.005),
      details: { note, recipientPhone: toPhone },
      reference: ref,
    });
    res.json({ message: `Sent ${amount.toLocaleString()} RWF to ${toPhone}`, reference: ref });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/pay', protect, async (req, res) => {
  try {
    const { merchant, amount, description } = req.body;
    if (!merchant || !amount) return res.status(400).json({ message: 'Merchant and amount required' });
    const ref = `PAY-${Date.now().toString(36).toUpperCase()}`;
    const { data: wallet } = await supabase.from('wallets').select('*').eq('user_id', req.user.id).single();
    if (!wallet || wallet.balance < amount) return res.status(400).json({ message: 'Insufficient balance' });
    await supabase.from('wallets').update({ balance: wallet.balance - amount }).eq('id', wallet.id);
    await supabase.from('transactions').insert({
      user_id: req.user.id, from_wallet: wallet.id,
      service: 'fintech', type: 'merchant_payment', amount, fee: 0,
      details: { merchant, description },
      reference: ref,
    });
    res.json({ message: `Payment of ${amount.toLocaleString()} RWF to ${merchant} completed`, reference: ref });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/transactions', protect, async (req, res) => {
  const { data } = await supabase.from('transactions').select('*').eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(50);
  res.json({ transactions: data || [] });
});

router.post('/loans/apply', protect, async (req, res) => {
  try {
    const { amount, purpose, termDays } = req.body;
    if (!amount || amount <= 0) return res.status(400).json({ message: 'Valid loan amount required' });
    const { data: loan } = await supabase.from('micro_loans').insert({
      user_id: req.user.id, amount, purpose: purpose || 'General', term_days: termDays || 30, status: 'pending',
    }).select().single();
    res.status(201).json({ message: `Loan application for ${amount.toLocaleString()} RWF submitted`, loan });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/loans', protect, async (req, res) => {
  const { data } = await supabase.from('micro_loans').select('*').eq('user_id', req.user.id).order('created_at', { ascending: false });
  res.json({ loans: data || [] });
});

module.exports = router;
