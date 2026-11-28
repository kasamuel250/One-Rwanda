const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const { extractSchools } = require('../utils/schools-geo');

/* ── Static dataset (built by server/build-locations.js) ─────────────── */
function loadJSON(name) {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', name), 'utf8'));
  } catch (err) {
    console.error('locations: failed to load ' + name + ':', err.message);
    return null;
  }
}

const DIVISIONS = loadJSON('rwanda-divisions.json');
const PLACES = loadJSON('rwanda-places.json');
const norm = (s) => (s || '').toString().trim().toLowerCase();

/* ── Legacy curated content (Rwanda Map page) ────────────────────────── */
const RWANDA_LOCATIONS = {
  provinces: [
    { name: 'Kigali City', capital: 'Kigali', population: '1.2M', areas: ['Gasabo', 'Nyarugenge', 'Kicukiro'], lat: -1.9441, lng: 30.0619, description: 'Capital and largest city of Rwanda. A modern, clean city known for its hills, innovation hub, and vibrant culture.' },
    { name: 'Southern Province', capital: 'Nyanza', population: '2.6M', areas: ['Huye', 'Nyanza', 'Muhanga', 'Ruhango', 'Kamonyi', 'Nyamagabe', 'Nyaruguru', 'Gisagara'], lat: -2.6016, lng: 29.7547, description: 'Known as the cultural heartland. Home to the King\'s Palace Museum, National Museum of Rwanda, and many historical sites.' },
    { name: 'Northern Province', capital: 'Byumba', population: '1.8M', areas: ['Musanze', 'Gicumbi', 'Rulindo', 'Gakenke', 'Burera'], lat: -1.5424, lng: 29.8484, description: 'The land of volcanoes and gorillas. Home to Volcanoes National Park, the Dian Fossey Gorilla Fund, and stunning landscapes.' },
    { name: 'Eastern Province', capital: 'Rwamagana', population: '2.6M', areas: ['Rwamagana', 'Nyagatare', 'Kayonza', 'Bugesera', 'Ngoma', 'Gatsibo', 'Kirehe'], lat: -1.9581, lng: 30.4357, description: 'The breadbasket of Rwanda. Known for agriculture, the Akagera National Park with the Big Five, and vast open plains.' },
    { name: 'Western Province', capital: 'Kibuye', population: '2.5M', areas: ['Rubavu', 'Rusizi', 'Karongi', 'Nyabihu', 'Ngororero', 'Nyamasheke', 'Rutsiro'], lat: -2.1235, lng: 29.3763, description: 'The lakeside paradise. Home to Lake Kivu, beautiful beaches, coffee plantations, and Nyungwe National Park.' },
  ],
  landmarks: [
    { name: 'Kigali Convention Centre', city: 'Kigali', lat: -1.9479, lng: 30.0925, type: 'Modern', description: 'Iconic dome-shaped convention center, symbol of modern Rwanda.' },
    { name: 'Kigali Genocide Memorial', city: 'Kigali', lat: -1.9315, lng: 30.0607, type: 'Memorial', description: 'Final resting place for 250,000 genocide victims. Essential for understanding Rwandan history.' },
    { name: 'Volcanoes National Park', city: 'Musanze', lat: -1.4679, lng: 29.4925, type: 'Nature', description: 'Home to the endangered mountain gorillas. Trekking permits are a premier tourist attraction.' },
    { name: 'Lake Kivu', city: 'Kibuye', lat: -2.0833, lng: 29.2667, type: 'Nature', description: 'One of Africa\'s Great Lakes. Beautiful beaches, boat rides, and island resorts.' },
    { name: 'Akagera National Park', city: 'Kayonza', lat: -1.9167, lng: 30.7833, type: 'Wildlife', description: 'Rwanda\'s Big Five safari destination. Lions, rhinos, elephants, buffalo, and leopards.' },
    { name: 'Nyungwe Forest National Park', city: 'Rusizi', lat: -2.4828, lng: 29.2992, type: 'Nature', description: 'One of Africa\'s oldest rainforests. Canopy walkway, chimpanzees, and over 300 bird species.' },
    { name: 'King\'s Palace Museum', city: 'Nyanza', lat: -2.3500, lng: 29.7500, type: 'Cultural', description: 'Traditional royal palace with the famous long-horned Inyambo cattle.' },
    { name: 'Mount Kigali', city: 'Kigali', lat: -1.9478, lng: 30.0631, type: 'Viewpoint', description: 'Highest point in Kigali with panoramic views of the entire city.' },
  ],
  schools: extractSchools().features.map((s) => ({
    name: s.name,
    lat: s.latitude,
    lng: s.longitude,
    designation: s.designation,
    osmId: s.osmId,
  })),
};

router.get('/provinces', (req, res) => res.json(RWANDA_LOCATIONS.provinces));
router.get('/landmarks', (req, res) => res.json(RWANDA_LOCATIONS.landmarks));
router.get('/all', (req, res) => {
  const data = { ...RWANDA_LOCATIONS };
  data.schools = extractSchools().features.map((s) => ({
    name: s.name,
    lat: s.latitude,
    lng: s.longitude,
    designation: s.designation,
    osmId: s.osmId,
  }));
  data.schoolsTotal = extractSchools().total;
  res.json(data);
});

