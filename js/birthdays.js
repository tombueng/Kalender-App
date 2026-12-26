// Geburtstage: Normalisierung und Import aus CSV/Text, vCard, JSON und Word-Kalenderblättern.
import { uid, num, clamp, MONTHS, daysInMonth, pad2 } from './util.js';
import { openZip } from './zip.js';

// Ereignisarten: [Schlüssel, Bezeichnung]
export const TYPES = [['birthday', 'Geburtstag'], ['death', 'Todestag'], ['wedding', 'Hochzeitstag'], ['anniversary', 'Jahrestag'], ['jubilee', 'Jubiläum'], ['nameday', 'Namenstag'], ['baptism', 'Tauftag'], ['once', 'Termin (einmalig)'], ['event', 'Sonstiges']];
export const typeLabel = t => TYPES.find(x => x[0] === t)?.[1] || 'Sonstiges';
// Art aus freiem Text ableiten (CSV-Spalte „Art“ oder Eintrag im Kalenderblatt)
export function guessType(s) {
  const hit = [[/todestag|gestorben|verstorben|sterbetag/i, 'death'], [/hochzeit/i, 'wedding'], [/jubil/i, 'jubilee'], [/jahrestag/i, 'anniversary'], [/namenstag/i, 'nameday'], [/(^|\s)tauf(e|tag)(\s|$)/i, 'baptism']].find(([re]) => re.test(s));
  return hit ? hit[1] : 'birthday';
}
const csvType = s => (/^termin/i.test(s) ? 'once' : /ereignis|event|sonstig/i.test(s) ? 'event' : guessType(s));

export function normBirthday(b) {
  if (!b || typeof b !== 'object') return null;
  const name = String(b.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const month = Math.round(num(b.month, 0)), day = Math.round(num(b.day, 0));
  if (!name || month < 1 || month > 12 || day < 1 || day > daysInMonth(2024, month)) return null;
  const y = Math.round(num(b.year, 0)), type = TYPES.some(t => t[0] === b.type) ? b.type : 'birthday';
  return {
    id: typeof b.id === 'string' && /^[\w-]{1,60}$/.test(b.id) ? b.id : uid(), name, day, month,
    year: y >= 1800 && y <= 2200 ? y : null,
    type, died: type === 'birthday' && !!b.died,
  };
}
// Geburtstag, Todestag und Termine sind eigene Einträge, auch wenn Name und Tag gleich sind
const key = b => `${b.name.toLowerCase().replace(/[\s.]+/g, '')}|${b.month}|${b.day}|${{ birthday: 'g', death: 't', once: 'o' + b.year }[b.type] || 'e'}`;

// Führt neue Einträge zusammen; ergänzt fehlende Jahrgänge statt zu duplizieren.
export function mergeBirthdays(existing, incoming) {
  const map = new Map(existing.map(b => [key(b), b]));
  let added = 0, updated = 0;
  for (const raw of incoming) {
    const b = normBirthday(raw);
    if (!b) continue;
    const old = map.get(key(b));
    if (!old) { map.set(key(b), b); added++; }
    else if ((!old.year && b.year) || (b.died && !old.died)) {
      map.set(key(b), { ...old, year: old.year || b.year, died: old.died || b.died });
      updated++;
    }
  }
  return { list: sortBirthdays([...map.values()]), added, updated };
}
export const sortBirthdays = l => l.sort((a, b) => a.month - b.month || a.day - b.day || a.name.localeCompare(b.name, 'de'));

export function parseDate(s) {
  s = String(s).trim();
  let m = /^(\d{4})-?(\d\d)-?(\d\d)/.exec(s);
  if (m) return { year: +m[1], month: +m[2], day: +m[3] };
  m = /^--(\d\d)-?(\d\d)/.exec(s);
  if (m) return { year: null, month: +m[1], day: +m[2] };
  m = /^(\d{1,2})\s*[./-]\s*(\d{1,2})\s*(?:[./-]\s*(\d{4}|\d{2})?)?(?!\d)/.exec(s);
  if (!m) {
    m = /^(\d{1,2})\.?\s*([A-Za-zäÄ]{3,})\.?\s*(\d{4})?/.exec(s);
    const mi = m ? MONTHS.findIndex(n => n.toLowerCase().startsWith(m[2].toLowerCase().slice(0, 3))) : -1;
    return mi < 0 ? null : { day: +m[1], month: mi + 1, year: m[3] ? +m[3] : null };
  }
  let year = m[3] ? +m[3] : null;
  if (m[3]?.length === 2) year += year > new Date().getFullYear() % 100 ? 1900 : 2000;
  return { day: +m[1], month: +m[2], year };
}

function splitCsv(text, sep) {
  const rows = [[]];
  let cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c;
    } else if (c === '"' && !cur.trim()) { q = true; cur = ''; }
    else if (c === sep) { rows.at(-1).push(cur.trim()); cur = ''; }
    else if (c === '\n') { rows.at(-1).push(cur.trim()); cur = ''; rows.push([]); }
    else if (c !== '\r') cur += c;
  }
  rows.at(-1).push(cur.trim());
  return rows.filter(r => r.some(Boolean));
}

