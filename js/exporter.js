// Druck (Vektor) und PDF-Datei (300 dpi), Sicherung als ZIP.
import { h, clamp } from './util.js';
import { renderPage, dayMap } from './render.js';
import { imageMeta, usedImages, normState, restoreImage } from './store.js';
import { writeZip, openZip } from './zip.js';

const idsOn = (view, pages) => new Set(pages.flatMap(p => view.pages[p].slots.slice(0, view.pages[p].count)).filter(s => s && imageMeta(s.id)).map(s => s.id));

// ---------- Druck ----------
let cleanLast = () => {}, printing = false;
export async function printPages(view, pages) {
  if (printing) return;
  printing = true;
  try { await runPrint(view, pages); } finally { printing = false; }
}
async function runPrint(view, pages) {
  cleanLast();
  const urls = new Map([...idsOn(view, pages)].map(id => [id, URL.createObjectURL(imageMeta(id).full)]));
  const ctx = { meta: imageMeta, href: id => urls.get(id) }, days = dayMap(view);
  const land = view.format === 'quer';
  const style = h('style', {}, `@page{size:A4 ${land ? 'landscape' : 'portrait'};margin:0}`);
  const box = h('div', { id: 'print', class: land ? 'quer' : 'hoch' });
  for (const p of pages) for (const svg of renderPage(view, p, ctx, { prefix: 'print', days })) box.append(h('div', { class: 'sheet', html: svg }));
  document.head.append(style);
  document.body.append(box);
  const oldTitle = document.title;
  const cleanup = () => {
    urls.forEach(u => URL.revokeObjectURL(u));
    style.remove();
    box.remove();
    document.title = oldTitle;
    cleanLast = () => {};
  };
  cleanLast = cleanup;
  try {
    await Promise.all([...urls.values()].map(u => { const i = new Image(); i.src = u; return i.decode(); }));
    await new Promise(r => setTimeout(r, 150));
    document.title = fileName(view, pages); // Vorschlag für „Als PDF speichern“
    // Mobile Browser melden „afterprint“ teils vor dem Aufbau der Vorschau: Seiten dort länger stehen lassen
    addEventListener('afterprint', () => { if (cleanLast === cleanup) setTimeout(() => { if (cleanLast === cleanup) cleanup(); }, matchMedia('(pointer: coarse)').matches ? 60000 : 0); }, { once: true });
    window.print();
  } catch (e) { cleanup(); throw e; }
}
const safe = s => s.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '') || 'Kalender';
export const fileName = (view, pages) => `${safe(view.name)}-${view.year}` + (pages.length > 1 ? '' : pages[0] === 0 ? '-Deckblatt' : '-' + String(pages[0]).padStart(2, '0'));

// ---------- PDF ----------
const dataUrl = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

export async function rasterize(svg, w, h) { // svg-Text -> JPEG-Blob
  const img = new Image();
  img.src = URL.createObjectURL(new Blob([svg.replace(/width="[\d.]+mm" height="[\d.]+mm"/, `width="${w}" height="${h}"`)], { type: 'image/svg+xml' }));
  try {
    await img.decode();
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    if (/^((?!chrome|chromium|android).)*safari/i.test(navigator.userAgent)) { // WebKit: eingebettete Bilder sind beim ersten Zeichnen oft noch nicht bereit
      for (let i = 0; i < 2; i++) { g.drawImage(img, 0, 0, w, h); await new Promise(r => setTimeout(r, 250)); }
      g.fillRect(0, 0, w, h);
    }
    g.drawImage(img, 0, 0, w, h);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93));
    c.width = c.height = 0;
    if (!b) throw new Error('Zu wenig Speicher. Bitte eine geringere Auflösung wählen.');
    return b;
  } finally { URL.revokeObjectURL(img.src); }
}

/** sheets: [{jpeg:Blob,w,h (px),pw,ph (pt)}] */
export function buildPdf(sheets) {
  const enc = new TextEncoder(), parts = [], offs = [];
  let pos = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); pos += b.size ?? b.length; };
  const obj = (n, ...body) => { offs[n] = pos; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n');
  put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${sheets.length}/Kids[${sheets.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  sheets.forEach((s, i) => {
    const n = 3 + i * 3, draw = `q ${s.pw} 0 0 ${s.ph} 0 0 cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${s.pw} ${s.ph}]/Contents ${n + 1} 0 R/Resources<</XObject<</I ${n + 2} 0 R>>>>>>`);
    obj(n + 1, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${s.w}/Height ${s.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${s.jpeg.size}>>stream\n`, s.jpeg, '\nendstream');
  });
  const xref = pos, n = offs.length;
  put(`xref\n0 ${n}\n0000000000 65535 f \n${offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}

export async function makePdf(view, pages, dpi = 300, progress = () => {}, cancelled = () => false) {
  const days = dayMap(view), sheets = [];
  for (const [i, p] of pages.entries()) {
    progress(i, pages.length);
    if (cancelled()) return null;
    const urls = new Map();
    for (const id of idsOn(view, [p])) urls.set(id, await dataUrl(imageMeta(id).full));
    for (const svg of renderPage(view, p, { meta: imageMeta, href: id => urls.get(id) }, { prefix: 'pdf', days })) {
      const land = view.format === 'quer', mm = land ? [297, 210] : [210, 297];
      const [w, h] = mm.map(m => Math.round(m / 25.4 * dpi)), [pw, ph] = mm.map(m => +(m / 25.4 * 72).toFixed(2));
      sheets.push({ jpeg: await rasterize(svg, w, h), w, h, pw, ph });
    }
  }
  progress(pages.length, pages.length);
  return buildPdf(sheets);
}

// ---------- Sicherung ----------
export async function makeBackup(state) {
  const entries = [{ name: 'kalender.json', data: '' }], names = {};
  for (const id of usedImages(state)) {
    const im = imageMeta(id);
    if (!im) continue;
    const path = `bilder/${id}.${im.full.type === 'image/png' ? 'png' : 'jpg'}`;
    names[path] = { id, name: im.name };
    entries.push({ name: path, data: im.full });
  }
  entries[0].data = JSON.stringify({ app: 'Kalender-App', version: 1, state, bilder: names }, null, 1);
  return writeZip(entries);
}
export async function readBackup(file, progress = () => {}) {
  const zip = await openZip(file), raw = await zip.read('kalender.json');
  if (!raw) throw new Error('Das ist keine Sicherung der Kalender-App.');
  const j = JSON.parse(new TextDecoder().decode(raw));
  if (j.app !== 'Kalender-App') throw new Error('Das ist keine Sicherung der Kalender-App.');
  const state = normState(j.state), need = usedImages(state), ok = new Set();
  const list = Object.entries(j.bilder || {}).filter(([, v]) => need.has(v?.id));
  for (const [i, [path, v]] of list.entries()) {
    progress(i + 1, list.length);
    try {
      const u8 = await zip.read(path);
      if (!u8) continue;
      await restoreImage(new Blob([u8], { type: path.endsWith('.png') ? 'image/png' : 'image/jpeg' }), v.id, v.name);
      ok.add(v.id);
    } catch (e) { // ein defektes Bild darf nicht die ganze Sicherung blockieren
      if (e.name === 'QuotaExceededError') throw new Error('Der Browser-Speicher ist voll.');
      console.warn('Bild übersprungen:', path, e.message);
    }
  }
  let missing = 0;
  for (const c of Object.values(state.calendars)) for (const p of c.pages) p.slots = p.slots.map(s => { if (s && !ok.has(s.id)) { missing++; return null; } return s; });
  return { state, missing, images: clamp(ok.size, 0, 1e6) };
}
