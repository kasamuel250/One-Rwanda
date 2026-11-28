/*
 * Build script: merges Rwanda administrative divisions + places into
 * server/data/rwanda-divisions.json, server/data/rwanda-places.json and
 * client/src/data/rwandaLocations.js.
 *
 * Sources:
 *  - Open Admin Data (https://openadmindata.org/rw/) — provinces/districts/sectors (CC BY 4.0)
 *  - jnkindi/rwanda-locations-json — cells & villages
 *  - OpenStreetMap (overpass) — schools geojson + markets/hospitals/clinics/police (ODbL)
 *
 * Run: node server/build-locations.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(__dirname, 'data');

const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJSON = (p, obj) => fs.writeFileSync(p, JSON.stringify(obj));
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

/* jnkindi uses a few spellings that differ from Open Admin Data */
const SECTOR_ALIASES = {
  mageragere: 'mageregere',
  shyorongi: 'shyrongi',
  ririma: 'rilima',
};
const norm = (s) => (s || '').toString().trim().toLowerCase();

/* ── 1. Divisions ─────────────────────────────────────────────────────── */
const provincesRaw = readJSON(path.join(DATA, 'all-province.json'));
const districtsRaw = readJSON(path.join(DATA, 'all-district.json'));
const sectorsRaw = readJSON(path.join(DATA, 'all-sector.json'));
const villagesRaw = readJSON(path.join(DATA, 'jnkindi-rwanda.json'));

/* index jnkindi cells/villages by district|sector */
const cellsBySector = new Map();
for (const row of villagesRaw) {
  const dKey = norm(row.district_name);
  let sName = norm(row.sector_name);
  sName = SECTOR_ALIASES[sName] || sName;
  const key = dKey + '|' + sName;
  if (!cellsBySector.has(key)) cellsBySector.set(key, new Map());
  const cells = cellsBySector.get(key);
  const cName = (row.cell_name || '').trim();
  if (!cName) continue;
  if (!cells.has(cName)) cells.set(cName, { code: String(row.cell_code || ''), villages: [] });
  const vName = (row.village_name || '').trim();
  if (vName && !cells.get(cName).villages.some((v) => v.name === vName)) {
    cells.get(cName).villages.push({ code: String(row.village_code || ''), name: vName });
  }
}

const districtsByProvince = new Map();
for (const d of districtsRaw) {
  const pId = d.parent && d.parent.id;
  if (!districtsByProvince.has(pId)) districtsByProvince.set(pId, []);
  districtsByProvince.get(pId).push(d);
}
const sectorsByDistrict = new Map();
for (const s of sectorsRaw) {
  const dId = s.parent && s.parent.id;
  if (!sectorsByDistrict.has(dId)) sectorsByDistrict.set(dId, []);
  sectorsByDistrict.get(dId).push(s);
}

let cellCount = 0;
let villageCount = 0;
let unmatchedSectors = [];

const provinces = provincesRaw.map((p) => {
  const ds = (districtsByProvince.get(p.id) || []).map((d) => {
    const ss = (sectorsByDistrict.get(d.id) || []).map((s) => {
      const key = norm(d.name.en) + '|' + norm(s.name.en);
      const cellMap = cellsBySector.get(key);
      let cells = [];
      if (cellMap) {
        cells = [...cellMap.entries()].map(([name, c]) => ({
          code: c.code,
          name,
          villages: c.villages.slice().sort((a, b) => a.name.localeCompare(b.name)),
        }));
        cells.sort((a, b) => a.name.localeCompare(b.name));
        villageCount += cells.reduce((n, c) => n + c.villages.length, 0);
        cellCount += cells.length;
      } else {
        unmatchedSectors.push(d.name.en + ' / ' + s.name.en);
      }
      return {
        id: s.id,
        name: s.name.en,
        localName: s.name.local,
        slug: s.name.slug,
        lat: num(s.geo && s.geo.lat),
        lon: num(s.geo && s.geo.lon),
        cells,
      };
    });
    ss.sort((a, b) => a.name.localeCompare(b.name));
    return {
      id: d.id,
      name: d.name.en,
      localName: d.name.local,
      slug: d.name.slug,
      lat: num(d.geo && d.geo.lat),
      lon: num(d.geo && d.geo.lon),
      sectors: ss,
    };
  });
  ds.sort((a, b) => a.name.localeCompare(b.name));
  return {
    id: p.id,
    name: p.name.en,
    localName: p.name.local,
    slug: p.name.slug,
    lat: num(p.geo && p.geo.lat),
    lon: num(p.geo && p.geo.lon),
    districts: ds,
  };
});
provinces.sort((a, b) => a.name.localeCompare(b.name));

