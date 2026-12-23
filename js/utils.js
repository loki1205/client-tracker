/* Small helpers: escaping, dates, money, colours. Dates are local "YYYY-MM-DD" strings. */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- dates ---------- */
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => toISO(new Date());
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const addDays = (iso, n) => { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const daysBetween = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 864e5);
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toISO(fromISO(s)) === s;

/* Moves a date forward until it is not one of the user's days off. */
function skipDaysOff(iso) {
  const off = state.settings.daysOff;
  if (off.length >= 7) return iso;
  while (off.includes(fromISO(iso).getDay())) iso = addDays(iso, 1);
  return iso;
}

function fmtDate(iso) {
  if (!iso) return '';
  const d = fromISO(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  switch (state.settings.dateFormat) {
    case 'dmy': return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    case 'mdy': return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`;
    case 'iso': return iso;
    case 'us': return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric' });
    default: return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: sameYear ? undefined : 'numeric' });
  }
}

/* "Today", "Tomorrow", "3 days ago" when friendly dates are on; otherwise the plain date. */
function fmtRel(iso) {
  if (!iso) return '';
  if (!state.settings.friendlyDates) return fmtDate(iso);
  const n = daysBetween(today(), iso);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n < 0 && n > -7) return `${-n} days ago`;
  if (n > 0 && n < 7) return `${fromISO(iso).toLocaleDateString('en-GB', { weekday: 'short' })}, ${fmtDate(iso)}`;
  return fmtDate(iso);
}

function fmtTime(t) {
  if (!t) return '';
  if (state.settings.clock === '24') return t;
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`;
}

/* ---------- money ---------- */
const CURRENCIES = { INR: 'en-IN', USD: 'en-US', EUR: 'de-DE', GBP: 'en-GB', AED: 'en-AE', AUD: 'en-AU', CAD: 'en-CA', SGD: 'en-SG', JPY: 'ja-JP', BDT: 'en-BD', PKR: 'en-PK', LKR: 'en-LK', NPR: 'en-NP', PHP: 'en-PH', NGN: 'en-NG', BRL: 'pt-BR' };
function money(n) {
  const c = state.settings.currency;
  return new Intl.NumberFormat(CURRENCIES[c] || 'en-IN', {
    style: 'currency', currency: c, currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: Number.isInteger(n) || c === 'JPY' ? 0 : 2, maximumFractionDigits: Number.isInteger(n) || c === 'JPY' ? 0 : 2,
  }).format(n);
}

/* ---------- phone ---------- */
const telHref = (p) => 'tel:' + p.replace(/[^\d+]/g, '');
function waHref(p) {
  let digits = p.replace(/\D/g, '');
  if (!p.trim().startsWith('+')) {
    if (digits.startsWith('00')) digits = digits.slice(2);
    else digits = state.settings.countryCode.replace(/\D/g, '') + digits.replace(/^0+/, '');
  }
  return 'https://wa.me/' + digits;
}

/* ---------- colours ---------- */
const isHex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
/* share = how much of colour a ends up in the mix */
const mix = (a, b, share) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v * share + y[i] * (1 - share))); };
const luminance = (h) => {
  const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b;
};
const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const textOn = (bg) => (contrast(bg, '#ffffff') >= 4.5 || contrast(bg, '#ffffff') > contrast(bg, '#1a1418') ? '#ffffff' : '#1a1418');
const hsl = (h, s, l) => {
  const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return hex([f(0), f(8), f(4)]);
};

/* ---------- files ---------- */
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function pickFile(accept) {
  return new Promise((resolve) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept;
    i.onchange = () => i.files[0] && i.files[0].text().then(resolve);
    i.click();
  });
}
