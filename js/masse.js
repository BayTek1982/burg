// Alle Maße der Burg in Metern. Bild, Berührung und Prüfskript rechnen mit denselben Zahlen.
// x: quer (0 = Saalmitte, negativ = Mondseite links), y: hoch (0 = Boden), z: längs (0 = Eingangsgiebel innen, negativ = zum Kopfende)
export const M = {
  saal: { halb: 4.7, laenge: 16.6, traufe: 5.5, first: 10.5 },   // 16,6 x 9,4 m belegt (Stokesay), Höhen nachempfunden
  wand: 1.5, wandInnen: 1.0,                                     // innere Schicht mit Nischen, äußere 0,5 m mit den Fenstern
  joch: 4.15,                                                    // drei Dachbögen, vier Felder
  bogen: { fuss: 3.4, mitteX: 0.6, breite: 0.28, tiefe: 0.36, kehl: 8.6 },
  fenster: { nische: { b: 2.0, y0: 0.45, kaempfer: 3.8, r: 1.5 }, licht: { b: 1.0, y0: 1.4, kaempfer: 4.0, r: 1.0 }, links: [2, 3, 4], rechts: [3, 4] },   // Nummern der Felder
  giebelfenster: { b: 1.0, y0: 6.2, kaempfer: 7.6, r: 1.0 },
  tuerEingang: { x: 0, b: 1.6, kaempfer: 1.9, r: 1.2 },
  tuerKemenate: { x: 2.6, b: 1.1, kaempfer: 1.7, r: 0.8 },
  tuerRuest: { feld: 1, b: 1.1, kaempfer: 1.7, r: 0.8 },
  kamin: { feld: 2, b: 2.2, vor: 0.9, sturz: 1.6, haubeBis: 5.3 },
  tafel: { z0: -11.6, z1: -5.6, b: 1.0, h: 0.78, bank: 0.95 },
  kemenate: { halb: 3.4, z0: -24.1, hoehe: 3.2, wandR: 0.6, balken: { b: 0.29, h: 0.3, abstand: 1.6 },   // Balken wie Wartburg
    nische: { z: -21.1, b: 1.8, y0: 0.45, kaempfer: 1.7, r: 1.35 }, licht: { b: 0.45, ab: 0.32, y0: 1.0, kaempfer: 2.0, r: 0.4 },
    bett: { x0: 1.2, x1: 3.3, z0: -23.9, z1: -22.9 }, truhe: { x: -0.4, z: -22.4 } },
  vorraum: { halb: 2, z1: 4.5, hoehe: 3.2, wand: 0.6, treppe: { x: -1.0, z: 3.45, r: 0.9 } },
  ruest: { x1: 10.2, tiefe: 3, hoehe: 3.0, wand: 0.6 },
  // Einrichtung: was im Weg steht (Schritt 5)
  dinge: { lehnstuhl: { x: 0, z: -12.2 }, ruestungen: [[-3.95, -15.9, 0.35], [4.0, -15.9, -0.3], [4.18, -3.3, -1.35]], holzstapel: { z0: -4.6, z1: -3.8, tief: 0.6 }, fass: { x: 6.75, z: -3.05, r: 0.31 }, waffen: { x0: 9.2 }, ruestKammer: [[9.6, -3.05, -1.2], [9.6, -1.1, -1.9]], hocker: { x: -2.2, z: -20.3, r: 0.18 }, schreibtisch: { x0: -2.6, x1: -1.4, z0: -24.1, z1: -23.5 }, vorraumBank: { x0: 1.55, x1: 2.0, z0: 1.75, z1: 2.75 },
    leuchter: { y: 3.3, r: 0.85 }, staender: [[-1.75, -4.7], [1.75, -4.7]] },
  mond: { x: -0.78, y: 0.58, z: -0.22 },   // Richtung ZUM Mond: links, halbhoch, etwas zum Kopfende
  start: { x: 0.4, z: -1.2, gier: 0.05, nick: 0.02 },
  auge: 1.7, augeGeduckt: 1.0, radius: 0.3,
};
export const feldMitte = n => -(n - 0.5) * M.joch;
export const bodenhoehe = () => 0;

// Begehbare Flächen (für das Prüfskript): Räume und Türdurchgänge
export function raeume() {
  const s = M.saal, k = M.kemenate, v = M.vorraum, r = M.ruest, zr = feldMitte(M.tuerRuest.feld), t = [M.tuerEingang, M.tuerKemenate, M.tuerRuest];
  return [
    { name: 'Saal', x0: -s.halb, x1: s.halb, z0: -s.laenge, z1: 0 },
    { name: 'Kemenate', x0: -k.halb, x1: k.halb, z0: k.z0, z1: -s.laenge - M.wand },
    { name: 'Vorraum', x0: -v.halb, x1: v.halb, z0: M.wand, z1: v.z1 },
    { name: 'Rüstkammer', x0: s.halb + M.wand, x1: r.x1, z0: zr - r.tiefe / 2, z1: zr + r.tiefe / 2 },
    { name: 'Tür Eingang', x0: -t[0].b / 2, x1: t[0].b / 2, z0: 0, z1: M.wand },
    { name: 'Tür Kemenate', x0: t[1].x - t[1].b / 2, x1: t[1].x + t[1].b / 2, z0: -s.laenge - M.wand, z1: -s.laenge },
    { name: 'Tür Rüstkammer', x0: s.halb, x1: s.halb + M.wand, z0: zr - t[2].b / 2, z1: zr + t[2].b / 2 },
  ];
}

