// Lightweight Supabase client for Node.js (zero external dependencies).
// Uses the Supabase REST and Auth APIs directly via fetch.
// No need for @supabase/supabase-js or its 5 sub-packages.

class SupabaseQuery {
  constructor(url, key, table, headers) {
    this.url = url;
    this.key = key;
    this.table = table;
    this.base = `${url}/rest/v1/${table}`;
    this.params = [];
    this.headers = { ...headers, apikey: key, Authorization: `Bearer ${key}` };
    this._count = null;
    this._single = false;
    this._maybeSingle = false;
    this._head = false;
  }

  _clone() {
    const q = new SupabaseQuery(this.url, this.key, this.table, this.headers);
    q.params = [...this.params];
    q._count = this._count;
    q._single = this._single;
    q._maybeSingle = this._maybeSingle;
    q._head = this._head;
    return q;
  }

  _addParam(k, v) { this.params.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`); return this; }

  eq(col, val) { return this._addParam(`${col}=eq.${val}`); }
  neq(col, val) { return this._addParam(`${col}=neq.${val}`); }
  gt(col, val) { return this._addParam(`${col}=gt.${val}`); }
  gte(col, val) { return this._addParam(`${col}=gte.${val}`); }
  lt(col, val) { return this._addParam(`${col}=lt.${val}`); }
  lte(col, val) { return this._addParam(`${col}=lte.${val}`); }
  like(col, val) { return this._addParam(`${col}=like.${val}`); }
  ilike(col, val) { return this._addParam(`${col}=ilike.${val}`); }
  in(col, vals) { return this._addParam(`${col}=in.(${vals.join(',')})`); }
  contains(col, vals) {
    if (Array.isArray(vals)) return this._addParam(`${col}=cs.{${vals.join(',')}}`);
    return this._addParam(`${col}=cs.${vals}`);
  }
  order(col, opts = {}) { return this._addParam(`order=${col}.${opts.ascending === false ? 'desc' : 'asc'}`); }
  limit(n) { return this._addParam(`limit=${n}`); }
  single() { this._single = true; this._maybeSingle = false; return this; }
  maybeSingle() { this._single = true; this._maybeSingle = true; return this; }

  select(columns = '*') {
    const q = this._clone();
    q.columns = columns;
    return q;
  }

  async _request(method, body) {
    let url = `${this.base}`;
    const sep = this.params.length > 0 ? '&' : '';
    if (method === 'GET' && this.params.length > 0) url += `?${this.params.join('&')}`;
    if (this.columns) url += sep ? `&select=${encodeURIComponent(this.columns)}` : `?select=${encodeURIComponent(this.columns)}`;

    const fetchHeaders = { ...this.headers, Prefer: 'return=representation' };
    if (this._count) fetchHeaders.Prefer = `count=${this._count}`;
    if (this._single) fetchHeaders.Accept = 'application/vnd.pgrst.object+json';

    const opts = { method, headers: fetchHeaders };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(url, opts);
    if (this._single) {
      if (res.status === 404) {
        if (this._maybeSingle) return { data: null, error: null };
        return { data: null, error: new Error('{"code":"PGRST116","details":"The result contains 0 rows","hint":null,"message":"Cannot coerce the result to a single JSON object"}') };
      }
      if (!res.ok) {
        const errBody = await res.text();
        return { data: null, error: new Error(errBody) };
      }
      const data = await res.json();
      return { data, error: null };
    }
    if (!res.ok) {
      const errBody = await res.text();
      return { data: null, error: new Error(errBody) };
    }
    const data = await res.json();
    const count = res.headers.get('content-range');
    return { data, error: null, count: count ? parseInt(count.split('/')[1]) : null };
  }

  then(resolve, reject) {
    return this._request('GET').then(resolve, reject);
  }
}

class SupabaseTable {
  constructor(url, key, table, headers) {
    this.url = url;
    this.key = key;
    this.table = table;
    this.headers = headers;
  }
  select(columns) {
    return new SupabaseQuery(this.url, this.key, this.table, this.headers).select(columns);
  }
  insert(data) {
    const q = new SupabaseQuery(this.url, this.key, this.table, this.headers);
    q._method = 'POST';
    q._body = Array.isArray(data) ? data : [data];
    q._request = async (method, body) => {
      const url = `${this.url}/rest/v1/${this.table}?select=*`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { ...this.headers, apikey: this.key, Authorization: `Bearer ${this.key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify(q._body),
      });
      if (!res.ok) {
        const errBody = await res.text();
        return { data: null, error: new Error(errBody) };
      }
      const data = await res.json();
      return { data, error: null };
    };
    return q;
  }
  upsert(data, opts = {}) {
    const q = new SupabaseQuery(this.url, this.key, this.table, this.headers);
    q._body = Array.isArray(data) ? data : [data];
    q._request = async () => {
      let url = `${this.url}/rest/v1/${this.table}?select=*`;
      if (opts.onConflict) url += `&on_conflict=${opts.onConflict}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          ...this.headers, apikey: this.key, Authorization: `Bearer ${this.key}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation,resolution=merge-duplicates',
        },
        body: JSON.stringify(q._body),
      });
      if (!res.ok) {
        const errBody = await res.text();
        return { data: null, error: new Error(errBody) };
      }
      const data = await res.json();
      return { data, error: null };
    };
    return q;
  }
  update(data) {
    const q = new SupabaseQuery(this.url, this.key, this.table, this.headers);
    q._updateData = data;
    q._request = async (method, body) => {
      let url = `${this.url}/rest/v1/${this.table}?select=*`;
      if (q.params.length > 0) url += `&${q.params.join('&')}`;
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { ...this.headers, apikey: this.key, Authorization: `Bearer ${this.key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify(q._updateData),
      });
      if (!res.ok) {
        const errBody = await res.text();
        return { data: null, error: new Error(errBody) };
      }
      const data = await res.json();
      return { data, error: null };
    };
    return q;
  }
  delete() {
    const q = new SupabaseQuery(this.url, this.key, this.table, this.headers);
    q._request = async (method, body) => {
      let url = `${this.url}/rest/v1/${this.table}`;
      if (q.params.length > 0) url += `?${q.params.join('&')}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: { ...this.headers, apikey: this.key, Authorization: `Bearer ${this.key}` },
      });
      if (!res.ok) {
        const errBody = await res.text();
        return { data: null, error: new Error(errBody) };
      }
      return { data: null, error: null };
    };
    return q;
  }
}

