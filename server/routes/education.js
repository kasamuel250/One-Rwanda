const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');
const {
  attachSchoolContext,
  requirePlatformAdmin,
  requireSchoolAdmin,
  requireSchoolManager,
  requireSchoolMember,
  isMissingSchemaError,
  schemaMissing,
} = require('../middleware/schoolAccess');
const { resolveTableSafe } = require('../services/schema');
const { getAccountTable, findAccountByEmail, updateAccount } = require('../services/profiles');
const {
  insertMembership,
  updateMembershipStatus,
} = require('../services/schoolMembership');

const router = express.Router();

const TABLE_ALIASES = {
  employees: 'staff',
  student_enrollments: 'enrollments',
  student_marks: 'marks',
  school_user_memberships: 'memberships',
};

async function physicalTable(name) {
  const logical = TABLE_ALIASES[name];
  if (!logical) return name;
  return resolveTableSafe(logical, name);
}

function membershipRows(rows) {
  return (rows || []).map((row) => ({
    ...row,
    role: row.school_role || row.role || null,
    status: row.membership_status || row.status || 'ACTIVE',
  }));
}



/* ────────────────────────────────────────────────────────────
   Helpers
   ──────────────────────────────────────────────────────────── */

function handleError(res, error, message = 'Something went wrong') {
  if (isMissingSchemaError(error)) return schemaMissing(res);
  console.error('Education API:', error?.message || error);
  return res.status(500).json({ message: error?.message || message });
}

function pick(source, fields) {
  const out = {};
  for (const field of fields) {
    if (source?.[field] !== undefined) {
      out[field] = source[field] === '' ? null : source[field];
    }
  }
  return out;
}

function missingRequired(payload, required) {
  return required.filter((field) => payload[field] === undefined || payload[field] === null || payload[field] === '');
}

function firstRow(data) {
  if (Array.isArray(data)) return data[0] || null;
  return data || null;
}

function isDuplicateError(error) {
  const msg = String(error?.message || '').toLowerCase();
  return msg.includes('duplicate') || msg.includes('unique');
}

async function countRows(table, schoolId, extra = {}) {
  try {
    let query = supabase.from(table).select('id').eq('school_id', schoolId);
    for (const [key, value] of Object.entries(extra)) query = query.eq(key, value);
    const { data, error } = await query;
    if (error) return 0;
    return (data || []).length;
  } catch (_) {
    return 0;
  }
}

async function getSchoolRow(schoolId) {
  const { data, error } = await supabase.from('schools').select('*').eq('id', schoolId).single();
  if (error) return null;
  return data;
}

function gradeFor(marks, max = 100) {
  const pct = (Number(marks) / (Number(max) || 100)) * 100;
  if (Number.isNaN(pct)) return null;
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
}

/* ────────────────────────────────────────────────────────────
   Generic school-scoped resources
   ──────────────────────────────────────────────────────────── */

