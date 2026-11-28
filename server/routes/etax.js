const express = require('express');
const router = express.Router();
const subscriptions = [];

const PROVINCES = [
  { id: 'kigali', name: 'Kigali City' },
  { id: 'eastern', name: 'Eastern Province' },
  { id: 'northern', name: 'Northern Province' },
  { id: 'western', name: 'Western Province' },
  { id: 'southern', name: 'Southern Province' },
];

const DISTRICTS = {
  kigali: [
    { id: 'gasabo', name: 'Gasabo' },
    { id: 'kicukiro', name: 'Kicukiro' },
    { id: 'nyarugenge', name: 'Nyarugenge' },
  ],
  eastern: [
    { id: 'bugesera', name: 'Bugesera' },
    { id: 'gatsibo', name: 'Gatsibo' },
    { id: 'kayonza', name: 'Kayonza' },
    { id: 'kirehe', name: 'Kirehe' },
    { id: 'ngoma', name: 'Ngoma' },
    { id: 'nyagatare', name: 'Nyagatare' },
    { id: 'rwamagana', name: 'Rwamagana' },
  ],
  northern: [
    { id: 'burera', name: 'Burera' },
    { id: 'gicumbi', name: 'Gicumbi' },
    { id: 'musanze', name: 'Musanze' },
    { id: 'rulindo', name: 'Rulindo' },
  ],
  western: [
    { id: 'karongi', name: 'Karongi' },
    { id: 'ngororero', name: 'Ngororero' },
    { id: 'nyabihu', name: 'Nyabihu' },
    { id: 'nyamasheke', name: 'Nyamasheke' },
    { id: 'rubavu', name: 'Rubavu' },
    { id: 'rusizi', name: 'Rusizi' },
    { id: 'rutsiro', name: 'Rutsiro' },
  ],
  southern: [
    { id: 'gisagara', name: 'Gisagara' },
    { id: 'huye', name: 'Huye' },
    { id: 'kamonyi', name: 'Kamonyi' },
    { id: 'muhanga', name: 'Muhanga' },
    { id: 'nyamagabe', name: 'Nyamagabe' },
    { id: 'nyanza', name: 'Nyanza' },
    { id: 'nyaruguru', name: 'Nyaruguru' },
    { id: 'ruhango', name: 'Ruhango' },
  ],
};

const SECTORS = {
  gasabo: ['Gisozi', 'Kacyiru', 'Kimironko', 'Remera', 'Rusororo', 'Bumbogo', 'Jabana', 'Nduba', 'Ndera', 'Ngarama', 'Kinyinya'],
  kicukiro: ['Kicukiro', 'Kanombe', 'Gikondo', 'Niboye', 'Kagarama', 'Masaka', 'Gahanga', 'Gatenga', 'Nyarugunga'],
  nyarugenge: ['Nyarugenge', 'Nyamirambo', 'Muhima', 'Kiyovu', 'Rwezamenyo', 'Kanyinya', 'Kimisagara', 'Gitega', 'Mageragere'],
  musanze: ['Muhoza', 'Cyuve', 'Muhanga', 'Gacaca', 'Remera', 'Busogo', 'Kinigi', 'Nyange'],
  rubavu: ['Gisenyi', 'Rubavu', 'Bugeshi', 'Busasamana', 'Cyanzarwe', 'Kabili', 'Kagano', 'Kanama', 'Nyamyumba', 'Nyundo'],
  huye: ['Huye', 'Ngoma', 'Mukura', 'Kinazi', 'Maraba', 'Nyamagana', 'Gishamvu', 'Rusatira', 'Muyaga'],
  nyanza: ['Nyanza', 'Muyira', 'Nyagisozi', 'Mukingo', 'Butare', 'Nyirangarama', 'Gitara'],
  rwamagana: ['Rwamagana', 'Gahengeri', 'Munyaga', 'Rubona', 'Nyakariro', 'Kigabiro', 'Nsinda', 'Gishari', 'Muyumbu', 'Karenge'],
};

const CELLS_BY_SECTOR = {
  Gisozi: ['Akamahoro', 'Akarambo', 'Amahoro', 'Gasharu', 'Kabeza', 'Kamuhoza', 'Kamutwa', 'Karisimbi', 'Kibisage', 'Kigugu', 'Kimicanga'],
  Kacyiru: ['Kacyiru I', 'Kacyiru II', 'Kamukina', 'Kibaza', 'Mageragere', 'Nyarutarama', 'Nyaruyaga', 'Rugando'],
  Kimironko: ['Bibare', 'Bwiza', 'Gasagara', 'Gatenga', 'Juru', 'Kabeza', 'Kamahwa', 'Kimironko'],
  Remera: ['Gatenga', 'Kariobangi', 'Kwa Kiceli', 'Nyanza', 'Nyabisindu', 'Nyacyonga', 'Remera', 'Rugenge'],
  Nyamirambo: ['Amahoro', 'Gitega', 'Kamuhoza', 'Kanyinyanya', 'Karisimbi', 'Kicukiro', 'Muhima', 'Nyamirambo', 'Nyarugenge'],
};

