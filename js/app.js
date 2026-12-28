// Oberfläche der Kalender-App.
import { h, select, toast, modal, ask, askText, pickFiles, download, debounce, setSvg, clone, clamp, uid, MONTHS, isoDate, daysInMonth, esc } from './util.js';
import * as store from './store.js';
import { DESIGNS, getDesign } from './designs.js';
import { renderPage, dayMap, pageGeometry, slotBox, shapePath, shapeSize, placeImage } from './render.js';
import { templatesFor, findTemplate, layoutOf, chooseTemplate, exactLayouts, normTemplate, normLayout, BUILTIN } from './layouts.js';
import { fetchHolidays, fetchFerien, SPECIALS, LAENDER, PARTIAL, landName, landKey } from './holidays.js';
import { parseFile, mergeBirthdays, normBirthday, sortBirthdays, toCsv, toIcs, fmtDay, parseDate, TYPES, typeLabel } from './birthdays.js';
import { openImageEditor } from './imageEditor.js';
import { openCollage, useAspect } from './collage.js';
import { printPages, makePdf, makeBackup, readBackup, fileName } from './exporter.js';

let st, cur = 1, busy = false;
const $ = id => document.getElementById(id);
const cal = () => st.calendars[st.current], page = () => cal().pages[cur], view = () => store.view(st);
const ctx = { meta: store.imageMeta, href: store.previewUrl };
const hkey = () => landKey(cal().land, cal().year);
const pageName = p => (p === 0 ? 'Deckblatt' : MONTHS[p - 1]);
const isPhoto = f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|avif|heic)$/i.test(f.name);
const PHOTO = 'image/jpeg,image/png,image/webp,image/avif,image/gif';

// ---------- Speichern ----------
const save = debounce(async () => {
  record();
  try { await store.saveState(st); } catch (e) { console.error(e); toast('Speichern im Browser fehlgeschlagen: ' + e.message, 'error'); }
}, 300);
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save.flush(); });
addEventListener('pagehide', () => save.flush());

// ---------- Rückgängig / Wiederholen ----------
// Schnappschüsse des ganzen Stands. Bilder bleiben bis zum nächsten Start gespeichert, deshalb lassen sich auch entfernte Fotos zurückholen.
let hist = [], at = -1;
const snapshot = () => JSON.stringify({ ...st, holidays: undefined, school: undefined, backupAt: undefined, current: undefined });
function record(reset = false) {
  if (reset) { hist = []; at = -1; }
  const body = snapshot();
  if (hist[at]?.body !== body) {
    hist = [...hist.slice(0, at + 1), { body, current: st.current, page: cur }].slice(-60);
    at = hist.length - 1;
  }
  drawUndo();
}
function drawUndo() { $('bUndo').disabled = at < 1; $('bRedo').disabled = at >= hist.length - 1; }
function travel(d) {
  if (busy || document.querySelector('dialog[open]')) return;
  save.flush(); // noch nicht festgehaltene Änderung zuerst sichern
  if (!hist[at + d]) return;
  const where = hist[Math.max(at, at + d)]; // dorthin springen, wo sich etwas ändert
  at += d;
  const data = JSON.parse(hist[at].body), current = data.calendars[where.current] ? where.current : hist[at].current;
  st = store.normState({ ...data, current, holidays: st.holidays, school: st.school, backupAt: st.backupAt });
  cur = where.page === 0 && !cal().cover ? 1 : where.page;
  exactIdx = -1;
  hist[at].body = snapshot();
  refresh();
  goto(cur);
  save();
  loadHolidays();
  drawUndo();
}

