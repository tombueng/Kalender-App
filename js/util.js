// Kleine Helfer ohne Abhängigkeiten.
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const WD_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const WD_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export const uid = () => crypto.getRandomValues(new Uint32Array(3)).reduce((s, n) => s + n.toString(36), '');
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const num = (v, def, a = -Infinity, b = Infinity) => {
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? clamp(n, a, b) : def;
};
export const pad2 = n => String(n).padStart(2, '0');
export const isoDate = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();           // m = 1..12
export const weekday = (y, m, d) => (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // Mo = 0
export const isLeap = y => daysInMonth(y, 2) === 29;
export function isoWeek(y, m, d) { // Woche des Donnerstags derselben Woche
  const t = new Date(Date.UTC(y, m - 1, d + 3 - weekday(y, m, d)));
  return 1 + Math.floor((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 6048e5);
}
export const clone = o => JSON.parse(JSON.stringify(o));

// XML-sicher: maskiert Sonderzeichen und entfernt in XML verbotene Steuerzeichen.
export const esc = s => String(s ?? '')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
  .replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// h('button', {class:'x', onclick:fn}, 'Text', kind)
export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'value') e.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'selected' || k === 'multiple') e[k] = !!v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false));
  return e;
}

export function select(options, value, onchange, attrs = {}) {
  const s = h('select', { ...attrs, onchange: e => onchange(e.target.value) },
    options.map(([v, label]) => (Array.isArray(v) ? h('optgroup', { label }, v.map(([k, t]) => h('option', { value: k }, t))) : h('option', { value: v }, label)))); // [[…], 'Name'] ergibt eine Gruppe
  s.value = String(value);
  return s;
}

export function debounce(fn, ms) {
  let t;
  const run = () => { clearTimeout(t); t = null; return fn(); };
  const d = () => { clearTimeout(t); t = setTimeout(run, ms); };
  d.flush = () => (t ? run() : undefined);
  return d;
}

let toastTimer;
export function toast(msg, kind = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show ' + kind;
  // In einem modalen Dialog läge der Hinweis sonst unter der Abdunkelung.
  const open = [...document.querySelectorAll('dialog[open]')].pop();
  (open || document.body).append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, kind === 'error' ? 7000 : 3500);
}

// guard(): darf der Dialog ohne Übernehmen geschlossen werden? (Rückfrage bei ungespeicherten Änderungen)
export function modal({ title, body, buttons = [], cls = '', onclose, guard }) {
  const dlg = h('dialog', { class: cls, 'aria-label': title });
  const close = v => { dlg.returnValue = v ?? ''; dlg.close(); };
  let asking = false;
  const dismiss = async () => {
    if (asking) return;
    asking = true;
    try { if (!guard || await guard()) close(); } finally { asking = false; }
  };
  // Chrome lässt „cancel“ nicht beliebig oft verhindern, daher Esc schon als Taste abfangen
  dlg.addEventListener('keydown', e => { if (guard && e.key === 'Escape') { e.preventDefault(); dismiss(); } });
  dlg.addEventListener('cancel', e => { if (guard && e.target === dlg) { e.preventDefault(); dismiss(); } });
  dlg.append(
    h('header', {}, h('h2', {}, title), h('button', { class: 'icon', 'aria-label': 'Schließen', onclick: dismiss }, '✕')),
    h('div', { class: 'dlg-body' }, body),
    buttons.length ? h('footer', {}, buttons.map(b => (b instanceof Node ? b :
      h('button', { class: b.cls || '', onclick: () => { if (b.dismiss) dismiss(); else if (!b.action || b.action() !== false) close(b.value); } }, b.label)))) : '');
  dlg.addEventListener('close', () => {
    const t = document.getElementById('toast');
    if (dlg.contains(t)) document.body.append(t);
    dlg.remove();
    onclose?.(dlg.returnValue);
  });
  document.body.append(dlg);
  dlg.showModal();
  return { dlg, close };
}

export const ask = (title, text, ok = 'OK', danger = false) => new Promise(res => modal({
  title, body: h('p', {}, text), cls: 'small',
  buttons: [{ label: 'Abbrechen' }, { label: ok, value: 'ok', cls: danger ? 'danger' : 'primary' }],
  onclose: v => res(v === 'ok'),
}));

export const askText = (title, label, value = '') => new Promise(res => {
  const inp = h('input', { type: 'text', value, maxlength: 60 });
  const m = modal({
    title, body: h('label', { class: 'field' }, label, inp), cls: 'small',
    buttons: [{ label: 'Abbrechen' }, { label: 'Speichern', value: 'ok', cls: 'primary' }],
    onclose: v => res(v === 'ok' && inp.value.trim() ? inp.value.trim() : null),
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); m.close('ok'); } });
  inp.select();
});

export function pickFiles(accept, multiple = false) {
  return new Promise(res => {
    const i = h('input', { type: 'file', accept, multiple, style: 'display:none' });
    i.addEventListener('change', () => { res([...i.files]); i.remove(); });
    i.addEventListener('cancel', () => { res([]); i.remove(); });
    document.body.append(i);
    i.click();
  });
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Gleicht vorhandenes DOM an neues Markup an, ohne Bilder neu zu laden (kein Flackern beim Ziehen).
export function morph(old, neu) {
  if (old.nodeType !== neu.nodeType || old.nodeName !== neu.nodeName) { old.replaceWith(neu); return; }
  if (old.nodeType !== 1) { if (old.data !== neu.data) old.data = neu.data; return; }
  for (const a of [...old.attributes]) if (!neu.hasAttribute(a.name)) old.removeAttribute(a.name);
  for (const a of neu.attributes) if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value);
  const o = [...old.childNodes], n = [...neu.childNodes];
  n.forEach((c, i) => (o[i] ? morph(o[i], c) : old.append(c)));
  o.slice(n.length).forEach(c => c.remove());
}
export function setSvg(host, svg) {
  const t = document.createElement('template');
  t.innerHTML = svg;
  const neu = t.content.firstElementChild;
  if (host.firstElementChild && host.childNodes.length === 1) morph(host.firstElementChild, neu);
  else host.replaceChildren(neu);
}
