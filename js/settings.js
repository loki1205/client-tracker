/* The Customize panel. Most settings are one line in GROUPS; changes show straight away. */
'use strict';

const seg = (k, label) => ({ k, label, type: 'seg' });
const range = (k, label, unit, step = 1) => ({ k, label, type: 'range', unit, step });
const check = (k, label) => ({ k, label, type: 'check' });
const text = (k, label, hint) => ({ k, label, type: 'text', hint });
const select = (k, label) => ({ k, label, type: 'select' });

const GROUPS = [
  { id: 'colours', name: 'Colours', custom: colourGroup },
  { id: 'text', name: 'Text', fields: [select('fontHead', 'Heading font'), select('fontBody', 'Everything else'), range('textSize', 'Text size', 'px'), range('headSize', 'Heading size', '%', 5), range('headWeight', 'Heading thickness', '', 100)] },
  { id: 'shape', name: 'Shape and spacing', fields: [range('radius', 'Corner roundness', 'px'), seg('buttons', 'Buttons'), seg('density', 'Spacing'), seg('rows', 'List style'), range('border', 'Line thickness', 'px'), seg('shadow', 'Shadow')] },
  { id: 'layout', name: 'Layout', fields: [seg('nav', 'Menu position'), seg('sideDetail', 'Menu edge'), seg('width', 'Page width'), seg('pattern', 'Paper'), range('patternStrength', 'Paper line strength', '%'), seg('motion', 'Animation')] },
  { id: 'people', name: 'Pictures', fields: [seg('avatars', 'Beside names'), seg('avatarShape', 'Shape'), seg('avatarColor', 'Colour')] },
  { id: 'today', name: 'Today page', fields: [seg('startPage', 'Open the app on'), check('showSummary', 'Summary under the heading'), check('showStrip', 'Row of days'), seg('stripDays', 'Days in the row'), check('showPayments', 'Payments to collect'), check('paymentsFirst', 'Payments above calls'), check('showDone', 'Called today'), check('showLastNote', 'Last note'), check('showLastCall', 'When you last spoke'), check('showPhone', 'Phone number'), check('showWhatsapp', 'WhatsApp button')] },
  { id: 'all', name: 'Everyone page', fields: [seg('layout', 'Show as'), select('sort', 'Sort by'), check('colStage', 'Stage'), check('colLast', 'Last call'), check('colNext', 'Next call'), check('colPending', 'Pending amount'), check('colNote', 'Last note'), check('colPhone', 'Phone number')] },
  { id: 'calls', name: 'Calls and follow-ups', custom: callsGroup },
  { id: 'stages', name: 'Stages', custom: stagesGroup },
  { id: 'words', name: 'Names and words', fields: [text('appName', 'App name'), text('yourName', 'Your name', 'Shown in the greeting'), text('wordOne', 'Word for one person', 'client, lead, customer'), text('wordMany', 'Word for many')] },
  { id: 'region', name: 'Money and dates', fields: [select('currency', 'Currency'), select('dateFormat', 'Date style'), seg('clock', 'Clock'), check('friendlyDates', 'Say “Tomorrow” and “2 days ago”'), text('countryCode', 'Country code for WhatsApp', 'Used when a number has no + in front')] },
  { id: 'looks', name: 'Saved looks', custom: looksGroup },
  { id: 'data', name: 'Backup', custom: dataGroup },
];

const optionLabel = (k, v) => (k === 'fontHead' || k === 'fontBody' ? FONTS[v][0] : k === 'currency' ? `${v}, ${new Intl.DisplayNames('en', { type: 'currency' }).of(v)}` : CHOICES[k][v]);
const optionKeys = (k) => (Array.isArray(CHOICES[k]) ? CHOICES[k] : Object.keys(CHOICES[k]));

