const supabase = require('../supabase');

const HarvestListing = {
  async countDocuments() {
    const { count } = await supabase.from('harvest_listings').select('*', { count: 'exact', head: true });
    return count || 0;
  },

  async find(filter = {}) {
    let query = supabase.from('harvest_listings').select('*, users!harvest_listings_user_id_fkey(name, email)');
    if (filter.status) query = query.eq('status', filter.status);
    if (filter.province) query = query.eq('province', filter.province);
    if (filter.crop) query = query.ilike('crop', `%${filter.crop}%`);
    if (filter.user_id) query = query.eq('user_id', filter.user_id);
    query = query.order('created_at', { ascending: false });
    const { data } = await query;
    return {
      data,
      populate() { return this; },
      sort() { return this; },
    };
  },

  async findById(id) {
    const { data } = await supabase.from('harvest_listings').select('*, users!harvest_listings_user_id_fkey(name, email)').eq('id', id).single();
    return data;
  },

  async create(fields) {
    const { data } = await supabase.from('harvest_listings').insert(fields).select().single();
    return data;
  },
};

module.exports = HarvestListing;
