// Kindliche Designs mit gezeichneten Figuren. Jede Figur liegt etwa im Feld -50..50 um den Nullpunkt.
const f = n => +n.toFixed(1);
const c = (x, y, r, fill, more = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" ${more}/>`;
const e = (x, y, rx, ry, fill, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${rot} ${x} ${y})"/>`;
const p = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const l = (d, stroke, sw = 3) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (g, x, y, s, r = 0) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${r}) scale(${s})">${g}</g>`;
const flip = g => `<g transform="scale(-1 1)">${g}</g>`;
const eyes = (x, y, r = 3.5) => c(-x, y, r, '#2b2b33') + c(x, y, r, '#2b2b33') + c(-x + 1, y - 1.2, r * .35, '#fff') + c(x + 1, y - 1.2, r * .35, '#fff');
const smile = (y, w = 7, col = '#2b2b33') => l(`M${-w} ${y}Q0 ${y + w} ${w} ${y}`, col, 2.5);
const STAR = 'M0-50L14-18L48-15L22 8L30 42L0 24L-30 42L-22 8L-48-15L-14-18Z';

// ---------- Figuren ----------
const star = col => p(STAR, col);
const dino = (col, dark) => p('M-30 6L-28-12L-16-1ZM-15-3L-10-22L-1-10ZM2-9L10-25L16-10Z', dark) + p('M-50 22Q-38 20-28 4Q-12-14 10-8Q20-6 22-22Q22-46 38-46Q50-46 50-36Q50-28 38-28Q34-6 26 10Q22 20 20 24V40H8V26H-12V40H-24V24Q-36 28-50 22Z', col)
  + c(-8, 6, 5, dark) + c(6, 2, 4, dark) + c(-1, 16, 3.5, dark) + c(39, -38, 3, '#2b2b33') + l('M42-32Q46-31 48-34', '#2b2b33', 1.8);
const rex = (col, dark) => p('M-50 34Q-34 32-26 12Q-20-6-6-14Q-10-46 14-48Q44-48 44-34Q44-22 24-22Q22-14 22-2L32 4L28 9L18 6Q16 20 14 24L18 40H4L0 28H-8L-6 40H-20L-20 28Q-34 40-50 34Z', col)
  + e(8, 8, 9, 15, dark, 10) + c(18, -37, 3.2, '#2b2b33') + p('M28-24L31-18L34-24ZM35-25L38-19L41-26Z', '#fff');
const palm = p('M-5 48Q-2 10 2-14L9-12Q8 14 9 48Z', '#a5743f') + ['M4-16Q-26-34-44-6Q-22-18 4-16Z', 'M4-16Q-14-52-36-38Q-14-34 4-16Z', 'M4-16Q20-52 42-40Q20-34 4-16Z', 'M4-16Q34-32 48-4Q28-18 4-16Z'].map((d, i) => p(d, i % 2 ? '#3f9a52' : '#57b567')).join('');
const volcano = p('M-50 48L-16-16H16L50 48Z', '#9b6b52') + p('M-16-16H16L22-4Q14 8 10-2Q4 18-2 2Q-10 14-12-2Q-18 4-22-4Z', '#f2643d') + c(-6, -30, 8, '#d8cfd0') + c(8, -38, 10, '#e6dfe0');
const rocket = p('M-10 21Q-8 40 0 52Q8 40 10 21Z', '#ff9d2e') + p('M-5 21Q0 42 5 21Z', '#ffe066') + p('M-16 0L-32 26L-14 21ZM16 0L32 26L14 21Z', '#e8483f') + p('M0-50Q22-28 17 22H-17Q-22-28 0-50Z', '#f4f6fb') + p('M0-50Q12-39 16-24H-16Q-12-39 0-50Z', '#e8483f') + c(0, -6, 9, '#2f6fb5') + c(0, -6, 6, '#a9dcff');
const planet = (col, ring) => l('M-46 12Q-20-6 0-8', ring, 6) + c(0, 0, 30, col) + e(-8, -10, 9, 5, '#ffffff55', -25) + c(10, 12, 5, '#00000018') + l('M-46 12Q-40 24 4 10T46-14Q40-20 28-14', ring, 6);
const moon = p('M14-46A48 48 0 1 0 46 22A40 40 0 0 1 14-46Z', '#ffe38a') + c(-14, 4, 3, '#a07a1c') + l('M-22 20Q-12 28-2 20', '#a07a1c', 2.5);
const ufo = e(0, -8, 22, 22, '#bfeaff') + c(0, -10, 10, '#7ed07a') + c(-4, -12, 2, '#222') + c(4, -12, 2, '#222') + e(0, 8, 48, 14, '#b9a4ec') + [-28, -10, 10, 28].map(x => c(x, 10, 4, '#ffe066')).join('');
const cloud = (col = '#fff', face = false) => c(-26, 8, 18, col) + c(-6, -8, 24, col) + c(20, -2, 20, col) + c(32, 12, 14, col) + p('M-28 26H32V8H-28Z', col) + (face ? eyes(8, 4, 3) + smile(11, 5) + c(-16, 11, 4, '#ffb3c7') + c(16, 11, 4, '#ffb3c7') : '');
const rainbow = ['#f25f5c', '#f9a03f', '#ffe066', '#70c1a0', '#5aa9e6', '#b08be0'].map((col, i) => l(`M${-46 + i * 6} 30A${46 - i * 6} ${46 - i * 6} 0 0 1 ${46 - i * 6} 30`, col, 6.5).replace('round', 'butt')).join('') + at(cloud('#fff'), -34, 32, .42) + at(cloud('#fff'), 34, 32, .42);
const unicorn = p('M2-30L-12-60L14-34Z', '#f7c948') + l('M-3-41L6-38M-7-50L-1-47', '#e09f1f', 2) + '<g stroke="#cf93cf" stroke-width="2.5" stroke-linejoin="round">' + p('M20-26L24-46L34-22Z', '#fff') + p('M-34 22Q-40 8-22-2Q-8-32 14-32Q42-22 40 48H0Q4 30-8 26Q-26 32-34 22Z', '#fff') + '</g>'
  + [[22, -28, 10, '#ff9ecb'], [34, -16, 11, '#c5a3f5'], [40, 1, 11, '#8fd3f4'], [42, 18, 11, '#ff9ecb'], [42, 35, 11, '#c5a3f5'], [8, -30, 8, '#8fd3f4']].map(a => c(...a)).join('') + l('M-4-8Q1-3 6-8', '#4a3a5a', 3) + c(-27, 14, 2, '#d88fae') + c(2, 6, 5, '#ffc9dc') + l('M-28 22Q-22 24-18 20', '#d88fae', 2);
