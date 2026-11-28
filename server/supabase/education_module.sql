-- ============================================================
-- One Rwanda — National Education Management Module
-- Additive migration only. Safe to run multiple times.
-- Run in the Supabase SQL Editor AFTER the base migration.sql.
-- No DROP statements. Existing tables/columns are never removed.
-- ============================================================

-- ------------------------------------------------------------
-- 0. Extend the existing schools table (additive columns only)
-- ------------------------------------------------------------
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS school_code TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS website TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS motto TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS cell TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS village TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS education_level TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS ownership_type TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS registration_number TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS owner_user_id UUID REFERENCES public.users(id);
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES public.users(id);
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS has_library BOOLEAN DEFAULT false;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS has_laboratory BOOLEAN DEFAULT false;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS has_computer_lab BOOLEAN DEFAULT false;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS has_internet BOOLEAN DEFAULT false;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS has_electricity BOOLEAN DEFAULT false;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS has_water BOOLEAN DEFAULT false;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- ------------------------------------------------------------
-- 1. School registration applications (approval workflow)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.school_registration_applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  applicant_user_id UUID REFERENCES public.users(id),
  school_name TEXT NOT NULL,
  school_code TEXT,
  education_level TEXT,
  school_type TEXT,
  ownership_type TEXT,
  province TEXT NOT NULL,
  district TEXT NOT NULL,
  sector TEXT,
  cell TEXT,
  village TEXT,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  phone TEXT,
  email TEXT,
  website TEXT,
  motto TEXT,
  description TEXT,
  number_of_students INTEGER DEFAULT 0,
  number_of_teachers INTEGER DEFAULT 0,
  has_library BOOLEAN DEFAULT false,
  has_laboratory BOOLEAN DEFAULT false,
  has_computer_lab BOOLEAN DEFAULT false,
  has_internet BOOLEAN DEFAULT false,
  has_electricity BOOLEAN DEFAULT false,
  has_water BOOLEAN DEFAULT false,
  applicant_full_name TEXT,
  applicant_national_id TEXT,
  applicant_position TEXT,
  applicant_phone TEXT,
  applicant_email TEXT,
  documents JSONB DEFAULT '[]'::jsonb,
  status TEXT CHECK (status IN ('PENDING','UNDER_REVIEW','APPROVED','REJECTED','SUSPENDED')) DEFAULT 'PENDING',
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_by UUID REFERENCES public.users(id),
  reviewed_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  review_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 2. School ↔ user memberships (source of truth for RBAC)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.school_user_memberships (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN (
    'PLATFORM_SUPER_ADMIN','SCHOOL_ADMIN','DEPUTY_HEADTEACHER',
    'TEACHER','SCHOOL_STAFF','STUDENT','PARENT'
  )),
  status TEXT DEFAULT 'ACTIVE',
  is_primary BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, user_id, role)
);

-- ------------------------------------------------------------
-- 3. Academic years
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.academic_years (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  is_current BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, name)
);

-- ------------------------------------------------------------
-- 4. Classes
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.classes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  level TEXT,
  section TEXT,
  capacity INTEGER,
  class_teacher_id UUID,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 5. Subjects
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code TEXT,
  name TEXT NOT NULL,
  category TEXT,
  level TEXT,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, code)
);

-- ------------------------------------------------------------
-- 6. Combinations
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.combinations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT,
  description TEXT,
  subject_ids UUID[] DEFAULT '{}',
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, code)
);

-- ------------------------------------------------------------
-- 7. Teachers
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.teachers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  staff_code TEXT,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  gender TEXT,
  date_of_birth DATE,
  national_id TEXT,
  qualification TEXT,
  specialization TEXT,
  employment_type TEXT,
  hire_date DATE,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 8. Students
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  student_code TEXT,
  full_name TEXT NOT NULL,
  gender TEXT,
  date_of_birth DATE,
  guardian_name TEXT,
  guardian_phone TEXT,
  address TEXT,
  admission_date DATE,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 9. Parents
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.parents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  relationship TEXT,
  national_id TEXT,
  occupation TEXT,
  address TEXT,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 10. Employees (non-teaching staff)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.employees (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  staff_code TEXT,
  full_name TEXT NOT NULL,
  role_title TEXT,
  department TEXT,
  email TEXT,
  phone TEXT,
  employment_type TEXT,
  hire_date DATE,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 11. Student enrollments
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  combination_id UUID REFERENCES public.combinations(id) ON DELETE SET NULL,
  enrollment_date DATE DEFAULT CURRENT_DATE,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 11b. Parent ↔ student links
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.parent_students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  parent_id UUID NOT NULL REFERENCES public.parents(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  relationship TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (parent_id, student_id)
);

-- ------------------------------------------------------------
-- 12. Teacher assignments
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.teacher_assignments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 13. Attendance
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  attendance_date DATE NOT NULL,
  status TEXT CHECK (status IN ('PRESENT','ABSENT','LATE','EXCUSED')) DEFAULT 'PRESENT',
  remarks TEXT,
  recorded_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (student_id, attendance_date)
);

-- ------------------------------------------------------------
-- 14. Examinations
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.examinations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  term TEXT,
  exam_type TEXT,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'SCHEDULED',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 15. Student marks
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_marks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  examination_id UUID NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  marks_obtained NUMERIC,
  max_marks NUMERIC DEFAULT 100,
  grade TEXT,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (examination_id, student_id, subject_id)
);

-- ------------------------------------------------------------
-- 16. School announcements
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.school_announcements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  author_user_id UUID REFERENCES public.users(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience TEXT DEFAULT 'ALL',
  pinned BOOLEAN DEFAULT false,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 17. Indexes (idempotent)
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_edu_apps_status ON public.school_registration_applications(status);
CREATE INDEX IF NOT EXISTS idx_edu_apps_applicant ON public.school_registration_applications(applicant_user_id);
CREATE INDEX IF NOT EXISTS idx_edu_apps_district ON public.school_registration_applications(district);
CREATE INDEX IF NOT EXISTS idx_edu_membership_user ON public.school_user_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_edu_membership_school ON public.school_user_memberships(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_membership_role ON public.school_user_memberships(role);
CREATE INDEX IF NOT EXISTS idx_edu_years_school ON public.academic_years(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_classes_school ON public.classes(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_subjects_school ON public.subjects(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_combinations_school ON public.combinations(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_teachers_school ON public.teachers(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_students_school ON public.students(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_parents_school ON public.parents(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_employees_school ON public.employees(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_enrollments_school ON public.student_enrollments(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_parent_students_school ON public.parent_students(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_parent_students_parent ON public.parent_students(parent_id);
CREATE INDEX IF NOT EXISTS idx_edu_assignments_school ON public.teacher_assignments(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_attendance_school ON public.attendance(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_attendance_date ON public.attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_edu_exams_school ON public.examinations(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_marks_school ON public.student_marks(school_id);
CREATE INDEX IF NOT EXISTS idx_edu_announcements_school ON public.school_announcements(school_id);
CREATE INDEX IF NOT EXISTS idx_schools_status ON public.schools(status);

-- ------------------------------------------------------------
-- 18. Keep RLS disabled to match the rest of the schema.
--     Authorization is enforced by the Express API.
-- ------------------------------------------------------------
ALTER TABLE public.school_registration_applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_user_memberships DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.combinations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.students DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.parents DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_students DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.examinations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_marks DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_announcements DISABLE ROW LEVEL SECURITY;
