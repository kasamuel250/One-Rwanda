const express = require('express');
const router = express.Router();

const RWANDA_WEATHER = {
  Kigali: { temp: 24, condition: 'Partly Cloudy', humidity: 65, wind: 12, icon: '⛅', forecast: [
    { day: 'Mon', temp: 24, condition: 'Sunny', icon: '☀️' }, { day: 'Tue', temp: 23, condition: 'Partly Cloudy', icon: '⛅' }, { day: 'Wed', temp: 22, condition: 'Light Rain', icon: '🌦️' }, { day: 'Thu', temp: 25, condition: 'Sunny', icon: '☀️' }, { day: 'Fri', temp: 24, condition: 'Cloudy', icon: '☁️' }
  ]},
  Musanze: { temp: 18, condition: 'Light Rain', humidity: 80, wind: 8, icon: '🌦️', forecast: [
    { day: 'Mon', temp: 17, condition: 'Rain', icon: '🌧️' }, { day: 'Tue', temp: 18, condition: 'Cloudy', icon: '☁️' }, { day: 'Wed', temp: 16, condition: 'Heavy Rain', icon: '🌧️' }, { day: 'Thu', temp: 19, condition: 'Drizzle', icon: '🌦️' }, { day: 'Fri', temp: 18, condition: 'Cloudy', icon: '☁️' }
  ]},
  Butare: { temp: 23, condition: 'Sunny', humidity: 55, wind: 10, icon: '☀️', forecast: [
    { day: 'Mon', temp: 24, condition: 'Sunny', icon: '☀️' }, { day: 'Tue', temp: 23, condition: 'Sunny', icon: '☀️' }, { day: 'Wed', temp: 22, condition: 'Cloudy', icon: '☁️' }, { day: 'Thu', temp: 24, condition: 'Partly Cloudy', icon: '⛅' }, { day: 'Fri', temp: 25, condition: 'Sunny', icon: '☀️' }
  ]},
  Rubavu: { temp: 21, condition: 'Partly Cloudy', humidity: 70, wind: 15, icon: '⛅', forecast: [
    { day: 'Mon', temp: 20, condition: 'Cloudy', icon: '☁️' }, { day: 'Tue', temp: 22, condition: 'Partly Cloudy', icon: '⛅' }, { day: 'Wed', temp: 21, condition: 'Light Rain', icon: '🌦️' }, { day: 'Thu', temp: 23, condition: 'Sunny', icon: '☀️' }, { day: 'Fri', temp: 22, condition: 'Cloudy', icon: '☁️' }
  ]},
  Rwamagana: { temp: 25, condition: 'Sunny', humidity: 50, wind: 8, icon: '☀️', forecast: [
    { day: 'Mon', temp: 26, condition: 'Sunny', icon: '☀️' }, { day: 'Tue', temp: 25, condition: 'Sunny', icon: '☀️' }, { day: 'Wed', temp: 24, condition: 'Partly Cloudy', icon: '⛅' }, { day: 'Thu', temp: 26, condition: 'Sunny', icon: '☀️' }, { day: 'Fri', temp: 25, condition: 'Sunny', icon: '☀️' }
  ]},
  Nyagatare: { temp: 27, condition: 'Hot & Sunny', humidity: 45, wind: 10, icon: '☀️', forecast: [
    { day: 'Mon', temp: 28, condition: 'Sunny', icon: '☀️' }, { day: 'Tue', temp: 27, condition: 'Sunny', icon: '☀️' }, { day: 'Wed', temp: 26, condition: 'Hot', icon: '🔥' }, { day: 'Thu', temp: 28, condition: 'Sunny', icon: '☀️' }, { day: 'Fri', temp: 27, condition: 'Partly Cloudy', icon: '⛅' }
  ]},
  Kibuye: { temp: 22, condition: 'Mild & Breezy', humidity: 68, wind: 14, icon: '🌤️', forecast: [
    { day: 'Mon', temp: 21, condition: 'Cloudy', icon: '☁️' }, { day: 'Tue', temp: 23, condition: 'Sunny', icon: '☀️' }, { day: 'Wed', temp: 22, condition: 'Partly Cloudy', icon: '⛅' }, { day: 'Thu', temp: 23, condition: 'Light Rain', icon: '🌦️' }, { day: 'Fri', temp: 22, condition: 'Cloudy', icon: '☁️' }
  ]},
  Rusizi: { temp: 26, condition: 'Warm & Humid', humidity: 75, wind: 6, icon: '🌤️', forecast: [
    { day: 'Mon', temp: 27, condition: 'Partly Cloudy', icon: '⛅' }, { day: 'Tue', temp: 26, condition: 'Cloudy', icon: '☁️' }, { day: 'Wed', temp: 25, condition: 'Light Rain', icon: '🌦️' }, { day: 'Thu', temp: 27, condition: 'Sunny', icon: '☀️' }, { day: 'Fri', temp: 26, condition: 'Humid', icon: '🌤️' }
  ]},
};

const RWANDA_CLIMATE = {
  season: 'Dry Season (May - September)',
  description: 'Rwanda enjoys a temperate tropical highland climate with two rainy seasons and two dry seasons. The average temperature ranges from 16°C to 27°C depending on altitude.',
  altitude: '1,600m above sea level',
  avgRainfall: '1,200mm annually',
  tips: [
    'Light layers recommended for Kigali (24°C avg)',
    'Pack a rain jacket for Musanze (gorilla trekking)',
    'Sun protection essential in Eastern Province',
    'Mornings in highlands can be chilly (12-15°C)',
    'Afternoon showers common in rainy seasons (Mar-May, Oct-Dec)'
  ]
};

router.get('/current', async (req, res) => {
  try {
    const { city } = req.query;
    if (city && RWANDA_WEATHER[city]) return res.json(RWANDA_WEATHER[city]);
    const cities = Object.entries(RWANDA_WEATHER).map(([name, data]) => ({ name, ...data }));
    return res.json(cities);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/climate', async (req, res) => {
  res.json(RWANDA_CLIMATE);
});

router.get('/cities', async (req, res) => {
  res.json(Object.keys(RWANDA_WEATHER));
});

module.exports = router;
