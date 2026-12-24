// Rohbau: Rittersaal mit Dachstuhl, Kamin und Fenstern, dazu Kemenate, Vorraum und Rüstkammer.
import * as THREE from 'three';
import { M, feldMitte } from './masse.js';
import { einrichten } from './dinge.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lage = (X, Z, o) => new THREE.Matrix4().makeBasis(V(...X), V(0, 1, 0), V(...Z)).setPosition(...o);
const winkel = (b, r) => Math.acos((r - b / 2) / r);

// Wandfläche von 0 bis L, oben nach "dach" (Punkte von rechts nach links); Türen sind Kerben im Umriss
function wandForm(L, dach, tueren = []) {
  const f = new THREE.Shape(); f.moveTo(0, 0);
  for (const t of [...tueren].sort((a, b) => a.c - b.c)) {
    const a = winkel(t.b, t.r), l = t.c - t.b / 2, r = t.c + t.b / 2;
    f.lineTo(l, 0); f.lineTo(l, t.kaempfer); f.absarc(l + t.r, t.kaempfer, t.r, Math.PI, Math.PI - a, true); f.absarc(r - t.r, t.kaempfer, t.r, a, 0, true); f.lineTo(r, 0);
  }
  f.lineTo(L, 0); for (const p of dach) f.lineTo(...p); f.closePath(); return f;
}
function loch(c, o) {   // Spitzbogen-Öffnung
  const p = new THREE.Path(), a = winkel(o.b, o.r), l = c - o.b / 2, r = c + o.b / 2;
  p.moveTo(l, o.y0); p.lineTo(r, o.y0); p.lineTo(r, o.kaempfer); p.absarc(r - o.r, o.kaempfer, o.r, 0, a, false); p.absarc(l + o.r, o.kaempfer, o.r, Math.PI - a, Math.PI, false); p.closePath(); return p;
}
// Dicke Wand in zwei Schichten: innen die breiten Nischen, außen die schmalen Fenster
function wand(b, L, dach, X, Z, o, tueren, nischen, lichter) {
  const innen = wandForm(L, dach, tueren), aussen = wandForm(L, dach, tueren), d = M.wand - M.wandInnen;
  innen.holes.push(...nischen); aussen.holes.push(...lichter);
  b.extrudiert('stein', innen, M.wandInnen, lage(X, Z, o));
  b.extrudiert('stein', aussen, d, lage(X, Z, [o[0] + Z[0] * M.wandInnen, o[1], o[2] + Z[2] * M.wandInnen]));
}
function viereckNach(b, mat, p, n) {   // Viereck, dessen Vorderseite nach n zeigt
  const a = V(...p[1]).sub(V(...p[0])), c = V(...p[2]).sub(V(...p[0]));
  return b.viereck(mat, a.cross(c).dot(V(...n)) < 0 ? [...p].reverse() : p);
}