function control(f) {
  const v = state.settings[f.k], hint = f.hint ? `<small>${f.hint}</small>` : '';
  if (f.type === 'seg') return `<fieldset class="set"><legend>${f.label}</legend><div class="seg">${optionKeys(f.k).map((o) => `<label><input type="radio" name="set-${f.k}" data-set="${f.k}" value="${o}" ${v === o ? 'checked' : ''}><span>${optionLabel(f.k, o)}</span></label>`).join('')}</div></fieldset>`;
  if (f.type === 'range') return `<label class="set"><span class="set-top">${f.label}<output>${v}${f.unit}</output></span><input type="range" data-set="${f.k}" data-unit="${f.unit}" min="${RANGES[f.k][0]}" max="${RANGES[f.k][1]}" step="${f.step}" value="${v}"></label>`;
  if (f.type === 'check') return `<label class="set check"><span>${f.label}</span><input type="checkbox" class="switch" data-set="${f.k}" ${v ? 'checked' : ''}></label>`;
  if (f.type === 'select') return `<label class="set"><span>${f.label}</span><select data-set="${f.k}">${optionKeys(f.k).map((o) => `<option value="${o}" ${v === o ? 'selected' : ''}>${optionLabel(f.k, o)}</option>`).join('')}</select></label>`;
  return `<label class="set"><span>${f.label}</span><input type="text" maxlength="40" data-set="${f.k}" value="${esc(v)}">${hint}</label>`;
}

