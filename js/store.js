/* All data lives in this browser's localStorage. Nothing is sent anywhere. */
'use strict';

const KEY = 'client-khata-v1';

const DEFAULTS = {
  // colours
  theme: 'bahi', mode: 'light', colors: { light: {}, dark: {} },
  // text
  fontHead: 'anek', fontBody: 'anek', textSize: 16, headSize: 100, headWeight: 600,
  // shape
  radius: 6, density: 'cozy', rows: 'lines', border: 1, shadow: 'none', buttons: 'match',
  // layout
  nav: 'left', width: 'medium', sideDetail: 'stitch', pattern: 'none', patternStrength: 8, motion: 'on',
  avatars: 'initials', avatarShape: 'round', avatarColor: 'name',
  // today
  startPage: 'today', showSummary: true, showStrip: true, stripDays: '14', paymentsFirst: false,
  showPayments: true, showDone: true, showLastNote: true, showLastCall: true, showPhone: true, showWhatsapp: true,
  // all clients
  layout: 'table', sort: 'next', colPhone: false, colStage: true, colLast: true, colNext: true, colPending: true, colNote: true,
  // words
  appName: 'Client Khata', yourName: '', wordOne: 'client', wordMany: 'clients',
  // region
  currency: 'INR', countryCode: '91', dateFormat: 'dmon', clock: '12', friendlyDates: true,
  // calls
  gapSpoke: 3, gapMissed: 1, daysOff: [0], direction: 'out',
  stages: [
    { id: 'new', name: 'New', color: '#5B6B82' },
    { id: 'interested', name: 'Interested', color: '#A86A00' },
    { id: 'working', name: 'Working together', color: '#17733F' },
    { id: 'hold', name: 'On hold', color: '#7C5A8C' },
  ],
  looks: [],
};

/* What each choice setting may hold. Used to draw the settings and to check imported files. */
const CHOICES = {
  theme: Object.keys(THEMES), fontHead: Object.keys(FONTS), fontBody: Object.keys(FONTS),
  mode: { light: 'Light', dark: 'Dark', auto: 'Match device' },
  density: { compact: 'Compact', cozy: 'Medium', roomy: 'Roomy' },
  rows: { lines: 'Lines', cards: 'Cards', stripes: 'Stripes' },
  shadow: { none: 'None', soft: 'Soft', deep: 'Deep' },
  buttons: { match: 'Match corners', pill: 'Pill', square: 'Square' },
  nav: { left: 'Left', right: 'Right', top: 'Top' },
  width: { narrow: 'Narrow', medium: 'Medium', wide: 'Wide', full: 'Full' },
  sideDetail: { stitch: 'Stitching', band: 'Band', none: 'Plain' },
  pattern: { none: 'Plain', ruled: 'Ruled', grid: 'Grid', dots: 'Dots' },
  motion: { on: 'On', off: 'Off' },
  avatars: { initials: 'Initials', none: 'Hidden' },
  avatarShape: { round: 'Round', soft: 'Rounded', square: 'Square' },
  avatarColor: { name: 'A colour each', accent: 'Button colour' },
  startPage: { today: 'Today', all: 'Everyone' },
  stripDays: { 7: '7 days', 14: '14 days', 21: '21 days' },
  layout: { table: 'Table', cards: 'Cards' },
  sort: { next: 'Next call', name: 'Name', last: 'Last call', pending: 'Pending amount', added: 'Newest added' },
  currency: Object.keys(CURRENCIES),
  dateFormat: { dmon: '23 Dec', us: 'Dec 23', dmy: '23/12/2026', mdy: '12/23/2026', iso: '2026-12-23' },
  clock: { 12: '12-hour', 24: '24-hour' },
  direction: { out: 'I called', in: 'They called' },
};
const RANGES = { textSize: [13, 21], headSize: [75, 150], headWeight: [300, 800], radius: [0, 26], border: [0, 3], patternStrength: [2, 30], gapSpoke: [0, 60], gapMissed: [0, 60] };
/* The settings that make up a "look", for saving and sharing without client data. */
const LOOK_KEYS = ['theme', 'mode', 'colors', 'fontHead', 'fontBody', 'textSize', 'headSize', 'headWeight', 'radius', 'density', 'rows', 'border', 'shadow', 'buttons', 'nav', 'width', 'sideDetail', 'pattern', 'patternStrength', 'motion', 'avatars', 'avatarShape', 'avatarColor'];

const clone = (o) => JSON.parse(JSON.stringify(o));
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const str = (v, max = 5000) => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, max) : '');

/* Keeps only settings that are valid, so an old or edited file can't break the app. */
function cleanSettings(raw, base = DEFAULTS) {
  const out = clone(base);
  if (!isObj(raw)) return out;
  for (const k of Object.keys(DEFAULTS)) {
    const v = raw[k];
    if (v === undefined) continue;
    if (CHOICES[k]) {
      const allowed = Array.isArray(CHOICES[k]) ? CHOICES[k] : Object.keys(CHOICES[k]);
      if (allowed.includes(v)) out[k] = v;
    } else if (RANGES[k]) {
      if (Number.isFinite(v)) out[k] = Math.min(RANGES[k][1], Math.max(RANGES[k][0], v));
    } else if (typeof DEFAULTS[k] === 'boolean') {
      if (typeof v === 'boolean') out[k] = v;
    } else if (typeof DEFAULTS[k] === 'string') {
      if (typeof v === 'string') out[k] = v.slice(0, 40);
    }
  }
  if (isObj(raw.colors)) {
    out.colors = { light: {}, dark: {} };
    for (const m of ['light', 'dark']) for (const c of COLOR_KEYS) if (isHex(raw.colors[m]?.[c])) out.colors[m][c] = raw.colors[m][c];
  }
  if (Array.isArray(raw.daysOff)) out.daysOff = [0, 1, 2, 3, 4, 5, 6].filter((d) => raw.daysOff.includes(d));
  if (Array.isArray(raw.stages)) {
    const st = raw.stages.filter(isObj).map((s) => ({ id: str(s.id, 40) || uid(), name: str(s.name, 40), color: isHex(s.color) ? s.color : '#5B6B82' }));
    if (st.length) out.stages = st;
  }
  if (Array.isArray(raw.looks)) {
    out.looks = raw.looks.filter((l) => isObj(l) && isObj(l.look)).map((l) => ({ id: str(l.id, 40) || uid(), name: str(l.name, 40) || 'My look', look: getLook(cleanSettings({ ...l.look, looks: undefined })) }));
  }
  return out;
}
const getLook = (s) => clone(Object.fromEntries(LOOK_KEYS.map((k) => [k, s[k]])));