// ---------- Zeichnen ----------
const hasContent = () => st.birthdays.length > 0 || store.usedImages(st).size > 0;
function drawMain() {
  $('hello').hidden = hasContent();
  $('hiddenEvents').hidden = cal().bdays || !st.birthdays.length;
  const sheets = renderPage(view(), cur, ctx, { prefix: 'm', screen: true }), host = $('sheets');
  while (host.children.length > sheets.length) host.lastChild.remove();
  sheets.forEach((s, i) => { if (!host.children[i]) host.append(h('div', { class: 'sheet' }, h('div'))); setSvg(host.children[i].firstChild, s); });
  host.className = cal().format;
  $('pageTitle').textContent = `${pageName(cur)} ${cal().year}`;
  $('prev').disabled = cur === (cal().cover ? 0 : 1);
  $('next').disabled = cur === 12;
}
function drawRail(only) {
  const rail = $('rail'), v = view(), days = dayMap(v);
  if (!rail.children.length) {
    for (let p = 0; p <= 12; p++) rail.append(h('button', { class: 'thumb', 'data-p': p, onclick: () => goto(p) }, h('span', { class: 'mini-sheet' }), h('span', {}, pageName(p))));
  }
  for (let p = 0; p <= 12; p++) {
    const b = rail.children[p];
    b.hidden = p === 0 && !cal().cover;
    b.setAttribute('aria-current', p === cur ? 'page' : 'false');
    if (only === undefined || only === p) setSvg(b.firstChild, renderPage(v, p, ctx, { prefix: 't', days })[0]);
  }
}
const changed = (all = false) => { drawMain(); drawRail(all ? undefined : cur); save(); };
function goto(p) {
  cur = clamp(p, cal().cover ? 0 : 1, 12);
  drawMain();
  drawRail(-1);
  drawPanel();
  $('rail').children[cur].scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const refresh = () => { drawMain(); drawRail(); drawPanel(); drawBar(); };

// ---------- Kopfleiste ----------
function drawBar() {
  const c = cal();
  $('year').value = cal().year;
  const all = Object.entries(st.calendars).sort(([, a], [, b]) => b.year - a.year || a.name.localeCompare(b.name, 'de'));
  $('settings').replaceChildren(
    h('label', {}, 'Kalender', select([...all.map(([id, k]) => [id, `${k.name} ${k.year}`]), ['+new', '＋ Neuer Kalender …'], ['+copy', 'Duplizieren …'], ['+rename', 'Umbenennen …'], ['+delete', 'Löschen …']], st.current, v => (v[0] === '+' ? calendarAction(v.slice(1)) : openCalendar(v)))),
    h('label', {}, 'Bundesland', select(LAENDER, c.land, v => { c.land = v; refresh(); save(); loadHolidays(); })),
    h('label', {}, 'Design', select(designGroups(), c.design, v => { c.design = v; changed(true); drawPanel(); }), h('button', { onclick: designsDialog }, 'Vorschau …')),
    h('label', {}, 'Format', select([['hoch', 'A4 hoch, 1 Blatt je Monat'], ['quer', 'A4 quer, Bild + Tabelle']], c.format, v => { c.format = v; changed(true); drawPanel(); })),
    h('label', {}, 'Tabelle', select([['auto', 'wie Design'], ['rows', 'Wochentage links'], ['cols', 'Wochentage oben'], ['liste', 'Tagesliste']], c.table, v => { c.table = v; changed(true); drawPanel(); })),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: c.cover, onchange: e => { c.cover = e.target.checked; if (cur === 0) cur = 1; refresh(); save(); } }), 'Deckblatt'),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: c.bdays, onchange: e => { c.bdays = e.target.checked; changed(true); } }), 'Ereignisse zeigen'),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: c.ferien, onchange: e => { c.ferien = e.target.checked; changed(true); loadHolidays(); } }), 'Schulferien'),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: c.kw, onchange: e => { c.kw = e.target.checked; changed(true); } }), 'Kalenderwochen'));
  const hol = st.holidays[hkey()], s = $('holStatus');
  s.className = hol ? (hol.online ? 'ok' : 'warn') : '';
  s.textContent = !hol ? 'Feiertage werden geladen …' : hol.online ? `Feiertage ${landName(c.land)} ${c.year} ✓` : `Feiertage ${cal().year} offline berechnet – erneut laden`;
}
async function setYear(y) {
  y = Math.round(+y);
  if (!(y >= 1990 && y <= 2100)) { $('year').value = cal().year; toast('Bitte ein Jahr zwischen 1990 und 2100 wählen.', 'error'); return; }
  const c = cal();
  if (y === c.year) return;
  // Gleichnamigen Kalender des anderen Jahres öffnen oder mit gleichen Einstellungen neu anlegen
  let id = Object.keys(st.calendars).find(k => st.calendars[k].name === c.name && st.calendars[k].year === y);
  if (!id) { id = uid(); st.calendars[id] = store.newCalendar(c, y); }
  openCalendar(id);
}
function openCalendar(id) {
  st.current = id;
  if (cur === 0 && !cal().cover) cur = 1;
  exactIdx = -1;
  refresh();
  save();
  loadHolidays();
}
async function calendarAction(what) {
  drawBar(); // Auswahlfeld zurücksetzen
  const c = cal();
  if (what === 'new') {
    const name = await askText('Neuer Kalender', 'Name', 'Neuer Kalender');
    if (!name) return;
    const id = uid();
    st.calendars[id] = store.newCalendar(null, c.year, name);
    openCalendar(id);
  } else if (what === 'copy') { // z. B. als Variante für ein anderes Bundesland; Bilder werden nur verwiesen, nicht kopiert
    const name = await askText('Kalender duplizieren', 'Name der Kopie', `${c.name} (Kopie)`.slice(0, 60));
    if (!name) return;
    const id = uid();
    st.calendars[id] = { ...clone(c), name };
    openCalendar(id);
    toast('Kopie angelegt. Bundesland und Design lassen sich jetzt unabhängig ändern.');
  } else if (what === 'rename') {
    const name = await askText('Kalender umbenennen', 'Name', c.name);
    if (name) { c.name = name; drawBar(); save(); }
  } else if (await ask('Kalender löschen?', `„${c.name} ${c.year}“ wird mit allen Bildern und Anordnungen gelöscht. Ereignisse und Templates bleiben erhalten.`, 'Löschen', true)) {
    const old = st.current;
    delete st.calendars[old];
    const next = Object.keys(st.calendars)[0] || uid();
    st.calendars[next] ||= store.newCalendar(null, c.year);
    openCalendar(next);
  }
}
async function loadHolidays(force = false) {
  const { year: y, land, ferien } = cal(), key = hkey();
  const redraw = () => { save(); if (key === hkey()) { drawMain(); drawRail(); drawBar(); } };
  await Promise.all([loadPublic(force, y, land, key, redraw), ferien && (force || !st.school[key]?.list.length) && loadFerien(y, land, key, redraw)]);
}
async function loadFerien(y, land, key, redraw) {
  try {
    const r = await fetchFerien(y, land);
    if (!r.list.length) { toast(`Für ${landName(land)} ${y} sind noch keine Schulferien veröffentlicht.`); return; }
    st.school[key] = r;
    redraw();
  } catch (e) {
    console.warn('Schulferien nicht geladen:', e.message);
    toast('Schulferien konnten nicht online geladen werden.', 'error');
  }
}
async function loadPublic(force, y, land, key, redraw) {
  if (!force && st.holidays[key]?.online) return;
  const r = await fetchHolidays(y, land);
  if (r.online || !st.holidays[key]?.online) st.holidays[key] = r;
  redraw();
  if (!r.online) toast('Feiertage konnten nicht online geladen werden. Es werden berechnete Termine verwendet.', 'error');
  else if (force) toast(`Feiertage ${y} von ${r.source} geladen`);
}

// ---------- Bilder ----------
const pageAspects = p => { const pg = cal().pages[p]; return pg.slots.slice(0, pg.count).map(s => (s && ctx.meta(s.id) ? useAspect(s, ctx.meta(s.id)) : 0)); };
function areaAspect(p) { const a = pageGeometry(view(), p).area; return a.w / a.h; }
function autoTemplate(p, other = false) {
  const pg = cal().pages[p], avoid = cal().pages.slice(Math.max(0, p - 4), p).map(x => x.tpl);
  if (cal().pages[p + 1]) avoid.push(cal().pages[p + 1].tpl);
  if (other) avoid.push(pg.tpl);
  pg.layout = null;
  pg.tpl = chooseTemplate(pg.count, pageAspects(p), areaAspect(p), avoid, st.templates, Math.random, isKid(p));
}
const isKid = p => !!getDesign(cal().pages[p].design || cal().design).kid;
function setCount(p, n) {
  const pg = cal().pages[p];
  if (pg.count === n) return;
  pg.count = n;
  autoTemplate(p);
}
async function exclusive(fn) { // verhindert parallele Importe
  if (busy) { toast('Es läuft noch ein Import. Bitte kurz warten.'); return; }
  busy = true;
  document.body.classList.add('busy');
  // Sperrt die Oberfläche, damit kein Editor mit veraltetem Stand über das Ergebnis schreibt.
  const dlg = h('dialog', { class: 'small', 'aria-label': 'Bitte warten' }, h('div', { class: 'dlg-body pane' }, h('p', {}, 'Bitte warten …'), h('progress')));
  const stay = e => { if (e.type === 'cancel' || e.key === 'Escape') e.preventDefault(); };
  dlg.addEventListener('cancel', stay);
  dlg.addEventListener('keydown', stay);
  document.body.append(dlg);
  dlg.showModal();
  let msg;
  try { msg = await fn(t => { dlg.querySelector('p').textContent = t; }); } catch (e) { console.error(e); msg = [e.message || String(e), 'error']; }
  busy = false;
  document.body.classList.remove('busy');
  dlg.close();
  dlg.remove();
  if (msg) toast(...[msg].flat());
}
async function importAll(files, progress) {
  const ok = [], bad = [];
  for (const [i, f] of files.entries()) {
    progress(`Bild ${i + 1} von ${files.length} wird eingelesen …`);
    try { ok.push(await store.importImage(f)); } catch (e) { if (e.name === 'QuotaExceededError') throw new Error('Der Browser-Speicher ist voll.'); bad.push(f.name); }
  }
  return { recs: ok, unread: bad.length ? `Nicht lesbar: ${bad.join(', ')}. Bitte JPG, PNG oder WebP verwenden.` : '' };
}
const addPhotos = (slot, all) => all.length && exclusive(async progress => {
  const photos = all.filter(isPhoto), files = photos.slice(0, 4);
  if (!files.length) return ['Das ist kein Bild.', 'error'];
  const c = cal(), p = cur, pg = c.pages[p], { recs, unread } = await importAll(files, progress);
  if (!recs.length) return [unread, 'error'];
  // Erstes Bild in den gewählten Rahmen, weitere in freie Rahmen; bei Bedarf Bildanzahl erhöhen.
  const places = [slot];
  for (let i = 0; i < pg.count && places.length < recs.length; i++) if (i !== slot && !pg.slots[i]) places.push(i);
  let n = pg.count;
  while (places.length < recs.length && n < 4) places.push(n++);
  recs.slice(0, places.length).forEach((r, i) => { pg.slots[places[i]] = { ...store.newImageUse(r.id), text: pg.slots[places[i]]?.text || '' }; });
  if (n !== pg.count) { pg.count = n; if (c === cal()) autoTemplate(p); }
  changed(true);
  drawPanel();
  const rest = photos.length - files.length + recs.length - places.length;
  if (unread) return [unread, 'error'];
  return rest > 0 ? `Auf ein Blatt passen höchstens 4 Bilder, ${rest} wurde(n) ausgelassen.` : undefined;
});
async function chooseFor(slot) { addPhotos(slot, await pickFiles(PHOTO, true)); }

