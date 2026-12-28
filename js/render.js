// Ein Renderer für alles: Bildschirm, Druck und PDF nutzen dasselbe SVG (Einheit 1/10 mm).
import { esc, MONTHS, WD_LONG, WD_SHORT, daysInMonth, weekday, isoDate, isLeap, isoWeek } from './util.js';
import { getDesign } from './designs.js';
import { layoutOf } from './layouts.js';
import { birthdayLabel } from './birthdays.js';
import { specialDays, landKey, PARTIAL } from './holidays.js';

const f = n => +n.toFixed(2);
let mctx;
const widths = new Map();
export function measure(text, font, weight, size) {
  const k = weight + font + '|' + text;
  let w = widths.get(k);
  if (w === undefined) {
    mctx ||= document.createElement('canvas').getContext('2d');
    mctx.font = `${weight} 100px ${font}`;
    w = mctx.measureText(text).width / 100;
    if (widths.size > 20000) widths.clear();
    widths.set(k, w);
  }
  return w * size;
}
const textEl = (x, y, s, font, weight, size, fill, anchor = 'start') =>
  `<text x="${f(x)}" y="${f(y)}" font-family="${esc(font)}" font-weight="${weight}" font-size="${f(size)}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
function fitted(x, y, s, font, weight, size, maxW, fill, anchor = 'middle') {
  const w = measure(s, font, weight, size);
  return textEl(x, y, s, font, weight, w > maxW ? size * maxW / w : size, fill, anchor);
}

// Anklickbare Flächen zum direkten Bearbeiten; nur am Bildschirm, nie in Druck oder PDF
const hot = (x, y, w, h, edit, label, data = '') =>
  `<rect class="hot" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="transparent" data-edit="${edit}" ${data} role="button" tabindex="0" aria-label="${esc(label)}"/>`;
const hotDay = (x, y, w, h, m, d, items) => hot(x, y, w, h, 'day', `${d}. ${MONTHS[m - 1]}${items.length ? ': ' + items.map(i => i.text).join(', ') : ''} – bearbeiten`, `data-day="${d}"`);
const ghost = (x, y, s, size, fill) => `<text class="ghost" x="${f(x)}" y="${f(y)}" font-family="sans-serif" font-size="${f(size)}" fill="${fill}" fill-opacity=".55" text-anchor="middle">${esc(s)}</text>`;

// ---------- Bilder ----------
const union = circles => { // Umriss mehrerer Kreise, vom Mittelpunkt aus abgetastet und auf -.5...5 gebracht
  const pts = Array.from({ length: 144 }, (_, i) => {
    const t = i * Math.PI / 72, C = Math.cos(t), S = Math.sin(t);
    const r = Math.max(...circles.map(([x, y, q]) => { const b = x * C + y * S, d = q * q - (x * S - y * C) ** 2; return d < 0 ? 0 : b + Math.sqrt(d); }));
    return [r * C, r * S];
  });
  const [x0, x1, y0, y1] = [0, 1].flatMap(k => [Math.min(...pts.map(p => p[k])), Math.max(...pts.map(p => p[k]))]);
  return pts.map(([x, y]) => [(x - x0) / (x1 - x0) - .5, (y - y0) / (y1 - y0) - .5]);
};
const OUTLINE = {
  cloud: union([[0, 0, .3], [-.3, .08, .22], [-.12, -.16, .25], [.17, -.12, .23], [.34, .08, .2], [-.12, .14, .2], [.14, .14, .2]]),
  flower: union([[0, 0, .3], ...[0, 1, 2, 3, 4, 5].map(i => [Math.sin(i * Math.PI / 3) * .3, -Math.cos(i * Math.PI / 3) * .3, .2])]),
  cookie: union([[0, 0, .42], ...Array.from({ length: 14 }, (_, i) => [Math.sin(i * Math.PI / 7) * .41, -Math.cos(i * Math.PI / 7) * .41, .1])]),
  bear: union([[0, .05, .42], [-.31, -.29, .16], [.31, -.29, .16]]),
};
// Figuren behalten ihre Form: höchstens leicht gestreckt
const PLAYFUL = { star: [.85, 1.2], cloud: [1.1, 1.9], flower: [.85, 1.2], bear: [.88, 1.2], balloon: [.7, 1], cat: [.88, 1.2], house: [.55, 1.15], egg: [.7, .95], cookie: [.9, 1.12] };
export function shapeSize(shape, w, h) {
  const p = PLAYFUL[shape];
  return p ? [Math.min(w, h * p[1]), Math.min(h, w / p[0])] : [w, h];
}
export function shapePath(shape, w, h, rad = 0) { // zentriert um 0/0
  const x = -w / 2, y = -h / 2;
  if (OUTLINE[shape]) return 'M' + OUTLINE[shape].map(([a, b]) => `${f(a * w)} ${f(b * h)}`).join('L') + 'Z';
  if (shape === 'star') { // fünf Zacken, Ecken abgerundet
    const v = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .31 : .53, t = i * Math.PI / 5; return [Math.sin(t) * r / 1.008 * w, (-Math.cos(t) * r + .05) / .96 * h]; });
    const mix = (a, b, k) => `${f(a[0] + (b[0] - a[0]) * k)} ${f(a[1] + (b[1] - a[1]) * k)}`;
    return v.map((q, i) => `${i ? 'L' : 'M'}${mix(q, v[(i + 9) % 10], .22)}Q${f(q[0])} ${f(q[1])} ${mix(q, v[(i + 1) % 10], .22)}`).join('') + 'Z';
  }
  if (shape === 'cat') { // runder Kopf mit zwei spitzen Ohren
    const p = (a, b) => `${f(x + a * w)} ${f(y + b * h)}`;
    return `M${p(.05, .1)}Q${p(.055, 0)} ${p(.13, .04)}L${p(.34, .17)}Q${p(.5, .13)} ${p(.66, .17)}L${p(.87, .04)}Q${p(.945, 0)} ${p(.95, .1)}L${p(.965, .42)}C${p(1, .76)} ${p(.8, 1)} ${p(.5, 1)}C${p(.2, 1)} ${p(0, .76)} ${p(.035, .42)}Z`;
  }
  if (shape === 'house') {
    const p = (a, b) => `${f(x + a * w)} ${f(y + b * h)}`, t = Math.min(.36, .32 * w / h); // Dach nicht steiler als nötig
    return `M${p(.44, t * .1)}Q${p(.5, 0)} ${p(.56, t * .1)}L${p(.98, t * .9)}Q${p(1, t)} ${p(.95, t)}V${f(y + h * .96)}Q${p(.95, 1)} ${p(.9, 1)}H${f(x + w * .1)}Q${p(.05, 1)} ${p(.05, .96)}V${f(y + h * t)}Q${p(0, t)} ${p(.02, t * .9)}Z`;
  }
  if (shape === 'egg') {
    const p = (a, b) => `${f(x + a * w)} ${f(y + b * h)}`;
    return `M${p(.5, 0)}C${p(.8, 0)} ${p(1, .36)} ${p(1, .61)}C${p(1, .85)} ${p(.78, 1)} ${p(.5, 1)}C${p(.22, 1)} ${p(0, .85)} ${p(0, .61)}C${p(0, .36)} ${p(.2, 0)} ${p(.5, 0)}Z`;
  }
  if (shape === 'balloon') {
    const p = (a, b) => `${f(x + a * w)} ${f(y + b * h)}`;
    return `M${p(.5, 1)}C${p(.3, .95)} ${p(0, .68)} ${p(0, .4)}C${p(0, .16)} ${p(.22, 0)} ${p(.5, 0)}C${p(.78, 0)} ${p(1, .16)} ${p(1, .4)}C${p(1, .68)} ${p(.7, .95)} ${p(.5, 1)}Z`;
  }
  if (shape === 'ellipse') return `M${f(x)} 0A${f(w / 2)} ${f(h / 2)} 0 1 1 ${f(-x)} 0A${f(w / 2)} ${f(h / 2)} 0 1 1 ${f(x)} 0Z`;
  if (shape === 'hexagon') return `M${f(x)} 0L${f(x / 2)} ${f(y)}H${f(-x / 2)}L${f(-x)} 0L${f(-x / 2)} ${f(-y)}H${f(x / 2)}Z`;
  if (shape === 'heart') {
    const p = (a, b) => `${f(x + a * w)} ${f(y + b * h)}`;
    return `M${p(.5, 1)}C${p(.36, .86)} ${p(0, .62)} ${p(0, .3)}C${p(0, .1)} ${p(.13, 0)} ${p(.27, 0)}C${p(.38, 0)} ${p(.46, .06)} ${p(.5, .16)}C${p(.54, .06)} ${p(.62, 0)} ${p(.73, 0)}C${p(.87, 0)} ${p(1, .1)} ${p(1, .3)}C${p(1, .62)} ${p(.64, .86)} ${p(.5, 1)}Z`;
  }
  const r = Math.min(rad, w / 2, h / 2);
  if (!r) return `M${f(x)} ${f(y)}H${f(-x)}V${f(-y)}H${f(x)}Z`;
  return `M${f(x + r)} ${f(y)}H${f(-x - r)}A${f(r)} ${f(r)} 0 0 1 ${f(-x)} ${f(y + r)}V${f(-y - r)}A${f(r)} ${f(r)} 0 0 1 ${f(-x - r)} ${f(-y)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(-y - r)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z`;
}

// Außen- und Innenmaß (Bildfläche) eines Rahmens in 1/10 mm
export function slotBox(slot, area, gap = 0) {
  const g = Math.min(gap * 10, slot.w * area.w * .5, slot.h * area.h * .5);
  const [w, h] = shapeSize(slot.shape, slot.w * area.w - g, slot.h * area.h - g), m = Math.min(w, h);
  let iw = w, ih = h, oy = 0;
  if (slot.frame === 'color') { iw = w - m * .06; ih = h - m * .06; }
  if (slot.frame === 'white' || slot.frame === 'tape') { iw = w - m * .08; ih = h - m * .08; }
  if (slot.frame === 'polaroid' && slot.shape === 'rect') { iw = w - m * .1; ih = h - m * .23; oy = -m * .065; }
  else if (slot.frame === 'polaroid') { iw = w - m * .1; ih = h - m * .1; }
  return { cx: area.x + (slot.x + slot.w / 2) * area.w, cy: area.y + (slot.y + slot.h / 2) * area.h, w, h, iw, ih, oy };
}

/** Lage des (zugeschnittenen) Bildes im Rahmen W×H. Verschiebung wird im Füllmodus so begrenzt, dass keine Lücke entsteht. */
export function placeImage(im, meta, W, H) {
  const [cx, cy, cw, ch] = im.crop;
  const sw = cw * meta.w, sh = ch * meta.h, t = im.rot * Math.PI / 180;
  const c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t));
  const needW = W * c + H * s, needH = W * s + H * c;
  const base = im.fit === 'contain' ? Math.min(W / (sw * c + sh * s), H / (sw * s + sh * c)) : Math.max(needW / sw, needH / sh);
  const k = base * im.scale;
  let dx = im.dx * W, dy = im.dy * H;
  if (im.fit !== 'contain' && im.scale >= 1) {
    const C = Math.cos(t), S = Math.sin(t);
    const mx = Math.max(0, (sw * k - needW) / 2), my = Math.max(0, (sh * k - needH) / 2);
    const u = Math.min(mx, Math.max(-mx, dx * C + dy * S)), v = Math.min(my, Math.max(-my, -dx * S + dy * C));
    dx = u * C - v * S;
    dy = u * S + v * C;
  }
  return { w: sw * k, h: sh * k, dx, dy, k, crop: [cx * meta.w, cy * meta.h, sw, sh] };
}

export function imageMarkup(im, meta, href, W, H) {
  const p = placeImage(im, meta, W, H), [x, y, w, h] = p.crop;
  return `<g transform="translate(${f(p.dx)} ${f(p.dy)}) rotate(${f(im.rot)}) scale(${im.flip ? -1 : 1} 1)">`
    + `<svg x="${f(-p.w / 2)}" y="${f(-p.h / 2)}" width="${f(p.w)}" height="${f(p.h)}" viewBox="${f(x)} ${f(y)} ${f(w)} ${f(h)}" preserveAspectRatio="none" overflow="hidden">`
    + `<image href="${esc(href)}" width="${meta.w}" height="${meta.h}" preserveAspectRatio="none"/></svg></g>`;
}

const RIM = ['#f25f5c', '#3f9fd8', '#f7b32b', '#5cb85c'], TAPE = ['#f9b4c4', '#a8dcf0', '#ffe08a', '#bfe5a8'];
export function slotsMarkup(layout, page, area, ctx, prefix, screen) {
  return layout.slots.map((s, i) => ({ s, i })).sort((a, b) => a.s.z - b.s.z || a.i - b.i).map(({ s, i }) => {
    const im = page?.slots[i], meta = im && ctx.meta(im.id), href = meta && ctx.href(im.id);
    if (!href && !screen) return '';
    const b = slotBox(s, area, layout.gap), id = `${prefix}s${i}`;
    const outer = shapePath(s.shape, b.w, b.h, s.rad * 10), inner = shapePath(s.shape, b.iw, b.ih, Math.max(0, s.rad * 10 - (b.w - b.iw) / 2));
    let g = `<g data-slot="${i}" class="slot" transform="translate(${f(b.cx)} ${f(b.cy)}) rotate(${f(s.r)})">`;
    if (s.shape === 'balloon') g += `<path d="M0 ${f(b.h / 2)}q${f(-b.w * .07)} ${f(b.h * .05)} 0 ${f(b.h * .09)}t0 ${f(b.h * .09)}" fill="none" stroke="#8a8f99" stroke-width="5" stroke-linecap="round"/>`;
    if (s.shadow) for (const [o, a] of [[14, .07], [9, .1], [5, .12]]) g += `<path d="${outer}" transform="translate(${o * .7} ${o})" fill="#000" fill-opacity="${a}"/>`;
    if (s.frame === 'color') g += `<path d="${outer}" fill="${RIM[i % 4]}"/>`;
    if (['white', 'polaroid', 'tape'].includes(s.frame)) g += `<path d="${outer}" fill="#fff" stroke="#c9c9c9" stroke-width="1.5"/>`;
    g += `<clipPath id="${id}"><path d="${inner}"/></clipPath><g transform="translate(0 ${f(b.oy)})">`;
    if (href) g += `<g clip-path="url(#${id})">${imageMarkup(im, meta, href, b.iw, b.ih)}</g>`;
    else {
      const z = Math.min(b.iw, b.ih, 500);
      g += `<path class="empty" d="${inner}" fill="#e9edf0" stroke="#a9b4bd" stroke-width="4" stroke-dasharray="18 12"/>`
        + `<text y="${f(z * .06)}" text-anchor="middle" font-family="sans-serif" font-size="${f(z * .17)}" fill="#66737e">+ Bild ${i + 1}</text>`;
    }
    if (s.frame === 'thin') g += `<path d="${inner}" fill="none" stroke="#222" stroke-width="4"/>`;
    g += '</g>';
    if (s.frame === 'tape') {
      const tw = Math.min(b.w * .34, 300), th = tw * .27;
      g += `<g transform="translate(0 ${f(-b.h / 2)}) rotate(${i % 2 ? 4 : -4})"><rect x="${f(-tw / 2)}" y="${f(-th / 2)}" width="${f(tw)}" height="${f(th)}" fill="${TAPE[i % 4]}" fill-opacity=".9"/>`
        + [-.32, -.16, 0, .16, .32].map(k => `<circle cx="${f(k * tw)}" cy="0" r="${f(th * .16)}" fill="#fff" fill-opacity=".8"/>`).join('') + '</g>';
    }
    if (s.frame === 'polaroid' && s.shape === 'rect') {
      const strip = (b.h - b.ih) / 2 - b.oy, edit = screen === 'edit' && href;
      if (im?.text) g += fitted(0, b.h / 2 - strip * .32, im.text, getDesign('geburtstag').titleFont, 400, strip * .5, b.iw, '#222');
      else if (edit) g += ghost(0, b.h / 2 - strip * .38, '+ Text', strip * .3, '#222');
      if (edit) g += hot(-b.iw / 2, b.h / 2 - strip, b.iw, strip, 'photo', `Text auf Polaroid ${i + 1} bearbeiten`, `data-i="${i}"`);
    }
    return g + '</g>';
  }).join('');
}

// ---------- Tagesdaten ----------
export function dayMap(state) {
  const y = state.year, map = new Map();
  const add = (date, item) => { if (!map.has(date)) map.set(date, []); map.get(date).push(item); };
  const o = state.options, key = landKey(state.land, y);
  const hol = (state.holidays[key]?.days || []).filter(d => !PARTIAL[state.land]?.some(([k, re]) => !o[k] && re.test(d.name)));
  for (const d of hol) add(d.date, { text: d.name, kind: 'holiday' });
  const taken = new Set(hol.map(d => d.date + d.name));
  for (const d of specialDays(y, o.special)) if (!taken.has(d.date + d.name)) add(d.date, { text: d.name, kind: 'special' });
  for (const b of state.birthdays) {
    if (b.year && (b.type === 'once' ? b.year !== y : b.year > y)) continue;
    const leap = b.month === 2 && b.day === 29 && !isLeap(y);
    add(isoDate(y, b.month, leap ? 28 : b.day), { text: birthdayLabel(b, y, o.birthYear) + (leap ? ' (29.2.)' : ''), kind: ['birthday', 'death'].includes(b.type) ? b.type : 'event' });
  }
  // Schulferien liegen getrennt: Datum -> { name, first }; der Name steht am ersten Ferientag jedes Monats
  map.free = new Map();
  map.kw = !!state.kw;
  if (state.ferien) for (const r of state.school?.[key]?.list || []) {
    for (let m = 1; m <= 12; m++) for (let d = 1, n = daysInMonth(y, m); d <= n; d++) {
      const date = isoDate(y, m, d);
      if (date >= r.start && date <= r.end && !map.free.has(date)) map.free.set(date, { name: r.name, first: date === r.start || d === 1 });
    }
  }
  return map;
}

// ---------- Text in Zellen ----------
export function wrapCell(texts, w, h, firstX, firstH, font, weight, max, min) {
  for (let size = max; ; size = Math.max(min, size - 2)) {
    const lh = size * 1.14, lines = [];
    let ok = true;
    texts.forEach((t, ti) => {
      // erste Zeile steht neben der Tageszahl, danach volle Breite
      let cur = null;
      const start = () => ({ ti, s: '', x: lines.length ? 0 : firstX });
      cur = start();
      for (const word of t.split(' ')) {
        const avail = () => w - cur.x;
        const trial = cur.s ? cur.s + ' ' + word : word;
        if (measure(trial, font, weight, size) <= avail()) { cur.s = trial; continue; }
        if (cur.s || cur.x) { lines.push(cur); cur = start(); }
        let rest = word;
        while (measure(rest, font, weight, size) > w) {
          ok = false;
          let n = rest.length - 1;
          while (n > 1 && measure(rest.slice(0, n), font, weight, size) > w) n--;
          if (size > min || rest.length < 2) break;
          lines.push({ ...cur, s: rest.slice(0, n) });
          cur = start();
          rest = rest.slice(n);
        }
        cur.s = rest;
      }
      lines.push(cur);
    });
    const max_ = 1 + Math.floor((h - firstH) / lh + .001);
    if (lines.length > max_) ok = false;
    if (ok || size <= min) {
      const cut = lines.length > max_;
      if (cut) { lines.length = Math.max(1, max_); lines.at(-1).s = lines.at(-1).s.replace(/.?$/, '…'); }
      return { size, lh, lines, cut };
    }
  }
}

// Feldfarbe und Schriftfarbe eines Tages mit persönlichen Einträgen
function personal(items, D) {
  const k = ['birthday', 'event', 'death'].find(t => items.some(i => i.kind === t));
  return k ? { birthday: [D.bdayBg, D.bdayInk], event: [D.eventBg, D.eventInk], death: [D.deathBg, D.deathInk] }[k] : [null, null];
}

const weekLabel = (days, y4, m, d, wd) => (days.kw && (wd === 0 || d === 1) ? 'KW ' + isoWeek(y4, m, d) : '');

// Tagesliste: eine Zeile je Tag, auf Querblättern zweispaltig
function dayList(box, y4, m, D, days, big, screen) {
  const n = daysInMonth(y4, m), cols = big ? 2 : 1, per = big ? 16 : 31, gap = 50, w = (box.w - gap * (cols - 1)) / cols, rh = box.h / per, size = big ? 56 : 42;
  let s = '';
  for (let d = 1; d <= n; d++) {
    const c = Math.floor((d - 1) / per), x = box.x + c * (w + gap), y = box.y + ((d - 1) % per) * rh, wd = weekday(y4, m, d), base = y + rh / 2 + size * .35;
    const items = days.get(isoDate(y4, m, d)) || [], has = k => items.some(i => i.kind === k);
    const [own, lit] = personal(items, D), bg = own || (wd > 4 && D.weekendBg ? D.weekendBg : D.cellBg);
    const dark = D.id === 'nacht' && lit, red = has('holiday') || wd === 6, ink = dark ? lit : red ? D.red : D.ink;
    s += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(rh)}" fill="${bg}"/>`;
    s += textEl(x + 14, base, WD_SHORT[wd], D.textFont, 400, size * .8, ink) + textEl(x + size * 3.1, base, String(d), D.numFont, D.numWeight, size, ink, 'end');
    const free = days.free?.get(isoDate(y4, m, d));
    const kw = weekLabel(days, y4, m, d, wd), fs = size * .55;
    let room = 0;
    const note = (t, col) => { s += textEl(x + w - 20 - room, y + rh / 2 + fs * .35, t, D.textFont, 400, fs, dark ? lit : col, 'end'); room += measure(t, D.textFont, 400, fs) + 14; };
    if (kw) note(kw, D.kwInk || D.capColor);
    if (free) {
      s += `<rect x="${f(x + w - 12)}" y="${f(y)}" width="12" height="${f(rh)}" fill="${D.ferien}"/>`;
      if (free.first) note(free.name, D.ferienInk);
    }
    if (free || kw) room += 14;
    if (items.length) {
      const left = size * 3.45, col = lit || (has('holiday') ? D.red : D.specialInk);
      const fit = wrapCell([items.map(i => i.text).join(', ')], w - left - 12 - room, rh - 8, 0, size * .8, D.textFont, D.textWeight, size * .85, 15), top = y + rh / 2 - (fit.lines.length - 1) * fit.lh / 2 + fit.size * .35;
      fit.lines.forEach((l, i) => { s += textEl(x + left, top + i * fit.lh, l.s, D.textFont, D.textWeight, fit.size, col); });
    }
    if (screen) s += hotDay(x, y, w, rh, m, d, items);
  }
  const lw = Math.min(D.lineW, 4);
  for (let c = 0; c < cols; c++) {
    const rows = Math.min(per, n - c * per), x = box.x + c * (w + gap);
    for (let i = 0; i <= rows; i++) s += `<path d="M${f(x)} ${f(box.y + i * rh)}h${f(w)}" stroke="${D.line}" stroke-width="${lw}"/>`;
  }
  return s;
}

