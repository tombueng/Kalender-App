// Zustand und IndexedDB-Speicher. Es verlässt nichts den Browser.
import { num, clamp, uid, clone } from './util.js';
import { normLayout, normTemplate, chooseTemplate } from './layouts.js';
import { normBirthday, sortBirthdays } from './birthdays.js';
import { DESIGNS } from './designs.js';
import { SPECIALS, cleanDays, cleanFerien, landName, landKey } from './holidays.js';

const DB = 'kalender-app';
let db;
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function openDb() {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('images', { keyPath: 'id' }); };
  db = await req(r);
  db.onversionchange = () => db.close();
}
function tx(store, mode, fn) {
  return new Promise((ok, no) => {
    const t = db.transaction(store, mode), r = fn(t.objectStore(store));
    t.oncomplete = () => ok(r?.result);
    t.onerror = t.onabort = () => no(t.error || new Error('Speichern fehlgeschlagen'));
  });
}
export const loadState = () => tx('kv', 'readonly', s => s.get('state'));
export const saveState = st => tx('kv', 'readwrite', s => s.put(st, 'state'));

// ---------- Bilder ----------
const images = new Map(); // id -> {id,name,w,h,full,prev,url}
export async function loadImages() {
  for (const r of await tx('images', 'readonly', s => s.getAll())) images.set(r.id, r);
}
export const imageMeta = id => images.get(id);
export function previewUrl(id) {
  const i = images.get(id);
  return i && (i.url ||= URL.createObjectURL(i.prev));
}
export async function putImage(rec) {
  await tx('images', 'readwrite', s => s.put({ id: rec.id, name: rec.name, w: rec.w, h: rec.h, full: rec.full, prev: rec.prev }));
  images.set(rec.id, rec);
}
export async function dropImages(ids) {
  if (!ids.length) return;
  await tx('images', 'readwrite', s => { ids.forEach(i => s.delete(i)); });
  for (const i of ids) { const r = images.get(i); if (r?.url) URL.revokeObjectURL(r.url); images.delete(i); }
}
export function usedImages(state) {
  const u = new Set();
  for (const c of Object.values(state.calendars)) for (const p of c.pages) for (const s of p.slots) if (s) u.add(s.id);
  return u;
}
export const allImageIds = () => [...images.keys()];

const MAX = 3600;
async function scaled(bmp, max, type, q) {
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, type, q));
  const out = { blob, w: c.width, h: c.height };
  c.width = c.height = 0;
  if (!blob) throw new Error('Bild konnte nicht verarbeitet werden.');
  return out;
}
/** Bild einlesen: EXIF-Drehung einrechnen, auf Druckauflösung begrenzen, Metadaten (GPS) entfallen. */
export async function importImage(file, id = uid()) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    throw new Error(`„${file.name || 'Bild'}“ kann der Browser nicht lesen (JPG, PNG oder WebP verwenden).`);
  }
  try {
    const type = /png|webp|gif/.test(file.type) ? 'image/png' : 'image/jpeg';
    const full = await scaled(bmp, MAX, type, .92), prev = await scaled(bmp, 1000, type, .85);
    const rec = { id, name: String(file.name || 'Bild').slice(0, 120), w: full.w, h: full.h, full: full.blob, prev: prev.blob };
    await putImage(rec);
    return rec;
  } finally { bmp.close(); }
}

// Bild aus einer Sicherung: Original unverändert übernehmen, nur die Vorschau neu erzeugen.
export async function restoreImage(blob, id, name) {
  const bmp = await createImageBitmap(blob);
  try {
    const prev = await scaled(bmp, 1000, blob.type, .85);
    await putImage({ id, name: String(name || 'Bild').slice(0, 120), w: bmp.width, h: bmp.height, full: blob, prev: prev.blob });
  } finally { bmp.close(); }
}

// ---------- Zustand ----------
export const newImageUse = id => ({ id, crop: [0, 0, 1, 1], rot: 0, scale: 1, dx: 0, dy: 0, fit: 'cover', flip: false, text: '' });
export function normImageUse(s) {
  if (!s || typeof s.id !== 'string' || !/^[\w-]{1,60}$/.test(s.id)) return null;
  const c = Array.isArray(s.crop) ? s.crop : [];
  const w = num(c[2], 1, .02, 1), h = num(c[3], 1, .02, 1);
  return {
    id: s.id, crop: [num(c[0], 0, 0, 1 - w), num(c[1], 0, 0, 1 - h), w, h], rot: num(s.rot, 0, -360, 360), scale: num(s.scale, 1, .1, 10),
    dx: num(s.dx, 0, -5, 5), dy: num(s.dy, 0, -5, 5), fit: s.fit === 'contain' ? 'contain' : 'cover', flip: !!s.flip, text: String(s.text || '').slice(0, 60),
  };
}
const str = (v, n) => String(v ?? '').slice(0, n);
const designId = v => (DESIGNS.some(d => d.id === v) ? v : null);