const divisions = {
  source: {
    divisions: 'Open Admin Data — https://openadmindata.org/rw/ (CC BY 4.0)',
    cellsVillages: 'github.com/jnkindi/rwanda-locations-json',
    attribution: 'Rwanda administrative divisions — cite https://github.com/open-admin-data/rwanda-administrative-divisions',
  },
  generatedAt: new Date().toISOString(),
  counts: {
    provinces: provinces.length,
    districts: provinces.reduce((n, p) => n + p.districts.length, 0),
    sectors: provinces.reduce((n, p) => n + p.districts.reduce((m, d) => m + d.sectors.length, 0), 0),
    cells: cellCount,
    villages: villageCount,
  },
  provinces,
};

writeJSON(path.join(DATA, 'rwanda-divisions.json'), divisions);
console.log('rwanda-divisions.json:', JSON.stringify(divisions.counts));
if (unmatchedSectors.length) console.log('WARNING unmatched sectors:', unmatchedSectors.join('; '));

/* sector centroids for reverse-geocoding places */
const sectorCentroids = [];
for (const p of provinces) {
  for (const d of p.districts) {
    for (const s of d.sectors) {
      if (s.lat == null || s.lon == null) continue;
      sectorCentroids.push({ lat: s.lat, lon: s.lon, province: p.name, district: d.name, sector: s.name, sectorId: s.id });
    }
  }
}

function nearestSector(lat, lon) {
  let best = null;
  let bestD = Infinity;
  for (const s of sectorCentroids) {
    const dLat = s.lat - lat;
    const dLon = s.lon - lon;
    const dist = dLat * dLat + dLon * dLon;
    if (dist < bestD) {
      bestD = dist;
      best = s;
    }
  }
  return best;
}

/* ── 2. Places (schools + OSM POIs) ───────────────────────────────────── */
const TYPE_LABELS = {
  school: 'School',
  market: 'Market',
  hospital: 'Hospital',
  clinic: 'Clinic',
  police: 'Police Station',
  fire_station: 'Fire Station',
};

const places = [];
const seen = new Set();

function addPlace(type, name, lat, lon, extra) {
  if (lat == null || lon == null) return;
  const sec = nearestSector(lat, lon);
  if (!sec) return;
  const dedupeKey = type + '|' + norm(name) + '|' + lat.toFixed(3) + '|' + lon.toFixed(3);
  if (seen.has(dedupeKey)) return;
  seen.add(dedupeKey);
  places.push({
    id: (extra && extra.osmId) ? type + ':' + extra.osmId : type + ':' + places.length,
    type,
    name,
    lat,
    lon,
    province: sec.province,
    district: sec.district,
    sector: sec.sector,
    sectorId: sec.sectorId,
    osmId: (extra && extra.osmId) || null,
    tags: (extra && extra.tags) || undefined,
  });
}

/* schools from export.geojson (polygons/points) */
const geoPathCandidates = [
  path.join(ROOT, 'client', 'src', 'components', 'export.geojson'),
  path.join(DATA, 'export.geojson'),
];
const geoPath = geoPathCandidates.find((p) => fs.existsSync(p));
if (geoPath) {
  const geo = readJSON(geoPath);
  for (const f of geo.features || []) {
    const props = f.properties || {};
    if (props.amenity !== 'school') continue;
    let name = props['name:en'] || props.name;
    let lat = null;
    let lon = null;
    const g = f.geometry || {};
    if (g.type === 'Point' && Array.isArray(g.coordinates)) {
      lon = num(g.coordinates[0]);
      lat = num(g.coordinates[1]);
    } else if ((g.type === 'Polygon' || g.type === 'MultiPolygon') && g.coordinates) {
      const ring = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0];
      if (Array.isArray(ring) && ring.length) {
        let lngSum = 0;
        let latSum = 0;
        for (const c of ring) {
          lngSum += c[0];
          latSum += c[1];
        }
        lon = lngSum / ring.length;
        lat = latSum / ring.length;
      }
    }
    if (!name && lat != null) {
      const sec = nearestSector(lat, lon);
      name = 'School — ' + ((sec && (sec.sector + ', ' + sec.district)) || 'Rwanda');
    }
    if (!name) continue;
    addPlace('school', name, lat, lon, { osmId: props['@id'] || null });
  }
}
console.log('schools from geojson:', places.filter((p) => p.type === 'school').length);

