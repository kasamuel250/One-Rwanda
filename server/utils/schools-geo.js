const fs = require('fs');
const path = require('path');

const GEOJSON_PATHS = [
  path.resolve(__dirname, '..', 'data', 'export.geojson'),
  path.resolve(__dirname, '..', '..', 'client', 'src', 'components', 'export.geojson'),
];

function findGeoJSON() {
  for (const p of GEOJSON_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  return GEOJSON_PATHS[0];
}

const GEOJSON_PATH = findGeoJSON();

function computeCentroid(geometryOrCoords) {
  /* Accept either a GeoJSON geometry or a bare coordinates array */
  const geometry = geometryOrCoords && geometryOrCoords.type ? geometryOrCoords : null;
  const coordinates = geometry ? geometry.coordinates : geometryOrCoords;

  if (geometry && geometry.type === 'Point' && Array.isArray(coordinates)) {
    return { lat: coordinates[1], lng: coordinates[0] };
  }

  let ring = coordinates;
  if (geometry && geometry.type === 'MultiPolygon' && Array.isArray(coordinates)) {
    ring = coordinates[0][0];
  } else if (Array.isArray(coordinates) && Array.isArray(coordinates[0]) && Array.isArray(coordinates[0][0])) {
    ring = coordinates[0][0];
  } else if (Array.isArray(coordinates) && Array.isArray(coordinates[0])) {
    ring = coordinates[0];
  }
  if (!Array.isArray(ring) || !ring.length || !Array.isArray(ring[0])) {
    return { lat: null, lng: null };
  }
  let latSum = 0, lngSum = 0, count = 0;
  for (const coord of ring) {
    lngSum += coord[0];
    latSum += coord[1];
    count++;
  }
  return { lat: latSum / count, lng: lngSum / count };
}

function extractSchools() {
  try {
    if (!fs.existsSync(GEOJSON_PATH)) {
      return { features: [], total: 0 };
    }
    const raw = fs.readFileSync(GEOJSON_PATH, 'utf-8');
    const geojson = JSON.parse(raw);

    const schools = geojson.features
      .filter((f) => f.properties && f.properties.amenity === 'school')
      .map((f, idx) => {
        const props = f.properties;
        const name = props['name:en'] || props.name || `School ${idx + 1}`;
        const centroid = computeCentroid(f.geometry);
        return {
          id: props['@id'] || `geo-${idx}`,
          osmId: props['@id'] || null,
          name,
          nameFr: props['name:fr'] || null,
          building: props.building || null,
          designation: props.designation || null,
          religion: props.religion || null,
          denomination: props.denomination || null,
          website: props.website || null,
          street: props['addr:street'] || null,
          housenumber: props['addr:housenumber'] || null,
          checkDate: props['check_date'] || null,
          latitude: centroid.lat,
          longitude: centroid.lng,
          centroid,
          geometry: f.geometry,
        };
      });

    return {
      features: schools,
      total: schools.length,
      source: 'OpenStreetMap (overpass-turbo)',
      timestamp: geojson.timestamp,
      copyright: geojson.copyright,
    };
  } catch (err) {
    console.error('Error parsing schools GeoJSON:', err.message);
    return { features: [], total: 0, error: err.message };
  }
}

function getSchoolsByProximity(lat, lng, radiusKm = 10) {
  const { features } = extractSchools();
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;

  return features
    .map((s) => {
      const dLat = toRad(s.latitude - lat);
      const dLng = toRad(s.longitude - lng);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat)) * Math.cos(toRad(s.latitude)) * Math.sin(dLng / 2) ** 2;
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const dist = R * c;
      return { ...s, distanceKm: Math.round(dist * 100) / 100 };
    })
    .filter((s) => s.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

function getSchoolsCount() {
  return extractSchools().total;
}

function getSchoolsAsGeoJSON() {
  const data = extractSchools();
  return {
    type: 'FeatureCollection',
    features: data.features.map((s) => ({
      type: 'Feature',
      properties: {
        name: s.name,
        osmId: s.osmId,
        designation: s.designation,
        building: s.building,
        street: s.street,
      },
      geometry: {
        type: 'Point',
        coordinates: [s.longitude, s.latitude],
      },
    })),
    total: data.total,
    source: data.source,
    timestamp: data.timestamp,
  };
}

module.exports = { extractSchools, getSchoolsByProximity, getSchoolsCount, getSchoolsAsGeoJSON };
