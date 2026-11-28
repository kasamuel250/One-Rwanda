const express = require('express');
const supabase = require('../supabase');
const router = express.Router();

const FALLBACK_STATIONS = [
  { id: 'ps1', name: 'Kigali Central Police Station', location: 'Kacyiru', district: 'Gasabo', province: 'Kigali City', phone: '112', image: 'https://images.unsplash.com/photo-1593111774240-cb70d9f5f029?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Traffic', 'Criminal Investigation', 'Community Policing'] },
  { id: 'ps2', name: 'Remera Police Station', location: 'Remera', district: 'Gasabo', province: 'Kigali City', phone: '112', image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Traffic', 'Reporting'] },
  { id: 'ps3', name: 'Nyamirambo Police Station', location: 'Nyamirambo', district: 'Nyarugenge', province: 'Kigali City', phone: '112', image: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Community Policing'] },
  { id: 'ps4', name: 'Musanze Police Station', location: 'Musanze Town', district: 'Musanze', province: 'Northern', phone: '112', image: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Traffic', 'Tourist Security'] },
  { id: 'ps5', name: 'Huye Police Station', location: 'Butare', district: 'Huye', province: 'Southern', phone: '112', image: 'https://images.unsplash.com/photo-1568043210543-94a8da154ae2?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Traffic', 'Criminal Investigation'] },
  { id: 'ps6', name: 'Rubavu Police Station', location: 'Gisenyi', district: 'Rubavu', province: 'Western', phone: '112', image: 'https://images.unsplash.com/photo-1589396575655-c2b158b5a1b8?q=80&w=600&auto=format&fit=crop', services: ['Emergency', 'Border Security', 'Traffic'] },
];

const POLICE_EVENTS = [
  { id: 'pe1', title: 'Community Policing Day — Kacyiru', type: 'community', date: '2026-06-20', time: '09:00', location: 'Kacyiru Police Grounds', district: 'Gasabo', description: 'Meet your local police officers, ask questions, and learn about community safety initiatives. Free refreshments provided.', image: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?q=80&w=600&auto=format&fit=crop', contact: '112' },
  { id: 'pe2', title: 'Road Safety Awareness Workshop', type: 'workshop', date: '2026-06-25', time: '10:00', location: 'Remera Sector Office', district: 'Gasabo', description: 'Interactive workshop on road traffic rules, defensive driving, and pedestrian safety. Certificates provided.', image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?q=80&w=600&auto=format&fit=crop', contact: '113' },
  { id: 'pe3', title: 'Cyber Crime Prevention Seminar', type: 'workshop', date: '2026-07-02', time: '14:00', location: 'BK Arena Conference Room', district: 'Nyarugenge', description: 'Learn how to protect yourself from online fraud, phishing scams, and identity theft. Led by RNP Cyber Crime Unit.', image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=600&auto=format&fit=crop', contact: '112' },
  { id: 'pe4', title: 'Police Open Day — Musanze', type: 'open_day', date: '2026-07-10', time: '08:00', location: 'Musanze Police Station', district: 'Musanze', description: 'Tour the station, see police equipment demonstrations, and interact with officers from various units.', image: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?q=80&w=600&auto=format&fit=crop', contact: '112' },
  { id: 'pe5', title: 'Youth Against Crime Walk', type: 'community', date: '2026-07-15', time: '07:00', location: 'Nyamirambo Stadium', district: 'Nyarugenge', description: 'Join youth and police in a peaceful march against crime. Followed by sports activities and mentorship talks.', image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=600&auto=format&fit=crop', contact: '112' },
  { id: 'pe6', title: 'Domestic Violence Awareness Campaign', type: 'campaign', date: '2026-07-22', time: '10:00', location: 'Huye Market Square', district: 'Huye', description: 'Awareness drive on reporting domestic violence, Isange One Stop Center services, and legal protections.', image: 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?q=80&w=600&auto=format&fit=crop', contact: '3512' },
  { id: 'pe7', title: 'Traffic Enforcement Operation Briefing', type: 'workshop', date: '2026-08-01', time: '11:00', location: 'Rubavu Police Station', district: 'Rubavu', description: 'Public briefing on upcoming traffic enforcement operations and how to comply with road safety regulations.', image: 'https://images.unsplash.com/photo-1589396575655-c2b158b5a1b8?q=80&w=600&auto=format&fit=crop', contact: '113' },
  { id: 'pe8', title: 'Neighbourhood Watch Training', type: 'workshop', date: '2026-08-10', time: '09:00', location: 'Kicukiro Sector Office', district: 'Kicukiro', description: 'Training session for community members on how to establish and run effective neighbourhood watch groups.', image: 'https://images.unsplash.com/photo-1584636631510-6c18dd2ba0cf?q=80&w=600&auto=format&fit=crop', contact: '112' },
];

const PROFESSIONAL_INFO = {
  ranks: [
    { title: 'Inspector General of Police (IGP)', abbreviation: 'IGP', role: 'Overall command of Rwanda National Police', order: 1 },
    { title: 'Deputy Inspector General of Police', abbreviation: 'DIGP', role: 'Deputy command and operations oversight', order: 2 },
    { title: 'Commissioner of Police', abbreviation: 'CP', role: 'Divisional and departmental command', order: 3 },
    { title: 'Deputy Commissioner of Police', abbreviation: 'DCP', role: 'Senior management and operations', order: 4 },
    { title: 'Assistant Commissioner of Police', abbreviation: 'ACP', role: 'Departmental leadership', order: 5 },
    { title: 'Superintendent of Police', abbreviation: 'SP', role: 'District and unit command', order: 6 },
    { title: 'Deputy Superintendent of Police', abbreviation: 'DSP', role: 'Deputy unit command', order: 7 },
    { title: 'Assistant Superintendent of Police', abbreviation: 'ASP', role: 'Station and division command', order: 8 },
    { title: 'Chief Inspector of Police', abbreviation: 'CIP', role: 'Senior investigative and supervisory duties', order: 9 },
    { title: 'Inspector of Police', abbreviation: 'IP', role: 'Investigations and operations', order: 10 },
    { title: 'Sergeant Major', abbreviation: 'SM', role: 'Senior non-commissioned officer', order: 11 },
    { title: 'Sergeant', abbreviation: 'SGT', role: 'Supervisory and field duties', order: 12 },
    { title: 'Corporal', abbreviation: 'CPL', role: 'Junior supervisory duties', order: 13 },
    { title: 'Police Constable', abbreviation: 'PC', role: 'Entry-level policing duties', order: 14 },
  ],
  units: [
    { name: 'Community Policing Division', description: 'Builds trust between police and communities through engagement and problem-solving.', contact: 'community@rnp.gov.rw' },
    { name: 'Criminal Investigation Department (CID)', description: 'Handles serious crime investigations, forensic analysis, and evidence management.', contact: 'cid@rnp.gov.rw' },
    { name: 'Traffic Police Unit', description: 'Enforces traffic laws, manages road safety, and responds to accidents.', contact: 'traffic@rnp.gov.rw' },
    { name: 'Cyber Crime Unit', description: 'Investigates online fraud, hacking, and digital forensics.', contact: 'cyber@rnp.gov.rw' },
    { name: 'Anti-GBV and Child Protection', description: 'Specialized unit for gender-based violence and child protection cases.', contact: 'gbv@rnp.gov.rw' },
    { name: 'Airport Police Unit', description: 'Provides security at Kigali International Airport.', contact: 'airport@rnp.gov.rw' },
    { name: 'Criminal Intelligence', description: 'Gathers and analyzes intelligence for crime prevention and national security.', contact: '' },
    { name: 'Canine Unit', description: 'Trained police dogs for detecting explosives, drugs, and search operations.', contact: '' },
    { name: 'Presidential Guard', description: 'Provides security for the President and VIPs.', contact: '' },
    { name: 'Marine Police Unit', description: 'Patrols Lake Kivu and other waterways for safety and security.', contact: '' },
  ],
  careers: [
    { id: 'c1', title: 'Police Constable (Direct Entry)', requirements: 'Rwandan citizen, age 18-28, at least O-Level certificate, height minimum 1.65m, physically fit, no criminal record.', salary_range: 'FRW 150,000 - 250,000/month', training_period: '6 months at Police Training School, Ruilindo' },
    { id: 'c2', title: 'Inspector Cadet (Graduate Entry)', requirements: 'Rwandan citizen, age 22-30, Bachelor\'s degree from recognized university, physically fit, no criminal record.', salary_range: 'FRW 350,000 - 600,000/month', training_period: '12 months at Police Training School, Ruilindo' },
    { id: 'c3', title: 'Specialized Officer (CID, Cyber, Forensics)', requirements: 'Rwandan citizen, age 24-35, relevant degree in Law, IT, or Forensic Science, 2+ years experience preferred.', salary_range: 'FRW 500,000 - 1,200,000/month', training_period: '6-9 months specialized training' },
    { id: 'c4', title: 'Police Medical Officer', requirements: 'Medical degree (MD), registered with Rwanda Medical Council, physically fit.', salary_range: 'FRW 800,000 - 2,000,000/month', training_period: '3 months police orientation' },
  ],
  standards: [
    { title: 'Code of Conduct', description: 'All officers must uphold integrity, impartiality, and respect for human rights in accordance with the RNP Code of Conduct and the Constitution of Rwanda.' },
    { title: 'Use of Force Policy', description: 'Officers are trained in graduated response. Deadly force is only used as a last resort when life is in imminent danger.' },
    { title: 'Complaint Mechanism', description: 'Citizens can file complaints against officers at any station, through the RNP hotline (112), or the Professional Standards Unit.' },
    { title: 'Transparency & Accountability', description: 'RNP publishes annual reports on crime statistics, disciplinary actions, and community feedback.' },
    { title: 'Community Partnership', description: 'Officers are required to participate in monthly Umuganda and maintain regular dialogue with community leaders.' },
  ],
};

router.get('/stations', async (req, res) => {
  try {
    const { data, error } = await supabase.from('police_stations').select('*').order('name');
    if (error || !data || data.length === 0) return res.json(FALLBACK_STATIONS);
    res.json(data);
  } catch (_) {
    res.json(FALLBACK_STATIONS);
  }
});

router.post('/reports', async (req, res) => {
  try {
    const { user_id, user_name, user_email, user_phone, incident_type, description, location, date_time } = req.body;
    if (!user_name || !incident_type || !description) return res.status(400).json({ message: 'Name, incident type and description required' });
    const { data, error } = await supabase.from('police_reports').insert({
      user_id, user_name, user_email, user_phone, incident_type, description, location, date_time, status: 'pending'
    }).select().single();
    if (error) return res.status(500).json({ message: error.message });
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/reports', async (req, res) => {
  try {
    const { data, error } = await supabase.from('police_reports').select('*').order('created_at', { ascending: false });
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/events', (req, res) => {
  const now = new Date().toISOString().split('T')[0];
  const upcoming = POLICE_EVENTS.filter(e => e.date >= now);
  res.json({ events: upcoming });
});

router.get('/events/types', (req, res) => {
  const types = [...new Set(POLICE_EVENTS.map(e => e.type))];
  res.json(types);
});

router.get('/professional/ranks', (req, res) => {
  res.json(PROFESSIONAL_INFO.ranks);
});

router.get('/professional/units', (req, res) => {
  res.json(PROFESSIONAL_INFO.units);
});

router.get('/professional/careers', (req, res) => {
  res.json(PROFESSIONAL_INFO.careers);
});

router.get('/professional/standards', (req, res) => {
  res.json(PROFESSIONAL_INFO.standards);
});

module.exports = router;
