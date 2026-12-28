// Blatt-Designs. Maße in 1/10 mm. Schriften: nur lokal installierte, mit Ersatzketten.
import { kidDesigns } from './kinder.js';
import { moreKidDesigns } from './kinder2.js';

const F = {
  kristen: "'Kristen ITC','Segoe Print','Chalkboard SE','Comic Sans MS',cursive",
  lucida: "'Lucida Handwriting','Segoe Script','Apple Chancery','Snell Roundhand','Comic Sans MS',cursive",
  rounded: "'Arial Rounded MT Bold','Arial Rounded MT','Helvetica Rounded','Nunito',Arial,sans-serif",
  sans: "'Segoe UI','Helvetica Neue',Roboto,Arial,sans-serif",
  serif: "'Palatino Linotype','Book Antiqua',Palatino,Georgia,serif",
  georgia: "Georgia,'Times New Roman',serif",
};

const BASE = {
  table: 'rows', bg: '#ffffff', ink: '#000000', titleFont: F.kristen, titleColor: '#000000', titleWeight: 400,
  headFont: F.kristen, headBg: '#ffffff', headInk: '#000000', headWeight: 400,
  numFont: F.rounded, numWeight: 700, textFont: F.rounded, textWeight: 400, capFont: F.lucida, capColor: '#000000',
  red: '#ff0000', line: '#000000', lineW: 9, inner: 'all', cellBg: '#ffffff', emptyBg: '#d9d9d9', weekendBg: null, holidayBg: null,
  bdayBg: '#ffff66', bdayInk: '#000000', eventBg: '#e5b8b7', eventInk: '#c00000', deathBg: '#e2e2ea', deathInk: '#3c3c52', ferien: '#5fb3a6', ferienInk: '#1f6e62', specialInk: '#ff0000', deco: null,
};

const SEASON = ['#3f6c8f', '#5b6fa3', '#4f8a5b', '#6a9a3a', '#c2577a', '#c98a12', '#d4611f', '#b8483a', '#a5642a', '#9a4a1f', '#6d5a72', '#2f6b52'];

const strip = (y, w, id) =>
  `<defs><pattern id="${id}" width="70" height="120" patternUnits="userSpaceOnUse" patternTransform="translate(0 ${y})"><rect width="70" height="120" fill="#fff"/><path d="M35 0L70 60L35 120L0 60Z" fill="#2a7fc9"/></pattern></defs><rect x="0" y="${y}" width="${w}" height="60" fill="url(#${id})"/>`;

