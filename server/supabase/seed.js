// Run this with: node supabase/seed.js
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const supabase = require('./index');

const seedProducts = async () => {
  const { count, error: countErr } = await supabase
    .from('input_products')
    .select('*', { count: 'exact', head: true });
  if (countErr) throw countErr;
  if (count > 0) { console.log('Products already seeded'); return; }

  const products = [
    { name: 'Maize Seeds (Hybrid)', category: 'seed', price: 3500, unit: 'kg', stock: 500, supplier: 'RAB', description: 'High-yield hybrid maize variety, drought-resistant' },
    { name: 'Bean Seeds (Bush)', category: 'seed', price: 2800, unit: 'kg', stock: 400, supplier: 'RAB', description: 'Climbing bean variety, high protein' },
    { name: 'Irish Potato Seeds', category: 'seed', price: 4500, unit: 'kg', stock: 300, supplier: 'RAB', description: 'Certified seed potatoes, disease-free' },
    { name: 'Rice Seeds (NERICA)', category: 'seed', price: 5000, unit: 'kg', stock: 200, supplier: 'RAB', description: 'Upland rice variety, low water requirement' },
    { name: 'Tomato Seeds (Rwanda F1)', category: 'seed', price: 8000, unit: 'pack', stock: 250, supplier: 'RAB', description: 'Hybrid tomato, high yield' },
    { name: 'Organic Manure (Cow dung)', category: 'manure', price: 1500, unit: 'bag', stock: 1000, supplier: 'Local Farmers Coop', description: 'Well-composted organic manure' },
    { name: 'Organic Manure (Chicken)', category: 'manure', price: 2500, unit: 'bag', stock: 600, supplier: 'Local Farmers Coop', description: 'Rich nitrogen content' },
    { name: 'Vegetable Manure Mix', category: 'manure', price: 3000, unit: 'bag', stock: 400, supplier: 'Local Farmers Coop', description: 'For vegetable gardens' },
    { name: 'NPK Fertilizer 17-17-17', category: 'fertilizer', price: 18000, unit: '50kg', stock: 200, supplier: 'Rwanda Fertilizer Co', description: 'Balanced NPK for general crop use' },
    { name: 'Urea Fertilizer', category: 'fertilizer', price: 16000, unit: '50kg', stock: 150, supplier: 'Rwanda Fertilizer Co', description: 'High nitrogen fertilizer' },
    { name: 'DAP Fertilizer', category: 'fertilizer', price: 20000, unit: '50kg', stock: 180, supplier: 'Rwanda Fertilizer Co', description: 'Phosphorus-rich for root development' },
    { name: 'Watering Can 10L', category: 'tool', price: 5000, unit: 'piece', stock: 100, supplier: 'AgriTools Ltd', description: 'Durable galvanized watering can' },
    { name: 'Hoe (Jembe)', category: 'tool', price: 3500, unit: 'piece', stock: 200, supplier: 'AgriTools Ltd', description: 'Heavy-duty hand hoe for tilling' },
    { name: 'Spade / Shovel', category: 'tool', price: 6000, unit: 'piece', stock: 80, supplier: 'AgriTools Ltd', description: 'Flat-blade digging shovel' },
    { name: 'Spray Pump 16L', category: 'tool', price: 25000, unit: 'piece', stock: 50, supplier: 'AgriTools Ltd', description: 'Knapsack sprayer for pesticides/foliar' },
    { name: 'Wheelbarrow', category: 'tool', price: 35000, unit: 'piece', stock: 30, supplier: 'AgriTools Ltd', description: 'Heavy-duty construction wheelbarrow' },
  ];

  const { error } = await supabase.from('input_products').insert(products);
  if (error) throw error;
  console.log(`Seeded ${products.length} input products`);
};

