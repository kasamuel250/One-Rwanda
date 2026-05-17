const supabase = require('../supabase');

const User = {
  async findById(id) {
    const { data } = await supabase.from('users').select('*').eq('id', id).single();
    return data;
  },

  async findOne(filter) {
    let query = supabase.from('users').select('*');
    if (filter.email) query = query.eq('email', filter.email);
    if (filter.id) query = query.eq('id', filter.id);
    const { data } = await query.single();
    return data;
  },

  async create(userData) {
    const { data } = await supabase.from('users').insert({
      id: userData.id,
      name: userData.name,
      email: userData.email,
    }).select().single();
    return data;
  },
};

module.exports = User;
