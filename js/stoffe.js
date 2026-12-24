// Farben, Rauheit und Metallanteil je Material (Farbe linear, 0 bis 1). Bild und Lichtrechnung benutzen dieselben Farben.
export const STOFFE = {
  stein: [[0.235, 0.22, 0.2], 0.9], boden: [[0.13, 0.125, 0.118], 0.8], dach: [[0.06, 0.043, 0.032], 0.9], holz: [[0.095, 0.062, 0.04], 0.75], dielen: [[0.11, 0.072, 0.045], 0.7],
  russ: [[0.02, 0.018, 0.016], 1], scheit: [[0.03, 0.024, 0.02], 1], grund: [[0.03, 0.03, 0.03], 1], glas: [[0.3, 0.42, 0.36], 0.15],
  eisen: [[0.05, 0.048, 0.045], 0.55, 0.85], stahl: [[0.5, 0.51, 0.53], 0.3, 1], platte: [[0.42, 0.42, 0.43], 0.3, 1], einband: [[0.12, 0.07, 0.04], 0.6], werkstein: [[0.27, 0.25, 0.22], 0.9], rinde: [[0.085, 0.06, 0.042], 0.95], hirnholz: [[0.34, 0.23, 0.13], 0.9], kette: [[0.24, 0.24, 0.25], 0.42, 0.95], zinn: [[0.36, 0.36, 0.35], 0.4, 0.7], messing: [[0.7, 0.5, 0.18], 0.35, 1],
  wachs: [[0.72, 0.64, 0.46], 0.55], ton: [[0.2, 0.115, 0.07], 0.55], brot: [[0.4, 0.24, 0.1], 0.9], leder: [[0.12, 0.06, 0.03], 0.55],
  papier: [[0.55, 0.47, 0.33], 0.9], leinen: [[0.5, 0.45, 0.37], 0.95], wolle: [[0.12, 0.026, 0.022], 1], fell: [[0.2, 0.15, 0.1], 1], banner: [[0.04, 0.07, 0.24], 0.95], teppich: [[0.22, 0.09, 0.06], 1], wappen: [[0.05, 0.09, 0.28], 0.5],
};
// Große Flächen bekommen Lichtkarten, alles andere fragt das Lichtgitter im Raum ab.
export const LICHTKARTE = ['stein', 'boden', 'dach', 'dielen'];
// Nicht in die Lichtrechnung: leuchtet selbst, ist durchsichtig oder nur für die Rechnung da
export const OHNE_RECHNUNG = ['glut', 'glas'], NUR_RECHNUNG = ['grund'];
// Lichtgitter: an jedem Punkt Licht aus sechs Richtungen, Abstand rund 0,5 m
export const GITTER = { von: [-6.6, -0.4, -25.2], bis: [11.0, 10.8, 5.4], zahl: [34, 22, 58] };
// Mond wie Sonne beim Bahnhof (three.js = Blender), Himmel als Leuchtdichte, Feuer und Kerzen in Watt für Blender
export const LICHT = { mondFarbe: [0.5, 0.66, 1.0], mond: 2.4, zenit: [0.1, 0.16, 0.32], horizont: [0.16, 0.2, 0.3], himmel: 0.12, feuerFarbe: [1.0, 0.36, 0.09], feuerWatt: 600, feuerRadius: 0.25, kerzenFarbe: [1.0, 0.6, 0.26], kerzeWatt: 14, kerzeRadius: 0.03 };