function dachstuhl(b) {
  const s = M.saal, g = M.bogen, steig = (s.first - s.traufe) / s.halb, entlang = V(0, 0, 1);
  const dachY = (x, ab = 0) => s.first - Math.abs(x) * steig - ab;
  { // Dachhaut
    const xa = s.halb + 0.2, w = Math.atan(steig), len = Math.hypot(xa, xa * steig);
    for (const q of [-1, 1]) b.box('dach', q * (xa / 2 + Math.sin(w) * 0.1), s.first - xa * steig / 2 + Math.cos(w) * 0.1, -s.laenge / 2, len, 0.2, s.laenge + 0.2, 0, 0, -q * w);
  }
  for (let z = -0.42; z > -s.laenge; z -= 0.83) for (const q of [-1, 1]) b.stab('holz', [q * (s.halb - 0.05), dachY(s.halb - 0.05, 0.09), z], [0, dachY(0, 0.09), z], 0.14, 0.1, entlang);   // Sparren
  for (const q of [-1, 1]) for (const x of [s.halb / 3, s.halb * 2 / 3]) b.stab('holz', [q * x, dachY(x, 0.28), 0], [q * x, dachY(x, 0.28), -s.laenge], 0.2, 0.22);   // Pfetten
  b.stab('holz', [0, dachY(0, 0.3), 0], [0, dachY(0, 0.3), -s.laenge], 0.2, 0.26);   // Firstbalken
  for (let i = 1; i <= 3; i++) {   // drei große Bögen
    const z = -i * M.joch, fx = s.halb - 0.15, R = fx + g.mitteX, ende = Math.acos(-g.mitteX / R), n = 14;
    for (const q of [-1, 1]) {
      b.leiste('holz', Array.from({ length: n + 1 }, (_, j) => { const t = Math.PI + (ende - Math.PI) * j / n; return [-q * (g.mitteX + R * Math.cos(t)), g.fuss + R * Math.sin(t), z]; }), g.tiefe, g.breite, entlang);
      for (const d of [-1, 1]) for (const j of [1, 1.6, 6.8, 7.4, 12.6, 13.2]) { const t = Math.PI + (ende - Math.PI) * j / n, v = (j * 10 % 2 ? 0.07 : -0.07), x = -q * (g.mitteX + (R + v) * Math.cos(t)), y = g.fuss + (R + v) * Math.sin(t); b.rohr('holz', [x, y, z + d * g.breite / 2 - d * 0.02], [x, y, z + d * (g.breite / 2 + 0.022)], 0.016, 0.014, 7); }   // Holznägel
      b.stab('holz', [q * fx, 2.3, z], [q * fx, g.fuss + 0.5, z], g.breite, g.tiefe, V(q, 0, 0));   // Wandpfosten
      { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0.42, 0); f.lineTo(0.42, -0.1); f.lineTo(0.38, -0.13); f.quadraticCurveTo(0.33, -0.3, 0.17, -0.36); f.quadraticCurveTo(0.12, -0.47, 0, -0.52); f.closePath(); b.extrudiert('stein', f, 0.42, new THREE.Matrix4().makeBasis(V(-q, 0, 0), V(0, 1, 0), V(0, 0, -q)).setPosition(q * s.halb, 2.32, z + q * 0.21)); }                                   // Konsole
      b.stab('holz', [q * fx, dachY(fx, 0.33), z], [0, dachY(0, 0.33), z], 0.3, 0.24, entlang);     // Bindersparren
    }
    const xk = (s.first - g.kehl - 0.3) / steig + 0.1; b.stab('holz', [-xk, g.kehl, z], [xk, g.kehl, z], 0.24, 0.3);   // Kehlbalken
    for (const d of [-1, 1]) { b.box('eisen', 0, g.kehl, z + d * 0.127, 0.62, 0.06, 0.012); b.box('eisen', 0, g.kehl, z + d * 0.129, 0.07, 0.4, 0.012); for (const x of [-0.26, -0.13, 0.13, 0.26]) b.kugel('eisen', x, g.kehl, z + d * 0.135, 0.016, 1, 1, 0.6, 7); }
  }
}

function kamin(b) {
  const k = M.kamin, x = M.saal.halb, z = feldMitte(k.feld), h = k.b / 2;
  b.box('stein', x - 0.55, 0.06, z, 1.1, 0.12, k.b + 0.7);
  for (const q of [-1, 1]) b.box('stein', x - k.vor / 2, k.sturz / 2, z + q * (h + 0.175), k.vor, k.sturz, 0.35);
  b.box('stein', x - k.vor / 2, k.sturz + 0.175, z, k.vor, 0.35, k.b + 0.7);
  const y0 = k.sturz + 0.35, y1 = k.haubeBis, u = [[x - k.vor, y0, z - h - 0.35], [x - k.vor, y0, z + h + 0.35], [x, y0, z + h + 0.35], [x, y0, z - h - 0.35]], o = [[x - 0.3, y1, z - 0.8], [x - 0.3, y1, z + 0.8], [x, y1, z + 0.8], [x, y1, z - 0.8]];
  viereckNach(b, 'stein', [u[0], u[1], o[1], o[0]], [-1, 0.2, 0]); viereckNach(b, 'stein', [u[1], u[2], o[2], o[1]], [0, 0.2, 1]); viereckNach(b, 'stein', [u[3], u[0], o[0], o[3]], [0, 0.2, -1]); viereckNach(b, 'stein', o, [0, 1, 0]);
  b.box('stein', x - 0.03, k.sturz / 2, z, 0.06, k.sturz + 0.1, k.b + 0.1);
  // Scheite auf den Feuerböcken, darunter das Glutbett
  b.rohr('scheit', [x - 0.55, 0.33, z - 0.55], [x - 0.42, 0.34, z + 0.5], 0.085); b.rohr('scheit', [x - 0.3, 0.33, z - 0.45], [x - 0.36, 0.35, z + 0.55], 0.075); b.rohr('scheit', [x - 0.52, 0.47, z - 0.35], [x - 0.3, 0.46, z + 0.38], 0.065); b.rohr('scheit', [x - 0.25, 0.2, z - 0.2], [x - 0.6, 0.17, z + 0.1], 0.05);
  b.box('glut', x - 0.42, 0.13, z, 0.5, 0.05, 1.15);
  { const rz = b.holzZufall; for (let i = 0; i < 230; i++) { const u = (rz() + rz() + rz()) / 1.5 - 1, v = rz() + rz() - 1, r = 0.012 + rz() * rz() * 0.034, g = new THREE.DodecahedronGeometry(r, 0); b.dazu('glut', g, new THREE.Matrix4().compose(V(x - 0.42 + v * 0.3, 0.135 + 0.07 * (1 - u * u) * (1 - v * v) * rz() + r * 0.4, z + u * 0.68), new THREE.Quaternion().setFromEuler(new THREE.Euler(rz() * 6, rz() * 6, 0)), V(1.3, 0.8, 1))); } }   // Glutbrocken und Asche
}

