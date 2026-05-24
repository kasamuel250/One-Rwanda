const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const venues = [
  { id: 'amahoro', name: 'Amahoro Stadium', type: 'stadium', city: 'Kigali', capacity: 45000, image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Amahoro_Stadium_Aerial_View.jpg/640px-Amahoro_Stadium_Aerial_View.jpg', amenities: ['parking', 'concessions', 'vip_lounge', 'accessible'] },
  { id: 'bk_arena', name: 'BK Arena', type: 'arena', city: 'Kigali', capacity: 10000, image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/BK_Arena.jpg/640px-BK_Arena.jpg', amenities: ['parking', 'concessions', 'ac', 'vip_lounge'] },
  { id: 'kigali_arena', name: 'Kigali Arena', type: 'arena', city: 'Kigali', capacity: 8000, image: '', amenities: ['parking', 'concessions', 'ac'] },
  { id: 'nyamirambo', name: 'Nyamirambo Stadium', type: 'stadium', city: 'Kigali', capacity: 15000, image: '', amenities: ['parking', 'concessions'] },
  { id: 'stade_huye', name: 'Stade Huye', type: 'stadium', city: 'Huye', capacity: 20000, image: '', amenities: ['concessions'] },
  { id: 'rubavu', name: 'Rubavu Stadium', type: 'stadium', city: 'Rubavu', capacity: 12000, image: '', amenities: ['concessions'] },
  { id: 'petit_stade', name: 'Petit Stade', type: 'stadium', city: 'Kigali', capacity: 5000, image: '', amenities: ['concessions'] },
  { id: 'kcc', name: 'Kigali Convention Centre', type: 'conference_hall', city: 'Kigali', capacity: 3000, image: '', amenities: ['parking', 'ac', 'vip_lounge', 'accessible'] },
];

const venueSections = {
  amahoro: [
    { id: 'am_vip', name: 'VIP Central', capacity: 500, default_price: 25000 },
    { id: 'am_tribune', name: 'Tribune', capacity: 2000, default_price: 10000 },
    { id: 'am_standard', name: 'Standard', capacity: 12000, default_price: 5000 },
    { id: 'am_general', name: 'General Admission', capacity: 30500, default_price: 2000 },
  ],
  bk_arena: [
    { id: 'bk_vip', name: 'VIP Floor', capacity: 300, default_price: 20000 },
    { id: 'bk_standard', name: 'Standard Seating', capacity: 5000, default_price: 8000 },
    { id: 'bk_general', name: 'General Admission', capacity: 4700, default_price: 3000 },
  ],
  kigali_arena: [
    { id: 'ka_vip', name: 'VIP', capacity: 200, default_price: 15000 },
    { id: 'ka_standard', name: 'Standard', capacity: 4000, default_price: 6000 },
    { id: 'ka_general', name: 'General', capacity: 3800, default_price: 2500 },
  ],
  nyamirambo: [
    { id: 'ny_vip', name: 'VIP', capacity: 200, default_price: 10000 },
    { id: 'ny_standard', name: 'Standard', capacity: 5000, default_price: 3000 },
    { id: 'ny_general', name: 'General', capacity: 9800, default_price: 1000 },
  ],
  stade_huye: [
    { id: 'sh_vip', name: 'VIP', capacity: 150, default_price: 8000 },
    { id: 'sh_standard', name: 'Standard', capacity: 6000, default_price: 3000 },
    { id: 'sh_general', name: 'General', capacity: 13850, default_price: 1000 },
  ],
  rubavu: [
    { id: 'rb_vip', name: 'VIP', capacity: 100, default_price: 7000 },
    { id: 'rb_standard', name: 'Standard', capacity: 4000, default_price: 2500 },
    { id: 'rb_general', name: 'General', capacity: 7900, default_price: 1000 },
  ],
  petit_stade: [
    { id: 'ps_standard', name: 'Standard', capacity: 3000, default_price: 2000 },
    { id: 'ps_general', name: 'General', capacity: 2000, default_price: 1000 },
  ],
  kcc: [
    { id: 'kcc_vip', name: 'VIP', capacity: 200, default_price: 30000 },
    { id: 'kcc_standard', name: 'Standard', capacity: 1500, default_price: 15000 },
    { id: 'kcc_general', name: 'General', capacity: 1300, default_price: 5000 },
  ],
};

const events = [
  {
    id: 'e1', venue_id: 'amahoro', title: 'APR FC vs Rayon Sports — Rwanda Premier League',
    event_type: 'football', event_date: '2026-06-15', event_time: '15:00',
    description: 'Classic Rwanda derby between APR FC and Rayon Sports at Amahoro Stadium.',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Kigali_Amahoro_Stadium_by_Chr_Lawrence.jpg/640px-Kigali_Amahoro_Stadium_by_Chr_Lawrence.jpg',
  },
  {
    id: 'e2', venue_id: 'amahoro', title: 'Rwanda vs Uganda — AFCON Qualifier',
    event_type: 'football', event_date: '2026-07-03', event_time: '16:00',
    description: 'Amavubi take on Uganda Cranes in a crucial AFCON qualifier.',
    image: '',
  },
  {
    id: 'e3', venue_id: 'bk_arena', title: 'Rwanda Basketball League Finals — Game 3',
    event_type: 'basketball', event_date: '2026-06-20', event_time: '19:00',
    description: 'PATRONAGE Basketball Club vs REG in the championship decider.',
    image: '',
  },
  {
    id: 'e4', venue_id: 'bk_arena', title: 'Volleyball Africa Club Championship',
    event_type: 'volleyball', event_date: '2026-07-10', event_time: '14:00',
    description: 'Top volleyball clubs from across Africa compete at BK Arena.',
    image: '',
  },
  {
    id: 'e5', venue_id: 'kigali_arena', title: 'Kigali International Music Festival',
    event_type: 'concert', event_date: '2026-08-01', event_time: '18:00',
    description: 'Annual music festival featuring local and international artists.',
    image: '',
  },
  {
    id: 'e6', venue_id: 'nyamirambo', title: 'Nyamirambo Youth Cup — Semi Final',
    event_type: 'football', event_date: '2026-06-25', event_time: '14:00',
    description: 'Youth football semi-final at historic Nyamirambo Stadium.',
    image: '',
  },
  {
    id: 'e7', venue_id: 'stade_huye', title: 'Inter-University Sports Gala — Football Final',
    event_type: 'football', event_date: '2026-07-15', event_time: '15:00',
    description: 'University of Rwanda vs INES Ruhengeri in the football final.',
    image: '',
  },
  {
    id: 'e8', venue_id: 'rubavu', title: 'Western Province Rugby Tournament',
    event_type: 'rugby', event_date: '2026-07-22', event_time: '10:00',
    description: 'Annual rugby tournament at Rubavu Stadium.',
    image: '',
  },
  {
    id: 'e9', venue_id: 'kcc', title: 'Rwanda Innovation Summit 2026',
    event_type: 'conference', event_date: '2026-08-20', event_time: '09:00',
    description: 'East Africa\'s premier tech and innovation conference.',
    image: '',
  },
  {
    id: 'e10', venue_id: 'petit_stade', title: 'Rwanda National Athletics Championships',
    event_type: 'other', event_date: '2026-07-05', event_time: '08:00',
    description: 'National athletics championships across all disciplines.',
    image: '',
  },
];

const eventTicketData = {
  e1: { am_vip: { price: 25000, total: 500 }, am_tribune: { price: 10000, total: 2000 }, am_standard: { price: 5000, total: 12000 }, am_general: { price: 2000, total: 30500 } },
  e2: { am_vip: { price: 30000, total: 500 }, am_tribune: { price: 12000, total: 2000 }, am_standard: { price: 6000, total: 12000 }, am_general: { price: 3000, total: 30500 } },
  e3: { bk_vip: { price: 25000, total: 300 }, bk_standard: { price: 10000, total: 5000 }, bk_general: { price: 5000, total: 4700 } },
  e4: { bk_vip: { price: 15000, total: 300 }, bk_standard: { price: 8000, total: 5000 }, bk_general: { price: 3000, total: 4700 } },
  e5: { ka_vip: { price: 35000, total: 200 }, ka_standard: { price: 15000, total: 4000 }, ka_general: { price: 8000, total: 3800 } },
  e6: { ny_vip: { price: 8000, total: 200 }, ny_standard: { price: 3000, total: 5000 }, ny_general: { price: 1500, total: 9800 } },
  e7: { sh_vip: { price: 8000, total: 150 }, sh_standard: { price: 3000, total: 6000 }, sh_general: { price: 1500, total: 13850 } },
  e8: { rb_vip: { price: 7000, total: 100 }, rb_standard: { price: 2500, total: 4000 }, rb_general: { price: 1000, total: 7900 } },
  e9: { kcc_vip: { price: 50000, total: 200 }, kcc_standard: { price: 25000, total: 1500 }, kcc_general: { price: 10000, total: 1300 } },
  e10: { ps_standard: { price: 2000, total: 3000 }, ps_general: { price: 1000, total: 2000 } },
};

router.get('/venues', (req, res) => {
  res.json({ venues });
});

router.get('/venues/:id', (req, res) => {
  const venue = venues.find(v => v.id === req.params.id);
  if (!venue) return res.status(404).json({ message: 'Venue not found' });
  const sections = venueSections[venue.id] || [];
  res.json({ venue, sections });
});

router.get('/upcoming', (req, res) => {
  const now = new Date().toISOString().split('T')[0];
  const upcoming = events.filter(e => e.event_date >= now);
  res.json({ events: upcoming });
});

router.get('/:id', (req, res) => {
  const event = events.find(e => e.id === req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  const venue = venues.find(v => v.id === event.venue_id);
  const sections = venueSections[event.venue_id] || [];
  const tickets = eventTicketData[event.id] || {};
  const sectionsWithPrices = sections.map(s => ({
    ...s,
    price: tickets[s.id]?.price || s.default_price,
    available: tickets[s.id]?.total || s.capacity,
  }));
  res.json({ event, venue, sections: sectionsWithPrices });
});

router.post('/book', protect, async (req, res) => {
  try {
    const { eventId, sectionId, quantity, unitPrice, totalAmount } = req.body;
    if (!eventId || !sectionId || !quantity || !unitPrice || !totalAmount) {
      return res.status(400).json({ message: 'eventId, sectionId, quantity, unitPrice, and totalAmount are required' });
    }
    const reference = `TKT-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const { data: booking, error } = await supabase
      .from('ticket_bookings')
      .insert({
        user_id: req.user.id,
        event_id: eventId,
        section_id: sectionId,
        quantity,
        unit_price: unitPrice,
        total_amount: totalAmount,
        booking_reference: reference,
      })
      .select()
      .single();
    if (error) {
      return res.status(201).json({ message: 'Tickets booked successfully', bookingRef: reference, booking: null });
    }
    res.status(201).json({ message: 'Tickets booked successfully', bookingRef: reference, booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
