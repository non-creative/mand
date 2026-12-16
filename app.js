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
};

/* ------------------------------------------------------------ quantities */
function frac(n) {
  const w = Math.floor(n + 1e-9), f = n - w, o = [[0, ''], [.25, '¼'], [1 / 3, '⅓'], [.5, '½'], [2 / 3, '⅔'], [.75, '¾'], [1, '']];
  let b = o[0]; for (const x of o) if (Math.abs(f - x[0]) < Math.abs(f - b[0])) b = x;
  if (b[0] === 1) return String(w + 1); if (!b[1]) return String(w || (n > 0 ? '¼' : '0')); return (w || '') + b[1];
}
function amount(it) {
  if (it.qty == null) return '';
  let q = +it.qty, u = (it.unit || '').trim();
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
  if (r.status === 404) throw new Error('The mand_items table is missing. Run the setup SQL in Supabase (Settings → Database setup).');
  if (r.status === 401 || r.status === 403) throw new Error('Supabase refused the request. Check the project URL and anon key.');
  if (!r.ok) throw new Error(`Supabase error ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

/* Offline-safe changes: a queue that is replayed when the connection returns. */
const Q = {
  load: () => pref('queue', []),
  save: q => setPref('queue', q),
  push(op) { const q = Q.load(); q.push(op); Q.save(q); },
  async flush() {
    let q = Q.load(); if (!q.length || !navigator.onLine) return;
    while (q.length) {
      const op = q[0];
      try {
        if (op.t === 'del') await db('DELETE', `mand_items?id=eq.${encodeURIComponent(op.id)}`);
        if (op.t === 'add') await db('POST', 'mand_items', { ...op.item, list_key: cfg().k });
      } catch (e) { if (!navigator.onLine || /Failed to fetch|NetworkError|Load failed/.test(e.message)) return; }   // keep for later
      q = Q.load(); q.shift(); Q.save(q);
    }
  },
};

/* ------------------------------------------------------------ state */
const S = { items: pref('cache', []), pending: new Map(), offline: !navigator.onLine, error: null };
const store = () => pref('store', 'any');
const nl = () => pref('dutch', true);
const orderFor = id => { const custom = pref('order.' + id, null); const base = STORES[id]?.order || STORES.any.order;
  return custom && custom.length === base.length ? custom : base; };

function toast(msg, ms = 2600, action) {
  const t = document.getElementById('toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}`;
  t.hidden = false;
  if (action) t.querySelector('button').onclick = () => { t.hidden = true; clearTimeout(toast._t); action.run(); };
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; toast._done?.(); toast._done = null; }, ms);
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
  document.getElementById('joinbtn').onclick = async () => {
    const c = parseCode(document.getElementById('join').value);
    if (!c) return err('That isn\'t a Mand link or code.');
    setPref('cfg', c); await start();
  };
  document.getElementById('newbtn').onclick = async () => {
    const u = document.getElementById('url').value.trim().replace(/\/+$/, ''), a = document.getElementById('anon').value.trim();
    if (!SUPA_RE.test(u)) return err('The project URL looks like https://abcdefgh.supabase.co');
    if (a.length < 20) return err('Paste the anon public key.');
    setPref('cfg', { u, a, k: newKey() });
    try { await db('GET', 'mand_items?select=id&limit=1'); await start(); }
    catch (e) { await start(); showSQL(e.message); }
  };
}

function showSQL(reason) {
  sheet('Database setup', `
    ${reason ? `<p class="err">${esc(reason)}</p>` : ''}
    <ol class="steps"><li>Open your Supabase project → <b>SQL Editor</b> → New query.</li>
      <li>Paste this and press <b>Run</b>. It only creates Mand's own table; Qorvexa and Morsel are untouched.</li>
      <li>Come back and tap <b>Test</b>.</li></ol>
    <textarea class="code" readonly id="sql">Loading…</textarea>
    <div class="row"><button class="btn ghost" id="cp">Copy SQL</button><button class="btn primary" id="test">Test</button></div>`, (w, close) => {
    fetch('supabase/setup.sql').then(r => r.text()).then(t => { w.querySelector('#sql').value = t; });
    w.querySelector('#cp').onclick = () => copy(w.querySelector('#sql').value);
    w.querySelector('#test').onclick = async () => {
      try { await db('GET', 'mand_items?select=id&limit=1'); toast('Connected ✓'); close(); refresh(); }
      catch (e) { toast(e.message, 5000); }
    };
  });
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); }
  catch { toast('Select the text and copy it'); }
}