const NOTIFICATIONS = [
  {
    id: 'n1',
    category: 'tax',
    title: 'Property Tax Payment Deadline',
    excerpt: 'Annual property tax (TFR) must be paid by June 30, 2026. Late payments incur a 10% penalty.',
    date: '2026-06-15T08:00:00Z',
    priority: 'high',
    source: 'RRA',
    sector: null,
    district: null,
    link: '#',
  },
  {
    id: 'n2',
    category: 'tax',
    title: 'Income Tax Filing Reminder',
    excerpt: 'Monthly income tax declarations for May 2026 are due by June 15, 2026 through the RRA e-tax portal.',
    date: '2026-06-10T10:30:00Z',
    priority: 'high',
    source: 'RRA',
    sector: null,
    district: null,
    link: '#',
  },
  {
    id: 'n3',
    category: 'umuganda',
    title: 'Umuganda – Kacyiru Sector',
    excerpt: 'Monthly community work scheduled for Saturday, June 27, 2026 at 7:00 AM. Meeting point: Kacyiru Cell Office.',
    date: '2026-06-20T06:00:00Z',
    priority: 'normal',
    source: 'Kacyiru Sector Office',
    sector: 'Kacyiru',
    district: 'gasabo',
    link: '#',
  },
  {
    id: 'n4',
    category: 'umuganda',
    title: 'Umuganda – Nyamirambo Sector',
    excerpt: 'Community clean-up and road maintenance on June 27, 2026. Bring tools. Assembly at Nyamirambo Stadium at 6:45 AM.',
    date: '2026-06-19T07:00:00Z',
    priority: 'normal',
    source: 'Nyamirambo Sector Office',
    sector: 'Nyamirambo',
    district: 'nyarugenge',
    link: '#',
  },
  {
    id: 'n5',
    category: 'municipal',
    title: 'Kigali City Street Naming Project',
    excerpt: 'Public consultation meetings for the new street naming initiative will be held at district offices throughout July 2026.',
    date: '2026-06-18T14:00:00Z',
    priority: 'normal',
    source: 'City of Kigali',
    sector: null,
    district: null,
    link: '#',
  },
  {
    id: 'n6',
    category: 'municipal',
    title: 'Water Supply Interruption – Gasabo District',
    excerpt: 'Planned maintenance will affect parts of Gisozi and Kacyiru on June 22, 2026 from 9 AM to 4 PM.',
    date: '2026-06-17T11:00:00Z',
    priority: 'high',
    source: 'WASAC',
    sector: null,
    district: 'gasabo',
    link: '#',
  },
  {
    id: 'n7',
    category: 'sector',
    title: 'Gisozi Sector – Public Budget Meeting',
    excerpt: 'The sector development committee invites residents to review the FY 2026-2027 budget on July 5, 2026 at Gisozi Sector Office.',
    date: '2026-06-16T09:00:00Z',
    priority: 'normal',
    source: 'Gisozi Sector Office',
    sector: 'Gisozi',
    district: 'gasabo',
    link: '#',
  },
  {
    id: 'n8',
    category: 'tax',
    title: 'VAT Filing Deadline Extension',
    excerpt: 'The deadline for monthly VAT declarations has been extended to June 20, 2026 due to system upgrades.',
    date: '2026-06-14T16:00:00Z',
    priority: 'low',
    source: 'RRA',
    sector: null,
    district: null,
    link: '#',
  },
  {
    id: 'n9',
    category: 'sector',
    title: 'Remera Sector – Youth Skills Training',
    excerpt: 'Free vocational training in ICT and entrepreneurship for youth aged 16-30. Registration open until July 15, 2026 at Remera Sector Office.',
    date: '2026-06-12T10:00:00Z',
    priority: 'normal',
    source: 'Remera Sector Office',
    sector: 'Remera',
    district: 'gasabo',
    link: '#',
  },
  {
    id: 'n10',
    category: 'umuganda',
    title: 'Umuganda – Kimironko Sector',
    excerpt: 'Tree planting and riverbank protection activity. Volunteers gather at Kimironko Market at 7 AM. Gloves provided.',
    date: '2026-06-11T06:30:00Z',
    priority: 'normal',
    source: 'Kimironko Sector Office',
    sector: 'Kimironko',
    district: 'gasabo',
    link: '#',
  },
  {
    id: 'n11',
    category: 'municipal',
    title: 'Kicukiro District – New Market Construction',
    excerpt: 'Construction of Kicukiro Central Market begins August 2026. Temporary vendor relocation plan available at district office.',
    date: '2026-06-09T13:00:00Z',
    priority: 'low',
    source: 'Kicukiro District Office',
    sector: null,
    district: 'kicukiro',
    link: '#',
  },
  {
    id: 'n12',
    category: 'sector',
    title: 'Nyamirambo Sector – Health Awareness Campaign',
    excerpt: 'Free malaria and blood pressure screening at Nyamirambo Health Center on June 28, 2026. All residents welcome.',
    date: '2026-06-08T08:30:00Z',
    priority: 'normal',
    source: 'Nyamirambo Sector Office',
    sector: 'Nyamirambo',
    district: 'nyarugenge',
    link: '#',
  },
  {
    id: 'n13',
    category: 'tax',
    title: 'RRA Taxpayer Education Webinar',
    excerpt: 'Free online session on understanding rental income tax. June 25, 2026 at 10 AM. Register via RRA website.',
    date: '2026-06-07T15:00:00Z',
    priority: 'low',
    source: 'RRA',
    sector: null,
    district: null,
    link: '#',
  },
  {
    id: 'n14',
    category: 'municipal',
    title: 'Bus Stop Relocation – Kacyiru',
    excerpt: 'The main bus stop on KG 18 Ave will be relocated 200m north starting July 1, 2026 for road expansion.',
    date: '2026-06-05T10:00:00Z',
    priority: 'normal',
    source: 'City of Kigali',
    sector: 'Kacyiru',
    district: 'gasabo',
    link: '#',
  },
  {
    id: 'n15',
    category: 'sector',
    title: 'Kacyiru Sector – Land Title Verification',
    excerpt: 'Land owners in Kacyiru Cell are invited to verify their land titles at the sector office from June 20-30, 2026.',
    date: '2026-06-03T12:00:00Z',
    priority: 'high',
    source: 'Kacyiru Sector Office',
    sector: 'Kacyiru',
    district: 'gasabo',
    link: '#',
  },
  {
    id: 'n16',
    category: 'umuganda',
    title: 'Umuganda – Remera Sector',
    excerpt: 'Community road repair and drainage cleaning. Meet at Remera Catholic Church at 7 AM on June 27, 2026.',
    date: '2026-06-02T06:00:00Z',
    priority: 'normal',
    source: 'Remera Sector Office',
    sector: 'Remera',
    district: 'gasabo',
    link: '#',
  },
];

