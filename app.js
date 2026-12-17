'use strict';
/* Mand — shopping list in supermarket order. Data lives in Supabase (table mand_items), protected by the
   list's secret key (sent as x-list-key; row-level security only matches rows with that key). */

const AISLES = ['Fruit & veg', 'Fresh herbs', 'Meat & fish', 'Dairy & eggs', 'Bread & bakery', 'Rice, pasta & grains',
  'Tins & jars', 'Spices & seasoning', 'Baking', 'Oils, sauces & condiments', 'Nuts & seeds', 'World foods', 'Frozen',
  'Drinks', 'Other'];
const NL = { 'Fruit & veg': 'Groente & fruit', 'Fresh herbs': 'Verse kruiden', 'Meat & fish': 'Vlees & vis', 'Dairy & eggs': 'Zuivel & eieren',
  'Bread & bakery': 'Brood & banket', 'Rice, pasta & grains': 'Rijst, pasta & granen', 'Tins & jars': 'Conserven', 'Spices & seasoning': 'Kruiden & specerijen',
  'Baking': 'Bakken', 'Oils, sauces & condiments': 'Olie, sauzen & smaakmakers', 'Nuts & seeds': 'Noten & zaden', 'World foods': 'Wereldkeuken',
  'Frozen': 'Diepvries', 'Drinks': 'Dranken', 'Other': 'Overig' };
/* Typical walking order per chain (general layout — every branch differs; each can be re-ordered and is remembered). */
const STORES = {
  any:   { name: 'Any store', order: ['Fruit & veg', 'Fresh herbs', 'Bread & bakery', 'Meat & fish', 'Dairy & eggs', 'Rice, pasta & grains', 'World foods', 'Tins & jars', 'Spices & seasoning', 'Oils, sauces & condiments', 'Baking', 'Nuts & seeds', 'Drinks', 'Frozen', 'Other'] },
  ah:    { name: 'Albert Heijn', order: ['Fruit & veg', 'Fresh herbs', 'Bread & bakery', 'Meat & fish', 'Dairy & eggs', 'Rice, pasta & grains', 'World foods', 'Oils, sauces & condiments', 'Tins & jars', 'Spices & seasoning', 'Baking', 'Nuts & seeds', 'Drinks', 'Frozen', 'Other'] },
  jumbo: { name: 'Jumbo', order: ['Fruit & veg', 'Fresh herbs', 'Bread & bakery', 'Meat & fish', 'Dairy & eggs', 'Tins & jars', 'Rice, pasta & grains', 'World foods', 'Oils, sauces & condiments', 'Spices & seasoning', 'Baking', 'Nuts & seeds', 'Frozen', 'Drinks', 'Other'] },
  lidl:  { name: 'Lidl', order: ['Bread & bakery', 'Fruit & veg', 'Fresh herbs', 'Dairy & eggs', 'Meat & fish', 'Rice, pasta & grains', 'Tins & jars', 'Oils, sauces & condiments', 'Spices & seasoning', 'Baking', 'World foods', 'Nuts & seeds', 'Drinks', 'Frozen', 'Other'] },
  aldi:  { name: 'Aldi', order: ['Fruit & veg', 'Fresh herbs', 'Bread & bakery', 'Rice, pasta & grains', 'Tins & jars', 'Oils, sauces & condiments', 'Spices & seasoning', 'Baking', 'World foods', 'Nuts & seeds', 'Drinks', 'Dairy & eggs', 'Meat & fish', 'Frozen', 'Other'] },
  dirk:  { name: 'Dirk', order: ['Fruit & veg', 'Fresh herbs', 'Meat & fish', 'Dairy & eggs', 'Bread & bakery', 'Rice, pasta & grains', 'World foods', 'Tins & jars', 'Oils, sauces & condiments', 'Spices & seasoning', 'Baking', 'Nuts & seeds', 'Drinks', 'Frozen', 'Other'] },
  plus:  { name: 'Plus', order: ['Fruit & veg', 'Fresh herbs', 'Bread & bakery', 'Meat & fish', 'Dairy & eggs', 'Rice, pasta & grains', 'World foods', 'Tins & jars', 'Oils, sauces & condiments', 'Spices & seasoning', 'Baking', 'Nuts & seeds', 'Drinks', 'Frozen', 'Other'] },
  toko:  { name: 'Toko / Asian store', order: ['Fruit & veg', 'Fresh herbs', 'Rice, pasta & grains', 'Spices & seasoning', 'Oils, sauces & condiments', 'Tins & jars', 'World foods', 'Nuts & seeds', 'Dairy & eggs', 'Meat & fish', 'Frozen', 'Drinks', 'Baking', 'Bread & bakery', 'Other'] },
};
/* Where each aisle usually is, per chain (general layout; Mand then learns your branch from your trips). */
const Z = { in: 'entrance', veg: 'with the veg', bake: 'bakery corner', bakeIn: 'bakery, at the door', chill: 'chilled wall', chillBack: 'chilled, back wall',
  mid: 'middle aisles', back: 'back wall', freeze: 'freezers', freezeTill: 'freezers by the tills', chest: 'chest freezers', till: 'by the tills', counter: 'meat counter' };
const ZONES = {
  any:   { 'Fruit & veg': Z.in, 'Fresh herbs': Z.veg, 'Bread & bakery': Z.bake, 'Meat & fish': Z.chill, 'Dairy & eggs': Z.chill, Drinks: Z.back, Frozen: Z.freeze },
  ah:    { 'Fruit & veg': Z.in, 'Fresh herbs': Z.veg, 'Bread & bakery': Z.bake, 'Meat & fish': Z.chillBack, 'Dairy & eggs': Z.chillBack, Drinks: Z.back, Frozen: Z.freezeTill },
  jumbo: { 'Fruit & veg': Z.in, 'Fresh herbs': Z.veg, 'Bread & bakery': Z.bake, 'Meat & fish': Z.chill, 'Dairy & eggs': Z.chill, Frozen: Z.freeze, Drinks: 'last aisle' },
  lidl:  { 'Bread & bakery': Z.bakeIn, 'Fruit & veg': 'just inside', 'Fresh herbs': Z.veg, 'Dairy & eggs': Z.chill, 'Meat & fish': Z.chill, 'World foods': 'small shelf, middle', Drinks: 'near the end', Frozen: Z.chest },
  aldi:  { 'Fruit & veg': Z.in, 'Fresh herbs': Z.veg, 'Bread & bakery': Z.bakeIn, Drinks: 'before the tills', 'Dairy & eggs': Z.chillBack, 'Meat & fish': Z.chillBack, Frozen: Z.chest },
  dirk:  { 'Fruit & veg': Z.in, 'Fresh herbs': Z.veg, 'Meat & fish': Z.counter, 'Dairy & eggs': Z.chill, 'Bread & bakery': Z.bake, Drinks: Z.back, Frozen: Z.freezeTill },
  plus:  { 'Fruit & veg': Z.in, 'Fresh herbs': Z.veg, 'Bread & bakery': Z.bake, 'Meat & fish': Z.chillBack, 'Dairy & eggs': Z.chillBack, Drinks: Z.back, Frozen: Z.freezeTill },
  toko:  { 'Fruit & veg': 'at the front', 'Fresh herbs': 'at the front', 'Rice, pasta & grains': 'big bags, on the floor', 'Spices & seasoning': 'front shelves', Frozen: 'back freezers' },
};
for (const k in ZONES) for (const a of ['Rice, pasta & grains', 'Tins & jars', 'Spices & seasoning', 'Baking', 'Oils, sauces & condiments', 'Nuts & seeds', 'World foods'])
  if (!ZONES[k][a]) ZONES[k][a] = Z.mid;
/* Discounters often don't carry speciality ingredients. */
const SPARSE = { lidl: ['World foods'], aldi: ['World foods'], dirk: ['World foods'] };

/* Simple aisle guess for items typed into Mand by hand (English + Dutch words). */
const GUESS = [
  ['Fresh herbs', /\b(coriander|cilantro|basil|parsley|mint|dill|chives|thyme|rosemary|curry leaves|koriander|basilicum|peterselie|munt|dille|bieslook|tijm|rozemarijn)\b/],
  ['Fruit & veg', /\b(tomato|onion|garlic|ginger|potato|carrot|apple|banana|lemon|lime|pepper|chilli|chili|spinach|lettuce|cucumber|courgette|zucchini|aubergine|eggplant|mushroom|avocado|broccoli|cauliflower|cabbage|leek|celery|orange|grape|berry|berries|mango|okra|beans green|tomaat|tomaten|ui|uien|knoflook|gember|aardappel|wortel|appel|banaan|citroen|limoen|paprika|spinazie|sla|komkommer|champignon|bloemkool|kool|prei|selderij|sinaasappel|druif)\w*/],
  ['Meat & fish', /\b(chicken|beef|pork|lamb|mince|bacon|sausage|fish|salmon|tuna|prawn|shrimp|cod|kip|rund|varken|lam|gehakt|spek|worst|vis|zalm|tonijn|garnaal|kabeljauw)\w*/],
  ['Dairy & eggs', /\b(milk|cheese|yogurt|yoghurt|butter|cream|egg|eggs|paneer|ghee|melk|kaas|boter|room|ei|eieren|kwark)\w*/],
  ['Bread & bakery', /\b(bread|bun|roll|wrap|tortilla|pita|naan|croissant|brood|broodje|bolletje)\w*/],
  ['Rice, pasta & grains', /\b(rice|pasta|spaghetti|noodle|oats|quinoa|couscous|lentil|dal|bulgur|rijst|noedel|havermout|linzen)\w*/],
  ['Tins & jars', /\b(tin|tinned|canned|chickpea|kidney|beans|passata|tomato paste|puree|coconut milk|kikkererwt|bonen|tomatenpuree|kokosmelk)\w*/],
  ['Spices & seasoning', /\b(cumin|turmeric|paprika powder|chilli powder|garam masala|coriander powder|salt|black pepper|cinnamon|cardamom|clove|mustard seed|fennel|nutmeg|stock cube|komijn|kurkuma|kaneel|kardemom|zout|peper|nootmuskaat|bouillon)\w*/],
  ['Baking', /\b(flour|sugar|baking powder|baking soda|yeast|vanilla|cocoa|chocolate|bloem|meel|suiker|bakpoeder|gist|cacao)\w*/],
  ['Oils, sauces & condiments', /\b(oil|vinegar|soy|ketchup|mayo|mustard|sauce|honey|olie|azijn|ketjap|mosterd|saus|honing)\w*/],
  ['Nuts & seeds', /\b(almond|cashew|peanut|walnut|pistachio|sesame|seeds|nuts|amandel|cashewnoot|pinda|walnoot|sesam|noten|zaden)\w*/],
  ['Frozen', /\b(frozen|ice cream|peas frozen|diepvries|ijs)\w*/],
  ['Drinks', /\b(water|juice|beer|wine|coffee|tea|soda|cola|sap|bier|wijn|koffie|thee)\b/],
];
const guessAisle = name => { const n = ' ' + name.toLowerCase() + ' '; for (const [a, re] of GUESS) if (re.test(n)) return a; return 'Other'; };