function cell(x, y, w, h, d, y4, m, D, days, numSize, maxText, screen) {
  if (D.numScale) { numSize *= D.numScale; maxText *= 1.2; }
  const items = days.get(isoDate(y4, m, d)) || [], wd = weekday(y4, m, d);
  const has = k => items.some(i => i.kind === k);
  const [own, lit] = personal(items, D), bg = own || (has('holiday') && D.holidayBg ? D.holidayBg : wd > 4 && D.weekendBg ? D.weekendBg : D.cellBg);
  let red = D.red;
  if (lit && D.id === 'nacht') red = lit; // Kontrast auf hellen Feldern
  const ink = lit && D.id === 'nacht' ? lit : D.ink;
  const pad = Math.min(16, w * .05), nw = measure(String(d), D.numFont, D.numWeight, numSize);
  let s = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${bg}"/>`;
  s += textEl(x + pad, y + numSize * 1.0, String(d), D.numFont, D.numWeight, numSize, has('holiday') || wd === 6 ? red : ink);
  const free = days.free?.get(isoDate(y4, m, d)), bar = free ? numSize * .25 + D.lineW / 2 : 0;
  const kw = weekLabel(days, y4, m, d, wd), fs = numSize * .5, foot = y + h - (bar || D.lineW / 2) - fs * .28, dark = D.id === 'nacht' && lit;
  if (free) s += `<rect x="${f(x)}" y="${f(y + h - bar)}" width="${f(w)}" height="${f(bar)}" fill="${D.ferien}"/>`;
  if (kw) s += textEl(x + w - pad, foot, kw, D.textFont, 400, fs, dark ? lit : D.kwInk || D.capColor, 'end');
  if (free?.first) s += fitted(x + pad, foot, free.name, D.textFont, 400, fs, w - 2 * pad - (kw ? measure(kw, D.textFont, 400, fs) + 8 : 0), dark ? lit : D.ferienInk, 'start');
  const low = bar + (kw || free?.first ? fs * 1.1 : 0);
  if (items.length) {
    const max = Math.min(numSize * .9, maxText), wrap = texts => wrapCell(texts, w - 2 * pad, h - low - numSize * .1 - 6, nw + numSize * .3, numSize * 1.06, D.textFont, D.textWeight, max, 15);
    let fit = wrap(items.map(i => i.text));
    if (items.length > 2 && fit.size < 26) { // viele Einträge: fortlaufend statt je Zeile, wenn das größer lesbar ist
      const flow = wrap([items.map(i => i.text).join(', ')]);
      if (flow.size > fit.size || !flow.cut && fit.cut) { fit = flow; for (const l of fit.lines) l.ti = items.length - 1; }
    }
    const color = { holiday: red, special: lit && D.id === 'nacht' ? lit : D.specialInk, birthday: D.bdayInk, event: lit, death: lit };
    fit.lines.forEach((l, i) => { s += textEl(x + pad + l.x, y + numSize + i * fit.lh, l.s, D.textFont, D.textWeight, fit.size, color[items[l.ti].kind]); });
  }
  return screen ? s + hotDay(x, y, w, h, m, d, items) : s;
}

