const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const BOOKS_DIR = path.resolve(__dirname, '..', '..', 'client', 'public', 'books');
const PASTPAPERS_DIR = path.resolve(__dirname, '..', '..', 'client', 'public', 'pastpapers');

const GRADE_PATTERN = /\b(P[56]|S[1-68])\b/i;

const PASTPAPER_GRADE_RULES = [
  { test: /_P6_/i, grade: 'P6' },
  { test: /_Primary/i, grade: 'P6' },
  { test: /_S3_/i, grade: 'S3' },
  { test: /_O_L/i, grade: 'S4' },
  { test: [/^202[45]_[A-Z].*_III_/i, /_III_Alternative/i], grade: 'S6' },
  { test: /_II_/i, grade: 'S6' },
];

function extractPastPaperGrade(filename) {
  for (const rule of PASTPAPER_GRADE_RULES) {
    const tests = Array.isArray(rule.test) ? rule.test : [rule.test];
    if (tests.some((t) => t.test(filename))) return rule.grade;
  }
  return null;
}

function extractYear(filename) {
  const range = filename.match(/^(\d{4})-(\d{4})/);
  if (range) return range[2];
  const single = filename.match(/^(\d{4})/);
  return single ? single[1] : '2024';
}

const SUBJECT_DESCRIPTIONS = {
  Mathematics: {
    P5: 'Covers addition, subtraction, multiplication, division, fractions, shapes, and basic measurement for Primary 5.',
    P6: 'Advanced arithmetic, decimals, percentages, geometry, and introductory algebra for Primary 6.',
    S1: 'Introduces algebra, linear equations, number sets, ratios, proportions, and basic geometry for Senior 1.',
    S2: 'Explores quadratic expressions, simultaneous equations, trigonometry, and coordinate geometry for S2.',
    S3: 'Covers set theory, logarithms, sequences, series, matrices, and probability for Senior 3.',
    S4: 'Examines functions, calculus foundations, statistics, vectors, and complex numbers for Senior 4.',
    S5: 'Delves into differentiation, integration, probability distributions, and advanced trigonometry for S5.',
    S6: 'Advanced calculus, differential equations, linear algebra, and mathematical modeling for Senior 6.',
    default: 'Comprehensive mathematics curriculum covering number theory, algebra, geometry, and problem-solving skills.',
  },
  English: {
    S1: 'Builds foundational English skills in grammar, reading comprehension, vocabulary, and basic composition for S1.',
    S2: 'Develops reading, writing, speaking, and listening skills with expanded grammar and vocabulary for S2.',
    S3: 'Enhances literary analysis, essay writing, critical thinking, and advanced language skills for Senior 3.',
    S4: 'Focuses on academic writing, literature analysis, research skills, and advanced communication for S4.',
    S6: 'Advanced English language and literature preparation for national examinations and higher education.',
    default: 'Comprehensive English curriculum covering grammar, literature, composition, and communication skills.',
  },
  Kinyarwanda: {
    S1: 'Itegeko ry\'ikinyarwanda, ubuvanganzo, imbonerahamwe y\'ikinyarwanda, n\'ubuhanga bwo kwandika ku banyeshuri b\' S1.',
    S2: 'Ubuvanganzo bw\'ikinyarwanda, imvugo n\'imyandikire, n\'isomwa ry\'ibitabo by\'ubuvanganzo ku banyeshuri b\' S2.',
    S3: 'Indimi nyarwanda, ubusobanuro bw\'inkomoko y\'amagambo, n\'ubuhanga bwo gusesengura ibinyabuvanganzo by\' S3.',
    S4: 'Igisobanuro cy\'ikinyarwanda, ubuvanganzo bw\'akabango, n\'imyandikire y\'inkuru ndende ku banyeshuri b\' S4.',
    P5: 'Ishami rya 5 rica indimi: gusoma, kwandika, no kuvuga mu Kinyarwanda nyarwanda.',
    P6: 'Ishami rya 6: ubuhanga bwo gusoma no kwandika, ubuvanganzo bw\'abana, n\'ikoreshwa ry\'ikinyarwanda.',
    default: 'Ubuvanganzo n\'ubumenyi bw\'ikinyarwanda ku banyeshuri bo mu mashuri yisumbuye n\'abanza.',
  },
  Physics: {
    S1: 'Introduces matter, forces, energy, simple machines, and basic measurement concepts for Senior 1.',
    S3: 'Explores mechanics, waves, sound, light, electricity, and magnetism fundamentals for Senior 3.',
    S4: 'Covers kinematics, dynamics, energy transformations, thermal physics, and wave properties for S4.',
    S5: 'Examines electromagnetism, quantum physics, nuclear physics, and advanced mechanics for S5.',
    default: 'Comprehensive physics covering mechanics, waves, electricity, magnetism, and modern physics concepts.',
  },
  Chemistry: {
    S1: 'Introduces matter, elements, compounds, mixtures, and basic laboratory techniques for Senior 1.',
    S2: 'Covers atomic structure, the periodic table, chemical bonding, and simple chemical reactions for S2.',
    S3: 'Explores mole concept, stoichiometry, acids, bases, salts, and chemical equations for Senior 3.',
    S4: 'Delves into organic chemistry, thermodynamics, reaction rates, and equilibrium for Senior 4.',
    S5: 'Advanced topics in analytical chemistry, electrochemistry, and industrial chemistry for S5.',
    default: 'Comprehensive chemistry covering atomic theory, bonding, reactions, and laboratory practices.',
  },
  Biology: {
    S2: 'Introduces cell biology, classification of living things, plant and animal nutrition for Senior 2.',
    S3: 'Covers genetics, evolution, respiration, excretion, and transport systems in organisms for S3.',
    S4: 'Explores ecology, reproduction, growth and development, and coordination in living things for S4.',
    default: 'Comprehensive biology covering cell structure, genetics, ecology, physiology, and evolution.',
  },
  History: {
    S1: 'Explores early human societies, ancient civilizations, and the origins of the Rwandan nation for S1.',
    S2: 'Covers pre-colonial Rwanda, the colonial period, independence movements, and nation building for S2.',
    S3: 'Examines African history, pan-Africanism, world wars, and modern global developments for S3.',
    default: 'Comprehensive history covering Rwandan heritage, African civilizations, and world history.',
  },
  Geography: {
    S1: 'Introduces physical geography, map reading, weather, climate, and Rwanda\'s landscape for S1.',
    S3: 'Explores population studies, settlement patterns, economic activities, and environmental conservation for S3.',
    default: 'Comprehensive geography covering physical, human, and economic geography with focus on Rwanda.',
  },
  ICT: {
    S1: 'Introduces computer fundamentals, basic software applications, keyboarding, and digital literacy for S1.',
    default: 'Comprehensive ICT curriculum covering computer science, programming, and digital skills.',
  },
  Entrepreneurship: {
    S1: 'Introduces business concepts, entrepreneurship mindset, saving culture, and basic financial literacy for S1.',
    S2: 'Covers business planning, marketing basics, production processes, and financial management for S2.',
    default: 'Comprehensive entrepreneurship covering business creation, financial management, and economic growth.',
  },
  French: {
    S1: 'Initiation au français: vocabulaire de base, grammaire simple, salutations, et expressions courantes pour S1.',
    default: 'Cours de français complet couvrant la grammaire, le vocabulaire, la lecture et la composition.',
  },
  Science: {
    P5: 'Covers the scientific method, living and non-living things, energy, materials, and basic technology for P5.',
    P6: 'Explores advanced science concepts including electricity, simple machines, ecosystems, and health for P6.',
    default: 'Comprehensive science integrating biology, chemistry, physics, and technology fundamentals.',
  },
  'Social Studies': {
    P6: 'Covers Rwandan culture, governance, geography, history, and civic education for Primary 6.',
    default: 'Comprehensive social studies covering society, culture, governance, and civic responsibility.',
  },
  Art: {
    P5: 'Develops creative expression through drawing, painting, modeling, and traditional Rwandan crafts for P5.',
    default: 'Creative arts curriculum covering visual arts, music, dance, and cultural expression.',
  },
  default: {
    default: 'Official REB educational resource with comprehensive curriculum content for Rwandan schools.',
  },
};