function editImage(i) {
  const pg = page(), use = pg.slots[i], meta = use && ctx.meta(use.id);
  if (!meta) { chooseFor(i); return; }
  const L = layoutOf(pg, st.templates), slot = L.slots[i];
  openImageEditor({ use, meta, url: ctx.href(use.id), slot, box: slotBox(slot, pageGeometry(view(), cur).area, L.gap), onSave: u => { pg.slots[i] = u; changed(); drawPanel(); } });
}
function editCollage() {
  const v = view(), G = pageGeometry(v, cur), pg = page();
  openCollage({
    title: `Collage – ${pageName(cur)}`, page: { slots: pg.slots }, layout: layoutOf(pg, st.templates), area: G.area, bg: G.D.bg, ctx, custom: st.templates,
    onSave: r => { pg.layout = r.layout; pg.slots = r.slots; changed(); drawPanel(); },
    onTemplate: (name, L) => { st.templates.push(normTemplate({ ...L, name })); save(); drawPanel(); },
  });
}
let exactIdx = -1;
function suggest() {
  const pg = page(), a = pageAspects(cur).map(x => x || 1.4), { area } = pageGeometry(view(), cur), list = exactLayouts(a, area.w / 10, area.h / 10);
  exactIdx = (exactIdx + 1) % list.length;
  pg.layout = normLayout(list[exactIdx]);
  pg.slots.slice(0, pg.count).forEach(s => s && Object.assign(s, { fit: 'cover', scale: 1, dx: 0, dy: 0 }));
  changed();
  drawPanel();
}

function distributeDialog() {
  let files = [], replace = false, cover = false;
  const info = h('p', { class: 'hint' }, 'Noch keine Fotos ausgewählt.');
  const targets = () => { const c = cal(); return c.pages.map((p, i) => i).filter(i => (i > 0 || (cover && c.cover)) && (replace || !c.pages[i].slots.slice(0, c.pages[i].count).some(Boolean))); };
  const upd = () => {
    const t = targets().length;
    info.textContent = !files.length ? 'Noch keine Fotos ausgewählt.' : `${files.length} Foto(s) auf ${Math.min(t, files.length)} Blätter.` + (files.length > t * 4 ? ` Nur die ersten ${t * 4} passen.` : '');
  };
  const tick = (label, fn) => h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: e => { fn(e.target.checked); upd(); } }), label);
  modal({
    title: 'Fotos auf den Kalender verteilen', cls: 'small',
    body: h('div', { class: 'pane' }, h('p', {}, 'Die Fotos werden nach Dateiname sortiert und auf die Monate verteilt. Für jedes Blatt wird eine passende, abwechslungsreiche Anordnung gewählt.'),
      h('button', { onclick: async () => { const f = (await pickFiles(PHOTO, true)).filter(isPhoto); if (f.length) files = f.sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })); upd(); } }, 'Fotos auswählen …'), info,
      tick('Auch Monate neu belegen, die schon Bilder haben', v => { replace = v; }), tick('Deckblatt einbeziehen', v => { cover = v; })),
    buttons: [{ label: 'Abbrechen' }, {
      label: 'Verteilen', cls: 'primary', action: () => {
        const t = targets();
        if (!files.length || !t.length) { toast(files.length ? 'Alle Monate haben schon Bilder.' : 'Bitte zuerst Fotos auswählen.', 'error'); return false; }
        distribute(files.slice(0, t.length * 4), t);
      },
    }],
  });
}
const distribute = (files, targets) => exclusive(async progress => {
  const c = cal(), { recs, unread } = await importAll(files, progress);
  if (!recs.length) return [unread, 'error'];
  const pages = targets.slice(0, recs.length), base = Math.floor(recs.length / pages.length);
  const counts = pages.map(() => base);
  for (let i = 0, rest = recs.length - base * pages.length; i < rest; i++) counts[Math.floor(i * pages.length / rest)]++;
  let k = 0;
  pages.forEach((p, i) => {
    const pg = c.pages[p];
    pg.count = counts[i];
    pg.slots = [0, 1, 2, 3].map(j => (j < counts[i] ? store.newImageUse(recs[k++].id) : null));
    if (c === cal()) autoTemplate(p); else { pg.layout = null; pg.tpl = templatesFor(pg.count)[0].id; }
  });
  refresh();
  save();
  return [`${recs.length} Fotos verteilt. ${unread}`.trim(), unread ? 'error' : ''];
});

// ---------- Ganze Blätter ----------
function swapPages(a, b) {
  const p = cal().pages;
  [p[a], p[b]] = [p[b], p[a]];
  [p[a].foot, p[b].foot] = [p[b].foot, p[a].foot]; // der untere Titel gehört zum Deckblatt
  changed(true);
  drawPanel();
  toast(`${pageName(a)} und ${pageName(b)} getauscht`);
}
function clearPage() {
  const pg = page();
  Object.assign(pg, { slots: [null, null, null, null], caption: '', title: '', layout: null });
  changed();
  drawPanel();
  toast('Blatt geleert. Mit „Rückgängig“ (Strg+Z) kommt alles zurück.');
}

// ---------- Seitenleiste ----------
export function miniLayout(L, asp) {
  const W = 100, H = 100 / asp;
  const boxes = L.slots.map((s, i) => ({ s, i })).sort((a, b) => a.s.z - b.s.z || a.i - b.i).map(({ s }) => {
    const w = s.w * W - 2, k = s.h * H - 2, t = `transform="translate(${(s.x + s.w / 2) * W} ${(s.y + s.h / 2) * H}) rotate(${s.r})"`;
    const framed = ['white', 'polaroid', 'tape'].includes(s.frame), st = `fill="${framed ? '#fff' : '#8fb0c4'}" stroke="#4d7188" stroke-width="1.2"`;
    if (s.shape !== 'rect') { const [a, b] = shapeSize(s.shape, w, k); return `<path ${t} d="${shapePath(s.shape, a, b)}" ${st}/>`; }
    const b = s.frame === 'polaroid' ? .16 : .06, m = Math.min(w, k);
    return `<g ${t}><rect x="${-w / 2}" y="${-k / 2}" width="${w}" height="${k}" rx="${Math.min(s.rad, 8)}" ${st}/>${framed ? `<rect x="${-w / 2 + m * .06}" y="${-k / 2 + m * .06}" width="${w - m * .12}" height="${k - m * (.06 + b)}" fill="#8fb0c4"/>` : ''}</g>`;
  }).join('');
  return `<svg viewBox="-3 -3 ${W + 6} ${H + 6}">${boxes}</svg>`;
}
const field = (label, value, set, attrs = {}) => h('label', { class: 'field' }, label, h('input', { type: 'text', value, ...attrs, oninput: e => { set(e.target.value); changed(); } }));