const RESOURCES = {
  students: {
    table: 'students',
    label: 'Student',
    required: ['full_name'],
    filters: ['status', 'gender'],
    searchField: 'full_name',
    orderField: 'created_at',
    fields: [
      'student_code', 'full_name', 'gender', 'date_of_birth', 'guardian_name',
      'guardian_phone', 'address', 'admission_date', 'status', 'user_id',
    ],
  },
  teachers: {
    table: 'teachers',
    label: 'Teacher',
    required: ['full_name'],
    filters: ['status', 'gender', 'employment_type'],
    searchField: 'full_name',
    orderField: 'created_at',
    fields: [
      'staff_code', 'full_name', 'email', 'phone', 'gender', 'date_of_birth',
      'national_id', 'qualification', 'specialization', 'employment_type',
      'hire_date', 'status', 'user_id',
    ],
  },
  parents: {
    table: 'parents',
    label: 'Parent',
    required: ['full_name'],
    filters: ['status', 'relationship'],
    searchField: 'full_name',
    orderField: 'created_at',
    fields: [
      'full_name', 'email', 'phone', 'relationship', 'national_id',
      'occupation', 'address', 'status', 'user_id',
    ],
  },
  employees: {
    table: 'employees',
    label: 'Employee',
    required: ['full_name'],
    filters: ['status', 'department', 'employment_type'],
    searchField: 'full_name',
    orderField: 'created_at',
    fields: [
      'staff_code', 'full_name', 'role_title', 'department', 'email', 'phone',
      'employment_type', 'hire_date', 'status', 'user_id',
    ],
  },
  classes: {
    table: 'classes',
    label: 'Class',
    required: ['name'],
    filters: ['status', 'level', 'academic_year_id'],
    searchField: 'name',
    orderField: 'created_at',
    fields: [
      'academic_year_id', 'name', 'level', 'section', 'capacity',
      'class_teacher_id', 'status',
    ],
  },
  subjects: {
    table: 'subjects',
    label: 'Subject',
    required: ['name'],
    filters: ['status', 'category', 'level'],
    searchField: 'name',
    orderField: 'created_at',
    fields: ['code', 'name', 'category', 'level', 'status'],
  },
  combinations: {
    table: 'combinations',
    label: 'Combination',
    required: ['code'],
    filters: ['status'],
    searchField: 'code',
    orderField: 'created_at',
    fields: ['code', 'name', 'description', 'subject_ids', 'status'],
  },
  'academic-years': {
    table: 'academic_years',
    label: 'Academic Year',
    required: ['name'],
    filters: ['status'],
    searchField: 'name',
    orderField: 'start_date',
    fields: ['name', 'start_date', 'end_date', 'is_current', 'status'],
  },
  enrollments: {
    table: 'student_enrollments',
    label: 'Enrollment',
    required: ['student_id'],
    filters: ['status', 'class_id', 'academic_year_id', 'student_id'],
    orderField: 'created_at',
    fields: [
      'student_id', 'academic_year_id', 'class_id', 'combination_id',
      'enrollment_date', 'status',
    ],
  },
  assignments: {
    table: 'teacher_assignments',
    label: 'Teacher Assignment',
    required: ['teacher_id'],
    filters: ['teacher_id', 'class_id', 'subject_id', 'academic_year_id'],
    orderField: 'created_at',
    fields: ['teacher_id', 'subject_id', 'class_id', 'academic_year_id'],
  },
  attendance: {
    table: 'attendance',
    label: 'Attendance',
    required: ['student_id', 'attendance_date'],
    filters: ['status', 'class_id', 'student_id', 'attendance_date'],
    orderField: 'attendance_date',
    fields: ['student_id', 'class_id', 'attendance_date', 'status', 'remarks'],
  },
  examinations: {
    table: 'examinations',
    label: 'Examination',
    required: ['name'],
    filters: ['status', 'term', 'exam_type', 'academic_year_id'],
    searchField: 'name',
    orderField: 'created_at',
    fields: [
      'academic_year_id', 'name', 'term', 'exam_type', 'start_date',
      'end_date', 'status',
    ],
  },
  marks: {
    table: 'student_marks',
    label: 'Mark',
    required: ['examination_id', 'student_id'],
    filters: ['examination_id', 'student_id', 'subject_id', 'grade'],
    orderField: 'created_at',
    fields: [
      'examination_id', 'student_id', 'subject_id', 'marks_obtained',
      'max_marks', 'grade', 'remarks',
    ],
  },
  announcements: {
    table: 'school_announcements',
    label: 'Announcement',
    required: ['title', 'body'],
    filters: ['audience', 'pinned'],
    searchField: 'title',
    orderField: 'published_at',
    fields: ['title', 'body', 'audience', 'pinned', 'published_at'],
  },
  'parent-links': {
    table: 'parent_students',
    label: 'Parent link',
    required: ['parent_id', 'student_id'],
    filters: ['parent_id', 'student_id'],
    orderField: 'created_at',
    fields: ['parent_id', 'student_id', 'relationship'],
  },
};

function resourceConfig(name) {
  return RESOURCES[String(name || '').toLowerCase()] || null;
}

function serializePayload(req, config, { partial = false } = {}) {
  const payload = pick(req.body || {}, config.fields);
  if (partial) return payload;

  if (config.table === 'attendance') {
    payload.recorded_by = req.user?.id || null;
    if (!payload.attendance_date) payload.attendance_date = new Date().toISOString().slice(0, 10);
    if (!payload.status) payload.status = 'PRESENT';
  }
  if (config.table === 'school_announcements') {
    payload.author_user_id = req.user?.id || null;
    if (!payload.published_at) payload.published_at = new Date().toISOString();
  }
  if (config.table === 'student_marks') {
    if (!payload.max_marks) payload.max_marks = 100;
    if (!payload.grade && payload.marks_obtained !== undefined) {
      payload.grade = gradeFor(payload.marks_obtained, payload.max_marks);
    }
  }
  if (config.table === 'academic_years' && payload.is_current === true) {
    // handled after insert by clearing other current years
  }
  return payload;
}

async function clearOtherCurrentYears(schoolId, keepId) {
  try {
    const { data } = await supabase
      .from('academic_years')
      .select('id')
      .eq('school_id', schoolId)
      .eq('is_current', true);
    for (const row of data || []) {
      if (String(row.id) !== String(keepId)) {
        await supabase.from('academic_years').update({ is_current: false }).eq('id', row.id);
      }
    }
  } catch (_) {}
}

/* ────────────────────────────────────────────────────────────
   Public: stats + directory
   ──────────────────────────────────────────────────────────── */

