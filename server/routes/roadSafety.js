const express = require('express');
const router = express.Router();

const ALERTS = [
  { id: 1, type: 'accident', severity: 'critical', title: 'Multi-Vehicle Collision on RN1', description: 'A multi-vehicle collision near Nyabugogo interchange. Emergency services on site. Expect major delays of 1–2 hours. Use RN3 as alternative.', location: 'RN1, Nyabugogo – Kacyiru', time: new Date().toISOString(), source: 'Rwanda National Police', status: 'active' },
  { id: 2, type: 'construction', severity: 'warning', title: 'Road Construction RN3 – Gicumbi', description: 'Ongoing road widening between Gicumbi town and Byumba. Single lane traffic controlled by flaggers. Expect 30–45 min delays.', location: 'RN3, Gicumbi – Byumba', time: new Date().toISOString(), source: 'RTDA', status: 'active' },
  { id: 3, type: 'congestion', severity: 'warning', title: 'Peak Hour Congestion – Kigali CBD', description: 'Heavy traffic on KN 5 Rd, KG 7 Ave, and around Remera roundabout. Peak hour congestion expected until 09:30.', location: 'Kigali CBD – Remera', time: new Date().toISOString(), source: 'Kigali Traffic Control', status: 'active' },
  { id: 4, type: 'weather', severity: 'advisory', title: 'Reduced Visibility – Eastern Province', description: 'Heavy mist and fog reducing visibility to under 50m on RN4 between Rwamagana and Kayonza. Drive with caution.', location: 'RN4, Rwamagana – Kayonza', time: new Date().toISOString(), source: 'Rwanda Meteorology Agency', status: 'active' },
  { id: 5, type: 'accident', severity: 'critical', title: 'Truck Overturned – RN2 Huye', description: 'A fuel tanker has overturned near Huye town. Road is completely blocked. Emergency crews en route. Use RN1 as detour.', location: 'RN2, Huye – Nyanza', time: new Date().toISOString(), source: 'Rwanda National Police', status: 'active' },
  { id: 6, type: 'event', severity: 'advisory', title: 'Kwita Izina Ceremony – Musanze', description: 'Annual gorilla naming ceremony in Kinigi. Road closures on RN1 from 08:00–14:00 between Musanze and Kinigi.', location: 'RN1, Musanze – Kinigi', time: new Date().toISOString(), source: 'RDB Tourism', status: 'upcoming' },
  { id: 7, type: 'construction', severity: 'info', title: 'Bridge Repairs – RN5 Rusizi', description: 'Scheduled bridge maintenance at Rusizi bridge. Alternating one-way traffic from 09:00–17:00. Expect minor delays.', location: 'RN5, Rusizi – Kamembe', time: new Date().toISOString(), source: 'RTDA', status: 'active' },
  { id: 8, type: 'weather', severity: 'clear', title: 'Roads Clear – Northern Province', description: 'Previously reported landslide debris on RN1 near Gakenke has been cleared. Road is fully open.', location: 'RN1, Gakenke – Muhanga', time: new Date().toISOString(), source: 'RTDA', status: 'resolved' },
];

const WEATHER_WARNINGS = [
  { id: 1, severity: 'warning', title: 'Heavy Rain – Northern Province', description: 'Heavy rainfall expected in Musanze, Gicumbi, Burera districts. Risk of landslides on RN1 and RN3.', area: 'Northern Province', issued: new Date().toISOString(), validUntil: new Date(Date.now() + 86400000).toISOString(), source: 'Rwanda Meteorology Agency' },
  { id: 2, severity: 'advisory', title: 'Thunderstorms – Western Province', description: 'Isolated thunderstorms expected in Rubavu, Nyabihu, Ngororero. Flash flooding possible on low-lying roads.', area: 'Western Province', issued: new Date().toISOString(), validUntil: new Date(Date.now() + 86400000).toISOString(), source: 'Rwanda Meteorology Agency' },
  { id: 3, severity: 'warning', title: 'High Winds – Eastern Province', description: 'Strong winds up to 50 km/h expected on open stretches of RN4 and RN6.', area: 'Eastern Province', issued: new Date().toISOString(), validUntil: new Date(Date.now() + 86400000).toISOString(), source: 'Rwanda Meteorology Agency' },
  { id: 4, severity: 'clear', title: 'Clear Conditions – Kigali & Southern Province', description: 'Clear skies and good visibility across Kigali City and Southern Province.', area: 'Kigali & Southern Province', issued: new Date().toISOString(), validUntil: new Date(Date.now() + 86400000).toISOString(), source: 'Rwanda Meteorology Agency' },
];

