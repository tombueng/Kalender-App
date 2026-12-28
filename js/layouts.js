// Bild-Anordnungen (Templates). Koordinaten sind Anteile (0..1) des Bildbereichs, r = Drehung in Grad.
import { num, clamp, uid } from './util.js';

export const FRAMES = [['none', 'Ohne Rahmen'], ['thin', 'Feine Linie'], ['white', 'Weißer Rand'], ['polaroid', 'Polaroid'], ['color', 'Bunter Rand'], ['tape', 'Klebestreifen']];
export const SHAPES = [['rect', 'Rechteck'], ['ellipse', 'Oval'], ['hexagon', 'Sechseck'], ['heart', 'Herz'], ['star', 'Stern'], ['cloud', 'Wolke'], ['flower', 'Blume'], ['bear', 'Bärchen'], ['balloon', 'Luftballon'], ['cat', 'Kätzchen'], ['house', 'Häuschen'], ['egg', 'Ei'], ['cookie', 'Keks']];

const S = (x, y, w, h, o = {}) => ({ x, y, w, h, r: 0, frame: 'none', shape: 'rect', rad: 0, shadow: false, z: 0, ...o });
const P = (x, y, w, h, r, z = 0) => S(x, y, w, h, { r, z, frame: 'polaroid', shadow: true });
const W = (x, y, w, h, r = 0, z = 0) => S(x, y, w, h, { r, z, frame: 'white', shadow: true });
const T = (id, name, slots, gap = 4) => ({ id, name, count: slots.length, gap, slots, builtin: true });
const C = (shape, x, y, w, h, r = 0, z = 0) => S(x, y, w, h, { shape, r, z, frame: 'color' });
const B = (x, y, w, h, r = 0, z = 0) => S(x, y, w, h, { r, z, frame: 'color', rad: 8, shadow: true });
const K = (x, y, w, h, r = 0, z = 0) => S(x, y, w, h, { r, z, frame: 'tape', shadow: true });
const kid = (id, name, slots, gap = 0) => ({ ...T(id, name, slots, gap), kid: true }); // verspielt: für kindliche Designs
const t3 = 1 / 3, t23 = 2 / 3;

