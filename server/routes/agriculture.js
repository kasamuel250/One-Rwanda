const express = require('express');
const supabase = require('../supabase');
const { protect } = require('../middleware/auth');

const router = express.Router();

const DEMO_PRODUCTS = [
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

const DEMO_TRADERS = [
  { name: 'Jean Pierre Habimana', business: 'Habimana Wholesale Produce', phone: '0788123456', location: 'Kacyiru', province: 'Kigali', buys: ['Maize', 'Beans', 'Rice'], verified: true, rating: 4 },
  { name: 'Alice Mukamana', business: 'Mukamana Fresh Foods', phone: '0788234567', location: 'Nyabugogo', province: 'Kigali', buys: ['Vegetables', 'Fruits', 'Irish Potatoes'], verified: true, rating: 5 },
  { name: 'David Niyonzima', business: 'Eastern Province Grains', phone: '0788345678', location: 'Kayonza', province: 'Eastern', buys: ['Maize', 'Beans', 'Soya'], verified: true, rating: 4 },
  { name: 'Grace Uwimana', business: 'Grace Organic Produce', phone: '0788456789', location: 'Musanze', province: 'Northern', buys: ['Irish Potatoes', 'Cabbage', 'Carrots'], verified: true, rating: 5 },
  { name: 'Patrick Kagame', business: 'Western Highlands Trading', phone: '0788567890', location: 'Rubavu', province: 'Western', buys: ['Maize', 'Beans', 'Irish Potatoes'], verified: false, rating: 3 },
  { name: 'Chantal Nyiraneza', business: "Chantal's Fresh Market", phone: '0788678901', location: 'Huye', province: 'Southern', buys: ['Tomatoes', 'Onions', 'Cabbage', 'Fruits'], verified: true, rating: 4 },
  { name: 'Emmanuel Rukundo', business: 'Rukundo Agri-Export', phone: '0788789012', location: 'Kicukiro', province: 'Kigali', buys: ['Coffee', 'Tea', 'Maize'], verified: true, rating: 5 },
  { name: 'Joselyne Ingabire', business: 'Ingabire Agro-Deal', phone: '0788890123', location: 'Nyamata', province: 'Eastern', buys: ['Rice', 'Beans', 'Cassava'], verified: true, rating: 4 },
];

const seedProducts = async () => {
  const { count } = await supabase.from('input_products').select('*', { count: 'exact', head: true });
  if (count > 0) return;
  const { error } = await supabase.from('input_products').insert(DEMO_PRODUCTS);
  if (error) console.error('Seed products error:', error.message);
  else console.log('Seeded input products');
};

const seedTraders = async () => {
  const { count } = await supabase.from('traders').select('*', { count: 'exact', head: true });
  if (count > 0) return;
  const { error } = await supabase.from('traders').insert(DEMO_TRADERS);
  if (error) console.error('Seed traders error:', error.message);
  else console.log('Seeded traders');
};

const seedPrices = async () => {
  const { count } = await supabase.from('market_prices').select('*', { count: 'exact', head: true });
  if (count > 0) return;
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
        crop: crop.name, province,
        min_price: minPrice, max_price: maxPrice,
        unit: 'kg', trend: trends[Math.floor(Math.random() * 3)],
      });
    }
  }
  const { error } = await supabase.from('market_prices').insert(prices);
  if (error) console.error('Seed prices error:', error.message);
  else console.log('Seeded market prices');
};

router.use(async (req, res, next) => {
  try {
    await Promise.all([seedProducts(), seedTraders(), seedPrices()]);
  } catch (_) {}
  next();
});

router.get('/products', async (req, res) => {
  try {
    const { category } = req.query;
    let query = supabase.from('input_products').select('*');
    if (category) query = query.eq('category', category);
    query = query.eq('available', true).order('category').order('name');
    const { data } = await query;
    res.json({ products: data || [] });
  } catch (_) {
    let products = DEMO_PRODUCTS;
    if (req.query.category) {
      products = products.filter((p) => p.category === req.query.category);
    }
    res.json({ products });
  }
});