function drawPanel() {
  const pg = page(), c = cal(), L = layoutOf(pg, st.templates), asp = areaAspect(cur), panel = $('panel'), top = panel.scrollTop;
  const rows = Array.from({ length: pg.count }, (_, i) => {
    const use = pg.slots[i], meta = use && ctx.meta(use.id);
    return h('li', {}, meta ? h('img', { src: ctx.href(use.id), alt: '' }) : h('span', { class: 'noimg' }, i + 1),
      meta ? h('span', { class: 'row tight' }, h('button', { onclick: () => editImage(i) }, 'Bearbeiten'), h('button', { onclick: () => chooseFor(i), title: 'Anderes Bild wählen' }, 'Ersetzen'),
        pg.count > 1 && h('button', { class: 'icon', title: 'Mit dem nächsten Bild tauschen', 'aria-label': `Bild ${i + 1} mit dem nächsten tauschen`, onclick: () => { const j = (i + 1) % pg.count; [pg.slots[i], pg.slots[j]] = [pg.slots[j], pg.slots[i]]; changed(); drawPanel(); } }, '⇅'),
        h('button', { class: 'icon', title: 'Bild entfernen', 'aria-label': `Bild ${i + 1} entfernen`, onclick: () => { pg.slots[i] = null; changed(); drawPanel(); } }, '✕'))
        : h('button', { onclick: () => chooseFor(i) }, 'Bild wählen …'));
  });
  panel.replaceChildren(
    h('section', {}, h('h3', {}, 'Bilder'),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Anzahl Bilder' }, [1, 2, 3, 4].map(n => h('button', { 'aria-pressed': String(n === pg.count), onclick: () => { setCount(cur, n); changed(); drawPanel(); } }, n))),
      h('ul', { class: 'imgs' }, rows)),
    h('section', {}, h('h3', {}, 'Anordnung'),
      h('button', { class: 'primary block', onclick: editCollage }, 'Collage frei gestalten …'),
      h('div', { class: 'row' }, h('button', { onclick: suggest, title: 'Anordnung ohne Beschnitt, passend zu deinen Bildern' }, '✨ Passgenau'), h('button', { onclick: () => { autoTemplate(cur, true); changed(); drawPanel(); }, title: 'Anderes passendes Template' }, '🎲 Anderes Template')),
      h('div', { class: 'gallery' }, templatesFor(pg.count, st.templates, isKid(cur)).map(t => h('button', {
        class: 'tpl', title: t.name, 'aria-label': 'Template ' + t.name, 'aria-pressed': String(!pg.layout && L.id === t.id), onclick: () => { pg.tpl = t.id; pg.layout = null; changed(); drawPanel(); },
      }, h('span', { html: miniLayout(t, asp) }), h('small', {}, t.name))))),
    h('section', {}, h('h3', {}, 'Texte'),
      field(cur ? 'Überschrift' : 'Titel oben', pg.title, v => { pg.title = v; }, { 'data-f': 'title', placeholder: cur ? MONTHS[cur - 1] : 'z. B. Familie Muster', maxlength: 60 }),
      h('label', { class: 'field' }, 'Bildunterschrift (mehrzeilig möglich)', h('textarea', { rows: 2, 'data-f': 'caption', maxlength: 500, value: pg.caption, oninput: e => { pg.caption = e.target.value; changed(); } })),
      cur === 0 ? field('Titel unten ({jahr} = Jahreszahl)', pg.foot, v => { pg.foot = v; }, { 'data-f': 'foot', placeholder: 'Kalender {jahr}', maxlength: 60 }) : ''),
    h('section', {}, h('h3', {}, 'Design dieses Blatts'),
      select([['', `Wie Kalender (${getDesign(c.design).name})`], ...designGroups()], pg.design || '', v => { pg.design = v || null; changed(); drawPanel(); }, { 'aria-label': 'Design dieses Blatts' })),
    h('section', {}, h('h3', {}, 'Ganzes Blatt'),
      h('div', { class: 'row' }, select([['', 'Tauschen mit …'], ...c.pages.map((_, i) => [i, pageName(i)]).filter(([i]) => i !== cur && (i || c.cover))], '', v => { if (v !== '') swapPages(cur, +v); }, { 'aria-label': 'Bilder und Texte mit einem anderen Blatt tauschen' }), h('button', { onclick: clearPage }, 'Leeren'))));
  panel.scrollTop = top;
}

// ---------- Direkt auf dem Blatt bearbeiten ----------
function editText(zone) {
  const kind = zone.dataset.edit, i = zone.dataset.i, pg = page(), use = pg.slots[i], sheet = zone.closest('.sheet'), { D, w, titleSize } = pageGeometry(view(), cur);
  const scale = sheet.getBoundingClientRect().width / w, big = { font: D.titleFont, weight: D.titleWeight, color: D.titleColor, size: titleSize * scale, bg: D.bg, max: 60 };
  const o = {
    title: { ...big, hint: cur ? MONTHS[cur - 1] : 'Titel' }, foot: { ...big, hint: 'Kalender {jahr}' },
    caption: { font: D.capFont, weight: 400, color: D.capColor, size: 44 * scale, bg: D.bg, max: 500, hint: 'Bildunterschrift' },
    photo: { font: getDesign('geburtstag').titleFont, weight: 400, color: '#222', size: 40 * scale, bg: '#fff', max: 60, hint: 'Text' },
  }[kind];
  const obj = kind === 'photo' ? use : pg, prop = kind === 'photo' ? 'text' : kind, before = obj[prop] || '';
  const multi = kind === 'caption', px = Math.max(o.size, matchMedia('(pointer: coarse)').matches ? 16 : 13); // unter 16 px zoomt iOS hinein
  const set = v => { obj[prop] = v; const p = $('panel').querySelector(`[data-f="${kind}"]`); if (p) p.value = v; changed(); };
  const inp = h(multi ? 'textarea' : 'input', { class: 'inline-edit', rows: multi && 1, type: !multi && 'text', maxlength: o.max, value: before, placeholder: o.hint, 'aria-label': zone.getAttribute('aria-label'), title: multi ? 'Enter: neue Zeile, Esc: verwerfen' : 'Enter: fertig, Esc: verwerfen' });
  Object.assign(inp.style, { fontFamily: o.font, fontWeight: o.weight, fontSize: px + 'px', color: o.color, background: o.bg });
  const place = () => {
    const z = sheet.querySelector(`[data-edit="${kind}"]${i === undefined ? '' : `[data-i="${i}"]`}`);
    if (!z) return;
    const r = z.getBoundingClientRect(), s = sheet.getBoundingClientRect(), width = Math.min(s.width - 8, Math.max(r.width, multi ? s.width * .5 : 160));
    inp.style.width = width + 'px';
    inp.style.left = clamp(r.left + r.width / 2 - s.left - width / 2, 4, s.width - width - 4) + 'px';
    if (multi) { inp.style.height = 'auto'; inp.style.height = inp.scrollHeight + 4 + 'px'; }
    inp.style.top = Math.max(0, r.top + r.height / 2 - s.top - inp.offsetHeight / 2) + 'px';
  };
  let done = false;
  const finish = back => {
    if (done) return;
    done = true;
    inp.remove();
    if (back) sheet.querySelector(`[data-edit="${kind}"]`)?.focus({ preventScroll: true });
  };
  inp.addEventListener('input', () => { set(inp.value); place(); });
  inp.addEventListener('blur', () => finish(false));
  inp.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); if (inp.value !== before) set(before); finish(true); }
    if (e.key === 'Enter' && (!multi || e.ctrlKey || e.metaKey)) { e.preventDefault(); finish(true); }
  });
  sheet.append(inp);
  place();
  inp.focus({ preventScroll: true });
  inp.select();
}

