// Feiertage Bayern: online (zwei Quellen), notfalls rechnerisch. Dazu optionale besondere Tage.
import { isoDate, weekday } from './util.js';

export function easter(y) { // Gauß/Butcher -> [Monat, Tag]
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return [Math.floor(n / 31), (n % 31) + 1];
}
function shift(y, [m, d], days) {
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return isoDate(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function computeBavaria(y) {
  const e = easter(y);
  return [
    [isoDate(y, 1, 1), 'Neujahr'], [isoDate(y, 1, 6), 'Heilige Drei Könige'],
    [shift(y, e, -2), 'Karfreitag'], [shift(y, e, 1), 'Ostermontag'], [isoDate(y, 5, 1), 'Tag der Arbeit'],
    [shift(y, e, 39), 'Christi Himmelfahrt'], [shift(y, e, 50), 'Pfingstmontag'], [shift(y, e, 60), 'Fronleichnam'],
    [isoDate(y, 8, 8), 'Augsburger Friedensfest'], [isoDate(y, 8, 15), 'Mariä Himmelfahrt'],
    [isoDate(y, 10, 3), 'Tag der Deutschen Einheit'], [isoDate(y, 11, 1), 'Allerheiligen'],
    [isoDate(y, 12, 25), '1. Weihnachtstag'], [isoDate(y, 12, 26), '2. Weihnachtstag'],
  ].map(([date, name]) => ({ date, name }));
}

const ALIAS = {
  'Neujahrstag': 'Neujahr', 'Erster Weihnachtstag': '1. Weihnachtstag', 'Zweiter Weihnachtstag': '2. Weihnachtstag',
};
export function cleanDays(list, year) {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .filter(d => d && typeof d.name === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.date) && d.date.startsWith(year + '-'))
    .filter(d => !/^bu(ß|ss)/i.test(d.name.trim())) // in Bayern nur schulfrei, kein gesetzlicher Feiertag
    .map(d => ({ date: d.date, name: (ALIAS[d.name.trim()] || d.name.trim()).slice(0, 60) }))
    .filter(d => !seen.has(d.date + d.name) && seen.add(d.date + d.name))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export const SOURCES = [
  {
    name: 'feiertage-api.de',
    url: y => `https://feiertage-api.de/api/?jahr=${y}&nur_land=BY`,
    parse: j => Object.entries(j).map(([name, v]) => ({ name, date: v?.datum })),
  },
  {
    name: 'date.nager.at',
    url: y => `https://date.nager.at/api/v3/PublicHolidays/${y}/DE`,
    parse: j => j.filter(d => d.global || d.counties?.includes('DE-BY')).map(d => ({ name: d.localName, date: d.date })),
  },
];

export async function fetchHolidays(year, sources = SOURCES) {
  for (const s of sources) {
    try {
      const r = await fetch(s.url(year), { signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const days = cleanDays(s.parse(await r.json()), year);
      if (days.length < 10) throw new Error('unvollständige Antwort');
      return { source: s.name, online: true, days };
    } catch (err) {
      console.warn('Feiertagsquelle nicht nutzbar:', s.name, err.message);
    }
  }
  return { source: 'berechnet', online: false, days: computeBavaria(year) };
}

export const SPECIALS = [
  ['ostern', 'Ostersonntag'], ['pfingsten', 'Pfingstsonntag'], ['muttertag', 'Muttertag'], ['advent', 'Adventssonntage'],
  ['heiligabend', 'Heiligabend und Silvester'], ['fasching', 'Rosenmontag, Fasching, Aschermittwoch'],
  ['valentin', 'Valentinstag'], ['nikolaus', 'Nikolaus'], ['bettag', 'Buß- und Bettag (schulfrei)'],
];
export function specialDays(y, on) {
  const e = easter(y), out = [];
  const add = (key, date, name) => { if (on[key]) out.push({ date, name }); };
  add('ostern', shift(y, e, 0), 'Ostersonntag');
  add('pfingsten', shift(y, e, 49), 'Pfingstsonntag');
  add('muttertag', isoDate(y, 5, 14 - (weekday(y, 5, 14) + 1) % 7), 'Muttertag'); // 2. Sonntag im Mai
  const fourth = 24 - (weekday(y, 12, 24) + 1) % 7;
  for (let i = 0; i < 4; i++) add('advent', shift(y, [12, fourth], -21 + 7 * i), `${i + 1}. Advent`);
  add('heiligabend', isoDate(y, 12, 24), 'Heiligabend');
  add('heiligabend', isoDate(y, 12, 31), 'Silvester');
  add('fasching', shift(y, e, -48), 'Rosenmontag');
  add('fasching', shift(y, e, -47), 'Faschingsdienstag');
  add('fasching', shift(y, e, -46), 'Aschermittwoch');
  add('valentin', isoDate(y, 2, 14), 'Valentinstag');
  add('nikolaus', isoDate(y, 12, 6), 'Nikolaus');
  add('bettag', shift(y, [12, fourth], -32), 'Buß- und Bettag'); // Mittwoch, 11 Tage vor dem 1. Advent
  return out;
}