const HIGHWAY_CONDITIONS = [
  { id: 1, name: 'RN1: Kigali – Musanze – Gisenyi', status: 'fair', details: 'Road construction between Gicumbi and Musanze, single-lane sections. Otherwise good condition.', updated: new Date().toISOString() },
  { id: 2, name: 'RN2: Kigali – Huye – Rusizi', status: 'blocked', details: 'Truck accident near Huye. Road blocked at KM 45. Detour via RN1 to Nyanza. Estimated reopening 14:00.', updated: new Date().toISOString() },
  { id: 3, name: 'RN3: Kigali – Kayonza – Rusumo', status: 'good', details: 'Road fully open. Recent resurfacing completed. Good driving conditions throughout.', updated: new Date().toISOString() },
  { id: 4, name: 'RN4: Kigali – Rwamagana – Nyagatare', status: 'fair', details: 'Fog reducing visibility near Rwamagana. Drive with caution in early morning and evening.', updated: new Date().toISOString() },
  { id: 5, name: 'RN5: Kigali – Nyanza – Rusizi', status: 'fair', details: 'Bridge repairs at Rusizi bridge. Alternating one-way traffic. 10–15 min delay expected.', updated: new Date().toISOString() },
  { id: 6, name: 'RN6: Nyagatare – Kagitumba – Border', status: 'good', details: 'Road fully open. Light traffic. Good driving conditions.', updated: new Date().toISOString() },
  { id: 7, name: 'RN7: Kigali – Bugesera – Akagera', status: 'good', details: 'Road open. Light to moderate traffic. Construction on Bugesera link road nearly complete.', updated: new Date().toISOString() },
  { id: 8, name: 'RN8: Musanze – Gakenke – Muhanga', status: 'fair', details: 'Previously reported landslide debris cleared. Road is fully open.', updated: new Date().toISOString() },
];

const SAFETY_TIPS = [
  { icon: 'seatbelt', title: 'Seatbelts Save Lives', desc: 'Always wear your seatbelt — it is the single most effective way to prevent injury in a crash.' },
  { icon: 'speed', title: 'Check Your Speed', desc: 'Speed limits are strictly enforced. Urban: 40 km/h, Highways: 60–80 km/h. Adjust for weather.' },
  { icon: 'rain', title: 'Avoid Driving in Heavy Rain', desc: 'If rain is heavy, pull over safely and wait. Visibility drops fast — use headlights in all rain.' },
  { icon: 'animals', title: 'Stay Alert for Animals', desc: 'Livestock and wildlife can cross roads unexpectedly. Slow down in rural and park areas.' },
  { icon: 'emergency', title: 'Emergency Numbers', desc: 'Police: 112 | Ambulance: 912 | Traffic: 113 | Fire: 111. Save these to your phone.' },
  { icon: 'vehicle', title: 'Check Your Vehicle', desc: 'Before long trips, check tires, brakes, lights, oil, and coolant.' },
];

const EMERGENCY_CONTACTS = [
  { name: 'Police Emergency', number: '112', color: '#3b82f6' },
  { name: 'Ambulance', number: '912', color: '#22c55e' },
  { name: 'Traffic Police', number: '113', color: '#f59e0b' },
  { name: 'Fire & Rescue', number: '111', color: '#ef4444' },
  { name: 'RTDA Hotline', number: '4455', color: '#8b5cf6' },
];

router.get('/alerts', (req, res) => {
  const { severity, status } = req.query;
  let filtered = ALERTS;
  if (severity && severity !== 'all') filtered = filtered.filter(a => a.severity === severity);
  if (status) filtered = filtered.filter(a => a.status === status);
  res.json(filtered);
});

router.get('/weather', (req, res) => {
  res.json(WEATHER_WARNINGS);
});

router.get('/highways', (req, res) => {
  res.json(HIGHWAY_CONDITIONS);
});

router.get('/tips', (req, res) => {
  res.json({ tips: SAFETY_TIPS, emergency: EMERGENCY_CONTACTS });
});

module.exports = router;
