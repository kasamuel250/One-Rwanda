const express = require('express');
const supabase = require('../supabase');
const { protect, requireAdmin } = require('../middleware/auth');
const {
  attachSchoolContext,
  requireRole,
  ROLE_GROUPS,
} = require('../middleware/schoolAccess');
const { logAudit } = require('../utils/audit');
const { resolveTableSafe, isMissingSchemaError } = require('../services/schema');
const { updateAccount } = require('../services/profiles');

const router = express.Router();

const DEMO_SCHOOLS = [
  { id: 's1', name: 'FAWE Girls School', district: 'Gasabo', sector: 'Kacyiru', province: 'Kigali City', category: 'academic', combinations: ['MCB', 'PCB', 'MEG'], type: 'Public', students: 1200 },
  { id: 's2', name: 'Nyamirambo Secondary School', district: 'Nyarugenge', sector: 'Nyamirambo', province: 'Kigali City', category: 'academic', combinations: ['MCB', 'PCB', 'MEG', 'LFK'], type: 'Public', students: 1500 },
  { id: 's3', name: 'Gashora Girls Academy', district: 'Bugesera', sector: 'Gashora', province: 'Eastern Province', category: 'academic', combinations: ['MCB', 'PCB', 'MEG'], type: 'Public', students: 800 },
  { id: 's4', name: 'Lycée de Kigali', district: 'Gasabo', sector: 'Kimihurura', province: 'Kigali City', category: 'academic', combinations: ['PCB', 'MCB', 'MEG', 'MPC'], type: 'Public', students: 1800 },
  { id: 's5', name: 'College Saint Andre', district: 'Nyamagabe', sector: 'Kaduha', province: 'Southern Province', category: 'academic', combinations: ['MCB', 'PCB', 'LFK'], type: 'Government-aided', students: 900 },
  { id: 's6', name: 'Rwamagana School of Sciences', district: 'Rwamagana', sector: 'Rwamagana', province: 'Eastern Province', category: 'academic', combinations: ['MCB', 'PCB', 'MPC'], type: 'Public', students: 1100 },
  { id: 's7', name: 'GS Musanze', district: 'Musanze', sector: 'Muhoza', province: 'Northern Province', category: 'academic', combinations: ['MCB', 'MEG', 'LFK'], type: 'Public', students: 950 },
  { id: 's8', name: 'TTC Rubavu', district: 'Rubavu', sector: 'Gisenyi', province: 'Western Province', category: 'tvet', combinations: ['Education'], trades: 'Teacher Training', type: 'Public', students: 700 },
  { id: 's9', name: 'IPRC Kigali', district: 'Gasabo', sector: 'Kicukiro', province: 'Kigali City', category: 'tvet', combinations: ['Technology'], trades: 'IT, Electronics, Mechanics', type: 'TVET', students: 2000 },
  { id: 's10', name: 'GS Saint Paul', district: 'Nyarugenge', sector: 'Kigali', province: 'Kigali City', category: 'academic', combinations: ['PCB', 'MCB', 'MEG', 'LFK'], type: 'Government-aided', students: 1300 },
];

function demoFilter(req) {
  const { district, sector, category, combo, search } = req.query;
  let schools = DEMO_SCHOOLS;
  if (district) schools = schools.filter((s) => s.district === district);
  if (sector) schools = schools.filter((s) => s.sector === sector);
  if (category) schools = schools.filter((s) => s.category === category);
  if (combo) schools = schools.filter((s) => s.combinations?.includes(combo));
  if (search) schools = schools.filter((s) => s.name.toLowerCase().includes(String(search).toLowerCase()));
  return schools;
}

async function assignMembership(schoolId, userId, role) {
  const table = await resolveTableSafe('memberships', 'school_memberships');
  const attempts = [
    { school_id: schoolId, user_id: userId, school_role: role, membership_status: 'active' },
    { school_id: schoolId, user_id: userId, role, status: 'ACTIVE' },
  ];
  for (const payload of attempts) {
    const { error } = await supabase
      .from(table)
      .upsert(payload, { onConflict: 'school_id,user_id' });
    if (!error) return true;
    if (isMissingSchemaError(error)) return false;
  }
  return false;
}

// GET /api/schools — public list
router.get('/', async (req, res) => {
  try {
    const { district, sector, category, combo, search } = req.query;
    let query = supabase.from('schools').select('*');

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
    if (error) return res.json(demoFilter(req));
    return res.json(data || []);
  } catch (_) {
    return res.json(demoFilter(req));
  }
});

// GET /api/schools/districts — public
router.get('/districts', async (_req, res) => {
  try {
    const { data, error } = await supabase.from('schools').select('district');
    if (error) return res.json([...new Set(DEMO_SCHOOLS.map((s) => s.district))].sort());
    return res.json([...new Set((data || []).map((s) => s.district).filter(Boolean))].sort());
  } catch (_) {
    return res.json([...new Set(DEMO_SCHOOLS.map((s) => s.district))].sort());
  }
});

// GET /api/schools/sectors — public
router.get('/sectors', async (req, res) => {
  try {
    const { district } = req.query;
    let query = supabase.from('schools').select('sector, district');
    if (district) query = query.eq('district', district);
    const { data, error } = await query;
    if (error) {
      let sectors = DEMO_SCHOOLS;
      if (district) sectors = sectors.filter((s) => s.district === district);
      return res.json([...new Set(sectors.map((s) => s.sector))].filter(Boolean).sort());
    }
    return res.json([...new Set((data || []).map((s) => s.sector).filter(Boolean))].sort());
  } catch (_) {
    return res.json([]);
  }
});