let dayType = 'birthday';
function editDay(zone) {
  const day = +zone.dataset.day, month = cur, y = cal().year, at = zone.getBoundingClientRect(), leap = month === 2 && day === 28 && daysInMonth(y, 2) === 28;
  const list = h('div', { class: 'pane' }), touched = () => changed(true);
  const mine = () => st.birthdays.filter(b => b.month === month && (b.day === day || (leap && b.day === 29)));
  const yearBox = a => h('input', { type: 'number', min: 1800, max: 2200, class: 'yr', placeholder: 'Jahr', 'aria-label': 'Jahr', ...a });
  const draw = () => list.replaceChildren(...mine().map(b => {
    const upd = (k, v) => { const n = normBirthday({ ...b, [k]: v }); if (!n) { toast('Der Name fehlt.', 'error'); draw(); return; } Object.assign(b, n); touched(); if (k === 'type') draw(); };
    return h('div', { class: 'entry' }, select(TYPES, b.type, v => upd('type', v), { 'aria-label': 'Art' }), h('input', { type: 'text', maxlength: 60, value: b.name, 'aria-label': 'Name', onchange: e => upd('name', e.target.value) }), yearBox({ value: b.year ?? '', onchange: e => upd('year', e.target.value) }),
      b.type === 'birthday' ? h('label', { class: 'check', title: 'Verstorben' }, h('input', { type: 'checkbox', checked: b.died, 'aria-label': 'Verstorben', onchange: e => upd('died', e.target.checked) }), '†') : h('span'),
      h('button', { class: 'icon', 'aria-label': `${b.name} löschen`, onclick: () => { st.birthdays = st.birthdays.filter(x => x !== b); touched(); draw(); name.focus(); } }, '✕'));
  }));
  const name = h('input', { type: 'text', maxlength: 60, placeholder: 'Neuer Eintrag: Name', 'aria-label': 'Name des neuen Eintrags' }), year = yearBox({ 'aria-label': 'Jahr des neuen Eintrags' });
  const add = () => {
    const b = normBirthday({ name: name.value, day, month, year: year.value || (dayType === 'once' ? y : null), type: dayType });
    if (!b) return false;
    st.birthdays.push(b);
    sortBirthdays(st.birthdays);
    name.value = year.value = '';
    touched();
    draw();
    return true;
  };
  const enter = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (add()) name.focus(); else m.close(); } };
  name.addEventListener('keydown', enter);
  year.addEventListener('keydown', enter);
  const days = dayMap(view()), date = isoDate(y, month, day), free = (days.get(date) || []).filter(i => i.kind === 'holiday' || i.kind === 'special').map(i => i.text);
  if (days.free.has(date)) free.push(days.free.get(date).name);
  draw();
  const m = modal({
    title: new Date(y, month - 1, day).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }), cls: 'day',
    body: h('div', { class: 'pane' },
      free.length ? h('div', { class: 'row' }, h('span', { class: 'hint' }, free.join(', ')), h('button', { onclick: () => { m.close(); holidaysDialog(); } }, 'Feiertage …')) : '',
      list,
      h('div', { class: 'entry new' }, select(TYPES, dayType, v => { dayType = v; name.focus(); }, { 'aria-label': 'Art des neuen Eintrags' }), name, year, h('button', { class: 'primary', onclick: () => { if (add()) name.focus(); else toast('Bitte einen Namen eingeben.', 'error'); } }, 'Hinzufügen')),
      cal().bdays ? '' : h('label', { class: 'check warn' }, h('input', { type: 'checkbox', onchange: e => { cal().bdays = e.target.checked; touched(); drawBar(); } }), 'Ereignisse sind in diesem Kalender ausgeblendet – anzeigen')),
    buttons: [{ label: 'Alle Ereignisse …', cls: 'left', action: () => { setTimeout(birthdaysDialog); } }, { label: 'Fertig', cls: 'primary' }],
    onclose: () => add(), // auch noch nicht hinzugefügten Text übernehmen
  });
  m.dlg.addEventListener('keydown', e => { if (e.key === 'Escape') name.value = ''; });
  m.dlg.addEventListener('pointerdown', e => { const r = m.dlg.getBoundingClientRect(); if (e.target === m.dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) m.close(); });
  if (innerWidth > 700) { // direkt am angeklickten Tag aufklappen, darüber wenn unten kein Platz ist
    const r = m.dlg.getBoundingClientRect(), below = at.bottom + 6 + r.height <= innerHeight - 8;
    Object.assign(m.dlg.style, { margin: 0, left: clamp(at.left, 8, innerWidth - r.width - 8) + 'px', top: clamp(below ? at.bottom + 6 : at.top - r.height - 6, 8, Math.max(8, innerHeight - r.height - 8)) + 'px' });
  }
  name.focus();
}
const editZone = z => (z.dataset.edit === 'day' ? editDay(z) : editText(z));

// ---------- Design-Galerie ----------
const designGroups = () => [[false, 'Allgemein'], [true, 'Für Kinder']].map(([kid, name]) => [DESIGNS.filter(d => !!d.kid === kid).map(d => [d.id, d.name]), name]);
function designsDialog() {
  const v = view(), days = dayMap(v), p = cur || 1;
  const gallery = kid => h('div', { class: 'gallery big' }, DESIGNS.filter(d => !!d.kid === kid).map(d => {
      const sheets = renderPage({ ...v, design: d.id, pages: v.pages.map(x => ({ ...x, design: null })) }, p, ctx, { prefix: 'g' + d.id, days });
      return h('button', { class: 'tpl design', 'aria-pressed': String(d.id === cal().design), onclick: () => { cal().design = d.id; refresh(); save(); m.close(); } }, h('span', { html: sheets.join('') }), h('strong', {}, d.name));
  }));
  const part = (name, kid) => h('section', {}, h('h3', {}, name), gallery(kid));
  const parts = [part('Allgemein', false), part('Für Kinder', true)];
  const m = modal({
    title: 'Design wählen', cls: 'wide',
    body: h('div', {}, isKid(p) ? parts.reverse() : parts),
    buttons: [{ label: 'Schließen' }],
  });
}

