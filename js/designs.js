// Blatt-Designs. Maße in 1/10 mm. Schriften: nur lokal installierte, mit Ersatzketten.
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
  bdayBg: '#ffff66', bdayInk: '#000000', eventBg: '#e5b8b7', eventInk: '#c00000', specialInk: '#ff0000', deco: null,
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
    bdayBg: '#e5c453', bdayInk: '#1d2329', eventBg: '#b8586a', eventInk: '#ffffff',
  },
  {
    ...BASE, id: 'bunt', name: 'Kunterbunt', titleFont: F.kristen, titleColor: '#7a3db8', headFont: F.kristen, headInk: '#ffffff', headWeight: 700, headBg: ['#e4572e', '#f08a24', '#c99a00', '#4f9d4a', '#2b8fb3', '#5865c0', '#a0459f'],
    numFont: F.rounded, textFont: F.rounded, capFont: F.kristen, line: '#5b4a7a', lineW: 5, emptyBg: '#f3edfb', bdayBg: '#ffe45c', eventBg: '#ffc7dc', eventInk: '#a0195a', specialInk: '#7a3db8',
    deco: (w, h) => [['#e4572e', 90, 120, 34], ['#4f9d4a', 190, 70, 18], ['#2b8fb3', 75, 230, 16], ['#f08a24', w - 100, 110, 30], ['#a0459f', w - 200, 180, 18], ['#c99a00', w - 85, 235, 14]]
      .map(([c, x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join(''),
  },
];
export function getDesign(id, month = 0) {
  const d = DESIGNS.find(x => x.id === id) || DESIGNS[0];
  if (!d.season) return d;
  const c = d.season[month];
  return { ...d, titleColor: c, headBg: c, cellBg: c + '1c' };
}
