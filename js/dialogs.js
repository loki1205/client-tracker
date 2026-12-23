/* The pop-up boxes: add/edit a client, log a call, and a client's full page. */
'use strict';

const dlg = $('#dialog');
function openDialog(html, cls = '') {
  dlg.className = cls;
  dlg.innerHTML = html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
const closeDialog = () => dlg.close();
const head = (title) => `<div class="dlg-head"><h2>${title}</h2><button type="button" class="btn icon" data-do="close" aria-label="Close">${icon('close')}</button></div>`;
const field = (label, input, cls = '') => `<label class="field ${cls}"><span>${label}</span>${input}</label>`;
const radios = (name, opts, val) => `<div class="seg">${Object.entries(opts).map(([k, v]) => `<label><input type="radio" name="${name}" value="${k}" ${String(val) === k ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div>`;

/* Quick picks beside a "next call" date box */
const quickDates = () => `<div class="quick">${[['Tomorrow', 1], ['3 days', 3], ['1 week', 7], ['2 weeks', 14], ['1 month', 30]].map(([l, n]) => `<button type="button" class="chip" data-do="quick" data-days="${n}">${l}</button>`).join('')}<button type="button" class="chip" data-do="quick" data-days="">No next call</button></div>`;
const nextHint = (iso) => (iso ? fromISO(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : 'They will not show up on any day.');

function clientForm(id) {
  const c = id ? getClient(id) : null, s = state.settings, v = (k) => esc(c?.[k] || '');
  openDialog(`<form data-form="client" data-id="${esc(id || '')}">
    ${head(c ? `Edit ${esc(c.name)}` : `Add ${esc(s.wordOne)}`)}
    <div class="grid2">
      ${field('Name', `<input name="name" required maxlength="200" value="${v('name')}" autocomplete="off" ${c ? '' : 'autofocus'}>`)}
      ${field('Business', `<input name="business" maxlength="200" value="${v('business')}" autocomplete="off">`)}
      ${field('Phone', `<input name="phone" type="tel" maxlength="60" value="${v('phone')}" autocomplete="off">`)}
      ${field('Email', `<input name="email" type="email" maxlength="200" value="${v('email')}" autocomplete="off">`)}
      ${field('Stage', `<select name="stage">${stageOf(c || { stage: s.stages[0].id }) ? '' : '<option value="">None</option>'}${s.stages.map((g) => `<option value="${esc(g.id)}" ${c?.stage === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`)}
      ${field('Next call', `<input name="next" type="date" value="${c ? c.next || '' : today()}">`)}
    </div>
    ${c ? '' : quickDates()}<p class="hint" id="next-hint">${nextHint(c ? c.next : today())}</p>
    ${field('About them', `<textarea name="about" rows="2" placeholder="What they need, how they found you">${v('about')}</textarea>`)}
    ${c ? '' : `<fieldset><legend>Payment pending, if any</legend><div class="grid2">
      ${field('Amount', '<input name="amount" type="number" min="0" step="any" inputmode="decimal">')}${field('Due date', '<input name="due" type="date">')}</div></fieldset>`}
    <div class="dlg-foot">${c ? `<button type="button" class="btn danger" data-do="delete" data-id="${esc(id)}">Delete</button>` : ''}<span class="grow"></span>
      <button type="button" class="btn" data-do="${c ? 'open' : 'close'}" data-id="${esc(id || '')}">Cancel</button><button class="btn primary">${c ? 'Save changes' : `Add ${esc(s.wordOne)}`}</button></div>
  </form>`);
}

const suggestNext = (date, missed) => {
  const s = state.settings, base = date < today() ? today() : date;
  return skipDaysOff(addDays(base, missed ? s.gapMissed : s.gapSpoke));
};

function logForm(id) {
  const c = getClient(id), next = suggestNext(today(), false);
  openDialog(`<form data-form="log" data-id="${esc(id)}">
    ${head(`Log call with ${esc(c.name)}`)}
    <div class="pair">${radios('dir', CHOICES.direction, state.settings.direction)}${radios('missed', { 0: 'Spoke', 1: 'No answer' }, 0)}</div>
    ${field('Note', '<textarea name="note" rows="3" autofocus placeholder="Wants a quote by Friday"></textarea>')}
    <div class="grid2">${field('Called on', `<input name="date" type="date" required max="${today()}" value="${today()}">`)}${field('Time', `<input name="time" type="time" value="${nowTime()}">`)}</div>
    <div class="next-box">
      ${field('Next call', `<input name="next" type="date" min="${today()}" value="${next}">`)}
      ${quickDates()}<p class="hint" id="next-hint">${nextHint(next)}</p>
    </div>
    <div class="dlg-foot"><span class="grow"></span><button type="button" class="btn" data-do="close">Cancel</button><button class="btn primary">Save call</button></div>
  </form>`);
}

function clientSheet(id) {
  const c = getClient(id);
  if (!c) return;
  const pays = [...c.payments].sort((a, b) => !!a.paid - !!b.paid || (a.due || '9999').localeCompare(b.due || '9999'));
  openDialog(`${head(esc(c.name))}
    <div class="sheet-meta">${stageTag(c)}${[c.business, c.phone].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('')}${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}</div>
    ${c.about ? `<p class="about">${esc(c.about)}</p>` : ''}
    <div class="sheet-actions"><button class="btn primary" data-do="log" data-id="${esc(id)}">Log call</button>${contactLinks(c)}<button class="btn" data-do="edit" data-id="${esc(id)}">Edit details</button></div>
    <div class="next-line"><label class="inline">Next call <input type="date" data-next="${esc(id)}" value="${c.next || ''}"></label><span class="muted">${c.next ? (c.next < today() ? `<span class="late-text">${plural(daysBetween(c.next, today()), 'day')} late</span>` : esc(fmtRel(c.next))) : 'Not set'}</span></div>

    <h3>Payments</h3>
    ${pays.length ? `<ul class="rows small">${pays.map((p) => `<li class="row"><div class="row-main"><div>${esc(p.what || 'Payment')}</div>
      <div class="meta"><span class="${p.paid ? 'paid-text' : p.due && p.due < today() ? 'late-text' : ''}">${p.paid ? `Paid ${fmtDate(p.paid)}` : p.due ? `Due ${fmtDate(p.due)}` : 'No due date'}</span></div></div>
      <strong class="amount">${money(p.amount)}</strong>
      <button class="btn" data-do="${p.paid ? 'unpaid' : 'paid'}" data-id="${esc(id)}" data-pay="${esc(p.id)}">${p.paid ? 'Not paid' : 'Mark paid'}</button>
      <button class="btn icon" data-do="delpay" data-id="${esc(id)}" data-pay="${esc(p.id)}" aria-label="Delete payment">${icon('trash')}</button></li>`).join('')}</ul>` : ''}
    <form class="pay-form" data-form="pay" data-id="${esc(id)}">
      ${field('What for', '<input name="what" maxlength="200" autocomplete="off">')}${field('Amount', '<input name="amount" type="number" min="0.01" step="any" required inputmode="decimal">')}${field('Due date', '<input name="due" type="date">')}<button class="btn">Add payment</button></form>

    <h3>Calls</h3>
    ${c.calls.length ? `<ol class="history">${sortedCalls(c).map((x) => `<li class="${x.missed ? 'missed' : ''}"><div><strong>${esc(fmtDate(x.date))}</strong> <span class="muted">${esc(fmtTime(x.time))} ${x.missed ? (x.dir === 'in' ? 'Missed their call' : 'No answer') : x.dir === 'in' ? 'They called' : 'You called'}</span>
      ${x.note ? `<p>${esc(x.note)}</p>` : ''}</div><button class="btn icon" data-do="delcall" data-id="${esc(id)}" data-call="${esc(x.id)}" aria-label="Delete call">${icon('trash')}</button></li>`).join('')}</ol>` : '<p class="muted">No calls logged yet.</p>'}`, 'sheet');
}

/* ---------- message at the bottom, with undo ---------- */
let toastTimer;
function toast(msg, undo) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button class="btn">Undo</button>' : ''}`;
  if (undo) $('button', t).onclick = () => { undo(); t.classList.remove('show'); };
  // A dialog sits above the page, so the message has to move inside it to be seen.
  (dlg.open ? dlg : document.body).append(t);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), undo ? 7000 : 3500);
}
dlg.addEventListener('close', () => document.body.append($('#toast')));
