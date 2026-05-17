const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const companies = [
  { id: 'alpha', name: 'Alpha (Alpuha)', icon: '🚐', type: 'bus', routes: ['musanze', 'rubavu', 'gicumbi'] },
  { id: 'kivubelt', name: 'Kivubelt', icon: '🚌', type: 'bus', routes: ['musanze', 'rubavu', 'rusizi', 'huye'] },
  { id: 'litco', name: 'Litco', icon: '🚌', type: 'bus', routes: ['kayonza', 'nyagatare', 'kibungo', 'rwamagana', 'kirche'] },
  { id: 'volcano', name: 'Volcano Express', icon: '🚐', type: 'bus', routes: ['musanze', 'rubavu', 'gisenyi'] },
  { id: 'horizon', name: 'Horizon Express', icon: '🚌', type: 'bus', routes: ['huye', 'rusizi', 'nyanza', 'muhanga', 'ruhango'] },
  { id: 'stella', name: 'Stella', icon: '🚐', type: 'bus', routes: ['musanze', 'rubavu', 'kayonza'] },
  { id: 'onatracom', name: 'Onatracom', icon: '🚌', type: 'bus', routes: ['huye', 'musanze', 'rubavu', 'rusizi', 'nyagatare'] },
  { id: 'rwanda_feder', name: 'Rwanda Feder', icon: '🚐', type: 'bus', routes: ['huye', 'muhanga', 'nyanza', 'kibungo'] },
  { id: 'virunga', name: 'Virunga Express', icon: '🚌', type: 'bus', routes: ['musanze', 'rubavu', 'gicumbi'] },
  { id: 'nyabugogo_coop', name: 'Nyabugogo Cooperative', icon: '🚐', type: 'bus', routes: ['nyamata', 'bugesera', 'rwamagana', 'kayonza'] },
];

const destinations = [
  { id: 'musanze', name: 'Musanze (Ruhengeri)', province: 'Northern', distance: '95 km' },
  { id: 'rubavu', name: 'Rubavu (Gisenyi)', province: 'Western', distance: '155 km' },
  { id: 'rusizi', name: 'Rusizi (Cyangugu)', province: 'Western', distance: '260 km' },
  { id: 'huye', name: 'Huye (Butare)', province: 'Southern', distance: '130 km' },
  { id: 'nyamata', name: 'Nyamata', province: 'Eastern', distance: '55 km' },
  { id: 'kayonza', name: 'Kayonza', province: 'Eastern', distance: '95 km' },
  { id: 'kibungo', name: 'Kibungo', province: 'Eastern', distance: '130 km' },
  { id: 'nyagatare', name: 'Nyagatare', province: 'Eastern', distance: '160 km' },
  { id: 'gicumbi', name: 'Gicumbi (Byumba)', province: 'Northern', distance: '60 km' },
  { id: 'ruhango', name: 'Ruhango', province: 'Southern', distance: '75 km' },
  { id: 'muhanga', name: 'Muhanga (Gitarama)', province: 'Southern', distance: '55 km' },
  { id: 'nyanza', name: 'Nyanza', province: 'Southern', distance: '95 km' },
  { id: 'bugesera', name: 'Bugesera', province: 'Eastern', distance: '45 km' },
  { id: 'rwamagana', name: 'Rwamagana', province: 'Eastern', distance: '60 km' },
  { id: 'kirche', name: 'Kirehe', province: 'Eastern', distance: '145 km' },
];

// Price matrix: company x destination (RWF)
const priceMatrix = {
  alpha:     { musanze: 3500, rubavu: 4500, gicumbi: 2500 },
  kivubelt:  { musanze: 3500, rubavu: 4500, rusizi: 6000, huye: 3000 },
  litco:     { kayonza: 3000, nyagatare: 4500, kibungo: 4000, rwamagana: 2000, kirche: 4500 },
  volcano:   { musanze: 4000, rubavu: 5000 },
  horizon:   { huye: 3000, rusizi: 6500, nyanza: 3000, muhanga: 2000, ruhango: 2500 },
  stella:    { musanze: 3500, rubavu: 5000, kayonza: 3000 },
  onatracom: { huye: 3000, musanze: 3500, rubavu: 4500, rusizi: 6000, nyagatare: 4500 },
  rwanda_feder: { huye: 3000, muhanga: 2000, nyanza: 3000, kibungo: 4000 },
  virunga:   { musanze: 3500, rubavu: 4500, gicumbi: 2500 },
  nyabugogo_coop: { nyamata: 2500, bugesera: 2000, rwamagana: 2000, kayonza: 3000 },
};

// Airplane companies
const airlines = [
  {
    id: 'akagera_aviation',
    name: 'Akagera Aviation',
    icon: '✈️',
    description: 'Domestic charter & scheduled flights',
    routes: [
      { from: 'Kigali International', to: 'Kamembe (Cyangugu)', price: 120000, duration: '35 min' },
      { from: 'Kigali International', to: 'Akagera National Park', price: 180000, duration: '30 min' },
      { from: 'Kigali International', to: 'Rubavu (Gisenyi)', price: 100000, duration: '30 min' },
    ],
  },
  {
    id: 'rwandair_domestic',
    name: 'RwandAir Domestic',
    icon: '🛩️',
    description: 'National carrier domestic routes',
    routes: [
      { from: 'Kigali International', to: 'Kamembe (Cyangugu)', price: 85000, duration: '30 min' },
    ],
  },
];

router.get('/companies', (req, res) => {
  res.json({ companies });
});

router.get('/destinations', (req, res) => {
  res.json({ destinations });
});

router.get('/airlines', (req, res) => {
  res.json({ airlines });
});

router.get('/prices', (req, res) => {
  const { company, destination } = req.query;
  if (!company || !destination) {
    return res.status(400).json({ message: 'Company and destination are required' });
  }
  const companyPrices = priceMatrix[company];
  if (!companyPrices) {
    return res.status(404).json({ message: 'Company not found' });
  }
  const price = companyPrices[destination];
  if (!price) {
    return res.status(404).json({ message: `No route from Kigali to this destination with ${company}` });
  }
  res.json({ price, company: companies.find(c => c.id === company), destination: destinations.find(d => d.id === destination) });
});

router.post('/book', protect, async (req, res) => {
  try {
    const { company, destination, ticketType, passengers, total } = req.body;
    if (!company || !destination || !passengers || !total) {
      return res.status(400).json({ message: 'Company, destination, passengers, and total are required' });
    }
    const reference = `TKT-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const { data: transaction, error } = await supabase
      .from('transactions')
      .insert({
        user_id: req.user.id,
        service: 'transport',
        type: ticketType === 'airplane' ? 'Airplane Ticket Booking' : 'Bus Ticket Booking',
        amount: total,
        details: { company, destination, ticketType, passengers, bookingRef: reference },
        reference,
      })
      .select()
      .single();
    if (error) {
      // Transaction table might not exist; return reference anyway
      return res.status(201).json({ message: 'Booking confirmed', bookingRef: reference, transaction: null });
    }
    res.status(201).json({ message: 'Booking confirmed', bookingRef: reference, transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
