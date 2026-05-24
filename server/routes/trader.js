const express = require('express');
const supabase = require('../supabase');

const router = express.Router();

// GET /api/trader/requests/:userId — get buyer requests for a trader
router.get('/requests/:userId', async (req, res) => {
  try {
    const { status } = req.query;
    let query = supabase.from('buyer_requests').select('*').eq('trader_id', req.params.userId);
    if (status) query = query.eq('status', status);
    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;
    if (error) return res.status(500).json({ message: error.message });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/trader/requests — buyer sends a request to a trader
router.post('/requests', async (req, res) => {
  try {
    const { trader_id, buyer_name, buyer_email, buyer_phone, product, quantity, unit, budget, location, notes } = req.body;

    if (!trader_id || !buyer_name || !product || !quantity) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const { data, error } = await supabase.from('buyer_requests').insert({
      trader_id,
      buyer_name,
      buyer_email,
      buyer_phone,
      product,
      quantity,
      unit: unit || 'kg',
      budget,
      location,
      notes,
      status: 'pending',
    }).select().single();

    if (error) return res.status(500).json({ message: error.message });
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/trader/requests/:id/respond — accept or decline
router.patch('/requests/:id/respond', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'declined', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Status must be accepted, declined, or completed' });
    }

    const { data, error } = await supabase
      .from('buyer_requests')
      .update({ status })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(500).json({ message: error.message });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/trader/stats/:userId — get trader stats
router.get('/stats/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('buyer_requests')
      .select('status')
      .eq('trader_id', req.params.userId);

    if (error) return res.status(500).json({ message: error.message });

    const stats = {
      total: data.length,
      pending: data.filter((r) => r.status === 'pending').length,
      accepted: data.filter((r) => r.status === 'accepted').length,
      declined: data.filter((r) => r.status === 'declined').length,
      completed: data.filter((r) => r.status === 'completed').length,
    };
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/trader/listings — create a product listing
router.post('/listings', async (req, res) => {
  try {
    const { user_id, product, quantity, unit, price, location, description } = req.body;
    if (!user_id || !product || !quantity || !price) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const { data, error } = await supabase.from('harvest_listings').insert({
      user_id,
      crop: product,
      quantity,
      unit: unit || 'kg',
      price,
      location,
      description,
      status: 'available',
    }).select().single();

    if (error) return res.status(500).json({ message: error.message });
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/trader/listings/:userId — get trader listings
router.get('/listings/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('harvest_listings')
      .select('*')
      .eq('user_id', req.params.userId)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ message: error.message });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