router.get('/stats', async (req, res) => {
  try {
    const out = {
      schools: 0,
      students: 0,
      teachers: 0,
      applicationsPending: 0,
      initialized: true,
      updatedAt: new Date().toISOString(),
    };

    try {
      let query = supabase.from('schools').select('id');
      const { data, error } = await query;
      if (!error && Array.isArray(data)) out.schools = data.length;
    } catch (_) {}

    try {
      const { data, error } = await supabase.from('students').select('id');
      if (!error && Array.isArray(data)) out.students = data.length;
    } catch (_) {}

    try {
      const { data, error } = await supabase.from('teachers').select('id');
      if (!error && Array.isArray(data)) out.teachers = data.length;
    } catch (_) {}

    try {
      const { data, error } = await supabase
        .from('school_registration_applications')
        .select('id,status');
      if (!error && Array.isArray(data)) {
        out.applicationsPending = data.filter((r) =>
          ['PENDING', 'UNDER_REVIEW'].includes(String(r.status).toUpperCase())
        ).length;
      }
    } catch (_) {
      out.initialized = false;
    }

    res.json(out);
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/directory', async (req, res) => {
  try {
    const { province, district, sector, category, type, search } = req.query;
    let query = supabase.from('schools').select('*');

    if (province) query = query.eq('province', province);
    if (district) query = query.eq('district', district);
    if (sector) query = query.eq('sector', sector);
    if (category) query = query.eq('category', category);
    if (type) query = query.eq('type', type);
    if (search) query = query.ilike('name', `%${search}%`);

    const { data, error } = await query;
    if (error) {
      if (isMissingSchemaError(error)) return schemaMissing(res);
      return handleError(res, error);
    }

    const rows = (data || []).filter((school) => {
      const status = String(school.status || 'ACTIVE').toUpperCase();
      return status === 'ACTIVE';
    });

    rows.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));

    res.json(rows);
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/directory/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('schools')
      .select('*')
      .eq('id', req.params.id)
      .single();
    if (error) return res.status(404).json({ message: 'School not found' });

    const counts = {
      students: await countRows('students', req.params.id),
      teachers: await countRows('teachers', req.params.id),
      classes: await countRows('classes', req.params.id),
      subjects: await countRows('subjects', req.params.id),
    };

    let announcements = [];
    try {
      const { data: rows } = await supabase
        .from('school_announcements')
        .select('*')
        .eq('school_id', req.params.id);
      announcements = (rows || [])
        .sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')))
        .slice(0, 5);
    } catch (_) {}

    res.json({ ...data, counts, announcements });
  } catch (error) {
    handleError(res, error);
  }
});

/* ────────────────────────────────────────────────────────────
   School registration + ownership flow
   ──────────────────────────────────────────────────────────── */

const APPLICATION_FIELDS = [
  'school_name', 'school_code', 'education_level', 'school_type', 'ownership_type',
  'province', 'district', 'sector', 'cell', 'village', 'address', 'latitude',
  'longitude', 'phone', 'email', 'website', 'motto', 'description',
  'number_of_students', 'number_of_teachers', 'has_library', 'has_laboratory',
  'has_computer_lab', 'has_internet', 'has_electricity', 'has_water',
  'applicant_full_name', 'applicant_national_id', 'applicant_position',
  'applicant_phone', 'applicant_email', 'documents',
];

router.post('/register-school', protect, async (req, res) => {
  try {
    const payload = pick(req.body || {}, APPLICATION_FIELDS);
    const missing = missingRequired(payload, ['school_name', 'province', 'district']);
    if (missing.length) {
      return res.status(400).json({ message: `Missing required fields: ${missing.join(', ')}` });
    }

    const userId = req.user?.id;
    if (userId) {
      const { data: existing } = await supabase
        .from('school_registration_applications')
        .select('id,status')
        .eq('applicant_user_id', userId);
      const open = (existing || []).find((row) =>
        ['PENDING', 'UNDER_REVIEW'].includes(String(row.status || '').toUpperCase())
      );
      if (open) {
        return res.status(409).json({
          message: 'You already have a school application awaiting review.',
          applicationId: open.id,
        });
      }
    }

    payload.applicant_user_id = userId || null;
    payload.status = 'PENDING';
    payload.submitted_at = new Date().toISOString();

    if (!payload.applicant_email && req.user?.email) payload.applicant_email = req.user.email;
    if (!payload.applicant_full_name && req.user?.name) payload.applicant_full_name = req.user.name;

    const { data, error } = await supabase
      .from('school_registration_applications')
      .insert(payload);
    if (error) {
      if (isDuplicateError(error)) {
        return res.status(409).json({ message: 'A school with that code already exists.' });
      }
      return handleError(res, error);
    }

    const application = firstRow(data);
    await logAudit({
      req,
      actorUserId: userId || null,
      actionType: 'EDU_SCHOOL_APPLICATION_SUBMITTED',
      targetType: 'school_registration_application',
      targetId: application?.id || null,
      status: 'success',
      metadata: { school_name: payload.school_name, district: payload.district },
    });

    res.status(201).json({
      message: 'Application submitted. A platform administrator will review it.',
      application,
    });
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/register-school/mine', protect, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('school_registration_applications')
      .select('*')
      .eq('applicant_user_id', req.user.id);
    if (error) return handleError(res, error);
    const rows = (data || []).sort((a, b) =>
      String(b.created_at || '').localeCompare(String(a.created_at || ''))
    );
    res.json(rows);
  } catch (error) {
    handleError(res, error);
  }
});

