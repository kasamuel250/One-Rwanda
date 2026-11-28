const fs = require('fs');
const path = require('path');

const src = path.resolve(__dirname, '..', 'client', 'src', 'components', 'export.geojson');
const dest = path.resolve(__dirname, 'data', 'export.geojson');

try {
  if (!fs.existsSync(src)) {
    console.error('Source not found:', src);
    process.exit(1);
  }
  fs.copyFileSync(src, dest);
  console.log('Copied export.geojson to server/data/');
} catch (err) {
  console.error('Failed to copy:', err.message);
}
