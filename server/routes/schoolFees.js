const express = require('express');
const router = express.Router();

const SCHOOLS = [
  { id: 'gs_gisozi', name: 'G.S. Gisozi', sector: 'Gisozi', district: 'Gasabo', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_remera', name: 'G.S. Remera', sector: 'Remera', district: 'Gasabo', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_kacyiru', name: 'G.S. Kacyiru', sector: 'Kacyiru', district: 'Gasabo', type: 'Public', levels: ['O-Level'] },
  { id: 'es_kicukiro', name: 'E.S. Kicukiro', sector: 'Kicukiro', district: 'Kicukiro', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_nyamirambo', name: 'G.S. Nyamirambo', sector: 'Nyamirambo', district: 'Nyarugenge', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_kimironko', name: 'G.S. Kimironko', sector: 'Kimironko', district: 'Gasabo', type: 'Public', levels: ['O-Level'] },
  { id: 'tss_kicukiro', name: 'T.S.S. Kicukiro', sector: 'Kicukiro', district: 'Kicukiro', type: 'Technical', levels: ['A-Level'] },
  { id: 'tss_gasabo', name: 'T.S.S. Gasabo', sector: 'Kimironko', district: 'Gasabo', type: 'Technical', levels: ['A-Level'] },
  { id: 'gs_rubilizi', name: 'G.S. Rubilizi', sector: 'Rubilizi', district: 'Kicukiro', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_nyarugenge', name: 'G.S. Nyarugenge', sector: 'Nyarugenge', district: 'Nyarugenge', type: 'Public', levels: ['O-Level'] },
  { id: 'es_nyanza', name: 'E.S. Nyanza', sector: 'Nyanza', district: 'Nyanza', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_huye', name: 'G.S. Huye', sector: 'Huye', district: 'Huye', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'tss_huye', name: 'T.S.S. Huye', sector: 'Huye', district: 'Huye', type: 'Technical', levels: ['A-Level'] },
  { id: 'gs_muhanga', name: 'G.S. Muhanga', sector: 'Muhanga', district: 'Muhanga', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_rwamagana', name: 'G.S. Rwamagana', sector: 'Rwamagana', district: 'Rwamagana', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_nyagatare', name: 'G.S. Nyagatare', sector: 'Nyagatare', district: 'Nyagatare', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'tss_nyagatare', name: 'T.S.S. Nyagatare', sector: 'Nyagatare', district: 'Nyagatare', type: 'Technical', levels: ['A-Level'] },
  { id: 'gs_musanze', name: 'G.S. Musanze', sector: 'Musanze', district: 'Musanze', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_rubavu', name: 'G.S. Rubavu', sector: 'Rubavu', district: 'Rubavu', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'es_rubavu', name: 'E.S. Rubavu', sector: 'Rubavu', district: 'Rubavu', type: 'Public', levels: ['A-Level'] },
  { id: 'gs_karongi', name: 'G.S. Karongi', sector: 'Karongi', district: 'Karongi', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_rusizi', name: 'G.S. Rusizi', sector: 'Rusizi', district: 'Rusizi', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_kayonza', name: 'G.S. Kayonza', sector: 'Kayonza', district: 'Kayonza', type: 'Public', levels: ['O-Level'] },
  { id: 'gs_gicumbi', name: 'G.S. Gicumbi', sector: 'Gicumbi', district: 'Gicumbi', type: 'Public', levels: ['O-Level', 'A-Level'] },
  { id: 'gs_bugesera', name: 'G.S. Bugesera', sector: 'Bugesera', district: 'Bugesera', type: 'Public', levels: ['O-Level', 'A-Level'] },
];

const FEE_RANGES = {
  'O-Level': { min: 80000, max: 150000 },
  'A-Level': { min: 100000, max: 200000 },
};

const BANKS = [
  { id: 'bk', name: 'Bank of Kigali' },
  { id: 'equity', name: 'Equity Bank' },
  { id: 'cogebanque', name: 'Cogebanque' },
  { id: 'imbank', name: 'I&M Bank' },
];

const MOBILE_MONEY = [
  { id: 'mtn', name: 'MTN Mobile Money' },
  { id: 'airtel', name: 'Airtel Money' },
  { id: 'tigo', name: 'Tigo Cash' },
];

const TERMS = [
  { id: 1, name: 'Term 1', months: 'Jan – Mar' },
  { id: 2, name: 'Term 2', months: 'Apr – Jul' },
  { id: 3, name: 'Term 3', months: 'Sep – Dec' },
];

const payments = [];
let paymentCounter = 1;

router.get('/schools', (req, res) => {
  const { search } = req.query;
  let result = [...SCHOOLS];
  if (search) {
    const q = search.toLowerCase();
    result = result.filter((s) => s.name.toLowerCase().includes(q) || s.district.toLowerCase().includes(q) || s.sector.toLowerCase().includes(q));
  }
  res.json({ schools: result });
});

router.get('/banks', (req, res) => {
  res.json({ banks: BANKS });
});

router.get('/mobile-money', (req, res) => {
  res.json({ providers: MOBILE_MONEY });
});

router.get('/terms', (req, res) => {
  res.json({ terms: TERMS });
});

router.get('/fee-range', (req, res) => {
  const { level } = req.query;
  if (level && FEE_RANGES[level]) {
    return res.json(FEE_RANGES[level]);
  }
  res.json({ min: 80000, max: 200000 });
});

router.post('/pay', (req, res) => {
  const { schoolId, schoolName, studentId, studentName, grade, term, year, amount, method, provider, phone } = req.body;

  if (!schoolId || !studentId || !studentName || !amount || !method) {
    return res.status(400).json({ message: 'Missing required fields: school, student ID, student name, amount, and payment method.' });
  }

  const ref = `SF-${String(Date.now()).slice(-8)}-${String(paymentCounter++).padStart(3, '0')}`;
  const now = new Date();

  const payment = {
    id: `pay_${ref}`,
    reference: ref,
    schoolId,
    schoolName: schoolName || SCHOOLS.find((s) => s.id === schoolId)?.name || 'Unknown School',
    studentId,
    studentName,
    grade: grade || 'O-Level',
    term: term || 1,
    year: year || now.getFullYear().toString(),
    amount: Number(amount),
    method,
    provider: provider || '',
    phone: phone || '',
    status: 'completed',
    date: now.toISOString(),
    receiptUrl: `/api/school-fees/receipt/pay_${ref}`,
  };

  payments.unshift(payment);

  res.json({
    success: true,
    message: 'Payment successful! Your school fees have been processed.',
    payment,
  });
});

router.get('/history', (req, res) => {
  const { studentId, userId } = req.query;
  let result = [...payments];
  if (studentId) result = result.filter((p) => p.studentId.toLowerCase() === studentId.toLowerCase());
  if (userId) result = result.filter((p) => p.userId === userId);
  res.json({ payments: result });
});

router.get('/receipt/:id', (req, res) => {
  const payment = payments.find((p) => p.id === req.params.id);
  if (!payment) {
    return res.status(404).json({ message: 'Payment not found' });
  }

  const receipt = {
    receiptNo: payment.reference,
    date: payment.date,
    studentName: payment.studentName,
    studentId: payment.studentId,
    schoolName: payment.schoolName,
    term: `Term ${payment.term}`,
    year: payment.year,
    grade: payment.grade,
    amount: payment.amount,
    amountWords: numberToWords(payment.amount),
    method: payment.method === 'mobile' ? `${payment.provider} (${payment.phone})` : payment.provider,
    status: payment.status,
  };

  res.json({ receipt });
});

function numberToWords(n) {
  const units = ['', 'Thousand', 'Million', 'Billion'];
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (n === 0) return 'Zero';

  function convertChunk(num) {
    if (num === 0) return '';
    let str = '';
    if (num >= 100) { str += ones[Math.floor(num / 100)] + ' Hundred '; num %= 100; }
    if (num >= 20) { str += tens[Math.floor(num / 10)] + ' '; num %= 10; }
    if (num > 0) { str += ones[num] + ' '; }
    return str.trim();
  }

  let result = '';
  let unitIndex = 0;
  while (n > 0) {
    const chunk = n % 1000;
    if (chunk !== 0) {
      const chunkStr = convertChunk(chunk);
      result = chunkStr + (unitIndex > 0 ? ' ' + units[unitIndex] : '') + ' ' + result;
    }
    n = Math.floor(n / 1000);
    unitIndex++;
  }
  return result.trim() + ' Rwandan Francs';
}

module.exports = router;