export const DESIGNS = [
  { ...BASE, id: 'klassisch', name: 'Klassisch (Standard)' },
  {
    ...BASE, id: 'geburtstag', name: 'Geburtstagskalender', table: 'cols', titleFont: F.lucida, headFont: F.lucida, headBg: '#d9d9d9', headWeight: 700,
    numFont: F.lucida, textFont: F.lucida, textWeight: 700, red: '#c00000', specialInk: '#c00000', bdayBg: '#ccff33',
  },
  {
    ...BASE, id: 'modern', name: 'Modern', table: 'cols', titleFont: F.sans, titleWeight: 300, titleColor: '#1f2933', headFont: F.sans, headWeight: 600,
    headInk: '#5f6b76', numFont: F.sans, numWeight: 600, textFont: F.sans, capFont: F.sans, capColor: '#5f6b76', ink: '#1f2933', red: '#d1382c', specialInk: '#5f6b76',
    line: '#c9d0d6', lineW: 3, inner: 'rows', emptyBg: '#ffffff', weekendBg: '#f4f6f7', bdayBg: '#d8efe6', bdayInk: '#0d5a41', eventBg: '#fbe3dc', eventInk: '#9c3b22',
  },
  {
    ...BASE, id: 'elegant', name: 'Elegant', titleFont: F.serif, titleColor: '#3b2f22', headFont: F.serif, headInk: '#8a6a34', headBg: '#fbf8f1', headWeight: 700,
    numFont: F.serif, textFont: F.serif, capFont: F.serif, capColor: '#6b5a42', ink: '#3b2f22', red: '#9c2f2a', specialInk: '#8a6a34', bg: '#fffdf8', cellBg: '#fffdf8',
    line: '#c6ab74', lineW: 3, emptyBg: '#f3ecdd', bdayBg: '#f0e0b6', bdayInk: '#3b2f22', eventBg: '#ecd3cd', eventInk: '#7c2622',
    deco: (w, h) => `<rect x="55" y="55" width="${w - 110}" height="${h - 110}" fill="none" stroke="#c6ab74" stroke-width="5"/><rect x="68" y="68" width="${w - 136}" height="${h - 136}" fill="none" stroke="#c6ab74" stroke-width="1.8"/>`,
  },
  {
    ...BASE, id: 'bayern', name: 'Weiß-Blau', titleFont: F.georgia, titleColor: '#0f5a9c', titleWeight: 700, headFont: F.georgia, headWeight: 700, headBg: '#2a7fc9', headInk: '#ffffff',
    numFont: F.georgia, textFont: F.georgia, capFont: F.georgia, capColor: '#0f5a9c', line: '#2a7fc9', lineW: 5, emptyBg: '#e3eff9', red: '#c4161c', specialInk: '#0f5a9c',
    bdayBg: '#fff0a8', eventBg: '#f6d5d3', eventInk: '#a01216', deco: (w, h, m, p) => strip(0, w, p + 'a') + strip(h - 60, w, p + 'b'),
  },
  {
    ...BASE, id: 'jahreszeiten', name: 'Jahreszeiten', table: 'cols', titleFont: F.kristen, headFont: F.sans, headWeight: 700, headInk: '#ffffff', numFont: F.sans, textFont: F.sans, capFont: F.sans,
    line: '#ffffff', lineW: 8, emptyBg: '#ffffff', capColor: '#444444', red: '#c81e1e', specialInk: '#c81e1e', bdayBg: '#ffe27a', eventBg: '#f7c6cf', eventInk: '#8f1d35',
    season: SEASON, deco: (w, h, m) => `<rect x="0" y="0" width="${w}" height="45" fill="${SEASON[m]}"/>`,
  },
  {
    ...BASE, id: 'nacht', name: 'Dunkel', table: 'cols', bg: '#1d2329', ink: '#eef1f3', titleFont: F.sans, titleWeight: 300, titleColor: '#ffffff', headFont: F.sans, headBg: '#1d2329', headInk: '#9fb0bd', headWeight: 600,
    numFont: F.sans, textFont: F.sans, capFont: F.sans, capColor: '#c5d0d8', cellBg: '#29313a', emptyBg: '#1d2329', line: '#1d2329', lineW: 8, red: '#ff8a7a', specialInk: '#ffc9a3',
    bdayBg: '#e5c453', bdayInk: '#1d2329', eventBg: '#b8586a', eventInk: '#ffffff', deathBg: '#5a6672', deathInk: '#ffffff', ferien: '#4fae9f', ferienInk: '#8fdccf',
  },
  {
    ...BASE, id: 'bunt', name: 'Kunterbunt', titleFont: F.kristen, titleColor: '#7a3db8', headFont: F.kristen, headInk: '#ffffff', headWeight: 700, headBg: ['#e4572e', '#f08a24', '#c99a00', '#4f9d4a', '#2b8fb3', '#5865c0', '#a0459f'],
    numFont: F.rounded, textFont: F.rounded, capFont: F.kristen, line: '#5b4a7a', lineW: 5, emptyBg: '#f3edfb', bdayBg: '#ffe45c', eventBg: '#ffc7dc', eventInk: '#a0195a', specialInk: '#7a3db8',
    deco: (w, h) => [['#e4572e', 90, 120, 34], ['#4f9d4a', 190, 70, 18], ['#2b8fb3', 75, 230, 16], ['#f08a24', w - 100, 110, 30], ['#a0459f', w - 200, 180, 18], ['#c99a00', w - 85, 235, 14]]
      .map(([c, x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join(''),
  },
  {
    ...BASE, id: 'familie', name: 'Familienliste', table: 'liste', titleFont: F.sans, titleWeight: 600, titleColor: '#1b4d5c', numFont: F.sans, textFont: F.sans, capFont: F.sans, capColor: '#41606a', ink: '#17343d',
    line: '#c3d3d8', lineW: 3, weekendBg: '#e8f0f2', red: '#c8372d', specialInk: '#c8372d', bdayBg: '#ffe08a', eventBg: '#f6cfd6', eventInk: '#8a1f3a',
  },
  {
    ...BASE, id: 'kraft', name: 'Kraftpapier', table: 'liste', bg: '#d9bf98', cellBg: '#e6d2b1', weekendBg: '#d3b588', emptyBg: '#d9bf98', titleColor: '#3a2614', numFont: F.kristen, textFont: F.kristen, capFont: F.kristen, capColor: '#3a2614', ink: '#3a2614',
    line: '#8b6a42', lineW: 3, red: '#9c1f12', specialInk: '#9c1f12', bdayBg: '#fff4d6', bdayInk: '#3a2614', eventBg: '#e9b9a4', eventInk: '#7a1c10',
  },
  {
    ...BASE, id: 'gross', name: 'Groß und klar', table: 'cols', numScale: 1.35, titleFont: F.sans, titleWeight: 700, headFont: F.sans, headWeight: 700, headBg: '#000000', headInk: '#ffffff', numFont: F.sans, textFont: F.sans, textWeight: 700, capFont: F.sans,
    line: '#000000', lineW: 5, emptyBg: '#ffffff', weekendBg: '#efefef', red: '#c00000', specialInk: '#c00000', bdayBg: '#ffe600',
  },
  {
    ...BASE, id: 'zeitung', name: 'Zeitung', table: 'cols', titleFont: F.georgia, titleWeight: 700, headFont: F.georgia, headWeight: 700, numFont: F.georgia, textFont: F.georgia, capFont: F.georgia, capColor: '#333333', ink: '#111111',
    line: '#111111', lineW: 3, inner: 'rows', emptyBg: '#ffffff', red: '#8c1a1a', specialInk: '#555555', ferien: '#9a9a9a', ferienInk: '#555555', bdayBg: '#e6e6e6', eventBg: '#e6e6e6', eventInk: '#111111',
    deco: (w, h, m, p) => (p.endsWith('b') ? '' : `<path d="M140 62H${w - 140}M140 312H${w - 140}" stroke="#111" stroke-width="9"/><path d="M140 76H${w - 140}M140 298H${w - 140}" stroke="#111" stroke-width="2.5"/>`),
  },
  {
    ...BASE, id: 'salbei', name: 'Salbei', table: 'cols', bg: '#f1f4ec', cellBg: '#ffffff', titleFont: F.serif, titleColor: '#4a5d43', headFont: F.serif, headWeight: 700, headBg: '#8ba283', headInk: '#ffffff', numFont: F.serif, textFont: F.serif, capFont: F.serif, capColor: '#4a5d43', ink: '#2f3b2b',
    line: '#b9c7b2', lineW: 3, emptyBg: '#e4eadd', weekendBg: '#f5f8f1', red: '#a8443a', specialInk: '#6a7d3a', bdayBg: '#f2dfa3', eventBg: '#eccfc6', eventInk: '#8a3a2c',
  },
  {
    ...BASE, id: 'retro', name: 'Retro', table: 'cols', bg: '#fbf1dc', cellBg: '#fffaf0', titleFont: F.rounded, titleColor: '#a3401f', headFont: F.rounded, headBg: '#d9782d', headInk: '#ffffff', numFont: F.rounded, textFont: F.rounded, capFont: F.rounded, capColor: '#6b3a1e', ink: '#4a2a18',
    line: '#e3b778', lineW: 5, emptyBg: '#f5e2bd', red: '#c4321b', specialInk: '#a3401f', bdayBg: '#ffd45e', eventBg: '#f0b69c', eventInk: '#8a2412',
    deco: (w, h) => ['#5b2f1a', '#a3401f', '#d9782d', '#efb23e'].map((c, i) => `<rect x="${22 + i * 22}" y="0" width="22" height="${h}" fill="${c}"/>`).join(''),
  },
  {
    ...BASE, id: 'meer', name: 'Meer', table: 'cols', bg: '#f4fafb', cellBg: '#ffffff', titleFont: F.lucida, titleColor: '#12586f', headFont: F.sans, headWeight: 700, headBg: '#2b8aa3', headInk: '#ffffff', numFont: F.sans, textFont: F.sans, capFont: F.lucida, capColor: '#12586f', ink: '#123c4a',
    line: '#a9d3dd', lineW: 4, emptyBg: '#ddf0f4', weekendBg: '#f0f9fb', red: '#d0432f', specialInk: '#12586f', bdayBg: '#ffe7a0', eventBg: '#fbd0c4', eventInk: '#a03420',
    deco: (w, h) => [['#bfe3ea', 88, 0], ['#6fbccd', 62, 70], ['#2b8aa3', 36, 35]].map(([c, up, off]) => {
      let d = `M${-off} ${h}V${h - up}`;
      for (let x = -off; x < w; x += 140) d += 'q35 -34 70 0t70 0';
      return `<path d="${d}V${h}Z" fill="${c}"/>`;
    }).join(''),
  },
  {
    ...BASE, id: 'berge', name: 'Berge', titleFont: F.serif, titleWeight: 700, titleColor: '#22384a', headFont: F.serif, headWeight: 700, headBg: '#3f5d73', headInk: '#ffffff', numFont: F.serif, textFont: F.serif, capFont: F.serif, capColor: '#3f5d73', ink: '#22384a',
    line: '#8fa5b4', lineW: 4, emptyBg: '#e3eaef', red: '#b8342a', specialInk: '#3f5d73', bdayBg: '#fbe39a', eventBg: '#f1cdc6', eventInk: '#8d2a20',
    deco: (w, h, m, p) => (p.endsWith('b') ? '' : [['#e4ecf1', [0, 210, .12, 110, .22, 190, .36, 60, .5, 200, .64, 90, .78, 190, .9, 70, 1, 180]], ['#d2dee6', [0, 270, .16, 190, .3, 275, .45, 170, .6, 270, .74, 180, .88, 265, 1, 200]]]
      .map(([c, q]) => { let d = 'M0 325'; for (let i = 0; i < q.length; i += 2) d += `L${q[i] * w} ${q[i + 1]}`; return `<path d="${d}L${w} 325Z" fill="${c}"/>`; }).join('')),
  },
  {
    ...BASE, id: 'blumen', name: 'Blumenwiese', titleFont: F.lucida, titleColor: '#8b3a62', headFont: F.lucida, headBg: '#f6dfe9', headInk: '#8b3a62', capColor: '#8b3a62', ink: '#3d2431', numFont: F.sans, textFont: F.sans,
    line: '#d79ab6', lineW: 4, emptyBg: '#fbf0f5', red: '#c4213f', specialInk: '#8b3a62', bdayBg: '#fff0a3', eventBg: '#f4c3d6', eventInk: '#8b1f4c',
    deco: (w, h) => [[95, 110, 46, '#e77fa7'], [215, 80, 30, '#f2b544'], [80, 235, 28, '#9a7fd1'], [w - 95, 110, 46, '#9a7fd1'], [w - 215, 80, 30, '#e77fa7'], [w - 80, 235, 28, '#f2b544']]
      .map(([x, y, r, c]) => `<g transform="translate(${x} ${y})">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="0" cy="${-r * .75}" rx="${r * .4}" ry="${r * .62}" fill="${c}" fill-opacity=".85" transform="rotate(${a})"/>`).join('')}<circle r="${r * .34}" fill="#f7d44c"/></g>`).join(''),
  },
  {
    ...BASE, id: 'pastell', name: 'Pastell', table: 'cols', titleFont: F.rounded, headFont: F.rounded, headInk: '#ffffff', numFont: F.rounded, textFont: F.rounded, capFont: F.rounded, capColor: '#555555', ink: '#333333',
    line: '#ffffff', lineW: 7, red: '#c93a4b', specialInk: '#c93a4b', bdayBg: '#fff2a8', eventBg: '#ffd0da', eventInk: '#9c2745', season: SEASON, pastel: true,
  },
  ...kidDesigns(BASE, F),
  ...moreKidDesigns(BASE, F),
];
export function getDesign(id, month = 0) {
  const d = DESIGNS.find(x => x.id === id) || DESIGNS[0];
  if (!d.season) return d;
  const c = d.season[month];
  if (d.pastel) return { ...d, titleColor: c, headBg: c, bg: c + '20', cellBg: '#ffffff', emptyBg: c + '18' };
  return { ...d, titleColor: c, headBg: c, cellBg: c + '1c' };
}
