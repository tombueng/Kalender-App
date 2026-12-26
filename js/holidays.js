// Feiertage und Schulferien je Bundesland: online, Feiertage notfalls rechnerisch. Dazu optionale besondere Tage.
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

export const LAENDER = [
  ['BW', 'Baden-Württemberg'], ['BY', 'Bayern'], ['BE', 'Berlin'], ['BB', 'Brandenburg'], ['HB', 'Bremen'], ['HH', 'Hamburg'], ['HE', 'Hessen'], ['MV', 'Mecklenburg-Vorpommern'],
  ['NI', 'Niedersachsen'], ['NW', 'Nordrhein-Westfalen'], ['RP', 'Rheinland-Pfalz'], ['SL', 'Saarland'], ['SN', 'Sachsen'], ['ST', 'Sachsen-Anhalt'], ['SH', 'Schleswig-Holstein'], ['TH', 'Thüringen'],
];
export const landName = k => LAENDER.find(l => l[0] === k)?.[1] || '';
export const landKey = (land, year) => `${land}-${year}`;

const buss = y => shift(y, [12, 24 - (weekday(y, 12, 24) + 1) % 7], -32); // Mittwoch, 11 Tage vor dem 1. Advent
export function computeDays(y, land) {
  const e = easter(y), in_ = s => s.split(' ').includes(land), all = true;
  return [
    [all, isoDate(y, 1, 1), 'Neujahr'], [in_('BW BY ST'), isoDate(y, 1, 6), 'Heilige Drei Könige'],
    [(land === 'BE' && y >= 2019) || (land === 'MV' && y >= 2023), isoDate(y, 3, 8), 'Frauentag'],
    [all, shift(y, e, -2), 'Karfreitag'], [land === 'BB', shift(y, e, 0), 'Ostersonntag'], [all, shift(y, e, 1), 'Ostermontag'], [all, isoDate(y, 5, 1), 'Tag der Arbeit'],
    [all, shift(y, e, 39), 'Christi Himmelfahrt'], [land === 'BB', shift(y, e, 49), 'Pfingstsonntag'], [all, shift(y, e, 50), 'Pfingstmontag'],
    [in_('BW BY HE NW RP SL SN TH'), shift(y, e, 60), 'Fronleichnam'],
    [land === 'BY', isoDate(y, 8, 8), 'Augsburger Friedensfest'], [in_('BY SL'), isoDate(y, 8, 15), 'Mariä Himmelfahrt'],
    [land === 'TH' && y >= 2019, isoDate(y, 9, 20), 'Weltkindertag'], [all, isoDate(y, 10, 3), 'Tag der Deutschen Einheit'],
    [y === 2017 || in_('BB MV SN ST TH') || (y >= 2018 && in_('HB HH NI SH')), isoDate(y, 10, 31), 'Reformationstag'],
    [in_('BW BY NW RP SL'), isoDate(y, 11, 1), 'Allerheiligen'], [land === 'SN', buss(y), 'Buß- und Bettag'],
    [all, isoDate(y, 12, 25), '1. Weihnachtstag'], [all, isoDate(y, 12, 26), '2. Weihnachtstag'],
  ].filter(d => d[0]).map(([, date, name]) => ({ date, name }));
}
// Feiertage, die nur in Teilen eines Landes gelten: [Option, Muster, Beschriftung]
export const PARTIAL = {
  BY: [['himmelfahrt', /mari(ä|ae) himmelfahrt/i, 'Mariä Himmelfahrt (15.8.)'], ['friedensfest', /friedensfest/i, 'Augsburger Friedensfest (8.8.)']],
  SN: [['fronleichnam', /fronleichnam/i, 'Fronleichnam (einzelne Gemeinden)']],
  TH: [['fronleichnam', /fronleichnam/i, 'Fronleichnam (einzelne Gemeinden)']],
};