/* ────────────────────────────────────────────────────────────
   Platform administration: review + approval
   ──────────────────────────────────────────────────────────── */

router.get('/applications', protect, attachSchoolContext, requirePlatformAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    let query = supabase.from('school_registration_applications').select('*');
    if (status) query = query.eq('status', String(status).toUpperCase());
    const { data, error } = await query;
    if (error) return handleError(res, error);
    const rows = (data || []).sort((a, b) =>
      String(b.created_at || '').localeCompare(String(a.created_at || ''))
    );
    res.json(rows);
  } catch (error) {
    handleError(res, error);
  }
});

router.get('/applications/:id', protect, attachSchoolContext, requirePlatformAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('school_registration_applications')
      .select('*')
      .eq('id', req.params.id)
      .single();
    if (error) return res.status(404).json({ message: 'Application not found' });
    res.json(data);
  } catch (error) {
    handleError(res, error);
  }
});

router.patch('/applications/:id/review', protect, attachSchoolContext, requirePlatformAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('school_registration_applications')
      .update({
        status: 'UNDER_REVIEW',
        reviewed_by: req.user.id || null,
        reviewed_at: new Date().toISOString(),
        review_notes: req.body?.review_notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.params.id);
    if (error) return handleError(res, error);
    res.json({ message: 'Application marked as under review.', application: firstRow(data) });
  } catch (error) {
    handleError(res, error);
  }
});

router.patch('/applications/:id/approve', protect, attachSchoolContext, requirePlatformAdmin, async (req, res) => {
  try {
    const { data: application, error: fetchError } = await supabase
      .from('school_registration_applications')
      .select('*')
      .eq('id', req.params.id)
      .single();
    if (fetchError) return res.status(404).json({ message: 'Application not found' });

    const status = String(application.status || '').toUpperCase();
    if (!['PENDING', 'UNDER_REVIEW'].includes(status)) {
      return res.status(400).json({ message: `Application is already ${status}.` });
    }

    const now = new Date().toISOString();
    const schoolPayload = {
      name: application.school_name,
      district: application.district,
      province: application.province,
      sector: application.sector,
      cell: application.cell,
      village: application.village,
      location: application.address,
      address: application.address,
      type: application.school_type || application.ownership_type || 'Public',
      category: application.education_level === 'TVET' ? 'tvet' : 'academic',
      school_code: application.school_code,
      registration_number: application.school_code,
      email: application.email,
      phone: application.phone,
      website: application.website,
      motto: application.motto,
      description: application.description,
      latitude: application.latitude,
      longitude: application.longitude,
      education_level: application.education_level,
      ownership_type: application.ownership_type,
      has_library: application.has_library,
      has_laboratory: application.has_laboratory,
      has_computer_lab: application.has_computer_lab,
      has_internet: application.has_internet,
      has_electricity: application.has_electricity,
      has_water: application.has_water,
      students: application.number_of_students || 0,
      status: 'ACTIVE',
      owner_user_id: application.applicant_user_id || null,
      head_teacher_id: application.applicant_user_id || null,
      approved_by: req.user.id || null,
      approved_at: now,
      updated_at: now,
    };

    const { data: schoolRows, error: schoolError } = await supabase
      .from('schools')
      .insert(schoolPayload);
    if (schoolError) {
      if (isDuplicateError(schoolError)) {
        return res.status(409).json({ message: 'A school with that code already exists.' });
      }
      return handleError(res, schoolError);
    }

    const school = firstRow(schoolRows);
    if (!school) return res.status(500).json({ message: 'School could not be created.' });

    if (application.applicant_user_id) {
      try {
        await insertMembership({
          schoolId: school.id,
          userId: application.applicant_user_id,
          role: 'SCHOOL_ADMIN',
          status: 'ACTIVE',
        });
      } catch (_) {}
      try {
        await updateAccount(
          application.applicant_user_id,
          { role: 'head_teacher', school_id: school.id },
          null
        );
      } catch (_) {}
    }

    await supabase
      .from('school_registration_applications')
      .update({
        status: 'APPROVED',
        reviewed_by: req.user.id || null,
        reviewed_at: now,
        approved_at: now,
        updated_at: now,
      })
      .eq('id', application.id);

    await logAudit({
      req,
      actorUserId: req.user.id || null,
      actionType: 'EDU_SCHOOL_APPLICATION_APPROVED',
      targetType: 'school',
      targetId: school.id,
      status: 'success',
      metadata: { application_id: application.id, school_name: application.school_name },
    });

    res.json({ message: 'School approved and owner account linked.', school });
  } catch (error) {
    handleError(res, error);
  }
});

