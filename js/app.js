/* Connects clicks and typing to the data. Buttons name their action in data-do. */
'use strict';

/* Dates inside a sentence: "today", "tomorrow", "Fri, 25 Dec" */
const inSentence = (iso) => fmtRel(iso).replace(/^(Today|Tomorrow)$/, (w) => w.toLowerCase());
const commit = () => { save(); render(); };
/* Makes a change that can be undone from the message at the bottom. */
function change(msg, fn) {
  const before = clone(state.clients);
  fn();
  commit();
  toast(msg, () => { state.clients = before; commit(); if (dlg.open && dlg.classList.contains('sheet')) closeDialog(); });
}
const applySettings = () => { applyLook(); commit(); };
const setNextInput = (iso) => { const f = $('form', dlg); if (f?.elements.next) { f.elements.next.value = iso; $('#next-hint').textContent = nextHint(iso); } };

const ACTIONS = {
  page: (d) => { state.page = d.page; state.day = null; render(); $('#main').scrollTop = 0; scrollTo(0, 0); },
  day: (d) => { state.day = d.day; render(); $(`[data-day="${d.day}"]`)?.focus({ preventScroll: true }); },
  filter: (d) => { state.filter = d.filter; render(); $$('[data-filter]').find((b) => b.dataset.filter === d.filter)?.focus({ preventScroll: true }); },
  add: () => clientForm(),
  edit: (d) => clientForm(d.id),
  open: (d) => clientSheet(d.id),
  log: (d) => logForm(d.id),
  close: closeDialog,
  settings: () => toggleSettings(),
  sample: () => { state.clients = sampleClients(); commit(); },
  unsample: () => change('Samples removed', () => { state.clients = state.clients.filter((c) => !c.sample); }),
  quick: (d) => { const f = $('form', dlg); f.dataset.touched = '1'; setNextInput(d.days ? skipDaysOff(addDays(today(), +d.days)) : ''); },
  tomorrow: (d) => { const c = getClient(d.id), to = skipDaysOff(addDays(c.next > today() ? c.next : today(), 1)); change(`${c.name} moved to ${inSentence(to)}`, () => { c.next = to; }); },
  paid: (d) => { const c = getClient(d.id), p = c.payments.find((x) => x.id === d.pay); change(`${money(p.amount)} from ${c.name} marked paid`, () => { p.paid = today(); }); if (dlg.open) refreshSheet(d.id); },
  unpaid: (d) => { getClient(d.id).payments.find((x) => x.id === d.pay).paid = null; commit(); clientSheet(d.id); },
  delpay: (d) => { const c = getClient(d.id); change('Payment deleted', () => { c.payments = c.payments.filter((x) => x.id !== d.pay); }); refreshSheet(d.id); },
  delcall: (d) => { const c = getClient(d.id); change('Call deleted', () => { c.calls = c.calls.filter((x) => x.id !== d.call); }); refreshSheet(d.id); },
  delete: (d) => { const c = getClient(d.id); closeDialog(); change(`${c.name} deleted`, () => { state.clients = state.clients.filter((x) => x.id !== d.id); }); },

  theme: (d) => { state.settings.theme = d.theme; state.settings.colors = { light: {}, dark: {} }; applySettings(); renderSettings(); $(`[data-theme="${d.theme}"]`).focus(); },
  clearcolors: () => { state.settings.colors[currentMode()] = {}; applySettings(); renderSettings(); },
  surprise: () => { surprise(); applySettings(); renderSettings(); $('[data-do="surprise"]').focus(); },
  addstage: () => { state.settings.stages.push({ id: uid(), name: 'New stage', color: hsl(Math.random() * 360, .45, .36) }); applySettings(); renderSettings(); const i = $$('[data-stage-name]').pop(); i.focus(); i.select(); },
  delstage: (d) => { const g = state.settings.stages.splice(+d.i, 1)[0]; if (state.filter === 'stage:' + g.id) state.filter = 'all'; applySettings(); renderSettings(); toast(`${g.name} removed`, () => { state.settings.stages.splice(+d.i, 0, g); applySettings(); renderSettings(); }); },
  uselook: (d) => useLook(state.settings.looks.find((l) => l.id === d.look).look),
  dellook: (d) => { state.settings.looks = state.settings.looks.filter((l) => l.id !== d.look); applySettings(); renderSettings(); },
  resetlook: () => { const before = getLook(state.settings); useLook(getLook(DEFAULTS)); toast('Look reset', () => useLook(before)); },
  exportlook: () => download('my-look.json', JSON.stringify({ look: getLook(state.settings) }, null, 2), 'application/json'),
  importlook: async () => { try { const f = JSON.parse(await pickFile('.json')); if (!isObj(f.look)) throw 0; useLook(f.look); toast('Look applied'); } catch (e) { toast('That is not a look file. Choose one made with Download look.'); } },

  backup: () => download(`client-backup-${today()}.json`, JSON.stringify({ version: 1, clients: state.clients, settings: state.settings }, null, 2), 'application/json'),
  restore: async () => {
    try {
      const f = JSON.parse(await pickFile('.json'));
      if (!Array.isArray(f.clients)) throw 0;
      const clients = f.clients.map(cleanClient).filter(Boolean), before = clone({ clients: state.clients, settings: state.settings });
      const put = (x) => { state.clients = x.clients; state.settings = x.settings; state.filter = 'all'; applySettings(); renderSettings(); };
      put({ clients, settings: cleanSettings(f.settings, state.settings) });
      toast(`Backup opened: ${plural(clients.length, state.settings.wordOne, state.settings.wordMany)}`, () => put(before));
    } catch (e) { toast('That is not a backup file. Choose one made with Download backup.'); }
  },
  csv: () => {
    // A leading = + - @ would run as a formula in a spreadsheet, so those cells get a quote mark in front.
    const cell = (v) => `"${String(v ?? '').replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;
    const rows = [['Name', 'Business', 'Phone', 'Email', 'Stage', 'Last call', 'Next call', 'Pending', 'Paid so far', 'Last note'],
      ...state.clients.map((c) => [c.name, c.business, c.phone, c.email, stageOf(c)?.name, lastCall(c)?.date, c.next, pendingSum(c), c.payments.filter((p) => p.paid).reduce((a, p) => a + p.amount, 0), lastNote(c)])];
    download(`clients-${today()}.csv`, '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n'), 'text/csv');
  },
  wipe: () => { if (state.clients.length) change(`All ${state.settings.wordMany} deleted`, () => { state.clients = []; }); },
};
function useLook(look) { state.settings = cleanSettings({ ...state.settings, ...cleanLook(look) }); applySettings(); renderSettings(); }
const cleanLook = (l) => Object.fromEntries(LOOK_KEYS.filter((k) => k in l).map((k) => [k, l[k]]));
/* Redraws an open client page and keeps the undo message, which lives inside the dialog, alive. */
function refreshSheet(id) { const t = $('#toast'); document.body.append(t); const y = dlg.scrollTop; clientSheet(id); dlg.append(t); dlg.scrollTop = y; }

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]');
  if (b) ACTIONS[b.dataset.do](b.dataset);
  else if (e.target === dlg && dlg.classList.contains('sheet')) closeDialog(); // click outside
});

const FORMS = {
  client(f, v) {
    const base = { name: v.name.trim(), business: v.business.trim(), phone: v.phone.trim(), email: v.email.trim(), stage: v.stage, next: v.next || null, about: v.about.trim() };
    if (!base.name) { f.elements.name.value = ''; f.reportValidity(); return; }
    if (f.dataset.id) { Object.assign(getClient(f.dataset.id), base); commit(); clientSheet(f.dataset.id); toast('Changes saved'); return; }
    const c = cleanClient({ ...base, added: today() });
    if (+v.amount > 0) c.payments.push({ id: uid(), what: '', amount: +v.amount, due: v.due || null, paid: null });
    state.clients.push(c); commit(); closeDialog();
    toast(c.next ? `${c.name} added. Next call ${inSentence(c.next)}` : `${c.name} added`);
  },
  log(f, v) {
    const c = getClient(f.dataset.id);
    closeDialog();
    change(v.next ? `Call saved. Next call ${inSentence(v.next)}` : 'Call saved', () => {
      c.calls.push({ id: uid(), date: v.date, time: v.time || '', dir: v.dir, missed: v.missed === '1', note: v.note.trim() });
      c.next = v.next || null;
    });
  },
  pay(f, v) { getClient(f.dataset.id).payments.push({ id: uid(), what: v.what.trim(), amount: +v.amount, due: v.due || null, paid: null }); commit(); refreshSheet(f.dataset.id); toast('Payment added'); },
  look(f, v) { state.settings.looks.push({ id: uid(), name: v.name.trim() || 'My look', look: getLook(state.settings) }); save(); renderSettings(); toast('Look saved'); },
};
document.addEventListener('submit', (e) => { e.preventDefault(); FORMS[e.target.dataset.form](e.target, Object.fromEntries(new FormData(e.target))); });

document.addEventListener('input', (e) => {
  const t = e.target, d = t.dataset, s = state.settings;
  if (t.id === 'search') { state.query = t.value; $('#list').innerHTML = renderList(); return; }
  if (d.set) {
    const k = d.set;
    if (RANGES[k]) {
      const n = parseInt(t.value, 10);
      if (!Number.isFinite(n)) return;
      s[k] = Math.min(RANGES[k][1], Math.max(RANGES[k][0], n));
      if (t.type === 'range') $('output', t.closest('label')).textContent = s[k] + d.unit;
    } else s[k] = t.type === 'checkbox' ? t.checked : t.value;
    const inMain = $('#main').contains(t);
    applySettings();
    if (inMain) { $(`#main [data-set="${k}"]`)?.focus(); if (!$('#settings').hidden) renderSettings(); }
    if (k === 'mode') { renderSettings(); $(`[data-set="mode"][value="${s.mode}"]`).focus(); }
  } else if (d.color) {
    s.colors[currentMode()][d.color] = t.value; applySettings(); $('#contrast').textContent = contrastNote();
  } else if (d.off) {
    const n = +d.off; s.daysOff = t.checked ? [...s.daysOff, n] : s.daysOff.filter((x) => x !== n); applySettings();
  } else if (d.stageColor) { s.stages[+d.stageColor].color = t.value; applySettings(); }
  else if (d.stageName) { s.stages[+d.stageName].name = t.value; applySettings(); }
});