const seedTraders = async () => {
  const { count, error: countErr } = await supabase
    .from('traders')
    .select('*', { count: 'exact', head: true });
  if (countErr) throw countErr;
  if (count > 0) { console.log('Traders already seeded'); return; }

  const traders = [
    { name: 'Jean Pierre Habimana', business: 'Habimana Wholesale Produce', phone: '0788123456', location: 'Kacyiru', province: 'Kigali', buys: ['Maize', 'Beans', 'Rice'], verified: true, rating: 4 },
    { name: 'Alice Mukamana', business: 'Mukamana Fresh Foods', phone: '0788234567', location: 'Nyabugogo', province: 'Kigali', buys: ['Vegetables', 'Fruits', 'Irish Potatoes'], verified: true, rating: 5 },
    { name: 'David Niyonzima', business: 'Eastern Province Grains', phone: '0788345678', location: 'Kayonza', province: 'Eastern', buys: ['Maize', 'Beans', 'Soya'], verified: true, rating: 4 },
    { name: 'Grace Uwimana', business: 'Grace Organic Produce', phone: '0788456789', location: 'Musanze', province: 'Northern', buys: ['Irish Potatoes', 'Cabbage', 'Carrots'], verified: true, rating: 5 },
    { name: 'Patrick Kagame', business: 'Western Highlands Trading', phone: '0788567890', location: 'Rubavu', province: 'Western', buys: ['Maize', 'Beans', 'Irish Potatoes'], verified: false, rating: 3 },
    { name: 'Chantal Nyiraneza', business: "Chantal's Fresh Market", phone: '0788678901', location: 'Huye', province: 'Southern', buys: ['Tomatoes', 'Onions', 'Cabbage', 'Fruits'], verified: true, rating: 4 },
    { name: 'Emmanuel Rukundo', business: 'Rukundo Agri-Export', phone: '0788789012', location: 'Kicukiro', province: 'Kigali', buys: ['Coffee', 'Tea', 'Maize'], verified: true, rating: 5 },
    { name: 'Joselyne Ingabire', business: 'Ingabire Agro-Deal', phone: '0788890123', location: 'Nyamata', province: 'Eastern', buys: ['Rice', 'Beans', 'Cassava'], verified: true, rating: 4 },
  ];

  const { error } = await supabase.from('traders').insert(traders);
  if (error) throw error;
  console.log(`Seeded ${traders.length} traders`);
};

const seedPrices = async () => {
  const { count, error: countErr } = await supabase
    .from('market_prices')
    .select('*', { count: 'exact', head: true });
  if (countErr) throw countErr;
  if (count > 0) { console.log('Market prices already seeded'); return; }

  const provinces = ['Kigali', 'Eastern', 'Northern', 'Western', 'Southern'];
  const crops = [
    { name: 'Maize', base: 400, var: 150 },
    { name: 'Beans', base: 700, var: 200 },
    { name: 'Rice', base: 1200, var: 300 },
    { name: 'Irish Potato', base: 500, var: 150 },
    { name: 'Cassava', base: 350, var: 100 },
    { name: 'Tomato', base: 800, var: 300 },
    { name: 'Cabbage', base: 300, var: 100 },
    { name: 'Onion', base: 900, var: 200 },
    { name: 'Banana', base: 250, var: 100 },
    { name: 'Soya', base: 600, var: 150 },
  ];
  const trends = ['up', 'down', 'stable'];
  const prices = [];
  for (const crop of crops) {
    for (const province of provinces) {
      const offset = Math.floor(Math.random() * crop.var);
      let minPrice = crop.base - Math.floor(offset / 2);
      let maxPrice = crop.base + offset;
      if (minPrice < 100) minPrice = 100;
      if (maxPrice < minPrice + 50) maxPrice = minPrice + 50;
      prices.push({
        crop: crop.name,
        province,
        min_price: minPrice,
        max_price: maxPrice,
        unit: 'kg',
        trend: trends[Math.floor(Math.random() * 3)],
      });
    }
  }

  const { error } = await supabase.from('market_prices').insert(prices);
  if (error) throw error;
  console.log(`Seeded ${prices.length} market prices`);
};

const seedAll = async () => {
  try {
    await seedProducts();
    await seedTraders();
    await seedPrices();
    console.log('✅ All seed data loaded successfully');
  } catch (err) {
    console.error('❌ Seed error:', err.message);
  }
  process.exit(0);
};

seedAll();