export const BUILTIN = [
  T('1-klassisch', 'Klassisch hoch', [S(.17, 0, .66, 1)], 0),
  T('1-voll', 'Ganze Fläche', [S(0, 0, 1, 1)], 0),
  T('1-quer', 'Querformat', [S(0, .1, 1, .8)], 0),
  T('1-panorama', 'Panorama', [S(0, .22, 1, .56, { rad: 3 })], 0),
  T('1-rahmen', 'Passepartout', [W(.1, .04, .8, .92)], 0),
  T('1-polaroid', 'Polaroid', [P(.2, .02, .6, .94, -3)], 0),
  T('1-oval', 'Oval', [S(.12, .02, .76, .96, { shape: 'ellipse' })], 0),
  T('1-rund', 'Runde Ecken', [S(.06, .02, .88, .96, { rad: 12 })], 0),

  T('1-quadrat', 'Quadrat', [S(.04, 0, .92, 1, { frame: 'thin' })], 0),
  T('1-links', 'Links', [S(0, 0, .7, 1)], 0),
  T('1-rechts', 'Rechts', [S(.3, 0, .7, 1)], 0),
  T('1-schmal', 'Schmales Hochformat', [S(.28, 0, .44, 1)], 0),
  T('1-linie', 'Feine Linie', [S(.1, .05, .8, .9, { frame: 'thin', rad: 4 })], 0),
  T('1-schief', 'Leicht schief', [W(.08, .08, .84, .82, 3)], 0),
  T('1-polaroidquer', 'Polaroid quer', [P(.06, .08, .88, .8, 2)], 0),
  T('1-ovalrahmen', 'Oval mit Rahmen', [S(.08, .03, .84, .93, { shape: 'ellipse', frame: 'white', shadow: true })], 0),
  T('1-sechseck', 'Sechseck', [S(.02, .04, .96, .92, { shape: 'hexagon' })], 0),
  T('1-herz', 'Herz', [S(.06, .02, .88, .96, { shape: 'heart' })], 0),

  T('2-hoch', 'Zwei Hochformate', [S(.04, .06, .44, .88), S(.52, .06, .44, .88)]),
  T('2-neben', 'Nebeneinander', [S(0, 0, .5, 1), S(.5, 0, .5, 1)]),
  T('2-unter', 'Untereinander', [S(0, 0, 1, .5), S(0, .5, 1, .5)]),
  T('2-gross-klein', 'Groß und schmal', [S(0, 0, .66, 1), S(.66, 0, .34, 1)]),
  T('2-schmal-gross', 'Schmal und groß', [S(0, 0, .34, 1), S(.34, 0, .66, 1)]),
  T('2-versetzt', 'Versetzt', [S(0, 0, .5, .84), S(.5, .16, .5, .84)]),
  T('2-diagonal', 'Überlappend', [W(.01, .01, .62, .62), W(.37, .37, .62, .62, 0, 1)], 0),
  T('2-polaroid', 'Zwei Polaroids', [P(.05, .06, .46, .78, -6), P(.49, .14, .46, .78, 5, 1)], 0),
  T('2-bildimbild', 'Bild im Bild', [S(0, 0, 1, 1), W(.63, .58, .34, .39, 0, 1)], 0),

  T('2-oben', 'Groß oben', [S(0, 0, 1, .66), S(0, .66, 1, .34)]),
  T('2-unten', 'Groß unten', [S(0, 0, 1, .34), S(0, .34, 1, .66)]),
  T('2-banner', 'Banner und Mitte', [S(0, 0, 1, .42), S(.2, .42, .6, .58)]),
  T('2-runde', 'Runde Ecken', [S(0, .04, .5, .92, { rad: 12 }), S(.5, .04, .5, .92, { rad: 12 })], 6),
  T('2-ovale', 'Zwei Ovale', [S(0, .08, .5, .84, { shape: 'ellipse' }), S(.5, .08, .5, .84, { shape: 'ellipse' })]),
  T('2-herzen', 'Zwei Herzen', [S(0, .02, .56, .6, { shape: 'heart', r: -8 }), S(.44, .38, .56, .6, { shape: 'heart', r: 8, z: 1 })], 0),
  T('2-kreisecke', 'Bild mit Medaillon', [S(0, 0, 1, 1), S(.03, .55, .36, .42, { shape: 'ellipse', frame: 'white', shadow: true, z: 1 })], 0),
  T('2-gegen', 'Gegenläufig', [W(.37, .01, .62, .62), W(.01, .37, .62, .62, 0, 1)], 0),
  T('2-polaroidquer', 'Polaroids quer', [P(.03, .02, .66, .5, -4), P(.31, .46, .66, .5, 4, 1)], 0),
  T('2-rahmen', 'Gerahmtes Paar', [W(.01, .1, .47, .8), W(.52, .1, .47, .8)], 0),

  T('3-links', 'Groß links', [S(0, 0, .62, 1), S(.62, 0, .38, .5), S(.62, .5, .38, .5)]),
  T('3-rechts', 'Groß rechts', [S(0, 0, .38, .5), S(.38, 0, .62, 1), S(0, .5, .38, .5)]),
  T('3-oben', 'Groß oben', [S(0, 0, 1, .6), S(0, .6, .5, .4), S(.5, .6, .5, .4)]),
  T('3-unten', 'Groß unten', [S(0, 0, .5, .4), S(.5, 0, .5, .4), S(0, .4, 1, .6)]),
  T('3-spalten', 'Drei Spalten', [S(0, .04, t3, .92), S(t3, .04, t3, .92), S(t23, .04, t3, .92)]),
  T('3-treppe', 'Treppe', [S(0, 0, t3, .76), S(t3, .12, t3, .76), S(t23, .24, t3, .76)]),
  T('3-zeilen', 'Drei Streifen', [S(0, 0, 1, t3), S(0, t3, 1, t3), S(0, t23, 1, t3)]),
  T('3-polaroid', 'Polaroid-Fächer', [P(.01, .1, .4, .68, -9), P(.59, .1, .4, .68, 9, 1), P(.29, .16, .42, .74, 1, 2)], 0),
  T('3-dreieck', 'Gestreut', [W(.02, .02, .5, .5, -4), W(.48, .1, .5, .5, 4, 1), W(.22, .48, .54, .5, -1, 2)], 0),
  T('3-medaillon', 'Medaillon', [S(0, 0, .5, 1), S(.5, 0, .5, 1), S(.3, .27, .4, .46, { shape: 'ellipse', frame: 'white', shadow: true, z: 1 })], 3),

  T('3-mitte', 'Groß in der Mitte', [S(0, .12, .27, .76), S(.27, 0, .46, 1), S(.73, .12, .27, .76)]),
  T('3-turm', 'Turm links', [S(0, 0, .5, 1), S(.5, 0, .5, .64), S(.5, .64, .5, .36)]),
  T('3-panorama', 'Breite Mitte', [S(0, 0, 1, .27), S(0, .27, 1, .46), S(0, .73, 1, .27)]),
  T('3-auf', 'Treppe aufwärts', [S(0, .24, t3, .76), S(t3, .12, t3, .76), S(t23, 0, t3, .76)]),
  T('3-ovale', 'Drei Ovale', [S(0, .1, t3, .8, { shape: 'ellipse' }), S(t3, .1, t3, .8, { shape: 'ellipse' }), S(t23, .1, t3, .8, { shape: 'ellipse' })]),
  T('3-kreise', 'Kreis-Dreieck', [S(.25, 0, .5, .53, { shape: 'ellipse' }), S(0, .46, .5, .53, { shape: 'ellipse' }), S(.5, .46, .5, .53, { shape: 'ellipse' })], 3),
  T('3-reihe', 'Polaroid-Reihe', [P(.01, .16, .32, .62, -4), P(.34, .2, .32, .62, 2, 1), P(.67, .15, .32, .62, 5, 2)], 0),
  T('3-bildimbild', 'Bild mit zwei Einklinkern', [S(0, 0, 1, 1), W(.03, .6, .3, .37, 0, 1), W(.67, .6, .3, .37, 0, 2)], 0),
  T('3-diagonal', 'Diagonale', [W(.01, .01, .48, .46), W(.26, .27, .48, .46, 0, 1), W(.51, .53, .48, .46, 0, 2)], 0),
  T('3-herz', 'Paar mit Herz', [S(0, 0, .5, 1), S(.5, 0, .5, 1), S(.28, .27, .44, .48, { shape: 'heart', frame: 'white', shadow: true, z: 1 })], 3),

  T('4-raster', 'Raster 2 × 2', [S(0, 0, .5, .5), S(.5, 0, .5, .5), S(0, .5, .5, .5), S(.5, .5, .5, .5)]),
  T('4-spalten', 'Vier Hochformate', [S(0, .12, .25, .76), S(.25, .12, .25, .76), S(.5, .12, .25, .76), S(.75, .12, .25, .76)], 6),
  T('4-links', 'Groß links', [S(0, 0, .66, 1), S(.66, 0, .34, t3), S(.66, t3, .34, t3), S(.66, t23, .34, t3)]),
  T('4-oben', 'Groß oben', [S(0, 0, 1, .64), S(0, .64, t3, .36), S(t3, .64, t3, .36), S(t23, .64, t3, .36)]),
  T('4-unten', 'Groß unten', [S(0, 0, t3, .36), S(t3, 0, t3, .36), S(t23, 0, t3, .36), S(0, .36, 1, .64)]),
  T('4-windrad', 'Windrad', [S(0, 0, .6, .42), S(.6, 0, .4, .58), S(0, .42, .4, .58), S(.4, .58, .6, .42)]),
  T('4-mosaik', 'Mosaik', [S(0, 0, .42, .62), S(.42, 0, .58, .45), S(0, .62, .42, .38), S(.42, .45, .58, .55)]),
  T('4-wellen', 'Welle', [S(0, 0, .25, .78), S(.25, .22, .25, .78), S(.5, 0, .25, .78), S(.75, .22, .25, .78)]),
  T('4-polaroid', 'Polaroid-Wand', [P(.04, .0, .4, .52, -5), P(.55, .02, .4, .52, 4, 1), P(.08, .47, .4, .52, 3, 2), P(.52, .47, .4, .52, -4, 3)], 0),
  T('4-rechts', 'Groß rechts', [S(0, 0, .34, t3), S(.34, 0, .66, 1), S(0, t3, .34, t3), S(0, t23, .34, t3)]),
  T('4-turm', 'Turm links', [S(0, 0, .32, 1), S(.32, 0, .68, .54), S(.32, .54, .34, .46), S(.66, .54, .34, .46)]),
  T('4-bruecke', 'Brücke', [S(0, 0, .26, 1), S(.26, 0, .48, .5), S(.26, .5, .48, .5), S(.74, 0, .26, 1)]),
  T('4-runde', 'Raster rund', [S(0, 0, .5, .5, { rad: 12 }), S(.5, 0, .5, .5, { rad: 12 }), S(0, .5, .5, .5, { rad: 12 }), S(.5, .5, .5, .5, { rad: 12 })], 5),
  T('4-ovale', 'Vier Ovale', [S(0, 0, .5, .5, { shape: 'ellipse' }), S(.5, 0, .5, .5, { shape: 'ellipse' }), S(0, .5, .5, .5, { shape: 'ellipse' }), S(.5, .5, .5, .5, { shape: 'ellipse' })]),
  T('4-waben', 'Waben', [S(.3, 0, .4, .5, { shape: 'hexagon' }), S(0, .25, .4, .5, { shape: 'hexagon' }), S(.6, .25, .4, .5, { shape: 'hexagon' }), S(.3, .5, .4, .5, { shape: 'hexagon' })], 3),
  T('4-medaillon', 'Medaillon', [S(0, 0, .5, .5), S(.5, 0, .5, .5), S(0, .5, 1, .5), S(.31, .28, .38, .44, { shape: 'ellipse', frame: 'white', shadow: true, z: 1 })], 3),
  T('4-bildimbild', 'Bild mit drei Einklinkern', [S(0, 0, 1, 1), W(.03, .64, .29, .33, 0, 1), W(.355, .64, .29, .33, 0, 2), W(.68, .64, .29, .33, 0, 3)], 0),
  T('4-reihe', 'Polaroid-Reihe', [P(.0, .2, .25, .54, -4), P(.25, .24, .25, .54, 3, 1), P(.5, .19, .25, .54, -2, 2), P(.75, .24, .25, .54, 4, 3)], 0),
  T('4-diagonal', 'Diagonale', [W(.01, .01, .4, .38), W(.2, .21, .4, .38, 0, 1), W(.39, .41, .4, .38, 0, 2), W(.59, .61, .4, .38, 0, 3)], 0),
  T('4-tisch', 'Fotos auf dem Tisch', [W(.0, .04, .52, .48, -5), W(.47, .02, .5, .48, 3, 1), W(.03, .48, .5, .48, 4, 2), W(.48, .46, .5, .5, -3, 3)], 0),

  kid('1-stern', 'Stern', [C('star', .02, 0, .96, 1)]),
  kid('1-wolke', 'Wolke', [C('cloud', .01, .06, .98, .88)]),
  kid('1-blume', 'Blume', [C('flower', .04, .01, .92, .98)]),
  kid('1-baer', 'Bärchen', [C('bear', .04, .01, .92, .98)]),
  kid('1-ballon', 'Luftballon', [C('balloon', .1, 0, .8, .86)]),
  kid('1-seifenblase', 'Seifenblase', [C('ellipse', .06, .01, .88, .98)]),
  kid('1-bunt', 'Bunter Rand', [B(.08, .07, .84, .86, -3)]),
  kid('1-klebe', 'Eingeklebt', [K(.08, .07, .84, .86, 2)]),

  kid('2-sterne', 'Zwei Sterne', [C('star', 0, .01, .58, .6, -8), C('star', .42, .39, .58, .6, 8, 1)]),
  kid('2-wolken', 'Zwei Wolken', [C('cloud', 0, .03, .64, .48), C('cloud', .36, .49, .64, .48, 0, 1)]),
  kid('2-blumen', 'Zwei Blumen', [C('flower', 0, .02, .55, .58, -6), C('flower', .45, .4, .55, .58, 10, 1)]),
  kid('2-baeren', 'Bärenpaar', [C('bear', 0, .13, .5, .72, -5), C('bear', .5, .13, .5, .72, 5)], 3),
  kid('2-ballons', 'Zwei Luftballons', [C('balloon', .02, .01, .47, .64, -5), C('balloon', .51, .15, .47, .64, 5, 1)]),
  kid('2-bunt', 'Bunt gewürfelt', [B(.02, .05, .52, .56, -5), B(.46, .39, .52, .56, 4, 1)]),
  kid('2-klebe', 'Eingeklebt', [K(.02, .06, .47, .76, -4), K(.51, .16, .47, .76, 3, 1)]),
  kid('2-bildstern', 'Bild mit Stern', [S(0, 0, 1, 1, { rad: 10 }), C('star', .57, .52, .42, .46, 8, 1)]),

  kid('3-ballons', 'Ballonstrauß', [C('balloon', 0, .14, .38, .58, -8), C('balloon', .62, .14, .38, .58, 8, 1), C('balloon', .3, 0, .4, .62, 0, 2)]),
  kid('3-wolken', 'Wolkenhimmel', [C('cloud', 0, .02, .54, .42), C('cloud', .46, .27, .54, .42, 0, 1), C('cloud', .04, .55, .54, .42, 0, 2)]),
  kid('3-blumen', 'Blumenwiese', [C('flower', 0, .02, .47, .52, -5), C('flower', .53, .02, .47, .52, 8, 1), C('flower', .26, .47, .48, .52, 3, 2)]),
  kid('3-sterne', 'Sternenhimmel', [C('star', 0, .02, .48, .52, -10), C('star', .5, .02, .48, .52, 8, 1), C('star', .24, .46, .5, .53, 0, 2)]),
  kid('3-baeren', 'Bärenfamilie', [C('bear', 0, .04, .46, .62), C('bear', .54, .04, .46, .62), C('bear', .32, .52, .36, .47, 0, 1)]),
  kid('3-raupe', 'Raupe', [C('ellipse', 0, .3, .37, .5), C('ellipse', .315, .42, .37, .5, 0, 1), C('ellipse', .63, .24, .37, .5, 0, 2)]),
  kid('3-bunt', 'Bunt gewürfelt', [B(.02, .03, .48, .46, -5), B(.5, .1, .48, .46, 5, 1), B(.22, .5, .52, .46, -2, 2)]),
  kid('3-klebe', 'Eingeklebt', [K(.02, .04, .46, .45, 4), K(.51, .07, .46, .45, -4, 1), K(.24, .51, .5, .45, 2, 2)]),

  kid('4-ballons', 'Vier Luftballons', [C('balloon', 0, .12, .29, .58, -7), C('balloon', .235, 0, .29, .58, -3, 1), C('balloon', .475, .1, .29, .58, 3, 2), C('balloon', .71, .02, .29, .58, 7, 3)]),
  kid('4-wolken', 'Vier Wolken', [C('cloud', 0, .03, .5, .4), C('cloud', .5, .13, .5, .4), C('cloud', 0, .48, .5, .4), C('cloud', .5, .58, .5, .4)], 2),
  kid('4-blumen', 'Blumenbeet', [C('flower', 0, 0, .5, .5, -6), C('flower', .5, 0, .5, .5, 8), C('flower', 0, .5, .5, .5, 10), C('flower', .5, .5, .5, .5, -4)], 3),
  kid('4-sterne', 'Vier Sterne', [C('star', 0, 0, .5, .5, -8), C('star', .5, 0, .5, .5, 8), C('star', 0, .5, .5, .5, 8), C('star', .5, .5, .5, .5, -8)], 2),
  kid('4-baeren', 'Bärenbande', [C('bear', 0, 0, .5, .5), C('bear', .5, 0, .5, .5), C('bear', 0, .5, .5, .5), C('bear', .5, .5, .5, .5)], 4),
  kid('4-raupe', 'Raupe', [C('ellipse', 0, .36, .29, .42), C('ellipse', .237, .48, .29, .42, 0, 1), C('ellipse', .474, .34, .29, .42, 0, 2), C('ellipse', .71, .16, .29, .42, 0, 3)]),
  kid('4-bunt', 'Bunt gewürfelt', [B(.02, .03, .46, .44, -4), B(.52, .04, .46, .44, 5, 1), B(.03, .52, .46, .44, 4, 2), B(.52, .52, .46, .44, -5, 3)]),
  kid('4-mix', 'Formenspaß', [C('star', 0, 0, .5, .5, -6), C('flower', .5, 0, .5, .5), C('bear', 0, .5, .5, .5), C('cloud', .5, .53, .5, .42)], 3),

  kid('1-katze', 'Kätzchen', [C('cat', .04, .01, .92, .98)]),
  kid('1-haus', 'Häuschen', [C('house', .06, .01, .88, .98)]),
  kid('1-ei', 'Osterei', [C('egg', .1, 0, .8, 1)]),
  kid('1-keks', 'Keks', [C('cookie', .04, .01, .92, .98)]),
  kid('1-buntherz', 'Buntes Herz', [C('heart', .06, .02, .88, .96)]),
  kid('1-wabe', 'Bienenwabe', [C('hexagon', .02, .04, .96, .92)]),
  kid('1-klebequer', 'Eingeklebt quer', [K(.03, .13, .94, .74, -2)]),
  kid('1-buntvoll', 'Bunt und groß', [B(.01, .01, .98, .98)]),

  kid('2-katzen', 'Zwei Kätzchen', [C('cat', 0, .12, .5, .74, -5), C('cat', .5, .12, .5, .74, 5)], 3),
  kid('2-haeuser', 'Nachbarhäuser', [C('house', .01, .2, .48, .78), C('house', .51, .02, .48, .96)]),
  kid('2-eier', 'Zwei Ostereier', [C('egg', .03, .06, .46, .76, -7), C('egg', .51, .16, .46, .76, 7, 1)]),
  kid('2-kekse', 'Zwei Kekse', [C('cookie', 0, .01, .57, .6), C('cookie', .43, .39, .57, .6, 0, 1)]),
  kid('2-buntherzen', 'Bunte Herzen', [C('heart', .01, .02, .54, .56, -9), C('heart', .45, .41, .54, .56, 9, 1)]),
  kid('2-blasen', 'Große und kleine Blase', [C('ellipse', 0, .01, .7, .78), C('ellipse', .57, .5, .43, .48, 0, 1)]),
  kid('2-sonnewolke', 'Blume und Wolke', [C('flower', 0, 0, .58, .62), C('cloud', .32, .5, .68, .48, 0, 1)]),
  kid('2-bildkatze', 'Bild mit Kätzchen', [S(0, 0, 1, 1, { rad: 10 }), C('cat', .58, .53, .4, .44, 6, 1)]),

  kid('3-katzen', 'Kätzchenfamilie', [C('cat', 0, .02, .48, .54, -4), C('cat', .52, .02, .48, .54, 4), C('cat', .29, .5, .42, .48, 0, 1)]),
  kid('3-dorf', 'Kleines Dorf', [C('house', 0, .26, .33, .7), C('house', .335, .04, .33, .92), C('house', .67, .34, .33, .62)]),
  kid('3-eier', 'Drei Ostereier', [C('egg', .01, .02, .4, .56, -8), C('egg', .59, .02, .4, .56, 8), C('egg', .29, .4, .42, .58, 0, 1)]),
  kid('3-kekse', 'Keksteller', [C('cookie', 0, .01, .48, .52), C('cookie', .52, .06, .48, .52), C('cookie', .23, .47, .48, .52, 0, 1)]),
  kid('3-herzen', 'Drei Herzen', [C('heart', 0, .03, .48, .5, -10), C('heart', .52, .03, .48, .5, 10), C('heart', .25, .47, .5, .51, 0, 1)]),
  kid('3-waben', 'Bienenwaben', [C('hexagon', 0, .02, .55, .48), C('hexagon', .45, .26, .55, .48), C('hexagon', 0, .51, .55, .48)], 3),
  kid('3-leine', 'Wäscheleine', [K(0, .1, .32, .6, -4), K(.34, .24, .32, .6, 2), K(.68, .1, .32, .6, 4)]),
  kid('3-bildmix', 'Bild mit Stern und Herz', [S(.08, 0, .84, .78, { rad: 10 }), C('star', 0, .53, .42, .46, -8, 1), C('heart', .59, .55, .4, .43, 8, 2)]),

  kid('4-katzen', 'Vier Kätzchen', [C('cat', 0, 0, .5, .5), C('cat', .5, 0, .5, .5), C('cat', 0, .5, .5, .5), C('cat', .5, .5, .5, .5)], 4),
  kid('4-strasse', 'Bunte Straße', [C('house', 0, .3, .245, .62), C('house', .252, .1, .245, .82), C('house', .503, .24, .245, .68), C('house', .755, .04, .245, .88)]),
  kid('4-eier', 'Eiersuche', [C('egg', .05, 0, .4, .5, -8), C('egg', .55, 0, .4, .5, 8), C('egg', .05, .5, .4, .5, 8), C('egg', .55, .5, .4, .5, -8)]),
  kid('4-kekse', 'Keksdose', [C('cookie', 0, 0, .5, .5), C('cookie', .5, 0, .5, .5), C('cookie', 0, .5, .5, .5), C('cookie', .5, .5, .5, .5)], 3),
  kid('4-herzen', 'Vier Herzen', [C('heart', 0, .01, .49, .48, -8), C('heart', .51, .01, .49, .48, 8), C('heart', 0, .51, .49, .48, 8), C('heart', .51, .51, .49, .48, -8)]),
  kid('4-zug', 'Bummelzug', [C('house', 0, .12, .31, .74), B(.325, .38, .215, .48), B(.552, .38, .215, .48), B(.779, .38, .215, .48)]),
  kid('4-klebe', 'Eingeklebt', [K(.02, .04, .45, .42, -4), K(.53, .03, .45, .42, 3, 1), K(.03, .53, .45, .42, 3, 2), K(.52, .54, .45, .42, -4, 3)]),
  kid('4-tierhaus', 'Tierhaus', [C('cat', 0, 0, .5, .5), C('house', .5, 0, .5, .5), C('egg', .03, .5, .44, .5), C('bear', .5, .5, .5, .5)], 3),
];