const face = (col, ears, more, muzzle) => ears + c(0, 4, 36, col) + (muzzle ? e(0, 17, 17, 13, muzzle) : '') + (more || '') + eyes(13, 0) + e(0, 11, 5, 3.6, '#3a2a2a') + smile(17, 6);
const ears = (col, inner, x = 27, y = -26, r = 14) => c(-x, y, r, col) + c(x, y, r, col) + c(-x, y, r * .55, inner) + c(x, y, r * .55, inner);
const bear = face('#b9834f', ears('#b9834f', '#e8c39b'), '', '#ecd0ad');
const panda = face('#ffffff', c(-27, -26, 13, '#33343c') + c(27, -26, 13, '#33343c') + c(0, 4, 38, '#d5d8de'), e(-14, 0, 9, 11, '#33343c', 25) + e(14, 0, 9, 11, '#33343c', -25) + c(-13, 0, 5.5, '#fff') + c(13, 0, 5.5, '#fff'), '');
const cat = face('#f5a54a', p('M-34-8L-32-46L-8-28ZM34-8L32-46L8-28Z', '#f5a54a') + p('M-29-20L-28-37L-17-28ZM29-20L28-37L17-28Z', '#ffd2dc'), l('M-46 8L-26 11M-46 20L-26 17M46 8L26 11M46 20L26 17', '#8a5520', 2) + l('M0-31V-20M-9-30L-7-21M9-30L7-21', '#d0802a', 4), '#ffe6c4');
const fox = ((o = '#ee7b3a') => p('M-36-4L-36-46L-8-26ZM36-4L36-46L8-26Z', o) + p('M-31-20L-31-36L-19-27ZM31-20L31-36L19-27Z', '#4b2c22') + p('M-38-4Q-34-32 0-32T38-4Q34 22 0 42Q-34 22-38-4Z', o) + p('M-38-4Q-14 2 0 24Q14 2 38-4Q34 22 0 42Q-34 22-38-4Z', '#fff') + eyes(15, -4) + e(0, 34, 6, 4.5, '#2b2b33'))();
const bunny = face('#e9e4ee', e(-13, -40, 9, 26, '#e9e4ee', -8) + e(13, -40, 9, 26, '#e9e4ee', 8) + e(-13, -40, 4.5, 18, '#ffc1d3', -8) + e(13, -40, 4.5, 18, '#ffc1d3', 8), c(-22, 14, 5, '#ffc1d3') + c(22, 14, 5, '#ffc1d3'), '#fff');
const lion = face('#fbc25a', Array.from({ length: 12 }, (_, i) => c(Math.cos(i * Math.PI / 6) * 35, 4 + Math.sin(i * Math.PI / 6) * 35, 13, i % 2 ? '#c8702a' : '#db8434')).join(''), '', '#ffe9c2');
const frog = c(-20, -26, 14, '#6cbf4b') + c(20, -26, 14, '#6cbf4b') + e(0, 6, 40, 32, '#6cbf4b') + c(-20, -27, 9, '#fff') + c(20, -27, 9, '#fff') + c(-19, -26, 5, '#222') + c(19, -26, 5, '#222') + l('M-22 10Q0 30 22 10', '#2f6a22', 3) + c(-28, 8, 5, '#f7a3a3') + c(28, 8, 5, '#f7a3a3');
const pig = ((o = '#f7a9b8') => p('M-34-14L-30-42L-8-28ZM34-14L30-42L8-28Z', '#ec8fa2') + c(0, 4, 36, o) + eyes(15, -4) + e(0, 12, 14, 10, '#ec8fa2') + c(-5, 12, 2.6, '#a8506a') + c(5, 12, 2.6, '#a8506a') + smile(26, 6, '#a8506a'))();
const cow = p('M-24-28Q-34-40-28-48Q-18-42-14-32ZM24-28Q34-40 28-48Q18-42 14-32Z', '#e8d3a8') + e(-38, -12, 13, 8, '#4a3b38', 20) + e(38, -12, 13, 8, '#4a3b38', -20) + e(0, 2, 32, 36, '#fff') + p('M-32 0Q-32-30-6-34Q-2-14-16 0Q-24 8-32 0Z', '#4a3b38') + eyes(13, -4) + c(-13, -4, 5, '#fff') + c(-13, -4, 3.4, '#222') + e(0, 24, 24, 15, '#f9b9c3') + c(-8, 22, 3, '#a8506a') + c(8, 22, 3, '#a8506a');
const sheep = l('M-14 26V44M12 26V44', '#4a4350', 6) + [[-28, 6], [-18, -14], [2, -20], [20, -10], [24, 8], [8, 20], [-14, 20]].map(([x, y]) => c(x, y, 16, '#fbfbf6', 'stroke="#d9d6cc" stroke-width="1.5"')).join('') + c(0, 0, 22, '#fbfbf6') + e(30, -8, 13, 17, '#5a5160', 10) + c(28, -12, 3, '#fff') + c(36, -12, 3, '#fff') + c(29, -12, 1.6, '#222') + c(37, -12, 1.6, '#222');
const chick = c(0, 8, 28, '#ffd84a') + c(6, -20, 19, '#ffd84a') + p('M22-20L38-14L22-9Z', '#f58a2c') + c(11, -23, 3.2, '#2b2b33') + p('M-14 4Q-2 26 10 8Q0 14-14 4Z', '#f2b92c') + l('M-8 36V46M8 36V46', '#f58a2c', 4);
const wheel = (x, y, r) => c(x, y, r, '#34363f') + c(x, y, r * .5, '#f5c542');
const tractor = p('M-14-34H20V0H-14Z', '#d8dfe6') + p('M-9-29H15V-4H-9Z', '#9fd4f0') + p('M-18-40H24V-33H-18ZM-34-6H44V20H-34Z', '#d8362f') + p('M34-28H39V-6H34Z', '#555') + wheel(-20, 20, 25) + wheel(32, 29, 15);
const car = col => p('M-24-6Q-18-28 0-28H8Q22-26 28-6Z', col) + p('M-18-7Q-13-22-2-22V-7ZM3-22H8Q17-20 21-7H3Z', '#cdeeff') + p('M-46 18V2Q-46-7-34-7H34Q48-5 48 8V18Z', col) + c(45, 5, 4, '#ffe680') + wheel(-24, 19, 12) + wheel(26, 19, 12);
const digger = l('M14-6L32-36L48-12', '#e59a12', 8) + p('M40-14H54Q56 6 38 6Z', '#7d6a4b') + p('M-28-34H4V-6H-28Z', '#ffbf2b') + p('M-22-28H-2V-12H-22Z', '#cdeeff') + p('M-40-8H22V14H-40Z', '#ffbf2b') + '<rect x="-44" y="14" width="68" height="22" rx="11" fill="#34363f"/>' + [-32, -10, 12].map(x => c(x, 25, 6, '#9aa0aa')).join('');
const bus = '<rect x="-48" y="-30" width="96" height="50" rx="9" fill="#ffc62e"/>' + [-40, -18, 4, 26].map(x => `<rect x="${x}" y="-22" width="16" height="16" rx="3" fill="#cdeeff"/>`).join('') + p('M-48 4H48V9H-48Z', '#e0902a') + wheel(-26, 21, 11) + wheel(28, 21, 11);
const light = '<rect x="-14" y="-46" width="28" height="74" rx="8" fill="#3b3f4a"/>' + c(0, -31, 9, '#f2483f') + c(0, -9, 9, '#ffc62e') + c(0, 13, 9, '#54bf5a') + p('M-4 28H4V50H-4Z', '#777d88');
const fish = (col, dark) => p('M-22 0L-48-22Q-40 0-48 22Z', dark) + p('M-8-20Q4-40 16-18Z', dark) + e(6, 0, 36, 24, col) + p('M-6-22Q2 0-6 22L-14 19Q-7 0-14-19Z', '#ffffff90') + c(26, -6, 6, '#fff') + c(27, -6, 3.2, '#222') + l('M30 8Q36 10 39 5', '#333', 2.5);
const octopus = [-34, -18, 0, 18, 34].map((x, i) => l(`M${x * .6} 14Q${x * 1.25} 26 ${x} 38Q${x * .8} 48 ${x + (i % 2 ? 8 : -8)} 46`, '#a765c9', 9)).join('') + e(0, -10, 32, 34, '#b979da') + eyes(12, -8, 5) + smile(4, 8) + c(-22, 3, 5, '#f39ac7') + c(22, 3, 5, '#f39ac7');
const turtle = e(34, -2, 14, 11, '#86c66a') + e(-22, 22, 12, 7, '#86c66a', 30) + e(16, 24, 12, 7, '#86c66a', -30) + p('M-36 14Q-34-28-2-28T30 14Z', '#3f9465') + [[-14, -4], [4, -13], [14, 3]].map(([x, y]) => c(x, y, 7, '#62b584')).join('') + c(38, -5, 2.8, '#222') + l('M38 4Q43 5 45 1', '#2f6a22', 2);
const weed = col => l('M-10 50Q-26 28-10 10T-12-30M8 50Q24 34 10 16T14-12', col, 9);
const bubble = c(0, 0, 40, '#ffffff55', 'stroke="#8fd3ea" stroke-width="6"') + e(-14, -14, 9, 6, '#fff', -40);
const bug = col => c(0, -26, 14, '#2b2b33') + l('M-6-36Q-10-48-18-48M6-36Q10-48 18-48', '#2b2b33', 3) + c(0, 6, 32, col) + p('M-29-7Q0-30 29-7Q0-16-29-7Z', '#2b2b33') + l('M0-16V38', '#2b2b33', 3) + [[-15, 2], [15, 2], [-12, 22], [12, 22]].map(([x, y]) => c(x, y, 6, '#2b2b33')).join('') + c(-5, -28, 3, '#fff') + c(5, -28, 3, '#fff');
const snail = p('M-46 36Q-40 22-20 26H18Q28 20 28-6Q28-18 36-18Q46-18 44-4Q42 36 18 38H-40Z', '#f2c48d') + c(-6, 4, 28, '#e5735b') + l('M-6 4Q2 0 2 8T-10 14T-18 0T-2-14T16 4', '#fbd9b8', 5) + l('M34-18L30-34M40-18L46-32', '#f2c48d', 3) + c(30, -35, 3.5, '#2b2b33') + c(46, -33, 3.5, '#2b2b33') + l('M34-4Q38 0 42-5', '#7a4a22', 2);
const butterfly = (a, b) => e(-20, -14, 22, 18, a, 30) + e(20, -14, 22, 18, a, -30) + e(-16, 18, 16, 13, b, -30) + e(16, 18, 16, 13, b, 30) + c(-22, -15, 7, '#ffffffaa') + c(22, -15, 7, '#ffffffaa') + e(0, 2, 5, 26, '#4a3a4a') + l('M-2-22Q-6-38-16-40M2-22Q6-38 16-40', '#4a3a4a', 2.5);
const flower = (a, b = '#ffd84a') => l('M0 12V50', '#4c9a45', 5) + e(12, 36, 12, 5, '#5fb356', -30) + [0, 60, 120, 180, 240, 300].map(r => `<ellipse cx="0" cy="-19" rx="11" ry="15" fill="${a}" transform="translate(0 -14) rotate(${r})"/>`).join('') + c(0, -14, 10, b);
const mushroom = p('M-14 0H14Q12 28 20 46H-20Q-12 28-14 0Z', '#fff1dc') + p('M-44 6Q-40-42 0-42T44 6Q0 16-44 6Z', '#e2403a') + c(-20, -12, 8, '#fff') + c(6, -26, 9, '#fff') + c(26, -5, 7, '#fff') + c(-6, 26, 2.6, '#333') + c(6, 26, 2.6, '#333');
const balloon = col => l('M0 24Q-10 36 0 44T0 62', '#8a8f99', 2.5) + p('M-5 28L0 20L5 28Z', col) + p('M0 24C-14 18-30-2-30-20A30 30 0 0 1 30-20C30-2 14 18 0 24Z', col) + e(-11, -28, 6, 10, '#ffffff80', 25);
const ice = p('M-20 0L0 50L20 0Z', '#e0a35a') + l('M-13 14L6 34M-4 4L12 20M13 14L-6 34M4 4L-12 20', '#b97b36', 2) + c(-13, -6, 16, '#ff9fbe') + c(13, -6, 16, '#9be0c4') + c(0, -24, 17, '#fff0b8') + c(0, -44, 7, '#e2403a') + l('M0-50Q4-58 12-57', '#4c9a45', 2.5);
const lolly = (a, b) => p('M-3 14H3V54H-3Z', '#fff') + l('M3 18V54', '#d9d3dc', 1.5) + c(0, -14, 32, a) + l('M0-14Q8-20 10-10T-6-2T-14-22T8-34T24-10T2 10', b, 6);
const cake = '<rect x="-40" y="8" width="80" height="32" rx="6" fill="#f7b6cb"/><rect x="-28" y="-18" width="56" height="28" rx="6" fill="#fff3d9"/>' + p('M-40 14Q-33 28-26 14T-12 14T2 14T16 14T30 14L40 14V8H-40Z', '#fff') + [-16, 0, 16].map((x, i) => p(`M${x - 2.5}-36H${x + 2.5}V-18H${x - 2.5}Z`, ['#5aa9e6', '#f25f5c', '#70c1a0'][i]) + e(x, -42, 3.5, 6, '#ffb52e')).join('');
const castle = p('M-34-8H34V48H-34Z', '#e9d8f4') + p('M-48-14H-24V48H-48ZM24-14H48V48H24Z', '#d9c0ec') + p('M-12-26H12V48H-12Z', '#f3e8fa') + p('M-52-14L-36-44L-20-14ZM20-14L36-44L52-14ZM-17-26L0-60L17-26Z', '#ef7fb0') + p('M-9 48V28A9 9 0 0 1 9 28V48Z', '#9a6cc0') + [[-36, 4], [36, 4], [0, -8]].map(([x, y]) => c(x, y, 5, '#ffe38a')).join('') + p('M0-60V-72L12-66Z', '#f7c948');
const crown = p('M-42 26L-46-22L-20 2L0-34L20 2L46-22L42 26Z', '#f7c948') + p('M-42 26H42V36H-42Z', '#e5a92c') + c(-46, -24, 6, '#ef7fb0') + c(0, -36, 7, '#6fc3e8') + c(46, -24, 6, '#ef7fb0') + c(0, 14, 6, '#e8483f');
const tent = p('M-46-4L0-44L46-4L40 46H-40Z', '#fff5e4') + p('M0-44L-46-4L-40 46H-26L-20-4ZM0-44L46-4L40 46H26L20-4ZM0-44L-7-4H7Z', '#e2403a') + p('M-12 46Q-8 12 0 4Q8 12 12 46Z', '#6d3b2a') + p('M0-44V-60L15-53Z', '#ffc62e') + l('M-46-4Q-34 6-23-4T0-4T23-4T46-4', '#ffc62e', 5);
const elephant = c(-30, -4, 22, '#8fa3b8') + c(30, -4, 22, '#8fa3b8') + c(-30, -4, 14, '#f5bfd0') + c(30, -4, 14, '#f5bfd0') + c(0, -4, 30, '#a9bccf') + l('M0 6Q-2 34 10 38T22 28', '#a9bccf', 13) + eyes(12, -8) + c(-17, 5, 5, '#f5bfd0') + c(17, 5, 5, '#f5bfd0') + p('M-18-30L0-58L18-30Z', '#5865c0') + c(0, -58, 6, '#ffc62e');
const ball = c(0, 0, 40, '#ffffff') + p('M0 0L0-40A40 40 0 0 1 35-20ZM0 0L35 20A40 40 0 0 1 0 40ZM0 0L-35 20A40 40 0 0 1-35-20Z', '#e2403a') + p('M0 0L35-20A40 40 0 0 1 35 20ZM0 0L0 40A40 40 0 0 1-35 20ZM0 0L-35-20A40 40 0 0 1 0-40Z', '#3f8fd6') + c(0, 0, 8, '#ffe066');

