require('dotenv').config();
const supabase = require('./supabase/index');
const { extractSchools } = require('./utils/schools-geo');

async function seed() {
  const { features, total, source, timestamp } = extractSchools();

  console.log(`Seeding ${total} schools from GeoJSON (${source})...`);
  console.log(`Data timestamp: ${timestamp}`);

  let inserted = 0;
  let skipped = 0;

  for (const school of features) {
    const { error } = await supabase.from('schools').upsert({
      name: school.name,
      location: `${school.latitude.toFixed(4)}, ${school.longitude.toFixed(4)}`,
      district: null,
      sector: null,
      province: null,
      type: 'Public',
      category: 'academic',
      combinations: [],
      students: 0,
      latitude: school.latitude,
      longitude: school.longitude,
      osm_id: school.osmId,
      source: 'openstreetmap',
      designation: school.designation || null,
      building: school.building || null,
    }, { onConflict: 'osm_id', ignoreDuplicates: false });

    if (error) {
      console.error(`Error inserting ${school.name}:`, error.message);
      skipped++;
    } else {
      inserted++;
    }
  }

  console.log(`Done! Inserted: ${inserted}, Skipped: ${skipped}, Total from GeoJSON: ${total}`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