router.patch('/applications/:id/reject', protect, attachSchoolContext, requirePlatformAdmin, async (req, res) => {
  try {
    const reason = String(req.body?.rejection_reason || '').trim();
    if (!reason) return res.status(400).json({ message: 'A rejection reason is required.' });

    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('school_registration_applications')
      .update({
        status: 'REJECTED',
        rejection_reason: reason,
        reviewed_by: req.user.id || null,
        reviewed_at: now,
        updated_at: now,
      })
      .eq('id', req.params.id);
    if (error) return handleError(res, error);

    await logAudit({
      req,
      actorUserId: req.user.id || null,
      actionType: 'EDU_SCHOOL_APPLICATION_REJECTED',
      targetType: 'school_registration_application',
      targetId: req.params.id,
      status: 'success',
      metadata: { rejection_reason: reason },
    });

    res.json({ message: 'Application rejected.', application: firstRow(data) });
  } catch (error) {
    handleError(res, error);
  }
});

router.patch('/schools/:schoolId/suspend', protect, attachSchoolContext, requirePlatformAdmin, async (req, res) => {
  try {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('schools')
      .update({ status: 'SUSPENDED', updated_at: now })
      .eq('id', req.params.schoolId);
    if (error) return handleError(res, error);

    await logAudit({
      req,
      actorUserId: req.user.id || null,
      actionType: 'EDU_SCHOOL_SUSPENDED',
      targetType: 'school',
      targetId: req.params.schoolId,
      status: 'success',
      metadata: { reason: req.body?.reason || null },
    });

    res.json({ message: 'School suspended.', school: firstRow(data) });
  } catch (error) {
    handleError(res, error);
  }
});

/* ────────────────────────────────────────────────────────────
   School profile
   ──────────────────────────────────────────────────────────── */

router.get('/school', protect, ...requireSchoolMember, async (req, res) => {
  try {
    const school = await getSchoolRow(req.schoolContext.schoolId);
    if (!school) return res.status(404).json({ message: 'School not found' });
    res.json({ ...school, contextRole: req.schoolContext.role });
  } catch (error) {
    handleError(res, error);
  }
});

const SCHOOL_EDITABLE = [
  'name', 'email', 'phone', 'website', 'motto', 'description', 'address',
  'sector', 'cell', 'village', 'latitude', 'longitude', 'education_level',
  'ownership_type', 'has_library', 'has_laboratory', 'has_computer_lab',
  'has_internet', 'has_electricity', 'has_water',
];

router.patch('/school', protect, ...requireSchoolAdmin, async (req, res) => {
  try {
    const payload = pick(req.body || {}, SCHOOL_EDITABLE);
    payload.updated_at = new Date().toISOString();
    const { data, error } = await supabase
      .from('schools')
      .update(payload)
      .eq('id', req.schoolContext.schoolId);
    if (error) return handleError(res, error);

    await logAudit({
      req,
      actorUserId: req.user.id || null,
      actionType: 'EDU_SCHOOL_PROFILE_UPDATED',
      targetType: 'school',
      targetId: req.schoolContext.schoolId,
      status: 'success',
      metadata: { fields: Object.keys(payload) },
    });

    res.json({ message: 'School profile updated.', school: firstRow(data) });
  } catch (error) {
    handleError(res, error);
  }
});

/* ────────────────────────────────────────────────────────────
   Memberships
   ──────────────────────────────────────────────────────────── */

router.get('/memberships', protect, ...requireSchoolAdmin, async (req, res) => {
  try {
    const table = await physicalTable('school_user_memberships');
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('school_id', req.schoolContext.schoolId);
    if (error) return handleError(res, error);
    res.json(membershipRows(data));
  } catch (error) {
    handleError(res, error);
  }
});

const MEMBERSHIP_ROLES = [
  'SCHOOL_ADMIN', 'DEPUTY_HEADTEACHER', 'TEACHER', 'SCHOOL_STAFF', 'STUDENT', 'PARENT',
];