// ---------- Aufbau der Blätter ----------
// Große Figuren in den oberen Ecken, kleine daneben, unten eine Reihe. Teil „b“ (Tabellenblatt quer) hat oben nur wenig Platz.
const scene = ({ big, small = [], row = [], ground = () => '', back = () => '' }) => (w, h, m, id) => {
  const b = id.endsWith('b'), low = w > h ? 128 : 86, step = w / Math.max(1, row.length);
  let s = back(w, h, b, low) + ground(w, h, low);
  s += b ? at(big[0], 120, 76, 1.2) + at(big[1], w - 120, 76, 1.2) : at(big[0], 205, 175, 2.7) + at(big[1], w - 205, 175, 2.7);
  if (!b) small.forEach((g, i) => { s += at(g, i % 2 ? w - 385 - (i > 1 ? 85 : 0) : 385 + (i > 1 ? 85 : 0), i > 1 ? 52 : 78, i > 1 ? .55 : .85, i % 2 ? 10 : -10); });
  row.forEach((g, i) => { s += at(g, (i + .5) * step, h - low * .5 - 3, low * .0088); });
  return s;
};
const hill = (a, b) => (w, h, low) => p(`M0 ${h}V${h - low * .55}Q${w * .25} ${h - low} ${w * .5} ${h - low * .5}T${w} ${h - low * .6}V${h}Z`, a) + p(`M0 ${h}V${h - low * .25}Q${w * .3} ${h - low * .6} ${w * .62} ${h - low * .25}T${w} ${h - low * .3}V${h}Z`, b);
const dots = (list, seed, n, top) => (w, h, b) => { // gleichmäßig zufällig, aber immer gleich
  let r = seed, s = '';
  const next = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) s += at(list[i % list.length], next() * w, next() * (top ? (b ? 150 : 330) : h), .1 + next() * .16, next() * 90);
  return s;
};
const bunting = cols => (w, h) => {
  const n = Math.round(w / 105), step = w / n, y = x => 10 + 26 * Math.sin(Math.PI * ((x / w * 3) % 1));
  let s = '';
  for (let i = 0; i < n; i++) { const x = i * step; s += p(`M${f(x + 6)} ${f(y(x + 6))}L${f(x + step / 2)} ${f(y(x + step / 2) + 66)}L${f(x + step - 6)} ${f(y(x + step - 6))}Z`, cols[i % cols.length]); }
  return s;
};

