const express = require('express');
const supabase = require('../supabase');
const router = express.Router();

const PHARMACIES = [
  { id: 'p1', name: 'Multi Care Pharmacy', location: 'Gahanga', district: 'Muhanga', province: 'Southern', phone: '0788123456', hours: 'Mon–Sat 7:00–21:00, Sun 9:00–18:00', lat: -2.0833, lng: 29.7667, image: 'https://images.unsplash.com/photo-1576671081837-49000212a370?q=80&w=600&auto=format&fit=crop', rating: 4.5 },
  { id: 'p2', name: 'New Life Pharmacy', location: 'Kamonyi', district: 'Muhanga', province: 'Southern', phone: '0788234567', hours: 'Mon–Sat 7:30–21:00, Sun 8:00–17:00', lat: -2.0667, lng: 29.7500, image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=600&auto=format&fit=crop', rating: 4.2 },
  { id: 'p3', name: 'Rushanga Pharmacy', location: 'Rushanga', district: 'Muhanga', province: 'Southern', phone: '0788345678', hours: 'Mon–Sat 8:00–20:00, Sun 9:00–16:00', lat: -2.1000, lng: 29.7833, image: 'https://images.unsplash.com/photo-1550572017-edd951b55104?q=80&w=600&auto=format&fit=crop', rating: 4.0 },
  { id: 'p4', name: 'Top Care Pharmacy', location: 'Kacyiru', district: 'Gasabo', province: 'Kigali City', phone: '0788456789', hours: 'Mon–Sun 6:00–22:00', lat: -1.9483, lng: 30.0677, image: 'https://images.unsplash.com/photo-1567581935884-3349723552ca?q=80&w=600&auto=format&fit=crop', rating: 4.7 },
  { id: 'p5', name: 'Mountain Pharmacy', location: 'Kimironko', district: 'Gasabo', province: 'Kigali City', phone: '0788567890', hours: 'Mon–Sat 7:00–21:00, Sun 8:00–18:00', lat: -1.9450, lng: 30.0900, image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?q=80&w=600&auto=format&fit=crop', rating: 4.3 },
  { id: 'p6', name: 'Sunrise Pharmacy', location: 'Nyamirambo', district: 'Nyarugenge', province: 'Kigali City', phone: '0788678901', hours: 'Mon–Sun 7:00–22:00', lat: -1.9680, lng: 30.0500, image: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?q=80&w=600&auto=format&fit=crop', rating: 4.1 },
  { id: 'p7', name: 'Kicukiro Health Pharm', location: 'Kicukiro Center', district: 'Kicukiro', province: 'Kigali City', phone: '0788789012', hours: 'Mon–Sat 7:30–20:00, Sun 9:00–17:00', lat: -1.9800, lng: 30.0833, image: 'https://images.unsplash.com/photo-1551076805-e1869033e561?q=80&w=600&auto=format&fit=crop', rating: 4.4 },
  { id: 'p8', name: 'Musanze Care Pharmacy', location: 'Musanze Town', district: 'Musanze', province: 'Northern', phone: '0788890123', hours: 'Mon–Sat 7:00–20:00, Sun 8:00–17:00', lat: -1.5000, lng: 29.6333, image: 'https://images.unsplash.com/photo-1519494140681-8b17d830c3ff?q=80&w=600&auto=format&fit=crop', rating: 4.0 },
  { id: 'p9', name: 'Huye Pharmacy', location: 'Huye Town', district: 'Huye', province: 'Southern', phone: '0788901234', hours: 'Mon–Sat 7:00–21:00, Sun 9:00–17:00', lat: -2.6000, lng: 29.7333, image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?q=80&w=600&auto=format&fit=crop', rating: 4.2 },
  { id: 'p10', name: 'Rubavu Pharmacy', location: 'Rubavu', district: 'Rubavu', province: 'Western', phone: '0789012345', hours: 'Mon–Sat 7:00–20:00, Sun 8:00–18:00', lat: -1.6833, lng: 29.3500, image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?q=80&w=600&auto=format&fit=crop', rating: 3.9 },
  { id: 'p11', name: 'Ngoma Health Pharm', location: 'Kibungo', district: 'Ngoma', province: 'Eastern', phone: '0789123456', hours: 'Mon–Sat 7:30–19:30, Sun 9:00–16:00', lat: -2.1833, lng: 30.5500, image: 'https://images.unsplash.com/photo-1587351021759-3772687fe598?q=80&w=600&auto=format&fit=crop', rating: 4.1 },
  { id: 'p12', name: 'Nyagatare Medics Pharmacy', location: 'Nyagatare Town', district: 'Nyagatare', province: 'Eastern', phone: '0789234567', hours: 'Mon–Sat 7:00–20:00, Sun 8:00–17:00', lat: -1.3000, lng: 30.3333, image: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?q=80&w=600&auto=format&fit=crop', rating: 4.3 },
];

const MEDICATIONS = [
  { id: 'm1', name: 'Paracetamol 500mg', category: 'Pain Relief', type: 'OTC', price: '500 RWF' },
  { id: 'm2', name: 'Amoxicillin 500mg', category: 'Antibiotics', type: 'Prescription', price: '2,000 RWF' },
  { id: 'm3', name: 'Ibuprofen 400mg', category: 'Pain Relief', type: 'OTC', price: '1,000 RWF' },
  { id: 'm4', name: 'Metformin 500mg', category: 'Diabetes', type: 'Prescription', price: '1,500 RWF' },
  { id: 'm5', name: 'Omeprazole 20mg', category: 'Gastric', type: 'OTC', price: '800 RWF' },
  { id: 'm6', name: 'Artemether/Lumefantrine', category: 'Malaria', type: 'Prescription', price: '3,000 RWF' },
  { id: 'm7', name: 'Cetirizine 10mg', category: 'Allergy', type: 'OTC', price: '600 RWF' },
  { id: 'm8', name: 'Losartan 50mg', category: 'Blood Pressure', type: 'Prescription', price: '2,500 RWF' },
  { id: 'm9', name: 'Amoxicillin 250mg Suspension', category: 'Antibiotics', type: 'Prescription', price: '1,500 RWF' },
  { id: 'm10', name: 'Vitamin C 1000mg', category: 'Supplements', type: 'OTC', price: '1,200 RWF' },
  { id: 'm11', name: 'ORS Sachets', category: 'Hydration', type: 'OTC', price: '300 RWF' },
  { id: 'm12', name: 'Diclofenac Gel 30g', category: 'Pain Relief', type: 'OTC', price: '1,800 RWF' },
  { id: 'm13', name: 'Ciprofloxacin 500mg', category: 'Antibiotics', type: 'Prescription', price: '2,200 RWF' },
  { id: 'm14', name: 'Salbutamol Inhaler', category: 'Asthma', type: 'Prescription', price: '5,000 RWF' },
  { id: 'm15', name: 'Mebendazole 500mg', category: 'Deworming', type: 'OTC', price: '700 RWF' },
  { id: 'm16', name: 'Multivitamin Tablets', category: 'Supplements', type: 'OTC', price: '1,000 RWF' },
  { id: 'm17', name: 'Doxycycline 100mg', category: 'Antibiotics', type: 'Prescription', price: '2,800 RWF' },
  { id: 'm18', name: 'Fluconazole 150mg', category: 'Antifungal', type: 'Prescription', price: '3,500 RWF' },
  { id: 'm19', name: 'Iron + Folic Acid', category: 'Supplements', type: 'OTC', price: '900 RWF' },
  { id: 'm20', name: 'Hydroxychloroquine 200mg', category: 'Malaria', type: 'Prescription', price: '4,000 RWF' },
];

function getStockLevel(pharmacyId, medicationId) {
  const hash = (pharmacyId.charCodeAt(1) * 31 + medicationId.charCodeAt(2) * 17) % 100;
  if (hash < 40) return { status: 'In Stock', quantity: Math.floor(Math.random() * 200) + 20 };
  if (hash < 65) return { status: 'Low Stock', quantity: Math.floor(Math.random() * 10) + 1 };
  return { status: 'Out of Stock', quantity: 0 };
}

function weightedSearch(text) {
  const q = text.toLowerCase().trim();
  if (!q) return MEDICATIONS;
  return MEDICATIONS.filter((m) => {
    const n = m.name.toLowerCase();
    const c = m.category.toLowerCase();
    const matchName = n.includes(q);
    const matchCategory = c.includes(q);
    return matchName || matchCategory;
  });
}

router.get('/medications', (req, res) => {
  try {
    const { search } = req.query;
    const results = weightedSearch(search || '');
    res.json({ medications: results });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/pharmacies', async (req, res) => {
  try {
    const { data, error } = await supabase.from('pharmacies').select('*').order('name');
    if (error || !data || data.length === 0) return res.json({ pharmacies: PHARMACIES });
    res.json({ pharmacies: data });
  } catch (_) {
    res.json({ pharmacies: PHARMACIES });
  }
});

router.get('/stock', (req, res) => {
  try {
    const { medication, district } = req.query;
    let pharmacies = [...PHARMACIES];
    if (district && district !== 'all') {
      pharmacies = pharmacies.filter((p) => p.district.toLowerCase() === district.toLowerCase());
    }
    const results = pharmacies.map((p) => {
      const medId = medication || 'm1';
      const stock = getStockLevel(p.id, medId);
      return {
        pharmacy: p,
        medication: MEDICATIONS.find((m) => m.id === medId) || MEDICATIONS[0],
        stock,
      };
    });
    results.sort((a, b) => {
      const order = { 'In Stock': 0, 'Low Stock': 1, 'Out of Stock': 2 };
      return order[a.stock.status] - order[b.stock.status];
    });
    res.json({ results });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/search', (req, res) => {
  try {
    const { name, district } = req.query;
    const meds = weightedSearch(name || '');
    let pharmacies = [...PHARMACIES];
    if (district && district !== 'all') {
      pharmacies = pharmacies.filter((p) => p.district.toLowerCase() === district.toLowerCase());
    }
    const results = pharmacies.flatMap((p) =>
      meds.map((med) => {
        const stock = getStockLevel(p.id, med.id);
        return { pharmacy: p, medication: med, stock };
      })
    );
    results.sort((a, b) => {
      const order = { 'In Stock': 0, 'Low Stock': 1, 'Out of Stock': 2 };
      return order[a.stock.status] - order[b.stock.status];
    });
    res.json({ results });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/districts', (req, res) => {
  const districts = [...new Set(PHARMACIES.map((p) => p.district))].sort();
  res.json({ districts });
});

module.exports = router;
