const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const advocates = [
  { id: 'adv-1', name: 'Me. Jean Baptiste Mugabo', specialization: 'Criminal Law', experience: 18, location: 'Kacyiru, Kigali', phone: '+250 788 500 100', email: 'jmugabo@rwandalaw.rw', image: '', bio: 'Senior advocate specializing in criminal defence with over 18 years of experience in Rwandan courts.', rating: 4.8, cases_won: 142, consultation_fee: 50000 },
  { id: 'adv-2', name: 'Me. Alice Uwimana', specialization: 'Family Law', experience: 12, location: 'Kicukiro, Kigali', phone: '+250 788 500 200', email: 'auwimana@rwandalaw.rw', image: '', bio: 'Expert in family law, divorce, child custody, and inheritance disputes. Compassionate and thorough.', rating: 4.9, cases_won: 89, consultation_fee: 35000 },
  { id: 'adv-3', name: 'Me. David Habimana', specialization: 'Civil Law', experience: 15, location: 'Nyarutarama, Kigali', phone: '+250 788 500 300', email: 'dhabimana@rwandalaw.rw', image: '', bio: 'Civil litigation specialist handling contract disputes, property cases, and business law matters.', rating: 4.7, cases_won: 115, consultation_fee: 45000 },
  { id: 'adv-4', name: 'Me. Grace Mukamana', specialization: 'Land & Property', experience: 10, location: 'Remera, Kigali', phone: '+250 788 500 400', email: 'gmukamana@rwandalaw.rw', image: '', bio: 'Land law expert specializing in property disputes, land title issues, and real estate transactions.', rating: 4.6, cases_won: 73, consultation_fee: 30000 },
  { id: 'adv-5', name: 'Me. Patrick Niyonzima', specialization: 'Corporate Law', experience: 20, location: 'Kacyiru, Kigali', phone: '+250 788 500 500', email: 'pniyonzima@rwandalaw.rw', image: '', bio: 'Corporate lawyer advising businesses on contracts, compliance, mergers, and commercial litigation.', rating: 4.9, cases_won: 168, consultation_fee: 80000 },
  { id: 'adv-6', name: 'Me. Chantal Nyiraneza', specialization: 'Human Rights', experience: 14, location: 'Kacyiru, Kigali', phone: '+250 788 500 600', email: 'cnyiraneza@rwandalaw.rw', image: '', bio: 'Human rights advocate fighting for justice, with experience in international and constitutional law.', rating: 4.8, cases_won: 97, consultation_fee: 40000 },
  { id: 'adv-7', name: 'Me. Emmanuel Rukundo', specialization: 'Labour Law', experience: 9, location: 'Kicukiro, Kigali', phone: '+250 788 500 700', email: 'erukundo@rwandalaw.rw', image: '', bio: 'Employment and labour law specialist handling workplace disputes, contracts, and termination cases.', rating: 4.5, cases_won: 61, consultation_fee: 25000 },
  { id: 'adv-8', name: 'Me. Francine Uwase', specialization: 'Tax Law', experience: 11, location: 'Nyarutarama, Kigali', phone: '+250 788 500 800', email: 'fuwase@rwandalaw.rw', image: '', bio: 'Tax law expert assisting businesses and individuals with tax compliance, disputes, and planning.', rating: 4.6, cases_won: 84, consultation_fee: 55000 },
  { id: 'adv-9', name: 'Me. Olivier Nsengimana', specialization: 'Criminal Law', experience: 7, location: 'Huye', phone: '+250 788 500 900', email: 'onsengimana@rwandalaw.rw', image: '', bio: 'Dedicated criminal defence lawyer based in Huye, serving the Southern Province courts.', rating: 4.4, cases_won: 52, consultation_fee: 20000 },
  { id: 'adv-10', name: 'Me. Esther Nyiranziza', specialization: 'Family Law', experience: 8, location: 'Musanze', phone: '+250 788 501 000', email: 'enyiranziza@rwandalaw.rw', image: '', bio: 'Family law advocate serving the Northern Province, specializing in mediation and dispute resolution.', rating: 4.5, cases_won: 58, consultation_fee: 20000 },
];

const specializations = [...new Set(advocates.map(a => a.specialization))].sort();

router.get('/advocates', (req, res) => {
  const { specialization } = req.query;
  let filtered = advocates;
  if (specialization) filtered = filtered.filter(a => a.specialization === specialization);
  res.json({ advocates: filtered, specializations });
});

router.post('/book', protect, async (req, res) => {
  try {
    const { advocateId, consultationDate, consultationTime, description } = req.body;
    if (!advocateId || !consultationDate || !consultationTime) {
      return res.status(400).json({ message: 'Advocate, date, and time are required' });
    }
    const advocate = advocates.find(a => a.id === advocateId);
    if (!advocate) return res.status(404).json({ message: 'Advocate not found' });
    const ref = `LEG-${Date.now().toString(36).toUpperCase()}`;
    const { data, error } = await supabase.from('transactions').insert({
      user_id: req.user.id, service: 'legal', type: 'Legal Consultation Booking',
      amount: advocate.consultation_fee,
      details: { advocateId, advocateName: advocate.name, specialization: advocate.specialization, consultationDate, consultationTime, description, reference: ref, consultationFee: advocate.consultation_fee },
      reference: ref,
    }).select().single();
    if (error) return res.status(201).json({ message: 'Consultation booked', bookingRef: ref, advocate: advocate.name, fee: advocate.consultation_fee });
    res.status(201).json({ message: 'Consultation booked', bookingRef: ref, advocate: advocate.name, fee: advocate.consultation_fee });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/submit-case', protect, async (req, res) => {
  try {
    const { caseType, description, urgency, location } = req.body;
    if (!caseType || !description) {
      return res.status(400).json({ message: 'Case type and description are required' });
    }
    const ref = `LEG-CASE-${Date.now().toString(36).toUpperCase()}`;
    const { data, error } = await supabase.from('transactions').insert({
      user_id: req.user.id, service: 'legal', type: 'Case Submission',
      details: { caseType, description, urgency, location, reference: ref }, reference: ref,
    }).select().single();
    if (error) return res.status(201).json({ message: 'Case submitted. An advocate will review it.', reference: ref });
    res.status(201).json({ message: 'Case submitted. An advocate will review it.', reference: ref });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