function einrichtung(b) {
  const t = M.tafel, zm = (t.z0 + t.z1) / 2, l = t.z1 - t.z0;
  for (let i = 0; i < 4; i++) b.box('holz', (i - 1.5) * t.b / 4, t.h - 0.035 - (i % 2) * 0.003, zm + (i - 1.5) * 0.012, t.b / 4 - 0.006, 0.07, l - (i % 3) * 0.02);   // vier Bohlen
  for (const z of [t.z0 + 0.5, zm, t.z1 - 0.5]) for (let i = 0; i < 4; i++) b.rohr('eisen', [(i - 1.5) * t.b / 4, t.h - 0.02, z], [(i - 1.5) * t.b / 4, t.h + 0.002, z], 0.009, 0.007, 7);
  b.box('holz', 0, t.h - 0.1, zm, 0.12, 0.05, l - 0.6);
  for (const z of [t.z0 + 0.5, zm, t.z1 - 0.5]) { b.box('holz', 0, (t.h - 0.08) / 2, z, 0.7, t.h - 0.08, 0.1); b.box('holz', 0, 0.2, z, 0.12, 0.1, 0.9); }
  for (const q of [-1, 1]) { b.box('holz', q * t.bank, 0.43, zm, 0.34, 0.06, l - 0.4); for (const z of [t.z0 + 0.6, zm, t.z1 - 0.6]) b.box('holz', q * t.bank, 0.2, z, 0.3, 0.4, 0.07); }
}

function kemenate(b) {
  const k = M.kemenate, z1 = -M.saal.laenge - M.wand, L = z1 - k.z0, H = k.hoehe + k.balken.h, W = H + 0.1, zm = (k.z0 + z1) / 2, c = k.nische.z - k.z0;
  wand(b, L, [[L, W], [0, W]], [0, 0, 1], [-1, 0, 0], [-k.halb, 0, k.z0], [], [loch(c, k.nische)], [loch(c - k.licht.ab, k.licht), loch(c + k.licht.ab, k.licht)]);
  { const x = -k.halb - M.wandInnen - 0.25, z = k.nische.z; viereckNach(b, 'glas', [[x, 0.95, z - 0.6], [x, 0.95, z + 0.6], [x, 2.45, z + 0.6], [x, 2.45, z - 0.6]], [1, 0, 0]); }   // Bleiglas
  b.rohr('stein', [-k.halb - M.wandInnen - 0.25, k.licht.y0, k.nische.z], [-k.halb - M.wandInnen - 0.25, k.licht.kaempfer + 0.1, k.nische.z], 0.07);   // Säulchen im Doppelfenster
  b.box('stein', k.halb + k.wandR / 2, W / 2, zm, k.wandR, W, L + 1.2); b.box('stein', -0.45, W / 2, k.z0 - 0.3, 2 * k.halb + 2.7, W, 0.6);
  b.box('dielen', 0, -0.1, zm - 0.2, 2 * k.halb + 0.8, 0.2, L + 0.4); b.box('dielen', -0.4, H + 0.075, zm - 0.2, 9, 0.15, L + 1);   // Dielen, Deckenbretter
  for (let z = z1 - k.balken.abstand / 2; z > k.z0; z -= k.balken.abstand) b.stab('holz', [-k.halb, k.hoehe + k.balken.h / 2, z], [k.halb, k.hoehe + k.balken.h / 2, z], k.balken.b, k.balken.h);
}

