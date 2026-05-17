const supabase = require('../supabase');

const MarketPrice = {
  async countDocuments() {
    const { count } = await supabase.from('market_prices').select('*', { count: 'exact', head: true });
    return count || 0;
  },

  async insertMany(prices) {
    const { data } = await supabase.from('market_prices').insert(prices).select();
    return data;
  },

  async find(filter = {}) {
    let query = supabase.from('market_prices').select('*');
    if (filter.province) query = query.eq('province', filter.province);
    if (filter.crop) query = query.ilike('crop', `%${filter.crop}%`);
    query = query.order('crop').order('province');
    const { data } = await query;
    return { data, sort() { return this; } };
  },
};

module.exports = MarketPrice;
