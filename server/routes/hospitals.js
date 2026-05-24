const express = require('express');
const supabase = require('../supabase');
const router = express.Router();

const FALLBACK_HOSPITALS = [
  { id: 'h1', name: 'CHUK - Centre Hospitalier Universitaire de Kigali', location: 'Kigali', district: 'Nyarugenge', province: 'Kigali City', type: 'Referral', phone: '0788304321', image: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?q=80&w=600&auto=format&fit=crop', specialties: ['General', 'Emergency', 'Surgery', 'Pediatrics', 'Maternity'] },
  { id: 'h2', name: 'King Faisal Hospital', location: 'Kacyiru', district: 'Gasabo', province: 'Kigali City', type: 'Private Referral', phone: '0788312000', image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?q=80&w=600&auto=format&fit=crop', specialties: ['Cardiology', 'Oncology', 'Surgery', 'Neurosurgery', 'Dialysis'] },
  { id: 'h3', name: 'Rwanda Military Hospital', location: 'Kanombe', district: 'Kicukiro', province: 'Kigali City', type: 'Referral', phone: '0788304000', image: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?q=80&w=600&auto=format&fit=crop', specialties: ['Orthopedics', 'Emergency', 'Surgery', 'Internal Medicine'] },
  { id: 'h4', name: 'Ruhengeri Hospital', location: 'Ruhengeri', district: 'Musanze', province: 'Northern', type: 'Provincial', phone: '0788303456', image: 'https://images.unsplash.com/photo-1587351021759-3772687fe598?q=80&w=600&auto=format&fit=crop', specialties: ['General', 'Maternity', 'Pediatrics', 'Emergency'] },
  { id: 'h5', name: 'Butare University Hospital', location: 'Butare', district: 'Huye', province: 'Southern', type: 'Teaching', phone: '0788304567', image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?q=80&w=600&auto=format&fit=crop', specialties: ['General', 'Internal Medicine', 'Surgery', 'Pediatrics', 'Dermatology'] },
  { id: 'h6', name: 'Kibungo Hospital', location: 'Kibungo', district: 'Ngoma', province: 'Eastern', type: 'Provincial', phone: '0788305678', image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?q=80&w=600&auto=format&fit=crop', specialties: ['General', 'Maternity', 'Emergency'] },
  { id: 'h7', name: 'Gisenyi Hospital', location: 'Gisenyi', district: 'Rubavu', province: 'Western', type: 'Provincial', phone: '0788306789', image: 'https://images.unsplash.com/photo-1551076805-e1869033e561?q=80&w=600&auto=format&fit=crop', specialties: ['General', 'Pediatrics', 'Maternity', 'Emergency'] },
  { id: 'h8', name: 'Kabgayi Hospital', location: 'Kabgayi', district: 'Muhanga', province: 'Southern', type: 'District', phone: '0788307890', image: 'https://images.unsplash.com/photo-1519494140681-8b17d830c3ff?q=80&w=600&auto=format&fit=crop', specialties: ['General', 'Maternity', 'Pediatrics'] },
  { id: 'h9', name: 'Nyagatare Hospital', location: 'Nyagatare', district: 'Nyagatare', province: 'Eastern', type: 'District', phone: '0788308901', image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?q=80&w=600&auto=format&fit=crop', specialties: ['General', 'Emergency', 'Maternity'] },
  { id: 'h10', name: 'Kibuye Hospital', location: 'Kibuye', district: 'Karongi', province: 'Western', type: 'District', phone: '0788309012', image: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?q=80&w=600&auto=format&fit=crop', specialties: ['General', 'Pediatrics'] },
];

router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase.from('hospitals').select('*').order('name');
    if (error || !data || data.length === 0) return res.json(FALLBACK_HOSPITALS);
    res.json(data);
  } catch (_) {
    res.json(FALLBACK_HOSPITALS);
  }
});

router.post('/appointments', async (req, res) => {
  try {
    const { patient_id, patient_name, patient_email, patient_phone, hospital_id, hospital_name, doctor_id, doctor_name, date, time, reason } = req.body;
    if (!patient_name || !hospital_id || !date) return res.status(400).json({ message: 'Patient name, hospital, and date required' });
    const { data, error } = await supabase.from('hospital_appointments').insert({
      patient_id, patient_name, patient_email, patient_phone, hospital_id, hospital_name, doctor_id, doctor_name, date, time, reason, status: 'pending'
    }).select().single();
    if (error) return res.status(500).json({ message: error.message });
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/appointments/:hospitalId', async (req, res) => {
  try {
    const { data, error } = await supabase.from('hospital_appointments').select('*').eq('hospital_id', req.params.hospitalId).order('date', { ascending: false });
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/my-appointments/:userId', async (req, res) => {
  try {
    const { data, error } = await supabase.from('hospital_appointments').select('*').eq('patient_id', req.params.userId).order('date', { ascending: false });
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/doctor-appointments/:doctorId', async (req, res) => {
  try {
    const { data, error } = await supabase.from('hospital_appointments').select('*').eq('doctor_id', req.params.doctorId).order('date', { ascending: false });
    if (error) return res.status(500).json({ message: error.message });
    res.json(data || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/appointments/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const { data, error } = await supabase.from('hospital_appointments').update({ status }).eq('id', req.params.id).select().single();
    if (error) return res.status(500).json({ message: error.message });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
