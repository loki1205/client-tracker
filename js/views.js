/* Draws the menu, the Today page and the everyone page. */
'use strict';

const ICONS = {
  today: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>',
  all: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  brush: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  phone: '<path d="M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
  chat: '<path d="M4 20l1.300-4A8 8 0 1 1 8.500 19z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
};
const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

function avatar(c) {
  const s = state.settings;
  if (s.avatars === 'none') return '';
  const letters = c.name.split(/\s+/).slice(0, 2).map((w) => [...w][0] || '').join('').toUpperCase();
  let h = 0;
  for (const ch of c.name) h = (h * 31 + ch.codePointAt(0)) % 360;
  const color = s.avatarColor === 'name' ? hsl(h, .42, .36) : null;
  return `<span class="avatar" aria-hidden="true"${color ? ` style="background:${color};color:#fff"` : ''}>${esc(letters)}</span>`;
}
const stageTag = (c) => { const s = stageOf(c); return s ? `<span class="tag" style="--c:${s.color}">${esc(s.name)}</span>` : ''; };
const nameButton = (c) => `<button class="name" data-do="open" data-id="${esc(c.id)}">${esc(c.name)}</button>`;

function contactLinks(c) {
  const s = state.settings;
  if (!c.phone.trim()) return '';
  return `<a class="btn icon" href="${esc(telHref(c.phone))}" aria-label="Phone ${esc(c.name)}" title="Phone ${esc(c.phone)}">${icon('phone')}</a>` +
    (s.showWhatsapp ? `<a class="btn icon" href="${esc(waHref(c.phone))}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(c.name)}" title="WhatsApp">${icon('chat')}</a>` : '');
}

function lastLine(c) {
  const l = lastCall(c);
  if (!l) return 'Not called yet';
  if (l.missed) return `${l.dir === 'in' ? 'Missed their call' : 'No answer'} ${fmtRel(l.date).toLowerCase()}`;
  return `${l.dir === 'in' ? 'They called' : 'You called'} ${/^(Today|Yesterday|\d+ days ago)$/.test(fmtRel(l.date)) ? fmtRel(l.date).toLowerCase() : 'on ' + fmtDate(l.date)}`;
}
const lastNote = (c) => sortedCalls(c).find((x) => x.note)?.note || c.about || '';

/* ---------- menu ---------- */
function renderSide() {
  const s = state.settings, n = lateClients().length + dueOn(today()).length;
  const item = (p, ic, label, count) => `<button class="nav-item" data-do="page" data-page="${p}" ${state.page === p ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${count ? `<b>${count}</b>` : ''}</button>`;
  $('#side').innerHTML = `
    <div class="brand">${esc(s.appName || 'Client Khata')}</div>
    <nav aria-label="Main">
      ${item('today', 'today', 'Today', n)}
      ${item('all', 'all', `All ${esc(s.wordMany || 'clients')}`, state.clients.length)}
    </nav>
    <button class="btn side-add" data-do="add">${icon('plus')}<span>Add ${esc(s.wordOne || 'client')}</span></button>
    <button class="nav-item customize" data-do="settings" aria-expanded="${!$('#settings').hidden}">${icon('brush')}<span>Customize</span></button>`;
}

/* ---------- today ---------- */
function callRow(c, late) {
  const s = state.settings, bits = [];
  if (s.showLastCall) bits.push(`<span>${esc(lastLine(c))}</span>`);
  if (s.showPhone && c.phone) bits.push(`<span>${esc(c.phone)}</span>`);
  return `<li class="row call ${late ? 'is-late' : ''}">
    ${avatar(c)}
    <div class="row-main">
      <div class="row-title">${nameButton(c)}${c.business ? `<span class="muted">${esc(c.business)}</span>` : ''}${stageTag(c)}
        ${late ? `<span class="tag" style="--c:var(--late)">${plural(daysBetween(c.next, today()), 'day')} late</span>` : ''}</div>
      ${s.showLastNote && lastNote(c) ? `<p class="note">${esc(lastNote(c))}</p>` : ''}
      ${bits.length ? `<div class="meta">${bits.join('')}</div>` : ''}
    </div>
    <div class="row-actions">
      ${contactLinks(c)}
      <button class="btn" data-do="tomorrow" data-id="${esc(c.id)}">${c.next > today() ? 'Move a day later' : 'Tomorrow'}</button>
      <button class="btn primary" data-do="log" data-id="${esc(c.id)}">Log call</button>
    </div>
  </li>`;
}