export function normSlot(s = {}) {
  s = s && typeof s === 'object' ? s : {};
  const pick = (list, v) => (list.some(([k]) => k === v) ? v : list[0][0]);
  return {
    x: num(s.x, 0, -1, 2), y: num(s.y, 0, -1, 2), w: num(s.w, .5, .04, 2), h: num(s.h, .5, .04, 2), r: num(s.r, 0, -360, 360),
    frame: pick(FRAMES, s.frame), shape: pick(SHAPES, s.shape), rad: num(s.rad, 0, 0, 60), shadow: !!s.shadow, z: Math.round(num(s.z, 0, -99, 99)),
  };
}
export function normLayout(l) {
  if (!l || !Array.isArray(l.slots) || !l.slots.length) return null;
  const slots = l.slots.slice(0, 4).map(normSlot);
  return { count: slots.length, gap: num(l.gap, 4, 0, 30), slots };
}
export function normTemplate(t) {
  const l = normLayout(t);
  if (!l) return null;
  return { ...l, id: typeof t.id === 'string' && /^u-[\w-]{1,60}$/.test(t.id) ? t.id : 'u-' + uid(), name: String(t.name || 'Eigenes Template').slice(0, 60) };
}

export const templatesFor = (count, custom = [], kids = false) => {
  const all = [...custom, ...BUILTIN].filter(t => t.count === count);
  return kids ? [...all.filter(t => !t.builtin || t.kid), ...all.filter(t => t.builtin && !t.kid)] : all; // bei kindlichen Designs die verspielten zuerst
};
export const findTemplate = (id, custom = []) => BUILTIN.find(t => t.id === id) || custom.find(t => t.id === id);
export function layoutOf(page, custom) {
  if (page.layout && page.layout.slots.length === page.count) return page.layout;
  const t = findTemplate(page.tpl, custom);
  return t && t.count === page.count ? t : templatesFor(page.count)[0];
}