class SupabaseAuth {
  constructor(url, key) {
    this.url = `${url}/auth/v1`;
    this.key = key;
  }

  async getUser(token) {
    const res = await fetch(`${this.url}/user`, {
      headers: { apikey: this.key, Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { data: { user: null }, error: new Error(await res.text()) };
    const user = await res.json();
    return { data: { user }, error: null };
  }

  async signUp({ email, password, options }) {
    const res = await fetch(`${this.url}/signup`, {
      method: 'POST',
      headers: { apikey: this.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, data: options?.data }),
    });
    const body = await res.json();
    if (!res.ok) return { data: null, error: new Error(body.msg || body.error || 'Signup failed') };
    // Auto-confirm for demo; in production use email verification
    return {
      data: { user: body, session: { access_token: body.access_token || '' } },
      error: null,
    };
  }

  async signInWithPassword({ email, password }) {
    const res = await fetch(`${this.url}/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: this.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const body = await res.json();
    if (!res.ok) return { data: null, error: new Error(body.error_description || body.error || 'Login failed') };
    return { data: { user: body.user, session: { access_token: body.access_token } }, error: null };
  }

  onAuthStateChange() {
    return { data: { subscription: { unsubscribe: () => {} } } };
  }

  getSession() {
    return Promise.resolve({ data: { session: null }, error: null });
  }
}

class SupabaseClient {
  constructor(supabaseUrl, supabaseKey) {
    this.url = supabaseUrl.replace(/\/$/, '');
    this.key = supabaseKey;
    this.auth = new SupabaseAuth(this.url, this.key);
    this._headers = { apikey: this.key, Authorization: `Bearer ${this.key}` };
  }

  from(table) {
    return new SupabaseTable(this.url, this.key, table, this._headers);
  }

  rpc(fn, args = {}) {
    const url = `${this.url}/rest/v1/rpc/${fn}`;
    return {
      then: async (resolve, reject) => {
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { ...this._headers, 'Content-Type': 'application/json' },
            body: JSON.stringify(args),
          });
          const data = await res.json();
          resolve({ data, error: res.ok ? null : data });
        } catch (e) { reject(e); }
      },
    };
  }
}

function createClient(url, key) {
  return new SupabaseClient(url, key);
}

module.exports = { createClient };
