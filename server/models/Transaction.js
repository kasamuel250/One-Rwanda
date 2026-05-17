const supabase = require('../supabase');

const Transaction = {
  async create(fields) {
    const reference = fields.reference || `ONERW-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const { data, error } = await supabase.from('transactions').insert({
      user_id: fields.user,
      service: fields.service,
      type: fields.type,
      amount: fields.amount || 0,
      status: fields.status || 'completed',
      details: fields.details || {},
      reference,
    }).select().single();
    if (error) throw error;
    return data;
  },

  async find(filter = {}) {
    let query = supabase.from('transactions').select('*');
    if (filter.user_id) query = query.eq('user_id', filter.user_id);
    if (filter.user) query = query.eq('user_id', filter.user);
    query = query.order('created_at', { ascending: false });
    if (filter.limit) query = query.limit(filter.limit);
    const { data } = await query;
    return { data, sort() { return this; }, limit() { return this; } };
  },
};

module.exports = Transaction;