function table(kind, box, y4, m, D, days, big, screen) {
  const n = daysInMonth(y4, m), first = weekday(y4, m, 1), weeks = Math.ceil((first + n) / 7);
  if (kind === 'liste') return dayList(box, y4, m, D, days, big, screen);
  const { x, y, w, h } = box, headBg = i => (Array.isArray(D.headBg) ? D.headBg[i] : D.headBg);
  const xs = [x], ys = [y];
  let s = '';
  if (kind === 'rows') {
    const hw = big ? 230 : 135, cw = (w - hw) / weeks, rh = h / 7;
    for (let i = 0; i <= weeks; i++) xs.push(x + hw + i * cw);
    for (let i = 1; i <= 7; i++) ys.push(y + i * rh);
    for (let r = 0; r < 7; r++) {
      s += `<rect x="${x}" y="${f(y + r * rh)}" width="${hw}" height="${f(rh)}" fill="${headBg(r)}"/>`;
      s += fitted(x + hw / 2, y + (r + .5) * rh + (big ? 26 : 18), WD_SHORT[r], D.headFont, D.headWeight, big ? 78 : 54, hw * .85, r === 6 && headBg(r) === D.cellBg ? D.red : D.headInk);
      for (let c = 0; c < weeks; c++) {
        const d = c * 7 + r - first + 1, X = x + hw + c * cw, Y = y + r * rh;
        s += d < 1 || d > n ? `<rect x="${f(X)}" y="${f(Y)}" width="${f(cw)}" height="${f(rh)}" fill="${D.emptyBg}"/>` : cell(X, Y, cw, rh, d, y4, m, D, days, big ? 66 : 42, big ? 60 : 40, screen);
      }
    }
  } else {
    const hh = big ? 150 : 72, cw = w / 7, rh = (h - hh) / weeks;
    ys.push(y + hh);
    for (let i = 1; i <= 7; i++) xs.push(x + i * cw);
    for (let i = 1; i <= weeks; i++) ys.push(y + hh + i * rh);
    const size = Math.min(big ? 66 : 42, ...WD_LONG.map(t => cw * .88 / measure(t, D.headFont, D.headWeight, 1)));
    for (let c = 0; c < 7; c++) {
      s += `<rect x="${f(x + c * cw)}" y="${y}" width="${f(cw)}" height="${hh}" fill="${headBg(c)}"/>`;
      s += textEl(x + (c + .5) * cw, y + hh / 2 + size * .33, WD_LONG[c], D.headFont, D.headWeight, size, c === 6 && D.headInk === D.ink ? D.red : D.headInk, 'middle');
      for (let r = 0; r < weeks; r++) {
        const d = r * 7 + c - first + 1, X = x + c * cw, Y = y + hh + r * rh;
        s += d < 1 || d > n ? `<rect x="${f(X)}" y="${f(Y)}" width="${f(cw)}" height="${f(rh)}" fill="${D.emptyBg}"/>` : cell(X, Y, cw, rh, d, y4, m, D, days, big ? 72 : 44, big ? 60 : 40, screen);
      }
    }
  }
  const o = D.lineW / 2, st = `stroke="${D.line}" stroke-width="${D.lineW}"`;
  for (const Y of ys) s += `<path d="M${f(x - o)} ${f(Y)}H${f(x + w + o)}" ${st}/>`;
  if (D.inner === 'all') for (const X of xs) s += `<path d="M${f(X)} ${f(y)}V${f(y + h)}" ${st}/>`;
  return s;
}

