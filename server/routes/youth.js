const express = require('express');
const supabase = require('../supabase');
const router = express.Router();

const FALLBACK_YOUTH_PROJECTS = [
  { id: 'yp1', title: 'Umuganda Tech Bootcamp', organizer: 'YouthConnekt Rwanda', description: 'Free coding bootcamp for young Rwandans aged 18-35. Learn web development, mobile apps, and digital skills.', category: 'Technology', date: '2026-06-15', location: 'Kigali Innovation City', image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=600&auto=format&fit=crop', members: 45 },
  { id: 'yp2', title: 'Green Gicumbi Initiative', organizer: 'Rwanda Youth in Conservation', description: 'Tree planting and environmental conservation project in Gicumbi District. Join young environmentalists.', category: 'Environment', date: '2026-06-20', location: 'Gicumbi District', image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?q=80&w=600&auto=format&fit=crop', members: 32 },
  { id: 'yp3', title: 'Youth Leadership Summit', organizer: 'Rwanda Youth Council', description: 'Annual leadership summit bringing together young leaders from all 30 districts of Rwanda.', category: 'Leadership', date: '2026-07-05', location: 'Kigali Convention Center', image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=600&auto=format&fit=crop', members: 200 },
  { id: 'yp4', title: 'Agripreneurship Program', organizer: 'MINAGRI Youth Desk', description: 'Training young farmers in modern agricultural techniques, agribusiness, and market access.', category: 'Agriculture', date: '2026-06-25', location: 'Rubavu District', image: 'https://images.unsplash.com/photo-1597528662465-55ece5734101?q=80&w=600&auto=format&fit=crop', members: 28 },
  { id: 'yp5', title: 'Girls in STEM', organizer: 'Imbuto Foundation', description: 'Encouraging young girls to pursue science, technology, engineering, and mathematics careers.', category: 'Education', date: '2026-07-10', location: 'Various Schools Nationwide', image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=600&auto=format&fit=crop', members: 60 },
  { id: 'yp6', title: 'Arts & Culture Festival', organizer: 'Rwanda Arts Council', description: 'Annual youth arts festival featuring music, dance, theater, visual arts, and traditional crafts.', category: 'Arts & Culture', date: '2026-08-01', location: 'Nyamirambo, Kigali', image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?q=80&w=600&auto=format&fit=crop', members: 85 },
];

router.get('/projects', async (req, res) => {
  try {
    const { data, error } = await supabase.from('youth_projects').select('*').order('date');
    if (error || !data || data.length === 0) return res.json(FALLBACK_YOUTH_PROJECTS);
    res.json(data);
  } catch (_) {
    res.json(FALLBACK_YOUTH_PROJECTS);
  }
});

router.post('/projects', async (req, res) => {
  try {
    const { title, organizer, description, category, date, location, image, created_by } = req.body;
    const { data, error } = await supabase.from('youth_projects').insert({ title, organizer, description, category, date, location, image, created_by, members: 1 }).select().single();
    if (error) return res.status(500).json({ message: error.message });
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/join', async (req, res) => {
  try {
    const { project_id, user_id, user_name } = req.body;
    const { error } = await supabase.from('youth_members').insert({ project_id, user_id, user_name });
    if (error) return res.status(500).json({ message: error.message });
    const { error: updErr } = await supabase.rpc('increment_youth_members', { project_id });
    res.json({ message: 'Joined successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