const ALIAS = {
  'Neujahrstag': 'Neujahr', 'Internationaler Frauentag': 'Frauentag', 'Erster Weihnachtstag': '1. Weihnachtstag', 'Zweiter Weihnachtstag': '2. Weihnachtstag',
};
export function cleanDays(list, year, land = 'BY') {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .filter(d => d && typeof d.name === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.date) && d.date.startsWith(year + '-'))
    .filter(d => land === 'SN' || !/^bu(ß|ss)/i.test(d.name.trim())) // außerhalb Sachsens kein gesetzlicher Feiertag
    .filter(d => land !== 'BW' || +year === 2017 || !/^reformationstag/i.test(d.name.trim())) // in Baden-Württemberg nur schulfrei
    .map(d => ({ date: d.date, name: (ALIAS[d.name.trim()] || d.name.trim()).slice(0, 60) }))
    .filter(d => !seen.has(d.date + d.name) && seen.add(d.date + d.name))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export const SOURCES = [
  {
    name: 'feiertage-api.de',
    url: (y, land) => `https://feiertage-api.de/api/?jahr=${y}&nur_land=${land}`,
    parse: j => Object.entries(j).map(([name, v]) => ({ name, date: v?.datum })),
  },
  {
    name: 'date.nager.at',
    url: y => `https://date.nager.at/api/v3/PublicHolidays/${y}/DE`,
    parse: (j, land) => j.filter(d => d.global || d.counties?.includes('DE-' + land)).map(d => ({ name: d.localName, date: d.date })),
  },
];

const getJson = async url => {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
};

// ---------- Schulferien ----------
export function cleanFerien(list) {
  const iso = /^\d{4}-\d\d-\d\d$/, seen = new Set();
  return (Array.isArray(list) ? list : []).filter(d => d && typeof d.name === 'string' && d.name.trim() && iso.test(d.start) && iso.test(d.end) && d.start <= d.end)
    .map(d => ({ name: d.name.trim().slice(0, 60), start: d.start, end: d.end }))
    .filter(d => !seen.has(d.start + d.end) && seen.add(d.start + d.end)).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 60);
}
// Nur allgemeinbildende Schulen (Mecklenburg-Vorpommern) und ohne Sonderregeln für die Nordseeinseln
export const parseFerien = j => j.filter(d => (!d.groups?.length || d.groups.some(g => /-ABS$/.test(g.code))) && !d.comment?.some(c => /insel/i.test(c.text)))
  .map(d => ({ name: d.name?.find(n => n.language === 'DE')?.text || d.name?.[0]?.text, start: d.startDate, end: d.endDate }));
export async function fetchFerien(year, land) {
  const list = cleanFerien(parseFerien(await getJson(`https://openholidaysapi.org/SchoolHolidays?countryIsoCode=DE&subdivisionCode=DE-${land}&languageIsoCode=DE&validFrom=${year}-01-01&validTo=${year}-12-31`)));
  return { source: 'openholidaysapi.org', list };
}

export async function fetchHolidays(year, land, sources = SOURCES) {
  for (const s of sources) {
    try {
      const days = cleanDays(s.parse(await getJson(s.url(year, land)), land), year, land);
      if (days.length < 9) throw new Error('unvollständige Antwort');
      return { source: s.name, online: true, days };
    } catch (err) {
      console.warn('Feiertagsquelle nicht nutzbar:', s.name, err.message);
    }
  }
  return { source: 'berechnet', online: false, days: computeDays(year, land) };
}

export const SPECIALS = [
  ['ostern', 'Ostersonntag'], ['pfingsten', 'Pfingstsonntag'], ['muttertag', 'Muttertag'], ['advent', 'Adventssonntage'],
  ['heiligabend', 'Heiligabend und Silvester'], ['fasching', 'Rosenmontag, Fasching, Aschermittwoch'],
  ['valentin', 'Valentinstag'], ['nikolaus', 'Nikolaus'], ['bettag', 'Buß- und Bettag'],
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
  add('bettag', buss(y), 'Buß- und Bettag');
  return out;
}