const $app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pref = (k, d) => { try { const v = localStorage.getItem('mand.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const setPref = (k, v) => { try { localStorage.setItem('mand.' + k, JSON.stringify(v)); } catch {} };
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  store: svg('<path d="M3 9l1.5-5h15L21 9M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 13v7h14v-7"/>'),
  chev: svg('<path d="M6 9l6 6 6-6"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  up: svg('<path d="M18 15l-6-6-6 6"/>'),
  down: svg('<path d="M6 9l6 6 6-6"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  refresh: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>'),
  back: svg('<path d="M15 18l-6-6 6-6"/>'),
  cart: svg('<path d="M3 4h2.2l2.3 11h10.8L21 7H6.3M9.5 20h.01M17.5 20h.01"/>'),
  cook: svg('<path d="M4 11h16a8 8 0 0 1-16 0zM12 3v4M8 5v2M16 5v2"/>'),
  speaker: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  text: svg('<path d="M4 7V5h16v2M9 19h6M12 5v14"/>'),
  list: svg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  timer: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>'),
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  check: svg('<path d="M5 12l5 5 9-10"/>'),
  trash: svg('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
};

/* ------------------------------------------------------------ quantities */
function frac(n) {
  const w = Math.floor(n + 1e-9), f = n - w, o = [[0, ''], [.25, '¼'], [1 / 3, '⅓'], [.5, '½'], [2 / 3, '⅔'], [.75, '¾'], [1, '']];
  let b = o[0]; for (const x of o) if (Math.abs(f - x[0]) < Math.abs(f - b[0])) b = x;
  if (b[0] === 1) return String(w + 1); if (!b[1]) return String(w || (n > 0 ? '¼' : '0')); return (w || '') + b[1];
}
function amount(it, scale = 1) {
  if (it.qty == null) return '';
  if (it.qty_max != null && +it.qty_max > +it.qty) {
    const lo = amount({ qty: it.qty * scale, unit: it.unit }), hi = amount({ qty: it.qty_max * scale, unit: it.unit });
    const u = (it.unit || '').trim(); return u && lo.endsWith(' ' + u) ? lo.slice(0, -u.length - 1) + '–' + hi : lo + '–' + hi;
  }
  let q = +it.qty * scale, u = (it.unit || '').trim();
  if (u === 'g' && q >= 1000) { q /= 1000; u = 'kg'; }
  if (u === 'ml' && q >= 1000) { q /= 1000; u = 'l'; }
  let t;
  if (u === 'g' || u === 'ml') t = String(q < 20 ? Math.round(q) : q < 250 ? Math.round(q / 5) * 5 : Math.round(q / 10) * 10);
  else if (u === 'kg' || u === 'l') t = String(Math.round(q * 100) / 100);
  else if (['', 'piece', 'clove', 'bunch', 'head', 'can', 'slice', 'sprig', 'stick', 'leaf'].includes(u) && q >= 1) t = q < 3 ? frac(Math.round(q * 2) / 2) : String(Math.round(q));
  else t = q >= 10 ? String(Math.round(q)) : frac(q);
  if (q > 1 && ['clove', 'bunch', 'head', 'can', 'slice', 'sprig', 'stick', 'piece'].includes(u)) u = u === 'bunch' ? 'bunches' : u + 's';
  return [t, u].filter(Boolean).join(' ');
}

/* ------------------------------------------------------------ Supabase (PostgREST) */
const cfg = () => pref('cfg', null);
async function db(method, path, body) {
  const c = cfg(); if (!c) throw new Error('Not set up');
  const r = await fetch(`${c.u}/rest/v1/${path}`, {
    method, cache: 'no-store',
    headers: { apikey: c.a, Authorization: `Bearer ${c.a}`, 'x-list-key': c.k, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 404) { const e = new Error('A Mand table is missing. Run the latest setup SQL in Supabase (Settings → Database setup).'); e.missing = true; throw e; }
  if (r.status === 401 || r.status === 403) throw new Error('Supabase refused the request. Check the project URL and anon key.');
  if (!r.ok) {
    const txt = await r.text().catch(() => '');
    if (r.status === 400 && /PGRST204|missing/.test(txt)) { const e = new Error('To use “Not found”, run the latest setup SQL in Supabase (Settings → Database setup).'); e.needSql = true; throw e; }
    throw new Error(`Supabase error ${r.status}`);
  }
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

/* Offline-safe changes: a queue that is replayed when the connection returns. */
const Q = {
  load: () => pref('queue', []),
  save: q => setPref('queue', q),
  push(op) { const q = Q.load(); q.push(op); Q.save(q); },
  async flush() {
    if (Q.busy) return (Q.again = true, Q.busy);   // one flush at a time, so an op is never sent twice
    let q = Q.load(); if (!q.length || !navigator.onLine) return;
    let done; Q.busy = new Promise(r => done = r);
    try { while (q.length) {
      const op = q[0];
      try {
        if (op.t === 'del') await db('DELETE', `mand_items?id=eq.${encodeURIComponent(op.id)}`);
        if (op.t === 'add') await db('POST', 'mand_items', { ...op.item, list_key: cfg().k });
        if (op.t === 'rdel') await db('DELETE', `mand_recipes?mise_id=eq.${encodeURIComponent(op.id)}`);
        if (op.t === 'upd') await db('PATCH', `mand_items?id=eq.${encodeURIComponent(op.id)}`, op.patch);
        Live.ping();
      } catch (e) {
        if (!navigator.onLine || /Failed to fetch|NetworkError|Load failed/.test(e.message)) return;   // keep for later
        if (e.needSql) { S.error = e.message; render(); }
      }
      q = Q.load(); q.shift(); Q.save(q);
    } } finally { Q.busy = null; done(); }
    if (Q.again) { Q.again = false; return Q.flush(); }
  },
};

/* ------------------------------------------------------------ state */
const S = {
  items: pref('cache', []), recipes: pref('recipes', []), recipesMissing: false,
  pending: new Map(), offline: !navigator.onLine, error: null,
};
const store = () => pref('store', 'any');
const nl = () => pref('dutch', true);
const orderFor = id => { const custom = pref('order.' + id, null); const base = STORES[id]?.order || STORES.any.order;
  return custom && custom.length === base.length ? custom : base; };
const today = () => new Date().toISOString().slice(0, 10);
const view = () => location.hash.startsWith('#/r/') ? 'recipe' : location.hash === '#/recipes' ? 'recipes' : 'list';

function toast(msg, ms = 2600, action) {
  const t = document.getElementById('toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}`;
  t.hidden = false;
  if (action) t.querySelector('button').onclick = () => { t.hidden = true; clearTimeout(toast._t); action.run(); };
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

function sheet(title, html, onMount) {
  const w = document.createElement('div');
  w.className = 'sheet-wrap';
  w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-head"><h3>${esc(title)}</h3>
    <button class="icon-btn" data-close aria-label="Close">${ICON.close}</button></div><div class="sheet-body">${html}</div></div>`;
  const close = () => { w.classList.add('out'); setTimeout(() => w.remove(), 150); };
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-close]')) close(); });
  document.body.appendChild(w);
  onMount?.(w, close);
  return close;
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); }
  catch { toast('Select the text and copy it'); }
}

/* ------------------------------------------------------------ live sync between phones
   Supabase Realtime “broadcast”: after any change a phone sends a content-free “changed” ping on a channel
   named after a hash of the list key (unguessable); the others refetch. Open only while Mand is visible. */
const Live = {
  ws: null, topic: null, ref: 0, hb: null, retry: 1000, joined: false,
  async topicName() {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mand:' + cfg().k));
    return 'realtime:mand-' + [...new Uint8Array(d)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
  },
  async open() {
    if (!cfg() || this.ws || document.visibilityState !== 'visible' || !navigator.onLine) return;
    this.topic = await this.topicName();
    const c = cfg();
    let ws;
    try { ws = new WebSocket(`${c.u.replace(/^https/, 'wss')}/realtime/v1/websocket?apikey=${encodeURIComponent(c.a)}&vsn=1.0.0`); }
    catch { return; }
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 1000;
      this.send({ topic: this.topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false }, access_token: c.a } });
      this.hb = setInterval(() => this.send({ topic: 'phoenix', event: 'heartbeat', payload: {} }), 25000);
    };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.topic === this.topic && m.event === 'phx_reply' && m.payload?.status === 'ok') this.joined = true;
      if (m.topic === this.topic && m.event === 'broadcast' && m.payload?.event === 'changed') refreshSoon();
    };
    ws.onclose = () => {
      clearInterval(this.hb); this.ws = null; this.joined = false;
      if (document.visibilityState === 'visible' && navigator.onLine) setTimeout(() => this.open(), this.retry = Math.min(this.retry * 2, 30000));
    };
    ws.onerror = () => { try { ws.close(); } catch {} };
  },
  close() { clearInterval(this.hb); if (this.ws) { this.ws.onclose = null; try { this.ws.close(); } catch {} } this.ws = null; this.joined = false; },
  send(msg) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ ...msg, ref: String(++this.ref) })); },
  ping() { if (this.joined) this.send({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'changed', payload: {} } }); },
};
let refreshTimer = null;
const refreshSoon = () => { clearTimeout(refreshTimer); refreshTimer = setTimeout(refresh, 300); };

/* ------------------------------------------------------------ setup */
const SUPA_RE = /^https:\/\/[a-z0-9]{10,40}\.supabase\.co$/;
const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const codeOf = c => btoa(JSON.stringify({ u: c.u, a: c.a, k: c.k })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function parseCode(code) {
  code = (code || '').trim();
  if (code.includes('#join=')) code = code.split('#join=')[1];
  try {
    const d = JSON.parse(atob(code.replace(/-/g, '+').replace(/_/g, '/')));
    if (SUPA_RE.test(d.u) && d.a?.length > 20 && /^[\w-]{32,}$/.test(d.k)) return d;
  } catch {}
  return null;
}

function viewSetup() {
  $app.innerHTML = `
    <div class="center">
      <img src="icons/icon.svg" class="big-icon" alt="">
      <h1>Mand</h1>
      <p class="muted">Your shopping list, sorted in supermarket order.</p>
      <div class="card setup">
        <h3>Join your list</h3>
        <p class="muted small">On a device that already has Mand: Settings → Add a device. Scan the code, or paste the link here.</p>
        <input id="join" placeholder="Paste link or code" autocomplete="off" autocapitalize="off" spellcheck="false">
        <button class="btn primary wide" id="joinbtn">Join</button>
      </div>
      <details class="card setup"><summary><h3>Start a new list</h3></summary>
        <p class="muted small">Uses your Supabase project (the one Qorvexa and Morsel use): Project Settings → API.</p>
        <input id="url" placeholder="Project URL — https://xxxx.supabase.co" autocomplete="off" autocapitalize="off" spellcheck="false">
        <input id="anon" placeholder="anon public key" autocomplete="off" autocapitalize="off" spellcheck="false">
        <button class="btn primary wide" id="newbtn">Create list</button>
      </details>
      <p class="err" id="err" hidden></p>
    </div>`;
  const err = m => { const e = document.getElementById('err'); e.textContent = m; e.hidden = false; };
  document.getElementById('joinbtn').onclick = () => {
    const c = parseCode(document.getElementById('join').value);
    if (!c) return err('That isn\'t a Mand link or code.');
    setPref('cfg', c); start();
  };
  document.getElementById('newbtn').onclick = async () => {
    const u = document.getElementById('url').value.trim().replace(/\/+$/, ''), a = document.getElementById('anon').value.trim();
    if (!SUPA_RE.test(u)) return err('The project URL looks like https://abcdefgh.supabase.co');
    if (a.length < 20) return err('Paste the anon public key.');
    setPref('cfg', { u, a, k: newKey() });
    try { await db('GET', 'mand_items?select=id&limit=1'); start(); }
    catch (e) { start(); showSQL(e.message); }
  };
}

function showSQL(reason) {
  sheet('Database setup', `
    ${reason ? `<p class="err">${esc(reason)}</p>` : ''}
    <ol class="steps"><li>Open your Supabase project → <b>SQL Editor</b> → New query.</li>
      <li>Paste this and press <b>Run</b>. It only creates Mand's own tables and keeps anything already on your list.</li>
      <li>Come back and tap <b>Test</b>.</li></ol>
    <textarea class="code" readonly id="sql">Loading…</textarea>
    <div class="row"><button class="btn ghost" id="cp">Copy SQL</button><button class="btn primary" id="test">Test</button></div>`, (w, close) => {
    fetch('supabase/setup.sql').then(r => r.text()).then(t => { w.querySelector('#sql').value = t; });
    w.querySelector('#cp').onclick = () => copy(w.querySelector('#sql').value);
    w.querySelector('#test').onclick = async () => {
      try { await db('GET', 'mand_items?select=id&limit=1'); await db('GET', 'mand_recipes?select=mise_id&limit=1'); S.recipesMissing = false; toast('Connected ✓'); close(); refresh(); }
      catch (e) { toast(e.message, 5000); }
    };
  });
}

/* ------------------------------------------------------------ header (shared by list + recipes) */
function header(active) {
  const sid = store(), nRec = S.recipes.length;
  return `
    <div class="bar">
      <div class="brand"><img src="icons/icon.svg" alt="">Mand</div>
      ${active === 'list' ? `<button class="store-btn" id="store">${ICON.store}<span>${esc(STORES[sid]?.name || 'Any store')}</span>${ICON.chev}</button>` : ''}
      <button class="icon-btn" id="settings" aria-label="Settings">${ICON.gear}</button>
    </div>
    ${nRec ? `<div class="tabs" role="tablist"><a href="#/" class="${active === 'list' ? 'on' : ''}" role="tab">List</a><a href="#/recipes" class="${active === 'recipes' ? 'on' : ''}" role="tab">Recipes <span>${nRec}</span></a></div>` : ''}
    ${S.offline ? `<div class="status">Offline — changes are saved and sync when you're back online.</div>` : ''}
    ${S.error ? `<div class="status err">${esc(S.error)}</div>` : ''}`;
}
function bindHeader() {
  document.getElementById('store')?.addEventListener('click', pickStore);
  document.getElementById('settings')?.addEventListener('click', settings);
}

/* ------------------------------------------------------------ list */
function render() {
  if (view() !== 'list') return;
  const sid = store(), order = orderFor(sid), dutch = nl(), byRecipe = pref('group', 'aisle') === 'recipe', shop = document.body.classList.contains('shopmode');
  const items = mergeItems(S.items.filter(i => !S.pending.has(i.id) && !i.missing));
  const missing = mergeItems(S.items.filter(i => !S.pending.has(i.id) && i.missing));
  let groups;
  if (byRecipe) {
    const map = new Map();
    for (const i of items) { const k = i.recipes[0] || 'Added by you'; if (!map.has(k)) map.set(k, []); map.get(k).push(i); }
    for (const l of map.values()) l.sort((a, b) => order.indexOf(a.aisle) - order.indexOf(b.aisle));
    groups = [...map].sort(([a], [b]) => (a === 'Added by you') - (b === 'Added by you')).map(([k, l]) => [k, k, l]);
  } else {
    groups = order.map(a => [a, dutch ? NL[a] : a, items.filter(i => (AISLES.includes(i.aisle) ? i.aisle : 'Other') === a)]).filter(([, , l]) => l.length);
  }
  const bought = pref('bought', []).filter(b => b.day === today());
  const learned = pref('learned.' + sid, 0) > 0;
  const add = document.getElementById('addname');
  const keepAdd = add && document.activeElement === add ? add.value : null;
  const row = i => { const amt = i.parts.map(p => amount(p)).filter(Boolean).join(' + '); const main = dutch && i.name_nl ? i.name_nl : i.name;
    const from = i.recipes.length > 1 ? `from ${i.recipes.length} recipes` : byRecipe ? '' : i.recipes[0] || '';
    const sub = [dutch && i.name_nl && i.name_nl.toLowerCase() !== i.name.toLowerCase() ? i.name : '', from].filter(Boolean).join(' · ');
    return `<li data-ids="${esc(i.ids.join(','))}" role="checkbox" aria-checked="false" tabindex="0">
      <div class="row-acts"><button data-miss="${esc(i.ids.join(','))}" tabindex="-1">Not found</button><button data-edit="${esc(i.ids.join(','))}" tabindex="-1">Edit</button></div>
      <div class="row-in"><span class="tick"></span>
      <div class="grow"><div class="name">${amt ? `<b>${i.estimated ? '≈ ' : ''}${esc(amt)}</b> ` : ''}${esc(main)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div></div></li>`; };
  $app.innerHTML = `${header('list')}
    <div class="summary">
      <div class="sum-l"><div><span class="count">${items.length}</span> ${items.length === 1 ? 'thing' : 'things'} to buy</div>
        ${items.length && !byRecipe ? `<div class="muted small">${learned ? `In your ${esc(STORES[sid].name)}'s order` : `${esc(STORES[sid].name)} · typical layout`}</div>` : ''}</div>
      ${items.length ? `<div class="sum-r">
        <div class="mini-seg"><button data-g="aisle" class="${byRecipe ? '' : 'on'}">Aisle</button><button data-g="recipe" class="${byRecipe ? 'on' : ''}">Recipe</button></div>
        <button class="btn ${shop ? 'primary' : 'ghost'} small" id="shop">${ICON.cart}${shop ? 'Done' : 'Shop'}</button></div>` : ''}
    </div>
    ${groups.length ? groups.map(([key, label, l], gi) => `
      <section class="aisle">
        <h2>${byRecipe ? '' : `<span class="n">${gi + 1}</span>`}<span class="al">${esc(label)}</span><span class="cnt">${l.length}</span>${!byRecipe && ZONES[sid]?.[key] && !learned ? `<span class="zone">${esc(ZONES[sid][key])}</span>` : ''}</h2>
        ${!byRecipe && SPARSE[sid]?.includes(key) ? `<p class="sparse">${esc(STORES[sid].name)} often doesn't stock these — AH, Jumbo or a toko will.</p>` : ''}
        <ul>${l.map(row).join('')}</ul>
      </section>`).join('')
    : `<div class="empty"><div class="empty-mark">${ICON.check}</div><b>All done</b><p class="muted">Send a recipe's list from Mise, or add things below.</p></div>`}
    ${missing.length && !shop ? `<section class="missing"><h2><span class="al">Not found</span><span class="cnt">${missing.length}</span><button class="link" id="clearmiss">Clear</button></h2>
      <ul>${missing.map(i => `<li><span class="grow">${i.parts.map(p => amount(p)).filter(Boolean).join(' + ') ? `<b>${esc(i.parts.map(p => amount(p)).filter(Boolean).join(' + '))}</b> ` : ''}${esc(dutch && i.name_nl ? i.name_nl : i.name)}</span>
        <button class="put" data-back="${esc(i.ids.join(','))}">Put back</button></li>`).join('')}</ul></section>` : ''}
    ${bought.length && !shop ? `<details class="bought"><summary>Bought today (${bought.length})</summary>
      <ul>${bought.map((b, i) => `<li data-b="${i}"><span class="grow">${amount(b) ? `<b>${esc(amount(b))}</b> ` : ''}${esc(dutch && b.name_nl ? b.name_nl : b.name)}</span><span class="put">Put back</span></li>`).join('')}</ul></details>` : ''}
    ${shop ? '' : `<div class="usuals" id="usuals" hidden></div>
    <form class="addbar" id="addform" autocomplete="off">
      <input id="addname" placeholder="Add something…" enterkeyhint="done" autocapitalize="sentences" maxlength="160">
      <button type="submit" class="btn primary icon-only" id="addbtn" aria-label="Add">${ICON.plus}</button>
    </form>`}
    ${shop ? `<div class="shopbar"><div><b>${items.length}</b> left</div><div class="shop-progress"><i style="width:${S.shopStart ? Math.round((1 - items.length / S.shopStart) * 100) : 0}%"></i></div></div>` : ''}`;
  bindHeader();
  if (keepAdd !== null) { const n = document.getElementById('addname'); n.value = keepAdd; n.focus(); }
  const form = document.getElementById('addform');
  if (form) {
    const inp = document.getElementById('addname');
    form.onsubmit = e => { e.preventDefault(); if (!inp.value.trim()) return inp.focus(); addItem(inp.value); };
    // + keeps the keyboard open: no blur, so iOS doesn't move the page under the finger before the tap lands
    const btn = document.getElementById('addbtn');
    btn.addEventListener('pointerdown', e => { if (document.activeElement === inp) e.preventDefault(); });
    btn.addEventListener('mousedown', e => { if (document.activeElement === inp) e.preventDefault(); });
    inp.addEventListener('focus', showUsuals);
    inp.addEventListener('input', showUsuals);
    inp.addEventListener('blur', () => setTimeout(() => { const u = document.getElementById('usuals'); if (u && document.activeElement !== inp) u.hidden = true; }, 200));
    if (!items.length) showUsuals();
  }
  $app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { setPref('group', b.dataset.g); render(); });
  document.getElementById('shop')?.addEventListener('click', toggleShop);
  $app.querySelectorAll('.aisle li').forEach(li => {
    li.onclick = e => {
      if (e.target.closest('[data-edit]')) return editItem(li.dataset.ids.split(','));
      if (e.target.closest('[data-miss]')) return setMissing(li.dataset.ids.split(','), true);
      if (li._swiped) { li._swiped = false; return; }
      if (li.classList.contains('open')) return li.classList.remove('open');
      tick(li);
    };
    li.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tick(li); } };
    li.oncontextmenu = e => { e.preventDefault(); editItem(li.dataset.ids.split(',')); };
    swipeRow(li);
  });
  $app.querySelectorAll('[data-b]').forEach(li => li.onclick = () => putBack(+li.dataset.b));
  $app.querySelectorAll('[data-back]').forEach(b => b.onclick = () => setMissing(b.dataset.back.split(','), false));
  document.getElementById('clearmiss')?.addEventListener('click', clearMissing);
}

/* Not found: the item leaves the list (so the trip can be finished) but stays in “Not found” to get elsewhere. */
function setMissing(ids, on, quiet) {
  const list = S.items.filter(i => ids.includes(i.id)); if (!list.length) return;
  for (const i of list) {
    i.missing = on;
    if (!i.id.startsWith('local-')) Q.push({ t: 'upd', id: i.id, patch: { missing: on } });
  }
  setPref('cache', S.items);
  Q.flush().then(() => setOffline(!navigator.onLine));
  render();
  const n = list[0].name_nl && nl() ? list[0].name_nl : list[0].name;
  if (!quiet) toast(on ? `Not found: ${n}` : `Back on the list: ${n}`, 4000, on ? { label: 'Undo', run: () => setMissing(ids, false, true) } : null);
}
function clearMissing() {
  const ids = S.items.filter(i => i.missing && !S.pending.has(i.id)).map(i => i.id); if (!ids.length) return;
  for (const id of ids) S.pending.set(id, setTimeout(() => commitDelete(id, true), 5000));
  render();
  toast(`Cleared ${ids.length} not found`, 5000, { label: 'Undo', run: () => { for (const id of ids) { clearTimeout(S.pending.get(id)); S.pending.delete(id); } render(); } });
}

/* Shopping mode: bigger rows, nothing else on screen, screen stays on, progress at the bottom. */
let wake = null;
async function toggleShop() {
  const on = !document.body.classList.contains('shopmode');
  const left = S.items.filter(i => !S.pending.has(i.id) && !i.missing), nLeft = mergeItems(left).length;
  if (!on && left.length) {
    const t = document.getElementById('toast'); if (t) t.hidden = true;
    const v = await new Promise(res => sheet(`${nLeft} ${nLeft === 1 ? 'thing' : 'things'} left`, `
      <p class="muted" style="margin:0 0 16px">Didn't find ${nLeft === 1 ? 'it' : 'them'} here? Move ${nLeft === 1 ? 'it' : 'them'} to Not found to finish the trip — ${nLeft === 1 ? 'it stays' : 'they stay'} there to buy somewhere else.</p>
      <div class="row"><button class="btn ghost" data-v="keep">Keep on the list</button><button class="btn primary" data-v="miss">Not found</button></div>`,
      (w, close) => { w.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { close(); res(b.dataset.v); } });
        w.querySelector('[data-close]').addEventListener('click', () => res(null)); }));
    if (!v) return;
    if (v === 'miss') setMissing(left.map(i => i.id), true, true);
  }
  document.body.classList.toggle('shopmode', on);
  if (on) S.trip = [];
  else learnOrder(store(), S.trip || []);
  S.shopStart = on ? S.items.filter(i => !S.pending.has(i.id)).length : 0;
  try {
    if (on && 'wakeLock' in navigator) wake = await navigator.wakeLock.request('screen');
    else if (!on && wake) { await wake.release(); wake = null; }
  } catch {}
  render();
}

/* Same thing from several recipes → one line (“from 2 recipes”); amounts add up when the unit matches. */
const normName = s => String(s || '').toLowerCase().trim().replace(/\s+/g, ' ').replace(/(es|s)$/, '');
function mergeItems(items) {
  const map = new Map();
  for (const i of items) {
    const k = normName(i.name);
    let m = map.get(k);
    if (!m) { m = { ...i, ids: [], parts: [], recipes: [] }; map.set(k, m); }
    m.ids.push(i.id);
    m.estimated = m.estimated || i.estimated;
    const same = m.parts.find(p => (p.unit || '') === (i.unit || '') && p.qty != null && i.qty != null);
    if (same) same.qty = +same.qty + +i.qty;
    else if (i.qty != null || !m.parts.length) m.parts.push({ qty: i.qty, unit: i.unit || '' });
    for (const r of (i.recipe || '').split(' · ').filter(Boolean)) if (!m.recipes.includes(r)) m.recipes.push(r);
  }
  return [...map.values()];
}

/* Swipe an item left to reveal Edit. */
function swipeRow(li) {
  const inner = li.querySelector('.row-in');
  let x0 = null, y0 = null, dx = 0, horiz = null;
  li.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; horiz = null; inner.style.transition = 'none'; }, { passive: true });
  li.addEventListener('touchmove', e => {
    if (x0 == null) return;
    const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if (horiz === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) horiz = Math.abs(mx) > Math.abs(my);
    if (!horiz) return;
    dx = Math.max(-200, Math.min(0, mx + (li.classList.contains('open') ? -176 : 0)));
    inner.style.transform = `translateX(${dx}px)`;
  }, { passive: true });
  li.addEventListener('touchend', () => {
    inner.style.transition = ''; inner.style.transform = '';
    if (horiz) { li._swiped = true; $app.querySelectorAll('.aisle li.open').forEach(o => o !== li && o.classList.remove('open')); li.classList.toggle('open', dx < -60); }
    x0 = null;
  });
}

const UNITS = ['', 'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'piece', 'bunch', 'head', 'clove', 'can', 'pack', 'slice'];
function editItem(ids) {
  const list = ids.map(id => S.items.find(i => i.id === id)).filter(Boolean); if (!list.length) return;
  const m = mergeItems(list)[0], p = m.parts.length === 1 ? m.parts[0] : { qty: null, unit: '' };
  sheet('Edit', `
    <label class="fld"><span>Name</span><input id="e-name" value="${esc(m.name)}" maxlength="160"></label>
    <div class="fld-row">
      <label class="fld"><span>Amount</span><input id="e-qty" inputmode="decimal" value="${p.qty != null ? esc(String(+(+p.qty).toFixed(2))) : ''}" placeholder="—"></label>
      <label class="fld"><span>Unit</span><select id="e-unit">${UNITS.map(u => `<option value="${u}" ${u === (p.unit || '') ? 'selected' : ''}>${u || '—'}</option>`).join('')}</select></label>
    </div>
    <label class="fld"><span>Aisle</span><select id="e-aisle">${AISLES.map(a => `<option value="${esc(a)}" ${a === m.aisle ? 'selected' : ''}>${esc(nl() ? NL[a] : a)}</option>`).join('')}</select></label>
    ${list.length > 1 ? `<p class="muted small">Saving makes these ${list.length} lines one.</p>` : ''}
    <div class="row"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="e-save">Save</button></div>`, (w, close) => {
    w.querySelector('#e-qty').focus();
    w.querySelector('#e-save').onclick = () => {
      const name = w.querySelector('#e-name').value.trim().slice(0, 160) || m.name;
      const q = parseFloat(w.querySelector('#e-qty').value.replace(',', '.'));
      const patch = { name, qty: Number.isFinite(q) && q >= 0 ? q : null, unit: w.querySelector('#e-unit').value, aisle: w.querySelector('#e-aisle').value, estimated: false };
      if (name !== m.name) patch.name_nl = null;
      const [first, ...rest] = list;
      Object.assign(first, patch);
      if (rest.length) first.recipe = m.recipes.join(' · ').slice(0, 200) || null, patch.recipe = first.recipe;
      S.items = S.items.filter(i => !rest.includes(i));
      setPref('cache', S.items);
      if (!first.id.startsWith('local-')) Q.push({ t: 'upd', id: first.id, patch });
      for (const r of rest) if (!r.id.startsWith('local-')) Q.push({ t: 'del', id: r.id });
      learn(first);
      Q.flush().then(() => setOffline(!navigator.onLine));
      close(); render();
    };
  });
}

/* Learning your branch: the order you tick aisles in Shopping mode becomes that store's order.
   Only the aisles you visited swap places among themselves; the rest keep their spot. */
function learnOrder(sid, trip) {
  const seen = []; for (const a of trip) if (AISLES.includes(a) && !seen.includes(a)) seen.push(a);
  if (seen.length < 2) return;
  const order = [...orderFor(sid)];
  const slots = seen.map(a => order.indexOf(a)).sort((x, y) => x - y);
  const before = order.join('|');
  slots.forEach((pos, i) => { order[pos] = seen[i]; });
  setPref('order.' + sid, order);
  setPref('learned.' + sid, pref('learned.' + sid, 0) + 1);
  if (order.join('|') !== before) toast(`Learned your ${STORES[sid].name} layout from this trip`, 3500);
}

/* Tick = bought: it fades out and is removed from the database after 5 s, unless you tap Undo. */
function tick(li) {
  const ids = li.dataset.ids.split(','), item = S.items.find(i => i.id === ids[0]); if (!item || li.classList.contains('done')) return;
  li.classList.add('done'); li.setAttribute('aria-checked', 'true');
  navigator.vibrate?.(8);
  if (document.body.classList.contains('shopmode') && S.trip && S.trip[S.trip.length - 1] !== item.aisle) S.trip.push(item.aisle);
  setTimeout(() => li.classList.add('gone'), 350);
  for (const id of ids) S.pending.set(id, setTimeout(() => commitDelete(id), 5000));
  setTimeout(render, 650);
  toast(`Bought ${item.name_nl && nl() ? item.name_nl : item.name}`, 5000, { label: 'Undo', run: () => { for (const id of ids) { clearTimeout(S.pending.get(id)); S.pending.delete(id); } render(); } });
}
function commitDelete(id, notBought) {
  S.pending.delete(id);
  const item = S.items.find(i => i.id === id);
  S.items = S.items.filter(i => i.id !== id);
  setPref('cache', S.items);
  if (item && !notBought) {
    const { name, name_nl, qty, unit, aisle, recipe, estimated } = item;
    setPref('bought', [{ name, name_nl, qty, unit, aisle, recipe, estimated, day: today() }, ...pref('bought', []).filter(b => b.day === today())].slice(0, 100));
    learn(item);
  }
  if (id.startsWith('local-')) {   // added offline and never synced: just drop the queued add
    Q.save(Q.load().filter(op => !(op.t === 'add' && op.item.name === item?.name && op.item.qty === item?.qty)));
    render();
    return;
  }
  Q.push({ t: 'del', id });
  Q.flush().then(() => setOffline(!navigator.onLine));
  if (!document.querySelector('.sheet-wrap') && document.activeElement?.id !== 'addname') render();
}
window.addEventListener('pagehide', () => { for (const [id, t] of S.pending) { clearTimeout(t); commitDelete(id, S.items.find(i => i.id === id)?.missing); } });

function putBack(i) {
  const list = pref('bought', []).filter(b => b.day === today());
  const b = list[i]; if (!b) return;
  list.splice(i, 1); setPref('bought', list);
  const { day, ...item } = b;
  insert(item);
  toast(`Back on the list: ${b.name_nl && nl() ? b.name_nl : b.name}`);
}

/* Usuals: things you add or buy often, as one-tap chips above the add bar. */
function learn(item) {
  const k = item.name.toLowerCase().trim(); if (!k) return;
  const u = pref('usual', {});
  const e = u[k] || { name: item.name, name_nl: item.name_nl || null, aisle: item.aisle, n: 0 };
  e.n += 1; e.last = Date.now(); if (item.name_nl) e.name_nl = item.name_nl;
  u[k] = e;
  const keys = Object.keys(u); if (keys.length > 150) keys.sort((a, b) => u[a].last - u[b].last).slice(0, keys.length - 150).forEach(k2 => delete u[k2]);
  setPref('usual', u);
}
function showUsuals() {
  const box = document.getElementById('usuals'); if (!box) return;
  const q = (document.getElementById('addname')?.value || '').toLowerCase().trim();
  const on = new Set(S.items.map(i => i.name.toLowerCase()));
  const list = Object.values(pref('usual', {})).filter(u => u.n >= 2 && !on.has(u.name.toLowerCase()) && (!q || u.name.toLowerCase().includes(q) || (u.name_nl || '').toLowerCase().includes(q)))
    .sort((a, b) => b.n - a.n || b.last - a.last).slice(0, 10);
  box.hidden = !list.length;
  box.innerHTML = list.map(u => `<button type="button" class="uchip" data-u="${esc(u.name)}">${ICON.plus}${esc(nl() && u.name_nl ? u.name_nl : u.name)}</button>`).join('');
  box.querySelectorAll('[data-u]').forEach(b => b.onmousedown = b.ontouchstart = e => {
    e.preventDefault();
    const u = Object.values(pref('usual', {})).find(x => x.name === b.dataset.u);
    if (u) insert({ name: u.name, name_nl: u.name_nl, qty: null, unit: '', aisle: u.aisle, recipe: null, estimated: false });
    showUsuals();
  });
}

function addItem(name) {
  name = (name || '').trim().slice(0, 160);
  if (!name) return;
  const m = name.match(/^(\d+(?:[.,]\d+)?)\s*(g|kg|ml|l|x)?\s+(.+)$/i);
  const base = m ? m[3] : name;
  const known = pref('usual', {})[base.toLowerCase()];
  const item = { name: base, qty: m ? parseFloat(m[1].replace(',', '.')) : null, unit: m && m[2] && m[2].toLowerCase() !== 'x' ? m[2].toLowerCase() : '',
    aisle: known?.aisle || guessAisle(base), name_nl: known?.name_nl || null, recipe: null, estimated: false };
  const inp = document.getElementById('addname'); if (inp) inp.value = '';
  learn(item);
  insert(item);
  document.getElementById('addname')?.focus();
}
async function insert(item) {
  const tmp = { ...item, id: 'local-' + Date.now() + Math.random().toString(36).slice(2, 6) };
  S.items.push(tmp); setPref('cache', S.items); render();
  try {
    const [row] = await db('POST', 'mand_items', { ...item, list_key: cfg().k });
    S.items = S.items.map(i => i.id === tmp.id ? row : i); setPref('cache', S.items);
    Live.ping();
  } catch { Q.push({ t: 'add', item }); setOffline(true); }
}

/* ------------------------------------------------------------ sync */
let refreshing = false;
async function refresh() {
  if (!cfg() || refreshing) return;
  refreshing = true;
  try {
    await Q.flush();
    const [rows, recs] = await Promise.all([
      db('GET', 'mand_items?select=id,name,name_nl,qty,unit,aisle,recipe,estimated,missing,added_at&order=added_at.asc&limit=1000')
        .catch(e => { if (!e.needSql) throw e; S.needSql = true; return db('GET', 'mand_items?select=id,name,name_nl,qty,unit,aisle,recipe,estimated,added_at&order=added_at.asc&limit=1000'); }),
      db('GET', 'mand_recipes?select=mise_id,title,data,updated_at&order=updated_at.desc&limit=200').catch(e => { if (e.missing) { S.recipesMissing = true; return null; } throw e; }),
    ]);
    S.items = rows; setPref('cache', rows);
    if (recs) { S.recipes = recs; setPref('recipes', recs); }
    S.error = null; setOffline(false);
  } catch (e) {
    if (/Failed to fetch|NetworkError|Load failed/.test(e.message) || !navigator.onLine) setOffline(true);
    else S.error = e.message;
  } finally { refreshing = false; }
  if (!document.querySelector('.sheet-wrap, .cook') && document.activeElement?.id !== 'addname') renderView();
}
function setOffline(v) { if (S.offline !== v) { S.offline = v; if (!document.querySelector('.sheet-wrap, .cook')) renderView(); } }

/* ------------------------------------------------------------ store picker + aisle order */
function pickStore() {
  const sid = store();
  sheet('Where are you shopping?', `
    <div class="stores">${Object.entries(STORES).map(([id, s]) => { const first = orderFor(id).slice(0, 3).map(a => nl() ? NL[a] : a).join(' → ');
      return `<button class="store-row ${id === sid ? 'on' : ''}" data-s="${id}"><span class="sn">${esc(s.name)}${pref('learned.' + id, 0) ? '<em>your layout</em>' : ''}<small>${esc(first)} …</small></span>${id === sid ? '<span class="ok">✓</span>' : ''}</button>`; }).join('')}</div>
    <p class="muted small" style="margin:14px 2px 6px">Starts from the usual layout for each chain. Use <b>Shop</b> mode in the store and Mand learns your branch from the order you tick things. You can also set it by hand:</p>
    <button class="btn ghost wide" id="edit">Edit aisle order for ${esc(STORES[sid].name)}</button>`, (w, close) => {
    w.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { setPref('store', b.dataset.s); close(); render(); });
    w.querySelector('#edit').onclick = () => { close(); setTimeout(editOrder, 160); };
  });
}
function editOrder() {
  const sid = store(); let order = [...orderFor(sid)];
  const draw = w => {
    w.querySelector('.order').innerHTML = order.map((a, i) => `<li><span class="n">${i + 1}</span><span class="grow">${esc(nl() ? NL[a] : a)}</span>
      <button class="icon-btn" data-up="${i}" ${i ? '' : 'disabled'} aria-label="Move up">${ICON.up}</button>
      <button class="icon-btn" data-down="${i}" ${i < order.length - 1 ? '' : 'disabled'} aria-label="Move down">${ICON.down}</button></li>`).join('');
  };
  sheet(`Aisle order · ${STORES[sid].name}`, `<ul class="order"></ul>
    <div class="row"><button class="btn ghost" id="reset">Reset to typical</button><button class="btn primary" id="done">Done</button></div>`, (w, close) => {
    draw(w);
    w.querySelector('.order').onclick = e => {
      const u = e.target.closest('[data-up]'), d = e.target.closest('[data-down]');
      if (u) { const i = +u.dataset.up; [order[i - 1], order[i]] = [order[i], order[i - 1]]; }
      if (d) { const i = +d.dataset.down; [order[i + 1], order[i]] = [order[i], order[i + 1]]; }
      if (u || d) { setPref('order.' + sid, order); draw(w); }
    };
    w.querySelector('#reset').onclick = () => { localStorage.removeItem('mand.order.' + sid); localStorage.removeItem('mand.learned.' + sid); order = [...STORES[sid].order]; draw(w); };
    w.querySelector('#done').onclick = () => { close(); render(); };
  });
}

/* ------------------------------------------------------------ recipes (sent from Mise; cookable offline) */
const recipe = id => S.recipes.find(r => r.mise_id === id);
const scaleOf = d => { const u = d.user_servings; if (!u) return 1; return d.servings ? u / d.servings : u; };
const ingMap = d => { const m = {}; (d.ingredient_groups || []).forEach(g => g.items.forEach(i => (m[i.id] = i))); return m; };
function stepHTML(d, text, scale) {
  const m = ingMap(d);
  return esc(text).replace(/\{([\w-]+)\}/g, (_, id) => { const it = m[id]; if (!it) return ''; const a = amount(it, scale); return a ? `<b>${esc(a)}</b> ${esc(it.name)}` : esc(it.name); });
}
const stepPlain = (d, text, scale) => { const el = document.createElement('div'); el.innerHTML = stepHTML(d, text, scale); return el.textContent; };
const stepUses = (d, text) => { const m = ingMap(d), out = []; for (const [, id] of text.matchAll(/\{([\w-]+)\}/g)) if (m[id] && !out.includes(m[id])) out.push(m[id]); return out; };
const mins = m => { if (!m) return ''; const h = Math.floor(m / 60), r = Math.round(m % 60); return h ? `${h} h${r ? ' ' + r + ' min' : ''}` : `${r} min`; };
const mmss = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
function videoLink(d, t) {
  const u = safeUrl(d.source?.url); if (!u || t == null) return null;
  try { const url = new URL(u); if (d.source.youtube || /youtu/.test(url.host)) { url.searchParams.set('t', Math.floor(t) + 's'); return url.toString(); } } catch {}
  return u;
}

function viewRecipes() {
  $app.innerHTML = `${header('recipes')}
    ${S.recipes.length ? `<ul class="rlist">${S.recipes.map(r => { const d = r.data || {};
      return `<li><a href="#/r/${encodeURIComponent(r.mise_id)}"><span class="rtile" style="background:${tile(r.title)}">${esc((r.title || '?').trim()[0].toUpperCase())}</span>
        <span class="grow"><span class="t">${esc(r.title)}</span><span class="m">${esc([mins(d.total_min), d.servings ? (d.user_servings && d.servings ? d.user_servings : d.servings) + ' servings' : ''].filter(Boolean).join(' · '))}</span></span></a></li>`; }).join('')}</ul>
      <p class="muted small center-note">Recipes you send from Mise appear here, and open even without internet.</p>`
    : `<div class="empty"><b>No recipes yet</b><p class="muted">Use “Send to Mand” in Mise.</p></div>`}`;
  bindHeader();
}
const TILE = ['#3F6B57', '#506A92', '#8B6B45', '#6D5A86', '#3D7380', '#8A5757'];
const tile = s => TILE[[...String(s || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % TILE.length];

function viewRecipe(id) {
  const r = recipe(id);
  if (!r) { $app.innerHTML = `${header('recipes')}<div class="empty"><b>Recipe not found</b><p class="muted">It may have been removed.</p></div>`; bindHeader(); return; }
  const d = r.data || {}, scale = scaleOf(d), src = d.source || {};
  const sv = d.user_servings && d.servings ? d.user_servings : d.servings;
  $app.innerHTML = `
    <div class="bar"><a class="icon-btn" href="#/recipes" aria-label="Back">${ICON.back}</a><div class="bar-title">${esc(r.title)}</div>
      <button class="icon-btn" id="rmore" aria-label="Remove from Mand">${ICON.trash}</button></div>
    <h1 class="rtitle">${esc(r.title)}</h1>
    ${d.original_title ? `<p class="muted orig">${esc(d.original_title)}</p>` : ''}
    <p class="facts">${esc([mins(d.total_min), sv ? sv + ' servings' : '', d.cuisine].filter(Boolean).join(' · '))}${safeUrl(src.url) ? ` · <a href="${esc(safeUrl(src.url))}" target="_blank" rel="noopener noreferrer">${esc(src.site || 'Source')} ↗</a>` : ''}</p>
    ${(() => { const p = prepNotes(d); return p.length ? `<div class="prep"><b>Before you start</b>${esc(p.join('  ·  '))}</div>` : ''; })()}
    <h2 class="sec">Ingredients</h2>
    ${(d.ingredient_groups || []).map(g => `${g.name ? `<h3 class="sub-sec">${esc(g.name)}</h3>` : ''}<ul class="ing">${g.items.map(it => `<li><span class="q">${esc(amount(it, scale))}</span><span>${esc(it.name)}${it.prep ? `<span class="muted">, ${esc(it.prep)}</span>` : ''}</span></li>`).join('')}</ul>`).join('')}
    <h2 class="sec">Steps</h2>
    <ol class="rsteps">${(d.steps || []).map(s => `<li>${s.section ? `<span class="sec-l">${esc(s.section)}</span>` : ''}${stepHTML(d, s.text, scale)}</li>`).join('')}</ol>
    ${d.tips?.length ? `<h2 class="sec">Tips</h2><ul class="tips">${d.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    <div class="cookbar"><button class="btn primary wide big" id="cook">${ICON.cook}Start cooking</button></div>`;
  document.getElementById('cook').onclick = () => startCook(r);
  document.getElementById('rmore').onclick = () => {
    if (!confirm(`Remove “${r.title}” from Mand? It stays in Mise.`)) return;
    S.recipes = S.recipes.filter(x => x.mise_id !== id); setPref('recipes', S.recipes);
    Q.push({ t: 'rdel', id }); Q.flush();
    location.hash = '#/recipes';
  };
}

/* ------------------------------------------------------------ cook mode (same flow as Mise) */
const SPEECH = { on: pref('cook.read', false) };
function speakable(t) {
  return String(t).replace(/(\d)\s*½/g, '$1 and a half').replace(/½/g, 'half').replace(/(\d)\s*¼/g, '$1 and a quarter').replace(/¼/g, 'a quarter')
    .replace(/(\d)\s*¾/g, '$1 and three quarters').replace(/¾/g, 'three quarters').replace(/⅓/g, 'a third').replace(/⅔/g, 'two thirds')
    .replace(/(\d)\s*–\s*(\d)/g, '$1 to $2').replace(/≈/g, 'about ').replace(/\btbsp\b/g, 'tablespoons').replace(/\btsp\b/g, 'teaspoons')
    .replace(/(\d)\s?kg\b/g, '$1 kilograms').replace(/(\d)\s?g\b/g, '$1 grams').replace(/(\d)\s?ml\b/g, '$1 millilitres')
    .replace(/(\d)\s?l\b/g, '$1 litres').replace(/°\s?C\b/g, ' degrees');
}
function say(text) {
  if (!('speechSynthesis' in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(speakable(text));
  const vs = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
  const score = v => (/premium|enhanced/i.test(v.name) ? 4 : 0) + (/en[-_](GB|IE|IN)/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0);
  const v = vs.sort((a, b) => score(b) - score(a))[0]; if (v) u.voice = v;
  u.lang = v?.lang || 'en-GB'; u.rate = 0.96; speechSynthesis.speak(u);
}
const hush = () => { try { speechSynthesis.cancel(); } catch {} };
let audioCtx = null, cookWake = null;
function beep() {
  if (!audioCtx) return; const t0 = audioCtx.currentTime;
  for (let k = 0; k < 3; k++) { const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = t0 + k * .32;
    o.frequency.value = k === 2 ? 1175 : 880; o.connect(g); g.connect(audioCtx.destination);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .26); o.start(t); o.stop(t + .3); }
}

function startCook(r) {
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch {}
  const saved = pref('cook.' + r.mise_id, null), n = (r.data.steps || []).length;
  if (saved && saved.idx > 0 && saved.idx < n && Date.now() - saved.at < 12 * 3600e3) {
    sheet('Pick up where you left off?', `<p class="muted">You were on step ${saved.idx + 1} of ${n}.</p>
      <div class="col"><button class="btn primary wide" id="cont">Continue at step ${saved.idx + 1}</button><button class="btn ghost wide" id="over">Start over</button></div>`, (w, close) => {
      w.querySelector('#cont').onclick = () => { close(); openCook(r, saved.idx); };
      w.querySelector('#over').onclick = () => { close(); ['used.', 'ready.'].forEach(k => localStorage.removeItem('mand.' + k + r.mise_id)); openCook(r, -1); };
    });
    return;
  }
  openCook(r, -1);
}

function openCook(r, start) {
  const d = r.data, steps = d.steps || [], n = steps.length, scale = scaleOf(d);
  let idx = start, size = pref('cook.size', 1);
  const ready = new Set(pref('ready.' + r.mise_id, [])), used = new Set(pref('used.' + r.mise_id, []));
  const el = document.createElement('div');
  el.className = 'cook'; el.dataset.rid = r.mise_id; document.body.appendChild(el); document.body.classList.add('cooking');
  (async () => { try { if ('wakeLock' in navigator) cookWake = await navigator.wakeLock.request('screen'); } catch {} })();
  const screenText = () => {
    if (idx === -1) return 'Get everything ready. ' + prepNotes(d).map(p => p + '.').join(' ') + ' ' + d.ingredient_groups.flatMap(g => g.items.map(it => [amount(it, scale), it.name].filter(Boolean).join(' '))).join('. ') + '.';
    if (idx === n) return 'Done. Enjoy your meal!';
    const s = steps[idx];
    return `${s.section ? s.section + '. ' : ''}Step ${idx + 1}. ${stepPlain(d, s.text, scale)}${s.minutes ? ` There's a ${mins(s.minutes)} timer for this step.` : ''}`;
  };
  const draw = () => {
    el.style.setProperty('--cook-size', size); el.dataset.step = idx;
    const segs = Array.from({ length: n }, (_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'now' : ''}"></i>`).join('');
    const s = idx >= 0 && idx < n ? steps[idx] : null;
    const running = s && TIMERS.find(t => t.rid === r.mise_id && t.step === idx);
    const timerBtn = s?.minutes && !running ? `<button class="tbtn" data-go="timer">${ICON.timer}${mins(s.minutes)}</button>` : '';
    let side = '', body, nav;
    if (idx === -1) {
      const total = d.ingredient_groups.reduce((a, g) => a + g.items.length, 0), prep = prepNotes(d);
      body = `<h2>Get everything ready</h2><p class="muted">Tick things off as you set them out · ${ready.size}/${total}</p>
        ${prep.length ? `<div class="prep"><b>Before you start</b>${esc(prep.join('  ·  '))}</div>` : ''}
        ${d.ingredient_groups.map(g => `${g.name ? `<h3 class="sub-sec">${esc(g.name)}</h3>` : ''}<ul class="ready">${g.items.map(it => `<li data-r="${esc(it.id)}" class="${ready.has(it.id) ? 'done' : ''}"><span class="tick"></span><span class="grow"><b>${esc(amount(it, scale))}</b> ${esc(it.name)}</span></li>`).join('')}</ul>`).join('')}`;
      nav = `<button class="btn primary wide big" data-go="next">Start cooking</button>`;
    } else if (idx === n) {
      body = `<div class="finish"><div class="empty-mark">${ICON.check}</div><h2>Done. Enjoy!</h2></div>`;
      nav = `<button class="btn ghost" data-go="prev">Back</button><button class="btn primary" data-go="close">Close</button>`;
    } else {
      const uses = stepUses(d, s.text), v = videoLink(d, s.t), next = steps[idx + 1];
      side = uses.length ? `<div class="side"><div class="uses">${uses.map(u => `<button class="chip use ${used.has(u.id) ? 'on' : ''}" data-use="${esc(u.id)}"><span class="ck"></span><b>${esc(amount(u, scale))}</b> ${esc(u.name)}</button>`).join('')}</div></div>` : '';
      body = `${s.section ? `<div class="section">${esc(s.section)}</div>` : ''}<div class="txt">${stepHTML(d, s.text, scale)}</div>
        ${v ? `<a class="watch" href="${esc(v)}" target="_blank" rel="noopener noreferrer">${ICON.play}${mmss(s.t)}</a>` : ''}
        ${next ? `<div class="next-up"><span>Next</span><p>${esc(stepPlain(d, next.text, scale))}</p></div>` : ''}`;
      nav = `<button class="btn ghost" data-go="prev">Back</button><button class="btn primary" data-go="next">${idx === n - 1 ? 'Finish' : 'Next'}</button>`;
    }
    el.innerHTML = `<div class="top"><button class="icon-btn" data-go="close" aria-label="Close">${ICON.close}</button>
        <div class="step-count">${idx === -1 ? 'Get ready' : idx === n ? 'Done' : `Step ${idx + 1} <span>of ${n}</span>`}</div>
        ${timerBtn}
        ${'speechSynthesis' in window ? `<button class="icon-btn speak ${SPEECH.on ? 'on' : ''}" data-go="read" aria-label="Read aloud">${ICON.speaker}</button>` : ''}
        <button class="icon-btn" data-go="size" aria-label="Text size">${ICON.text}</button></div>
      <div class="segs">${segs}</div>
      <div class="cook-main ${side ? 'has-side' : ''}">${side}<div class="body">${body}</div></div>
      <div class="nav">${nav}</div>`;
    if (idx >= 0 && idx < n) setPref('cook.' + r.mise_id, { idx, at: Date.now() });
    if (SPEECH.on) say(screenText());
    renderIsland();
  };
  el._goto = i => { idx = Math.max(-1, Math.min(i, n)); draw(); };
  el._redraw = draw;
  el.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'), u = e.target.closest('[data-use]'), rd = e.target.closest('[data-r]');
    if (rd) { const id = rd.dataset.r; ready.has(id) ? ready.delete(id) : ready.add(id); setPref('ready.' + r.mise_id, [...ready]); draw(); return; }
    if (u) { const id = u.dataset.use; used.has(id) ? used.delete(id) : used.add(id); setPref('used.' + r.mise_id, [...used]); u.classList.toggle('on', used.has(id)); return; }
    if (!g) return;
    const a = g.dataset.go;
    if (a === 'next' && idx < n) { idx++; draw(); }
    if (a === 'prev' && idx > -1) { idx--; draw(); }
    if (a === 'close') close();
    if (a === 'timer') { startTimer(r, idx); draw(); }
    if (a === 'size') { size = size >= 1.3 ? 0.85 : Math.round((size + 0.15) * 100) / 100; setPref('cook.size', size); el.style.setProperty('--cook-size', size); }
    if (a === 'read') { SPEECH.on = !SPEECH.on; setPref('cook.read', SPEECH.on); g.classList.toggle('on', SPEECH.on); if (SPEECH.on) say(screenText()); else hush(); }
  });
  let x0 = null, y0 = null;
  el.addEventListener('touchstart', e => { if (e.target.closest('.side')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0 && idx < n) idx++; else if (dx > 0 && idx > -1) idx--; draw(); }
  });
  function close() {
    hush(); el.remove(); document.body.classList.remove('cooking'); renderIsland();
    if (idx === n) ['cook.', 'used.', 'ready.'].forEach(k => localStorage.removeItem('mand.' + k + r.mise_id));
    if (!TIMERS.length) { try { cookWake?.release(); } catch {} cookWake = null; }
  }
  el._close = close;
  draw();
}

/* Before you start: oven, soaking, marinating, resting — found in the steps. */
function prepNotes(d) {
  const out = [], seen = new Set(), steps = d.steps || [];
  const dur = t => { const m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:–|-|to)?\s*(\d+(?:[.,]\d+)?)?\s*(hours?|hrs?|h\b|minutes?|mins?)/i); if (!m) return '';
    const v = m[2] || m[1]; return /^h/i.test(m[3]) ? `${v} h` : `${v} min`; };
  steps.forEach((s, i) => {
    const t = stepPlain(d, s.text, 1), add = (k, txt) => { if (!seen.has(k)) { seen.add(k); out.push(`${txt} (step ${i + 1})`); } };
    const oven = t.match(/(\d{2,3})\s*°\s*C(?:[^.]*?\b(fan)\b)?/i);
    if (oven && /oven|bake|roast|preheat/i.test(t)) add('oven', `Oven ${oven[1]} °C${oven[2] ? ' fan' : ''}`);
    if (/overnight/i.test(t)) add('night', 'Start the day before');
    for (const [k, w] of [['Soak', /\bsoak/i], ['Marinate', /\bmarinat/i], ['Rest', /\b(rest|chill|prove|rise|ferment)\b/i]])
      if (w.test(t)) { const dd = dur(t); if (dd && (k !== 'Rest' || /h$/.test(dd) || parseInt(dd) >= 30)) add(k, `${k} ${dd}`); }
  });
  return out.slice(0, 4);
}

/* ------------------------------------------------------------ timers + mini timer (top of the screen, on every page) */
const TIMERS = [];
const leftOf = t => (t.paused ? t.left : t.end - Date.now()) / 1000;
function startTimer(r, i) {
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch {}
  const s = r.data.steps[i];
  if (!s?.minutes || TIMERS.some(t => t.rid === r.mise_id && t.step === i)) return;
  TIMERS.push({ id: Math.random().toString(36).slice(2), rid: r.mise_id, step: i, label: `${r.title.split(' ').slice(0, 3).join(' ')} · step ${i + 1}`,
    end: Date.now() + s.minutes * 60000, paused: false, left: 0, done: false });
  tickTimers();
}
function removeTimer(t) { clearInterval(t.ring); TIMERS.splice(TIMERS.indexOf(t), 1); document.querySelector('.cook')?._redraw?.(); renderIsland(); }
let tickHandle = null;
function tickTimers() {
  clearTimeout(tickHandle);
  for (const t of TIMERS) if (!t.done && !t.paused && leftOf(t) <= 0) {
    t.done = true; t.open = true; beep(); navigator.vibrate?.([400, 200, 400]);
    let k = 0; t.ring = setInterval(() => { beep(); if (++k > 40) clearInterval(t.ring); }, 3000);
  }
  renderIsland();
  if (TIMERS.length) tickHandle = setTimeout(tickTimers, 1000 - (Date.now() % 1000) + 5);
}
function renderIsland() {
  const isl = document.getElementById('island');
  if (!TIMERS.length) { isl.hidden = true; document.body.classList.remove('has-island'); return; }
  const t = TIMERS.find(x => x.done) || [...TIMERS].sort((a, b) => leftOf(a) - leftOf(b))[0], more = TIMERS.length - 1;
  isl.hidden = false; document.body.classList.add('has-island');
  isl.className = (t.done ? 'done ' : '') + (t.open ? 'open' : '');
  isl.innerHTML = `<button class="isl-main" data-isl="toggle">${ICON.timer}<b>${t.done ? 'Time\'s up' : mmss(Math.ceil(leftOf(t)))}</b><span>${esc(t.label)}${more ? ` · +${more}` : ''}</span></button>
    ${t.open ? `<div class="isl-acts">${t.done ? `<button data-isl="add">+1 min</button><button data-isl="stop" class="strong">Stop</button>`
      : `<button data-isl="${t.paused ? 'resume' : 'pause'}">${t.paused ? 'Resume' : 'Pause'}</button><button data-isl="add">+1 min</button><button data-isl="stop">Cancel</button>`}
      <button data-isl="go">Go to step</button></div>` : ''}`;
  isl.onclick = e => {
    const a = e.target.closest('[data-isl]')?.dataset.isl; if (!a) return;
    if (a === 'toggle') t.open = !t.open;
    if (a === 'pause') { t.left = t.end - Date.now(); t.paused = true; }
    if (a === 'resume') { t.end = Date.now() + t.left; t.paused = false; }
    if (a === 'add') { if (t.done) { clearInterval(t.ring); t.done = false; t.end = Date.now() + 60e3; } else if (t.paused) t.left += 60e3; else t.end += 60e3; }
    if (a === 'stop') return removeTimer(t);
    if (a === 'go') {
      t.open = false;
      const c = document.querySelector('.cook');
      if (c && c.dataset.rid === t.rid) c._goto(t.step);
      else { const rr = recipe(t.rid); if (rr) { location.hash = '#/r/' + encodeURIComponent(t.rid); setTimeout(() => openCook(rr, t.step), 60); } }
    }
    tickTimers();
  };
}

/* ------------------------------------------------------------ settings (only what belongs to Mand) */
function settings() {
  const c = cfg(), join = `${location.origin}${location.pathname}#join=${codeOf(c)}`;
  sheet('Settings', `
    <div class="opt"><div class="grow"><b>Dutch names</b><div class="muted small">Dutch first, English underneath</div></div>
      <button class="switch ${nl() ? 'on' : ''}" id="dutch" role="switch" aria-checked="${nl()}"></button></div>
    <div class="opt"><div class="grow"><b>Connect Mise</b><div class="muted small">Paste in Mise on the Mac: Settings → Shopping list app</div></div>
      <button class="btn primary" id="cpcode">Copy code</button></div>
    <details class="opt-d"><summary><b>Add a device</b><span class="muted small">Scan with the other phone. Anyone with this code can see and change the list.</span></summary>
      <div class="qr" id="qr"></div><button class="btn ghost wide" id="cplink">Copy link</button></details>
    <div class="opt"><div class="grow"><b>Clear the list</b></div><button class="btn ghost danger" id="clear">Clear</button></div>
    <div class="opt"><div class="grow"><b>Leave this list</b><div class="muted small">Only on this phone</div></div><button class="btn ghost danger" id="leave">Leave</button></div>
    ${S.recipesMissing ? `<div class="opt"><div class="grow"><b>Update the database</b><div class="muted small">Needed for Recipes</div></div><button class="btn primary" id="sqlb">Show</button></div>` : ''}`, (w, close) => {
    const d = w.querySelector('details');
    d.addEventListener('toggle', () => { if (d.open && !w.querySelector('#qr svg')) { try { const q = qrcode(0, 'M'); q.addData(join); q.make(); w.querySelector('#qr').innerHTML = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } catch {} } });
    w.querySelector('#dutch').onclick = e => { setPref('dutch', !nl()); e.currentTarget.classList.toggle('on', nl()); renderView(); };
    w.querySelector('#cplink').onclick = () => copy(join);
    w.querySelector('#cpcode').onclick = () => copy(codeOf(c));
    w.querySelector('#sqlb')?.addEventListener('click', () => { close(); setTimeout(() => showSQL(), 160); });
    w.querySelector('#clear').onclick = async () => {
      if (!confirm('Remove everything from the list?')) return;
      try { await db('DELETE', 'mand_items?id=not.is.null'); S.items = []; setPref('cache', []); Live.ping(); close(); renderView(); }
      catch (e) { toast(e.message, 4000); }
    };
    w.querySelector('#leave').onclick = () => {
      if (!confirm('Leave this list on this phone? You can join again with the link from another device.')) return;
      Live.close();
      Object.keys(localStorage).filter(k => k.startsWith('mand.')).forEach(k => localStorage.removeItem(k));
      close(); start();
    };
  });
}

/* ------------------------------------------------------------ routing + boot */
function renderView() {
  if (!cfg()) return viewSetup();
  const v = view();
  if (v === 'recipe') return viewRecipe(decodeURIComponent(location.hash.slice(4)));
  if (v === 'recipes') return viewRecipes();
  return render();
}
function start() {
  const m = location.hash.match(/#join=([\w-]+)/);
  if (m) {
    const c = parseCode(m[1]);
    history.replaceState(null, '', location.pathname);
    if (c) { if (cfg()?.k !== c.k) Object.keys(localStorage).filter(k => /^mand\.(cache|queue|recipes|bought)$/.test(k)).forEach(k => localStorage.removeItem(k)); setPref('cfg', c); toast('Joined the list ✓'); }
    else toast('That join link is not valid', 4000);
  }
  if (!cfg()) return viewSetup();
  S.items = pref('cache', []); S.recipes = pref('recipes', []);
  renderView();
  refresh();
  Live.open();
}
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#join=')) return start();
  document.querySelector('.cook')?._close?.();
  window.scrollTo(0, 0); renderView();
});
window.addEventListener('online', () => { refresh(); Live.open(); });
window.addEventListener('offline', () => { setOffline(true); Live.close(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { refresh(); Live.open(); } else Live.close();   // no socket in the background
});
setInterval(() => { if (document.visibilityState === 'visible' && cfg() && !Live.joined) refresh(); }, 15000);   // live sync replaces polling when connected
setInterval(() => { if (document.visibilityState === 'visible' && cfg() && Live.joined) refresh(); }, 120000);
/* iOS keyboard: lift the add bar and the usual chips above it. */
if (window.visualViewport) {
  const kb = () => {
    const vv = window.visualViewport;
    const gap = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    document.documentElement.style.setProperty('--kb', gap + 'px');
  };
  visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); kb();
}

/* Updates: check for a new version whenever the app comes to the front; when one takes over, reload once. */
function watchUpdates(reg) {
  const had = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(watchUpdates).catch(() => {});
start();