// POST /api/schools/apply — authenticated student applies to a school
router.post('/apply', protect, async (req, res) => {
  try {
    const { user_id, school_id, school_name, student_name, previous_school, combination, phone, email, notes } = req.body || {};

    if (user_id && String(user_id) !== String(req.user.id)) {
      return res.status(403).json({ message: 'You can only submit an application for your own account.' });
    }
    if (!school_id || !student_name || !combination) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const { data, error } = await supabase
      .from('school_applications')
      .insert({
        user_id: req.user.id,
        school_id,
        school_name,
        student_name,
        previous_school,
        combination,
        phone,
        email,
        notes,
        status: 'pending',
      })
      .select()
      .maybeSingle();

    if (error) return res.status(500).json({ message: error.message });

    await logAudit({
      req,
      actorUserId: req.user.id,
      actionType: 'SCHOOL_APPLICATION_CREATED',
      targetType: 'school_application',
      targetId: data?.id || null,
      status: 'success',
      metadata: { school_id, combination },
    });

    return res.status(201).json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// GET /api/schools/my-applications/:userId — self or admin
router.get('/my-applications/:userId', protect, async (req, res) => {
  try {
    if (String(req.params.userId) !== String(req.user.id) && !req.user.isAdmin) {
      return res.status(403).json({ message: 'You can only view your own applications.' });
    }
    const { data, error } = await supabase
      .from('school_applications')
      .select('*')
      .eq('user_id', req.params.userId)
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ message: error.message });
    return res.json(data || []);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// GET /api/schools/applications/:schoolId — school manager or platform admin
router.get(
  '/applications/:schoolId',
  protect,
  attachSchoolContext,
  requireRole(...ROLE_GROUPS.SCHOOL_MANAGER_ROLES),
  async (req, res) => {
    try {
      const ctx = req.schoolContext;
      if (!ctx.isPlatformAdmin && String(req.params.schoolId) !== String(ctx.schoolId)) {
        return res.status(403).json({ message: 'You do not have access to this school.' });
      }
      const { status } = req.query;
      let query = supabase
        .from('school_applications')
        .select('*')
        .eq('school_id', req.params.schoolId);
      if (status) query = query.eq('status', status);
      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;
      if (error) return res.status(500).json({ message: error.message });
      return res.json(data || []);
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  }
);

// PATCH /api/schools/applications/:id/respond — school manager or platform admin
router.patch(
  '/applications/:id/respond',
  protect,
  attachSchoolContext,
  requireRole(...ROLE_GROUPS.SCHOOL_MANAGER_ROLES),
  async (req, res) => {
    try {
      const { status } = req.body || {};
      if (!['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Status must be approved or rejected' });
      }

      const { data: application, error: readError } = await supabase
        .from('school_applications')
        .select('id, school_id')
        .eq('id', req.params.id)
        .maybeSingle();
      if (readError) return res.status(500).json({ message: readError.message });
      if (!application) return res.status(404).json({ message: 'Application not found' });

      const ctx = req.schoolContext;
      if (!ctx.isPlatformAdmin && String(application.school_id) !== String(ctx.schoolId)) {
        return res.status(403).json({ message: 'You do not have access to this application.' });
      }

      const { data, error } = await supabase
        .from('school_applications')
        .update({ status, responded_at: new Date().toISOString() })
        .eq('id', req.params.id)
        .select()
        .maybeSingle();

      if (error) return res.status(500).json({ message: error.message });

      await logAudit({
        req,
        actorUserId: req.user.id,
        actionType: status === 'approved' ? 'SCHOOL_APPLICATION_APPROVED' : 'SCHOOL_APPLICATION_REJECTED',
        targetType: 'school_application',
        targetId: req.params.id,
        status: 'success',
      });

      return res.json(data);
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  }
);

// GET /api/schools/head/:userId — self or admin
router.get('/head/:userId', protect, async (req, res) => {
  try {
    if (String(req.params.userId) !== String(req.user.id) && !req.user.isAdmin) {
      return res.status(403).json({ message: 'You can only view your own school.' });
    }
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('head_teacher_id', req.params.userId)
      .maybeSingle();
    if (error || !data) return res.status(404).json({ message: 'No school assigned' });
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// PUT /api/schools/:id/assign-head — platform admin only
router.put('/:id/assign-head', protect, requireAdmin, async (req, res) => {
  try {
    const { head_teacher_id } = req.body || {};
    if (!head_teacher_id) return res.status(400).json({ message: 'head_teacher_id required' });

    if (String(head_teacher_id) === String(req.user.id)) {
      return res.status(403).json({ message: 'You cannot assign yourself as head teacher.' });
    }

    const { error } = await supabase
      .from('schools')
      .update({ head_teacher_id })
      .eq('id', req.params.id);
    if (error) return res.status(500).json({ message: error.message });

    await updateAccount(head_teacher_id, { school_id: req.params.id }, null).catch(() => {});
    await assignMembership(req.params.id, head_teacher_id, 'head_teacher');

    await logAudit({
      req,
      actorUserId: req.user.id,
      actionType: 'SCHOOL_HEAD_TEACHER_ASSIGNED',
      targetType: 'school',
      targetId: req.params.id,
      status: 'success',
      metadata: { head_teacher_id },
    });

    return res.json({ message: 'Head teacher assigned successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// GET /api/schools/:id — public
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (error || !data) return res.status(404).json({ message: 'School not found' });
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