function contrastNote() {
  const c = currentColors(), bad = [];
  if (Math.min(contrast(c.ink, c.page), contrast(c.ink, c.surface)) < 4.5) bad.push('Text is hard to read on this background.');
  if (contrast(c.accent, c.surface) < 3) bad.push('Links and buttons are hard to see on this background.');
  return bad.length ? `${bad.join(' ')} Pick a darker or lighter colour.` : '';
}
function colourGroup() {
  const s = state.settings, mode = currentMode(), c = currentColors();
  return `<div class="swatches" role="group" aria-label="Themes">${Object.keys(THEMES).map((id) => {
    const t = themeColors(id, mode);
    return `<button class="swatch" data-do="theme" data-theme="${id}" aria-pressed="${s.theme === id}"><span class="sw" style="background:${t.page}"><i style="background:${t.side}"></i><b style="background:${t.accent}"></b><em style="background:${t.ink}"></em></span>${THEMES[id][0]}</button>`;
  }).join('')}</div>
  ${control(seg('mode', 'Light or dark'))}
  <button class="btn" data-do="surprise">Surprise me</button>
  <div class="set"><span>Your own colours <span class="muted">for ${mode} mode</span></span><div class="pickers">${COLOR_KEYS.map((k) => `<label><input type="color" data-color="${k}" value="${c[k]}"><span>${COLOR_LABELS[k]}</span></label>`).join('')}</div></div>
  <p class="warn" id="contrast">${contrastNote()}</p>
  <button class="btn" data-do="clearcolors">Back to theme colours</button>`;
}
function callsGroup() {
  const s = state.settings, days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `<label class="set"><span>After you speak, call again in</span><span class="num"><input type="number" min="0" max="60" data-set="gapSpoke" value="${s.gapSpoke}"> days</span></label>
    <label class="set"><span>After no answer, try again in</span><span class="num"><input type="number" min="0" max="60" data-set="gapMissed" value="${s.gapMissed}"> days</span></label>
    <fieldset class="set"><legend>Days off</legend><div class="seg multi">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" data-off="${d}" ${s.daysOff.includes(d) ? 'checked' : ''}><span>${days[d]}</span></label>`).join('')}</div><small>Suggested follow-ups skip these days.</small></fieldset>
    ${control(seg('direction', 'Usually'))}`;
}
function stagesGroup() {
  return `<ul class="stage-list">${state.settings.stages.map((g, i) => `<li><input type="color" data-stage-color="${i}" value="${g.color}" aria-label="Colour for ${esc(g.name)}"><input type="text" maxlength="40" data-stage-name="${i}" value="${esc(g.name)}" aria-label="Stage name">
    <button class="btn icon" data-do="delstage" data-i="${i}" aria-label="Remove ${esc(g.name)}" ${state.settings.stages.length < 2 ? 'disabled' : ''}>${icon('trash')}</button></li>`).join('')}</ul><button class="btn" data-do="addstage">Add stage</button>`;
}
function looksGroup() {
  const l = state.settings.looks;
  return `<p class="hint">A look is your colours, fonts, shapes and layout. Files you share contain no client details.</p>
    ${l.length ? `<ul class="stage-list">${l.map((x) => `<li><button class="btn grow" data-do="uselook" data-look="${esc(x.id)}">${esc(x.name)}</button><button class="btn icon" data-do="dellook" data-look="${esc(x.id)}" aria-label="Delete ${esc(x.name)}">${icon('trash')}</button></li>`).join('')}</ul>` : ''}
    <form class="look-form" data-form="look"><input name="name" maxlength="40" required placeholder="Name this look" aria-label="Name this look"><button class="btn">Save look</button></form>
    <div class="btns"><button class="btn" data-do="exportlook">Download look</button><button class="btn" data-do="importlook">Open look file</button><button class="btn" data-do="resetlook">Reset look</button></div>`;
}
function dataGroup() {
  return `<p class="hint">Everything is stored in this browser only. Clearing browsing data erases it, so download a backup now and then.</p>
    <div class="btns"><button class="btn primary" data-do="backup">Download backup</button><button class="btn" data-do="restore">Open backup</button><button class="btn" data-do="csv">Download as spreadsheet</button><button class="btn danger" data-do="wipe">Delete all ${esc(state.settings.wordMany)}</button></div>`;
}

const openGroups = new Set(['colours']);
function renderSettings() {
  const p = $('#settings'), y = p.scrollTop;
  p.innerHTML = `<div class="panel-head"><h2>Customize</h2><button class="btn icon" data-do="settings" aria-label="Close customize">${icon('close')}</button></div>
    ${GROUPS.map((g) => `<details data-group="${g.id}" ${openGroups.has(g.id) ? 'open' : ''}><summary>${g.name}</summary><div class="group">${g.custom ? g.custom() : g.fields.map(control).join('')}</div></details>`).join('')}`;
  $$('details', p).forEach((d) => d.addEventListener('toggle', () => openGroups[d.open ? 'add' : 'delete'](d.dataset.group)));
  p.scrollTop = y;
}
function toggleSettings(show = $('#settings').hidden) {
  $('#settings').hidden = !show;
  document.documentElement.classList.toggle('panel-open', show);
  if (show) { renderSettings(); $('#settings .panel-head button').focus(); }
  renderSide();
  if (!show) $('.customize').focus();
}

/* Random but readable: accent, menu and page all come from one or two related hues. */
function surprise() {
  const s = state.settings, pick = (a) => a[Math.floor(Math.random() * a.length)], h = Math.random() * 360, h2 = (h + pick([0, 0, 30, 180, 210])) % 360;
  let accent = hsl(h, .65, .4);
  while (contrast(accent, '#ffffff') < 5) accent = mix(accent, '#000000', .9);
  s.colors = {
    light: { page: hsl(h2, .35, .965), surface: '#ffffff', ink: hsl(h2, .35, .13), accent, side: pick([hsl(h, .55, .22), hsl(h2, .5, .26), hsl(h, .6, .88)]) },
    dark: { page: hsl(h2, .18, .08), surface: hsl(h2, .16, .13), ink: '#f2eef1', accent: hsl(h, .75, .76), side: hsl(h, .4, .13) },
  };
  s.fontHead = pick(CHOICES.fontHead.slice(0, 7)); s.fontBody = pick(['anek', 'figtree', 'nunito', 'source']);
  s.radius = pick([0, 3, 6, 12, 20]); s.rows = pick(Object.keys(CHOICES.rows)); s.buttons = pick(Object.keys(CHOICES.buttons));
  s.pattern = pick(['none', 'none', 'ruled', 'grid', 'dots']); s.sideDetail = pick(Object.keys(CHOICES.sideDetail));
}