export function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const count = c => text.split(c).length;
  const sep = [';', '\t', ','].reduce((a, b) => (count(b) > count(a) ? b : a));
  const rows = splitCsv(text, sep);
  if (!rows.length) return [];
  const head = rows[0].map(c => c.toLowerCase());
  const col = re => head.findIndex(c => re.test(c));
  const cDate = col(/datum|geburtstag|geboren|birthday|date/), cFirst = col(/vorname|first/), cLast = col(/nachname|familienname|last/);
  let cName = col(/^(name|voller name|vollständiger name|full name|anzeigename|display name|wer)$/);
  if (cName < 0 && cFirst < 0 && cLast < 0) cName = col(/name/); // Google/Outlook: „Middle Name“ ist nicht der Name
  const cD = col(/^tag$|^day$/), cM = col(/^monat$|^month$/), cY = col(/jahr|year/), cT = col(/^art$|^typ/), cX = col(/verstorben|†/);
  const hasHead = (cDate >= 0 || (cD >= 0 && cM >= 0)) && (cName >= 0 || cFirst >= 0 || cLast >= 0);
  const out = [];
  for (const r of hasHead ? rows.slice(1) : rows) {
    let date, name, extra = {};
    if (hasHead) {
      date = cD >= 0 && cM >= 0 ? { day: +r[cD], month: +r[cM], year: null } : parseDate(r[cDate] || '');
      if (date && cY >= 0 && r[cY]) date.year = +r[cY];
      name = cName >= 0 ? r[cName] : [r[cFirst], r[cLast]].filter(Boolean).join(' ');
      extra = { type: csvType(r[cT] || ''), died: /^(ja|x|1|true|†)/i.test(r[cX] || '') };
    } else {
      const i = r.findIndex(c => parseDate(c));
      if (i < 0) continue;
      date = parseDate(r[i]);
      const rest = r[i].replace(/^[\d.\-/\s]+/, '');
      name = r.filter((c, j) => j !== i && c && !/^\d+$/.test(c)).slice(0, 2).join(' ') || rest;
      const y = r.find((c, j) => j !== i && /^(1[89]|20)\d\d$/.test(c));
      if (!date.year && y) date.year = +y;
    }
    const b = date && normBirthday({ ...date, ...extra, name });
    if (b) out.push(b);
  }
  return out;
}