router.post('/products/order', protect, async (req, res) => {
  try {
    const { items, total, phone, deliveryLocation } = req.body;
    if (!items || !total) {
      return res.status(400).json({ message: 'Items and total are required' });
    }
    for (const item of items) {
      const { data: product, error: findErr } = await supabase
        .from('input_products')
        .select('*')
        .eq('id', item.productId)
        .single();
      if (findErr || !product || product.stock < item.qty) {
        return res.status(400).json({ message: `Insufficient stock for ${product ? product.name : 'product'}` });
      }
      await supabase
        .from('input_products')
        .update({ stock: product.stock - item.qty })
        .eq('id', item.productId);
    }
    const reference = `ONERW-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: req.user.id,
        service: 'agriculture',
        type: 'Input Marketplace Purchase',
        amount: total,
        details: { items, phone, deliveryLocation, category: 'inputs' },
        reference,
      })
      .select()
      .single();
    if (txError) throw txError;
    res.status(201).json({ message: 'Order placed successfully', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/harvest', async (req, res) => {
  try {
    const { province, crop } = req.query;
    let query = supabase
      .from('harvest_listings')
      .select('*, users!harvest_listings_user_id_fkey(name, email)');
    query = query.eq('status', 'available');
    if (province) query = query.eq('province', province);
    if (crop) query = query.ilike('crop', `%${crop}%`);
    query = query.order('created_at', { ascending: false });
    const { data } = await query;
    const listings = (data || []).map(l => ({
      ...l,
      user: l.users,
    }));
    res.json({ listings });
  } catch (_) {
    res.json({ listings: [] });
  }
});

router.post('/harvest', protect, async (req, res) => {
  try {
    const { crop, quantity, unit, price, location, province, description } = req.body;
    if (!crop || !quantity || !price || !location || !province) {
      return res.status(400).json({ message: 'Crop, quantity, price, location, and province are required' });
    }
    const { data: listing, error: listErr } = await supabase
      .from('harvest_listings')
      .insert({
        user_id: req.user.id, crop, quantity, unit: unit || 'kg',
        price, location, province, description,
      })
      .select()
      .single();
    if (listErr) throw listErr;

    const reference = `ONERW-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    await supabase.from('transactions').insert({
      user_id: req.user.id,
      service: 'agriculture',
      type: 'Harvest Listed for Sale',
      amount: 0,
      details: { listingId: listing.id, crop, quantity, price, province },
      reference,
    });

    res.status(201).json({ message: 'Harvest listed successfully', listing });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/traders', async (req, res) => {
  try {
    const { province, crop } = req.query;
    let query = supabase.from('traders').select('*');
    if (province) query = query.eq('province', province);
    if (crop) query = query.contains('buys', [crop]);
    query = query.order('verified', { ascending: false }).order('rating', { ascending: false });
    const { data } = await query;
    res.json({ traders: data || [] });
  } catch (_) {
    let traders = DEMO_TRADERS;
    if (req.query.province) traders = traders.filter((t) => t.province === req.query.province);
    res.json({ traders });
  }
});

router.post('/logistics', protect, async (req, res) => {
  try {
    const { pickupLocation, deliveryLocation, cropType, quantity, unit, phone, preferredDate } = req.body;
    if (!pickupLocation || !deliveryLocation || !cropType || !quantity) {
      return res.status(400).json({ message: 'Pickup, delivery, crop type, and quantity are required' });
    }
    const reference = `ONERW-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: req.user.id,
        service: 'agriculture',
        type: 'Logistics / Delivery Request',
        amount: 0,
        details: { pickupLocation, deliveryLocation, cropType, quantity, unit: unit || 'kg', phone, preferredDate, category: 'logistics' },
        reference,
      })
      .select()
      .single();
    if (txError) throw txError;
    res.status(201).json({ message: 'Delivery request submitted', transaction });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const DEMO_PRICES = [
  { crop: 'Maize', province: 'Kigali', min_price: 350, max_price: 550, unit: 'kg', trend: 'stable' },
  { crop: 'Maize', province: 'Eastern', min_price: 300, max_price: 450, unit: 'kg', trend: 'down' },
  { crop: 'Maize', province: 'Northern', min_price: 320, max_price: 480, unit: 'kg', trend: 'up' },
  { crop: 'Maize', province: 'Western', min_price: 310, max_price: 460, unit: 'kg', trend: 'stable' },
  { crop: 'Maize', province: 'Southern', min_price: 330, max_price: 500, unit: 'kg', trend: 'stable' },
  { crop: 'Beans', province: 'Kigali', min_price: 600, max_price: 900, unit: 'kg', trend: 'up' },
  { crop: 'Beans', province: 'Eastern', min_price: 550, max_price: 800, unit: 'kg', trend: 'stable' },
  { crop: 'Beans', province: 'Northern', min_price: 580, max_price: 850, unit: 'kg', trend: 'stable' },
  { crop: 'Beans', province: 'Western', min_price: 560, max_price: 820, unit: 'kg', trend: 'down' },
  { crop: 'Beans', province: 'Southern', min_price: 600, max_price: 880, unit: 'kg', trend: 'up' },
  { crop: 'Rice', province: 'Kigali', min_price: 1100, max_price: 1500, unit: 'kg', trend: 'stable' },
  { crop: 'Rice', province: 'Eastern', min_price: 1000, max_price: 1400, unit: 'kg', trend: 'up' },
  { crop: 'Rice', province: 'Southern', min_price: 1050, max_price: 1450, unit: 'kg', trend: 'stable' },
  { crop: 'Irish Potato', province: 'Kigali', min_price: 450, max_price: 650, unit: 'kg', trend: 'down' },
  { crop: 'Irish Potato', province: 'Northern', min_price: 400, max_price: 580, unit: 'kg', trend: 'stable' },
  { crop: 'Irish Potato', province: 'Western', min_price: 420, max_price: 600, unit: 'kg', trend: 'up' },
  { crop: 'Tomato', province: 'Kigali', min_price: 700, max_price: 1100, unit: 'kg', trend: 'up' },
  { crop: 'Tomato', province: 'Eastern', min_price: 600, max_price: 900, unit: 'kg', trend: 'stable' },
  { crop: 'Tomato', province: 'Southern', min_price: 650, max_price: 950, unit: 'kg', trend: 'stable' },
  { crop: 'Cassava', province: 'Kigali', min_price: 300, max_price: 450, unit: 'kg', trend: 'stable' },
  { crop: 'Cassava', province: 'Eastern', min_price: 250, max_price: 380, unit: 'kg', trend: 'down' },
  { crop: 'Cassava', province: 'Western', min_price: 280, max_price: 400, unit: 'kg', trend: 'stable' },
  { crop: 'Cabbage', province: 'Kigali', min_price: 250, max_price: 400, unit: 'piece', trend: 'stable' },
  { crop: 'Cabbage', province: 'Northern', min_price: 200, max_price: 350, unit: 'piece', trend: 'down' },
  { crop: 'Cabbage', province: 'Southern', min_price: 220, max_price: 380, unit: 'piece', trend: 'stable' },
  { crop: 'Banana', province: 'Kigali', min_price: 200, max_price: 350, unit: 'bunch', trend: 'up' },
  { crop: 'Banana', province: 'Eastern', min_price: 150, max_price: 280, unit: 'bunch', trend: 'stable' },
  { crop: 'Banana', province: 'Western', min_price: 180, max_price: 300, unit: 'bunch', trend: 'stable' },
];

router.get('/prices', async (req, res) => {
  try {
    const { province, crop } = req.query;
    let query = supabase.from('market_prices').select('*');
    if (province) query = query.eq('province', province);
    if (crop) query = query.ilike('crop', `%${crop}%`);
    query = query.order('crop').order('province');
    const { data } = await query;
    const prices = (data || []).map(p => ({
      ...p,
      minPrice: p.min_price,
      maxPrice: p.max_price,
      min_price: undefined,
      max_price: undefined,
    }));
    res.json({ prices });
  } catch (_) {
    let prices = DEMO_PRICES;
    if (req.query.province) prices = prices.filter((p) => p.province === req.query.province);
    if (req.query.crop) prices = prices.filter((p) => p.crop.toLowerCase().includes(req.query.crop.toLowerCase()));
    res.json({ prices: prices.map((p) => ({ ...p, minPrice: p.min_price, maxPrice: p.max_price })) });
  }
});

module.exports = router;