router.post('/memberships', protect, ...requireSchoolAdmin, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = String(req.body?.role || '').toUpperCase();
    if (!email) return res.status(400).json({ message: 'User email is required.' });
    if (!MEMBERSHIP_ROLES.includes(role)) {
      return res.status(400).json({ message: `Role must be one of: ${MEMBERSHIP_ROLES.join(', ')}` });
    }

    const target = await findAccountByEmail(email);
    if (!target) return res.status(404).json({ message: 'No One Rwanda account uses that email.' });

    try {
      const membership = await insertMembership({
        schoolId: req.schoolContext.schoolId,
        userId: target.id,
        role,
        status: 'ACTIVE',
      });
      if (target.id) {
        await updateAccount(target.id, { school_id: req.schoolContext.schoolId }, null).catch(() => {});
      }
      return res.status(201).json({ message: 'Membership added.', membership });
    } catch (error) {
      if (isDuplicateError(error)) {
        return res.status(409).json({ message: 'That user already has this role at the school.' });
      }
      return handleError(res, error);
    }
  } catch (error) {
    handleError(res, error);
  }
});

router.patch('/memberships/:id', protect, ...requireSchoolAdmin, async (req, res) => {
  try {
    const status = String(req.body?.status || '').toUpperCase();
    if (!['ACTIVE', 'SUSPENDED'].includes(status)) {
      return res.status(400).json({ message: 'Status must be ACTIVE or SUSPENDED.' });
    }
    const membership = await updateMembershipStatus(
      req.params.id,
      req.schoolContext.schoolId,
      status
    );
    if (!membership) return res.status(404).json({ message: 'Membership not found.' });
    res.json({ message: `Membership ${status.toLowerCase()}.`, membership });
  } catch (error) {
    handleError(res, error);
  }
});

/* ────────────────────────────────────────────────────────────
   School dashboard summary
   ──────────────────────────────────────────────────────────── */