const SUBJECT_KEYWORDS = [
  { keywords: ['mathematics', 'math', 'core math'], subject: 'Mathematics' },
  { keywords: ['english', 'literature in english'], subject: 'English' },
  { keywords: ['kinyarwanda', 'ikinyarwanda', 'kinya'], subject: 'Kinyarwanda' },
  { keywords: ['physics'], subject: 'Physics' },
  { keywords: ['chemistry'], subject: 'Chemistry' },
  { keywords: ['biology'], subject: 'Biology' },
  { keywords: ['history', 'citizenship', 'history and citizenship', 'history  and citizenship'], subject: 'History' },
  { keywords: ['geography', 'human and economic geography', 'physical geography'], subject: 'Geography' },
  { keywords: ['ict', 'computer science', 'computer'], subject: 'ICT' },
  { keywords: ['entrepreneurship', 'entreprenuership'], subject: 'Entrepreneurship' },
  { keywords: ['french'], subject: 'French' },
  { keywords: ['set', 'science and elementary technology', 'science'], subject: 'Science' },
  { keywords: ['sst', 'social studies', 'social   religious studies'], subject: 'Social Studies' },
  { keywords: ['creative arts'], subject: 'Art' },
];

const TYPE_KEYWORDS = [
  { keywords: ['sb', 'student book', 'student\'s book', 'student'], type: 'Textbook', category: 'textbook' },
  { keywords: ['pb', 'pupil book', 'pupil\'s book', 'pupil'], type: 'Textbook', category: 'textbook' },
  { keywords: ['tg', 'teacher guide', 'teacher\'s guide'], type: 'Teacher Guide', category: 'textbook' },
];