function vorraum(b) {
  const v = M.vorraum, w = v.wand, z0 = M.wand, zm = (z0 + v.z1) / 2, l = v.z1 - z0, h = v.hoehe, t = v.treppe;
  for (const q of [-1, 1]) b.box('stein', q * (v.halb + w / 2), h / 2 + 0.05, zm, w, h + 0.1, l);
  b.box('stein', 0, h / 2 + 0.05, v.z1 + w / 2, 2 * v.halb + 2 * w, h + 0.1, w); b.box('dielen', 0, h + 0.1, zm + w / 2, 2 * v.halb + 2 * w, 0.2, l + w); b.box('boden', 0, -0.1, zm + w / 2, 2 * v.halb + 2 * w, 0.2, l + w);
  for (let i = 0; i < 6; i++) b.box('holz', 0.4 + i * 0.2, 1.1, v.z1 - 0.035, 0.194, 2.2, 0.055);   // Außentür aus Bohlen, geschlossen
  b.box('russ', 0.9, 1.1, v.z1 - 0.004, 1.2, 2.2, 0.008);
  for (const y of [0.35, 1.1, 1.85]) { b.box('eisen', 0.86, y, v.z1 - 0.067, 1.08, 0.075, 0.01); for (let i = 0; i < 6; i++) b.kugel('eisen', 0.4 + i * 0.2, y, v.z1 - 0.074, 0.017, 1, 1, 0.7, 8); }
  b.dazu('eisen', new THREE.TorusGeometry(0.06, 0.009, 7, 20), new THREE.Matrix4().makeTranslation(0.42, 1.18, v.z1 - 0.085)); b.box('holz', 0.9, 1.45, v.z1 - 0.222, 1.62, 0.11, 0.085); for (const q of [-1, 1]) { const x = 0.9 + q * 0.7; b.box('eisen', x, 1.388, v.z1 - 0.225, 0.045, 0.012, 0.115); b.box('eisen', x, 1.42, v.z1 - 0.276, 0.045, 0.076, 0.012); b.box('eisen', x, 1.42, v.z1 - 0.172, 0.045, 0.19, 0.01); for (const h of [1.345, 1.495]) b.kugel('eisen', x, h, v.z1 - 0.178, 0.009, 1, 1, 1, 10); }   // Ring, Riegelbalken in zwei Eisenhaken
  for (const q of [-1, 1]) b.box('stein', 0.9 + q * 0.72, 1.2, v.z1 - 0.06, 0.24, 2.4, 0.14); b.box('stein', 0.9, 2.4, v.z1 - 0.06, 1.68, 0.3, 0.16);
  { const g = b.rohr('stein', [t.x, 0, t.z], [t.x, h, t.z], 0.15), alt = new THREE.CylinderGeometry(0.15, 0.15, h, 14).attributes.uv; for (let i = 0; i < 30; i++) g.attributes.uv.setXY(i, alt.getX(i) * 0.94, alt.getY(i) * h); }     // Wendeltreppe nach oben, noch nicht begehbar
  for (let i = 0; i < 16; i++) {   // Keilstufen
    const a = 0.4 + i * 0.42, f = new THREE.Shape(); f.moveTo(0.1 * Math.cos(-0.02), 0); f.lineTo(0.9, -0.02); f.absarc(0, 0, 0.9, 0, 0.47, false); f.lineTo(0.1, 0.05); f.closePath();
    b.extrudiert('stein', f, 0.2, new THREE.Matrix4().makeRotationY(a).setPosition(t.x, 0.2 + i * 0.2, t.z).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.2)));
  }
}

