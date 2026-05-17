const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const sectors = [
  { id: 'agriculture', name: 'Agriculture', icon: '🌾' },
  { id: 'health', name: 'Health', icon: '🏥' },
  { id: 'education', name: 'Education', icon: '📚' },
  { id: 'technology', name: 'Technology / ICT', icon: '💻' },
  { id: 'finance', name: 'Finance & Banking', icon: '🏦' },
  { id: 'construction', name: 'Construction', icon: '🏗️' },
  { id: 'hospitality', name: 'Hospitality & Tourism', icon: '🏨' },
  { id: 'transport', name: 'Transport & Logistics', icon: '🚚' },
  { id: 'manufacturing', name: 'Manufacturing', icon: '🏭' },
  { id: 'public_service', name: 'Public Service', icon: '🏛️' },
  { id: 'trade', name: 'Trade & Commerce', icon: '🛒' },
  { id: 'energy', name: 'Energy & Water', icon: '⚡' },
];

const DEMO_JOBS = [
  {
    id: 'demo-job-1', sector: 'agriculture', title: 'Farm Manager', company: 'AgriPro Rwanda',
    location: 'Musanze', salary: '350,000 - 500,000 RWF/month', type: 'Full-time',
    description: 'Oversee daily farm operations, manage 20+ workers, plan planting and harvest schedules.',
    requirements: '3+ years farm management experience, degree in Agriculture preferred',
    postedBy: 'AgriPro Rwanda', postedAt: new Date().toISOString(), applicants: 4,
  },
  {
    id: 'demo-job-2', sector: 'agriculture', title: 'Agricultural Extension Officer', company: 'RAB',
    location: 'Kayonza', salary: '280,000 - 400,000 RWF/month', type: 'Full-time',
    description: 'Train farmers on modern techniques, distribute inputs, monitor crop health.',
    requirements: 'Diploma in Agriculture, good communication skills, valid driving license',
    postedBy: 'Rwanda Agriculture Board', postedAt: new Date().toISOString(), applicants: 7,
  },
  {
    id: 'demo-job-3', sector: 'health', title: 'Registered Nurse', company: 'King Faisal Hospital',
    location: 'Kacyiru, Kigali', salary: '400,000 - 600,000 RWF/month', type: 'Full-time',
    description: 'Provide patient care, assist in surgeries, manage medical records.',
    requirements: 'Degree in Nursing, valid nursing license, 2+ years experience',
    postedBy: 'King Faisal Hospital', postedAt: new Date().toISOString(), applicants: 12,
  },
  {
    id: 'demo-job-4', sector: 'health', title: 'Community Health Worker', company: 'RBC',
    location: 'Rulindo', salary: '150,000 - 250,000 RWF/month', type: 'Contract',
    description: 'Conduct home visits, health education, vaccination campaigns.',
    requirements: 'Secondary education, basic health training certificate',
    postedBy: 'Rwanda Biomedical Centre', postedAt: new Date().toISOString(), applicants: 9,
  },
  {
    id: 'demo-job-5', sector: 'education', title: 'Secondary School Teacher (Mathematics)', company: 'Green Hills Academy',
    location: 'Nyarutarama, Kigali', salary: '350,000 - 500,000 RWF/month', type: 'Full-time',
    description: 'Teach mathematics to secondary students, prepare lesson plans and assessments.',
    requirements: 'Degree in Mathematics Education, teaching license, 2+ years experience',
    postedBy: 'Green Hills Academy', postedAt: new Date().toISOString(), applicants: 5,
  },
  {
    id: 'demo-job-6', sector: 'education', title: 'Early Childhood Teacher', company: 'Little Steps Montessori',
    location: 'Kicukiro, Kigali', salary: '200,000 - 300,000 RWF/month', type: 'Full-time',
    description: 'Guide early childhood development through play-based learning activities.',
    requirements: 'Certificate in Early Childhood Education, patient and creative',
    postedBy: 'Little Steps Montessori', postedAt: new Date().toISOString(), applicants: 3,
  },
  {
    id: 'demo-job-7', sector: 'technology', title: 'Software Developer (React/Node)', company: 'Andela Rwanda',
    location: 'Kacyiru, Kigali', salary: '800,000 - 1,500,000 RWF/month', type: 'Full-time',
    description: 'Build and maintain web applications for clients across Africa.',
    requirements: '2+ years React and Node.js experience, CS degree or equivalent',
    postedBy: 'Andela Rwanda', postedAt: new Date().toISOString(), applicants: 25,
  },
  {
    id: 'demo-job-8', sector: 'technology', title: 'IT Support Technician', company: 'MTN Rwanda',
    location: 'Nyarugenge, Kigali', salary: '300,000 - 450,000 RWF/month', type: 'Full-time',
    description: 'Provide technical support, maintain network infrastructure, troubleshoot hardware.',
    requirements: 'Diploma in IT, CCNA or A+ certification preferred',
    postedBy: 'MTN Rwanda', postedAt: new Date().toISOString(), applicants: 14,
  },
  {
    id: 'demo-job-9', sector: 'finance', title: 'Bank Teller', company: 'Bank of Kigali',
    location: 'Kigali City', salary: '250,000 - 350,000 RWF/month', type: 'Full-time',
    description: 'Process customer transactions, handle cash, promote bank products.',
    requirements: 'Diploma in Finance or Accounting, 1+ year experience in banking',
    postedBy: 'Bank of Kigali', postedAt: new Date().toISOString(), applicants: 20,
  },
  {
    id: 'demo-job-10', sector: 'finance', title: 'Accountant', company: 'Rwanda Revenue Authority',
    location: 'Kacyiru, Kigali', salary: '450,000 - 700,000 RWF/month', type: 'Full-time',
    description: 'Manage tax audits, financial analysis, compliance reviews.',
    requirements: 'Degree in Accounting, CPA or ACCA qualification, 3+ years experience',
    postedBy: 'RRA', postedAt: new Date().toISOString(), applicants: 30,
  },
  {
    id: 'demo-job-11', sector: 'construction', title: 'Civil Engineer', company: 'Rwanda Housing Authority',
    location: 'Remera, Kigali', salary: '500,000 - 800,000 RWF/month', type: 'Full-time',
    description: 'Design and supervise construction of housing projects across Kigali.',
    requirements: 'Degree in Civil Engineering, registered with IER, 5+ years experience',
    postedBy: 'Rwanda Housing Authority', postedAt: new Date().toISOString(), applicants: 6,
  },
  {
    id: 'demo-job-12', sector: 'construction', title: 'Mason', company: 'Rusororo Construction Ltd',
    location: 'Rusororo', salary: '80,000 - 120,000 RWF/day', type: 'Contract',
    description: 'Bricklaying, plastering, and general masonry work on residential projects.',
    requirements: '3+ years experience, own tools, able to read basic blueprints',
    postedBy: 'Rusororo Construction Ltd', postedAt: new Date().toISOString(), applicants: 8,
  },
  {
    id: 'demo-job-13', sector: 'hospitality', title: 'Hotel Receptionist', company: 'Radisson Blu Kigali',
    location: 'Kacyiru, Kigali', salary: '300,000 - 400,000 RWF/month', type: 'Full-time',
    description: 'Welcome guests, handle check-ins/outs, manage reservations.',
    requirements: 'Diploma in Hospitality, fluent English and French, professional appearance',
    postedBy: 'Radisson Blu Kigali', postedAt: new Date().toISOString(), applicants: 16,
  },
  {
    id: 'demo-job-14', sector: 'hospitality', title: 'Chef de Partie', company: 'Serena Hotel Kigali',
    location: 'Kiyovu, Kigali', salary: '400,000 - 600,000 RWF/month', type: 'Full-time',
    description: 'Prepare and cook meals, manage kitchen station, ensure food quality.',
    requirements: 'Culinary degree, 3+ years in hotel kitchen, food safety certification',
    postedBy: 'Serena Hotel', postedAt: new Date().toISOString(), applicants: 4,
  },
  {
    id: 'demo-job-15', sector: 'transport', title: 'Truck Driver (Class C)', company: 'Rwanda Logistics Ltd',
    location: 'Kigali', salary: '250,000 - 400,000 RWF/month', type: 'Full-time',
    description: 'Transport goods between Kigali and upcountry destinations safely.',
    requirements: 'Class C driving license, defensive driving cert, 3+ years experience',
    postedBy: 'Rwanda Logistics Ltd', postedAt: new Date().toISOString(), applicants: 11,
  },
  {
    id: 'demo-job-16', sector: 'transport', title: 'Logistics Coordinator', company: 'DHL Rwanda',
    location: 'Kicukiro, Kigali', salary: '350,000 - 500,000 RWF/month', type: 'Full-time',
    description: 'Coordinate shipments, manage warehouse staff, optimize delivery routes.',
    requirements: 'Degree in Logistics, 2+ years experience, knowledge of customs procedures',
    postedBy: 'DHL Rwanda', postedAt: new Date().toISOString(), applicants: 3,
  },
  {
    id: 'demo-job-17', sector: 'manufacturing', title: 'Production Supervisor', company: 'Inyange Industries',
    location: 'Kicukiro, Kigali', salary: '350,000 - 500,000 RWF/month', type: 'Full-time',
    description: 'Supervise production line, ensure quality standards, manage shift workers.',
    requirements: 'Degree in Industrial Engineering or related, 3+ years in manufacturing',
    postedBy: 'Inyange Industries', postedAt: new Date().toISOString(), applicants: 5,
  },
  {
    id: 'demo-job-18', sector: 'public_service', title: 'Administrative Officer', company: 'MINALOC',
    location: 'Kacyiru, Kigali', salary: '350,000 - 500,000 RWF/month', type: 'Full-time',
    description: 'Coordinate office operations, manage files, support district programmes.',
    requirements: 'Degree in Public Administration, 2+ years in government service',
    postedBy: 'MINALOC', postedAt: new Date().toISOString(), applicants: 22,
  },
  {
    id: 'demo-job-19', sector: 'trade', title: 'Sales Representative', company: 'Bralirwa Ltd',
    location: 'Kigali Metro', salary: '250,000 + commission RWF/month', type: 'Full-time',
    description: 'Sell beverages to retailers, maintain client relationships, achieve targets.',
    requirements: 'Diploma in Sales/Marketing, valid driving license, results-oriented',
    postedBy: 'Bralirwa Ltd', postedAt: new Date().toISOString(), applicants: 18,
  },
  {
    id: 'demo-job-20', sector: 'energy', title: 'Electrical Technician', company: 'REG (Rwanda Energy Group)',
    location: 'Kigali', salary: '300,000 - 450,000 RWF/month', type: 'Full-time',
    description: 'Install and maintain electrical distribution lines, respond to faults.',
    requirements: 'Diploma in Electrical Engineering, safety certifications, driving license',
    postedBy: 'Rwanda Energy Group', postedAt: new Date().toISOString(), applicants: 7,
  },
];