export function hindernisse() {
  const l = [], s = M.saal, w = M.wand, k = M.kemenate, v = M.vorraum, r = M.ruest;
  const kreis = (name, x, z, rr, y0, y1) => l.push({ name, typ: 'kreis', x, z, r: rr, y0, y1 });
  const kasten = (name, x0, x1, z0, z1, y0 = -1, y1 = 12) => l.push({ name, typ: 'kasten', x0, x1, z0, z1, y0, y1 });
  const zr = feldMitte(M.tuerRuest.feld), tr = M.tuerRuest.b / 2, te = M.tuerEingang.b / 2, tk = M.tuerKemenate;
  kasten('Wand', -s.halb - w, -s.halb, -s.laenge - w, w);                                       // Langwand links
  kasten('Wand', s.halb, s.halb + w, -s.laenge - w, zr - tr); kasten('Wand', s.halb, s.halb + w, zr + tr, w);   // rechts mit Tür zur Rüstkammer
  kasten('Wand', -s.halb, -te, 0, w); kasten('Wand', te, s.halb, 0, w);                         // Eingangsgiebel
  kasten('Wand', -s.halb, tk.x - tk.b / 2, -s.laenge - w, -s.laenge); kasten('Wand', tk.x + tk.b / 2, s.halb, -s.laenge - w, -s.laenge);   // Kopfwand
  kasten('Wand', -k.halb - w, -k.halb, k.z0 - 1, -s.laenge - w); kasten('Wand', k.halb, k.halb + 1, k.z0 - 1, -s.laenge - w); kasten('Wand', -k.halb - w, k.halb + 1, k.z0 - 1, k.z0);   // Kemenate
  kasten('Wand', -v.halb - 1, -v.halb, w, v.z1 + 1); kasten('Wand', v.halb, v.halb + 1, w, v.z1 + 1); kasten('Wand', -v.halb - 1, v.halb + 1, v.z1, v.z1 + 1);   // Vorraum
  kasten('Wand', s.halb + w, r.x1 + 1, zr - r.tiefe / 2 - 1, zr - r.tiefe / 2); kasten('Wand', s.halb + w, r.x1 + 1, zr + r.tiefe / 2, zr + r.tiefe / 2 + 1); kasten('Wand', r.x1, r.x1 + 1, zr - r.tiefe / 2 - 1, zr + r.tiefe / 2 + 1);   // Rüstkammer
  const km = M.kamin, zk = feldMitte(km.feld); kasten('Kamin', s.halb - km.vor, s.halb, zk - km.b / 2 - 0.4, zk + km.b / 2 + 0.4);
  const t = M.tafel; kasten('Tafel', -t.b / 2, t.b / 2, t.z0, t.z1, 0, 1.2);
  for (const q of [-1, 1]) kasten('Bank', q * t.bank - 0.2, q * t.bank + 0.2, t.z0 + 0.2, t.z1 - 0.2, 0, 1.2);
  kasten('Bett', k.bett.x0, k.bett.x1, k.bett.z0, k.bett.z1, 0, 1.2); kasten('Truhe', k.truhe.x - 0.6, k.truhe.x + 0.6, k.truhe.z - 0.35, k.truhe.z + 0.35, 0, 1.2);
  const d = M.dinge; kasten('Lehnstuhl', d.lehnstuhl.x - 0.33, d.lehnstuhl.x + 0.33, d.lehnstuhl.z - 0.33, d.lehnstuhl.z + 0.3, 0, 1.6);
  for (const [x, z] of d.ruestungen) kreis('Rüstung', x, z, 0.36, 0, 2); for (const [x, z] of d.staender) kreis('Kerzenständer', x, z, 0.2, 0, 1.9);
  kasten('Holzstapel', s.halb - d.holzstapel.tief, s.halb, d.holzstapel.z0, d.holzstapel.z1, 0, 1.2);
  kreis('Fass', d.fass.x, d.fass.z, d.fass.r, 0, 1.2); kasten('Waffen', d.waffen.x0, r.x1, zr - r.tiefe / 2, zr + r.tiefe / 2, 0, 2.6); kreis('Hocker', d.hocker.x, d.hocker.z, d.hocker.r, 0, 1.0);
  { const t = d.schreibtisch, v2 = d.vorraumBank; kasten('Schreibpult', t.x0, t.x1, t.z0, t.z1, 0, 1.3); kasten('Bank im Vorraum', v2.x0, v2.x1, v2.z0, v2.z1, 0, 1); }
  kreis('Wendeltreppe', v.treppe.x, v.treppe.z, v.treppe.r, -1, 4);
  return l;
}

export function zufall(saat) {
  let a = saat >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const feuerOrt = () => [M.saal.halb - 0.5, 0.6, feldMitte(M.kamin.feld)];   // Mitte der Flammen
