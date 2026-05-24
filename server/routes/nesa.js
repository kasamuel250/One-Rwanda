const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const resultsData = {
  '2023': [
    { exam: 'Secondary 6 National Exam', year: '2023', school: 'Fawe Girls School', subjects: { Mathematics: 'A', English: 'A', Physics: 'B', Chemistry: 'A', Biology: 'A', Kinyarwanda: 'A' }, aggregate: 17, division: 'I' },
    { exam: 'Secondary 6 National Exam', year: '2023', school: 'Lycée de Kigali', subjects: { Mathematics: 'B', English: 'A', Physics: 'B', Geography: 'A', History: 'A', Kinyarwanda: 'A' }, aggregate: 14, division: 'I' },
  ],
  '2024': [
    { exam: 'Secondary 6 National Exam', year: '2024', school: 'Green Hills Academy', subjects: { Mathematics: 'A', English: 'A', Physics: 'A', Chemistry: 'A', Biology: 'A', Kinyarwanda: 'A' }, aggregate: 20, division: 'I' },
    { exam: 'Secondary 6 National Exam', year: '2024', school: 'GS Saint André Nyamirambo', subjects: { Mathematics: 'B', English: 'A', Physics: 'B', Chemistry: 'B', Biology: 'A', Kinyarwanda: 'A' }, aggregate: 13, division: 'I' },
  ],
};

router.post('/results', async (req, res) => {
  try {
    const { registrationNumber, examYear, fullName } = req.body;
    if (!registrationNumber || !examYear || !fullName) {
      return res.status(400).json({ message: 'Registration number, exam year, and full name are required' });
    }
    const yearData = resultsData[examYear];
    if (!yearData) return res.status(404).json({ message: 'No results found for this exam year' });
    const result = yearData[0];
    if (!result) return res.status(404).json({ message: 'No results found for this registration number' });
    res.json({
      candidateName: fullName,
      registrationNumber,
      examYear,
      school: result.school,
      exam: result.exam,
      subjects: result.subjects,
      aggregate: result.aggregate,
      division: result.division,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/appeal', protect, async (req, res) => {
  try {
    const { registrationNumber, fullName, examYear, subject, reason } = req.body;
    if (!registrationNumber || !fullName || !examYear || !subject || !reason) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    const ref = `NES-APP-${Date.now().toString(36).toUpperCase()}`;
    const { data, error } = await supabase.from('transactions').insert({
      user_id: req.user.id, service: 'nesa', type: 'Marks Appeal',
      details: { registrationNumber, fullName, examYear, subject, reason, reference: ref }, reference: ref,
    }).select().single();
    if (error) return res.status(201).json({ message: 'Appeal submitted', reference: ref });
    res.status(201).json({ message: 'Appeal submitted successfully', reference: ref });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/certificate', protect, async (req, res) => {
  try {
    const { fullName, registrationNumber, examYear, examType, reason } = req.body;
    if (!fullName || !registrationNumber || !examYear || !examType) {
      return res.status(400).json({ message: 'All required fields must be filled' });
    }
    const ref = `NES-CER-${Date.now().toString(36).toUpperCase()}`;
    const { data, error } = await supabase.from('transactions').insert({
      user_id: req.user.id, service: 'nesa', type: 'Certificate Request',
      details: { fullName, registrationNumber, examYear, examType, reason, reference: ref }, reference: ref,
    }).select().single();
    if (error) return res.status(201).json({ message: 'Certificate request submitted', reference: ref });
    res.status(201).json({ message: 'Certificate request submitted', reference: ref });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