// ---------- Geburtstage und andere Ereignisse ----------
function birthdaysDialog() {
  const body = h('tbody'), empty = h('p', { class: 'hint' }, 'Noch keine Einträge. Importiere eine Datei oder lege Einträge von Hand an.');
  const touched = () => { changed(true); };
  const row = b => {
    const upd = (k, v) => {
      const n = normBirthday({ ...b, [k]: v });
      if (!n) { toast('Das ergibt kein gültiges Datum oder der Name fehlt.', 'error'); draw(); return; }
      Object.assign(b, n);
      touched();
      if (k === 'type') draw();
    };
    const inp = (k, a) => h('input', { value: b[k] ?? '', onchange: e => upd(k, e.target.value), ...a });
    return h('tr', {}, h('td', {}, inp('name', { type: 'text', maxlength: 60, 'aria-label': 'Name' })), h('td', {}, inp('day', { type: 'number', min: 1, max: 31, 'aria-label': 'Tag' })), h('td', {}, inp('month', { type: 'number', min: 1, max: 12, 'aria-label': 'Monat' })),
      h('td', {}, inp('year', { type: 'number', min: 1800, max: 2200, class: 'yr', 'aria-label': 'Jahr' })), h('td', {}, select(TYPES, b.type, v => upd('type', v), { 'aria-label': 'Art' })),
      h('td', {}, b.type === 'birthday' ? h('input', { type: 'checkbox', checked: b.died, 'aria-label': 'Verstorben', title: 'Verstorben', onchange: e => upd('died', e.target.checked) }) : ''),
      h('td', {}, h('button', { class: 'icon', 'aria-label': `${b.name} löschen`, onclick: () => { st.birthdays = st.birthdays.filter(x => x !== b); touched(); draw(); } }, '✕')));
  };
  const draw = () => { sortBirthdays(st.birthdays); body.replaceChildren(...st.birthdays.map(row)); empty.hidden = st.birthdays.length > 0; };
  let newType = 'birthday';
  const n = { name: h('input', { type: 'text', placeholder: 'Name', maxlength: 60, 'aria-label': 'Neuer Name' }), date: h('input', { type: 'text', placeholder: 'TT.MM.JJJJ', 'aria-label': 'Datum' }) };
  const add = () => {
    const date = parseDate(n.date.value), b = normBirthday({ ...date, year: date?.year || (newType === 'once' ? cal().year : null), name: n.name.value, type: newType });
    if (!b) { toast('Bitte Name und Datum (TT.MM. oder TT.MM.JJJJ) angeben.', 'error'); return; }
    st.birthdays.push(b);
    n.name.value = n.date.value = '';
    n.name.focus();
    touched();
    draw();
  };
  n.date.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  draw();
  modal({
    title: 'Geburtstage und Ereignisse', cls: 'mid',
    body: h('div', { class: 'pane' },
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => importBirthdays(draw) }, 'Importieren …'), h('button', { onclick: () => download(new Blob([toCsv(st.birthdays)], { type: 'text/csv' }), 'Ereignisse.csv') }, 'Als CSV exportieren'), h('button', { title: 'Für Google Kalender, Outlook oder Apple Kalender', onclick: () => download(new Blob([toIcs(st.birthdays)], { type: 'text/calendar' }), 'Ereignisse.ics') }, 'Als Kalenderdatei (.ics)'),
        h('label', { class: 'inline' }, 'Anzeige im Kalender', select([['year', 'Name *Jahrgang'], ['age', 'Name (Alter)'], ['both', 'Name *Jahrgang (Alter)'], ['none', 'nur Name']], st.options.birthYear, v => { st.options.birthYear = v; touched(); }))),
      h('p', { class: 'hint' }, 'Import: Word-Kalenderblätter (.docx), CSV oder Text (Name;Datum, auf Wunsch mit Spalte „Art“), Kontakte (.vcf), Kalender (.ics) aus Google, Outlook oder Apple, JSON. Mehrere Dateien gleichzeitig sind möglich.'),
      h('div', { class: 'row' }, select(TYPES, newType, v => { newType = v; }, { 'aria-label': 'Art des neuen Eintrags' }), n.name, n.date, h('button', { onclick: add }, 'Hinzufügen')),
      h('p', { class: 'hint' }, 'Das Jahr ist das Jahr des Ereignisses (Geburt, Tod, Hochzeit …); daraus wird gezählt. Ein einmaliger Termin erscheint nur in seinem Jahr. Runde Hochzeitstage heißen von selbst Silberhochzeit, Goldene Hochzeit usw.'), empty,
      h('div', { class: 'scroll' }, h('table', { class: 'data' }, h('thead', {}, h('tr', {}, ['Name', 'Tag', 'Monat', 'Jahr', 'Art', '†', ''].map(t => h('th', {}, t)))), body))),
    buttons: [{ label: 'Alle löschen', cls: 'left danger', action: () => { ask('Alle Einträge löschen?', `${st.birthdays.length} Einträge werden unwiderruflich gelöscht.`, 'Löschen', true).then(y => { if (y) { st.birthdays = []; touched(); draw(); } }); return false; } }, { label: 'Fertig', cls: 'primary' }],
  });
}
async function importBirthdays(done) {
  const files = await pickFiles('.docx,.csv,.txt,.tsv,.vcf,.ics,.json', true);
  if (!files.length) return;
  let found = [];
  const bad = [];
  for (const f of files) try { found.push(...await parseFile(f)); } catch (e) { bad.push(`${f.name}: ${e.message}`); }
  found = mergeBirthdays([], found).list;
  if (!found.length) { toast(bad[0] || 'Keine Ereignisse gefunden.', 'error'); return; }
  const on = new Set(found);
  modal({
    title: `${found.length} Einträge gefunden`, cls: 'mid',
    body: h('div', { class: 'pane' }, bad.length ? h('p', { class: 'warn' }, 'Nicht gelesen: ' + bad.join('; ')) : '', h('p', { class: 'hint' }, 'Abwählen, was nicht übernommen werden soll. Vorhandene Einträge werden nicht verdoppelt.'),
      h('ul', { class: 'pick' }, found.map(b => h('li', {}, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: true, onchange: e => (e.target.checked ? on.add(b) : on.delete(b)) }), `${fmtDay(b)} ${b.name}${b.died ? ' †' : ''}${b.year ? (b.type === 'birthday' ? ' *' : ' ') + b.year : ''}`, b.type !== 'birthday' ? h('small', {}, ' ' + typeLabel(b.type)) : !b.year ? h('small', {}, ' ohne Jahrgang') : ''))))),
    buttons: [{ label: 'Abbrechen' }, { label: 'Übernehmen', cls: 'primary', action: () => { const r = mergeBirthdays(st.birthdays, [...on]); st.birthdays = r.list; cal().bdays = true; changed(true); drawBar(); done(); toast(`${r.added} neu, ${r.updated} ergänzt`); } }],
  });
}

// ---------- Feiertage ----------
function holidaysDialog() {
  const list = h('ul', { class: 'plain' }), src = h('p', { class: 'hint' }), fer = h('ul', { class: 'plain' }), fsrc = h('p', { class: 'hint' }), land = cal().land;
  const de = d => d.split('-').reverse().join('.');
  const draw = () => {
    const d = st.holidays[hkey()], s = st.school[hkey()];
    fsrc.textContent = !cal().ferien ? 'Schulferien sind für diesen Kalender ausgeschaltet.' : s ? `Quelle: ${s.source}. Ohne Gewähr, bewegliche Ferientage der einzelnen Schulen fehlen.` : 'Noch nicht geladen oder noch nicht veröffentlicht.';
    fer.replaceChildren(...(cal().ferien && s ? s.list : []).map(x => h('li', {}, `${de(x.start)}${x.end === x.start ? '' : ' – ' + de(x.end)}  ${x.name}`)));
    src.textContent = d ? (d.online ? `Quelle: ${d.source}` : 'Online-Abruf war nicht möglich, die Termine sind berechnet.') : 'Noch nicht geladen.';
    list.replaceChildren(...(d?.days || []).map(x => h('li', {}, de(x.date) + '  ' + x.name)));
  };
  const tick = (label, get, set) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: get, onchange: e => { set(e.target.checked); changed(true); } }), label);
  const o = st.options;
  draw();
  modal({
    title: `Feiertage und Ferien ${landName(land)} ${cal().year}`, cls: 'mid',
    body: h('div', { class: 'pane cols2' }, h('div', {}, h('h3', {}, 'Feiertage'), src, list, h('h3', {}, 'Schulferien'), fsrc, fer, h('button', { onclick: async e => { const b = e.target; b.disabled = true; await loadHolidays(true); draw(); b.disabled = false; } }, 'Neu laden')),
      h('div', {}, PARTIAL[land] ? [h('h3', {}, 'Nur in Teilen des Landes'), PARTIAL[land].map(([k, , l]) => tick(l, o[k], v => { o[k] = v; }))] : '',
        h('h3', {}, 'Besondere Tage'), SPECIALS.map(([k, l]) => tick(l, o.special[k], v => { o.special[k] = v; })))),
    buttons: [{ label: 'Fertig', cls: 'primary' }],
  });
}