export const DAYS = ['#e4572e', '#e07b16', '#b98a00', '#4f9d4a', '#2b8fb3', '#5865c0', '#a0459f'];
export const kidMaker = (BASE, F) => (id, name, o, deco) => ({ ...BASE, id, name, kid: true, titleFont: F.kristen, headFont: F.kristen, headWeight: 700, headInk: '#ffffff', numFont: F.rounded, textFont: F.rounded, capFont: F.kristen, lineW: 5, ...o, deco: scene(deco) });
export {
  c, e, p, l, at, flip, eyes, smile, wheel, face, ears, hill, dots, bunting, star, palm, moon, cloud, rainbow, bear, cat, fox, bunny, lion, frog, sheep, chick, car, fish, turtle, octopus, weed, bubble,
  snail, butterfly, flower, mushroom, castle, crown, elephant, ball, light,
};

export const kidDesigns = (BASE, F) => {
  const kid = kidMaker(BASE, F);
  return [
    kid('dino', 'Dinowelt', { bg: '#f3faea', titleColor: '#3d7a35', capColor: '#3d6a35', headBg: '#5aa548', line: '#5aa548', emptyBg: '#dff0d2', bdayBg: '#ffe066', eventBg: '#ffd2b5', eventInk: '#9a3d12', specialInk: '#b8400f' },
      { big: [dino('#7cc26a', '#4b9a4c'), flip(rex('#f0a04b', '#f8cf94'))], small: [volcano, palm], row: [palm, dino('#6cb7d6', '#3f8fb5'), volcano, rex('#b58be0', '#dcc6f3'), palm, flip(dino('#f3b04a', '#d98422')), palm], ground: hill('#bfe3a4', '#9fd183') }),
    kid('weltraum', 'Weltraum', { table: 'cols', bg: '#232a5c', titleColor: '#ffe38a', capColor: '#e8ecff', kwInk: '#5a6299', headBg: '#5b4fb0', line: '#5b4fb0', emptyBg: '#d5d8f2', weekendBg: '#eef0ff', bdayBg: '#ffe066', eventBg: '#e3d0ff', eventInk: '#5a249a', specialInk: '#5b4fb0', ink: '#1f2550', red: '#d3264a' },
      { big: [rocket, planet('#f2915a', '#ffd9a0')], small: [star('#ffe38a'), ufo], row: [moon, star('#ffe38a'), ufo, planet('#7ec8e3', '#e8f6ff'), star('#ffe38a'), rocket, planet('#e08bc0', '#ffd6ee')], back: dots([star('#ffe38a'), c(0, 0, 18, '#ffffff'), c(0, 0, 14, '#9fb4ff')], 77, 90) }),
    kid('einhorn', 'Einhorn und Regenbogen', { table: 'cols', bg: '#fdf1fa', titleColor: '#b04a9a', capColor: '#8d3f7e', headBg: ['#ef6f8f', '#ee8a3c', '#c79a10', '#4fae7c', '#4a9bd8', '#8b7ae0', '#c065c4'], line: '#d9a5dc', emptyBg: '#f7e3f5', bdayBg: '#fff2a0', eventBg: '#ffd0e4', eventInk: '#a01a62', specialInk: '#b04a9a' },
      { big: [unicorn, rainbow], small: [star('#f7c948'), cloud('#cfe8fb', true)], row: [cloud('#cfe8fb'), star('#ff9ecb'), rainbow, star('#f7c948'), cloud('#e5d5fa', true), star('#8fd3f4'), rainbow, star('#c5a3f5'), cloud('#cfe8fb')], back: dots([star('#ffc9e2'), star('#d9ccff'), star('#fff0a8')], 31, 34, true) }),
    kid('tierfreunde', 'Tierfreunde', { bg: '#fff8ec', titleColor: '#a8572a', capColor: '#7a4a2a', headBg: DAYS, line: '#c99a6a', emptyBg: '#f8e8cf', bdayBg: '#ffe27a', eventBg: '#ffd3c4', eventInk: '#96341a', specialInk: '#a8572a' },
      { big: [bear, fox], small: [bunny, cat], row: [panda, frog, lion, pig, bunny, cat, bear, elephant, fox] }),
    kid('unterwasser', 'Unterwasserwelt', { table: 'cols', bg: '#e2f6fb', titleColor: '#0f6f94', capColor: '#0f5f80', headBg: '#1f93b8', line: '#6fc1d8', emptyBg: '#c9ecf5', bdayBg: '#ffe680', eventBg: '#ffd0c4', eventInk: '#9a2f1c', specialInk: '#0f6f94', ink: '#0f3d50' },
      { big: [octopus, flip(fish('#ff9a3c', '#e8702a'))], small: [bubble, turtle], row: [weed('#4fae7c'), fish('#f7c948', '#e39a1f'), weed('#2f9a86'), turtle, flip(fish('#ef7fb0', '#c9558b')), weed('#4fae7c'), octopus, fish('#7a9be8', '#4f6fc9'), weed('#2f9a86')], ground: hill('#f7e3b0', '#edd193'), back: dots([bubble], 5, 26, true) }),
    kid('bauernhof', 'Bauernhof', { bg: '#eef8fd', titleColor: '#b0341f', capColor: '#7a3a1f', headBg: '#c8472f', line: '#c8472f', emptyBg: '#f8e6cf', bdayBg: '#ffe066', eventBg: '#ffd2c0', eventInk: '#96300f', specialInk: '#a8400f' },
      { big: [tractor, cow], small: [chick, pig], row: [sheep, flower('#f25f5c'), chick, tractor, pig, flower('#f7a03f'), sheep, cow, chick], ground: hill('#b5dd8c', '#8fc963') }),
    kid('fahrzeuge', 'Autos und Bagger', { table: 'cols', bg: '#f4f7fa', titleColor: '#1f5fa8', capColor: '#2f4a68', headBg: '#3b4252', headInk: '#ffd23f', line: '#8b95a5', emptyBg: '#e1e7ee', weekendBg: '#fff9e2', bdayBg: '#ffdf4d', eventBg: '#ffd0c4', eventInk: '#a02a12', specialInk: '#1f5fa8' },
      {
        big: [digger, bus], small: [light, car('#e8483f')], row: [car('#e8483f'), bus, car('#3f8fd6'), digger, car('#54b05a'), light, car('#a765c9')],
        ground: (w, h, low) => `<rect x="0" y="${h - low * .42}" width="${w}" height="${low * .42}" fill="#5a606c"/>` + l(`M10 ${h - low * .15}H${w}`, '#fff', 5).replace('/>', ' stroke-dasharray="60 45"/>'),
      }),
    kid('krabbel', 'Käferwiese', { bg: '#f6fbe9', titleColor: '#c0342c', capColor: '#4f6a22', headBg: '#7bab3a', line: '#9cc466', emptyBg: '#e6f2cd', bdayBg: '#ffe680', eventBg: '#ffd0cc', eventInk: '#a0241c', specialInk: '#a8400f' },
      { big: [bug('#e8483f'), butterfly('#8f7be0', '#f39ac7')], small: [flower('#ef7fb0'), snail], row: [flower('#f25f5c'), bug('#e8483f'), mushroom, snail, flower('#8f7be0'), butterfly('#f7a03f', '#ffd84a'), mushroom, flip(bug('#f7a03f')), flower('#ef7fb0')], ground: hill('#c5e59a', '#a6d472') }),
    kid('ballons', 'Luftballons', { table: 'cols', bg: '#fffdf5', titleColor: '#d63f6c', capColor: '#5a4a66', headBg: DAYS, line: '#b9a7c9', emptyBg: '#f4eefa', bdayBg: '#ffe45c', eventBg: '#cfe9ff', eventInk: '#14538a', specialInk: '#a0459f' },
      { big: [at(balloon('#e4572e'), -18, 2, .72, -8) + at(balloon('#2b8fb3'), 20, 6, .72, 10) + at(balloon('#f2b632'), 0, -12, .72), at(balloon('#a0459f'), -20, 4, .72, -10) + at(balloon('#4f9d4a'), 18, 2, .72, 8) + at(balloon('#ef7fb0'), 0, -12, .72)], small: [cake, balloon('#5865c0')], row: [balloon('#e4572e'), cake, balloon('#2b8fb3'), star('#f7c948'), balloon('#4f9d4a'), cake, balloon('#a0459f')], back: dots(DAYS.map(x => c(0, 0, 26, x)), 11, 46, true) }),
    kid('naschkatze', 'Eis und Süßes', { table: 'cols', bg: '#fff0f5', titleColor: '#d2467f', capColor: '#8a3a5c', headBg: '#ef7fa8', line: '#f3b3ca', emptyBg: '#fde0ea', bdayBg: '#fff0a0', eventBg: '#d3f2e5', eventInk: '#11614a', specialInk: '#c0306c' },
      { big: [ice, cake], small: [lolly('#8fd3f4', '#ffffff'), lolly('#f7a03f', '#fff3c4')], row: [ice, lolly('#ef6f8f', '#ffffff'), cake, lolly('#70c1a0', '#ffffff'), ice, lolly('#b08be0', '#ffffff'), cake, lolly('#f7a03f', '#fff3c4'), ice], back: dots(['#ef6f8f', '#70c1a0', '#5aa9e6', '#f7c948'].map(x => l('M-36 0H36', x, 26)), 19, 40, true) }),
    kid('maerchen', 'Märchenschloss', { bg: '#f8f2fd', titleColor: '#8a4bb0', capColor: '#6a3f8a', headBg: '#b07fd0', line: '#c9a3e0', emptyBg: '#eddff7', bdayBg: '#ffeb99', eventBg: '#ffd0e2', eventInk: '#9c1f5c', specialInk: '#8a4bb0' },
      { big: [castle, unicorn], small: [crown, star('#f7c948')], row: [castle, flower('#ef7fb0'), crown, dino('#8ccf8a', '#58a85c'), flower('#b08be0'), unicorn, castle, crown, flower('#ef7fb0')], ground: hill('#dcefc4', '#c3e3a3'), back: dots([star('#f7dc8a'), star('#f3c3de')], 23, 26, true) }),
    kid('zirkus', 'Zirkus', { bg: '#fff9ea', titleColor: '#c8322b', capColor: '#7a2a22', headBg: ['#d8362f', '#2f7fc4', '#d8362f', '#2f7fc4', '#d8362f', '#2f7fc4', '#d8362f'], line: '#e0b04a', emptyBg: '#fcecc4', bdayBg: '#ffe066', eventBg: '#cfe6fb', eventInk: '#14508a', specialInk: '#c8322b' },
      { big: [tent, elephant], small: [ball, star('#ffc62e')], row: [ball, elephant, star('#ffc62e'), tent, lion, ball, star('#ffc62e'), bear, tent], back: bunting(['#e2403a', '#ffc62e', '#3f8fd6', '#54b05a']) }),
  ];
};