// ---------- Kalenderdateien (.ics) ----------
export function parseIcs(text) {
  return text.replace(/\r?\n[ \t]/g, '').split(/END:VEVENT/i).slice(0, -1).map(ev => {
    ev = ev.slice(ev.search(/BEGIN:VEVENT/i));
    const get = k => new RegExp(`^${k}(?:;[^:\\n]*)?:(.*)$`, 'im').exec(ev)?.[1].trim() || '';
    const d = /^(\d{4})(\d\d)(\d\d)/.exec(get('DTSTART')), yearly = /FREQ=YEARLY/i.test(get('RRULE'));
    if (!d) return null;
    const raw = get('SUMMARY').replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim(), birth = /geburtstag|birthday/i.test(raw);
    const guess = guessType(raw), type = birth ? 'birthday' : guess !== 'birthday' ? guess : yearly ? 'event' : 'once';
    const label = type === 'birthday' ? null : typeLabel(type) + ' ';
    const name = birth ? raw.replace(/\s*hat\s+geburtstag.*$/i, '').replace(/(['’]?s)?\s+(geburtstag|birthday).*$/i, '').replace(/^geburtstag(\s+von)?:?\s*/i, '') : label && raw.startsWith(label) ? raw.slice(label.length) : raw;
    // Kalender beginnen Serien oft erst im laufenden Jahr: dann ist das echte Jahr unbekannt
    const y = +d[1], year = type === 'once' || y < new Date().getFullYear() - 1 ? y : null;
    return normBirthday({ name, day: +d[3], month: +d[2], year: y === 1604 ? null : year, type }); // 1604 = „ohne Jahr“ bei Apple
  }).filter(Boolean);
}
export function toIcs(list) {
  const q = s => s.replace(/[\\;,]/g, '\\$&'), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const fold = l => { let out = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kalender-App//DE', ...list.flatMap(b => {
    const y = b.year || 1604, name = b.type === 'event' || b.type === 'once' || b.name.includes(typeLabel(b.type)) ? b.name : `${typeLabel(b.type)} ${b.name}`; // 1604 ist ein Schaltjahr
    return ['BEGIN:VEVENT', `UID:${b.id}@kalender-app`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${y}${pad2(b.month)}${pad2(b.day)}`, fold('SUMMARY:' + q(name)), ...(b.type === 'once' && b.year ? [] : ['RRULE:FREQ=YEARLY']), 'TRANSP:TRANSPARENT', 'END:VEVENT'];
  }), 'END:VCALENDAR', ''].join('\r\n');
}

export function parseVcf(text) {
  return text.replace(/\r?\n[ \t]/g, '').replace(/=\r?\n/g, '').split(/END:VCARD/i).map(card => {
    const get = k => {
      const m = new RegExp(`^(?:item\\d+\\.)?${k}((?:;[^:\\n]*)?):(.*)$`, 'im').exec(card);
      if (!m || !/quoted-printable/i.test(m[1])) return m?.[2].trim();
      const bytes = [...m[2].trim().matchAll(/=([\dA-F]{2})|([^=])/gi)].flatMap(([, hex, c]) => (hex ? [parseInt(hex, 16)] : [...new TextEncoder().encode(c)]));
      return new TextDecoder().decode(new Uint8Array(bytes));
    };
    const date = parseDate(get('BDAY') || ''), n = get('FN') || (get('N') || '').split(';').slice(0, 2).reverse().join(' ');
    return date && normBirthday({ ...date, name: n.replace(/\\([,;\\])/g, '$1') });
  }).filter(Boolean);
}

const HOLIDAY = /^(neujahr(stag)?|((hl\.?|heilige)\s*)?(drei|3)[\s-]*k[öo]nig(e|stag)?|karfreitag|oster(n|[\s-]*(sonntag|montag))|pfingst(en|[\s-]*(sonntag|montag))|\S*leichnam|(christi|mari(ä|ae))\s.+|muttertag|vatertag|tag der .+|allerheiligen|allerseelen|(\d\.\s*)?advent(ssonntag)?|(\d\.\s*)?weihnacht(en|s[\s-]*(tag|feiertag))|heilig(er)?[\s-]*abend|nikolaustag|fasching(s[\s-]*dienstag)?|rosenmontag|aschermittwoch|valentinstag|\S*\s*friedensfest|bu(ß|ss)-?\s.*bettag|totensonntag|volkstrauertag|(beginn|ende)?\s*(der\s*)?(sommer|winter)zeit)$/i;

// Zelle eines Kalenderblatts, z. B. "14 Anna\n*2001" oder "6 Lea B.\nKai *1991"
export function parseCell(text, month) {
  const m = /^\s*(\d{1,2})(?!\d)\s*\.?([\s\S]*)$/.exec(text);
  if (!m) return [];
  const day = +m[1], out = [];
  const body = m[2].replace(/-\s*(?=[a-zäöü])/g, '').replace(/\n\s*-\s*(?=[a-zäöü])/g, '');
  for (const line of body.split('\n').map(s => s.trim()).filter(Boolean)) {
    const born = /\*\s*([\d.]+)/.exec(line), died = /[+†]/.test(line);
    const name = line.replace(/\*\s*[\d.]+/g, ' ').replace(/[+†]\s*[\d.]*/g, ' ').replace(/^\s*\*/, '').replace(/\s+/g, ' ').trim();
    const year = born ? +(/(\d{4})$/.exec(born[1])?.[1] || 0) : 0;
    if (/[A-Za-zÄÖÜäöüß]/.test(name)) {
      const holiday = !year && !died && (HOLIDAY.test(name) || (day === 6 && /^nikolaus$/i.test(name)) || (day === 31 && /^silvester$/i.test(name)));
      out.push({ name, day, month, year, died, holiday, type: guessType(name) });
    } else if (out.length) { // Zeile nur mit *Jahrgang oder †: gehört zum Namen davor, der damit sicher eine Person ist
      const p = out.at(-1);
      if (year || died) p.holiday = false;
      p.year = p.year || year;
      p.died = p.died || died;
    }
  }
  return out.filter(b => !b.holiday).map(normBirthday).filter(Boolean);
}

export async function parseDocx(file) {
  const zip = await openZip(file);
  const xml = await zip.read('word/document.xml');
  if (!xml) throw new Error('Keine Word-Datei.');
  const doc = new DOMParser().parseFromString(new TextDecoder().decode(xml), 'application/xml');
  const all = (n, tag) => [...n.getElementsByTagNameNS('*', tag)];
  const text = p => all(p, '*').map(n => (n.localName === 't' ? n.textContent : n.localName === 'br' ? '\n' : '')).join('');
  const findMonth = s => MONTHS.findIndex(m => s.toLowerCase().includes(m.toLowerCase())) + 1;
  const outside = all(doc, 'p').filter(p => !hasTable(p)).map(text).join(' ');
  const month = findMonth(outside) || findMonth(file.name.normalize('NFC'));
  if (!month) throw new Error('Monat nicht erkannt.');
  return all(doc, 'tc').flatMap(tc => parseCell(all(tc, 'p').map(text).join('\n'), month));
}
function hasTable(n) { for (let p = n.parentNode; p; p = p.parentNode) if (p.localName === 'tbl') return true; return false; }

async function readText(file) {
  const buf = await file.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder('windows-1252').decode(buf); }
}
export async function parseFile(file) {
  const n = file.name.toLowerCase();
  if (n.endsWith('.docx')) return parseDocx(file);
  const t = await readText(file);
  if (n.endsWith('.vcf')) return parseVcf(t);
  if (n.endsWith('.ics')) return parseIcs(t);
  if (n.endsWith('.json')) {
    const j = JSON.parse(t);
    return (Array.isArray(j) ? j : j.birthdays || []).map(normBirthday).filter(Boolean);
  }
  return parseCsv(t);
}

export function toCsv(list) {
  const q = s => (/[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return '\uFEFFName;Tag;Monat;Jahr;Art;Verstorben\r\n' + list.map(b =>
    [q(b.name), b.day, b.month, b.year || '', typeLabel(b.type), b.died ? 'ja' : ''].join(';')).join('\r\n') + '\r\n';
}
export const fmtDay = b => `${pad2(b.day)}.${pad2(b.month)}.`;

const WEDDINGS = { 25: 'Silberhochzeit', 50: 'Goldene Hochzeit', 60: 'Diamantene Hochzeit', 65: 'Eiserne Hochzeit', 70: 'Gnadenhochzeit' };
export function birthdayLabel(b, year, mode) {
  const since = b.year && mode !== 'none' && year > b.year ? year - b.year : 0;
  if (b.type === 'death') {
    let s = /todestag|†/i.test(b.name) ? b.name : b.name + ' †';
    if (b.year && (mode === 'year' || mode === 'both')) s += ` ${b.year}`;
    return s + (since && mode !== 'year' ? ` (${since} J.)` : '');
  }
  if (['wedding', 'anniversary', 'jubilee', 'nameday', 'baptism'].includes(b.type)) {
    const named = /hochzeit|jahrestag|jubil|namenstag|(^|\s)tauf(e|tag)(\s|$)/i.test(b.name);
    if (b.type === 'wedding' && WEDDINGS[since] && !named) return `${WEDDINGS[since]} ${b.name}`;
    return (named ? '' : typeLabel(b.type) + ' ') + b.name + (since && b.type !== 'nameday' ? ` (${since})` : '');
  }
  let s = b.name + (b.died ? ' †' : '');
  if (b.type === 'birthday' && b.year) {
    const age = year - b.year;
    if (mode === 'year' || mode === 'both' || (mode === 'age' && b.died)) s += ` *${b.year}`;
    if ((mode === 'age' || mode === 'both') && !b.died && age > 0) s += ` (${clamp(age, 0, 150)})`;
  } else if (b.type === 'event' && since) s += ` (${since})`;
  return s;
}