// ---------- Blätter ----------
const CAP = 44, CAP_LH = 54;
export function captionLines(text, font, width) {
  const out = [];
  for (const para of text.trim().split('\n')) {
    let cur = '';
    for (const word of para.trim().split(/\s+/)) {
      const t = cur ? cur + ' ' + word : word;
      if (cur && measure(t, font, 400, CAP) > width) { out.push(cur); cur = word; } else cur = t;
    }
    if (cur) out.push(cur);
  }
  return out.slice(0, 8);
}
export function pageGeometry(state, p) {
  const page = state.pages[p], cover = p === 0, D = getDesign(page.design || state.design, Math.max(0, p - 1));
  const kind = state.table === 'auto' ? D.table : state.table;
  const side = kind === 'liste' && !cover && state.format !== 'quer', aw = state.format === 'quer' ? 2650 : side ? 1150 : 1820; // Tagesliste steht rechts neben den Bildern
  const lines = captionLines(page.caption, D.capFont, aw), capH = lines.length ? lines.length * CAP_LH + 30 : 0;
  const capAt = bottom => bottom - 14 - (lines.length - 1) * CAP_LH; // Grundlinie der ersten Zeile
  if (state.format === 'quer') {
    return { w: 2970, h: 2100, D, kind, titleY: 300, titleSize: 260, area: { x: 160, y: 390, w: 2650, h: (cover ? 1290 : 1570) - capH }, lines, capY: capAt(cover ? 1680 : 1960), footY: 1910, table: { x: 160, y: 150, w: 2650, h: 1800 } };
  }
  if (side) return { w: 2100, h: 2970, D, kind, titleY: 260, titleSize: 215, area: { x: 140, y: 345, w: aw, h: 2530 - capH }, lines, capY: capAt(2880), footY: 0, table: { x: 1330, y: 345, w: 630, h: 2530 } };
  const th = kind === 'rows' ? 735 : 880, ty = 2875 - th;
  return { w: 2100, h: 2970, D, kind, titleY: 260, titleSize: 215, area: { x: 140, y: 340, w: 1820, h: (cover ? 2360 : ty - 30) - 340 - capH }, lines, capY: capAt(cover ? 2360 : ty - 30), footY: 2700, table: { x: 140, y: ty, w: 1820, h: th } };
}

