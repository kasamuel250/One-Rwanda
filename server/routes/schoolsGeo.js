const express = require('express');
const router = express.Router();
const { extractSchools, getSchoolsByProximity, getSchoolsCount, getSchoolsAsGeoJSON } = require('../utils/schools-geo');

router.get('/', (req, res) => {
  const { lat, lng, radius } = req.query;

  if (lat && lng) {
    const results = getSchoolsByProximity(parseFloat(lat), parseFloat(lng), radius ? parseFloat(radius) : 10);
    return res.json({ features: results, total: results.length });
  }

  const data = extractSchools();
  res.json(data);
});

router.get('/geojson', (req, res) => {
  const geojson = getSchoolsAsGeoJSON();
  res.json(geojson);
});

router.get('/count', (req, res) => {
  res.json({ total: getSchoolsCount() });
});

router.get('/nearby', (req, res) => {
  const { lat, lng, radius } = req.query;
  if (!lat || !lng) {
    return res.status(400).json({ message: 'lat and lng are required' });
  }
  const results = getSchoolsByProximity(parseFloat(lat), parseFloat(lng), radius ? parseFloat(radius) : 10);
  res.json({ features: results, total: results.length });
});

module.exports = router;