router.get('/dashboard', protect, ...requireSchoolMember, async (req, res) => {
  try {
    const schoolId = req.schoolContext.schoolId;
    const school = await getSchoolRow(schoolId);

    const counts = {
      students: await countRows('students', schoolId),
      teachers: await countRows('teachers', schoolId),
      employees: await countRows(await physicalTable('employees'), schoolId),
      parents: await countRows('parents', schoolId),
      classes: await countRows('classes', schoolId),
      subjects: await countRows('subjects', schoolId),
      combinations: await countRows('combinations', schoolId),
      examinations: await countRows('examinations', schoolId),
      announcements: await countRows('school_announcements', schoolId),
    };

    const today = new Date().toISOString().slice(0, 10);
    let attendanceToday = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0, total: 0 };
    try {
      const { data } = await supabase
        .from('attendance')
        .select('status')
        .eq('school_id', schoolId)
        .eq('attendance_date', today);
      for (const row of data || []) {
        const key = String(row.status || 'PRESENT').toUpperCase();
        attendanceToday[key] = (attendanceToday[key] || 0) + 1;
        attendanceToday.total += 1;
      }
    } catch (_) {}

    let recentAnnouncements = [];
    try {
      const { data } = await supabase
        .from('school_announcements')
        .select('*')
        .eq('school_id', schoolId);
      recentAnnouncements = (data || [])
        .sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')))
        .slice(0, 5);
    } catch (_) {}

    let upcomingExaminations = [];
    try {
      const { data } = await supabase
        .from('examinations')
        .select('*')
        .eq('school_id', schoolId);
      upcomingExaminations = (data || [])
        .filter((exam) => String(exam.status || '').toUpperCase() !== 'COMPLETED')
        .sort((a, b) => String(a.start_date || '').localeCompare(String(b.start_date || '')))
        .slice(0, 5);
    } catch (_) {}

    res.json({
      school,
      role: req.schoolContext.role,
      counts,
      attendanceToday,
      recentAnnouncements,
      upcomingExaminations,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/* ────────────────────────────────────────────────────────────
   Generic scoped CRUD
   ──────────────────────────────────────────────────────────── */

router.get('/manage/:resource', protect, ...requireSchoolMember, async (req, res) => {
  try {
    const config = resourceConfig(req.params.resource);
    if (!config) return res.status(404).json({ message: 'Unknown resource.' });

    const schoolId = req.schoolContext.schoolId;
    let query = supabase.from(await physicalTable(config.table)).select('*').eq('school_id', schoolId);
    for (const filter of config.filters) {
      if (req.query[filter]) query = query.eq(filter, req.query[filter]);
    }
    if (req.query.search && config.searchField) {
      query = query.ilike(config.searchField, `%${req.query.search}%`);
    }

    const { data, error } = await query;
    if (error) return handleError(res, error);

    let rows = data || [];
    if (config.orderField) {
      rows = rows.slice().sort((a, b) =>
        String(b[config.orderField] || '').localeCompare(String(a[config.orderField] || ''))
      );
    }
    res.json(rows);
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/manage/:resource', protect, ...requireSchoolManager, async (req, res) => {
  try {
    const config = resourceConfig(req.params.resource);
    if (!config) return res.status(404).json({ message: 'Unknown resource.' });

    const isBulk = Array.isArray(req.body?.records);
    const rawItems = isBulk ? req.body.records : [req.body || {}];

    const payloads = rawItems.map((item) => {
      const payload = serializePayload({ ...req, body: item }, config);
      payload.school_id = req.schoolContext.schoolId;
      return payload;
    });

    for (const payload of payloads) {
      const missing = missingRequired(payload, config.required);
      if (missing.length) {
        return res.status(400).json({ message: `Missing required fields: ${missing.join(', ')}` });
      }
    }

    const { data, error } = await supabase
      .from(await physicalTable(config.table))
      .insert(isBulk ? payloads : payloads[0]);
    if (error) {
      if (isDuplicateError(error)) {
        return res.status(409).json({ message: `${config.label} already exists.` });
      }
      return handleError(res, error);
    }

    const created = isBulk ? data || [] : firstRow(data);

    if (config.table === 'academic_years') {
      for (const row of Array.isArray(created) ? created : [created]) {
        if (row?.is_current) await clearOtherCurrentYears(req.schoolContext.schoolId, row.id);
      }
    }

    res.status(201).json(created);
  } catch (error) {
    handleError(res, error);
  }
});

router.patch('/manage/:resource/:id', protect, ...requireSchoolManager, async (req, res) => {
  try {
    const config = resourceConfig(req.params.resource);
    if (!config) return res.status(404).json({ message: 'Unknown resource.' });

    const payload = serializePayload(req, config, { partial: true });
    delete payload.school_id;
    if (!Object.keys(payload).length) {
      return res.status(400).json({ message: 'No editable fields supplied.' });
    }
    if (config.table === 'school_announcements') delete payload.author_user_id;
    if (config.table === 'attendance') delete payload.recorded_by;
    if (config.table === 'student_marks' && payload.marks_obtained !== undefined && !payload.grade) {
      payload.grade = gradeFor(payload.marks_obtained, payload.max_marks || 100);
    }

    const { data, error } = await supabase
      .from(await physicalTable(config.table))
      .update(payload)
      .eq('id', req.params.id)
      .eq('school_id', req.schoolContext.schoolId);
    if (error) return handleError(res, error);

    const row = firstRow(data);
    if (!row) return res.status(404).json({ message: `${config.label} not found.` });

    if (config.table === 'academic_years' && payload.is_current === true) {
      await clearOtherCurrentYears(req.schoolContext.schoolId, row.id);
    }

    res.json(row);
  } catch (error) {
    handleError(res, error);
  }
});

/* ────────────────────────────────────────────────────────────
   Role portal
   ──────────────────────────────────────────────────────────── */

router.get('/portal', protect, attachSchoolContext, async (req, res) => {
  try {
    const ctx = req.schoolContext;
    const userId = req.user.id;

    if (ctx.isPlatformAdmin && !ctx.schoolId) {
      let applications = [];
      let schools = [];
      try {
        const { data } = await supabase.from('school_registration_applications').select('*');
        applications = (data || []).sort((a, b) =>
          String(b.created_at || '').localeCompare(String(a.created_at || ''))
        );
      } catch (_) {}
      try {
        const { data } = await supabase.from('schools').select('*');
        schools = data || [];
      } catch (_) {}
      return res.json({
        role: 'PLATFORM_SUPER_ADMIN',
        school: null,
        platform: {
          schools: schools.length,
          applications: applications.length,
          pending: applications.filter((a) =>
            ['PENDING', 'UNDER_REVIEW'].includes(String(a.status || '').toUpperCase())
          ).length,
        },
        recentApplications: applications.slice(0, 10),
      });
    }

    if (!ctx.schoolId) {
      return res.json({
        role: ctx.role || 'UNASSIGNED',
        school: null,
        message: 'Your account is not linked to a school yet.',
      });
    }

    const school = await getSchoolRow(ctx.schoolId);
    const base = { role: ctx.role, school, user: req.user };

    if (ctx.role === 'STUDENT') {
      let student = null;
      try {
        const { data } = await supabase.from('students').select('*').eq('user_id', userId);
        student = firstRow(data);
      } catch (_) {}
      let enrollments = [];
      let marks = [];
      let attendance = [];
      if (student) {
        try {
          const { data } = await supabase
            .from(await physicalTable('student_enrollments'))
            .select('*')
            .eq('student_id', student.id);
          enrollments = data || [];
        } catch (_) {}
        try {
          const { data } = await supabase
            .from(await physicalTable('student_marks'))
            .select('*')
            .eq('student_id', student.id);
          marks = data || [];
        } catch (_) {}
        try {
          const { data } = await supabase
            .from('attendance')
            .select('*')
            .eq('student_id', student.id);
          attendance = data || [];
        } catch (_) {}

        const lookup = await schoolLookups(ctx.schoolId);
        enrollments = enrollments.map((row) => ({
          ...row,
          class_name: lookup.classes[row.class_id] || null,
          year_name: lookup.years[row.academic_year_id] || null,
          combination_name: lookup.combinations[row.combination_id] || null,
        }));
        marks = marks.map((row) => ({
          ...row,
          subject_name: lookup.subjects[row.subject_id] || null,
          exam_name: lookup.exams[row.examination_id] || null,
        }));
      }
      const announcements = await announcementsFor(ctx.schoolId, ['ALL', 'STUDENTS']);
      return res.json({ ...base, student, enrollments, marks, attendance, announcements });
    }

    if (ctx.role === 'PARENT') {
      let parent = null;
      try {
        const { data } = await supabase.from('parents').select('*').eq('user_id', userId);
        parent = firstRow(data);
      } catch (_) {}
      let children = [];
      if (parent) {
        try {
          const { data: links } = await supabase
            .from('parent_students')
            .select('*')
            .eq('parent_id', parent.id);
          const ids = (links || []).map((l) => l.student_id);
          if (ids.length) {
            const { data: students } = await supabase
              .from('students')
              .select('*')
              .in('id', ids);
            children = students || [];
          }
        } catch (_) {}
      }
      const announcements = await announcementsFor(ctx.schoolId, ['ALL', 'PARENTS']);
      return res.json({ ...base, parent, children, announcements });
    }

    if (ctx.role === 'TEACHER') {
      let teacher = null;
      try {
        const { data } = await supabase.from('teachers').select('*').eq('user_id', userId);
        teacher = firstRow(data);
      } catch (_) {}
      let assignments = [];
      let assignedStudents = [];
      if (teacher) {
        try {
          const { data } = await supabase
            .from('teacher_assignments')
            .select('*')
            .eq('teacher_id', teacher.id);
          assignments = data || [];
        } catch (_) {}
        const lookup = await schoolLookups(ctx.schoolId);
        const classIds = new Set(assignments.map((a) => a.class_id).filter(Boolean));
        assignments = assignments.map((row) => ({
          ...row,
          subject_name: lookup.subjects[row.subject_id] || null,
          class_name: lookup.classes[row.class_id] || null,
          year_name: lookup.years[row.academic_year_id] || null,
        }));
        if (classIds.size) {
          try {
            const { data } = await supabase
              .from(await physicalTable('student_enrollments'))
              .select('*')
              .eq('school_id', ctx.schoolId);
            const studentIds = (data || [])
              .filter((row) => classIds.has(row.class_id))
              .map((row) => row.student_id);
            if (studentIds.length) {
              const { data: students } = await supabase
                .from('students')
                .select('id,full_name,student_code,gender')
                .in('id', studentIds);
              assignedStudents = students || [];
            }
          } catch (_) {}
        }
      }
      const announcements = await announcementsFor(ctx.schoolId, ['ALL', 'TEACHERS']);
      return res.json({ ...base, teacher, assignments, assignedStudents, announcements });
    }

    const announcements = await announcementsFor(ctx.schoolId, ['ALL', 'STAFF']);
    const counts = {
      students: await countRows('students', ctx.schoolId),
      teachers: await countRows('teachers', ctx.schoolId),
      classes: await countRows('classes', ctx.schoolId),
    };
    return res.json({ ...base, counts, announcements });
  } catch (error) {
    handleError(res, error);
  }
});

async function schoolLookups(schoolId) {
  const toMap = (rows, labelKey) => {
    const map = {};
    for (const row of rows || []) {
      map[row.id] = row[labelKey] || row.name || row.code || row.id;
    }
    return map;
  };
  const read = async (table, labelKey) => {
    try {
      const { data } = await supabase.from(table).select('*').eq('school_id', schoolId);
      return toMap(data, labelKey);
    } catch (_) {
      return {};
    }
  };
  const [classes, years, combinations, subjects, exams] = await Promise.all([
    read('classes', 'name'),
    read('academic_years', 'name'),
    read('combinations', 'code'),
    read('subjects', 'name'),
    read('examinations', 'name'),
  ]);
  return { classes, years, combinations, subjects, exams };
}

async function announcementsFor(schoolId, audiences) {
  try {
    const { data } = await supabase
      .from('school_announcements')
      .select('*')
      .eq('school_id', schoolId);
    return (data || [])
      .filter((row) => {
        const audience = String(row.audience || 'ALL').toUpperCase();
        return audience === 'ALL' || audiences.includes(audience);
      })
      .sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')))
      .slice(0, 10);
  } catch (_) {
    return [];
  }
}

module.exports = router;
