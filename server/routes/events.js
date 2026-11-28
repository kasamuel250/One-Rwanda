const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const venues = [
  { id: 'amahoro', name: 'Amahoro Stadium', type: 'stadium', city: 'Kigali', capacity: 45000, image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Amahoro_Stadium_Aerial_View.jpg/640px-Amahoro_Stadium_Aerial_View.jpg', amenities: ['parking', 'concessions', 'vip_lounge', 'accessible'] },
  { id: 'bk_arena', name: 'BK Arena', type: 'arena', city: 'Kigali', capacity: 10000, image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/BK_Arena.jpg/640px-BK_Arena.jpg', amenities: ['parking', 'concessions', 'ac', 'vip_lounge'] },
  { id: 'kigali_arena', name: 'Kigali Arena', type: 'arena', city: 'Kigali', capacity: 8000, image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=640&q=80', amenities: ['parking', 'concessions', 'ac'] },
  { id: 'nyamirambo', name: 'Nyamirambo Stadium', type: 'stadium', city: 'Kigali', capacity: 15000, image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=640&q=80', amenities: ['parking', 'concessions'] },
  { id: 'stade_huye', name: 'Stade Huye', type: 'stadium', city: 'Huye', capacity: 20000, image: 'https://images.unsplash.com/photo-1459865264687-595d652de67e?w=640&q=80', amenities: ['concessions'] },
  { id: 'rubavu', name: 'Rubavu Stadium', type: 'stadium', city: 'Rubavu', capacity: 12000, image: 'https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=640&q=80', amenities: ['concessions'] },
  { id: 'petit_stade', name: 'Petit Stade', type: 'stadium', city: 'Kigali', capacity: 5000, image: 'https://images.unsplash.com/photo-1571019613576-2b22c76fd955?w=640&q=80', amenities: ['concessions'] },
  { id: 'kcc', name: 'Kigali Convention Centre', type: 'conference_hall', city: 'Kigali', capacity: 3000, image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=640&q=80', amenities: ['parking', 'ac', 'vip_lounge', 'accessible'] },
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

const eventTypeImages = {
  football: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=640&q=80',
  basketball: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=640&q=80',
  volleyball: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=640&q=80',
  rugby: 'https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=640&q=80',
  concert: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=640&q=80',
  conference: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=640&q=80',
  other: 'https://images.unsplash.com/photo-1571019613576-2b22c76fd955?w=640&q=80',
};

const events = [
  {
    id: 'e1', venue_id: 'amahoro', title: 'APR FC vs Rayon Sports — Rwanda Premier League',
    event_type: 'football', event_date: '2026-06-15', event_time: '15:00',
    description: 'Classic Rwanda derby between APR FC and Rayon Sports at Amahoro Stadium.',
    image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=640&q=80',
    status: 'published', created_by: 'system',
  },
  {
    id: 'e2', venue_id: 'amahoro', title: 'Rwanda vs Uganda — AFCON Qualifier',
    event_type: 'football', event_date: '2026-07-03', event_time: '16:00',
    description: 'Amavubi take on Uganda Cranes in a crucial AFCON qualifier.',
    image: 'https://images.unsplash.com/photo-1591206521749-7f6bc0e3c0b5?w=640&q=80',
    status: 'published', created_by: 'system',
  },
  {
    id: 'e3', venue_id: 'bk_arena', title: 'Rwanda Basketball League Finals — Game 3',
    event_type: 'basketball', event_date: '2026-06-20', event_time: '19:00',
    description: 'PATRONAGE Basketball Club vs REG in the championship decider.',
    image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=640&q=80',
    status: 'published', created_by: 'system',
  },
  {
    id: 'e4', venue_id: 'bk_arena', title: 'Volleyball Africa Club Championship',
    event_type: 'volleyball', event_date: '2026-07-10', event_time: '14:00',
    description: 'Top volleyball clubs from across Africa compete at BK Arena.',
    image: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=640&q=80',
    status: 'published', created_by: 'system',
  },
  {
    id: 'e5', venue_id: 'kigali_arena', title: 'Kigali International Music Festival',
    event_type: 'concert', event_date: '2026-08-01', event_time: '18:00',
    description: 'Annual music festival featuring local and international artists.',
    image: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=640&q=80',
    status: 'published', created_by: 'system',
  },
  {
    id: 'e6', venue_id: 'nyamirambo', title: 'Nyamirambo Youth Cup — Semi Final',
    event_type: 'football', event_date: '2026-06-25', event_time: '14:00',
    description: 'Youth football semi-final at historic Nyamirambo Stadium.',
    image: 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=640&q=80',
    status: 'published', created_by: 'system',
  },
  {
    id: 'e7', venue_id: 'stade_huye', title: 'Inter-University Sports Gala — Football Final',
    event_type: 'football', event_date: '2026-07-15', event_time: '15:00',
    description: 'University of Rwanda vs INES Ruhengeri in the football final.',
    image: 'https://images.unsplash.com/photo-1461896836934-bd45ba8fcf9b?w=640&q=80',
    status: 'published', created_by: 'system',
  },
  {
    id: 'e8', venue_id: 'rubavu', title: 'Western Province Rugby Tournament',
    event_type: 'rugby', event_date: '2026-07-22', event_time: '10:00',
    description: 'Annual rugby tournament at Rubavu Stadium.',
    image: 'https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=640&q=80',
    status: 'published', created_by: 'system',
  },
  {
    id: 'e9', venue_id: 'kcc', title: 'Rwanda Innovation Summit 2026',
    event_type: 'conference', event_date: '2026-08-20', event_time: '09:00',
    description: 'East Africa\'s premier tech and innovation conference.',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=640&q=80',
    status: 'published', created_by: 'system',
  },
  {
    id: 'e10', venue_id: 'petit_stade', title: 'Rwanda National Athletics Championships',
    event_type: 'other', event_date: '2026-07-05', event_time: '08:00',
    description: 'National athletics championships across all disciplines.',
    image: 'https://images.unsplash.com/photo-1571019613576-2b22c76fd955?w=640&q=80',
    status: 'published', created_by: 'system',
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

let customEvents = [];
let customTicketData = {};
let nextId = 11;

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
  const allEvents = [...events, ...customEvents];
  const upcoming = allEvents.filter(e => e.event_date >= now && e.status !== 'cancelled');
  upcoming.sort((a, b) => a.event_date.localeCompare(b.event_date) || a.event_time.localeCompare(b.event_time));
  const withVenue = upcoming.map(e => ({
    ...e,
    venueName: e.venueName || venues.find(v => v.id === e.venue_id)?.name || e.venue_id,
  }));
  res.json({ events: withVenue });
});

router.get('/my-events', protect, (req, res) => {
  const userEvents = customEvents.filter(e => e.created_by === req.user.id);
  res.json({ events: userEvents });
});

router.get('/bookings', protect, async (req, res) => {
  try {
    const { data: bookings, error } = await supabase
      .from('ticket_bookings')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    if (error) return res.json({ bookings: [] });
    res.json({ bookings });
  } catch {
    res.json({ bookings: [] });
  }
});

router.get('/:id', (req, res) => {
  const allEvents = [...events, ...customEvents];
  const event = allEvents.find(e => e.id === req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  const venue = venues.find(v => v.id === event.venue_id);
  const sections = venueSections[event.venue_id] || [];
  const allTickets = { ...eventTicketData, ...customTicketData };
  const tickets = allTickets[event.id] || {};
  const sectionsWithPrices = sections.map(s => ({
    ...s,
    price: tickets[s.id]?.price || s.default_price,
    available: tickets[s.id]?.total || s.capacity,
  }));
  const enriched = { ...event, venueName: event.venueName || venue?.name || event.venue_id };
  res.json({ event: enriched, venue, sections: sectionsWithPrices });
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

router.post('/create', protect, (req, res) => {
  const { title, event_type, venue_id, event_date, event_time, description, image, sections: pricing } = req.body;
  if (!title || !event_type || !venue_id || !event_date || !event_time) {
    return res.status(400).json({ message: 'title, event_type, venue_id, event_date, and event_time are required' });
  }
  const id = `evt_${Date.now()}_${nextId++}`;
  const foundVenue = venues.find(v => v.id === venue_id);
  const newEvent = {
    id,
    venue_id,
    venueName: foundVenue?.name || venue_id,
    title,
    event_type,
    event_date,
    event_time,
    description: description || '',
    image: image || eventTypeImages[event_type] || eventTypeImages.other,
    status: 'published',
    created_by: req.user.id,
    created_at: new Date().toISOString(),
  };
  customEvents.push(newEvent);
  if (pricing && Array.isArray(pricing) && pricing.length > 0) {
    const ticketMap = {};
    pricing.forEach(p => {
      if (p.sectionId && p.price && p.total) {
        ticketMap[p.sectionId] = { price: Number(p.price), total: Number(p.total) };
      }
    });
    if (Object.keys(ticketMap).length > 0) {
      customTicketData[id] = ticketMap;
    }
  }
  res.status(201).json({ message: 'Event created successfully', event: newEvent });
});

router.put('/:id', protect, (req, res) => {
  const idx = customEvents.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Event not found or not editable' });
  if (customEvents[idx].created_by !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized' });
  }
  const { title, event_type, venue_id, event_date, event_time, description, image, status } = req.body;
  if (title) customEvents[idx].title = title;
  if (event_type) customEvents[idx].event_type = event_type;
  if (venue_id) customEvents[idx].venue_id = venue_id;
  if (event_date) customEvents[idx].event_date = event_date;
  if (event_time) customEvents[idx].event_time = event_time;
  if (description !== undefined) customEvents[idx].description = description;
  if (image) customEvents[idx].image = image;
  if (status) customEvents[idx].status = status;
  res.json({ message: 'Event updated', event: customEvents[idx] });
});

router.delete('/:id', protect, (req, res) => {
  const idx = customEvents.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Event not found or not editable' });
  if (customEvents[idx].created_by !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized' });
  }
  customEvents.splice(idx, 1);
  res.json({ message: 'Event deleted' });
});

router.post('/:id/publish', protect, (req, res) => {
  const allEvents = [...events, ...customEvents];
  const event = allEvents.find(e => e.id === req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  const shareLink = `${req.protocol}://${req.get('host')}/sports?event=${event.id}`;
  res.json({
    message: 'Event published successfully',
    shareLink,
    event,
    inviteMessage: `Check out this event: ${event.title} on ${new Date(event.event_date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} at ${event.event_time}. Book your tickets now!`,
  });
});

module.exports = router;
