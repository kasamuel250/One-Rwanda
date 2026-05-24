require('dotenv').config();
const supabase = require('./supabase/index');

const SCHOOLS = [
  // ==================== KIGALI CITY ====================
  // Gasabo District (15 sectors)
  { name: 'FAWE Girls School', location: 'Gishushu', district: 'Gasabo', sector: 'Gishushu', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB','MCE','LFK','HEG','MEG'], students: 1200 },
  { name: 'Lycée de Kigali', location: 'Kacyiru', district: 'Gasabo', sector: 'Kacyiru', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB','MCE','LFK','HEG'], students: 1500 },
  { name: 'College de la Paix', location: 'Kacyiru', district: 'Gasabo', sector: 'Kacyiru', province: 'Kigali City', type: 'Private', category: 'academic', combinations: ['PCM','PCB','MCB','LFK','HEG'], students: 700 },
  { name: 'ESSI Kigali', location: 'Kacyiru', district: 'Gasabo', sector: 'Kacyiru', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB','MCE'], students: 1100 },
  { name: 'GS Kagugu', location: 'Kagugu', district: 'Gasabo', sector: 'Kagugu', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 620 },
  { name: 'GS Apape Kimironko', location: 'Kimironko', district: 'Gasabo', sector: 'Kimironko', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG','MEG'], students: 780 },
  { name: 'GS Kinyinya', location: 'Kinyinya', district: 'Gasabo', sector: 'Kinyinya', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 540 },
  { name: 'GS Busanza', location: 'Busanza', district: 'Gasabo', sector: 'Busanza', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['MCB','LFK','MEG'], students: 480 },
  { name: 'GS Gisimenti', location: 'Gisimenti', district: 'Gasabo', sector: 'Gisimenti', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB'], students: 520 },
  { name: 'GS Gatsata', location: 'Gatsata', district: 'Gasabo', sector: 'Gatsata', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['LFK','HEG','MEG'], students: 390 },
  { name: 'GS Nduba', location: 'Nduba', district: 'Gasabo', sector: 'Nduba', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 360 },
  { name: 'GS Jabana', location: 'Jabana', district: 'Gasabo', sector: 'Jabana', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 310 },
  { name: 'GS Bumbogo', location: 'Bumbogo', district: 'Gasabo', sector: 'Bumbogo', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 290 },
  { name: 'GS Gikingo', location: 'Gikingo', district: 'Gasabo', sector: 'Gikingo', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 340 },
  { name: 'GS Rwampara', location: 'Rwampara', district: 'Gasabo', sector: 'Rwampara', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 270 },
  { name: 'Green Hills Academy', location: 'Nyarutarama', district: 'Gasabo', sector: 'Nyarutarama', province: 'Kigali City', type: 'Private', category: 'academic', combinations: ['PCM','PCB','MCB','MCE','LFK','HEG','MEG'], students: 900 },
  { name: 'Ecole Internationale de Kigali', location: 'Nyarutarama', district: 'Gasabo', sector: 'Nyarutarama', province: 'Kigali City', type: 'Private', category: 'academic', combinations: ['PCM','PCB','MCB','MCE','HEG'], students: 680 },
  { name: 'GS Remera', location: 'Remera', district: 'Gasabo', sector: 'Remera', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG','MEG'], students: 560 },
  { name: 'GS Ndera', location: 'Ndera', district: 'Gasabo', sector: 'Ndera', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 430 },
  { name: 'SIFA Girls School', location: 'Kibagabaga', district: 'Gasabo', sector: 'Kibagabaga', province: 'Kigali City', type: 'Private', category: 'academic', combinations: ['PCB','MCB','LFK','HEG'], students: 480 },
  { name: 'GS Kicukiro', location: 'Kicukiro', district: 'Kicukiro', sector: 'Kicukiro', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG','HEG'], students: 920 },
  { name: 'GS Simon Kimanzi', location: 'Kicukiro', district: 'Kicukiro', sector: 'Kicukiro', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB','MCE','LFK'], students: 880 },
  // Kicukiro District (10 sectors)
  { name: 'GS Kinunga', location: 'Kinunga', district: 'Kicukiro', sector: 'Kicukiro', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 580 },
  { name: 'GS Kanombe', location: 'Kanombe', district: 'Kicukiro', sector: 'Kanombe', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 610 },
  { name: 'GS Niboye', location: 'Niboye', district: 'Kicukiro', sector: 'Niboye', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['MCB','LFK','MEG'], students: 450 },
  { name: 'GS Gahanga', location: 'Gahanga', district: 'Kicukiro', sector: 'Gahanga', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 330 },
  { name: 'GS Masaka', location: 'Masaka', district: 'Kicukiro', sector: 'Masaka', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['LFK','HEG','MEG'], students: 410 },
  { name: 'GS Kigarama', location: 'Kigarama', district: 'Kicukiro', sector: 'Kigarama', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 370 },
  { name: 'GS Rwimbogo', location: 'Rwimbogo', district: 'Kicukiro', sector: 'Kicukiro', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 250 },
  { name: 'GS Gikondo', location: 'Gikondo', district: 'Kicukiro', sector: 'Gikondo', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 320 },
  { name: 'ETO Kicukiro', location: 'Kicukiro', district: 'Kicukiro', sector: 'Kicukiro', province: 'Kigali City', type: 'Public', category: 'tvet', combinations: ['BDC','ELT','MEC','ICT'], students: 1100, trades: 'Building & Construction, Electronics, Mechanics, ICT' },
  { name: 'Ecole Technique St Joseph', location: 'Kicukiro', district: 'Kicukiro', sector: 'Kicukiro', province: 'Kigali City', type: 'Private', category: 'tvet', combinations: ['CMP','BDC','FDT'], students: 480, trades: 'Carpentry, Building & Construction, Fashion Design' },
  // Nyarugenge District (10 sectors)
  { name: 'GS Saint André', location: 'Nyamirambo', district: 'Nyarugenge', sector: 'Nyamirambo', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB','LFK','HEG','MEG'], students: 1100 },
  { name: 'College Saint André', location: 'Nyamirambo', district: 'Nyarugenge', sector: 'Nyamirambo', province: 'Kigali City', type: 'Private', category: 'academic', combinations: ['PCM','PCB','MCB','LFK','HEG'], students: 800 },
  { name: 'GS Nyamirambo', location: 'Nyamirambo', district: 'Nyarugenge', sector: 'Nyamirambo', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','MEG'], students: 650 },
  { name: 'GS Rwezamenyo', location: 'Rwezamenyo', district: 'Nyarugenge', sector: 'Rwezamenyo', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['LFK','HEG','MEG'], students: 420 },
  { name: 'GS Kanyinya', location: 'Kanyinya', district: 'Nyarugenge', sector: 'Kanyinya', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 310 },
  { name: 'GS Nyarugenge', location: 'Nyarugenge', district: 'Nyarugenge', sector: 'Nyarugenge', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 490 },
  { name: 'GS Kimisagara', location: 'Kimisagara', district: 'Nyarugenge', sector: 'Kimisagara', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['MCB','LFK','MEG'], students: 460 },
  { name: 'GS Mahama', location: 'Mahama', district: 'Nyarugenge', sector: 'Mahama', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 280 },
  { name: 'GS Kivugiza', location: 'Kivugiza', district: 'Nyarugenge', sector: 'Kivugiza', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 300 },
  { name: 'GS Gitega', location: 'Gitega', district: 'Nyarugenge', sector: 'Gitega', province: 'Kigali City', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 380 },
  { name: 'CST Kigali', location: 'Nyamirambo', district: 'Nyarugenge', sector: 'Nyamirambo', province: 'Kigali City', type: 'Private', category: 'tvet', combinations: ['ICT','ELT','BDC','MEC'], students: 850, trades: 'ICT, Electronics, Building & Construction, Mechanics' },

  // ==================== NORTHERN PROVINCE ====================
  // Musanze District (15 sectors)
  { name: 'GS Muhoza', location: 'Muhoza', district: 'Musanze', sector: 'Muhoza', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 740 },
  { name: 'GS Musanze', location: 'Musanze Town', district: 'Musanze', sector: 'Musanze', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB','HEG','MEG'], students: 820 },
  { name: 'GS Cyuve', location: 'Cyuve', district: 'Musanze', sector: 'Cyuve', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 460 },
  { name: 'GS Gacaca', location: 'Gacaca', district: 'Musanze', sector: 'Gacaca', province: 'Northern', type: 'Public', category: 'academic', combinations: ['MCB','LFK','MEG'], students: 390 },
  { name: 'College APE Rugunga', location: 'Rugunga', district: 'Musanze', sector: 'Musanze', province: 'Northern', type: 'Private', category: 'academic', combinations: ['PCM','PCB','MCB'], students: 420 },
  { name: 'GS Shingiro', location: 'Shingiro', district: 'Musanze', sector: 'Shingiro', province: 'Northern', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 310 },
  { name: 'GS Kinigi', location: 'Kinigi', district: 'Musanze', sector: 'Kinigi', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 280 },
  { name: 'GS Nyange', location: 'Nyange', district: 'Musanze', sector: 'Nyange', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 340 },
  { name: 'GS Remera Rukoma', location: 'Remera', district: 'Musanze', sector: 'Remera', province: 'Northern', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 290 },
  { name: 'ETO Ruhengeri', location: 'Ruhengeri', district: 'Musanze', sector: 'Musanze', province: 'Northern', type: 'Public', category: 'tvet', combinations: ['BDC','ELT','HSP'], students: 670, trades: 'Building & Construction, Electronics, Hospitality' },
  { name: 'GS Musanze Technical', location: 'Musanze Town', district: 'Musanze', sector: 'Musanze', province: 'Northern', type: 'Public', category: 'tvet', combinations: ['ELT','BDC','HSP'], students: 430, trades: 'Electronics, Building & Construction, Hospitality' },
  // Burera District (9 sectors)
  { name: 'GS Burera', location: 'Burera Town', district: 'Burera', sector: 'Burera', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 450 },
  { name: 'GS Cyanika', location: 'Cyanika', district: 'Burera', sector: 'Cyanika', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','MEG'], students: 380 },
  { name: 'GS Butaro', location: 'Butaro', district: 'Burera', sector: 'Butaro', province: 'Northern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 340 },
  { name: 'GS Rushaki', location: 'Rushaki', district: 'Burera', sector: 'Rushaki', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 290 },
  { name: 'GS Kinyababa', location: 'Kinyababa', district: 'Burera', sector: 'Kinyababa', province: 'Northern', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 260 },
  { name: 'GS Ruhunde', location: 'Ruhunde', district: 'Burera', sector: 'Ruhunde', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 240 },
  // Gakenke District (8 sectors)
  { name: 'GS Gakenke', location: 'Gakenke Town', district: 'Gakenke', sector: 'Gakenke', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 420 },
  { name: 'GS Muyongwe', location: 'Muyongwe', district: 'Gakenke', sector: 'Muyongwe', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 310 },
  { name: 'GS Ruli', location: 'Ruli', district: 'Gakenke', sector: 'Ruli', province: 'Northern', type: 'Public', category: 'academic', combinations: ['MCB','HEG','MEG'], students: 370 },
  { name: 'GS Nemba', location: 'Nemba', district: 'Gakenke', sector: 'Nemba', province: 'Northern', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 260 },
  { name: 'GS Rushashi', location: 'Rushashi', district: 'Gakenke', sector: 'Rushashi', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 300 },
  // Gicumbi District (8 sectors)
  { name: 'GS Byumba', location: 'Byumba Town', district: 'Gicumbi', sector: 'Byumba', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG','MEG'], students: 580 },
  { name: 'GS Kivuye', location: 'Kivuye', district: 'Gicumbi', sector: 'Kivuye', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 320 },
  { name: 'GS Nyamiyaga', location: 'Nyamiyaga', district: 'Gicumbi', sector: 'Nyamiyaga', province: 'Northern', type: 'Public', category: 'academic', combinations: ['MCB','HEG','MEG'], students: 350 },
  { name: 'GS Rutare', location: 'Rutare', district: 'Gicumbi', sector: 'Rutare', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 290 },
  { name: 'Ecole Technique St François', location: 'Gicumbi Town', district: 'Gicumbi', sector: 'Byumba', province: 'Northern', type: 'Private', category: 'tvet', combinations: ['CMP','BDC','AGR'], students: 410, trades: 'Carpentry, Building & Construction, Agriculture' },
  { name: 'ETO Byumba Technical', location: 'Byumba', district: 'Gicumbi', sector: 'Byumba', province: 'Northern', type: 'Public', category: 'tvet', combinations: ['MEC','BDC','ELT'], students: 480, trades: 'Mechanics, Building & Construction, Electronics' },
  // Rulindo District (7 sectors)
  { name: 'GS Rulindo', location: 'Rulindo Town', district: 'Rulindo', sector: 'Rulindo', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 480 },
  { name: 'GS Shyorongi', location: 'Shyorongi', district: 'Rulindo', sector: 'Shyorongi', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 360 },
  { name: 'GS Burega', location: 'Burega', district: 'Rulindo', sector: 'Burega', province: 'Northern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 310 },
  { name: 'GS Tumba', location: 'Tumba', district: 'Rulindo', sector: 'Tumba', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','HEG'], students: 340 },
  { name: 'GS Kinihira', location: 'Kinihira', district: 'Rulindo', sector: 'Kinihira', province: 'Northern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 280 },

  // ==================== SOUTHERN PROVINCE ====================
  // Huye District (12 sectors)
  { name: 'GS Rugobagoba', location: 'Rugobagoba', district: 'Huye', sector: 'Rugobagoba', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 420 },
  { name: 'GS Ibaare', location: 'Ibaare', district: 'Huye', sector: 'Ibaare', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB','LFK','HEG','MEG'], students: 700 },
  { name: 'GS Save', location: 'Save', district: 'Huye', sector: 'Save', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 560 },
  { name: 'GS Nkumba', location: 'Nkumba', district: 'Huye', sector: 'Nkumba', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 380 },
  { name: 'GS Kigoma', location: 'Kigoma', district: 'Huye', sector: 'Kigoma', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 310 },
  { name: 'Institut de Butare', location: 'Butare Town', district: 'Huye', sector: 'Butare', province: 'Southern', type: 'Private', category: 'academic', combinations: ['PCM','PCB','MCB','MCE'], students: 480 },
  { name: 'GS Maraba', location: 'Maraba', district: 'Huye', sector: 'Maraba', province: 'Southern', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 280 },
  { name: 'GS Ruhashya', location: 'Ruhashya', district: 'Huye', sector: 'Ruhashya', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 320 },
  { name: 'GS Mukura', location: 'Mukura', district: 'Huye', sector: 'Mukura', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 270 },
  { name: 'ETO Butare', location: 'Butare', district: 'Huye', sector: 'Butare', province: 'Southern', type: 'Public', category: 'tvet', combinations: ['ELT','BDC','ICT','HSP'], students: 950, trades: 'Electronics, Building & Construction, ICT, Hospitality' },
  { name: 'Ecole Technique St Jean Bosco', location: 'Huye Town', district: 'Huye', sector: 'Butare', province: 'Southern', type: 'Private', category: 'tvet', combinations: ['MEC','ELT','AGR'], students: 520, trades: 'Mechanics, Electronics, Agriculture' },
  { name: 'GS Huye Technical', location: 'Butare', district: 'Huye', sector: 'Butare', province: 'Southern', type: 'Public', category: 'tvet', combinations: ['ELT','MEC','CMP'], students: 350, trades: 'Electronics, Mechanics, Carpentry' },
  // Nyanza District (8 sectors)
  { name: 'GS Nyanza', location: 'Nyanza Town', district: 'Nyanza', sector: 'Nyanza', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 680 },
  { name: 'GS Nyagisozi', location: 'Nyagisozi', district: 'Nyanza', sector: 'Nyagisozi', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 370 },
  { name: 'GS Busasamana', location: 'Busasamana', district: 'Nyanza', sector: 'Busasamana', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','HEG','MEG'], students: 340 },
  { name: 'GS Mukingo', location: 'Mukingo', district: 'Nyanza', sector: 'Mukingo', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 290 },
  { name: 'GS Rwabicuma', location: 'Rwabicuma', district: 'Nyanza', sector: 'Rwabicuma', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 260 },
  { name: 'GS Kibilizi', location: 'Kibilizi', district: 'Nyanza', sector: 'Nyanza', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 310 },
  { name: 'GS Rwesero Technical', location: 'Nyanza Town', district: 'Nyanza', sector: 'Rwesero', province: 'Southern', type: 'Public', category: 'tvet', combinations: ['AGR','BDC','HSP'], students: 600, trades: 'Agriculture, Building & Construction, Hospitality' },
  { name: 'GS Nyanza Technical', location: 'Nyanza Town', district: 'Nyanza', sector: 'Nyanza', province: 'Southern', type: 'Public', category: 'tvet', combinations: ['MEC','AGR','BDC'], students: 490, trades: 'Mechanics, Agriculture, Building & Construction' },
  // Ruhango District (7 sectors)
  { name: 'GS Byimana', location: 'Byimana', district: 'Ruhango', sector: 'Byimana', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB','LFK'], students: 780 },
  { name: 'GS Ruhango', location: 'Ruhango Town', district: 'Ruhango', sector: 'Ruhango', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 550 },
  { name: 'GS Mwendo', location: 'Mwendo', district: 'Ruhango', sector: 'Mwendo', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 410 },
  { name: 'GS Kinazi', location: 'Kinazi', district: 'Ruhango', sector: 'Kinazi', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','MEG'], students: 260 },
  { name: 'GS Bweramana', location: 'Bweramana', district: 'Ruhango', sector: 'Bweramana', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 240 },
  { name: 'GS Ntenyo', location: 'Ntenyo', district: 'Ruhango', sector: 'Ntenyo', province: 'Southern', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 220 },
  // Muhanga District (8 sectors)
  { name: 'GS Saint Joseph Kabgayi', location: 'Kabgayi', district: 'Muhanga', sector: 'Kabgayi', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG','MEG'], students: 950 },
  { name: 'GS Shyogwe', location: 'Shyogwe', district: 'Muhanga', sector: 'Shyogwe', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 650 },
  { name: 'GS Rongi', location: 'Rongi', district: 'Muhanga', sector: 'Rongi', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 360 },
  { name: 'GS Nyarusange', location: 'Nyarusange', district: 'Muhanga', sector: 'Nyarusange', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','LFK','HEG'], students: 340 },
  { name: 'GS Cyeza', location: 'Cyeza', district: 'Muhanga', sector: 'Cyeza', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 280 },
  { name: 'GS Nyamabuye', location: 'Nyamabuye', district: 'Muhanga', sector: 'Nyamabuye', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 300 },
  { name: 'ETO Gitarama', location: 'Gitarama', district: 'Muhanga', sector: 'Kabgayi', province: 'Southern', type: 'Public', category: 'tvet', combinations: ['BDC','CMP','MEC','AGR'], students: 870, trades: 'Building & Construction, Carpentry, Mechanics, Agriculture' },
  { name: 'APACE Muhanga', location: 'Muhanga Town', district: 'Muhanga', sector: 'Nyamabuye', province: 'Southern', type: 'Private', category: 'tvet', combinations: ['ICT','ELT','BDC'], students: 380, trades: 'ICT, Electronics, Building & Construction' },
  // Kamonyi District (8 sectors)
  { name: 'GS Mburabuturo', location: 'Mburabuturo', district: 'Kamonyi', sector: 'Mburabuturo', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','MEG'], students: 500 },
  { name: 'GS Kamonyi', location: 'Kamonyi Town', district: 'Kamonyi', sector: 'Kamonyi', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 430 },
  { name: 'GS Rukoma', location: 'Rukoma', district: 'Kamonyi', sector: 'Rukoma', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','LFK','MEG'], students: 370 },
  { name: 'GS Gacurabwenge', location: 'Gacurabwenge', district: 'Kamonyi', sector: 'Gacurabwenge', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 300 },
  { name: 'GS Kayenzi', location: 'Kayenzi', district: 'Kamonyi', sector: 'Kayenzi', province: 'Southern', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 260 },
  { name: 'GS Runda', location: 'Runda', district: 'Kamonyi', sector: 'Runda', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 280 },
  { name: 'GS Mugina', location: 'Mugina', district: 'Kamonyi', sector: 'Mugina', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 240 },
  // Nyamagabe District (6 sectors)
  { name: 'GS Nyamagabe', location: 'Nyamagabe Town', district: 'Nyamagabe', sector: 'Nyamagabe', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 510 },
  { name: 'GS Gasaka', location: 'Gasaka', district: 'Nyamagabe', sector: 'Gasaka', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 380 },
  { name: 'GS Kitabi', location: 'Kitabi', district: 'Nyamagabe', sector: 'Kitabi', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 320 },
  { name: 'GS Musebeya', location: 'Musebeya', district: 'Nyamagabe', sector: 'Musebeya', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 280 },
  { name: 'GS Kaduha', location: 'Kaduha', district: 'Nyamagabe', sector: 'Kaduha', province: 'Southern', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 230 },
  { name: 'GS Nyamagabe Technical', location: 'Nyamagabe Town', district: 'Nyamagabe', sector: 'Nyamagabe', province: 'Southern', type: 'Public', category: 'tvet', combinations: ['AGR','BDC','HSP'], students: 440, trades: 'Agriculture, Building & Construction, Hospitality' },
  // Nyaruguru District (6 sectors)
  { name: 'GS Kibeho', location: 'Kibeho', district: 'Nyaruguru', sector: 'Kibeho', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 450 },
  { name: 'GS Mata', location: 'Mata', district: 'Nyaruguru', sector: 'Mata', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 340 },
  { name: 'GS Muganza', location: 'Muganza', district: 'Nyaruguru', sector: 'Muganza', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 290 },
  { name: 'GS Cyanika', location: 'Cyanika', district: 'Nyaruguru', sector: 'Cyanika', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 250 },
  { name: 'GS Munini', location: 'Munini', district: 'Nyaruguru', sector: 'Munini', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 220 },
  { name: 'GS Kibeho Technical', location: 'Kibeho', district: 'Nyaruguru', sector: 'Kibeho', province: 'Southern', type: 'Public', category: 'tvet', combinations: ['AGR','BDC'], students: 340, trades: 'Agriculture, Building & Construction' },
  // Gisagara District (7 sectors)
  { name: 'GS Gisagara', location: 'Gisagara Town', district: 'Gisagara', sector: 'Gisagara', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 440 },
  { name: 'GS Mamba', location: 'Mamba', district: 'Gisagara', sector: 'Mamba', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 360 },
  { name: 'GS Kansi', location: 'Kansi', district: 'Gisagara', sector: 'Kansi', province: 'Southern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 310 },
  { name: 'GS Mugombwa', location: 'Mugombwa', district: 'Gisagara', sector: 'Mugombwa', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 260 },
  { name: 'GS Kibilizi', location: 'Kibilizi', district: 'Gisagara', sector: 'Gisagara', province: 'Southern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 240 },

  // ==================== EASTERN PROVINCE ====================
  // Rwamagana District (7 sectors)
  { name: 'GS Rwamagana', location: 'Rwamagana Town', district: 'Rwamagana', sector: 'Rwamagana', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG','MEG'], students: 1050 },
  { name: 'GS Muyumbu', location: 'Muyumbu', district: 'Rwamagana', sector: 'Muyumbu', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 420 },
  { name: 'GS Kigabiro', location: 'Kigabiro', district: 'Rwamagana', sector: 'Kigabiro', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','LFK','MEG'], students: 380 },
  { name: 'GS Rubirizi', location: 'Rubirizi', district: 'Rwamagana', sector: 'Rubirizi', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 310 },
  { name: 'GS Nyakariro', location: 'Nyakariro', district: 'Rwamagana', sector: 'Nyakariro', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 250 },
  { name: 'GS Fumbwe', location: 'Fumbwe', district: 'Rwamagana', sector: 'Fumbwe', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 270 },
  { name: 'ETO Rwamagana', location: 'Rwamagana Town', district: 'Rwamagana', sector: 'Rwamagana', province: 'Eastern', type: 'Public', category: 'tvet', combinations: ['BDC','ELT','ICT','FPT'], students: 730, trades: 'Building & Construction, Electronics, ICT, Food Processing' },
  { name: 'GS Rwamagana TVET', location: 'Rwamagana Town', district: 'Rwamagana', sector: 'Rwamagana', province: 'Eastern', type: 'Public', category: 'tvet', combinations: ['BDC','ELT','FPT'], students: 390, trades: 'Building & Construction, Electronics, Food Processing' },
  // Kayonza District (8 sectors)
  { name: 'GS Kayonza', location: 'Kayonza Town', district: 'Kayonza', sector: 'Kayonza', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 480 },
  { name: 'GS Mukarange', location: 'Mukarange', district: 'Kayonza', sector: 'Mukarange', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 370 },
  { name: 'GS Kabare', location: 'Kabare', district: 'Kayonza', sector: 'Kabare', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 300 },
  { name: 'GS Murundi', location: 'Murundi', district: 'Kayonza', sector: 'Murundi', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 270 },
  { name: 'GS Rwinkwavu', location: 'Rwinkwavu', district: 'Kayonza', sector: 'Rwinkwavu', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 320 },
  { name: 'GS Gahini', location: 'Gahini', district: 'Kayonza', sector: 'Gahini', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 280 },
  { name: 'GS Gahini TVET', location: 'Gahini', district: 'Kayonza', sector: 'Gahini', province: 'Eastern', type: 'Public', category: 'tvet', combinations: ['AGR','BDC','ICT','HSP'], students: 700, trades: 'Agriculture, Building & Construction, ICT, Hospitality' },
  { name: 'GS Rukara Technical', location: 'Rukara', district: 'Kayonza', sector: 'Rukara', province: 'Eastern', type: 'Public', category: 'tvet', combinations: ['AGR','MEC','BDC'], students: 550, trades: 'Agriculture, Mechanics, Building & Construction' },
  { name: 'ETO Kayonza Technical', location: 'Kayonza Town', district: 'Kayonza', sector: 'Kayonza', province: 'Eastern', type: 'Public', category: 'tvet', combinations: ['AGR','BDC','ICT'], students: 370, trades: 'Agriculture, Building & Construction, ICT' },
  // Ngoma District (7 sectors)
  { name: 'GS Ngoma', location: 'Ngoma Town', district: 'Ngoma', sector: 'Ngoma', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG','MEG'], students: 520 },
  { name: 'GS Sake', location: 'Sake', district: 'Ngoma', sector: 'Sake', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 390 },
  { name: 'GS Zaza', location: 'Zaza', district: 'Ngoma', sector: 'Zaza', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 340 },
  { name: 'GS Rukira', location: 'Rukira', district: 'Ngoma', sector: 'Rukira', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 280 },
  { name: 'GS Kibungo', location: 'Kibungo', district: 'Ngoma', sector: 'Kibungo', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 310 },
  { name: 'GS Jarama', location: 'Jarama', district: 'Ngoma', sector: 'Jarama', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 250 },
  { name: 'ETO Kibungo', location: 'Kibungo', district: 'Ngoma', sector: 'Kibungo', province: 'Eastern', type: 'Public', category: 'tvet', combinations: ['AGR','BDC','MEC'], students: 580, trades: 'Agriculture, Building & Construction, Mechanics' },
  // Bugesera District (7 sectors)
  { name: 'GS Nyamata', location: 'Nyamata', district: 'Bugesera', sector: 'Nyamata', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 510 },
  { name: 'GS Rilima', location: 'Rilima', district: 'Bugesera', sector: 'Rilima', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 380 },
  { name: 'GS Ntarama', location: 'Ntarama', district: 'Bugesera', sector: 'Ntarama', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 320 },
  { name: 'GS Shyorongi', location: 'Shyorongi', district: 'Bugesera', sector: 'Shyorongi', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 270 },
  { name: 'GS Mayange', location: 'Mayange', district: 'Bugesera', sector: 'Mayange', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 290 },
  { name: 'GS Mareba', location: 'Mareba', district: 'Bugesera', sector: 'Mareba', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 230 },
  { name: 'ETO Nyamata', location: 'Nyamata', district: 'Bugesera', sector: 'Nyamata', province: 'Eastern', type: 'Public', category: 'tvet', combinations: ['BDC','CMP','AGR'], students: 530, trades: 'Building & Construction, Carpentry, Agriculture' },
  // Nyagatare District (7 sectors)
  { name: 'GS Nyagatare', location: 'Nyagatare Town', district: 'Nyagatare', sector: 'Nyagatare', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG','MEG'], students: 640 },
  { name: 'GS Rwimiyaga', location: 'Rwimiyaga', district: 'Nyagatare', sector: 'Rwimiyaga', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 410 },
  { name: 'GS Karama', location: 'Karama', district: 'Nyagatare', sector: 'Karama', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 350 },
  { name: 'GS Katabagemu', location: 'Katabagemu', district: 'Nyagatare', sector: 'Katabagemu', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 290 },
  { name: 'GS Tabagwe', location: 'Tabagwe', district: 'Nyagatare', sector: 'Tabagwe', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 260 },
  { name: 'GS Rwempasha', location: 'Rwempasha', district: 'Nyagatare', sector: 'Rwempasha', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 240 },
  { name: 'ETO Nyagatare Technical', location: 'Nyagatare Town', district: 'Nyagatare', sector: 'Nyagatare', province: 'Eastern', type: 'Public', category: 'tvet', combinations: ['AGR','MEC','ICT'], students: 560, trades: 'Agriculture, Mechanics, ICT' },
  // Kirehe District (5 sectors)
  { name: 'GS Kirehe', location: 'Kirehe Town', district: 'Kirehe', sector: 'Kirehe', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 440 },
  { name: 'GS Rusumo', location: 'Rusumo', district: 'Kirehe', sector: 'Rusumo', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 340 },
  { name: 'GS Nasho', location: 'Nasho', district: 'Kirehe', sector: 'Nasho', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','MEG'], students: 290 },
  { name: 'GS Kigarama', location: 'Kigarama', district: 'Kirehe', sector: 'Kigarama', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 260 },
  { name: 'GS Mpanga', location: 'Mpanga', district: 'Kirehe', sector: 'Mpanga', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 230 },
  // Gatsibo District (6 sectors)
  { name: 'GS Gatsibo', location: 'Gatsibo Town', district: 'Gatsibo', sector: 'Gatsibo', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 460 },
  { name: 'GS Kiziguro', location: 'Kiziguro', district: 'Gatsibo', sector: 'Kiziguro', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 370 },
  { name: 'GS Murambi', location: 'Murambi', district: 'Gatsibo', sector: 'Murambi', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 310 },
  { name: 'GS Kabarore', location: 'Kabarore', district: 'Gatsibo', sector: 'Kabarore', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 260 },
  { name: 'GS Rwimbogo', location: 'Rwimbogo', district: 'Gatsibo', sector: 'Rwimbogo', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 240 },
  { name: 'GS Gitoki', location: 'Gitoki', district: 'Gatsibo', sector: 'Gitoki', province: 'Eastern', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 220 },

  // ==================== WESTERN PROVINCE ====================
  // Rubavu District (7 sectors)
  { name: 'GS Rubavu', location: 'Rubavu Town', district: 'Rubavu', sector: 'Rubavu', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG','MEG'], students: 680 },
  { name: 'GS Gisenyi', location: 'Gisenyi', district: 'Rubavu', sector: 'Gisenyi', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB','LFK'], students: 560 },
  { name: 'GS Kanama', location: 'Kanama', district: 'Rubavu', sector: 'Kanama', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG'], students: 390 },
  { name: 'GS Nyamyumba', location: 'Nyamyumba', district: 'Rubavu', sector: 'Nyamyumba', province: 'Western', type: 'Public', category: 'academic', combinations: ['MCB','LFK','MEG'], students: 340 },
  { name: 'GS Rugerero', location: 'Rugerero', district: 'Rubavu', sector: 'Rugerero', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 280 },
  { name: 'GS Busasamana', location: 'Busasamana', district: 'Rubavu', sector: 'Busasamana', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 300 },
  { name: 'GS Cyanzarwe', location: 'Cyanzarwe', district: 'Rubavu', sector: 'Cyanzarwe', province: 'Western', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 250 },
  { name: 'ETO Rubavu', location: 'Rubavu Town', district: 'Rubavu', sector: 'Rubavu', province: 'Western', type: 'Public', category: 'tvet', combinations: ['MEC','BDC','HSP','ELT'], students: 780, trades: 'Mechanics, Building & Construction, Hospitality, Electronics' },
  // Rusizi District (8 sectors)
  { name: 'GS Gihundwe', location: 'Gihundwe', district: 'Rusizi', sector: 'Gihundwe', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','PCB','MCB'], students: 720 },
  { name: 'GS Kamembe', location: 'Kamembe', district: 'Rusizi', sector: 'Kamembe', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK','HEG','MEG'], students: 480 },
  { name: 'GS Cyangugu', location: 'Cyangugu', district: 'Rusizi', sector: 'Cyangugu', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK'], students: 520 },
  { name: 'GS Nkanka', location: 'Nkanka', district: 'Rusizi', sector: 'Nkanka', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 320 },
  { name: 'GS Bugarama', location: 'Bugarama', district: 'Rusizi', sector: 'Bugarama', province: 'Western', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 350 },
  { name: 'GS Kamenbe', location: 'Kamenbe', district: 'Rusizi', sector: 'Kamenbe', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 270 },
  { name: 'GS Rwimbogo', location: 'Rwimbogo', district: 'Rusizi', sector: 'Rwimbogo', province: 'Western', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 240 },
  { name: 'ETO Rusizi', location: 'Kamembe', district: 'Rusizi', sector: 'Kamembe', province: 'Western', type: 'Public', category: 'tvet', combinations: ['BDC','AGR','FPT'], students: 400, trades: 'Building & Construction, Agriculture, Food Processing' },
  // Nyabihu District (6 sectors)
  { name: 'GS Nyabihu', location: 'Nyabihu Town', district: 'Nyabihu', sector: 'Nyabihu', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 420 },
  { name: 'GS Jomba', location: 'Jomba', district: 'Nyabihu', sector: 'Jomba', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 340 },
  { name: 'GS Mukamira', location: 'Mukamira', district: 'Nyabihu', sector: 'Mukamira', province: 'Western', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 290 },
  { name: 'GS Kabatwa', location: 'Kabatwa', district: 'Nyabihu', sector: 'Kabatwa', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 260 },
  { name: 'GS Bigogwe', location: 'Bigogwe', district: 'Nyabihu', sector: 'Bigogwe', province: 'Western', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 230 },
  // Ngororero District (6 sectors)
  { name: 'GS Ngororero', location: 'Ngororero Town', district: 'Ngororero', sector: 'Ngororero', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 380 },
  { name: 'GS Muhororo', location: 'Muhororo', district: 'Ngororero', sector: 'Muhororo', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 310 },
  { name: 'GS Ndaro', location: 'Ndaro', district: 'Ngororero', sector: 'Ndaro', province: 'Western', type: 'Public', category: 'academic', combinations: ['MCB','MEG'], students: 260 },
  { name: 'GS Bwira', location: 'Bwira', district: 'Ngororero', sector: 'Bwira', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 240 },
  { name: 'GS Hindiro', location: 'Hindiro', district: 'Ngororero', sector: 'Hindiro', province: 'Western', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 210 },
  // Karongi District (6 sectors)
  { name: 'GS Karongi', location: 'Karongi Town', district: 'Karongi', sector: 'Karongi', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 460 },
  { name: 'GS Rubengera', location: 'Rubengera', district: 'Karongi', sector: 'Rubengera', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK','MEG'], students: 370 },
  { name: 'GS Bwishyura', location: 'Bwishyura', district: 'Karongi', sector: 'Bwishyura', province: 'Western', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 310 },
  { name: 'GS Muramba', location: 'Muramba', district: 'Karongi', sector: 'Muramba', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 280 },
  { name: 'GS Gitesi', location: 'Gitesi', district: 'Karongi', sector: 'Gitesi', province: 'Western', type: 'Public', category: 'academic', combinations: ['LFK','HEG'], students: 240 },
  { name: 'GS Muramba Technical', location: 'Muramba', district: 'Karongi', sector: 'Muramba', province: 'Western', type: 'Public', category: 'tvet', combinations: ['AGR','BDC','CMP'], students: 460, trades: 'Agriculture, Building & Construction, Carpentry' },
  { name: 'ETO Karongi', location: 'Karongi Town', district: 'Karongi', sector: 'Karongi', province: 'Western', type: 'Public', category: 'tvet', combinations: ['AGR','BDC','HSP','FPT'], students: 510, trades: 'Agriculture, Building & Construction, Hospitality, Food Processing' },
  { name: 'ETO Rubengera', location: 'Rubengera', district: 'Karongi', sector: 'Rubengera', province: 'Western', type: 'Public', category: 'tvet', combinations: ['AGR','BDC','CMP'], students: 310, trades: 'Agriculture, Building & Construction, Carpentry' },
  // Rutsiro District (6 sectors)
  { name: 'GS Rutsiro', location: 'Rutsiro Town', district: 'Rutsiro', sector: 'Rutsiro', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 360 },
  { name: 'GS Ruhango', location: 'Ruhango', district: 'Rutsiro', sector: 'Ruhango', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 280 },
  { name: 'GS Musasa', location: 'Musasa', district: 'Rutsiro', sector: 'Musasa', province: 'Western', type: 'Public', category: 'academic', combinations: ['MCB','MEG'], students: 240 },
  { name: 'GS Boneza', location: 'Boneza', district: 'Rutsiro', sector: 'Boneza', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 220 },
  { name: 'GS Kivumu', location: 'Kivumu', district: 'Rutsiro', sector: 'Kivumu', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 230 },
  // Nyamasheke District (8 sectors)
  { name: 'GS Nyamasheke', location: 'Nyamasheke Town', district: 'Nyamasheke', sector: 'Nyamasheke', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB','LFK','HEG'], students: 390 },
  { name: 'GS Kagano', location: 'Kagano', district: 'Nyamasheke', sector: 'Kagano', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 300 },
  { name: 'GS Ruharambuga', location: 'Ruharambuga', district: 'Nyamasheke', sector: 'Ruharambuga', province: 'Western', type: 'Public', category: 'academic', combinations: ['MCB','HEG'], students: 260 },
  { name: 'GS Kanjongo', location: 'Kanjongo', district: 'Nyamasheke', sector: 'Kanjongo', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','MCB'], students: 240 },
  { name: 'GS Bushekeri', location: 'Bushekeri', district: 'Nyamasheke', sector: 'Bushekeri', province: 'Western', type: 'Public', category: 'academic', combinations: ['PCM','LFK'], students: 220 },
  { name: 'GS Shangasha', location: 'Shangasha', district: 'Nyamasheke', sector: 'Shangasha', province: 'Western', type: 'Public', category: 'academic', combinations: ['MCB','LFK'], students: 200 },
  // Rutsiro additional
  { name: 'ETO Muhanga', location: 'Muhanga Town', district: 'Muhanga', sector: 'Nyamabuye', province: 'Southern', type: 'Public', category: 'tvet', combinations: ['BDC','CMP','AGR'], students: 620, trades: 'Building & Construction, Carpentry, Agriculture' },
];

async function seed() {
  console.log(`Seeding ${SCHOOLS.length} schools...`);

  // Clear existing
  await supabase.from('schools').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  for (const school of SCHOOLS) {
    const { error } = await supabase.from('schools').insert({
      name: school.name,
      location: school.location,
      district: school.district,
      sector: school.sector,
      province: school.province,
      type: school.type || 'Public',
      category: school.category || 'academic',
      combinations: school.combinations || [],
      trades: school.trades || null,
      students: school.students || 0,
      image: `https://images.unsplash.com/photo-${[
        '1562774053-701939374585','1523050854058-8df90110c7f1','1571260899304-425eee4c7efc',
        '1596496181848-3091d4878b24','1580582932707-520aed937b7b','1509062522246-3755977927d7',
        '1596495578065-6e0763fa1178','1497633762265-9d179a990aa6','1591123120675-6f7f1aae0e5b',
        '1541339907198-e08756dedf3f','1594608661623-aa0bd2a69f3b','1574323347407-f5e1ad6d020b',
        '1481627834876-b7833e8f5570','1588072432836-e10032774350','1596495578065-6e0763fa1178',
        '1503676260728-1c00da094a0b','1564981797816-1043664bf78d','1523050854058-8df90110c7f1',
        '1562774053-701939374585','1509062522246-3755977927d7'
      ][Math.floor(Math.random() * 20)]}?q=80&w=600&auto=format&fit=crop`,
    });
    if (error) console.error(`Error inserting ${school.name}:`, error.message);
  }

  console.log('Done! Schools seeded successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
