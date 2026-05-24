const express = require('express');
const router = express.Router();

const RWANDA_LOCATIONS = {
  provinces: [
    { name: 'Kigali City', capital: 'Kigali', population: '1.2M', areas: ['Gasabo', 'Nyarugenge', 'Kicukiro'], lat: -1.9441, lng: 30.0619, description: 'Capital and largest city of Rwanda. A modern, clean city known for its hills, innovation hub, and vibrant culture.' },
    { name: 'Southern Province', capital: 'Nyanza', population: '2.6M', areas: ['Huye', 'Nyanza', 'Muhanga', 'Ruhango', 'Kamonyi', 'Nyamagabe', 'Nyaruguru', 'Gisagara'], lat: -2.6016, lng: 29.7547, description: 'Known as the cultural heartland. Home to the King\'s Palace Museum, National Museum of Rwanda, and many historical sites.' },
    { name: 'Northern Province', capital: 'Byumba', population: '1.8M', areas: ['Musanze', 'Gicumbi', 'Rulindo', 'Gakenke', 'Burera'], lat: -1.5424, lng: 29.8484, description: 'The land of volcanoes and gorillas. Home to Volcanoes National Park, the Dian Fossey Gorilla Fund, and stunning landscapes.' },
    { name: 'Eastern Province', capital: 'Rwamagana', population: '2.6M', areas: ['Rwamagana', 'Nyagatare', 'Kayonza', 'Bugesera', 'Ngoma', 'Gatsibo', 'Kirehe'], lat: -1.9581, lng: 30.4357, description: 'The breadbasket of Rwanda. Known for agriculture, the Akagera National Park with the Big Five, and vast open plains.' },
    { name: 'Western Province', capital: 'Kibuye', population: '2.5M', areas: ['Rubavu', 'Rusizi', 'Karongi', 'Nyabihu', 'Ngororero', 'Nyamasheke', 'Rutsiro'], lat: -2.1235, lng: 29.3763, description: 'The lakeside paradise. Home to Lake Kivu, beautiful beaches, coffee plantations, and Nyungwe National Park.' },
  ],
  landmarks: [
    { name: 'Kigali Convention Centre', city: 'Kigali', lat: -1.9479, lng: 30.0925, type: 'Modern', description: 'Iconic dome-shaped convention center, symbol of modern Rwanda.' },
    { name: 'Kigali Genocide Memorial', city: 'Kigali', lat: -1.9315, lng: 30.0607, type: 'Memorial', description: 'Final resting place for 250,000 genocide victims. Essential for understanding Rwandan history.' },
    { name: 'Volcanoes National Park', city: 'Musanze', lat: -1.4679, lng: 29.4925, type: 'Nature', description: 'Home to the endangered mountain gorillas. Trekking permits are a premier tourist attraction.' },
    { name: 'Lake Kivu', city: 'Kibuye', lat: -2.0833, lng: 29.2667, type: 'Nature', description: 'One of Africa\'s Great Lakes. Beautiful beaches, boat rides, and island resorts.' },
    { name: 'Akagera National Park', city: 'Kayonza', lat: -1.9167, lng: 30.7833, type: 'Wildlife', description: 'Rwanda\'s Big Five safari destination. Lions, rhinos, elephants, buffalo, and leopards.' },
    { name: 'Nyungwe Forest National Park', city: 'Rusizi', lat: -2.4828, lng: 29.2992, type: 'Nature', description: 'One of Africa\'s oldest rainforests. Canopy walkway, chimpanzees, and over 300 bird species.' },
    { name: 'King\'s Palace Museum', city: 'Nyanza', lat: -2.3500, lng: 29.7500, type: 'Cultural', description: 'Traditional royal palace with the famous long-horned Inyambo cattle.' },
    { name: 'Mount Kigali', city: 'Kigali', lat: -1.9478, lng: 30.0631, type: 'Viewpoint', description: 'Highest point in Kigali with panoramic views of the entire city.' },
  ]
};

router.get('/provinces', (req, res) => res.json(RWANDA_LOCATIONS.provinces));
router.get('/landmarks', (req, res) => res.json(RWANDA_LOCATIONS.landmarks));
router.get('/all', (req, res) => res.json(RWANDA_LOCATIONS));

module.exports = router;