function ruestkammer(b) {
  const r = M.ruest, x0 = M.saal.halb + M.wand, z = feldMitte(M.tuerRuest.feld), l = r.x1 - x0, w = r.wand, h = r.hoehe, xm = (x0 + r.x1) / 2;
  for (const q of [-1, 1]) b.box('stein', xm + w / 2, h / 2 + 0.05, z + q * (r.tiefe / 2 + w / 2), l + w, h + 0.1, w);
  b.box('stein', r.x1 + w / 2, h / 2 + 0.05, z, w, h + 0.1, r.tiefe); b.box('dielen', xm + w / 2, h + 0.1, z, l + w, 0.2, r.tiefe + 2 * w); b.box('boden', xm + w / 2, -0.1, z, l + w, 0.2, r.tiefe + 2 * w);
}

export function saalBauen(b) {
  const s = M.saal, w = M.wand, f = M.fenster, L = s.laenge + 2 * w, oben = [[L, s.traufe + 0.05], [0, s.traufe + 0.05]];   // Mauern greifen 5 cm ins Dach
  const cl = n => feldMitte(n) + s.laenge + w, cr = n => w - feldMitte(n), tr = { ...M.tuerRuest, c: cr(M.tuerRuest.feld) };
  wand(b, L, oben, [0, 0, 1], [-1, 0, 0], [-s.halb, 0, -s.laenge - w], [], f.links.map(n => loch(cl(n), f.nische)), f.links.map(n => loch(cl(n), f.licht)));
  wand(b, L, oben, [0, 0, -1], [1, 0, 0], [s.halb, 0, w], [tr], f.rechts.map(n => loch(cr(n), f.nische)), f.rechts.map(n => loch(cr(n), f.licht)));
  for (const [q, liste] of [[-1, f.links], [1, f.rechts]]) for (const n of liste) b.stab('stein', [q * (s.halb + M.wandInnen + 0.25), f.licht.y0, feldMitte(n)], [q * (s.halb + M.wandInnen + 0.25), f.licht.kaempfer + 0.8, feldMitte(n)], 0.1, 0.1, V(0, 0, 1));   // Mittelpfosten
  for (const [q, liste] of [[-1, f.links], [1, f.rechts]]) for (const n of liste) { const x = q * (s.halb + M.wandInnen + 0.25), z = feldMitte(n); viereckNach(b, 'glas', [[x, 1.35, z - 0.55], [x, 1.35, z + 0.55], [x, 4.95, z + 0.55], [x, 4.95, z - 0.55]], [-q, 0, 0]); }   // Bleiglas
  { const g = M.giebelfenster; viereckNach(b, 'glas', [[-0.55, g.y0 - 0.05, w / 2], [0.55, g.y0 - 0.05, w / 2], [0.55, g.kaempfer + 0.95, w / 2], [-0.55, g.kaempfer + 0.95, w / 2]], [0, 0, -1]); }
  // Giebelwände greifen 5 cm in die Langwände, sonst scheint an den Ecken der Himmel durch
  const e = 0.05, B = 2 * s.halb + 2 * e, giebelE = [[B, s.traufe + 0.05], [s.halb + e, s.first + 0.05], [0, s.traufe + 0.05]];
  { const a = wandForm(B, giebelE, [{ ...M.tuerEingang, c: s.halb + e }]); a.holes.push(loch(s.halb + e, M.giebelfenster)); b.extrudiert('stein', a, w, lage([1, 0, 0], [0, 0, 1], [-s.halb - e, 0, 0])); }
  b.extrudiert('stein', wandForm(B, giebelE, [{ ...M.tuerKemenate, c: s.halb + e - M.tuerKemenate.x }]), w, lage([-1, 0, 0], [0, 0, -1], [s.halb + e, 0, -s.laenge]));
  b.box('boden', 0, -0.1, -s.laenge / 2, 2 * s.halb + 2 * w, 0.2, s.laenge + 2 * w);
  b.box('grund', 1.5, -0.35, -10, 26, 0.6, 40);   // Fels unter der Burg: nur für die Lichtrechnung, damit kein Himmelslicht von unten kommt
  dachstuhl(b); kamin(b); einrichtung(b); kemenate(b); vorraum(b); ruestkammer(b); einrichten(b);
}