/* ── Administrative divisions (Open Admin Data + cells/villages) ─────── */
router.get('/divisions', (req, res) => {
  if (!DIVISIONS) return res.status(503).json({ message: 'Divisions dataset not built. Run: node server/build-locations.js' });
  const { province, district, sector, cell } = req.query;

  if (!province) {
    return res.json(DIVISIONS.provinces.map((p) => ({
      id: p.id, name: p.name, slug: p.slug, lat: p.lat, lon: p.lon, districtCount: p.districts.length,
    })));
  }
  const p = DIVISIONS.provinces.find((x) => norm(x.name) === norm(province) || norm(x.slug) === norm(province) || norm(x.id) === norm(province));
  if (!p) return res.status(404).json({ message: 'Province not found: ' + province });

  if (!district) {
    return res.json(p.districts.map((d) => ({
      id: d.id, name: d.name, slug: d.slug, lat: d.lat, lon: d.lon, province: p.name, sectorCount: d.sectors.length,
    })));
  }
  const d = p.districts.find((x) => norm(x.name) === norm(district) || norm(x.slug) === norm(district) || norm(x.id) === norm(district));
  if (!d) return res.status(404).json({ message: 'District not found: ' + district });

  if (!sector) {
    return res.json(d.sectors.map((s) => ({
      id: s.id, name: s.name, slug: s.slug, lat: s.lat, lon: s.lon, province: p.name, district: d.name, cellCount: s.cells.length,
    })));
  }
  const s = d.sectors.find((x) => norm(x.name) === norm(sector) || norm(x.slug) === norm(sector) || norm(x.id) === norm(sector));
  if (!s) return res.status(404).json({ message: 'Sector not found: ' + sector });

  if (!cell) {
    return res.json(s.cells.map((c) => ({
      code: c.code, name: c.name, province: p.name, district: d.name, sector: s.name, villageCount: c.villages.length,
    })));
  }
  const c = s.cells.find((x) => norm(x.name) === norm(cell) || norm(x.code) === norm(cell));
  if (!c) return res.status(404).json({ message: 'Cell not found: ' + cell });

  res.json(c.villages.map((v) => ({
    code: v.code, name: v.name, province: p.name, district: d.name, sector: s.name, cell: c.name,
  })));
});

/* Full tree — ?depth=province|district|sector|cell (default cell level incl. villages) */
router.get('/divisions/tree', (req, res) => {
  if (!DIVISIONS) return res.status(503).json({ message: 'Divisions dataset not built.' });
  const depth = req.query.depth || 'cell';
  const slimProvince = (p) => ({
    id: p.id, name: p.name, slug: p.slug, lat: p.lat, lon: p.lon,
    districts: p.districts.map((d) => ({
      id: d.id, name: d.name, slug: d.slug, lat: d.lat, lon: d.lon,
      sectors: d.sectors.map((s) => {
        const base = { id: s.id, name: s.name, slug: s.slug, lat: s.lat, lon: s.lon };
        if (depth === 'province' || depth === 'district' || depth === 'sector') return base;
        base.cells = s.cells.map((c) => {
          const cellBase = { code: c.code, name: c.name };
          if (depth === 'cell') cellBase.villages = c.villages.map((v) => ({ code: v.code, name: v.name }));
          return cellBase;
        });
        return base;
      }),
    })),
  });
  res.json({ counts: DIVISIONS.counts, source: DIVISIONS.source, provinces: DIVISIONS.provinces.map(slimProvince) });
});

/* ── Places (schools, markets, hospitals, clinics, police) ───────────── */
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

router.get('/places/types', (req, res) => {
  if (!PLACES) return res.status(503).json({ message: 'Places dataset not built. Run: node server/build-locations.js' });
  res.json({ counts: PLACES.counts, total: PLACES.total, source: PLACES.source });
});

router.get('/places', (req, res) => {
  if (!PLACES) return res.status(503).json({ message: 'Places dataset not built. Run: node server/build-locations.js' });
  const { type, province, district, sector, q, lat, lon, radius } = req.query;
  let list = PLACES.places;

  if (type) list = list.filter((p) => p.type === norm(type));
  if (province) list = list.filter((p) => norm(p.province) === norm(province));
  if (district) list = list.filter((p) => norm(p.district) === norm(district));
  if (sector) list = list.filter((p) => norm(p.sector) === norm(sector));
  if (q) {
    const nq = norm(q);
    list = list.filter((p) => norm(p.name).includes(nq) || norm(p.sector).includes(nq) || norm(p.district).includes(nq));
  }

  const hasGeo = lat !== undefined && lon !== undefined && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lon));
  if (hasGeo) {
    const radiusKm = Number(radius) > 0 ? Number(radius) : 10;
    list = list
      .map((p) => ({ ...p, distanceKm: Math.round(haversineKm(Number(lat), Number(lon), p.lat, p.lon) * 100) / 100 }))
      .filter((p) => p.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  } else if (q) {
    list = list.slice(0, 300);
  }

  const limit = Math.min(Number(req.query.limit) > 0 ? Number(req.query.limit) : 100, 500);
  res.json({
    total: list.length,
    shown: Math.min(list.length, limit),
    source: PLACES.source,
    places: list.slice(0, limit),
  });
});

/* ── Combined search (divisions + places) ────────────────────────────── */
router.get('/search', (req, res) => {
  const q = norm(req.query.q);
  if (!q) return res.json({ divisions: [], places: [] });
  const divisions = [];
  const places = [];

  if (DIVISIONS) {
    for (const p of DIVISIONS.provinces) {
      if (norm(p.name).includes(q)) divisions.push({ level: 'province', name: p.name, province: p.name });
      for (const d of p.districts) {
        if (norm(d.name).includes(q)) divisions.push({ level: 'district', name: d.name, province: p.name, district: d.name });
        for (const s of d.sectors) {
          if (norm(s.name).includes(q)) divisions.push({ level: 'sector', name: s.name, province: p.name, district: d.name, sector: s.name });
        }
      }
    }
  }
  if (PLACES) {
    for (const p of PLACES.places) {
      if (norm(p.name).includes(q)) places.push(p);
      if (places.length >= 50) break;
    }
  }
  res.json({ divisions: divisions.slice(0, 50), places });
});

module.exports = router;