/* ------------------------------------------------------------ main list */
function render() {
  const sid = store(), order = orderFor(sid), dutch = nl();
  const items = S.items.filter(i => !S.pending.has(i.id));
  const groups = order.map(a => [a, items.filter(i => (AISLES.includes(i.aisle) ? i.aisle : 'Other') === a)]).filter(([, l]) => l.length);
  const recipes = [...new Set(items.flatMap(i => (i.recipe || '').split(' · ')).filter(Boolean))];
  const add = document.getElementById('addname');
  const keepAdd = add && document.activeElement === add ? add.value : null;
  $app.innerHTML = `
    <div class="bar">
      <div class="brand"><img src="icons/icon.svg" alt="">Mand</div>
      <button class="store-btn" id="store">${ICON.store}<span>${esc(STORES[sid]?.name || 'Any store')}</span>${ICON.chev}</button>
      <button class="icon-btn" id="settings" aria-label="Settings">${ICON.gear}</button>
    </div>
    ${S.offline ? `<div class="status">Offline — ticks are saved and sync when you're back online.</div>` : ''}
    ${S.error ? `<div class="status err">${esc(S.error)}</div>` : ''}
    <div class="summary">
      <div><span class="count">${items.length}</span> ${items.length === 1 ? 'thing' : 'things'} to buy</div>
      ${recipes.length ? `<div class="muted small">for ${esc(recipes.slice(0, 3).join(', '))}${recipes.length > 3 ? ` +${recipes.length - 3}` : ''}</div>` : ''}
    </div>
    ${groups.length ? groups.map(([a, l], gi) => `
      <section class="aisle">
        <h2><span class="n">${gi + 1}</span>${esc(dutch ? NL[a] : a)}${dutch ? `<span class="en">${esc(a)}</span>` : ''}</h2>
        <ul>${l.map(i => { const amt = amount(i); const main = dutch && i.name_nl ? i.name_nl : i.name; const sub = dutch && i.name_nl && i.name_nl.toLowerCase() !== i.name.toLowerCase() ? i.name : '';
          return `<li data-id="${esc(i.id)}" role="checkbox" aria-checked="false" tabindex="0">
            <span class="tick"></span>
            <div class="grow"><div class="name">${amt ? `<b>${i.estimated ? '≈ ' : ''}${esc(amt)}</b> ` : ''}${esc(main)}</div>
              ${sub || i.recipe ? `<div class="sub">${esc([sub, i.recipe].filter(Boolean).join(' · '))}</div>` : ''}</div></li>`; }).join('')}</ul>
      </section>`).join('')
    : `<div class="empty"><div class="empty-mark">✓</div><b>All done</b><p class="muted">Send a recipe's list from Mise, or add things below.</p></div>`}
    <form class="addbar" id="addform" autocomplete="off">
      <input id="addname" placeholder="Add something…" enterkeyhint="done" autocapitalize="sentences">
      <button class="btn primary icon-only" aria-label="Add">${ICON.plus}</button>
    </form>`;
  if (keepAdd !== null) { const n = document.getElementById('addname'); n.value = keepAdd; n.focus(); }
  document.getElementById('store').onclick = pickStore;
  document.getElementById('settings').onclick = settings;
  document.getElementById('addform').onsubmit = e => { e.preventDefault(); addItem(document.getElementById('addname').value); };
  $app.querySelectorAll('.aisle li').forEach(li => {
    const t = () => tick(li);
    li.onclick = t; li.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); t(); } };
  });
}

/* Tick = bought: it fades out and is removed from the database after 5 s, unless you tap Undo. */
function tick(li) {
  const id = li.dataset.id, item = S.items.find(i => i.id === id); if (!item || li.classList.contains('done')) return;
  li.classList.add('done'); li.setAttribute('aria-checked', 'true');
  navigator.vibrate?.(8);
  setTimeout(() => { li.classList.add('gone'); }, 350);
  const timer = setTimeout(() => commitDelete(id), 5000);
  S.pending.set(id, timer);
  setTimeout(render, 650);
  toast(`Bought ${item.name_nl && nl() ? item.name_nl : item.name}`, 5000, { label: 'Undo', run: () => { clearTimeout(S.pending.get(id)); S.pending.delete(id); render(); } });
}
function commitDelete(id) {
  S.pending.delete(id);
  const item = S.items.find(i => i.id === id);
  S.items = S.items.filter(i => i.id !== id);
  setPref('cache', S.items);
  if (id.startsWith('local-')) {   // added offline and never synced: just drop the queued add
    Q.save(Q.load().filter(op => !(op.t === 'add' && op.item.name === item?.name && op.item.qty === item?.qty)));
    return;
  }
  Q.push({ t: 'del', id });
  Q.flush().then(() => setOffline(!navigator.onLine));
}
window.addEventListener('pagehide', () => { for (const [id, t] of S.pending) { clearTimeout(t); commitDelete(id); } });

async function addItem(name) {
  name = (name || '').trim().slice(0, 160);
  if (!name) return;
  const m = name.match(/^(\d+(?:[.,]\d+)?)\s*(g|kg|ml|l|x)?\s+(.+)$/i);
  const item = { name: m ? m[3] : name, qty: m ? parseFloat(m[1].replace(',', '.')) : null, unit: m && m[2] && m[2].toLowerCase() !== 'x' ? m[2].toLowerCase() : '',
    aisle: guessAisle(m ? m[3] : name), name_nl: null, recipe: null, estimated: false };
  const tmp = { ...item, id: 'local-' + Date.now() };
  S.items.push(tmp); setPref('cache', S.items);
  const inp = document.getElementById('addname'); if (inp) inp.value = '';
  render(); document.getElementById('addname')?.focus();
  try {
    const [row] = await db('POST', 'mand_items', { ...item, list_key: cfg().k });
    S.items = S.items.map(i => i.id === tmp.id ? row : i); setPref('cache', S.items);
  } catch { Q.push({ t: 'add', item }); setOffline(true); }
}

async function refresh() {
  if (!cfg()) return;
  await Q.flush();
  try {
    const rows = await db('GET', 'mand_items?select=id,name,name_nl,qty,unit,aisle,recipe,estimated,added_at&order=added_at.asc&limit=1000');
    S.items = rows; S.error = null; setPref('cache', rows); setOffline(false);
  } catch (e) {
    if (/Failed to fetch|NetworkError|Load failed/.test(e.message) || !navigator.onLine) setOffline(true);
    else S.error = e.message;
  }
  if (!document.querySelector('.sheet-wrap') && document.activeElement?.id !== 'addname') render();
}
function setOffline(v) { if (S.offline !== v) { S.offline = v; if (!document.querySelector('.sheet-wrap')) render(); } }

/* ------------------------------------------------------------ store picker + aisle order */
function pickStore() {
  const sid = store();
  sheet('Where are you shopping?', `
    <div class="stores">${Object.entries(STORES).map(([id, s]) => `<button class="store-row ${id === sid ? 'on' : ''}" data-s="${id}">${esc(s.name)}${id === sid ? '<span>✓</span>' : ''}</button>`).join('')}</div>
    <p class="muted small" style="margin:14px 2px 6px">Aisles follow the usual walking order for this chain. Every branch differs a little, so you can match yours:</p>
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
    w.querySelector('#reset').onclick = () => { localStorage.removeItem('mand.order.' + sid); order = [...STORES[sid].order]; draw(w); };
    w.querySelector('#done').onclick = () => { close(); render(); };
  });
}

