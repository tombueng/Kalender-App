// Aufruf: tests/index.html über einen lokalen Webserver öffnen. Alle Namen sind erfunden.
import { computeDays, LAENDER, cleanFerien, parseFerien, specialDays, cleanDays, easter, SOURCES, SPECIALS } from '../js/holidays.js';
import { parseCsv, parseVcf, parseCell, parseDocx, parseDate, mergeBirthdays, birthdayLabel, toCsv, parseIcs, toIcs, normBirthday, TYPES } from '../js/birthdays.js';
import { BUILTIN, SHAPES, exactLayouts, scatterLayout, chooseTemplate, normTemplate } from '../js/layouts.js';
import { writeZip, openZip } from '../js/zip.js';
import { placeImage, shapePath, renderPage, wrapCell, measure, dayMap } from '../js/render.js';
import { normState, view, newImageUse } from '../js/store.js';
import { buildPdf, rasterize } from '../js/exporter.js';
import { DESIGNS } from '../js/designs.js';
import { weekday, daysInMonth, isoWeek } from '../js/util.js';

const log = [];
let bad = 0;
async function test(name, fn) { try { await fn(); log.push('ok    ' + name); } catch (e) { bad++; log.push('FEHLER ' + name + ': ' + e.message); } }
const eq = (a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${x} ≠ ${y}`); };
const ok = (v, m = 'Bedingung verletzt') => { if (!v) throw new Error(m); };
const by = (l, n) => l.find(d => d.name === n)?.date;

await test('Kalenderarithmetik', () => { eq([weekday(2027, 1, 1), weekday(2027, 8, 1), daysInMonth(2028, 2), daysInMonth(2100, 2)], [4, 6, 29, 28]); });
await test('Ostern', () => eq([2024, 2025, 2027, 2038].map(easter), [[3, 31], [4, 20], [3, 28], [4, 25]]));
await test('Bayern berechnet 2027', () => {
  const l = computeDays(2027, 'BY');
  eq(['Karfreitag', 'Christi Himmelfahrt', 'Pfingstmontag', 'Fronleichnam'].map(n => by(l, n)), ['2027-03-26', '2027-05-06', '2027-05-17', '2027-05-27']);
});
await test('Feiertage aller Länder 2027', () => {
  // gesetzliche Feiertage einschließlich der nur teilweise geltenden (Fronleichnam in SN/TH, Friedensfest in BY)
  eq(LAENDER.map(([k]) => computeDays(2027, k).length), [12, 14, 10, 12, 10, 10, 10, 11, 10, 11, 11, 12, 12, 11, 10, 12]);
  eq(by(computeDays(2027, 'SN'), 'Buß- und Bettag'), '2027-11-17');
  const raw = [{ name: 'Reformationstag', date: '2027-10-31' }, { name: 'Buß- und Bettag', date: '2027-11-17' }];
  eq(['BW', 'SN', 'NI'].map(k => cleanDays(raw, 2027, k).length), [0, 2, 1]);
});
await test('Schulferien', () => {
  const t = (name, startDate, endDate, x = {}) => ({ name: [{ language: 'DE', text: name }], startDate, endDate, ...x });
  const list = cleanFerien(parseFerien([t('Sommerferien', '2027-07-30', '2027-08-03'), t('Inselferien', '2027-08-01', '2027-08-09', { comment: [{ text: 'Inseln Sylt' }] }), t('BBS', '2027-08-01', '2027-08-20', { groups: [{ code: 'DE-MV-BBS' }] }), t('Falsch', '2027-09-09', '2027-09-01')]));
  eq(list, [{ name: 'Sommerferien', start: '2027-07-30', end: '2027-08-03' }]);
  const s = normState({ year: 2027, calendars: { a: { year: 2027, land: 'HE' } }, current: 'a', school: { 'HE-2027': { list }, 'XX-2027': { list } }, holidays: { 2027: { online: true, days: [{ name: 'Neujahr', date: '2027-01-01' }] } } });
  eq([Object.keys(s.school), Object.keys(s.holidays), s.calendars.a.land], [['HE-2027'], ['BY-2027'], 'HE']);
  const free = dayMap(view(s)).free;
  eq([...free].filter(([, v]) => v.first).map(([k]) => k), ['2027-07-30', '2027-08-01']);
  eq(free.size, 5);
  s.calendars.a.ferien = false;
  eq(dayMap(view(s)).free.size, 0);
});
await test('Besondere Tage', () => {
  const all = Object.fromEntries(SPECIALS.map(([k]) => [k, true])), l = specialDays(2027, all);
  eq([by(l, 'Muttertag'), by(l, '1. Advent'), by(l, '4. Advent'), by(l, 'Rosenmontag')], ['2027-05-09', '2027-11-28', '2027-12-19', '2027-02-08']);
  eq([by(specialDays(2023, all), '4. Advent'), by(specialDays(2022, all), 'Muttertag')], ['2023-12-24', '2022-05-08']);
});
await test('Feiertagsquellen', () => {
  eq(cleanDays([{ name: 'Buß- und Bettag', date: '2027-11-17' }], 2027), []);
  eq(by(specialDays(2027, { bettag: true }), 'Buß- und Bettag'), '2027-11-17');
  eq(cleanDays(SOURCES[0].parse({ Neujahrstag: { datum: '2027-01-01' }, Falsch: { datum: '2026-01-01' }, Kaputt: null }), 2027), [{ date: '2027-01-01', name: 'Neujahr' }]);
  eq(SOURCES[1].parse([{ global: true, localName: 'A', date: 'x' }, { global: false, counties: ['DE-BE'], localName: 'B' }, { global: false, counties: ['DE-BY'], localName: 'C', date: 'y' }], 'BY').map(d => d.name), ['A', 'C']);
});
await test('Datumsformate', () => {
  eq(['1.2.1980', '01.02.', '1980-02-01', '--02-01', '1. Februar 1980', '3.4.75'].map(s => { const d = parseDate(s); return [d.day, d.month, d.year]; }),
    [[1, 2, 1980], [1, 2, null], [1, 2, 1980], [1, 2, null], [1, 2, 1980], [3, 4, 1975]]);
  eq(parseDate('Unsinn'), null);
});
const short = l => l.map(b => [b.name, b.day, b.month, b.year]);
await test('CSV mit Kopf', () => eq(short(parseCsv('Vorname;Nachname;Geburtsdatum\nAnna;Muster;01.02.1980\n"Kai ""K""";Test;3.4.1990')), [['Anna Muster', 1, 2, 1980], ['Kai "K" Test', 3, 4, 1990]]));
await test('CSV ohne Kopf', () => eq(short(parseCsv('Anna,1980-02-01\n05.06.2001 Ben\nCara,')), [['Anna', 1, 2, 1980], ['Ben', 5, 6, 2001]]));
await test('CSV Rundreise', () => { const l = [normBirthday({ name: 'A; "B"', day: 1, month: 2, year: 1980, died: true }), normBirthday({ name: 'Fest', day: 3, month: 4, type: 'event' })]; eq(parseCsv(toCsv(l)).map(({ id, ...r }) => r), l.map(({ id, ...r }) => r)); });
await test('vCard', () => eq(short(parseVcf('BEGIN:VCARD\r\nFN:Anna Muster\r\nBDAY;VALUE=date:19800201\r\nEND:VCARD\r\nBEGIN:VCARD\r\nN:Test;Ben;;;\r\nBDAY:--0304\r\nEND:VCARD')), [['Anna Muster', 1, 2, 1980], ['Ben Test', 4, 3, null]]));
await test('Kalenderzellen', () => {
  const c = t => parseCell(t, 6).map(b => [b.name, b.day, b.year, b.died, b.type]);
  eq(c('14 Anna\n*2001\n'), [['Anna', 14, 2001, false, 'birthday']]);
  eq(c('19 Kurt+\n*1944'), [['Kurt', 19, 1944, true, 'birthday']]);
  eq(c('6 Lea B.\nKai *1991\nTim * 2010'), [['Lea B.', 6, null, false, 'birthday'], ['Kai', 6, 1991, false, 'birthday'], ['Tim', 6, 2010, false, 'birthday']]);
  eq(c('22Otto *1931 + 5.4.2011'), [['Otto', 22, 1931, true, 'birthday']]);
  eq(c('12\nHochzeits-\ntag'), [['Hochzeitstag', 12, null, false, 'wedding']]);
  eq([c('17Pfingst-Montag'), c('26\n2.Weihnachtstag'), c('8'), c(''), c('Montag')], [[], [], [], [], []]);
});
await test('Namen, die wie Feiertage klingen', () => {
  const n = (t, m = 5) => parseCell(t, m).map(b => b.name + (b.year || '') + b.type[0]);
  eq(n('8 Anna König'), ['Anna Königb']);
  eq(n('8 Valentin\n*2005'), ['Valentin2005b']);
  eq(n('8 Ostermann K.'), ['Ostermann K.b']);
  eq(n('8 Goldene Hochzeit'), ['Goldene Hochzeitw']);
  eq([n('6 Nikolaus', 12), n('6 Heilige Drei Könige', 1), n('6 Dreikönig', 1), n('24 Heiligabend', 12), n('27 Fronleichnam'), n('28 1. Advent', 11), n('6 Christi Himmelfahrt'), n('28 Ostern', 3), n('29 Ostermontag', 3)].flat(), []);
});
await test('Ereignisarten', () => {
  const l = (type, name, year, mode = 'year') => birthdayLabel(normBirthday({ type, name, year, day: 5, month: 6 }), 2027, mode);
  eq([l('death', 'Otto', 2011), l('death', 'Otto', 2011, 'age'), l('death', 'Otto', 2011, 'none'), l('wedding', 'Eva & Tim', 2015), l('wedding', 'Eva & Tim', 2002), l('wedding', 'Hochzeitstag', 2002), l('nameday', 'Eva', 1990), l('jubilee', 'Firma', 2017), l('event', 'Fest', 2020), l('once', 'Umzug', 2027)],
    ['Otto † 2011', 'Otto † (16 J.)', 'Otto †', 'Hochzeitstag Eva & Tim (12)', 'Silberhochzeit Eva & Tim', 'Hochzeitstag (25)', 'Namenstag Eva', 'Jubiläum Firma (10)', 'Fest (7)', 'Umzug']);
  const all = TYPES.map(([type]) => normBirthday({ name: 'X ' + type, type, day: 5, month: 6, year: 2020 }));
  eq(parseCsv(toCsv(all)).map(b => b.type), TYPES.map(t => t[0]));
  eq(parseCsv('Name;Datum;Art\nFest;1.2.2020;Ereignis')[0].type, 'event');
  eq(mergeBirthdays([], [{ name: 'A', day: 1, month: 1 }, { name: 'A', day: 1, month: 1, type: 'death' }, { name: 'A', day: 1, month: 1 }]).list.length, 2);
  const s = normState({ year: 2027, birthdays: [2026, 2027, 2028].map(year => ({ name: 'T' + year, type: 'once', day: 5, month: 6, year })).concat({ name: 'Otto', type: 'death', day: 7, month: 6 }) });
  eq(dayMap(view(s)).get('2027-06-05').map(i => i.text), ['T2027']);
  for (const design of ['klassisch', 'nacht', 'familie']) ok(renderPage({ ...view(s), design }, 6, { meta: () => null, href: () => null }).join('').includes(design === 'nacht' ? '#5a6672' : '#e2e2ea'), design);
});
await test('Klickflächen nur am Bildschirm', () => {
  const s = normState({ year: 2027 }), c = { meta: () => null, href: () => null };
  for (const format of ['hoch', 'quer']) for (const table of ['rows', 'cols', 'liste']) {
    Object.assign(s.calendars[2027], { format, table });
    const on = renderPage(view(s), 8, c, { screen: true }).join(''), off = renderPage(view(s), 8, c).join('');
    eq([on.split('data-day=').length - 1, /data-edit="title"/.test(on), /data-edit="caption"/.test(on), /hot|ghost/.test(off)], [31, true, true, false]);
  }
});
await test('Kalenderwochen', () => {
  eq([[2027, 1, 1], [2027, 1, 4], [2026, 12, 31], [2024, 12, 30], [2027, 8, 2], [2020, 12, 31]].map(a => isoWeek(...a)), [53, 1, 53, 1, 31, 53]);
  const s = normState({ year: 2027, calendars: { a: { year: 2027, kw: true } } }), c = { meta: () => null, href: () => null };
  for (const table of ['rows', 'cols', 'liste']) { s.calendars.a.table = table; eq((renderPage(view(s), 8, c).join('').match(/>KW \d+</g) || []).sort(), ['>KW 30<', '>KW 31<', '>KW 32<', '>KW 33<', '>KW 34<', '>KW 35<']); }
});
await test('Kalenderdatei .ics', () => {
  const ev = (...l) => ['BEGIN:VEVENT', ...l, 'END:VEVENT'].join('\r\n'), f = t => parseIcs(t).map(b => [b.name, b.day, b.month, b.year, b.type]), y = new Date().getFullYear();
  eq(f(`BEGIN:VCALENDAR\r\n${ev(`DTSTART;VALUE=DATE:${y}0201`, 'RRULE:FREQ=YEARLY', 'SUMMARY:Anna Muster hat Geburtstag')}\r\n${ev('DTSTART:19800304T000000Z', 'SUMMARY:Ben’s Birthday', 'RRULE:FREQ=YEARLY')}\r\n${ev('DTSTART;TZID=Europe/Berlin:20270605T180000', 'SUMMARY:Grillen\\, Garten')}\r\nEND:VCALENDAR`),
    [['Anna Muster', 1, 2, null, 'birthday'], ['Ben', 4, 3, 1980, 'birthday'], ['Grillen, Garten', 5, 6, 2027, 'once']]);
  const l = TYPES.map(([type], i) => normBirthday({ name: `Ä; b, ${'lang '.repeat(9)}${i}`, type, day: 29, month: 2, year: type === 'nameday' ? null : 2000 }));
  eq(f(toIcs(l)), l.map(b => [b.name, b.day, b.month, b.year, b.type]));
});
await test('Kontakt-Exporte', () => {
  eq(short(parseCsv('First Name,Middle Name,Last Name,Birthday\nAnna,,Muster,1980-02-01')), [['Anna Muster', 1, 2, 1980]]);
  eq(short(parseVcf('BEGIN:VCARD\r\nFN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:J=C3=BCrgen=20M=\r\n=C3=BCller\r\nBDAY:1980-02-01\r\nEND:VCARD')), [['Jürgen Müller', 1, 2, 1980]]);
});
await test('Passgenau bei extremen Panoramen', () => { for (const a of [[9, 9, 9, 9], [25, .04], [30]]) ok(exactLayouts(a, 182, 160, 15).length > 0); });
await test('Word-Datei', async () => {
  const p = t => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`;
  const doc = `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${p('September')}<w:tbl><w:tr><w:tc>${p('11 Nora')}${p('*2003')}</w:tc><w:tc>${p('5')}</w:tc></w:tr></w:tbl></w:body></w:document>`;
  const f = new File([await writeZip([{ name: 'word/document.xml', data: doc }])], 'x.docx');
  eq(short(await parseDocx(f)), [['Nora', 11, 9, 2003]]);
});
await test('Zusammenführen', () => { const r = mergeBirthdays([normBirthday({ name: 'Anna', day: 1, month: 1 })], [{ name: 'anna', day: 1, month: 1, year: 1990 }, { name: 'Ben', day: 2, month: 1 }, { name: '', day: 1, month: 1 }]); eq([r.added, r.updated, r.list[0].year], [1, 1, 1990]); });
await test('Beschriftung', () => { const b = normBirthday({ name: 'Anna', day: 1, month: 1, year: 2000 }); eq(['year', 'age', 'both', 'none'].map(m => birthdayLabel(b, 2027, m)), ['Anna *2000', 'Anna (27)', 'Anna *2000 (27)', 'Anna']); });
await test('ZIP Rundreise', async () => { const z = await openZip(await writeZip([{ name: 'ä.txt', data: 'Grüße' }, { name: 'b', data: '' }])); eq(z.names, ['ä.txt', 'b']); eq(new TextDecoder().decode(await z.read('ä.txt')), 'Grüße'); });
await test('Templates je Bildanzahl', () => { for (const n of [1, 2, 3, 4]) ok(BUILTIN.filter(t => t.count === n).length >= 17); eq(new Set(BUILTIN.map(t => t.id)).size, BUILTIN.length); ok(BUILTIN.every(t => t.slots.every(s => s.x >= 0 && s.y >= 0 && s.x + s.w <= 1.001 && s.y + s.h <= 1.001)), 'außerhalb'); });
await test('Verspielte Templates nur bei kindlichen Designs', () => {
  const kid = id => !!BUILTIN.find(t => t.id === id).kid;
  for (let n = 1; n <= 4; n++) { ok(BUILTIN.filter(t => t.count === n && t.kid).length === 16); for (let k = 0; k < 40; k++) ok(!kid(chooseTemplate(n, [], 1.1, []))); }
  ok(kid(chooseTemplate(2, [], 1.1, [], [], () => 0, true)));
  ok(DESIGNS.filter(d => d.kid).length === 42 && new Set(DESIGNS.map(d => d.id)).size === DESIGNS.length);
});
await test('Bildformen bleiben im Rahmen', () => { for (const [s] of SHAPES.filter(([k]) => ['star', 'cloud', 'flower', 'bear', 'balloon', 'cat', 'house', 'egg', 'cookie'].includes(k))) { const n = shapePath(s, 200, 100).match(/-?[\d.]+ -?[\d.]+/g).map(q => q.split(' ').map(Number)); ok(n.every(([x, y]) => Math.abs(x) <= 101 && Math.abs(y) <= 51), s); } });
await test('Passgenau ohne Beschnitt', () => {
  const W = 182, H = 160, g = 5, a = [1.5, .67, .75, 1.33];
  for (let n = 1; n <= 4; n++) for (const l of exactLayouts(a.slice(0, n), W, H, g)) l.slots.forEach((s, i) => { ok(Math.abs((s.w * W - g) / (s.h * H - g) - a[i]) < 1e-6, 'Seitenverhältnis'); ok(s.x > -1e-9 && s.x + s.w < 1 + 1e-9 && s.y > -1e-9 && s.y + s.h < 1 + 1e-9, 'Rand'); });
});
await test('Streuen bleibt im Bereich', () => { for (let k = 0; k < 200; k++) for (const s of scatterLayout([1.5, .6, 1, 2.5].slice(0, 1 + k % 4), 1.1).slots) ok(s.x >= 0 && s.y >= 0 && s.x + s.w <= 1 && s.y + s.h <= 1); });
await test('Template-Wahl vermeidet Nachbarn', () => { const used = []; for (let i = 0; i < 6; i++) used.push(chooseTemplate(3, [], 1.1, used.slice(-4))); for (let i = 1; i < 6; i++) ok(used[i] !== used[i - 1]); });
await test('Füllmodus lässt keine Lücke', () => {
  const meta = { w: 3000, h: 2000 };
  for (let k = 0; k < 400; k++) {
    const im = { ...newImageUse('a'), rot: Math.random() * 360 - 180, scale: 1 + Math.random() * 2, dx: Math.random() * 4 - 2, dy: Math.random() * 4 - 2 }, W = 900, H = 500, p = placeImage(im, meta, W, H), t = -im.rot * Math.PI / 180;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x * W / 2 - p.dx, Y = y * H / 2 - p.dy; ok(Math.abs(X * Math.cos(t) - Y * Math.sin(t)) <= p.w / 2 + .01 && Math.abs(X * Math.sin(t) + Y * Math.cos(t)) <= p.h / 2 + .01); }
  }
});
await test('Zellentext bleibt in der Zelle', () => {
  for (const [w, h] of [[250, 105], [320, 100], [240, 130]]) for (const t of [['Tag der Deutschen Einheit'], ['Donaudampfschifffahrtsgesellschaft'], ['Anna *1980', 'Bernhard *1975', 'Christa *1950', 'Dora *2001', 'Emil *2002', 'Fritz *2003']]) {
    const r = wrapCell(t, w, h, 60, 42, 'Arial', 400, 36, 15);
    for (const l of r.lines) ok(l.x + measure(l.s, 'Arial', 400, r.size) <= w + 1, `zu breit: ${l.s}`);
    ok(42 + (r.lines.length - 1) * r.lh <= h + 1, 'zu hoch');
  }
});
await test('Zustand wird bereinigt', () => {
  const s = normState({ year: 2027, birthdays: [{ name: 'x', day: 31, month: 2 }], templates: [{ name: '<b>', slots: [{ x: 'a', w: 9e9, frame: 'evil' }] }], calendars: { 2027: { design: 'zz', pages: [{ count: 9, slots: [{ id: '"><script>' }] }] }, evil: {} } });
  ok(s.current === '2027' && s.calendars[2027].year === 2027);
  eq([s.birthdays.length, s.calendars[2027].pages.length, s.calendars[2027].design, s.calendars[2027].pages[0].count, s.calendars[2027].pages[0].slots[0], Object.keys(s.calendars), s.templates[0].slots[0].frame], [0, 13, 'klassisch', 4, null, ['2027'], 'none']);
  ok(normTemplate(null) === null);
});
await test('29. Februar im Nichtschaltjahr', () => { const s = normState({ year: 2027, birthdays: [{ name: 'Leap', day: 29, month: 2, year: 2000 }] }); ok(dayMap(view(s)).get('2027-02-28').some(i => i.text.includes('Leap'))); });
await test('Alle Designs × Formate × Monate sind gültiges SVG', () => {
  const s = normState({ year: 2027, birthdays: [{ name: 'A & <B>', day: 3, month: 8, year: 1980 }] });
  for (const d of DESIGNS) for (const format of ['hoch', 'quer']) for (const table of ['rows', 'cols', 'liste', 'auto']) for (let p = 0; p <= 12; p++) {
    Object.assign(s.calendars[2027], { design: d.id, format, table });
    const out = renderPage(view(s), p, { meta: () => null, href: () => null });
    eq(out.length, format === 'quer' && p ? 2 : 1);
    for (const x of out) { ok(!/NaN|undefined|Infinity/.test(x), `${d.id}/${format}/${p}: NaN`); ok(!new DOMParser().parseFromString(x, 'image/svg+xml').querySelector('parsererror'), `${d.id}/${p}: XML`); }
  }
});
await test('PDF-Aufbau', async () => {
  const s = normState({ year: 2027 }), [svg] = renderPage(view(s), 1, { meta: () => null, href: () => null });
  const j = await rasterize(svg, 210, 297), pdf = buildPdf([1, 2].map(() => ({ jpeg: j, w: 210, h: 297, pw: 595.28, ph: 841.89 })));
  const t = new TextDecoder('latin1').decode(await pdf.arrayBuffer()), xr = +/startxref\n(\d+)/.exec(t)[1];
  ok(t.startsWith('%PDF-1.4') && t.slice(xr, xr + 4) === 'xref');
  const offs = [...t.slice(xr).matchAll(/^(\d{10}) 00000 n/gm)].map(m => +m[1]);
  offs.forEach((o, i) => ok(t.slice(o).startsWith(`${i + 1} 0 obj`), 'xref ' + i));
});

document.getElementById('out').textContent = `${log.length - bad}/${log.length} bestanden\n\n${log.join('\n')}`;
window.testResult = { total: log.length, bad, log };