function payRow({ c, p }) {
  const late = p.due && p.due < today();
  return `<li class="row pay">
    <div class="row-main">
      <div class="row-title">${nameButton(c)}<span class="muted">${esc(p.what || 'Payment')}</span></div>
      <div class="meta"><span ${late ? 'class="late-text"' : ''}>${p.due ? `${late ? 'Was due' : 'Due'} ${fmtRel(p.due).toLowerCase() === 'today' ? 'today' : fmtDate(p.due)}` : 'No due date'}</span></div>
    </div>
    <strong class="amount">${money(p.amount)}</strong>
    <button class="btn" data-do="paid" data-id="${esc(c.id)}" data-pay="${esc(p.id)}">Mark paid</button>
  </li>`;
}
const section = (title, rows, cls = '') => (rows.length ? `<section class="block ${cls}"><h2>${title} <span class="count">${rows.length}</span></h2><ul class="rows">${rows.join('')}</ul></section>` : '');

function dayStrip(selected) {
  const t = today(), s = state.settings, late = lateClients().length;
  let html = '';
  for (let i = 0; i < Number(s.stripDays); i++) {
    const iso = addDays(t, i), d = fromISO(iso), n = dueOn(iso).length + (i ? 0 : late);
    const pays = allPending().some(({ p }) => p.due === iso || (!i && p.due && p.due < t));
    html += `<button class="day ${s.daysOff.includes(d.getDay()) ? 'off' : ''}" data-do="day" data-day="${iso}" aria-pressed="${iso === selected}"
      aria-label="${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, ${plural(n, 'call')}${pays ? ', payment due' : ''}">
      <span>${i ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : 'Today'}</span><b>${d.getDate()}</b>
      <span class="day-n">${n ? plural(n, 'call') : '&nbsp;'}</span>${pays ? '<i class="day-pay"></i>' : ''}</button>`;
  }
  return `<div class="strip" role="group" aria-label="Days ahead">${html}</div>`;
}