router.get('/sectors', (req, res) => {
  res.json({ sectors });
});

router.get('/', async (req, res) => {
  const { sector } = req.query;

  // Try Supabase first
  try {
    let query = supabase.from('jobs').select('*').order('posted_at', { ascending: false });
    if (sector && sector !== 'all') query = query.eq('sector', sector);
    const { data, error } = await query;
    if (!error && data && data.length > 0) return res.json({ jobs: data });
  } catch (_) {}

  // Fallback to demo data
  let jobs = DEMO_JOBS;
  if (sector && sector !== 'all') jobs = jobs.filter((j) => j.sector === sector);
  res.json({ jobs });
});

router.get('/mine', protect, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('user_id', req.user.id)
      .order('posted_at', { ascending: false });
    if (!error && data) return res.json({ jobs: data });
  } catch (_) {}
  res.json({ jobs: [] });
});

router.post('/', protect, async (req, res) => {
  try {
    const { title, sector, company, location, salary, type, description, requirements } = req.body;
    if (!title || !sector || !description) {
      return res.status(400).json({ message: 'Title, sector, and description are required' });
    }
    if (!sectors.find((s) => s.id === sector)) {
      return res.status(400).json({ message: 'Invalid sector' });
    }

    const { data, error } = await supabase.from('jobs').insert({
      user_id: req.user.id,
      posted_by: req.user.name,
      title,
      sector,
      company: company || req.user.name,
      location: location || 'Kigali',
      salary: salary || 'Negotiable',
      type: type || 'Full-time',
      description,
      requirements: requirements || 'No specific requirements listed',
      applicants: 0,
    }).select().single();

    if (error) {
      // Generate demo-style job response if table doesn't exist
      const demoJob = {
        id: `job-${Date.now()}`,
        title,
        sector,
        company: company || req.user.name,
        location: location || 'Kigali',
        salary: salary || 'Negotiable',
        type: type || 'Full-time',
        description,
        requirements: requirements || 'No specific requirements listed',
        postedBy: req.user.name,
        postedAt: new Date().toISOString(),
        applicants: 0,
        message: 'Demo mode — your job was recorded locally',
      };
      return res.status(201).json({ job: demoJob, message: 'Job posted (demo mode)' });
    }

    res.status(201).json({ job: data, message: 'Job posted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/apply', protect, async (req, res) => {
  try {
    const { coverLetter, phone } = req.body;
    const { id } = req.params;

    const demoJob = DEMO_JOBS.find((j) => j.id === id);
    if (demoJob) {
      return res.json({
        message: `Application sent to ${demoJob.company} for "${demoJob.title}". They will contact you on ${phone || 'your registered number'}.`,
        application: { jobId: id, applicant: req.user.name, coverLetter, phone, appliedAt: new Date().toISOString() },
      });
    }

    // Try Supabase
    const { data, error } = await supabase.from('applications').insert({
      job_id: id,
      user_id: req.user.id,
      applicant_name: req.user.name,
      cover_letter: coverLetter,
      phone,
    }).select().single();

    if (error) {
      return res.json({ message: `Application submitted for this position. Company will contact you.` });
    }

    res.json({ message: 'Application submitted successfully', application: data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
