const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const makeReference = () =>
  `ONERW-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

const createTransaction = async (userId, service, type, amount = 0, details = {}, status = 'completed') => {
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: userId, service, type, amount,
      details, status, reference: makeReference(),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
};

router.post('/electricity', protect, async (req, res) => {
  try {
    const { meterNumber, amount, phone } = req.body;
    if (!meterNumber || !amount) {
      return res.status(400).json({ message: 'Meter number and amount are required' });
    }
    const transaction = await createTransaction(
      req.user.id, 'electricity', 'Electricity Purchase', amount, { meterNumber, phone }
    );
    res.status(201).json({ message: 'Electricity purchase successful', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/mutual', protect, async (req, res) => {
  try {
    const { policyNumber, amount, period } = req.body;
    if (!policyNumber || !amount) {
      return res.status(400).json({ message: 'Policy number and amount are required' });
    }
    const transaction = await createTransaction(
      req.user.id, 'mutual', 'Mutual Insurance Payment', amount, { policyNumber, period: period || 'monthly' }
    );
    res.status(201).json({ message: 'Mutual insurance payment successful', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/irembo', protect, async (req, res) => {
  try {
    const { serviceType, amount, details } = req.body;
    if (!serviceType) {
      return res.status(400).json({ message: 'Service type is required' });
    }
    const transaction = await createTransaction(
      req.user.id, 'irembo', `Irembo: ${serviceType}`, amount || 0, { serviceType, ...details }
    );
    res.status(201).json({ message: 'Irembo service request submitted', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/bank', protect, async (req, res) => {
  try {
    const { bankName, operation, accountNumber, amount, recipient, phone } = req.body;
    if (!bankName || !operation || !accountNumber) {
      return res.status(400).json({ message: 'Bank, operation, and account number are required' });
    }
    const transaction = await createTransaction(
      req.user.id, 'bank', `Bank ${operation} - ${bankName}`, amount || 0, { bankName, operation, accountNumber, recipient, phone }
    );
    res.status(201).json({ message: 'Bank operation successful', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/employment', protect, async (req, res) => {
  try {
    const { type, bankName, position, fullName, email, phone, experience, details } = req.body;
    if (!type || !bankName || !position || !fullName) {
      return res.status(400).json({ message: 'Type, bank, position, and name are required' });
    }
    const transaction = await createTransaction(
      req.user.id, 'bank',
      type === 'apply' ? `Job Application: ${position} at ${bankName}` : `Job Posting: ${position} at ${bankName}`,
      0,
      { employmentType: type, bankName, position, fullName, email, phone, experience, details }
    );
    const message = type === 'apply' ? 'Application submitted successfully' : 'Job posted successfully';
    res.status(201).json({ message, transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/agriculture', protect, async (req, res) => {
  try {
    const { serviceType, details } = req.body;
    if (!serviceType) {
      return res.status(400).json({ message: 'Service type is required' });
    }
    const transaction = await createTransaction(
      req.user.id, 'agriculture', `Agriculture: ${serviceType}`, 0, { serviceType, ...details }
    );
    res.status(201).json({ message: 'Agriculture service request submitted', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/shopping', protect, async (req, res) => {
  try {
    const { items, total, deliveryAddress, phone } = req.body;
    if (!items || !total) {
      return res.status(400).json({ message: 'Items and total are required' });
    }
    const transaction = await createTransaction(
      req.user.id, 'shopping', 'Shopping Purchase', total, { items, deliveryAddress, phone }
    );
    res.status(201).json({ message: 'Order placed successfully', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/security', protect, async (req, res) => {
  try {
    const { incidentType, location, description } = req.body;
    if (!incidentType || !location) {
      return res.status(400).json({ message: 'Incident type and location are required' });
    }
    const transaction = await createTransaction(
      req.user.id, 'security', `Security: ${incidentType}`, 0, { incidentType, location, description }, 'pending'
    );
    res.status(201).json({ message: 'Security report submitted', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/momo', protect, async (req, res) => {
  try {
    const { phone, amount, network, pin } = req.body;
    if (!phone || !amount || !network) {
      return res.status(400).json({ message: 'Phone, amount, and network are required' });
    }
    const transaction = await createTransaction(
      req.user.id, 'momo', 'Mobile Money Payment', amount, { phone, network }
    );
    res.status(201).json({ message: 'Mobile money payment successful', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/history', protect, async (req, res) => {
  try {
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    res.json({ transactions: data || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
