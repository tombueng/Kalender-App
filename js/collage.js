// Collagen-Editor: Bilder frei anordnen. Dient auch zum Erstellen eigener Templates (ohne Bilder).
import { h, modal, select, setSvg, clone, clamp, ask, askText, toast } from './util.js';
import { slotsMarkup, slotBox } from './render.js';
import { FRAMES, SHAPES, exactLayouts, scatterLayout, templatesFor, normLayout } from './layouts.js';
import { openImageEditor, svgPoint } from './imageEditor.js';

const rot = (x, y, deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return { x: x * c - y * s, y: x * s + y * c }; };
const HANDLES = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];

/** Seitenverhältnis, mit dem ein Bild erscheint (Zuschnitt und 90°-Drehung berücksichtigt) */
export function useAspect(use, meta) {
  if (!use || !meta) return 1.4;
  const a = use.crop[2] * meta.w / (use.crop[3] * meta.h);
  return Math.abs(Math.round(use.rot / 90)) % 2 ? 1 / a : a;
}

/** page: Blatt mit Bildern oder null (Template-Modus). onSave({layout, slots}), onTemplate(name, layout) */
export function openCollage({ title, page, layout, area, bg = '#fff', ctx, custom = [], askName, onSave, onTemplate }) {
  const A = { x: 0, y: 0, w: area.w, h: area.h }, count = layout.slots.length;
  let L = normLayout(layout), uses = page ? clone(page.slots) : [null, null, null, null];
  let sel = 0, below = 1, guides = [], drag = null, snap = true, lock = false, exact = null, exactAt = -1;
  const snapState = () => JSON.stringify({ L, uses });
  const hist = [snapState()];
  let at = 0;
  const commit = () => {
    const s = snapState();
    if (s === hist[at]) return;
    hist.splice(at + 1);
    hist.push(s);
    if (hist.length > 100) hist.shift();
    at = hist.length - 1;
    schedulePanel();
  };
  // Bedienfeld erst neu aufbauen, wenn Klick und Fokuswechsel durch sind; sonst ginge der Klick verloren.
  let pressed = false, wanted = false;
  const schedulePanel = () => { wanted = true; if (!pressed) setTimeout(() => { if (wanted && !pressed) panel(); }, 0); };
  const go = d => { if (!hist[at + d]) return; at += d; ({ L, uses } = JSON.parse(hist[at])); draw(); panel(); };
  const dirty = () => snapState() !== hist0;
  const hist0 = hist[0];

  const stage = h('div', { class: 'stage', tabindex: 0, 'aria-label': 'Arbeitsfläche' }), side = h('div', { class: 'side' });

  // ---------- Zeichnen ----------
  function draw() {
    // Rand: mindestens 48 Bildschirmpunkte, damit die Griffe auch am Handy erreichbar sind
    const px = Math.max(A.w / Math.max(120, (stage.clientWidth || 700) - 96), A.h / Math.max(120, (stage.clientHeight || 500) - 96));
    const m = Math.max(Math.max(A.w, A.h) * .06, 48 * px), vw = A.w + 2 * m, vh = A.h + 2 * m;
    const u = Math.max(vw / (stage.clientWidth || 700), vh / (stage.clientHeight || 500));
    let o = '';
    for (const g of guides) o += g.v !== undefined ? `<path d="M${g.v * A.w} ${-m}V${A.h + m}" stroke="#e0218a" stroke-width="${1.5 * u}"/>` : `<path d="M${-m} ${g.h * A.h}H${A.w + m}" stroke="#e0218a" stroke-width="${1.5 * u}"/>`;
    const s = L.slots[sel];
    if (s) {
      const w = s.w * A.w, k = s.h * A.h, z = 7 * u, tip = rot(0, -k / 2 - 42 * u, s.r), tx = (s.x + s.w / 2) * A.w + tip.x, ty = (s.y + s.h / 2) * A.h + tip.y;
      // Drehgriff nach unten legen, wenn er oben aus dem Bild ragen würde
      if (!drag) below = tx < -m || tx > A.w + m || ty < -m || ty > A.h + m ? -1 : 1;
      o += `<g transform="translate(${(s.x + s.w / 2) * A.w} ${(s.y + s.h / 2) * A.h}) rotate(${s.r})"><rect x="${-w / 2}" y="${-k / 2}" width="${w}" height="${k}" fill="none" stroke="#1d5f8a" stroke-width="${2 * u}" pointer-events="none"/>`
        + `<path d="M0 ${-below * k / 2}v${-below * 26 * u}" stroke="#1d5f8a" stroke-width="${2 * u}"/><circle data-h="rot" cy="${-below * (k / 2 + 30 * u)}" r="${9 * u}" fill="#1d5f8a" stroke="#fff" stroke-width="${2 * u}" style="cursor:grab"/>`
        + HANDLES.map(([a, b]) => `<rect data-h="${a},${b}" x="${a * w / 2 - z}" y="${b * k / 2 - z}" width="${2 * z}" height="${2 * z}" fill="#fff" stroke="#1d5f8a" stroke-width="${2 * u}" style="cursor:${!a ? 'ns' : !b ? 'ew' : a === b ? 'nwse' : 'nesw'}-resize"/>`).join('') + '</g>';
    }
    setSvg(stage, `<svg viewBox="${-m} ${-m} ${vw} ${vh}"><rect x="${-m}" y="${-m}" width="${vw}" height="${vh}" fill="${bg}"/>`
      + `<rect width="${A.w}" height="${A.h}" fill="none" stroke="#9aa7b1" stroke-width="${u}" stroke-dasharray="${6 * u} ${5 * u}"/><g>${slotsMarkup(L, { slots: uses }, A, ctx, 'col', true)}</g><g>${o}</g></svg>`);
  }

  // ---------- Einrasten ----------
  const aabb = s => {
    const w = s.w * A.w / 2, k = s.h * A.h / 2, t = s.r * Math.PI / 180, c = Math.abs(Math.cos(t)), n = Math.abs(Math.sin(t));
    const bw = (w * c + k * n) / A.w, bh = (w * n + k * c) / A.h, cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    return { l: cx - bw, cx, r: cx + bw, t: cy - bh, cy, b: cy + bh };
  };
  function targets() {
    const v = [0, .5, 1], k = [0, .5, 1];
    L.slots.forEach((s, i) => { if (i !== sel) { const b = aabb(s); v.push(b.l, b.cx, b.r); k.push(b.t, b.cy, b.b); } });
    return { v, k };
  }
  function nearest(points, list, tol) {
    let best = null;
    for (const p of points) for (const t of list) if (Math.abs(t - p) < tol && (!best || Math.abs(t - p) < Math.abs(best.d))) best = { d: t - p, t };
    return best;
  }

  // ---------- Zeiger ----------
  stage.addEventListener('pointerdown', e => {
    if (drag) return;
    const p = svgPoint(stage.firstElementChild, e), t = e.target.dataset?.h, g = e.target.closest?.('[data-slot]');
    stage.setPointerCapture(e.pointerId);
    if (!t) sel = g ? +g.dataset.slot : -1;
    if (sel >= 0) drag = { id: e.pointerId, t: t || 'move', p, s: { ...L.slots[sel] } };
    draw();
    panel();
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = svgPoint(stage.firstElementChild, e), o = drag.s, s = L.slots[sel], use = snap && !e.altKey;
    const u = 9 * A.w / (stage.clientWidth || 700);
    guides = [];
    if (drag.t === 'move') {
      s.x = o.x + (p.x - drag.p.x) / A.w;
      s.y = o.y + (p.y - drag.p.y) / A.h;
      if (use) {
        const b = aabb(s), T = targets(), v = nearest([b.l, b.cx, b.r], T.v, u / A.w), k = nearest([b.t, b.cy, b.b], T.k, u / A.h);
        if (v) { s.x += v.d; guides.push({ v: v.t }); }
        if (k) { s.y += k.d; guides.push({ h: k.t }); }
      }
      s.x = clamp(s.x, -s.w / 2, 1 - s.w / 2);
      s.y = clamp(s.y, -s.h / 2, 1 - s.h / 2);
    } else if (drag.t === 'rot') {
      const cx = (s.x + s.w / 2) * A.w, cy = (s.y + s.h / 2) * A.h;
      let r = Math.atan2(below * (p.x - cx), below * (cy - p.y)) * 180 / Math.PI;
      if (e.shiftKey) r = Math.round(r / 15) * 15;
      else if (use) for (const q of [-180, -90, -45, 0, 45, 90, 180]) if (Math.abs(r - q) < 3) r = q;
      s.r = Math.round(r * 2) / 2;
    } else {
      const [a, b] = drag.t.split(',').map(Number), ow = o.w * A.w, oh = o.h * A.h;
      const c = { x: (o.x + o.w / 2) * A.w, y: (o.y + o.h / 2) * A.h }, off = rot(-a * ow / 2, -b * oh / 2, o.r), fix = { x: c.x + off.x, y: c.y + off.y };
      const q = { x: p.x, y: p.y };
      const free = !(lock || e.shiftKey);
      if (use && o.r === 0 && free) {
        const T = targets(), v = a && nearest([p.x / A.w], T.v, u / A.w), k = b && nearest([p.y / A.h], T.k, u / A.h);
        if (v) { q.x = v.t * A.w; guides.push({ v: v.t }); }
        if (k) { q.y = k.t * A.h; guides.push({ h: k.t }); }
      }
      const l = rot(q.x - fix.x, q.y - fix.y, -o.r), min = .08;
      let w = a ? clamp(l.x * a, min * A.w, 1.5 * A.w) : ow, k = b ? clamp(l.y * b, min * A.h, 1.5 * A.h) : oh;
      if (!free) {
        const f = clamp(a && b ? Math.max(w / ow, k / oh) : a ? w / ow : k / oh, Math.max(min * A.w / ow, min * A.h / oh), Math.min(1.5 * A.w / ow, 1.5 * A.h / oh));
        w = ow * f; k = oh * f;
      }
      const n = rot(a * w / 2, b * k / 2, o.r);
      s.w = w / A.w; s.h = k / A.h;
      s.x = (fix.x + n.x) / A.w - s.w / 2;
      s.y = (fix.y + n.y) / A.h - s.h / 2;
    }
    draw();
  });
  const end = e => { if (drag?.id !== e.pointerId) return; drag = null; guides = []; draw(); commit(); };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  let wheelT;
  stage.addEventListener('wheel', e => {
    const im = uses[sel];
    if (!im || !ctx.meta(im.id)) return;
    e.preventDefault();
    im.scale = clamp(im.scale * Math.exp(-e.deltaY * .0012), .5, 5);
    draw();
    clearTimeout(wheelT);
    wheelT = setTimeout(commit, 300);
  }, { passive: false });
  stage.addEventListener('dblclick', () => editImage());

  function keys(e) {
    if (e.target.matches('input,select,textarea') && e.key !== 'Escape') return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); go(k === 'y' || e.shiftKey ? 1 : -1); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = L.slots[sel];
    if (!d || !s) return;
    e.preventDefault();
    const mm = e.shiftKey ? 50 : 5;
    s.x = clamp(s.x + d[0] * mm / A.w, -s.w / 2, 1 - s.w / 2);
    s.y = clamp(s.y + d[1] * mm / A.h, -s.h / 2, 1 - s.h / 2);
    draw();
    commit();
  }

  // ---------- Aktionen ----------
  function editImage() {
    const im = uses[sel], meta = im && ctx.meta(im.id);
    if (!meta) return;
    openImageEditor({ use: im, meta, url: ctx.href(im.id), box: slotBox(L.slots[sel], A, L.gap), slot: L.slots[sel], onSave: u => { uses[sel] = u; draw(); commit(); } });
  }
  const aspects = () => L.slots.map((_, i) => useAspect(uses[i], uses[i] && ctx.meta(uses[i].id)));
  const reset = i => { if (uses[i]) Object.assign(uses[i], { fit: 'cover', scale: 1, dx: 0, dy: 0 }); };
  function suggestExact() {
    const key = aspects().join();
    if (exact?.key !== key) { exact = { key, list: exactLayouts(aspects(), A.w / 10, A.h / 10, L.gap || 4) }; exactAt = -1; }
    exactAt = (exactAt + 1) % exact.list.length;
    L = normLayout(exact.list[exactAt]);
    uses.forEach((_, i) => reset(i));
    draw();
    commit();
    toast(`Vorschlag ${exactAt + 1} von ${exact.list.length} – erneut klicken für den nächsten`);
  }
  function scatter() { L = normLayout(scatterLayout(aspects(), A.w / A.h)); uses.forEach((_, i) => reset(i)); draw(); commit(); }
  function align(how) {
    const s = L.slots[sel], b = aabb(s);
    if (how === 'l') s.x -= b.l;
    if (how === 'r') s.x += 1 - b.r;
    if (how === 'c') s.x = .5 - s.w / 2;
    if (how === 't') s.y -= b.t;
    if (how === 'b') s.y += 1 - b.b;
    if (how === 'm') s.y = .5 - s.h / 2;
    draw(); commit();
  }
  function distribute(horizontal) {
    const items = L.slots.map(s => ({ s, b: aabb(s) })), [lo, hi, pos] = horizontal ? ['l', 'r', 'x'] : ['t', 'b', 'y'];
    items.sort((p, q) => p.b[lo] - q.b[lo]);
    const from = Math.min(...items.map(i => i.b[lo])), to = Math.max(...items.map(i => i.b[hi]));
    const gap = (to - from - items.reduce((n, i) => n + i.b[hi] - i.b[lo], 0)) / (items.length - 1);
    let p = from;
    for (const i of items) { i.s[pos] += p - i.b[lo]; p += i.b[hi] - i.b[lo] + gap; }
    draw(); commit();
  }
  function layer(d) {
    const order = L.slots.map((s, i) => i).sort((a, b) => L.slots[a].z - L.slots[b].z || a - b), p = order.indexOf(sel), q = clamp(p + d, 0, order.length - 1);
    order.splice(q, 0, order.splice(p, 1)[0]);
    order.forEach((i, z) => { L.slots[i].z = z; });
    draw(); commit();
  }
  function swapNext() { const j = (sel + 1) % count; [uses[sel], uses[j]] = [uses[j], uses[sel]]; sel = j; draw(); commit(); }
  function fitFrame() { // Rahmen auf das Bildformat bringen, Fläche bleibt gleich
    const s = L.slots[sel], b = slotBox(s, A, L.gap), a = aspects()[sel], area = b.iw * b.ih, w = Math.sqrt(area * a) + s.w * A.w - b.iw, k = Math.sqrt(area / a) + s.h * A.h - b.ih;
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    s.w = clamp(w / A.w, .08, 1.5); s.h = clamp(k / A.h, .08, 1.5); s.x = cx - s.w / 2; s.y = cy - s.h / 2;
    reset(sel); draw(); commit();
  }

  // ---------- Bedienfeld ----------
  const btn = (label, fn, title, dis) => h('button', { onclick: fn, title, disabled: dis }, label);
  const group = (name, ...kids) => h('fieldset', {}, h('legend', {}, name), kids);
  function panel() {
    wanted = false;
    const s = L.slots[sel], im = s && uses[sel] && ctx.meta(uses[sel].id), scroll = side.scrollTop;
    const controls = () => [...side.querySelectorAll('input,select,button')], focused = controls().indexOf(document.activeElement);
    const mm = (label, get, set) => h('label', { class: 'mini' }, label, h('input', { type: 'number', step: label === '°' ? .5 : 1, value: +get().toFixed(1), onchange: e => { const v = +e.target.value; if (Number.isFinite(v)) set(v); draw(); commit(); } }));
    side.replaceChildren(...[
      group('Vorschläge', h('div', { class: 'row' }, page && btn('✨ Passgenau', suggestExact, 'Anordnungen ohne Beschnitt, passend zu deinen Bildern'), btn('🎲 Streuen', scatter, 'Locker gestreute Fotos, jedes Mal anders')),
        select([['', 'Aus Template laden …'], ...templatesFor(count, custom).map(t => [t.id, t.name])], '', id => { const t = templatesFor(count, custom).find(x => x.id === id); if (t) { L = normLayout(t); draw(); commit(); } }, { 'aria-label': 'Template laden' })),
      group('Abstand zwischen den Bildern', h('div', { class: 'row' }, h('input', { type: 'range', min: 0, max: 15, step: .5, value: L.gap, 'aria-label': 'Abstand', oninput: e => { L.gap = +e.target.value; e.target.nextSibling.textContent = L.gap + ' mm'; draw(); }, onchange: commit }), h('output', {}, L.gap + ' mm'))),
      h('div', { class: 'row checks' }, h('label', {}, h('input', { type: 'checkbox', checked: snap, onchange: e => { snap = e.target.checked; } }), ' Einrasten'), h('label', {}, h('input', { type: 'checkbox', checked: lock, onchange: e => { lock = e.target.checked; } }), ' Proportional')),
      count > 1 && h('div', { class: 'row' }, btn('↔ Verteilen', () => distribute(true), 'Waagrecht gleichmäßig verteilen'), btn('↕ Verteilen', () => distribute(false), 'Senkrecht gleichmäßig verteilen')),
      !s && h('p', { class: 'hint' }, 'Tippe ein Bild an, um es zu bearbeiten.'),
      s && group(`Bild ${sel + 1}: Lage (mm)`,
        h('div', { class: 'row' }, mm('X', () => s.x * A.w / 10, v => { s.x = clamp(v * 10 / A.w, -s.w / 2, 1 - s.w / 2); }), mm('Y', () => s.y * A.h / 10, v => { s.y = clamp(v * 10 / A.h, -s.h / 2, 1 - s.h / 2); }),
          mm('B', () => s.w * A.w / 10, v => { s.w = clamp(v * 10 / A.w, .08, 1.5); }), mm('H', () => s.h * A.h / 10, v => { s.h = clamp(v * 10 / A.h, .08, 1.5); }), mm('°', () => s.r, v => { s.r = clamp(v, -180, 180); })),
        h('div', { class: 'row tight' }, [['l', '⇤', 'Links'], ['c', '↔', 'Waagrecht mittig'], ['r', '⇥', 'Rechts'], ['t', '⤒', 'Oben'], ['m', '↕', 'Senkrecht mittig'], ['b', '⤓', 'Unten']].map(([k, l, t]) => btn(l, () => align(k), t + ' ausrichten'))),
        h('div', { class: 'row' }, btn('Nach vorn', () => layer(1)), btn('Nach hinten', () => layer(-1)))),
      s && group('Rahmen',
        h('div', { class: 'row' }, select(FRAMES, s.frame, v => { s.frame = v; draw(); commit(); }, { 'aria-label': 'Rahmen' }), select(SHAPES, s.shape, v => { s.shape = v; draw(); commit(); }, { 'aria-label': 'Form' })),
        s.shape === 'rect' && h('label', { class: 'row' }, 'Ecken', h('input', { type: 'range', min: 0, max: 40, value: s.rad, oninput: e => { s.rad = +e.target.value; draw(); }, onchange: commit })),
        h('div', { class: 'row checks' }, h('label', {}, h('input', { type: 'checkbox', checked: s.shadow, onchange: e => { s.shadow = e.target.checked; draw(); commit(); } }), ' Schatten'),
          count > 1 && btn('Für alle', () => { L.slots.forEach(o => Object.assign(o, { frame: s.frame, shape: s.shape, rad: s.rad, shadow: s.shadow })); draw(); commit(); }, 'Rahmen, Form und Schatten auf alle Bilder übertragen'))),
      page && s && group('Bildinhalt', h('div', { class: 'row' }, btn('Bearbeiten …', editImage, 'Zuschneiden, drehen, skalieren', !im), btn('Rahmen anpassen', fitFrame, 'Rahmen auf das Seitenverhältnis des Bildes bringen', !im), count > 1 && btn('Tauschen', swapNext, 'Bild mit dem nächsten tauschen'))),
      h('p', { class: 'hint' }, page ? 'Ziehen verschiebt, Ecken skalieren, der runde Griff dreht. Mausrad zoomt das Bild im Rahmen, Doppelklick öffnet die Bildbearbeitung. Pfeiltasten: 0,5 mm (Umschalt: 5 mm). Alt: ohne Einrasten.' : 'Ziehen verschiebt, Ecken skalieren, der runde Griff dreht. Pfeiltasten: 0,5 mm (Umschalt: 5 mm). Alt: ohne Einrasten.'),
    ].filter(Boolean));
    side.scrollTop = scroll;
    undo.disabled = at === 0;
    redo.disabled = at === hist.length - 1;
    if (focused >= 0) controls()[focused]?.focus({ preventScroll: true });
    if (document.activeElement === document.body || document.activeElement?.disabled) stage.focus({ preventScroll: true });
  }
  side.addEventListener('pointerdown', () => { pressed = true; }, true);
  const released = () => { if (pressed) { pressed = false; if (wanted) schedulePanel(); } };
  addEventListener('pointerup', released);
  addEventListener('pointercancel', released);
  const undo = btn('↶ Rückgängig', () => go(-1), 'Strg+Z'), redo = btn('↷ Wiederholen', () => go(1), 'Strg+Y');

  const m = modal({
    title, cls: 'wide', body: h('div', { class: 'editor' }, stage, side),
    guard: () => !dirty() || ask('Änderungen verwerfen?', 'Die Anordnung wurde noch nicht übernommen.', 'Verwerfen', true),
    buttons: [
      undo, redo, h('span', { class: 'spacer' }),
      page && { label: 'Als Template speichern …', action: () => { askText('Als Template speichern', 'Name', 'Meine Collage').then(n => { if (n) { onTemplate(n, clone(L)); toast(`Template „${n}“ gespeichert`); } }); return false; } },
      { label: 'Abbrechen', dismiss: true }, { label: page ? 'Übernehmen' : 'Template speichern', cls: 'primary', action: () => {
        if (askName === undefined) { onSave({ layout: L, slots: uses }); return true; }
        askText('Template speichern', 'Name', askName).then(name => { if (name) { onSave({ layout: L, name }); m.close(); } });
        return false;
      } },
    ].filter(Boolean),
    onclose: () => { ro.disconnect(); removeEventListener('pointerup', released); removeEventListener('pointercancel', released); },
  });
  m.dlg.addEventListener('keydown', keys);
  const ro = new ResizeObserver(() => draw());
  ro.observe(stage);
  panel();
  stage.focus();
  return m;
}