// Wählt ein Template, das zu den Bildformaten passt und bei den Nachbarn (avoid) noch nicht vorkommt.
export function chooseTemplate(count, aspects, areaAspect, avoid = [], custom = [], rnd = Math.random, kids = false) {
  const scored = templatesFor(count, custom).map(t => {
    let s = rnd() * .45;
    if (t.builtin && !!t.kid !== kids) s += kids ? .5 : 5; // Bärchen und Sterne nie ungefragt in einen klassischen Kalender
    t.slots.forEach((sl, i) => { if (aspects[i]) s += Math.abs(Math.log(sl.w / sl.h * areaAspect / aspects[i])) / count; });
    const near = avoid.lastIndexOf(t.id);
    if (near >= 0) s += 2 / (avoid.length - near) + .4;
    return { t, s };
  });
  return scored.sort((a, b) => a.s - b.s)[0].t.id;
}

// ---- Passgenaue Collagen: alle Schnittbäume durchrechnen, Bilder bleiben unbeschnitten. ----
// Mit Abstand g gilt für jeden Teilbaum exakt: Breite = a · Höhe + b (alles in mm).
export function exactLayouts(aspects, W, H, gap = 4) {
  const memo = new Map();
  const trees = ids => { // ids: aufsteigend sortierte Indizes
    const k = ids.join();
    if (memo.has(k)) return memo.get(k);
    const out = [];
    if (ids.length === 1) { const a = aspects[ids[0]]; out.push({ leaf: ids[0], a, b: gap * (1 - a) }); }
    else for (let mask = 1; mask < (1 << ids.length) - 1; mask++) {
      const A = trees(ids.filter((_, i) => mask >> i & 1)), B = trees(ids.filter((_, i) => !(mask >> i & 1)));
      for (const p of A) for (const q of B) {
        out.push({ dir: 'h', p, q, a: p.a + q.a, b: p.b + q.b });
        const a = 1 / (1 / p.a + 1 / q.a);
        out.push({ dir: 'v', p, q, a, b: a * (p.b / p.a + q.b / q.a) });
      }
    }
    memo.set(k, out);
    return out;
  };
  const place = (n, x, y, w, h, out) => {
    if ('leaf' in n) out[n.leaf] = S(x / W, y / H, w / W, h / H);
    else if (n.dir === 'h') { const v = n.p.a * h + n.p.b; place(n.p, x, y, v, h, out); place(n.q, x + v, y, w - v, h, out); }
    else { const v = (w - n.p.b) / n.p.a; place(n.p, x, y, w, v, out); place(n.q, x, y + v, w, h - v, out); }
    return out;
  };
  const seen = new Set();
  const list = trees(aspects.map((_, i) => i)).map(t => {
    const h = Math.min(H, (W - t.b) / t.a), w = t.a * h + t.b;
    const slots = place(t, (W - w) / 2, (H - h) / 2, w, h, []);
    const areas = slots.map(s => s.w * s.h);
    return { slots, gap, count: slots.length, score: w * h / W / H * (Math.min(...areas) / Math.max(...areas)) ** .3 };
  });
  const good = list.filter(l => l.slots.every(s => s.w * W > 2 * gap + 4 && s.h * H > 2 * gap + 4));
  if (!good.length) return gap > 0 ? exactLayouts(aspects, W, H, 0) : list.slice(0, 1); // extreme Panoramen: ohne Abstand
  return good.sort((a, b) => b.score - a.score).filter(l => {
    const k = l.slots.map(s => [s.w, s.h].map(v => v.toFixed(2))).join('|');
    return !seen.has(k) && seen.add(k);
  }).slice(0, 24);
}