const SUBJECTS = ['All', 'Mathematics', 'English', 'Kinyarwanda', 'Physics', 'Chemistry', 'Biology', 'History', 'Geography', 'ICT', 'Computer Science', 'Entrepreneurship', 'French', 'Science', 'Social Studies', 'Art'];
const GRADES = ['All', 'P5', 'P6', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
const YEARS = ['All', '2024', '2023', '2022'];
const CATEGORIES = ['all', 'textbook', 'past-paper', 'elearning'];

function extractSubject(filename) {
  const lower = filename.toLowerCase();
  for (const entry of SUBJECT_KEYWORDS) {
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) return entry.subject;
    }
  }
  return 'General';
}

function extractGrade(filename) {
  const match = filename.match(GRADE_PATTERN);
  if (match) return match[1].toUpperCase();
  return null;
}

function extractType(filename) {
  const lower = filename.toLowerCase();
  for (const entry of TYPE_KEYWORDS) {
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) return { type: entry.type, category: entry.category };
    }
  }
  return { type: 'Textbook', category: 'textbook' };
}

function getFileId(filename) {
  return filename.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase().replace(/_+/g, '_').replace(/^_|_$/g, '');
}

function loadBooks() {
  if (!fs.existsSync(BOOKS_DIR)) {
    console.warn(`[REB] Books directory not found: ${BOOKS_DIR}`);
    return [];
  }
  return fs.readdirSync(BOOKS_DIR)
    .filter((f) => f.toLowerCase().endsWith('.pdf'))
    .sort()
    .map((filename, index) => {
      const nameWithoutExt = filename.replace(/\.pdf$/i, '');
      const subject = extractSubject(filename);
      const grade = extractGrade(filename) || 'S1';
      const { type, category } = extractType(filename);
      const filePath = path.join(BOOKS_DIR, filename);
      const stat = fs.statSync(filePath);

      let title = nameWithoutExt
        .replace(/\s*\(\d+\)/g, '')
        .replace(/[-_]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const subjDescs = SUBJECT_DESCRIPTIONS[subject] || SUBJECT_DESCRIPTIONS.default;
      const description = subjDescs[grade] || subjDescs.default || SUBJECT_DESCRIPTIONS.default.default;

      return {
        id: `book_${getFileId(filename)}`,
        title: `${subject} ${type} — ${grade}`,
        subject,
        grade,
        year: '2024',
        type,
        category,
        fileUrl: `/books/${filename}`,
        pages: Math.max(1, Math.round(stat.size / 30000)),
        description,
        language: subject === 'Kinyarwanda' || subject === 'French' ? subject : 'English',
        filename,
        fileSize: stat.size,
      };
    });
}

function loadPastPapers() {
  if (!fs.existsSync(PASTPAPERS_DIR)) {
    console.warn(`[REB] Pastpapers directory not found: ${PASTPAPERS_DIR}`);
    return [];
  }
  return fs.readdirSync(PASTPAPERS_DIR)
    .filter((f) => f.toLowerCase().endsWith('.pdf'))
    .sort()
    .map((filename) => {
      const subject = extractSubject(filename);
      const grade = extractPastPaperGrade(filename) || 'S6';
      const year = extractYear(filename);
      const filePath = path.join(PASTPAPERS_DIR, filename);
      const stat = fs.statSync(filePath);

      const yearLabel = year === '2025' ? '2025' : year;
      const longYear = parseInt(year) || 2024;

      return {
        id: `pastpaper_${getFileId(filename)}`,
        title: `${subject} National Exam — ${yearLabel}`,
        subject,
        grade,
        year: String(longYear),
        type: 'Past Paper',
        category: 'past-paper',
        fileUrl: `/pastpapers/${filename}`,
        pages: Math.max(1, Math.round(stat.size / 25000)),
        description: `National examination past paper for ${subject} (${grade}) — ${yearLabel}. Ideal for revision, exam practice, and understanding assessment patterns.`,
        language: subject === 'Kinyarwanda' || subject === 'French' ? subject : 'English',
        filename,
        fileSize: stat.size,
      };
    });
}

let resourcesCache = null;
let cacheTime = 0;
const CACHE_TTL = 60000;

function getAllResources() {
  const now = Date.now();
  if (!resourcesCache || now - cacheTime > CACHE_TTL) {
    resourcesCache = [...loadBooks(), ...loadPastPapers()];
    cacheTime = now;
  }
  return resourcesCache;
}

router.get('/resources', (req, res) => {
  try {
    let results = [...getAllResources()];
    const { search, subject, grade, year, category } = req.query;
    if (search) {
      const q = search.toLowerCase();
      results = results.filter((r) => r.title.toLowerCase().includes(q) || r.subject.toLowerCase().includes(q) || r.description.toLowerCase().includes(q));
    }
    if (subject && subject !== 'All') results = results.filter((r) => r.subject === subject);
    if (grade && grade !== 'All') results = results.filter((r) => r.grade === grade);
    if (year && year !== 'All') results = results.filter((r) => r.year === year);
    if (category && category !== 'all') results = results.filter((r) => r.category === category);
    res.json({ resources: results, subjects: SUBJECTS, grades: GRADES, years: YEARS, categories: CATEGORIES });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/download/:id', (req, res) => {
  const { id } = req.params;
  const resource = getAllResources().find((r) => r.id === id);
  if (!resource) {
    return res.status(404).json({ message: 'Resource not found' });
  }
  const parentDir = id.startsWith('pastpaper_') ? PASTPAPERS_DIR : BOOKS_DIR;
  const filePath = path.join(parentDir, resource.filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'File not found on disk' });
  }
  res.download(filePath, resource.filename);
});

router.get('/preview/:id', (req, res) => {
  const { id } = req.params;
  const resource = getAllResources().find((r) => r.id === id);
  if (!resource) {
    return res.status(404).json({ message: 'Resource not found' });
  }
  const parentDir = id.startsWith('pastpaper_') ? PASTPAPERS_DIR : BOOKS_DIR;
  const filePath = path.join(parentDir, resource.filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'File not found on disk' });
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${resource.filename}"`);
  res.sendFile(filePath);
});

module.exports = router;
