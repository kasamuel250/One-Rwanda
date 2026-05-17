// Run directly SQL against Supabase using the service_role key
// Usage: node migrate.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const sql = fs.readFileSync(path.join(__dirname, 'supabase', 'migration.sql'), 'utf8');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;

if (!url || !key) {
  console.error('❌ SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in .env');
  process.exit(1);
}

async function run() {
  // Approach 1: Supabase SQL endpoint via fetch
  console.log('Running migration...');
  try {
    const res = await fetch(`${url}/rest/v1/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Prefer': 'params=single-object',
      },
      body: JSON.stringify({ query: sql }),
    });
    console.log(`Status: ${res.status}`);
    const text = await res.text();
    if (res.ok) {
      console.log('✅ Migration complete');
    } else {
      console.log('⚠️  REST API failed, trying alternative...');
      console.log('Response:', text.substring(0, 500));
    }
  } catch (err) {
    console.error('Fetch error:', err.message);
    console.log('\n⚠️  Could not auto-migrate. Please run this SQL manually:');
    console.log('   Go to: https://supabase.com/dashboard/project/ckourpimvojztmzfklun/sql/new');
    console.log('   And paste the contents of server/supabase/migration.sql');
  }
}

run();