/** Liefert 1–2 SVG-Blätter für Seite p (0 = Deckblatt, 1–12 = Monate). ctx: {meta(id), href(id)} */
export function renderPage(state, p, ctx, { prefix = 'x', screen = false, days = dayMap(state) } = {}) {
  const page = state.pages[p], G = pageGeometry(state, p), { D, w, h, area } = G, cover = p === 0, pre = `${prefix}p${p}`;
  const title = page.title || (cover ? '' : MONTHS[p - 1]);
  const wrap = (inner, part) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w / 10}mm" height="${h / 10}mm" data-page="${p}">`
    + `<rect width="${w}" height="${h}" fill="${D.bg}"/>${D.deco ? D.deco(w, h, Math.max(0, p - 1), pre + part) : ''}${inner}</svg>`;
  let s = title ? fitted(w / 2, G.titleY, title, D.titleFont, D.titleWeight, G.titleSize, w - 420, D.titleColor) : '';
  s += slotsMarkup(layoutOf(page, state.templates), page, area, ctx, pre, screen && 'edit');
  G.lines.forEach((l, i) => { s += fitted(area.x + area.w / 2, G.capY + i * CAP_LH, l, D.capFont, 400, CAP, area.w, D.capColor); });
  if (cover) s += fitted(w / 2, G.footY, (page.foot || 'Kalender {jahr}').replaceAll('{jahr}', state.year), D.titleFont, D.titleWeight, G.titleSize, w - 420, D.titleColor);
  if (screen) {
    const mid = area.x + area.w / 2, bottom = area.y + area.h, n = G.lines.length;
    if (!title) s += ghost(w / 2, G.titleY - G.titleSize * .2, '+ Titel', 70, D.titleColor);
    if (!n) s += ghost(mid, bottom + 24, '+ Bildunterschrift', 28, D.capColor);
    s += hot(210, G.titleY - G.titleSize * .8, w - 420, G.titleSize * 1.05, 'title', cover ? 'Titel bearbeiten' : 'Überschrift bearbeiten');
    s += n ? hot(area.x, G.capY - CAP, area.w, n * CAP_LH + 8, 'caption', 'Bildunterschrift bearbeiten') : hot(mid - 260, bottom - 26, 520, 56, 'caption', 'Bildunterschrift hinzufügen');
    if (cover) s += hot(210, G.footY - G.titleSize * .8, w - 420, G.titleSize * 1.05, 'foot', 'Titel unten bearbeiten');
  }
  if (cover) return [wrap(s, 'a')];
  if (state.format === 'quer') return [wrap(s, 'a'), wrap(table(G.kind, G.table, state.year, p, D, days, true, screen), 'b')];
  return [wrap(s + table(G.kind, G.table, state.year, p, D, days, false, screen), 'a')];
}
