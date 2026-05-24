const express = require('express');
const supabase = require('../supabase');

const router = express.Router();

// GET /api/schools — list all schools with filters
router.get('/', async (req, res) => {
  try {
    const { district, sector, category, combo, search } = req.query;
    let query = supabase.from('schools').select('*');

    // Only apply filters when the value is a non-empty string
    const norm = (v) => (typeof v === 'string' ? v.trim() : v);

    const ndistrict = norm(district);
    const nsector = norm(sector);
    const ncategory = norm(category);
    const ncombo = norm(combo);
    const nsearch = norm(search);

    if (ndistrict) query = query.eq('district', ndistrict);
    if (nsector) query = query.eq('sector', nsector);
    if (ncategory) query = query.eq('category', ncategory);
    if (ncombo) query = query.contains('combinations', [ncombo]);
    if (nsearch) query = query.ilike('name', `%${nsearch}%`);

    query = query.order('name');
    const { data, error } = await query;

    if (error) return res.status(500).json({ message: error.message });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/schools/districts — list all distinct districts
router.get('/districts', async (req, res) => {
  try {
    const { data, error } = await supabase.from('schools').select('district');
    if (error) return res.status(500).json({ message: error.message });
    const districts = [...new Set(data.map((s) => s.district))].sort();
    res.json(districts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/schools/sectors — list all distinct sectors
router.get('/sectors', async (req, res) => {
  try {
    const { district } = req.query;
    let query = supabase.from('schools').select('sector, district');
    if (district) query = query.eq('district', district);
    const { data, error } = await query;
    if (error) return res.status(500).json({ message: error.message });

    const sectors = [...new Set(data.map((s) => s.sector))].filter(Boolean).sort();
    res.json(sectors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/schools/:id
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase.from('schools').select('*').eq('id', req.params.id).single();
    if (error) return res.status(404).json({ message: 'School not found' });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/schools/apply — student applies to a school
router.post('/apply', async (req, res) => {
  try {
    const { user_id, school_id, school_name, student_name, previous_school, combination, phone, email, notes } = req.body;

    if (!user_id || !school_id || !student_name || !combination) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const { data, error } = await supabase.from('school_applications').insert({
      user_id,
      school_id,
      school_name,
      student_name,
      previous_school,
      combination,
      phone,
      email,
      notes,
      status: 'pending',
    }).select().single();

    if (error) return res.status(500).json({ message: error.message });
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/schools/applications/:schoolId — get applications for a school
router.get('/applications/:schoolId', async (req, res) => {
  try {
    const { status } = req.query;
    let query = supabase.from('school_applications').select('*').eq('school_id', req.params.schoolId);
    if (status) query = query.eq('status', status);
    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;
    if (error) return res.status(500).json({ message: error.message });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/schools/my-applications/:userId — get applications by student
router.get('/my-applications/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('school_applications')
      .select('*')
      .eq('user_id', req.params.userId)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ message: error.message });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/schools/applications/:id/respond — approve or reject
router.patch('/applications/:id/respond', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected' });
    }

    const { data, error } = await supabase
      .from('school_applications')
      .update({ status, responded_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(500).json({ message: error.message });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/schools/:id/assign-head — assign head teacher to school
router.put('/:id/assign-head', async (req, res) => {
  try {
    const { head_teacher_id } = req.body;
    if (!head_teacher_id) return res.status(400).json({ message: 'head_teacher_id required' });

    const { error } = await supabase.from('schools').update({ head_teacher_id }).eq('id', req.params.id);
    if (error) return res.status(500).json({ message: error.message });

    await supabase.from('users').update({ school_id: req.params.id }).eq('id', head_teacher_id);

    res.json({ message: 'Head teacher assigned successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/schools/head/:userId — get school for a head teacher
router.get('/head/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('head_teacher_id', req.params.userId)
      .single();

    if (error) return res.status(404).json({ message: 'No school assigned' });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