const START = [1, 1, 2, 3, 1, 4, 2, 3, 1, 2, 4, 3, 1];
export function newCalendar(from, year = from?.year, name = from?.name) {
  const avoid = [];
  const pages = START.map((count, i) => {
    const tpl = i < 2 ? '1-klassisch' : chooseTemplate(count, [], 1.1, avoid);
    avoid.push(tpl);
    return { count, tpl, layout: null, slots: [null, null, null, null], caption: '', title: i === 0 && from ? from.pages[0].title : '', foot: i === 0 && from ? from.pages[0].foot : '', design: null };
  });
  return { name: name || 'Familienkalender', year, bdays: from ? from.bdays : true, land: from?.land || 'BY', ferien: from ? from.ferien : true, kw: !!from?.kw, design: from?.design || 'klassisch', format: from?.format || 'hoch', table: from?.table || 'auto', cover: from ? from.cover : true, pages };
}
function normCalendar(c, year) {
  const base = newCalendar(null, year);
  if (!c || typeof c !== 'object') return base;
  return {
    name: str(c.name, 60).trim() || base.name, year, bdays: c.bdays !== false, land: landName(c.land) ? c.land : 'BY', ferien: c.ferien !== false, kw: !!c.kw,
    design: designId(c.design) || 'klassisch', format: c.format === 'quer' ? 'quer' : 'hoch', table: ['rows', 'cols', 'liste'].includes(c.table) ? c.table : 'auto', cover: c.cover !== false,
    pages: base.pages.map((b, i) => {
      const p = c.pages?.[i];
      if (!p || typeof p !== 'object') return b;
      const count = clamp(Math.round(num(p.count, 1)), 1, 4), layout = normLayout(p.layout);
      return {
        count, tpl: str(p.tpl, 70), layout: layout?.count === count ? layout : null, slots: [0, 1, 2, 3].map(j => normImageUse(p.slots?.[j])),
        caption: str(p.caption, 500), title: str(p.title, 60), foot: str(p.foot, 60), design: designId(p.design),
      };
    }),
  };
}
export function normState(s) {
  s = s && typeof s === 'object' ? s : {};
  const now = new Date();
  const year = Math.round(num(s.year, now.getFullYear() + (now.getMonth() > 5 ? 1 : 0), 1990, 2100));
  const o = s.options || {}, sp = o.special || {};
  const calendars = {}, holidays = {}, school = {};
  for (const [id, c] of Object.entries(s.calendars || {})) {
    const y = Math.round(num(c?.year ?? id, 0));
    if (/^[\w-]{1,60}$/.test(id) && id !== '__proto__' && y >= 1990 && y <= 2100) calendars[id] = normCalendar(c, y);
  }
  const ids = Object.keys(calendars);
  let current = ids.find(id => id === s.current) || ids.find(id => calendars[id].year === year) || ids[0];
  if (!current) { current = String(year); calendars[current] = newCalendar(null, year); }
  for (const [k, v] of Object.entries(s.holidays || {})) {
    const [, land = 'BY', y] = /^(?:([A-Z]{2})-)?(\d{4})$/.exec(k) || []; // ältere Stände kannten nur Bayern
    if (y && landName(land) && v && Array.isArray(v.days)) holidays[landKey(land, y)] = { source: str(v.source, 40), online: !!v.online, days: cleanDays(v.days, y, land) };
  }
  for (const [k, v] of Object.entries(s.school || {})) {
    if (/^[A-Z]{2}-\d{4}$/.test(k) && landName(k.slice(0, 2)) && v && Array.isArray(v.list)) school[k] = { source: str(v.source, 40), list: cleanFerien(v.list) };
  }
  return {
    version: 1, current, calendars, holidays, school, backupAt: num(s.backupAt, 0, 0),
    birthdays: sortBirthdays((Array.isArray(s.birthdays) ? s.birthdays : []).map(normBirthday).filter(Boolean)),
    templates: (Array.isArray(s.templates) ? s.templates : []).map(normTemplate).filter(Boolean),
    options: {
      birthYear: ['year', 'age', 'both', 'none'].includes(o.birthYear) ? o.birthYear : 'year', himmelfahrt: o.himmelfahrt !== false, friedensfest: !!o.friedensfest, fronleichnam: !!o.fronleichnam,
      special: Object.fromEntries(SPECIALS.map(([k], i) => [k, typeof sp[k] === 'boolean' ? sp[k] : i < 5])),
    },
  };
}
// Sicht für den Renderer: aktueller Kalender „flach“
export const view = st => ({ ...st.calendars[st.current], holidays: st.holidays, school: st.school, birthdays: st.calendars[st.current].bdays ? st.birthdays : [], templates: st.templates, options: st.options });
export { clone };
