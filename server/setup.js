// One Rwanda Supabase Setup Script
// Run: node setup.js
//
// This will:
//   1. Copy @supabase/* from client/node_modules if missing
//   2. Run the migration SQL against Supabase
//   3. Seed demo data

require('dotenv').config();
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// ── 1. Install package (copy from client) ──
async function step1() {
  console.log('\n📦 Step 1: Ensure @supabase/supabase-js is installed...');
  const serverSupabase = path.join(ROOT, 'server', 'node_modules', '@supabase');
  const clientSupabase = path.join(ROOT, 'client', 'node_modules', '@supabase');

  if (fs.existsSync(serverSupabase)) {
    console.log('   ✅ Already installed in server/node_modules');
    return;
  }

  if (!fs.existsSync(clientSupabase)) {
    console.log('   ⚠️  Not found in client/node_modules either.');
    console.log('   Run: cd client && npm install');
    console.log('   Then run this script again.');
    return;
  }

  console.log('   Copying @supabase/* from client to server...');
  const packages = ['supabase-js', 'auth-js', 'functions-js', 'postgrest-js', 'realtime-js', 'storage-js'];
  fs.mkdirSync(serverSupabase, { recursive: true });

  function copyDir(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    for (const e of fs.readdirSync(src)) {
      const s = path.join(src, e), d = path.join(dest, e);
      if (fs.statSync(s).isDirectory()) copyDir(s, d);
      else fs.copyFileSync(s, d);
    }
  }

  for (const pkg of packages) {
    const src = path.join(clientSupabase, pkg);
    if (fs.existsSync(src)) {
      copyDir(src, path.join(serverSupabase, pkg));
      console.log(`   ✅ ${pkg}`);
    }
  }
  console.log('   ✅ Package ready');
}

// ── 2. Run SQL migration ──
async function step2() {
  console.log('\n🗄️  Step 2: Run database migration...');
  const { createClient } = require('@supabase/supabase-js');

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;

  if (!url || !key) {
    console.log('   ⚠️  SUPABASE_URL or SUPABASE_SERVICE_KEY not set in .env');
    console.log('   Make sure server/.env has both values.');
    return;
  }

  const sql = fs.readFileSync(path.join(__dirname, 'supabase', 'migration.sql'), 'utf8');

  // Use the Supabase Management API via pg_migrations or direct SQL
  // The service_role key allows running SQL via the REST API
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  // Try running via supabase.rpc if the pgm extension is available
  try {
    const { error } = await supabase.rpc('exec_sql', { sql_text: sql });
    if (!error) {
      console.log('   ✅ Migration executed successfully');
      return;
    }
  } catch (_) {
    // Fallback: try individual table creation
  }

  // Try direct REST API approach (requires service_role key)
  try {
    const response = await fetch(`${url}/rest/v1/rpc/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': key,
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify({ sql_text: sql }),
    });
    if (response.ok) {
      console.log('   ✅ Migration executed successfully');
      return;
    }
  } catch (_) {}

  console.log('   ⚠️  Could not run migration automatically.');
  console.log('   Please paste server/supabase/migration.sql into Supabase SQL Editor.');
  console.log('   URL: https://supabase.com/dashboard/project/ckourpimvojztmzfklun/sql/new');
}

// ── 3. Seed data ──
async function step3() {
  console.log('\n🌱 Step 3: Seed demo data...');
  try {
    require('./supabase/seed');
  } catch (e) {
    console.log('   ⚠️  Seed skipped:', e.message);
  }
}

async function main() {
  console.log('========================================');
  console.log('  One Rwanda — Supabase Setup');
  console.log('========================================');

  await step1();
  await step2();
  await step3();

  console.log('\n========================================');
  console.log('  Setup complete!');
  console.log('  Next: npm start (in server/)');
  console.log('========================================\n');
}

main().catch(console.error);
