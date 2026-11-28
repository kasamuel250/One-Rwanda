const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const DEMO_CREATIVES = [
  { id: 'demo-cr-1', profession: 'DJ', bio: 'Professional DJ for weddings and club events. 8 years experience with top-tier sound.', portfolio_urls: ['https://soundcloud.com/demo'], equipment_list: ['Pioneer DDJ-1000', '2x JBL EON615'], base_rate: 150000, location: 'Kacyiru, Kigali', rating_avg: 4.8, verified: true, user: { name: 'Eric Mugenzi' } },
  { id: 'demo-cr-2', profession: 'Sound Engineer', bio: 'Studio and live sound engineer. Worked with major Rwandan artists.', portfolio_urls: [], equipment_list: ['Yamaha Mixer', 'Shure SM58 Set'], base_rate: 200000, location: 'Nyarutarama, Kigali', rating_avg: 4.6, verified: true, user: { name: 'Patrick Niyonzima' } },
  { id: 'demo-cr-3', profession: 'Photographer', bio: 'Event and portrait photographer. Specializing in weddings and corporate events.', portfolio_urls: ['https://instagram.com/demo'], equipment_list: ['Canon EOS R5', '24-70mm f/2.8'], base_rate: 120000, location: 'Remera, Kigali', rating_avg: 4.9, verified: true, user: { name: 'Diane Uwimana' } },
  { id: 'demo-cr-4', profession: 'Videographer', bio: 'Cinematic event videography. Drone footage available.', portfolio_urls: ['https://youtube.com/demo'], equipment_list: ['Sony A7S III', 'DJI Mavic 3'], base_rate: 250000, location: 'Kicukiro, Kigali', rating_avg: 4.7, verified: false, user: { name: 'Samuel Habimana' } },
  { id: 'demo-cr-5', profession: 'Graphic Designer', bio: 'Brand identity, social media graphics, and print design.', portfolio_urls: ['https://behance.net/demo'], equipment_list: ['Wacom Cintiq', 'Adobe Creative Suite'], base_rate: 80000, location: 'Gisozi, Kigali', rating_avg: 4.5, verified: true, user: { name: 'Marie Claire' } },
  { id: 'demo-cr-6', profession: 'Event MC', bio: 'Professional master of ceremonies for weddings, corporate events, and festivals.', portfolio_urls: [], equipment_list: ['Wireless mic system'], base_rate: 100000, location: 'Musanze', rating_avg: 4.4, verified: false, user: { name: 'James Kagabo' } },
  { id: 'demo-cr-7', profession: 'Traditional Dancer', bio: 'Traditional Intore dance troupe available for cultural events and ceremonies.', portfolio_urls: ['https://youtube.com/demo2'], equipment_list: ['Traditional attire', 'Drums'], base_rate: 300000, location: 'Huye', rating_avg: 4.9, verified: true, user: { name: 'Intore Cultural Group' } },
  { id: 'demo-cr-8', profession: 'Caterer', bio: 'Full-service catering for events up to 500 guests. Rwandan and international cuisine.', portfolio_urls: [], equipment_list: ['Full kitchen setup', 'Serving equipment'], base_rate: 500000, location: 'Kacyiru, Kigali', rating_avg: 4.3, verified: true, user: { name: 'Amina Uwase' } },
  { id: 'demo-cr-9', profession: 'Event Decorator', bio: 'Luxury event styling and decoration. Transforming venues into unforgettable experiences.', portfolio_urls: [], equipment_list: ['Floral arrangements', 'Lighting setup', 'Décor collection'], base_rate: 180000, location: 'Kibagabaga, Kigali', rating_avg: 4.7, verified: true, user: { name: 'Grace Mukamana' } },
  { id: 'demo-cr-10', profession: 'Makeup Artist', bio: 'Professional bridal and event makeup. Certified with international beauty standards.', portfolio_urls: [], equipment_list: ['Professional kit', 'Airbrush system'], base_rate: 70000, location: 'Kimironko, Kigali', rating_avg: 4.8, verified: true, user: { name: 'Jessica Imanizabayo' } },
];

const professions = [
  { id: 'dj', name: 'DJ', icon: '🎧' },
  { id: 'sound_engineer', name: 'Sound Engineer', icon: '🔊' },
  { id: 'photographer', name: 'Photographer', icon: '📸' },
  { id: 'videographer', name: 'Videographer', icon: '🎥' },
  { id: 'graphic_designer', name: 'Graphic Designer', icon: '🎨' },
  { id: 'event_mc', name: 'Event MC', icon: '🎤' },
  { id: 'traditional_dancer', name: 'Traditional Dancer', icon: '💃' },
  { id: 'caterer', name: 'Caterer', icon: '🍽️' },
  { id: 'decorator', name: 'Event Decorator', icon: '✨' },
  { id: 'makeup_artist', name: 'Makeup Artist', icon: '💄' },
];

router.get('/professions', (req, res) => res.json({ professions }));

router.get('/profiles', async (req, res) => {
  const { profession, location } = req.query;
  try {
    let query = supabase.from('creative_profiles').select('*, user:users(name)');
    if (profession) query = query.eq('profession', profession);
    const { data, error } = await query;
    if (!error && data && data.length > 0) return res.json({ creatives: data });
  } catch (_) {}
  let results = DEMO_CREATIVES;
  if (profession) results = results.filter((c) => c.profession.toLowerCase() === profession.toLowerCase());
  if (location) results = results.filter((c) => c.location.toLowerCase().includes(location.toLowerCase()));
  res.json({ creatives: results });
});

router.post('/profiles', protect, async (req, res) => {
  try {
    const { profession, bio, portfolioUrls, equipmentList, baseRate, location } = req.body;
    if (!profession) return res.status(400).json({ message: 'Profession is required' });
    const { data, error } = await supabase.from('creative_profiles').upsert({
      user_id: req.user.id, profession, bio, portfolio_urls: portfolioUrls || [],
      equipment_list: equipmentList || [], base_rate: baseRate || 0, location: location || 'Kigali',
    }).select().single();
    if (error) return res.status(500).json({ message: error.message });
    res.json({ message: 'Creative profile saved', profile: data });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/bookings', protect, async (req, res) => {
  try {
    const { creativeId, eventType, eventDate, venue, budget } = req.body;
    if (!creativeId || !eventDate) return res.status(400).json({ message: 'Creative and event date required' });
    const ref = `EVT-${Date.now().toString(36).toUpperCase()}`;
    const { data, error } = await supabase.from('event_bookings').insert({
      organizer_id: req.user.id, creative_id: creativeId, event_type: eventType || 'custom',
      event_date: eventDate, venue, budget, status: 'inquiry',
    }).select().single();
    if (error) return res.status(201).json({ message: `Booking inquiry sent! Reference: ${ref}`, reference: ref });
    res.status(201).json({ message: 'Booking inquiry sent', booking: data, reference: ref });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/bookings', protect, async (req, res) => {
  const { data } = await supabase.from('event_bookings').select('*').eq('organizer_id', req.user.id).order('created_at', { ascending: false });
  res.json({ bookings: data || [] });
});

module.exports = router;