// Locker gestreute Fotos, jedes Mal anders. Aus mehreren Würfen gewinnt der mit der geringsten Überdeckung.
export function scatterLayout(aspects, areaAspect, rnd = Math.random) {
  const cover = l => l.slots.reduce((sum, a, i) => l.slots.slice(i + 1).reduce((s, b) =>
    s + Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)), sum), 0);
  return Array.from({ length: 10 }, () => throwPhotos(aspects, areaAspect, rnd)).sort((a, b) => cover(a) - cover(b))[0];
}
function throwPhotos(aspects, areaAspect, rnd) {
  const n = aspects.length;
  const spots = { 1: [[.5, .5]], 2: [[.3, .42], [.7, .58]], 3: [[.27, .32], [.73, .36], [.5, .7]], 4: [[.27, .28], [.73, .27], [.28, .73], [.72, .72]] }[n].slice();
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  const area = { 1: .62, 2: .34, 3: .26, 4: .23 }[n], frame = rnd() < .5 ? 'polaroid' : 'white';
  const slots = aspects.map((a, i) => {
    const rel = a / areaAspect;
    let w = Math.sqrt(area * rel), h = area / w;
    const f = Math.min(1, .86 / Math.max(w, h));
    w *= f; h *= f;
    const cx = clamp(spots[i][0] + (rnd() - .5) * .08, w / 2 + .02, .98 - w / 2), cy = clamp(spots[i][1] + (rnd() - .5) * .08, h / 2 + .02, .98 - h / 2);
    return S(cx - w / 2, cy - h / 2, w, h, { r: Math.round((rnd() - .5) * 16 * 2) / 2, frame, shadow: true, z: Math.floor(rnd() * 20) });
  });
  return { slots, gap: 0, count: n };
}