// ---------- Templates ----------
function templatesDialog() {
  let count = page().count;
  const host = h('div', { class: 'gallery big' }), seg = h('div', { class: 'seg' });
  const area = () => pageGeometry(view(), 1).area;
  const edit = (t, isNew) => openCollage({
    title: isNew ? 'Neues Template' : `Template „${t.name}“`, page: null, layout: t, area: area(), ctx, custom: st.templates, askName: isNew ? t.name : undefined,
    onSave: r => {
      const n = normTemplate({ ...r.layout, name: r.name || t.name, id: isNew ? 'u-' + uid() : t.id }), i = st.templates.findIndex(x => x.id === n.id);
      if (i >= 0) st.templates[i] = n; else st.templates.push(n);
      changed(true); drawPanel(); draw();
    },
  });
  const remove = async t => {
    if (!await ask('Template löschen?', `„${t.name}“ wird gelöscht. Blätter, die es verwenden, behalten ihre Anordnung.`, 'Löschen', true)) return;
    for (const c of Object.values(st.calendars)) for (const p of c.pages) if (p.tpl === t.id && !p.layout && p.count === t.count) p.layout = normLayout(t);
    st.templates = st.templates.filter(x => x !== t);
    changed(true); drawPanel(); draw();
  };
  const draw = () => {
    const a = area(), asp = a.w / a.h;
    seg.replaceChildren(...[1, 2, 3, 4].map(n => h('button', { 'aria-pressed': String(n === count), onclick: () => { count = n; draw(); } }, `${n} Bild${n > 1 ? 'er' : ''}`)));
    host.replaceChildren(...templatesFor(count, st.templates).map(t => h('div', { class: 'card' }, h('span', { html: miniLayout(t, asp) }), h('strong', {}, t.name), h('small', {}, t.builtin ? 'Vorlage' : 'Eigenes Template'),
      h('div', { class: 'row tight' }, t.builtin ? h('button', { onclick: () => edit({ ...clone(t), name: t.name + ' (angepasst)' }, true) }, 'Kopieren und anpassen') : [
        h('button', { onclick: () => edit(t, false) }, 'Bearbeiten'), h('button', { onclick: async () => { const n = await askText('Umbenennen', 'Name', t.name); if (n) { t.name = n; save(); drawPanel(); draw(); } } }, 'Umbenennen'),
        h('button', { onclick: () => { st.templates.push(normTemplate({ ...clone(t), id: null, name: t.name + ' (Kopie)' })); save(); drawPanel(); draw(); } }, 'Duplizieren'), h('button', { class: 'danger', onclick: () => remove(t) }, 'Löschen')]))));
  };
  draw();
  modal({
    title: 'Templates verwalten', cls: 'wide',
    body: h('div', { class: 'pane' }, h('div', { class: 'row' }, seg, h('button', { class: 'primary', onclick: () => edit({ ...clone(BUILTIN.find(t => t.count === count && !t.slots.some(s => s.r))), name: 'Mein Template' }, true) }, 'Neues Template'), h('span', { class: 'spacer' }),
      h('button', { onclick: async () => {
        const [f] = await pickFiles('.json');
        if (!f) return;
        try {
          const l = JSON.parse(await f.text()), ts = (Array.isArray(l) ? l : l.templates || []).map(t => normTemplate({ ...t, id: null })).filter(Boolean);
          if (!ts.length) throw new Error('Keine Templates gefunden.');
          st.templates.push(...ts); count = ts[0].count; save(); drawPanel(); draw(); toast(`${ts.length} Template(s) importiert`);
        } catch (e) { toast('Import fehlgeschlagen: ' + e.message, 'error'); }
      } }, 'Importieren'),
      h('button', { onclick: () => (st.templates.length ? download(new Blob([JSON.stringify({ templates: st.templates }, null, 1)], { type: 'application/json' }), 'Kalender-Templates.json') : toast('Noch keine eigenen Templates vorhanden.')) }, 'Exportieren')), host),
    buttons: [{ label: 'Fertig', cls: 'primary' }],
  });
}

// ---------- Daten ----------
function dataDialog() {
  modal({
    title: 'Daten sichern und laden', cls: 'small',
    body: h('div', { class: 'pane' }, h('p', {}, 'Alles liegt nur in diesem Browser. Lege regelmäßig eine Sicherung an: Wer Browserdaten löscht, löscht auch den Kalender.'),
      h('button', { class: 'primary block', onclick: () => exclusive(async progress => { progress('Sicherung wird erstellt …'); download(await makeBackup(st), `Kalender-Sicherung-${isoDate(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate())}.zip`); st.backupAt = Date.now(); save(); drawDue(); return 'Sicherung erstellt'; }) }, 'Sicherung exportieren (ZIP mit Bildern)'),
      h('button', { class: 'block', onclick: async () => {
        const [f] = await pickFiles('.zip,application/zip');
        if (!f || !await ask('Sicherung laden?', 'Der aktuelle Stand mit allen Jahren, Bildern, Ereignissen und Templates wird ersetzt.', 'Ersetzen', true)) return;
        exclusive(async progress => {
          const r = await readBackup(f, (i, n) => progress(`Bild ${i} von ${n} wird geladen …`));
          st = r.state;
          st.backupAt = Date.now();
          cur = 1;
          record(true);
          drawDue();
          await store.saveState(st);
          await collect();
          refresh();
          loadHolidays();
          return [`Sicherung geladen (${r.images} Bilder${r.missing ? `, ${r.missing} fehlen oder sind beschädigt` : ''})`, r.missing ? 'error' : ''];
        });
      } }, 'Sicherung importieren …')),
    buttons: [{ label: 'Schließen' }],
  });
}
async function collect() { const u = store.usedImages(st); await store.dropImages(store.allImageIds().filter(i => !u.has(i))); }

// Erinnerung, wenn seit zwei Wochen nicht gesichert wurde
const DUE = 14 * 864e5;
const isDue = () => hasContent() && st.backupAt > 0 && Date.now() - st.backupAt > DUE;
function drawDue() {
  $('bData').classList.toggle('due', isDue());
  $('bData').title = isDue() ? 'Seit über zwei Wochen nicht gesichert' : '';
}

