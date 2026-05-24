const fs = require('fs');
const src = fs.readFileSync('D:\\KASAMUEL250\\KAPERE OB\\projects\\onerwanda\\server\\seed-schools.js', 'utf8');
const start = src.indexOf('const SCHOOLS = [');
const end = src.indexOf('];', start) + 2;
const arrayStr = src.slice(start + 'const SCHOOLS = '.length, end);
const schools = eval(arrayStr);
const result = schools.map((s, i) => {
  const obj = { id: 'fb-' + (i + 1), name: s.name, location: s.location, district: s.district, sector: s.sector, province: s.province, type: s.type, category: s.category, combinations: s.combinations, students: s.students };
  if (s.trades) obj.trades = s.trades;
  return JSON.stringify(obj);
}).join(',\n  ');
const output = 'const FALLBACK_SCHOOLS = [\n  ' + result + '\n];';
console.log('Total schools: ' + schools.length);
fs.writeFileSync('D:\\KASAMUEL250\\KAPERE OB\\projects\\onerwanda\\temp-output.txt', output, 'utf8');
console.log('Done');
