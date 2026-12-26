// Bildbearbeitung (nicht destruktiv): zuschneiden, drehen, skalieren, einpassen, spiegeln.
import { h, modal, select, setSvg, clone, clamp, ask } from './util.js';
import { imageMarkup, placeImage, shapePath } from './render.js';

const norm = r => ((r + 180) % 360 + 360) % 360 - 180;
export function svgPoint(svg, e) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
}

/** box: {iw, ih} Bildfläche; slot: Form/Rahmen. onSave(use) */
export function openImageEditor({ use, meta, url, box, slot, onSave }) {
  let im = clone(use), mode = 'adjust', ratio = 'frei';
  const W = box.iw, H = box.ih, stage = h('div', { class: 'stage', tabindex: 0 });
  const zoom = h('input', { type: 'range', min: -1, max: 2.32, step: .01, 'aria-label': 'Größe' }), zoomOut = h('output');
  const angle = h('input', { type: 'range', min: -180, max: 180, step: .5, 'aria-label': 'Drehung' });
  const angleNum = h('input', { type: 'number', min: -180, max: 180, step: .5, 'aria-label': 'Drehung in Grad' });
  const changed = () => { draw(); sync(); };

  function draw() {
    if (mode === 'crop') {
      const [x, y, w, k] = im.crop, X = x * meta.w, Y = y * meta.h, cw = w * meta.w, ch = k * meta.h, m = Math.max(meta.w, meta.h) * .03;
      const u = Math.max((meta.w + 2 * m) / (stage.clientWidth || 600), (meta.h + 2 * m) / (stage.clientHeight || 500));
      const hs = [[0, 0], [.5, 0], [1, 0], [1, .5], [1, 1], [.5, 1], [0, 1], [0, .5]].map(([a, b]) => {
        const cur = a === .5 ? 'ns' : b === .5 ? 'ew' : a === b ? 'nwse' : 'nesw';
        return `<rect data-h="${a},${b}" x="${X + a * cw - 9 * u}" y="${Y + b * ch - 9 * u}" width="${18 * u}" height="${18 * u}" fill="#fff" stroke="#1d5f8a" stroke-width="${2 * u}" style="cursor:${cur}-resize"/>`;
      }).join('');
      setSvg(stage, `<svg viewBox="${-m} ${-m} ${meta.w + 2 * m} ${meta.h + 2 * m}"><image href="${url}" width="${meta.w}" height="${meta.h}" preserveAspectRatio="none"/>`
        + `<path d="M0 0H${meta.w}V${meta.h}H0ZM${X} ${Y}V${Y + ch}H${X + cw}V${Y}Z" fill="#000" fill-opacity=".55"/>`
        + `<rect data-h="move" x="${X}" y="${Y}" width="${cw}" height="${ch}" fill="#fff" fill-opacity="0" stroke="#fff" stroke-width="${2 * u}" style="cursor:move"/>`
        + `<path d="M${X + cw / 3} ${Y}v${ch}M${X + cw * 2 / 3} ${Y}v${ch}M${X} ${Y + ch / 3}h${cw}M${X} ${Y + ch * 2 / 3}h${cw}" stroke="#fff" stroke-opacity=".5" stroke-width="${u}" pointer-events="none"/>${hs}</svg>`);
      return;
    }
    const m = Math.max(W, H) * .16, path = shapePath(slot.shape, W, H, slot.rad * 10), pic = imageMarkup(im, meta, url, W, H);
    setSvg(stage, `<svg viewBox="${-W / 2 - m} ${-H / 2 - m} ${W + 2 * m} ${H + 2 * m}" style="cursor:grab"><g opacity=".22">${pic}</g><path d="${path}" fill="#fff"/>`
      + `<clipPath id="edclip"><path d="${path}"/></clipPath><g clip-path="url(#edclip)">${pic}</g><path d="${path}" fill="none" stroke="#1d5f8a" stroke-width="5"/></svg>`);
  }
  function sync() {
    zoom.value = Math.log2(im.scale);
    zoomOut.textContent = Math.round(im.scale * 100) + ' %';
    angle.value = angleNum.value = norm(im.rot);
    ctl.fill.classList.toggle('on', im.fit === 'cover');
    ctl.contain.classList.toggle('on', im.fit === 'contain');
    for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.m === mode);
    adjustPane.hidden = mode !== 'adjust';
    cropPane.hidden = mode !== 'crop';
  }
  const setScale = s => { im.scale = clamp(s, .5, 5); changed(); };
  const setRot = r => { im.rot = norm(r); changed(); };
  zoom.addEventListener('input', () => setScale(2 ** zoom.value));
  angle.addEventListener('input', () => setRot(Math.abs(angle.value) < 1.5 ? 0 : +angle.value));
  angleNum.addEventListener('change', () => setRot(+angleNum.value || 0));

  // ---- Zeiger: ziehen, Pinch-Zoom, Zuschnitt ----
  const ptr = new Map();
  let start = null;
  const begin = () => {
    const pl = placeImage(im, meta, W, H);
    start = { dx: pl.dx / W, dy: pl.dy / H, scale: im.scale, pts: [...ptr.values()] };
  };
  stage.addEventListener('pointerdown', e => {
    const svg = stage.firstElementChild, p = svgPoint(svg, e);
    stage.setPointerCapture(e.pointerId);
    if (mode === 'crop') {
      const t = e.target.dataset?.h;
      if (t) start = { t, p, crop: [...im.crop] };
      return;
    }
    ptr.set(e.pointerId, p);
    begin();
  });
  stage.addEventListener('pointermove', e => {
    if (!start) return;
    const p = svgPoint(stage.firstElementChild, e);
    if (mode === 'crop') { cropMove(p); draw(); return; }
    if (!ptr.has(e.pointerId)) return;
    ptr.set(e.pointerId, p);
    const now = [...ptr.values()], a = start.pts;
    if (now.length > 1 && a.length > 1) {
      const dist = q => Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y) || 1;
      im.scale = clamp(start.scale * dist(now) / dist(a), .5, 5);
    }
    const mid = q => (q.length > 1 ? { x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2 } : q[0]);
    im.dx = clamp(start.dx + (mid(now).x - mid(a).x) / W, -5, 5);
    im.dy = clamp(start.dy + (mid(now).y - mid(a).y) / H, -5, 5);
    changed();
  });
  const end = e => { ptr.delete(e.pointerId); if (ptr.size && mode === 'adjust') begin(); else start = null; };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'adjust') setScale(im.scale * Math.exp(-e.deltaY * .0012)); }, { passive: false });
  stage.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d || mode !== 'adjust') return;
    e.preventDefault();
    const pl = placeImage(im, meta, W, H), s = e.shiftKey ? .05 : .01;
    im.dx = pl.dx / W + d[0] * s;
    im.dy = pl.dy / H + d[1] * s;
    changed();
  });

  function wantedRatio() { // Breite/Höhe in Bildpunkten
    if (ratio === 'frei') return 0;
    if (ratio === 'rahmen') return Math.abs(Math.round(im.rot / 90)) % 2 ? H / W : W / H;
    const [a, b] = ratio.split(':');
    return a / b;
  }
  function cropMove(p) {
    const [x, y, w, k] = start.crop, dx = (p.x - start.p.x) / meta.w, dy = (p.y - start.p.y) / meta.h, min = .04;
    if (start.t === 'move') { im.crop = [clamp(x + dx, 0, 1 - w), clamp(y + dy, 0, 1 - k), w, k]; return; }
    const [a, b] = start.t.split(',').map(Number);
    let l = x, t = y, r = x + w, u = y + k;
    if (a === 0) l = clamp(l + dx, 0, r - min);
    if (a === 1) r = clamp(r + dx, l + min, 1);
    if (b === 0) t = clamp(t + dy, 0, u - min);
    if (b === 1) u = clamp(u + dy, t + min, 1);
    const q = wantedRatio();
    if (q) {
      const f = q * meta.h / meta.w; // Verhältnis in normierten Koordinaten
      let nw = r - l, nh = u - t;
      if (a === .5) nw = nh * f; else if (b === .5) nh = nw / f; else if (nw / nh > f) nw = nh * f; else nh = nw / f;
      const ax = a === 0 ? x + w : a === 1 ? x : x + w / 2, ay = b === 0 ? y + k : b === 1 ? y : y + k / 2; // Fixpunkt
      const roomW = a === 0 ? ax : a === 1 ? 1 - ax : 2 * Math.min(ax, 1 - ax), roomH = b === 0 ? ay : b === 1 ? 1 - ay : 2 * Math.min(ay, 1 - ay);
      const s = Math.min(1, roomW / nw, roomH / nh);
      nw *= s; nh *= s;
      l = a === 0 ? ax - nw : a === 1 ? ax : ax - nw / 2;
      t = b === 0 ? ay - nh : b === 1 ? ay : ay - nh / 2;
      r = l + nw; u = t + nh;
    }
    im.crop = [l, t, r - l, u - t];
  }
  function applyRatio(v) {
    ratio = v;
    const q = wantedRatio();
    if (q) {
      const [x, y, w, k] = im.crop, f = q * meta.h / meta.w;
      let nw = w, nh = w / f;
      if (nh > k) { nh = k; nw = k * f; }
      im.crop = [x + (w - nw) / 2, y + (k - nh) / 2, nw, nh];
    }
    draw();
  }
  const setMode = m => {
    if (mode === 'crop' && m !== 'crop' && im.crop.join() !== cropBefore) Object.assign(im, { dx: 0, dy: 0, scale: 1 });
    if (m === 'crop') cropBefore = im.crop.join();
    mode = m;
    start = null;
    ptr.clear();
    changed();
  };
  let cropBefore = '';

  const btn = (label, fn, title) => h('button', { onclick: fn, title }, label);
  const fit = f => () => { Object.assign(im, { fit: f, scale: 1, dx: 0, dy: 0 }); changed(); };
  const ctl = { fill: btn('Rahmen füllen', fit('cover')), contain: btn('Ganz einpassen', fit('contain')) };
  const tabs = h('div', { class: 'seg' }, ['adjust:Ausrichten', 'crop:Zuschneiden'].map(s => { const [m, l] = s.split(':'); return h('button', { 'data-m': m, onclick: () => setMode(m) }, l); }));
  const text = slot.frame === 'polaroid' && slot.shape === 'rect' && h('label', { class: 'field' }, 'Text auf dem Polaroid', h('input', { type: 'text', maxlength: 60, value: im.text, oninput: e => { im.text = e.target.value; } }));
  const adjustPane = h('div', { class: 'pane' },
    h('fieldset', {}, h('legend', {}, 'Einpassen'), h('div', { class: 'row' }, ctl.fill, ctl.contain)),
    h('fieldset', {}, h('legend', {}, 'Größe'), h('div', { class: 'row' }, zoom, zoomOut)),
    h('fieldset', {}, h('legend', {}, 'Drehen'), h('div', { class: 'row' }, btn('↺ 90°', () => setRot(im.rot - 90)), btn('↻ 90°', () => setRot(im.rot + 90)), btn('⇋ Spiegeln', () => { im.flip = !im.flip; changed(); })),
      h('div', { class: 'row' }, angle, angleNum, '°')),
    text || '', h('p', { class: 'hint' }, 'Bild mit der Maus oder dem Finger verschieben, mit Mausrad oder zwei Fingern vergrößern.'));
  const cropPane = h('div', { class: 'pane' },
    h('label', { class: 'field' }, 'Seitenverhältnis', select([['frei', 'Frei'], ['rahmen', 'Wie der Rahmen'], ['1:1', '1 : 1'], ['3:2', '3 : 2'], ['2:3', '2 : 3'], ['4:3', '4 : 3'], ['3:4', '3 : 4'], ['16:9', '16 : 9']], ratio, applyRatio)),
    btn('Ganzes Bild', () => { im.crop = [0, 0, 1, 1]; applyRatio(ratio); }), h('p', { class: 'hint' }, 'Ecken und Kanten ziehen. Das Original bleibt erhalten, der Zuschnitt lässt sich jederzeit ändern.'));

  const m = modal({
    title: 'Bild bearbeiten', cls: 'wide',
    guard: () => JSON.stringify(im) === JSON.stringify(use) || ask('Änderungen verwerfen?', 'Die Bildbearbeitung wurde noch nicht übernommen.', 'Verwerfen', true), body: h('div', { class: 'editor' }, stage, h('div', { class: 'side' }, tabs, adjustPane, cropPane)),
    buttons: [
      { label: 'Zurücksetzen', cls: 'left', action: () => { im = { ...im, crop: [0, 0, 1, 1], rot: 0, scale: 1, dx: 0, dy: 0, fit: 'cover', flip: false }; changed(); return false; } },
      { label: 'Abbrechen', dismiss: true }, { label: 'Übernehmen', cls: 'primary', action: () => { setMode('adjust'); onSave(im); } },
    ],
    onclose: () => ro.disconnect(),
  });
  const ro = new ResizeObserver(() => draw());
  ro.observe(stage);
  sync();
  return m;
}
