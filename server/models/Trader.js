const supabase = require('../supabase');

const Trader = {
  async countDocuments() {
    const { count } = await supabase.from('traders').select('*', { count: 'exact', head: true });
    return count || 0;
  },

  async insertMany(traders) {
    const { data } = await supabase.from('traders').insert(traders).select();
    return data;
  },

  async find(filter = {}) {
    let query = supabase.from('traders').select('*');
    if (filter.province) query = query.eq('province', filter.province);
    if (filter.buys && filter.buys.$in) {
      query = query.contains('buys', filter.buys.$in);
    }
    query = query.order('verified', { ascending: false }).order('rating', { ascending: false });
    const { data } = await query;
    return { data, sort() { return this; } };
  },
};

module.exports = Trader;