/* ------------------------------------------------------------ settings */
function settings() {
  const c = cfg(), join = `${location.origin}${location.pathname}#join=${codeOf(c)}`;
  sheet('Settings', `
    <div class="opt"><div class="grow"><b>Dutch names</b><div class="muted small">komijn, koriander… with English underneath</div></div>
      <button class="switch ${nl() ? 'on' : ''}" id="dutch" role="switch" aria-checked="${nl()}"></button></div>
    <div class="opt"><div class="grow"><b>Add a device</b><div class="muted small">Scan with the other phone's camera. Anyone with this code can see and change the list.</div></div></div>
    <div class="qr" id="qr"></div>
    <button class="btn ghost wide" id="cplink">Copy link</button>
    <div class="opt"><div class="grow"><b>Connect Mise</b><div class="muted small">Copy this, then paste it in Mise on the Mac: Settings → Shopping list app.</div></div>
      <button class="btn primary" id="cpcode">Copy code</button></div>
    <div class="opt"><div class="grow"><b>Clear the list</b><div class="muted small">Removes everything on it</div></div><button class="btn ghost danger" id="clear">Clear</button></div>
    <div class="opt"><div class="grow"><b>Database setup</b><div class="muted small">The SQL to run once in Supabase</div></div><button class="btn ghost" id="sqlb">Show</button></div>
    <div class="opt"><div class="grow"><b>Leave this list</b><div class="muted small">Only on this device; the list stays in Supabase</div></div><button class="btn ghost danger" id="leave">Leave</button></div>`, (w, close) => {
    try { const q = qrcode(0, 'M'); q.addData(join); q.make(); w.querySelector('#qr').innerHTML = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } catch {}
    w.querySelector('#dutch').onclick = e => { setPref('dutch', !nl()); e.currentTarget.classList.toggle('on', nl()); render(); };
    w.querySelector('#cplink').onclick = () => copy(join);
    w.querySelector('#cpcode').onclick = () => copy(codeOf(c));
    w.querySelector('#sqlb').onclick = () => { close(); setTimeout(() => showSQL(), 160); };
    w.querySelector('#clear').onclick = async () => {
      if (!confirm('Remove everything from the list?')) return;
      try { await db('DELETE', 'mand_items?id=not.is.null'); S.items = []; setPref('cache', []); close(); render(); }
      catch (e) { toast(e.message, 4000); }
    };
    w.querySelector('#leave').onclick = () => {
      if (!confirm('Leave this list on this device? You can join again with the link from another device.')) return;
      ['cfg', 'cache', 'queue'].forEach(k => localStorage.removeItem('mand.' + k)); close(); start();
    };
  });
}

/* ------------------------------------------------------------ boot */
async function start() {
  const m = location.hash.match(/#join=([\w-]+)/);
  if (m) {
    const c = parseCode(m[1]);
    history.replaceState(null, '', location.pathname);
    if (c) { setPref('cfg', c); toast('Joined the list ✓'); }
    else toast('That join link is not valid', 4000);
  }
  if (!cfg()) return viewSetup();
  render();
  refresh();
}
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#join=')) start(); });
window.addEventListener('online', () => refresh());
window.addEventListener('offline', () => setOffline(true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
setInterval(() => { if (document.visibilityState === 'visible' && cfg()) refresh(); }, 15000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
start();
