const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const DEMO_ATTRACTIONS = [
  { id: 'demo-at-1', name: 'Volcanoes National Park', location: 'Musanze', province: 'Northern', category: 'national_park', description: 'Home to the endangered mountain gorillas. Hike through lush bamboo forests and encounter gorilla families in their natural habitat. Also features golden monkeys and the stunning Mount Bisoke.', image: 'https://upload.wikimedia.org/wikipedia/commons/0/02/New_friends_%288208998365%29.jpg', rating: 4.9, entryFee: 150000 },
  { id: 'demo-at-2', name: 'Nyungwe National Park', location: 'Nyungwe', province: 'Western', category: 'national_park', description: 'Ancient montane rainforest with the famous canopy walkway suspended 50m above the forest floor. Home to 13 primate species including chimpanzees, colobus monkeys, and over 300 bird species.', image: 'https://upload.wikimedia.org/wikipedia/commons/a/a7/Nyungwe_National_Park_Rwanda.jpg', rating: 4.8, entryFee: 50000 },
  { id: 'demo-at-3', name: 'Akagera National Park', location: 'Kayonza', province: 'Eastern', category: 'national_park', description: 'Rwanda\'s Big Five safari destination. Spot lions, elephants, rhinos, buffalo, and leopards across vast savannah plains. Boat safaris on Lake Ihema offer hippo and crocodile viewing.', image: 'https://upload.wikimedia.org/wikipedia/commons/e/ee/Parc_National_d%27Akagera.jpg', rating: 4.7, entryFee: 40000 },
  { id: 'demo-at-4', name: 'Lake Kivu', location: 'Rubavu', province: 'Western', category: 'lake', description: 'Stunning freshwater lake with beautiful beaches and resort towns of Rubavu and Karongi. Enjoy kayaking, boat cruises, jet skiing, and island visits. Known for its breathtaking sunsets.', image: 'https://upload.wikimedia.org/wikipedia/commons/1/19/LakeKivu_satellite.jpg', rating: 4.6, entryFee: 0 },
  { id: 'demo-at-5', name: 'Kigali Genocide Memorial', location: 'Kigali', province: 'Kigali', category: 'cultural', description: 'A powerful memorial honoring the victims of the 1994 Genocide against the Tutsi. Features three permanent exhibitions, memorial gardens, and educational resources. Essential for understanding Rwanda\'s history.', image: 'https://upload.wikimedia.org/wikipedia/commons/a/ae/%D7%90%D7%AA%D7%A8_%D7%94%D7%94%D7%A0%D7%A6%D7%97%D7%94_%D7%9C%D7%A8%D7%A6%D7%97_%D7%94%D7%A2%D7%9D_%D7%91%D7%A8%D7%95%D7%90%D7%A0%D7%93%D7%94_%D7%91%D7%A7%D7%99%D7%92%D7%90%D7%9C%D7%99_12.jpg', rating: 4.9, entryFee: 0 },
  { id: 'demo-at-6', name: 'King\'s Palace Museum (Nyanza)', location: 'Nyanza', province: 'Southern', category: 'cultural', description: 'Visit the reconstructed traditional royal palace with its distinctive thatched roof. Meet the famous long-horned Inyambo cows and learn about Rwanda\'s monarchy history.', image: 'https://upload.wikimedia.org/wikipedia/commons/c/c3/King%27s_palace_in_Nyanza.jpg', rating: 4.3, entryFee: 8000 },
  { id: 'demo-at-7', name: 'Canopy Walkway Nyungwe', location: 'Nyungwe', province: 'Western', category: 'adventure', description: 'Walk among the treetops on a 160m-long suspension bridge suspended 50m above the forest floor. Breathtaking views of the rainforest canopy with chances to spot rare birds and monkeys.', image: 'https://upload.wikimedia.org/wikipedia/commons/a/a7/Nyungwe_National_Park_Rwanda.jpg', rating: 4.7, entryFee: 40000 },
  { id: 'demo-at-8', name: 'Twin Lakes of Burera & Ruhondo', location: 'Burera', province: 'Northern', category: 'lake', description: 'Spectacular twin lakes surrounded by terraced hillsides. Less touristy than Lake Kivu, offering peaceful canoe trips, bird watching, and visits to local fishing communities.', image: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=600&q=80', rating: 4.4, entryFee: 0 },
  { id: 'demo-at-9', name: 'Ethnographic Museum (Huye)', location: 'Huye', province: 'Southern', category: 'cultural', description: 'One of Africa\'s finest ethnographic museums showcasing Rwandan cultural heritage through seven galleries. Displays include traditional crafts, royal artifacts, and historical photographs.', image: 'https://upload.wikimedia.org/wikipedia/commons/4/47/RwandaNationalMuseum.jpg', rating: 4.6, entryFee: 10000 },
  { id: 'demo-at-10', name: 'Kigali City Tour', location: 'Kigali', province: 'Kigali', category: 'cultural', description: 'Explore Africa\'s cleanest city with guided tours of the bustling Kimironko Market, Caplaki Craft Village, Inema Arts Centre, and the panoramic Mount Kigali viewpoint.', image: 'https://upload.wikimedia.org/wikipedia/commons/2/2d/High_Angle_View_Of_Kigali_City_Street_on_November_29%2C_2018._Emmanuel_Kwizera.jpg', rating: 4.5, entryFee: 0 },
];

const DEMO_ACCOMMODATIONS = [
  { id: 'demo-ac-1', name: 'Bisate Lodge', location: 'Musanze', type: 'luxury', rating: 5, pricePerNight: 850000, description: 'Luxurious eco-lodge near Volcanoes National Park with stunning views of the Bisoke volcano. All-suite accommodation with fireplace and private terrace.', amenities: ['Restaurant', 'Bar', 'Spa', 'WiFi', 'Airport Shuttle'], image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80' },
  { id: 'demo-ac-2', name: 'Mantis Kivu Marina Bay', location: 'Rubavu', type: 'luxury', rating: 4, pricePerNight: 180000, description: 'Lakeside hotel on the shores of Lake Kivu with modern rooms, swimming pool, and water sports facilities. Perfect for relaxation and adventure.', amenities: ['Pool', 'Restaurant', 'Bar', 'WiFi', 'Water Sports'], image: 'https://images.unsplash.com/photo-1551884170-09fb70a3a2ed?w=600&q=80' },
  { id: 'demo-ac-3', name: 'One&Only Gorilla\'s Nest', location: 'Musanze', type: 'luxury', rating: 5, pricePerNight: 1200000, description: 'Ultra-luxury lodge nestled in a eucalyptus forest near Volcanoes National Park. World-class dining, spa, and personalized gorilla trekking experiences.', amenities: ['Restaurant', 'Spa', 'Bar', 'WiFi', 'Gym', 'Butler Service'], image: 'https://images.unsplash.com/photo-1544550581-1fcecb8-2f77a2c5f63a?w=600&q=80' },
  { id: 'demo-ac-4', name: 'Hotel des Mille Collines', location: 'Kigali', type: 'mid', rating: 4, pricePerNight: 85000, description: 'Iconic Kigali hotel with outdoor pool, multiple restaurants, and lush tropical gardens. Known for its role in the film Hotel Rwanda.', amenities: ['Pool', 'Restaurant', 'Bar', 'WiFi', 'Gym', 'Conference Rooms'], image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80' },
  { id: 'demo-ac-5', name: 'The Retreat by Heaven', location: 'Kigali', type: 'mid', rating: 4, pricePerNight: 120000, description: 'Boutique hotel in Kigali\'s leafy Nyarutarama neighborhood. Known for Heaven Restaurant serving exquisite Rwandan and international cuisine.', amenities: ['Restaurant', 'Bar', 'WiFi', 'Garden', 'Art Gallery'], image: 'https://images.unsplash.com/photo-1551884170-09fb70a3a2ed?w=600&q=80' },
  { id: 'demo-ac-6', name: 'Nyungwe House', location: 'Nyungwe', type: 'luxury', rating: 5, pricePerNight: 600000, description: 'Luxury lodge within Nyungwe National Park. Surrounded by tea plantations and rainforest. Perfect for chimpanzee trekking and canopy walk adventures.', amenities: ['Restaurant', 'Bar', 'Spa', 'WiFi', 'Tea Plantation Tours'], image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=600&q=80' },
  { id: 'demo-ac-7', name: 'Akagera Game Lodge', location: 'Kayonza', type: 'mid', rating: 3, pricePerNight: 95000, description: 'Comfortable safari lodge inside Akagera National Park with panoramic views of Lake Ihema. Game drives and boat safaris available from the lodge.', amenities: ['Restaurant', 'Bar', 'Pool', 'WiFi', 'Safari Desk'], image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=600&q=80' },
  { id: 'demo-ac-8', name: 'Discover Rwanda Youth Hostel', location: 'Kigali', type: 'budget', rating: 3, pricePerNight: 15000, description: 'Budget-friendly hostel in central Kigali. Dormitory and private rooms available. Rooftop terrace, communal kitchen, and social events for backpackers.', amenities: ['WiFi', 'Kitchen', 'Rooftop Terrace', 'Bar', 'Book Exchange'], image: 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?w=600&q=80' },
];

const DEMO_PACKAGES = [
  { id: 'demo-pkg-1', name: 'Gorilla Trekking Adventure', days: 4, price: 2500000, includes: ['Gorilla permit ($1500)', '3 nights luxury lodge', 'All meals', 'Airport transfers', 'Professional guide'], description: 'The ultimate Rwandan experience. Trek through Volcanoes National Park to encounter mountain gorillas, then relax at a luxury lodge with spa treatments.' },
  { id: 'demo-pkg-2', name: 'Rwanda Safari Explorer', days: 5, price: 1800000, includes: ['Full-day game drives', 'Boat safari on Lake Ihema', '4 nights safari lodge', 'All meals', 'Park entry fees'], description: 'Explore Akagera National Park with guided game drives to see the Big Five. Includes a sunset boat cruise on Lake Ihema.' },
  { id: 'demo-pkg-3', name: 'Kivu Lake & Culture Tour', days: 3, price: 600000, includes: ['Lake Kivu boat cruise', '2 nights lakeside hotel', 'Kigali city tour', 'Genocide Memorial visit', 'Half-board meals'], description: 'Combine the beauty of Lake Kivu with Kigali\'s rich culture. Enjoy water sports, visit the Genocide Memorial, and explore local craft villages.' },
  { id: 'demo-pkg-4', name: 'Primate Safari', days: 6, price: 3200000, includes: ['Gorilla trekking permit', 'Chimpanzee tracking permit', 'Canopy walkway', '5 nights luxury lodges', 'All meals and transfers'], description: 'The complete primate experience. Track gorillas in Volcanoes National Park and chimpanzees in Nyungwe Forest. Includes the famous canopy walkway.' },
  { id: 'demo-pkg-5', name: 'Weekend in Kigali', days: 2, price: 250000, includes: ['2 nights boutique hotel', 'Kigali city tour', 'Cooking class', 'Airport pickup', 'Breakfast daily'], description: 'Perfect short getaway. Discover Kigali\'s vibrant food scene, craft markets, and cultural sites. Includes a traditional Rwandan cooking class.' },
  { id: 'demo-pkg-6', name: 'Rwanda Discovery Tour', days: 10, price: 4500000, includes: ['Gorilla trekking', 'Safari in Akagera', 'Lake Kivu resort', 'Nyungwe canopy walk', 'All accommodations', 'Domestic transport', 'Most meals'], description: 'The ultimate Rwanda itinerary covering every corner of the country. From gorillas in the north to safaris in the east and lakes in the west.' },
];

const DEMO_VISA_TYPES = [
  { id: 'tourist', name: 'Tourist Visa (30 days)', fee: 50000, processingTime: '3 working days', requirements: ['Valid passport (6+ months)', 'Passport photo', 'Hotel booking', 'Return flight ticket', 'Yellow fever certificate'] },
  { id: 'east_african', name: 'East Africa Tourist Visa (90 days)', fee: 100000, processingTime: '5 working days', requirements: ['Valid passport (6+ months)', 'Passport photo', 'Travel itinerary', 'Proof of accommodation', 'Yellow fever certificate'], note: 'Valid for Rwanda, Kenya & Uganda' },
  { id: 'transit', name: 'Transit Visa (72 hours)', fee: 15000, processingTime: '1 working day', requirements: ['Valid passport', 'Passport photo', 'Ongoing flight ticket'] },
  { id: 'conference', name: 'Conference Visa', fee: 30000, processingTime: '5 working days', requirements: ['Valid passport', 'Invitation letter', 'Passport photo', 'Conference registration proof'] },
];

router.get('/attractions', (req, res) => {
  const { category } = req.query;
  let results = DEMO_ATTRACTIONS;
  if (category) results = results.filter((a) => a.category === category);
  res.json({ attractions: results });
});

router.get('/attractions/:id', (req, res) => {
  const attraction = DEMO_ATTRACTIONS.find((a) => a.id === req.params.id);
  if (!attraction) return res.status(404).json({ message: 'Attraction not found' });
  res.json({ attraction });
});

router.get('/accommodations', (req, res) => {
  const { type, location } = req.query;
  let results = DEMO_ACCOMMODATIONS;
  if (type) results = results.filter((a) => a.type === type);
  if (location) results = results.filter((a) => a.location.toLowerCase().includes(location.toLowerCase()));
  res.json({ accommodations: results });
});

router.get('/packages', (req, res) => {
  res.json({ packages: DEMO_PACKAGES });
});

router.get('/visa-types', (req, res) => {
  res.json({ visaTypes: DEMO_VISA_TYPES });
});

router.post('/visa/apply', protect, async (req, res) => {
  try {
    const { visaType, fullName, passportNumber, nationality, dateOfBirth, email, phone } = req.body;
    if (!visaType || !passportNumber) {
      return res.status(400).json({ message: 'Visa type and passport number are required' });
    }
    const ref = `VISA-${Date.now().toString(36).toUpperCase()}`;
    res.status(201).json({ message: `Visa application submitted successfully. Reference: ${ref}`, reference: ref });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/bookings', protect, async (req, res) => {
  try {
    const { packageId, accommodationId, checkIn, checkOut, guests, specialRequests } = req.body;
    if (!checkIn) return res.status(400).json({ message: 'Check-in date is required' });
    const ref = `BOOK-${Date.now().toString(36).toUpperCase()}`;
    res.status(201).json({ message: `Booking inquiry submitted! Reference: ${ref}`, reference: ref });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