const CATEGORIES = [
  { id: 'tax', name: 'RRA & Tax', icon: 'file-text', color: '#3b82f6', count: 4 },
  { id: 'umuganda', name: 'Umuganda', icon: 'users', color: '#10b981', count: 4 },
  { id: 'municipal', name: 'Municipal', icon: 'building', color: '#f59e0b', count: 4 },
  { id: 'sector', name: 'Sector Meetings', icon: 'map-pin', color: '#8b5cf6', count: 4 },
];

router.get('/provinces', (req, res) => {
  res.json({ provinces: PROVINCES });
});

router.get('/districts', (req, res) => {
  const { province } = req.query;
  if (!province || !DISTRICTS[province]) {
    return res.json({ districts: [] });
  }
  res.json({ districts: DISTRICTS[province] });
});

router.get('/sectors', (req, res) => {
  const { district } = req.query;
  if (!district || !SECTORS[district]) {
    return res.json({ sectors: [] });
  }
  res.json({ sectors: SECTORS[district] });
});

router.get('/cells', (req, res) => {
  const { sector } = req.query;
  if (!sector || !CELLS_BY_SECTOR[sector]) {
    return res.json({ cells: [] });
  }
  res.json({ cells: CELLS_BY_SECTOR[sector] });
});

router.get('/categories', (req, res) => {
  res.json({ categories: CATEGORIES });
});

router.get('/notifications', (req, res) => {
  const { category, sector, district, priority } = req.query;
  let filtered = [...NOTIFICATIONS];

  if (category && category !== 'all') {
    filtered = filtered.filter((n) => n.category === category);
  }
  if (sector) {
    filtered = filtered.filter((n) => !n.sector || n.sector.toLowerCase().includes(sector.toLowerCase()));
  }
  if (district) {
    filtered = filtered.filter((n) => !n.district || n.district === district);
  }
  if (priority && priority !== 'all') {
    filtered = filtered.filter((n) => n.priority === priority);
  }

  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  res.json({
    notifications: filtered,
    total: filtered.length,
    categories: CATEGORIES.map((c) => ({
      ...c,
      count: NOTIFICATIONS.filter((n) => n.category === c.id).length,
    })),
  });
});

router.post('/subscribe', (req, res) => {
  const { phone, email, province, district, sector, cell, categories } = req.body;
  if (!sector && !cell) {
    return res.status(400).json({ message: 'Sector or cell is required' });
  }
  const subscription = {
    id: `sub_${Date.now()}`,
    phone: phone || null,
    email: email || null,
    province: province || '',
    district: district || '',
    sector,
    cell: cell || '',
    categories: categories || ['tax', 'umuganda', 'municipal', 'sector'],
    active: true,
    createdAt: new Date().toISOString(),
  };
  subscriptions.push(subscription);
  res.json({ message: 'Subscribed successfully', subscription });
});

router.get('/subscriptions', (req, res) => {
  res.json({ subscriptions });
});

module.exports = router;
