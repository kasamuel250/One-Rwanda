// Run: node copy-supabase.js
// Copies @supabase/* packages from client/node_modules to server/node_modules

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'client', 'node_modules', '@supabase');
const DEST = path.join(ROOT, 'server', 'node_modules', '@supabase');

const packages = [
  'supabase-js',
  'auth-js',
  'functions-js',
  'postgrest-js',
  'realtime-js',
  'storage-js',
];

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src)) {
    const srcPath = path.join(src, entry);
    const destPath = path.join(dest, entry);
    if (fs.statSync(srcPath).isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

if (!fs.existsSync(SRC)) {
  console.error('ERROR: Client @supabase not found at', SRC);
  console.error('Make sure client/node_modules exists (run "cd client && npm install")');
  process.exit(1);
}

if (fs.existsSync(DEST)) {
  console.log('@supabase already exists in server/node_modules. Removing first...');
  fs.rmSync(DEST, { recursive: true, force: true });
}

fs.mkdirSync(DEST, { recursive: true });

for (const pkg of packages) {
  const srcPkg = path.join(SRC, pkg);
  const destPkg = path.join(DEST, pkg);
  if (!fs.existsSync(srcPkg)) {
    console.warn(`  ⚠️  ${pkg} not found in client/node_modules/@supabase`);
    continue;
  }
  copyDir(srcPkg, destPkg);
  console.log(`  ✅ ${pkg}`);
}

console.log('\nDone. @supabase/supabase-js is ready in server/node_modules');