document.addEventListener('change', (e) => {
  const t = e.target, f = t.closest('form');
  if (t.dataset.next) { getClient(t.dataset.next).next = t.value || null; commit(); refreshSheet(t.dataset.next); return; }
  if (!f || !dlg.contains(f)) return;
  if (t.name === 'next') { f.dataset.touched = '1'; $('#next-hint').textContent = nextHint(t.value); }
  // Until the person picks a date themselves, keep the suggestion in step with the answers above it.
  if (f.dataset.form === 'log' && !f.dataset.touched && ['missed', 'date'].includes(t.name)) setNextInput(suggestNext(f.elements.date.value || today(), f.elements.missed.value === '1'));
});

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dlg.open && !$('#settings').hidden) toggleSettings(false); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (state.settings.mode === 'auto') { applyLook(); if (!$('#settings').hidden) renderSettings(); } });
// Another tab changed something: show it here too.
window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { load(); applyLook(); render(); if (dlg.open) closeDialog(); if (!$('#settings').hidden) renderSettings(); } });
// Left open overnight: move on to the new day.
let shownDay = today();
const checkDay = () => { if (today() !== shownDay) { shownDay = today(); render(); } };
setInterval(checkDay, 60000);
document.addEventListener('visibilitychange', checkDay);

load();
state.page = state.settings.startPage;
applyLook();
render();