// ---------- Drucken / PDF ----------
// Fotos, die in ihrer Größe auf dem Papier unscharf wirken könnten
function lowRes(pages, limit = 120) {
  const v = view();
  return pages.flatMap(p => {
    const pg = v.pages[p], L = layoutOf(pg, st.templates), { area } = pageGeometry(v, p);
    return pg.slots.slice(0, pg.count).flatMap((s, i) => {
      const meta = s && ctx.meta(s.id);
      if (!meta) return [];
      const b = slotBox(L.slots[i], area, L.gap), dpi = Math.round(254 / placeImage(s, meta, b.iw, b.ih).k);
      return dpi < limit ? [`${pageName(p)}${pg.count > 1 ? ` Bild ${i + 1}` : ''} (${dpi} dpi)`] : [];
    });
  });
}
function printDialog() {
  let scope = 'all', dpi = '300', stop = false, running = false;
  const pages = () => (scope === 'one' ? [cur] : [...(cal().cover ? [0] : []), 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const bar = h('progress', { max: 1, value: 0, hidden: true });
  const radio = (v, label) => h('label', { class: 'check' }, h('input', { type: 'radio', name: 'scope', checked: scope === v, onchange: () => { scope = v; } }), label);
  const empty = cal().pages.flatMap((p, i) => ((i || cal().cover) && p.slots.slice(0, p.count).some(s => !s) ? [pageName(i)] : []));
  const coarse = lowRes(cal().pages.map((_, i) => i).filter(i => i || cal().cover));
  const m = modal({
    title: 'Drucken oder als PDF speichern', cls: 'small',
    body: h('div', { class: 'pane' }, radio('all', `Ganzer Kalender ${cal().year}`), radio('one', `Nur dieses Blatt (${pageName(cur)})`),
      empty.length ? h('p', { class: 'warn' }, `Freie Bildplätze bleiben leer: ${empty.join(', ')}`) : '',
      coarse.length ? h('p', { class: 'warn' }, `Geringe Auflösung, im Druck eventuell unscharf: ${coarse.join(', ')}. Kleiner anordnen oder ein größeres Foto verwenden.`) : '',
      h('label', { class: 'field' }, 'Auflösung der PDF-Datei', select([['300', '300 dpi (Druckqualität)'], ['200', '200 dpi (kleinere Datei)'], ['120', '120 dpi (zum Verschicken)']], dpi, v => { dpi = v; })), bar,
      h('p', { class: 'hint' }, 'Im Druckdialog Papier A4, Skalierung 100 % und Ränder „Keine“ einstellen.')),
    buttons: [
      { label: 'Drucken …', action: () => { printPages(view(), pages()).catch(e => toast('Drucken fehlgeschlagen: ' + e.message, 'error')); return false; } },
      { label: 'PDF herunterladen', cls: 'primary', action: () => {
        if (running) return false;
        running = true;
        bar.hidden = false;
        const v = clone(view()), list = pages();
        makePdf(v, list, +dpi, (i, n) => { bar.value = i / n; }, () => stop)
          .then(b => { if (b) { download(b, fileName(v, list) + '.pdf'); toast('PDF erstellt'); } })
          .catch(e => { console.error(e); toast('PDF fehlgeschlagen: ' + (e.message || e), 'error'); })
          .finally(() => { running = false; bar.hidden = true; });
        return false;
      } }],
    onclose: () => { stop = true; },
  });
  return m;
}

// ---------- Start ----------
function wire() {
  $('year').addEventListener('change', e => setYear(e.target.value));
  $('yearDown').addEventListener('click', () => setYear(cal().year - 1));
  $('yearUp').addEventListener('click', () => setYear(cal().year + 1));
  $('holStatus').addEventListener('click', holidaysDialog);
  for (const [id, fn] of Object.entries({ bPhotos: distributeDialog, bBirthdays: birthdaysDialog, bTemplates: templatesDialog, bData: dataDialog, bPrint: printDialog })) $(id).addEventListener('click', fn);
  $('bUndo').addEventListener('click', () => travel(-1));
  $('bRedo').addEventListener('click', () => travel(1));
  $('hPhotos').addEventListener('click', distributeDialog);
  $('hEvents').addEventListener('click', birthdaysDialog);
  $('showEvents').addEventListener('click', () => { cal().bdays = true; changed(true); drawBar(); });
  $('hLoad').addEventListener('click', dataDialog);
  $('prev').addEventListener('click', () => goto(cur - 1));
  $('next').addEventListener('click', () => goto(cur + 1));
  const sheets = $('sheets');
  sheets.addEventListener('keydown', e => { const z = (e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-edit]'); if (z) { e.preventDefault(); editZone(z); } });
  sheets.addEventListener('click', e => { const z = e.target.closest('[data-edit]'), g = e.target.closest('[data-slot]'); if (z) editZone(z); else if (g) editImage(+g.dataset.slot); });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); if (!document.querySelector('dialog[open]')) printDialog(); return; }
    // In Textfeldern gilt das eigene Rückgängig des Browsers
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[zy]$/i.test(e.key) && !e.target.matches('input[type=text],input[type=number],textarea') && !document.querySelector('dialog[open]')) { e.preventDefault(); travel(e.key.toLowerCase() === 'y' || e.shiftKey ? 1 : -1); return; }
    if (document.querySelector('dialog[open]') || e.target.matches('input,select,textarea') || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'PageDown') { e.preventDefault(); goto(cur + 1); }
    if (e.key === 'PageUp') { e.preventDefault(); goto(cur - 1); }
  });
  // Dateien ablegen: auf einen Rahmen oder irgendwo aufs Blatt. Außerhalb nur das Öffnen im Browser verhindern.
  const over = e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); for (const g of sheets.querySelectorAll('.drop')) g.classList.remove('drop'); e.target.closest?.('[data-slot]')?.classList.add('drop'); } };
  addEventListener('dragover', over);
  addEventListener('drop', e => {
    if (!e.dataTransfer?.files.length) return;
    e.preventDefault();
    for (const g of sheets.querySelectorAll('.drop')) g.classList.remove('drop');
    if (document.querySelector('dialog[open]') || !e.target.closest?.('#sheets')) return;
    const g = e.target.closest('[data-slot]'), pg = page(), free = pg.slots.slice(0, pg.count).findIndex(s => !s);
    addPhotos(g ? +g.dataset.slot : Math.max(0, free), [...e.dataTransfer.files]);
  });
  addEventListener('online', () => loadHolidays());
}

// Nur ein Tab darf schreiben, sonst überschreiben sich zwei Tabs gegenseitig den Stand.
function soleTab() {
  if (!navigator.locks) return Promise.resolve();
  return new Promise(res => {
    const hold = () => { res(); return new Promise(() => {}); };
    navigator.locks.request('kalender-app', { ifAvailable: true }, lock => {
      if (lock) return hold();
      $('sheets').replaceChildren(h('p', { class: 'warn' }, 'Die Kalender-App ist bereits in einem anderen Tab geöffnet. Bitte dort weiterarbeiten oder den anderen Tab schließen, dann geht es hier automatisch weiter.'));
      navigator.locks.request('kalender-app', () => { $('sheets').replaceChildren(); return hold(); });
    });
  });
}

async function start() {
  await soleTab();
  try {
    await store.openDb();
    await store.loadImages();
    st = store.normState(await store.loadState());
    await collect();
  } catch (e) {
    console.error(e);
    $('sheets').innerHTML = `<p class="warn">Der Browser-Speicher ist nicht verfügbar (${esc(e?.message || e)}). Bitte den privaten Modus verlassen oder einen anderen Browser verwenden.</p>`;
    return;
  }
  wire();
  if (!st.backupAt && hasContent()) { st.backupAt = Date.now(); save(); } // ab jetzt zählt die Frist bis zur ersten Erinnerung
  record(true);
  refresh();
  drawDue();
  if (isDue()) toast('Seit über zwei Wochen nicht gesichert. Unter „Sichern / Laden“ eine Sicherung anlegen.');
  loadHolidays();
  navigator.serviceWorker?.register('sw.js').catch(e => console.warn('Offline-Betrieb nicht verfügbar:', e.message));
  navigator.storage?.persist?.().catch(() => {});
}
start();