/* other POIs from OSM overpass dump */
const osmPath = path.join(DATA, 'osm-places-raw.json');
if (fs.existsSync(osmPath)) {
  const osm = readJSON(osmPath);
  const typeMap = { marketplace: 'market', police: 'police', hospital: 'hospital', clinic: 'clinic', fire_station: 'fire_station' };
  for (const el of osm.elements || []) {
    const tags = el.tags || {};
    const osmType = tags.amenity;
    const type = typeMap[osmType];
    if (!type) continue;
    const lat = num(el.lat != null ? el.lat : el.center && el.center.lat);
    const lon = num(el.lon != null ? el.lon : el.center && el.center.lon);
    if (lat == null || lon == null) continue;
    let name = tags['name:en'] || tags.name || tags['name:rw'];
    if (!name) {
      const sec = nearestSector(lat, lon);
      if (!sec) continue;
      name = TYPE_LABELS[type] + ' — ' + sec.sector + ', ' + sec.district;
    }
    const keepTags = {};
    for (const k of ['phone', 'operator', 'healthcare', 'emergency', 'opening_hours', 'website', 'addr:street', 'addr:city']) {
      if (tags[k]) keepTags[k] = tags[k];
    }
    addPlace(type, name, lat, lon, { osmId: String(el.id), tags: Object.keys(keepTags).length ? keepTags : undefined });
  }
}

places.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
const placeCounts = {};
for (const p of places) placeCounts[p.type] = (placeCounts[p.type] || 0) + 1;

const placesDoc = {
  source: {
    schools: 'OpenStreetMap via overpass (geojson export)',
    other: 'OpenStreetMap via overpass (ODbL)',
    divisions: 'Open Admin Data — https://openadmindata.org/rw/ (CC BY 4.0)',
  },
  generatedAt: new Date().toISOString(),
  counts: placeCounts,
  total: places.length,
  places,
};
writeJSON(path.join(DATA, 'rwanda-places.json'), placesDoc);
console.log('rwanda-places.json:', JSON.stringify(placeCounts), 'total', places.length);

/* ── 3. Client module (provinces → cells, no villages) ────────────────── */
const clientProvinces = provinces.map((p) => ({
  id: p.id,
  name: p.name,
  slug: p.slug,
  districts: p.districts.map((d) => ({
    id: d.id,
    name: d.name,
    slug: d.slug,
    sectors: d.sectors.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      cells: s.cells.map((c) => c.name),
    })),
  })),
}));

const clientModule = `/* Generated by server/build-locations.js — do not edit by hand.
 * Administrative divisions: Open Admin Data (https://openadmindata.org/rw/, CC BY 4.0)
 * Cells & villages: github.com/jnkindi/rwanda-locations-json
 * Villages are loaded on demand from /api/locations/divisions.
 */
export const RWANDA_DIVISIONS = ${JSON.stringify(clientProvinces)};

export const RWANDA_PROVINCES = RWANDA_DIVISIONS.map((p) => p.name);

export const RWANDA_DISTRICTS = RWANDA_DIVISIONS.reduce((acc, p) => {
  acc[p.name] = p.districts.map((d) => d.name);
  return acc;
}, {});

export function getDistricts(province) {
  const p = RWANDA_DIVISIONS.find((x) => x.name === province);
  return p ? p.districts : [];
}

export function getSectors(province, district) {
  const d = getDistricts(province).find((x) => x.name === district);
  return d ? d.sectors : [];
}

export function getCells(province, district, sector) {
  const s = getSectors(province, district).find((x) => x.name === sector);
  return s ? s.cells : [];
}
`;

const clientDataDir = path.join(ROOT, 'client', 'src', 'data');
if (!fs.existsSync(clientDataDir)) fs.mkdirSync(clientDataDir, { recursive: true });
fs.writeFileSync(path.join(clientDataDir, 'rwandaLocations.js'), clientModule);
console.log('client/src/data/rwandaLocations.js written');