function cleanClient(c) {
  if (!isObj(c) || !str(c.name).trim()) return null;
  return {
    id: str(c.id, 40) || uid(), name: str(c.name, 200).trim(), business: str(c.business, 200), phone: str(c.phone, 60), email: str(c.email, 200),
    stage: str(c.stage, 40), about: str(c.about), next: isDate(c.next) ? c.next : null, added: isDate(c.added) ? c.added : today(), sample: c.sample === true,
    calls: (Array.isArray(c.calls) ? c.calls : []).filter((x) => isObj(x) && isDate(x.date)).map((x) => ({
      id: str(x.id, 40) || uid(), date: x.date, time: /^\d{2}:\d{2}$/.test(x.time) ? x.time : '', dir: x.dir === 'in' ? 'in' : 'out', missed: x.missed === true, note: str(x.note) })),
    payments: (Array.isArray(c.payments) ? c.payments : []).filter((x) => isObj(x) && Number.isFinite(x.amount)).map((x) => ({
      id: str(x.id, 40) || uid(), what: str(x.what, 200), amount: x.amount, due: isDate(x.due) ? x.due : null, paid: isDate(x.paid) ? x.paid : null })),
  };
}

const state = { clients: [], settings: clone(DEFAULTS), page: 'today', day: null, query: '', filter: 'all', saveFailed: false };

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    state.settings = cleanSettings(raw?.settings);
    state.clients = (Array.isArray(raw?.clients) ? raw.clients : []).map(cleanClient).filter(Boolean);
  } catch (e) {
    // Keep a copy of anything unreadable instead of overwriting it.
    try { const bad = localStorage.getItem(KEY); if (bad) localStorage.setItem(KEY + '-unreadable', bad); } catch (_) { state.saveFailed = true; }
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, clients: state.clients, settings: state.settings }));
    state.saveFailed = false;
  } catch (e) { state.saveFailed = true; }
}

/* ---------- questions the views ask ---------- */
const getClient = (id) => state.clients.find((c) => c.id === id);
const stageOf = (c) => state.settings.stages.find((s) => s.id === c.stage) || null;
const sortedCalls = (c) => [...c.calls].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
const lastCall = (c) => sortedCalls(c)[0] || null;
const pendingOf = (c) => c.payments.filter((p) => !p.paid);
const pendingSum = (c) => pendingOf(c).reduce((t, p) => t + p.amount, 0);
const allPending = () => state.clients.flatMap((c) => pendingOf(c).map((p) => ({ c, p })));
const lateClients = () => state.clients.filter((c) => c.next && c.next < today()).sort((a, b) => a.next.localeCompare(b.next));
const dueOn = (day) => state.clients.filter((c) => c.next === day).sort((a, b) => a.name.localeCompare(b.name));

/* ---------- sample clients, so the first look isn't empty ---------- */
function sampleClients() {
  const t = today(), d = (n) => addDays(t, n);
  const call = (n, time, note, dir = 'out', missed = false) => ({ id: uid(), date: d(n), time, dir, missed, note });
  const pay = (what, amount, due, paid = null) => ({ id: uid(), what, amount, due: d(due), paid: paid === null ? null : d(paid) });
  return [
    { name: 'Priya Nair', business: 'Nair Interiors', phone: '+91 00000 00001', stage: 'working', next: t, calls: [call(-3, '11:20', 'Loved the second layout. Wants the kitchen page changed first.')], payments: [pay('Website, second half', 28000, 0), pay('Website, first half', 28000, -20, -18)] },
    { name: 'Arjun Mehta', business: 'Mehta Exports', phone: '+91 00000 00002', stage: 'interested', next: d(-2), calls: [call(-5, '16:05', 'Asked for a quote with and without hosting.', 'in')] },
    { name: 'Sana Sheikh', business: 'Loaf Bakery', phone: '+91 00000 00003', stage: 'interested', next: t, calls: [call(-1, '10:40', '', 'out', true)] },
    { name: 'Vikram Rao', business: 'Rao Fitness', phone: '+91 00000 00004', stage: 'working', next: d(2), calls: [call(0, '09:45', 'Sending photos by evening. Check in after that.')], payments: [pay('Logo and menu cards', 12500, -4)] },
    { name: 'Meera Joshi', business: 'Yoga classes', phone: '+91 00000 00005', stage: 'new', next: t, calls: [], about: 'Found me through Priya.' },
    { name: 'David Fernandes', business: 'Casa Verde Homestay', phone: '+91 00000 00006', stage: 'hold', next: d(6), calls: [call(-12, '15:30', 'Busy season. Call again after New Year.')] },
  ].map((c) => cleanClient({ added: d(-14), sample: true, ...c }));
}
