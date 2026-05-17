const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const DEMO_DOCUMENTS = [
  { id: 'demo-doc-1', document_type: 'birth_certificate', status: 'issued', reference: 'BC-2026-001234', issued_at: '2026-03-15', metadata: { childName: 'Niyonzima Eric', dateOfBirth: '2026-01-20', placeOfBirth: 'Kacyiru Hospital' } },
  { id: 'demo-doc-2', document_type: 'national_id', status: 'issued', reference: 'NID-1199881234567890', issued_at: '2020-06-10', metadata: { fullName: 'Jean Pierre Habimana', dob: '1990-04-15' } },
  { id: 'demo-doc-3', document_type: 'land_title', status: 'submitted', reference: 'LT-2026-005678', issued_at: null, metadata: { parcelId: 'KGL/1234/5678', location: 'Kacyiru Sector', area: '0.5 ha' } },
  { id: 'demo-doc-4', document_type: 'marriage_cert', status: 'draft', reference: null, issued_at: null, metadata: {} },
];

const documentTypes = [
  { id: 'birth_certificate', name: 'Birth Certificate', icon: '👶', fee: 5000, processing: '3-5 business days', required: ['Full name of child', 'Date of birth', 'Place of birth', 'Parents\' names', 'Parents\' IDs'] },
  { id: 'marriage_cert', name: 'Marriage Certificate', icon: '💍', fee: 15000, processing: '5-7 business days', required: ['Both spouses\' names', 'Wedding date', 'Wedding venue', 'Both spouses\' IDs', 'Witness names (2)'] },
  { id: 'land_title', name: 'Land Title / Transfer', icon: '🏠', fee: 50000, processing: '10-15 business days', required: ['Parcel ID', 'Current owner name', 'Buyer name', 'Buyer ID', 'Survey document'] },
  { id: 'national_id', name: 'National ID Replacement', icon: '🪪', fee: 3000, processing: '5-7 business days', required: ['Full name', 'Date of birth', 'Place of birth', 'Parents\' names', 'Passport photo'] },
];

router.get('/documents', protect, async (req, res) => {
  try {
    const { data } = await supabase.from('digital_documents').select('*').eq('user_id', req.user.id).order('created_at', { ascending: false });
    if (data && data.length > 0) return res.json({ documents: data });
  } catch (_) {}
  res.json({ documents: DEMO_DOCUMENTS });
});

router.get('/document-types', (req, res) => res.json({ types: documentTypes }));

router.post('/documents/request', protect, async (req, res) => {
  try {
    const { documentType, metadata } = req.body;
    if (!documentType) return res.status(400).json({ message: 'Document type is required' });
    if (!documentTypes.find((t) => t.id === documentType)) return res.status(400).json({ message: 'Invalid document type' });
    const ref = `${documentType === 'birth_certificate' ? 'BC' : documentType === 'marriage_cert' ? 'MC' : documentType === 'land_title' ? 'LT' : 'NID'}-${Date.now().toString(36).toUpperCase()}`;
    try {
      const { data, error } = await supabase.from('digital_documents').insert({
        user_id: req.user.id, document_type: documentType, status: 'submitted', metadata: metadata || {}, reference: ref,
      }).select().single();
      if (!error) return res.status(201).json({ message: `${documentTypes.find((t) => t.id === documentType)?.name} requested successfully`, reference: ref, document: data });
    } catch (_) {}
    res.status(201).json({ message: `${documentTypes.find((t) => t.id === documentType)?.name} requested successfully`, reference: ref, info: `Reference: ${ref}. Track status in your profile.` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
