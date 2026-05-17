const supabase = require('../supabase');

const InputProduct = {
  async countDocuments() {
    const { count } = await supabase.from('input_products').select('*', { count: 'exact', head: true });
    return count || 0;
  },

  async insertMany(products) {
    const { data } = await supabase.from('input_products').insert(products).select();
    return data;
  },

  async find(filter = {}) {
    let query = supabase.from('input_products').select('*');
    if (filter.category) query = query.eq('category', filter.category);
    if (filter.available !== undefined) query = query.eq('available', filter.available);
    if (filter.sort) query = query.order(filter.sort[0], { ascending: filter.sort[1] !== 'desc' });
    const { data } = await query;
    return { data, sort() { return this; } };
  },

  async findById(id) {
    const { data } = await supabase.from('input_products').select('*').eq('id', id).single();
    return data;
  },

  async findByIdAndUpdate(id, updates) {
    const { data } = await supabase.from('input_products').update(updates).eq('id', id).select().single();
    return data;
  },
};

module.exports = InputProduct;