function renderToday() {
  const s = state.settings, t = today(), day = state.day && state.day > t ? state.day : t, isToday = day === t;
  const late = isToday ? lateClients() : [], due = dueOn(day);
  const pays = allPending().filter(({ p }) => p.due && (p.due === day || (isToday && p.due < t))).sort((a, b) => a.p.due.localeCompare(b.p.due));
  const done = isToday ? state.clients.filter((c) => c.calls.some((x) => x.date === t)) : [];
  const n = late.length + due.length, sum = pays.reduce((a, x) => a + x.p.amount, 0);
  const title = fromISO(day).toLocaleDateString(s.dateFormat === 'us' || s.dateFormat === 'mdy' ? 'en-US' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const summary = `${isToday && s.yourName ? `Hi ${esc(s.yourName)}. ` : ''}${n ? `${plural(n, 'call')} to make` : 'No calls to make'}${late.length ? `, ${late.length} of them late` : ''}. ${sum ? `${money(sum)} to collect.` : ''}`;

  const calls = section('Late', late.map((c) => callRow(c, true)), 'late') + section(isToday ? 'To call today' : 'To call', due.map((c) => callRow(c, false)));
  const money_ = s.showPayments ? section(isToday ? 'Payments to collect' : 'Payments due', pays.map(payRow)) : '';
  const doneHtml = s.showDone ? section('Called today', done.map((c) => {
    const l = sortedCalls(c).find((x) => x.date === t);
    return `<li class="row done"><div class="row-main"><div class="row-title">${nameButton(c)}<span class="muted">${esc(l.missed ? (l.dir === 'in' ? 'Missed their call' : 'No answer') : l.note || (l.dir === 'in' ? 'They called you' : 'Spoke'))}</span></div></div>
      <span class="muted nowrap">${c.next ? `Next ${esc(fmtRel(c.next))}` : 'No next call'}</span></li>`;
  })) : '';
  const empty = !n ? `<p class="empty">${isToday ? 'Nobody is waiting for a call today.' : 'Nothing planned for this day yet.'} When you log a call, the next call date puts them here.</p>` : '';

  return `<div class="page-head"><div><h1>${title}</h1>${s.showSummary ? `<p class="lede">${summary}</p>` : ''}</div></div>
    ${s.showStrip ? dayStrip(day) : ''}
    ${s.paymentsFirst ? money_ + calls + empty : calls + empty + money_}${doneHtml}`;
}

/* ---------- everyone ---------- */
const FILTERS = {
  all: ['Everyone', () => true],
  late: ['Late', (c) => c.next && c.next < today()],
  never: ['Not called yet', (c) => !c.calls.length],
  nonext: ['No next call', (c) => !c.next],
  pending: ['Payment pending', (c) => pendingOf(c).length > 0],
};
function visibleClients() {
  const q = state.query.trim().toLowerCase(), f = state.filter;
  const test = FILTERS[f] ? FILTERS[f][1] : (c) => c.stage === f.slice(6);
  const by = {
    next: (a, b) => (a.next || '9999').localeCompare(b.next || '9999'),
    name: (a, b) => a.name.localeCompare(b.name),
    last: (a, b) => (lastCall(b)?.date || '').localeCompare(lastCall(a)?.date || ''),
    pending: (a, b) => pendingSum(b) - pendingSum(a),
    added: (a, b) => b.added.localeCompare(a.added),
  }[state.settings.sort];
  return state.clients.filter((c) => test(c) && (!q || [c.name, c.business, c.phone, c.email, c.about, ...c.calls.map((x) => x.note)].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => by(a, b) || a.name.localeCompare(b.name));
}
const nextCell = (c) => (!c.next ? '<span class="muted">Not set</span>' : c.next < today() ? `<span class="late-text">${esc(fmtRel(c.next))}</span>` : esc(fmtRel(c.next)));
const pendingCell = (c) => (pendingOf(c).length ? `<span class="due-text">${money(pendingSum(c))}</span>` : c.payments.length ? '<span class="paid-text">Paid</span>' : '');

function renderList() {
  const s = state.settings, list = visibleClients();
  if (!list.length) return `<p class="empty">No ${esc(s.wordMany)} match. Clear the search or pick another filter.</p>`;
  const log = (c) => `<button class="btn" data-do="log" data-id="${esc(c.id)}" aria-label="Log call with ${esc(c.name)}">Log call</button>`;
  if (s.layout === 'cards') {
    return `<ul class="cards">${list.map((c) => `<li class="card">
      <div class="card-top">${avatar(c)}<div>${nameButton(c)}<div class="muted">${esc(c.business)}</div></div></div>
      ${s.colStage ? `<div>${stageTag(c)}</div>` : ''}
      ${s.colNote && lastNote(c) ? `<p class="note">${esc(lastNote(c))}</p>` : ''}
      <dl>${s.colPhone && c.phone ? `<dt>Phone</dt><dd>${esc(c.phone)}</dd>` : ''}
        ${s.colLast ? `<dt>Last call</dt><dd>${lastCall(c) ? esc(fmtRel(lastCall(c).date)) : 'Never'}</dd>` : ''}
        ${s.colNext ? `<dt>Next call</dt><dd>${nextCell(c)}</dd>` : ''}
        ${s.colPending && c.payments.length ? `<dt>Pending</dt><dd>${pendingCell(c)}</dd>` : ''}</dl>
      <div class="card-foot">${log(c)}${contactLinks(c)}</div></li>`).join('')}</ul>`;
  }
  const cols = [
    [true, 'Name', (c) => `<div class="who">${avatar(c)}<div>${nameButton(c)}<div class="muted">${esc(c.business)}</div></div></div>`],
    [s.colPhone, 'Phone', (c) => esc(c.phone)],
    [s.colStage, 'Stage', stageTag],
    [s.colLast, 'Last call', (c) => (lastCall(c) ? esc(fmtRel(lastCall(c).date)) : '<span class="muted">Never</span>')],
    [s.colNext, 'Next call', nextCell],
    [s.colPending, 'Pending', pendingCell],
    [s.colNote, 'Last note', (c) => `<div class="clip">${esc(lastNote(c))}</div>`],
  ].filter((x) => x[0]);
  return `<div class="table-wrap"><table><thead><tr>${cols.map((x) => `<th scope="col">${x[1]}</th>`).join('')}<th><span class="sr">Actions</span></th></tr></thead>
    <tbody>${list.map((c) => `<tr>${cols.map((x) => `<td data-label="${x[1]}">${x[2](c)}</td>`).join('')}<td class="act">${log(c)}</td></tr>`).join('')}</tbody></table></div>`;
}

function renderAll() {
  const s = state.settings, total = allPending().reduce((a, x) => a + x.p.amount, 0);
  const chip = (id, label, n) => `<button class="chip" data-do="filter" data-filter="${esc(id)}" aria-pressed="${state.filter === id}">${esc(label)} <b>${n}</b></button>`;
  return `<div class="page-head"><div><h1>All ${esc(s.wordMany)}</h1>${s.showSummary ? `<p class="lede">${plural(state.clients.length, esc(s.wordOne), esc(s.wordMany))}. ${total ? `${money(total)} pending in total.` : 'No payments pending.'}</p>` : ''}</div></div>
    <div class="tools">
      <label class="search">${icon('search')}<span class="sr">Search</span><input type="search" id="search" placeholder="Search names, phones and notes" value="${esc(state.query)}"></label>
      <label class="inline">Sort by <select data-set="sort">${Object.entries(CHOICES.sort).map(([k, v]) => `<option value="${k}" ${s.sort === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="inline">Show as <select data-set="layout">${Object.entries(CHOICES.layout).map(([k, v]) => `<option value="${k}" ${s.layout === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    </div>
    <div class="chips" role="group" aria-label="Filter">
      ${Object.entries(FILTERS).map(([k, [label, f]]) => chip(k, label, state.clients.filter(f).length)).join('')}
      ${s.stages.map((g) => chip('stage:' + g.id, g.name, state.clients.filter((c) => c.stage === g.id).length)).join('')}
    </div>
    <div id="list">${renderList()}</div>`;
}

function renderWelcome() {
  const s = state.settings;
  return `<div class="welcome"><h1>Who should you call today?</h1>
    <p class="lede">Add the people you talk to. Each time you log a call, the next call date is filled in for you, and they show up here on that day.</p>
    <div class="welcome-actions"><button class="btn primary big" data-do="add">Add your first ${esc(s.wordOne)}</button>
    <button class="btn big" data-do="sample">Try it with sample ${esc(s.wordMany)}</button></div></div>`;
}

function render() {
  renderSide();
  const banners = (state.saveFailed ? '<div class="banner bad">This browser is not letting the app save. Changes will be lost when you close this tab. Leave private browsing, or free up space.</div>' : '') +
    (state.clients.some((c) => c.sample) ? `<div class="banner"><span>You're looking at sample ${esc(state.settings.wordMany)}.</span><button class="btn" data-do="unsample">Remove samples</button></div>` : '');
  $('#main').innerHTML = `<div class="page">${banners}${!state.clients.length ? renderWelcome() : state.page === 'today' ? renderToday() : renderAll()}</div>`;
}
