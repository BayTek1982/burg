// Einrichtung (Schritt 5): Kerzen und Leuchter, Wappen, Banner und Wandteppiche, Geschirr, Lehnstuhl, Rüstungen, Bett, Truhe, Waffen.
// Alles aus einfachen Körpern des Baukastens. Jede Kerze meldet ihren Docht an b.kerzen (für Lichtrechnung und Flammen).
import * as THREE from 'three';
import { M, feldMitte } from './masse.js';
import { LICHT } from './stoffe.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lage = (X, Y, Z, o) => new THREE.Matrix4().makeBasis(V(...X), V(...Y), V(...Z)).setPosition(...o);
// Drehkörper mit eigener Streckung und Drehung um die Hochachse
function dreh(b, mat, punkte, x, y, z, seiten = 14, sx = 1, sz = 1, ry = 0) {
  const g = new THREE.LatheGeometry(punkte.map(p => new THREE.Vector2(p[0], p[1])), seiten);
  return b.dazu(mat, g, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(sx, 1, sz)));
}
// Freie Fläche aus einer Formel f(u, v) -> [x, y, z]; u läuft nach rechts, v nach oben, dann zeigt die Außenseite nach vorn. Koordinaten in Metern.
function flaeche(f, nu, nv, breit = 1, hoch = 1, v0 = 0) {
  const pos = [], uv = [], id = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu * breit, v0 + j / nv * hoch); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; id.push(a, a + 1, c + 1, a, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g;
}
const stufen = (P, y) => { let i = 1; while (i < P.length - 1 && y > P[i][0]) i++; const [a, b] = [P[i - 1], P[i]], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), q = t * t * (3 - 2 * t); return a.slice(1).map((v, k) => v + (b[k + 1] - v) * q); };   // weich zwischen Stützwerten
// Kerze: rund, oben eingeschmolzen mit weichem Rand, Wachs ist an der Seite heruntergelaufen
function kerze(b, x, y, z, hoch = 0.17, r = 0.017, watt = LICHT.kerzeWatt) {
  const zf = k => { const q = Math.sin(x * 127.1 + z * 311.7 + y * 74.7 + k * 19.19) * 43758.5453; return q - Math.floor(q); }, ph = zf(1) * 6.28, oben = hoch - 0.0, v0 = 0.17 - hoch;
  const prof = [[0, 1.12], [0.03, 1.05], [0.1, 1.0], [0.8, 0.97], [0.955, 0.98], [0.985, 0.93], [1, 0.8], [0.985, 0.62], [0.965, 0.3], [0.96, 0.02]];
  b.dazu('wachs', flaeche((u, v) => { const [h, q] = prof[Math.round(v * 9)], a = u * 2 * Math.PI, w = 1 + 0.035 * Math.sin(a * 2 + ph + h * 3) + 0.02 * Math.sin(a * 5 + ph * 2); return [x + Math.sin(a) * r * q * w, y + h * oben + (h > 0.9 ? Math.sin(a + ph) * 0.0025 : 0), z + Math.cos(a) * r * q * w]; }, 18, 9, 0.1, hoch, v0));
  for (let i = 0; i < 4; i++) {   // Wachsnasen
    const a = ph + i * 1.57 + zf(i + 2), l = hoch * (0.12 + 0.42 * zf(i + 7)), d = 0.0026 + 0.0016 * zf(i + 12), y1 = hoch * 0.975, R = r * 0.985;
    b.dazu('wachs', flaeche((u, v) => { const t = u * 2 * Math.PI, dick = v < 0.02 || v > 0.98 ? 0.05 : v < 0.4 ? 1.25 - 0.4 * v : 0.95 - 0.2 * v, X = Math.sin(t) * d * dick, Z = Math.cos(t) * d * dick * 0.85; return [x + Math.sin(a) * (R + Z) + Math.cos(a) * X, y + y1 - l + v * l, z + Math.cos(a) * (R + Z) - Math.sin(a) * X]; }, 7, 6, 0.02, l, v0 + y1 - l));
  }
  b.rohr('russ', [x, y + hoch - 0.008, z], [x + (zf(20) - 0.5) * 0.004, y + hoch + 0.012, z + (zf(21) - 0.5) * 0.004], 0.0016, 0.0013, 5);
  b.kerzen.push([x, y + hoch + 0.04, z, watt]);
}
const TELLER = [[0, 0.006], [0.085, 0.006], [0.128, 0.022], [0.132, 0.02], [0.086, 0], [0, 0]], SCHALE = [[0, 0.012], [0.05, 0.012], [0.1, 0.05], [0.105, 0.05], [0.055, 0], [0, 0]];
const BECHER = [[0, 0], [0.04, 0], [0.042, 0.006], [0.012, 0.02], [0.01, 0.07], [0.035, 0.09], [0.04, 0.15], [0.036, 0.15], [0.03, 0.095], [0, 0.085]];
const KRUG = [[0, 0], [0.07, 0], [0.1, 0.08], [0.095, 0.17], [0.05, 0.23], [0.055, 0.29], [0.047, 0.29], [0.04, 0.235], [0, 0.23]];
const STOCK = [[0, 0], [0.06, 0], [0.065, 0.012], [0.02, 0.03], [0.014, 0.12], [0.022, 0.14], [0.014, 0.16], [0.014, 0.24], [0.045, 0.25], [0.048, 0.262], [0.02, 0.262], [0, 0.255]];
const leuchterStock = (b, x, y, z) => { dreh(b, 'messing', STOCK, x, y, z, 32); kerze(b, x, y + 0.258, z); };
// Tropfschale mit Tülle für die Kerze, rund gedreht, Rand leicht wellig vom Hammer
function tropfschale(b, x, y, z, r) {
  const g = new THREE.LatheGeometry([[0, 0], [0.014, 0], [r * 0.55, 0.004], [r * 0.93, 0.013], [r, 0.02], [r * 0.98, 0.0225], [r * 0.93, 0.0205], [r * 0.55, 0.0085], [0.0275, 0.0075], [0.0265, 0.03], [0.0225, 0.03], [0.022, 0.008], [0, 0.008]].map(p => new THREE.Vector2(...p)), 32), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const X = a.getX(i), Z = a.getZ(i), q = Math.hypot(X, Z) / r, w = Math.atan2(X, Z), k = q > 0.6 ? (q - 0.6) * 2.5 : 0; a.setY(i, a.getY(i) + k * 0.0007 * Math.sin(w * 5 + x * 9 + z * 5)); a.setX(i, X * (1 + k * 0.008 * Math.sin(w * 3 + z * 7))); a.setZ(i, Z * (1 + k * 0.008 * Math.sin(w * 3 + z * 7))); }
  g.computeVertexNormals(); b.dazu('eisen', g, new THREE.Matrix4().makeTranslation(x, y, z));
}
const schwung = (b, punkte, r, n = 28) => b.dazu('eisen', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map(p => V(...p))), n, r, 9));   // gebogener Rundstahl

// Wandleuchter: geschmiedeter Arm mit Tropfschale und Kerze; n = Richtung von der Wand in den Raum
function wandleuchter(b, x, y, z, nx, nz) {
  const p = a => [x + nx * a, 0, z + nz * a];
  // Wandblech mit spitzem Fuß und zwei Nägeln, geschwungener Arm, darüber eine Schnecke als Stütze
  const f = new THREE.Shape(); f.moveTo(-0.028, 0.1); f.quadraticCurveTo(0, 0.135, 0.028, 0.1); f.lineTo(0.034, -0.06); f.quadraticCurveTo(0.026, -0.1, 0, -0.14); f.quadraticCurveTo(-0.026, -0.1, -0.034, -0.06); f.closePath();
  b.dazu('eisen', new THREE.ExtrudeGeometry(f, { depth: 0.006, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 10 }), lage([nz, 0, -nx], [0, 1, 0], [nx, 0, nz], [x + nx * 0.004, y, z + nz * 0.004]));
  for (const h of [0.085, -0.095]) b.kugel('eisen', x + nx * 0.014, y + h, z + nz * 0.014, 0.0085, 1, 1, 1, 10);
  const q = (a, h) => { const c = p(a); return [c[0], y + h, c[2]]; }, a2 = p(0.24);
  schwung(b, [q(0.008, -0.055), q(0.06, -0.075), q(0.13, -0.105), q(0.2, -0.095), q(0.235, -0.05), q(0.24, 0.003)], 0.0085);
  schwung(b, [q(0.008, 0.055), q(0.07, 0.045), q(0.13, 0.005), q(0.15, -0.045), q(0.125, -0.075), q(0.098, -0.058), q(0.104, -0.036), q(0.12, -0.042)], 0.0055, 36);
  b.kugel('eisen', a2[0], y - 0.012, a2[2], 0.015, 1, 0.8, 1, 12); tropfschale(b, a2[0], y, a2[2], 0.056); kerze(b, a2[0], y + 0.012, a2[2], 0.19, 0.019);
}
// Radleuchter über der Tafel: Eisenreif an Ketten mit acht Kerzen
function radleuchter(b) {
  const L = M.dinge.leuchter, z = -2 * M.joch, y = L.y, r = L.r, g = new THREE.TorusGeometry(r, 0.022, 10, 72);
  b.dazu('eisen', g, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y, z)); b.dazu('eisen', new THREE.TorusGeometry(r * 0.35, 0.016, 10, 40), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y, z));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, c = Math.cos(a), s = Math.sin(a); b.stab('eisen', [c * r * 0.35, y, z + s * r * 0.35], [c * r, y, z + s * r], 0.02, 0.014); b.rohr('eisen', [c * r, y, z + s * r], [0, y + 1.15, z], 0.007, 0.007, 5); }
  b.rohr('eisen', [0, y + 1.15, z], [0, M.bogen.kehl - 0.15, z], 0.009, 0.009, 5); b.kugel('eisen', 0, y + 1.15, z, 0.035);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.cos(a) * r, zz = z + Math.sin(a) * r; tropfschale(b, x, y + 0.02, zz, 0.05); kerze(b, x, y + 0.03, zz, 0.15, 0.018); }
}
// Schildform (Dreieckschild), 0,9 m breit, Mitte bei 0; die Zeichnung macht js/oberflaechen.js aus diesen Koordinaten
function schildForm(gr = 1) { const f = new THREE.Shape(), b = 0.45 * gr; f.moveTo(-b, 0.5 * gr); f.lineTo(b, 0.5 * gr); f.lineTo(b, 0.05 * gr); f.quadraticCurveTo(b, -0.35 * gr, 0, -0.62 * gr); f.quadraticCurveTo(-b, -0.35 * gr, -b, 0.05 * gr); f.closePath(); return f; }

// Stehender Kerzenständer aus Schmiedeeisen mit drei Kerzen, 1,6 m hoch
function staender(b, x, z) {
  b.rohr('eisen', [x, 0.06, z], [x, 1.5, z], 0.014, 0.012, 14); b.kugel('eisen', x, 0.8, z, 0.03, 1, 1.6, 1, 20);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, c = Math.cos(a), s = Math.sin(a); schwung(b, [[x, 0.24, z], [x + c * 0.06, 0.185, z + s * 0.06], [x + c * 0.13, 0.125, z + s * 0.13], [x + c * 0.19, 0.035, z + s * 0.19], [x + c * 0.225, 0.012, z + s * 0.225], [x + c * 0.25, 0.022, z + s * 0.25]], 0.0105); }
  const arm = (c, s, y) => { schwung(b, [[x, y - 0.17, z], [x + c * 0.05, y - 0.145, z + s * 0.05], [x + c * 0.12, y - 0.13, z + s * 0.12], [x + c * 0.157, y - 0.075, z + s * 0.157], [x + c * 0.16, y + 0.003, z + s * 0.16]], 0.0075); tropfschale(b, x + c * 0.16, y, z + s * 0.16, 0.046); kerze(b, x + c * 0.16, y + 0.008, z + s * 0.16, 0.16, 0.018); };
  arm(1, 0, 1.42); arm(-1, 0, 1.42); tropfschale(b, x, 1.5, z, 0.046); b.kugel('eisen', x, 1.25, z, 0.021, 1, 1.2, 1, 14); kerze(b, x, 1.508, z, 0.19, 0.018);
}

function amKamin(b) {
  const k = M.kamin, x = M.saal.halb, z = feldMitte(k.feld), th = Math.atan(0.6 / (k.haubeBis - k.sturz - 0.35)), s = Math.sin(th), c = Math.cos(th);
  // Wappen an der Haube, mit ihr geneigt
  b.extrudiert('wappen', schildForm(), 0.045, lage([0, 0, 1], [s, c, 0], [-c, s, 0], [x - k.vor + (3.45 - k.sturz - 0.35) * Math.tan(th) - 0.005, 3.45, z]));
  for (const q of [-1, 1]) {   // Feuerböcke
    const zz = z + q * 0.36; b.stab('eisen', [x - 0.72, 0.24, zz], [x - 0.12, 0.24, zz], 0.035, 0.035); b.stab('eisen', [x - 0.72, 0, zz], [x - 0.72, 0.62, zz], 0.04, 0.04, V(1, 0, 0)); b.stab('eisen', [x - 0.15, 0, zz], [x - 0.15, 0.24, zz], 0.035, 0.035, V(1, 0, 0)); b.kugel('eisen', x - 0.72, 0.66, zz, 0.045);
  }
  b.stab('eisen', [x - 0.95, 0.12, z + 1.32], [x - 0.86, 1.15, z + 1.42], 0.016, 0.016); b.box('eisen', x - 0.955, 0.13, z + 1.32, 0.02, 0.03, 0.09);   // Schürhaken lehnt an der Wange
  // Brennholz neben dem Kamin: runde Knüppel und gespaltene Scheite mit Rinde, Jahresringe an den Enden
  const h = M.dinge.holzstapel, zf = b.holzZufall;
  const knueppel = (A, E, r, art, dreh) => {   // art: 0 rund, 1 halbiert, 2 geviertelt
    const a0 = V(...A), l = V(...E).sub(a0), len = l.length(); l.normalize(); const qu = V().crossVectors(V(0, 1, 0), l).normalize(), ho = V().crossVectors(l, qu), p1 = zf() * 6, bogen = (zf() - 0.5) * 0.02, W = [6.283, 3.1416, 1.65][art];
    const rad = a => r * (1 + 0.05 * Math.sin(a * 2 + p1) + 0.025 * Math.sin(a * 5 + p1 * 2)), mi = [0, 0.4, 0.56][art] * r, mx = Math.sin(dreh + W / 2) * mi, my = Math.cos(dreh + W / 2) * mi, an = (X0, Y0, t) => { const X = X0 - mx, y = Y0 - my + bogen * Math.sin(t * 3.14); return [a0.x + l.x * len * t + qu.x * X + ho.x * y, a0.y + l.y * len * t + qu.y * X + ho.y * y, a0.z + l.z * len * t + qu.z * X + ho.z * y]; };
    const rand = u => { const a = dreh + u * W; return [Math.sin(a) * rad(a), Math.cos(a) * rad(a)]; }, kern = art ? [Math.sin(dreh + W / 2) * -0.25 * r * (art - 1), Math.cos(dreh + W / 2) * -0.25 * r * (art - 1)] : [0, 0];
    b.dazu('rinde', flaeche((u, v) => { const [X, Y] = rand(1 - u), w = 1 + 0.03 * Math.sin(v * 9 + u * 20 + p1); return an(X * w, Y * w, v); }, art ? 12 : 20, 5, W * r, len));
    if (art) for (const s of [0, 1]) b.dazu('holz', flaeche((u, v) => { const [X, Y] = rand(s), t = s ? u : 1 - u; return an(kern[0] + (X - kern[0]) * t, kern[1] + (Y - kern[1]) * t, v); }, 3, 4, r, len));
    for (const s of [0, 1]) { const g = flaeche((u, v) => { const [X, Y] = rand(s ? 1 - u : u); return an(kern[0] + (X - kern[0]) * (1 - v), kern[1] + (Y - kern[1]) * (1 - v), s); }, art ? 14 : 20, 3), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const [X, Y] = rand(s ? 1 - uv.getX(i) : uv.getX(i)), v = uv.getY(i); uv.setXY(i, kern[0] + (X - kern[0]) * (1 - v), kern[1] + (Y - kern[1]) * (1 - v)); } b.dazu('hirnholz', g); }
  };
  for (let reihe = 0; reihe < 4; reihe++) for (let zz = h.z0 + 0.09 + (reihe % 2) * 0.07; zz < h.z1 - 0.07; zz += 0.142) { const art = zf() < 0.42 ? 0 : zf() < 0.6 ? 1 : 2, r = art === 2 ? 0.112 : art ? 0.092 : 0.066 + zf() * 0.012, y = 0.072 + reihe * 0.118 + (zf() - 0.5) * 0.012, dz = (zf() - 0.5) * 0.02; knueppel([x - h.tief + 0.01 + zf() * 0.1, y, zz + dz], [x - 0.03 - zf() * 0.05, y + (zf() - 0.5) * 0.02, zz + dz + (zf() - 0.5) * 0.04], r, art, zf() * 6.28); }
  for (let i = 0; i < 9; i++) { const zz = h.z0 + 0.12 + zf() * (h.z1 - h.z0 - 0.3), y = 0.5 + zf() * 0.02; b.rohr('rinde', [x - h.tief + 0.02 + zf() * 0.1, y, zz], [x - 0.1, y + 0.02, zz + (zf() - 0.5) * 0.3], 0.007 + zf() * 0.004, 0.004, 6); }   // Reisig obenauf
  for (let i = 0; i < 70; i++) { const u = zf() * 2 - 1, g = new THREE.DodecahedronGeometry(0.004 + zf() ** 3 * 0.02, 0); b.dazu('russ', g, new THREE.Matrix4().compose(V(x - 0.74 - zf() * 0.33, 0.125, z + u * 0.95), new THREE.Quaternion().setFromEuler(new THREE.Euler(zf() * 6, zf() * 6, 0)), V(1.3, 0.6, 1))); }   // herausgefallene Kohlestückchen
}

function aufDerTafel(b) {
  const t = M.tafel, y = t.h;
  for (const [i, z] of [-6.3, -7.5, -8.7, -9.9, -11.0].entries()) for (const q of [-1, 1]) {
    dreh(b, 'zinn', TELLER, q * 0.3, y, z, 16); dreh(b, 'zinn', BECHER, q * 0.14, y, z + 0.24 * (i % 2 ? 1 : -1), 12);
    if ((i + (q > 0)) % 2) b.box('stahl', q * 0.42, y + 0.004, z + 0.05, 0.018, 0.004, 0.2, 0, 0.2 * q, 0);   // Messer
  }
  dreh(b, 'ton', KRUG, 0.05, y, -6.9, 14); b.rohr('ton', [0.14, y + 0.09, -6.9], [0.11, y + 0.22, -6.9], 0.012, 0.012, 6);
  dreh(b, 'ton', KRUG, -0.06, y, -10.45, 14, 1.15, 1.15); b.rohr('ton', [-0.17, y + 0.09, -10.45], [-0.13, y + 0.22, -10.45], 0.013, 0.013, 6);
  dreh(b, 'holz', SCHALE, 0, y, -8.1, 16, 1.6, 1.6); b.kugel('brot', 0, y + 0.075, -8.1, 0.1, 1.2, 0.6, 0.85); b.kugel('brot', 0.06, y + 0.07, -9.3, 0.11, 1.3, 0.55, 0.8); b.box('holz', 0.06, y + 0.01, -9.3, 0.36, 0.02, 0.26);
  leuchterStock(b, 0, y, -7.55); leuchterStock(b, 0, y, -9.75);
}

function lehnstuhl(b) {
  const { x, z } = M.dinge.lehnstuhl;
  b.box('holz', x, 0.46, z, 0.6, 0.06, 0.52); b.box('holz', x, 1.05, z - 0.26, 0.6, 1.2, 0.05); b.box('holz', x, 1.69, z - 0.26, 0.66, 0.08, 0.07);
  for (const q of [-1, 1]) { b.box('holz', x + q * 0.27, 0.23, z + 0.22, 0.06, 0.46, 0.06); b.box('holz', x + q * 0.27, 0.83, z - 0.26, 0.07, 1.66, 0.07); b.box('holz', x + q * 0.28, 0.7, z - 0.02, 0.05, 0.05, 0.5); b.box('holz', x + q * 0.28, 0.58, z + 0.2, 0.05, 0.2, 0.05); b.kugel('holz', x + q * 0.27, 1.7, z - 0.26, 0.05); }
  b.box('wolle', x, 0.5, z + 0.01, 0.5, 0.03, 0.44);
}

// Rüstung auf einem Holzsockel, 1,9 m hoch, die Hände auf dem Schwertknauf; gier = Blickrichtung (0 = nach +z).
// Plattenharnisch um 1450: Brust mit Bauchreifen, Beintaschen, Geschübe an Schultern, Ellbogen, Knien und Schuhen aus einzelnen überlappenden Reifen.
function ruestung(b, x, z, gier) {
  const P = 'platte', W0 = new THREE.Matrix4().makeRotationY(gier).setPosition(x, 0.12, z), Q = new THREE.Quaternion(), hoch = V(0, 1, 0);
  const setz = (mat, g, m = new THREE.Matrix4()) => b.dazu(mat, g, new THREE.Matrix4().multiplyMatrices(W0, m));
  const an = (a, e) => new THREE.Matrix4().compose(V(...a), new THREE.Quaternion().setFromUnitVectors(hoch, V(...e).sub(V(...a)).normalize()), V(1, 1, 1));
  const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
  const rund = (mat, pts, lx, lz, sx = 1, sz = 1, n = 36) => setz(mat, lathe(pts, n), new THREE.Matrix4().compose(V(lx, 0, lz), Q, V(sx, 1, sz)));
  const kug = (mat, lx, y, lz, r, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => setz(mat, new THREE.SphereGeometry(r, r < 0.02 ? 8 : r < 0.05 ? 14 : 22, r < 0.02 ? 6 : r < 0.05 ? 10 : 16), new THREE.Matrix4().compose(V(lx, y, lz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(sx, sy, sz)));
  // Röhre von a nach e mit bauchigem Verlauf und umgebördeltem Rand
  const roehre = (a, e, r0, r1, bauch = 0.1) => { const l = V(...e).sub(V(...a)).length(), pts = [[r0 + 0.006, 0], [r0 + 0.007, 0.006], [r0, 0.012]]; for (let i = 1; i < 10; i++) { const t = i / 10; pts.push([r0 + (r1 - r0) * t + Math.sin(t * Math.PI) * bauch * r0, 0.012 + (l - 0.024) * t]); } pts.push([r1, l - 0.012], [r1 + 0.006, l - 0.006], [r1 + 0.005, l]); setz(P, lathe(pts, 24), an(a, e)); };
  // Geschübe: überlappende Reifen von a nach e
  const reifen = (a, e, r0, r1, n, sz = 1) => { const A = V(...a), E = V(...e), l = E.clone().sub(A).length() / n; for (let i = 0; i < n; i++) { const r = r0 + (r1 - r0) * i / Math.max(1, n - 1), m = an(a, e).multiply(new THREE.Matrix4().makeTranslation(0, l * i, 0)).multiply(new THREE.Matrix4().makeScale(1, 1, sz)); setz(P, lathe([[r + 0.004, -0.004], [r + 0.006, 0.002], [r + 0.002, l * 0.5], [r - 0.004, l * 1.15]], 24), m); } };
  const niet = (lx, y, lz) => kug('messing', lx, y, lz, 0.0065);
  b.box('holz', x, 0.06, z, 0.62, 0.12, 0.62, 0, gier, 0); setz('holz', new THREE.CylinderGeometry(0.025, 0.03, 1.5, 10), new THREE.Matrix4().makeTranslation(0, 0.75, -0.02));
  for (const q of [-1, 1]) {
    // Schuh: Reifen zur Spitze hin, Fersenkappe
    for (let i = 0; i < 6; i++) kug(P, q * (0.115 + i * 0.005), 0.052 - i * 0.004, 0.02 + i * 0.036, 0.058 - i * 0.0062, 0.9, 0.92, 0.72); kug(P, q * 0.147, 0.026, 0.232, 0.026, 0.72, 0.7, 1.7); kug(P, q * 0.113, 0.062, -0.028, 0.052, 0.9, 1.1, 0.9);
    reifen([q * 0.113, 0.085, 0.0], [q * 0.113, 0.15, -0.002], 0.05, 0.047, 3);
    // Beinschienen: Wade hinten gewölbt, vorn ein Grat; Diechling am Oberschenkel mit Grat und Kehlen
    const bein = (y0, y1, P1, grat, kehl) => setz(P, flaeche((u, v) => { const a = (u * 2 - 1) * Math.PI, y = y0 + (y1 - y0) * v, [R, wade] = stufen(P1, v), c = Math.cos(a), rd = v > 0.97 || v < 0.03 ? 0.004 : 0, r = R + rd + wade * Math.max(0, -c) + grat * Math.exp(-((a / 0.13) ** 2)) + kehl * Math.cos(a * 16) * Math.exp(-((a / 0.7) ** 2)) * Math.min(1, v * 2.2); return [q * (0.113 + 0.017 * (y - 0.14) / 0.79) + Math.sin(a) * r, y, c * r + (y > 0.5 ? 0.002 : -0.004)]; }, 72, 14));
    bein(0.14, 0.475, [[0, 0.043, 0], [0.25, 0.046, 0.006], [0.62, 0.056, 0.02], [0.85, 0.057, 0.012], [1, 0.061, 0.002]], 0.007, 0); bein(0.64, 0.95, [[0, 0.076, 0], [0.5, 0.087, 0.003], [1, 0.098, 0.004]], 0.008, 0.0022);
    reifen([q * 0.119, 0.455, 0.003], [q * 0.12, 0.525, 0.012], 0.067, 0.071, 2); kug(P, q * 0.12, 0.555, 0.016, 0.076, 0.95, 0.95, 1.08); reifen([q * 0.12, 0.585, 0.012], [q * 0.122, 0.655, 0.004], 0.075, 0.078, 2);
    setz(P, new THREE.SphereGeometry(0.052, 16, 12), new THREE.Matrix4().compose(V(q * 0.196, 0.552, -0.012), Q, V(0.22, 1, 1.15)));
    // Beintasche über dem Oberschenkel
    // Beintasche: spitz zulaufende Platte mit Grat und Kehlen, hängt an Riemen vom untersten Bauchreifen
    setz(P, flaeche((u, v) => { const t = 1 - v, w = 0.1 * (1 - 0.92 * t ** 2.6) * (0.9 + 0.1 * Math.min(1, t * 5)), X = (u * 2 - 1) * w, rand = Math.max(0, (Math.abs(u * 2 - 1) - 0.9) * 10) * 0.004; return [q * (0.116 + 0.012 * t) + X, 0.925 - 0.235 * t, 0.207 - 0.062 * t - X * X * 4.2 - Math.max(0, q * X) * 0.18 + 0.009 * Math.exp(-((X / 0.009) ** 2)) + 0.0022 * Math.cos(X / 0.0052) * Math.min(1, t * 3) * (1 - t * 0.6) + rand]; }, 48, 18));
    for (const k of [-0.05, 0.05]) setz('leder', new THREE.BoxGeometry(0.014, 0.05, 0.003), new THREE.Matrix4().compose(V(q * 0.116 + k, 0.935, 0.204 - k * k * 4 - Math.max(0, q * k) * 0.18), Q, V(1, 1, 1)));
    // Schulter: Kachel mit drei Geschüben, Oberarm, Ellbogenkachel mit Muschel, Unterarm, Handschuh mit Stulpe
    // Achsel: Kettengeflecht; Schulterkachel mit Kehlen, weit über die Brust gezogen; darunter fünf Geschübe; geriefte Schwebescheibe
    kug('kette', q * 0.2, 1.345, 0.0, 0.088, 0.95, 1.1, 1.2);
    setz(P, flaeche((u, v) => { const a = (u * 2 - 1) * Math.PI, t = (1 - v) * 1.72, st = Math.sin(t), vorn = Math.abs(Math.cos(a)), k = 1 + 0.028 * Math.cos(a * 15) * Math.min(1, t) * (t < 1.55 ? 1 : 0.3) + (t > 1.6 ? 0.035 : 0), R = st * k; return [q * 0.232 + Math.sin(a) * R * (Math.sin(a) * q > 0 ? 0.098 : 0.108), 1.392 + Math.cos(t) * 0.094 - q * Math.sin(a) * R * 0.04 - vorn * st * 0.012, Math.cos(a) * R * 0.135]; }, 90, 16));
    reifen([q * 0.262, 1.385, 0.0], [q * 0.284, 1.262, 0.0], 0.083, 0.061, 5, 1.14); for (const w of [-0.7, 0, 0.7]) niet(q * (0.25 + 0.075 * Math.cos(w)), 1.375, 0.1 * Math.sin(w));
    setz(P, flaeche((u, v) => { const a = u * 2 * Math.PI, r = (1 - v) * 0.047, h = 0.011 * v + (v < 0.12 ? 0.005 : 0) + 0.0022 * Math.cos(a * 12) * (1 - v) * (v > 0.12 ? 1 : 0); return [Math.sin(a) * r, -Math.cos(a) * r, h]; }, 72, 9), new THREE.Matrix4().compose(V(q * 0.168, 1.33, 0.176), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, q * 0.42, 0)), V(1, 1, 1))); kug('messing', q * 0.172, 1.331, 0.187, 0.008);
    const el = [q * 0.292, 1.09, 0.02], hy = q > 0 ? 1.068 : 0.996, hd = [q * 0.078, hy, 0.2]; roehre([q * 0.283, 1.3, 0.0], [el[0], 1.13, 0.012], 0.054, 0.05, 0.08); kug(P, ...el, 0.062, 1, 1, 1.05); setz(P, new THREE.SphereGeometry(0.066, 18, 12), new THREE.Matrix4().compose(V(q * 0.33, 1.085, -0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q * 0.5, 0)), V(0.26, 0.9, 1.1)));
    const mt = t => el.map((v, i) => v + (hd[i] - v) * t); roehre(mt(0.16), mt(0.78), 0.05, 0.037, 0.12); { const a = mt(0.66), e = mt(1.0); setz(P, lathe([[0.062, 0], [0.063, 0.006], [0.05, 0.04], [0.036, 0.085], [0.04, 0.11]], 20), an(a, e)); }
    // Handschuh: beide Hände umgreifen den Griff, die rechte oben. Finger aus je drei Gliedern, Knöchel, Handrücken aus drei Schuppen, Daumen
    const glied = (w, y, R, l, h, t) => { const a = q * w; setz(P, new THREE.SphereGeometry(1, 12, 8), new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * R, y, 0.245 + Math.cos(a) * R).multiply(new THREE.Matrix4().makeScale(l / 2, h / 2, t / 2))); };
    for (let i = 0; i < 4; i++) { const y = hy + 0.028 - i * 0.0187, k = i === 3 ? 0.86 : 1; glied(1.5, y, 0.0275, 0.034 * k, 0.0186, 0.016); glied(0.55, y - 0.0005, 0.0265, 0.031 * k, 0.018, 0.0155); glied(-0.42, y - 0.001, 0.025, 0.027 * k, 0.0172, 0.014); glied(2.0, y + 0.001, 0.033, 0.02, 0.0165, 0.02); }
    glied(1.15, hy + 0.043, 0.027, 0.036, 0.019, 0.018); glied(0.15, hy + 0.045, 0.026, 0.032, 0.0175, 0.016);
    { const ri = V(q * 0.031, 0, 0.236).sub(V(hd[0], 0, hd[2])).normalize(), dq = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), ri); for (const [t, sy, sz, l] of [[0.2, 0.039, 0.028, 0.02], [0.48, 0.042, 0.026, 0.021], [0.76, 0.043, 0.023, 0.021]]) setz(P, new THREE.SphereGeometry(1, 16, 12), new THREE.Matrix4().compose(V(hd[0] + (q * 0.031 - hd[0]) * t, hy, hd[2] + 0.036 * t), dq, V(l, sy, sz))); }
  }
  // Kettenschurz unter den Bauchreifen
  setz('kette', flaeche((u, v) => { const a = (u * 2 - 1) * Math.PI, zipf = v < 0.01 ? 0.012 * Math.abs(Math.sin(a * 9)) : 0, r = 1 + 0.02 * Math.sin(a * 11) * (1 - v); return [Math.sin(a) * (0.222 - 0.004 * v) * r, 0.735 + 0.2 * v + zipf, Math.cos(a) * 0.158 * r]; }, 80, 6, 1.2, 0.2));
  // Bauchreifen, von unten nach oben überlappend, nach unten ausgestellt; vorn mit flachem Bogen
  for (let i = 0; i < 5; i++) { const y = 0.9 + i * 0.036, r = 0.25 - i * 0.017; setz(P, flaeche((u, v) => { const a = (u * 2 - 1) * Math.PI, c = Math.cos(a), k = r + (v < 0.12 ? 0.004 : 0) - v * 0.02 + 0.0016 * Math.cos(a * 22) * Math.exp(-((a / 0.8) ** 2)); return [Math.sin(a) * k, y + v * 0.05 - (c > 0 ? 0.014 * Math.exp(-((a / 0.45) ** 2)) : 0), c * k * (0.8 + 0.02 * Math.exp(-((a / 0.1) ** 2)))]; }, 90, 4)); }
  // Brust und Rücken aus einem Stück, vorn gewölbt mit Grat und Kehlen, die von der Taille aus aufsteigen; darüber die spitz zulaufende Bauchplatte
  const LEIB = [[1.045, 0.176, 0.138, 0.128], [1.075, 0.163, 0.135, 0.12], [1.14, 0.177, 0.163, 0.132], [1.22, 0.199, 0.184, 0.146], [1.31, 0.212, 0.184, 0.155], [1.39, 0.196, 0.158, 0.148], [1.445, 0.158, 0.125, 0.122], [1.485, 0.12, 0.104, 0.102], [1.505, 0.117, 0.104, 0.102]];
  const leib = (a, y, mehr, kehl) => { const [w, vo, hi] = stufen(LEIB, y), S = Math.sin(a), C = Math.cos(a), X = Math.sign(S) * Math.abs(S) ** 0.92 * w, th = Math.atan2(X, y - 0.93), k = C > 0 ? Math.min(1, C * 1.6) : 0, r = mehr + kehl * k * Math.cos(th * 30) * Math.min(1, Math.max(0, (1.43 - y) * 12)) + 0.009 * k * Math.exp(-((X / 0.011) ** 2)) * Math.min(1, (1.5 - y) * 9), D = C > 0 ? vo : hi; return [X + S * r, y, Math.sign(C) * Math.abs(C) ** 0.88 * D + C * r]; };
  setz(P, flaeche((u, v) => { const y = 1.045 + v * 0.46; return leib((u * 2 - 1) * Math.PI, y, v > 0.975 ? 0.007 : 0, 0.0026); }, 150, 44));
  setz(P, flaeche((u, v) => { const a = (u * 2 - 1) * 1.45, X = Math.abs(Math.sin(a)) * 0.18, spitze = 1.155 + 0.135 * Math.exp(-X / 0.042); return leib(a, 1.05 + (spitze - 1.05) * v, 0.006 + (v > 0.94 ? 0.004 : 0), 0.0022); }, 110, 22));
  for (const q of [-1, 1]) setz('messing', new THREE.SphereGeometry(0.006, 8, 6), new THREE.Matrix4().setPosition(...leib(q * 0.55, 1.17, 0.011, 0)));
  setz('leder', flaeche((u, v) => leib((u * 2 - 1) * Math.PI, 1.052 + v * 0.03, 0.013 + 0.003 * Math.sin(v * 3.14), 0), 70, 4)); setz('messing', new THREE.TorusGeometry(0.02, 0.0045, 6, 14), new THREE.Matrix4().makeTranslation(0.05, 1.066, 0.147));
  // Hals und geschlossener Helm mit spitz vorgezogenem Visier, Atemlöchern und Kamm
  const visier = (a, v) => { const nase = Math.exp(-(((v - 0.4) / 0.27) ** 2)) * Math.exp(-Math.abs(a) / 0.42), rd = v > 0.95 ? 0.004 : v < 0.05 ? 0.003 : 0; return [Math.sin(a) * (0.107 + rd - 0.01 * (1 - v)), 1.583 + 0.143 * v - 0.012 * Math.cos(a) * (1 - v), Math.cos(a) * (0.124 + rd - 0.012 * (1 - v)) + 0.058 * nase]; };
  reifen([0, 1.485, 0], [0, 1.56, 0.004], 0.104, 0.09, 3); rund(P, [[0.094, 1.555], [0.098, 1.56], [0.092, 1.575], [0.1, 1.64], [0.11, 1.7], [0.108, 1.76], [0.092, 1.815], [0.06, 1.852], [0.025, 1.868], [0, 1.87]], 0, -0.006, 0.96, 1.16, 40);
  setz(P, flaeche((u, v) => visier((u * 2 - 1) * 1.4, v), 60, 22));
  { const g = new THREE.TorusGeometry(0.106, 0.0055, 6, 30, 2.3); setz('russ', g, new THREE.Matrix4().compose(V(0, 1.7275, -0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.42)), V(1.02, 1.2, 1))); }   // Sehschlitz
  for (const q of [-1, 1]) { kug(P, q * 0.108, 1.7, -0.004, 0.02, 0.5, 1, 1); for (let i = 0; i < 6; i++) { const o = visier(q * (0.2 + (i % 3) * 0.13), 0.2 + (i / 3 | 0) * 0.13); kug('russ', ...o, 0.0042, 1, 1, 0.7); } }
  { const g = new THREE.TorusGeometry(0.112, 0.006, 8, 26, 2.2); setz(P, g, new THREE.Matrix4().compose(V(0, 1.752, -0.006), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0.45)), V(1.12, 1.05, 0.8))); }   // Kamm
  // Schwert mit Hohlkehle, Spitze auf dem Sockel
  const sch = (mat, bx, by, bz, y, dz = 0) => setz(mat, new THREE.BoxGeometry(bx, by, bz), new THREE.Matrix4().makeTranslation(0, y, 0.245 + dz)); { const f = new THREE.Shape(); f.moveTo(-0.024, 0.93); f.lineTo(0.024, 0.93); f.lineTo(0.017, 0.12); f.lineTo(0, 0.0); f.lineTo(-0.017, 0.12); f.closePath(); setz('stahl', new THREE.ExtrudeGeometry(f, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.007, bevelSegments: 1 }), new THREE.Matrix4().makeTranslation(0, 0.006, 0.244)); }
  sch('eisen', 0.012, 0.6, 0.0085, 0.62); sch('stahl', 0.25, 0.02, 0.02, 0.945); for (const q of [-1, 1]) kug('stahl', q * 0.125, 0.945, 0.245, 0.015); setz('leder', lathe([[0.013, 0], [0.016, 0.05], [0.014, 0.12], [0.012, 0.15]], 12), new THREE.Matrix4().makeTranslation(0, 0.955, 0.245)); kug('messing', 0, 1.122, 0.245, 0.027, 1, 1, 0.55);
}

function imSaal(b) {
  const s = M.saal, w = 0.03;
  b.tuch('teppich', -1.0, 2.7, -s.laenge + w, 3.4, 2.4); b.rohr('eisen', [-2.85, 3.93, -s.laenge + 0.05], [0.85, 3.93, -s.laenge + 0.05], 0.014, 0.014, 6);
  b.tuch('banner', M.tuerKemenate.x, 4.15, -s.laenge + w, 0.9, 2.2); b.rohr('eisen', [M.tuerKemenate.x - 0.55, 5.27, -s.laenge + 0.05], [M.tuerKemenate.x + 0.55, 5.27, -s.laenge + 0.05], 0.014, 0.014, 6);
  b.tuch('teppich', -s.halb + w, 2.5, feldMitte(1), 2.6, 2.2, Math.PI / 2); b.rohr('eisen', [-s.halb + 0.05, 3.63, feldMitte(1) - 1.4], [-s.halb + 0.05, 3.63, feldMitte(1) + 1.4], 0.014, 0.014, 6);
  for (const q of [-1, 1]) { b.tuch('banner', q * 2.9, 3.5, -w, 0.9, 2.6, Math.PI); b.rohr('eisen', [q * 2.9 - 0.55, 4.82, -0.05], [q * 2.9 + 0.55, 4.82, -0.05], 0.014, 0.014, 6); }
  for (const z of [-3.6, -8.75, -12.95]) wandleuchter(b, -s.halb, 1.85, z, 1, 0);
  for (const z of [-8.75, -12.95]) wandleuchter(b, s.halb, 1.85, z, -1, 0);
  for (const x of [-3.2, 1.2]) wandleuchter(b, x, 1.85, -s.laenge, 0, 1);
  radleuchter(b); aufDerTafel(b); lehnstuhl(b); amKamin(b);
  for (const [x, z] of M.dinge.staender) staender(b, x, z);
  for (const [x, z, g] of M.dinge.ruestungen) ruestung(b, x, z, g);
}

// Gebundenes Buch: Rücken gewölbt mit vier Bünden, schaut nach +z; steht auf y = 0
function buch(b, dick, hoch, tief, m) {
  const h = dick / 2, W = 2 * tief + dick * 1.25;
  b.dazu('einband', flaeche((u, v) => {
    const l = u * W; let X, Z, r = 0;
    if (l < tief) { X = -h; Z = l - tief; } else if (l > W - tief) { X = h; Z = W - tief - l; } else { const t = (l - tief) / (W - 2 * tief), a = (t - 0.5) * Math.PI; X = Math.sin(a) * h; Z = Math.cos(a) * h * 0.42; r = 1; for (const q of [0.15, 0.38, 0.62, 0.85]) r += 0.0034 / h * Math.exp(-(((v - q) * hoch / 0.0045) ** 2)); X *= r; Z = Z * r + (r - 1) * h; }
    return [X, v * hoch, Z];
  }, 26, 60, W, hoch), m.clone());
  const g = new THREE.BoxGeometry(dick - 0.007, hoch - 0.01, tief - 0.008), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, 0, 0); b.dazu('papier', g, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, hoch / 2, -tief / 2)));
}
// Behauener Werkstein vor einer Wand, die nach -z schaut: gebrochene, leicht ausgeschlagene Kanten
function werkstein(b, x0, x1, y0, y1, z, dick, schraeg = 0) {
  const rand = [[0, dick], [0.003, 0.014], [0.009, 0.005], [0.018, 0.001], [0.03, 0]], teile = l => [...rand.map(r => r[0]), ...Array.from({ length: 7 }, (_, i) => 0.03 + (l - 0.06) * (i + 1) / 8), ...rand.map(r => l - r[0]).reverse()], X = teile(x1 - x0), Y = teile(y1 - y0), n = X.length - 1;
  const tiefe = d => { let i = 1; while (i < 4 && d > rand[i][0]) i++; const [a, c] = [rand[i - 1], rand[i]]; return a[1] + (c[1] - a[1]) * Math.min(1, Math.max(0, (d - a[0]) / (c[0] - a[0]))); }, wl = (p, q) => Math.sin(p * 37 + q * 3) * 0.5 + Math.sin(p * 83 + q * 7) * 0.5;
  b.dazu('werkstein', flaeche((u, v) => { const i = Math.round(u * n), j = Math.round(v * n), lx = X[n - i], ly = Y[j], ex = Math.min(lx, x1 - x0 - lx), ey = Math.min(ly, y1 - y0 - ly), k = Math.max(0, wl(x0 + lx + ly, y0) - 0.35) * 0.012; const t = Math.max(tiefe(ex), tiefe(ey)) + (Math.min(ex, ey) < 0.02 && Math.min(ex, ey) > 0 ? k : 0) + wl(ly * 0.4, lx) * 0.0012; return [x0 + lx + schraeg * (ly / (y1 - y0) - 0.5) * (lx / (x1 - x0) - 0.5) * 2, y0 + ly, z + t]; }, n, n));
}
function inDerKemenate(b) {
  const k = M.kemenate, t = k.bett, xm = (t.x0 + t.x1) / 2, zm = (t.z0 + t.z1) / 2, lx = t.x1 - t.x0, lz = t.z1 - t.z0;
  // Bett: Kopf an der rechten Wand, Strohsack mit Leinen, rote Wolldecke, Fell am Fußende
  for (const [x, h] of [[t.x0 + 0.04, 0.95], [t.x1 - 0.04, 1.35]]) for (const z of [t.z0 + 0.04, t.z1 - 0.04]) { b.box('holz', x, h / 2, z, 0.08, h, 0.08); b.kugel('holz', x, h + 0.03, z, 0.05); }
  for (const z of [t.z0 + 0.04, t.z1 - 0.04]) b.box('holz', xm, 0.36, z, lx - 0.08, 0.2, 0.04); b.box('holz', t.x0 + 0.04, 0.45, zm, 0.04, 0.38, lz - 0.08); b.box('holz', t.x1 - 0.04, 0.72, zm, 0.04, 0.92, lz - 0.08); b.box('holz', xm, 0.3, zm, lx - 0.1, 0.04, lz - 0.1);
  b.box('leinen', xm, 0.42, zm, lx - 0.14, 0.2, lz - 0.12); b.kugel('leinen', t.x1 - 0.36, 0.56, zm, 0.2, 1.0, 0.42, 1.9);
  b.box('wolle', t.x0 + 0.78, 0.535, zm, 1.4, 0.05, lz - 0.1); b.box('wolle', t.x0 + 0.78, 0.42, t.z1 - 0.035, 1.4, 0.26, 0.02); b.box('fell', t.x0 + 0.36, 0.57, zm, 0.55, 0.035, lz - 0.06);
  // Truhe mit Eisenbändern, darauf ein Leuchter
  const x = k.truhe.x, z = k.truhe.z;
  b.box('holz', x, 0.26, z, 1.16, 0.44, 0.6); b.box('holz', x, 0.51, z, 1.2, 0.06, 0.64); for (const q of [-1, 1]) for (const p of [-1, 1]) b.box('holz', x + q * 0.54, 0.03, z + p * 0.26, 0.07, 0.06, 0.07);
  for (const q of [-0.42, 0, 0.42]) { b.box('eisen', x + q, 0.27, z, 0.05, 0.47, 0.615); b.box('eisen', x + q, 0.515, z, 0.05, 0.075, 0.655); } b.box('eisen', x, 0.4, z + 0.305, 0.1, 0.13, 0.012);
  leuchterStock(b, x - 0.34, 0.54, z); leuchterStock(b, M.dinge.hocker.x, 0.48, M.dinge.hocker.z); dreh(b, 'zinn', BECHER, x + 0.3, 0.54, z + 0.05, 12); dreh(b, 'ton', KRUG, x + 0.12, 0.54, z - 0.12, 14, 0.8, 0.8);
  const h = M.dinge.hocker; b.rohr('holz', [h.x, 0.44, h.z], [h.x, 0.48, h.z], 0.17, 0.17, 14); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3; b.rohr('holz', [h.x + Math.cos(a) * 0.15, 0, h.z + Math.sin(a) * 0.15], [h.x + Math.cos(a) * 0.09, 0.44, h.z + Math.sin(a) * 0.09], 0.022, 0.02, 7); }
  { const f = new THREE.Shape(), n = 90; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, bein = Math.exp(-(((Math.abs(Math.sin(2 * a)) - 1) / 0.12) ** 2)), r = 0.52 + 0.2 * Math.abs(Math.cos(a)) + bein * 0.3 + 0.012 * Math.sin(i * 2.3) + 0.008 * Math.sin(i * 5.1); f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.85); } f.closePath(); b.extrudiert('fell', f, 0.02, new THREE.Matrix4().makeRotationY(0.35).setPosition(0.6, 0.002, -20.7).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))); }
  // Betthimmel: vier Pfosten, Rahmen, roter Wollstoff oben und zurückgeraffte Vorhänge
  const hy = 2.18; for (const [px, pz] of [[t.x0 + 0.04, t.z0 + 0.04], [t.x0 + 0.04, t.z1 - 0.04], [t.x1 - 0.04, t.z0 + 0.04], [t.x1 - 0.04, t.z1 - 0.04]]) { b.rohr('holz', [px, 0.9, pz], [px, hy, pz], 0.034, 0.028, 10); b.kugel('holz', px, 1.5, pz, 0.046); }
  for (const pz of [t.z0 + 0.04, t.z1 - 0.04]) b.box('holz', xm, hy, pz, lx, 0.07, 0.06); for (const px of [t.x0 + 0.04, t.x1 - 0.04]) b.box('holz', px, hy, zm, 0.06, 0.07, lz); b.box('wolle', xm, hy + 0.045, zm, lx + 0.06, 0.02, lz + 0.06);
  b.vorhang('wolle', [t.x0 - 0.03, t.z1 + 0.01], [t.x1 + 0.03, t.z1 + 0.01], hy - 0.2, hy + 0.05, 16, 0.018); b.vorhang('wolle', [t.x0 - 0.01, t.z0 - 0.03], [t.x0 - 0.01, t.z1 + 0.03], hy - 0.2, hy + 0.05, 9, 0.018);
  b.vorhang('wolle', [t.x1 - 0.02, t.z1 + 0.0], [t.x1 - 0.62, t.z1 + 0.0], 0.12, hy - 0.05, 7, 0.045, 0.5); b.vorhang('wolle', [t.x0 + 0.0, t.z1 - 0.0], [t.x0 + 0.42, t.z1 + 0.0], 0.12, hy - 0.05, 5, 0.045, 0.5);
  // Schreibpult mit Buch, Tintenfass, Feder und Kerze, darüber ein Bord mit Büchern
  { const p = M.dinge.schreibtisch, px = (p.x0 + p.x1) / 2, pz = (p.z0 + p.z1) / 2, py = 0.78; for (let i = 0; i < 2; i++) b.box('holz', px, py - 0.025, pz + (i - 0.5) * 0.29, p.x1 - p.x0, 0.05, 0.285); for (const q of [-1, 1]) for (const r of [-1, 1]) b.box('holz', px + q * 0.52, 0.37, pz + r * 0.22, 0.07, 0.74, 0.07); for (const r of [-1, 1]) b.box('holz', px, 0.66, pz + r * 0.24, 1.0, 0.1, 0.05);
    for (const q of [-1, 1]) { const g = new THREE.PlaneGeometry(0.17, 0.25, 10, 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = (a.getX(i) / 0.17 + 0.5), v = q > 0 ? u : 1 - u; a.setZ(i, 0.028 * Math.sin(Math.min(1, v * 1.5) * Math.PI * 0.5) * (1 - v * 0.55)); } g.computeVertexNormals(); b.dazu('papier', g, new THREE.Matrix4().makeRotationY(0.15).setPosition(px - 0.1 + q * 0.085, py + 0.018, pz + 0.05 - q * 0.013).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))); }
    b.box('leder', px - 0.1, py + 0.008, pz + 0.05, 0.38, 0.012, 0.28, 0, 0.15, 0); leuchterStock(b, px + 0.34, py, pz - 0.12); dreh(b, 'ton', [[0, 0], [0.03, 0], [0.036, 0.025], [0.018, 0.04], [0.02, 0.05], [0.012, 0.045], [0, 0.03]], px + 0.2, py, pz + 0.08, 14); b.rohr('leinen', [px + 0.2, py + 0.03, pz + 0.08], [px + 0.27, py + 0.23, pz + 0.05], 0.002, 0.007, 6);
    b.box('holz', px, 1.45, k.z0 + 0.12, 1.1, 0.045, 0.24); for (const q of [-1, 1]) b.stab('holz', [px + q * 0.42, 1.43, k.z0 + 0.2], [px + q * 0.42, 1.2, k.z0 + 0.02], 0.05, 0.05); const rz = b.holzZufall, bord = 1.473; let bx = px - 0.49;
    while (bx < px - 0.1) { const d = 0.034 + rz() * 0.034; buch(b, d, 0.21 + rz() * 0.085, 0.15 + rz() * 0.03, new THREE.Matrix4().makeTranslation(bx + d / 2, bord, k.z0 + 0.195 + rz() * 0.02)); bx += d + 0.003; }
    buch(b, 0.036, 0.235, 0.16, new THREE.Matrix4().makeTranslation(bx + 0.071, bord + 0.004, k.z0 + 0.2).multiply(new THREE.Matrix4().makeRotationZ(0.22)));   // eins lehnt schräg
    { let y = bord; for (const [d, h, w] of [[0.052, 0.25, 0.06], [0.038, 0.22, -0.09]]) { buch(b, d, h, 0.17, new THREE.Matrix4().makeTranslation(px + 0.29, y + d / 2, k.z0 + 0.2).multiply(new THREE.Matrix4().makeRotationY(w)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))); y += d + 0.001; } }   // zwei liegen
    dreh(b, 'ton', KRUG, px + 0.42, 1.473, k.z0 + 0.13, 16, 0.6, 0.6); }
  for (const z of [-19.0, -22.9]) wandleuchter(b, -k.halb, 1.8, z, 1, 0); wandleuchter(b, k.halb, 1.8, -20.6, -1, 0);
  b.vorhang('wolle', [-k.halb + 0.1, k.nische.z - 1.45], [-k.halb + 0.1, k.nische.z - 0.92], 0.15, 2.75, 5, 0.05, 0.35); b.vorhang('wolle', [-k.halb + 0.1, k.nische.z + 0.92], [-k.halb + 0.1, k.nische.z + 1.45], 0.15, 2.75, 5, 0.05, 0.35); b.rohr('eisen', [-k.halb + 0.1, 2.78, k.nische.z - 1.5], [-k.halb + 0.1, 2.78, k.nische.z + 1.5], 0.013, 0.013, 8);
  b.tuch('teppich', xm - 0.05, 2.0, k.z0 + 0.03, 2.2, 1.5); b.rohr('eisen', [xm - 1.25, 2.78, k.z0 + 0.05], [xm + 1.15, 2.78, k.z0 + 0.05], 0.012, 0.012, 6);
}

function schwert(b, x, y, z, nz) {   // hängt mit der Spitze nach unten an einer Wand, die nach nz schaut
  const zz = z + nz * 0.03; b.box('stahl', x, y - 0.5, zz, 0.045, 0.86, 0.007); b.box('stahl', x, y - 0.06, zz, 0.2, 0.024, 0.02); b.rohr('leder', [x, y - 0.05, zz], [x, y + 0.09, zz], 0.013, 0.013, 7); b.kugel('messing', x, y + 0.11, zz, 0.022);
  for (const q of [-1, 1]) b.rohr('eisen', [x + q * 0.04, y - 0.09, z], [x + q * 0.04, y - 0.09, z + nz * 0.06], 0.006, 0.006, 5);
}
function inDerRuestkammer(b) {
  const r = M.ruest, zr = feldMitte(M.tuerRuest.feld), z0 = zr - r.tiefe / 2, z1 = zr + r.tiefe / 2, d = M.dinge;
  for (const y of [0.85, 1.75]) b.box('holz', r.x1 - 0.13, y, zr, 0.07, 0.09, 1.5);   // Spießgestell an der Rückwand
  for (let i = 0; i < 6; i++) {
    const z = zr - 0.6 + i * 0.24, a = [r.x1 - 0.42, 0, z], e = [r.x1 - 0.1, 2.3, z + (i % 2 ? 0.02 : -0.02)], ri = V(e[0] - a[0], e[1], e[2] - a[2]).normalize(), sp = [e[0] + ri.x * 0.3, e[1] + ri.y * 0.3, e[2] + ri.z * 0.3];
    const auf = t => [e[0] + ri.x * t, e[1] + ri.y * t, e[2] + ri.z * t], hell = i % 3 === 1;
    b.rohr('holz', a, e, 0.0175, 0.016, 12); b.rohr('eisen', a, a.map((v, k) => v + [ri.x, ri.y, ri.z][k] * 0.09), 0.012, 0.02, 10);
    b.rohr('stahl', auf(-0.13), auf(0.02), 0.021, 0.018, 12); b.rohr('stahl', auf(0.015), auf(0.035), 0.024, 0.024, 12);   // Tülle mit Wulst
    if (hell) b.rohr('stahl', auf(0.03), auf(0.4), 0.016, 0.001, 4); else { b.rohr('stahl', auf(0.03), auf(0.07), 0.012, 0.01, 8); const bl = new THREE.Shape(); bl.moveTo(-0.008, 0.06); bl.quadraticCurveTo(-0.034, 0.1, -0.03, 0.13); bl.quadraticCurveTo(-0.02, 0.24, 0, 0.33); bl.quadraticCurveTo(0.02, 0.24, 0.03, 0.13); bl.quadraticCurveTo(0.034, 0.1, 0.008, 0.06); bl.closePath(); const nz = V(0, 0, 1), nx = V().crossVectors(ri, nz).normalize(); b.dazu('stahl', new THREE.ExtrudeGeometry(bl, { depth: 0.0015, bevelThickness: 0.0055, bevelSize: 0.013, bevelOffset: -0.013, bevelSegments: 1, curveSegments: 10 }), new THREE.Matrix4().makeBasis(nz, ri, V().crossVectors(nz, ri)).setPosition(...e)); }   // Spießblatt mit Mittelgrat
    for (const q of [-1, 1]) { const f0 = auf(-0.12), f1 = auf(-0.5); b.stab('stahl', [f0[0] + q * 0.018, f0[1], f0[2]], [f1[0] + q * 0.018, f1[1], f1[2]], 0.014, 0.003, V(1, 0, 0)); for (const t of [-0.2, -0.33, -0.46]) { const n = auf(t); b.kugel('eisen', n[0] + q * 0.02, n[1], n[2], 0.0045, 1, 1, 1, 6); } }   // Schaftfedern mit Nieten
    if (hell) {   // Hellebarde: geschwungenes Beil mit geschliffener Schneide und drei Löchern, hinten ein Haken
      const beil = new THREE.Shape(); beil.moveTo(0.01, 0.055); beil.lineTo(0.06, 0.04); beil.quadraticCurveTo(0.1, 0.075, 0.15, 0.115); beil.quadraticCurveTo(0.2, -0.02, 0.155, -0.2); beil.quadraticCurveTo(0.11, -0.13, 0.06, -0.095); beil.lineTo(0.01, -0.085); beil.closePath();
      for (const [lx, ly] of [[0.075, -0.005], [0.095, 0.022], [0.1, -0.022]]) { const l = new THREE.Path(); l.absarc(lx, ly, 0.0095, 0, 2 * Math.PI, true); beil.holes.push(l); }
      const haken = new THREE.Shape(); haken.moveTo(-0.01, 0.045); haken.quadraticCurveTo(-0.07, 0.03, -0.15, -0.075); haken.quadraticCurveTo(-0.08, -0.05, -0.01, -0.06); haken.closePath();
      const m = lage([0, 0, 1], [0, 1, 0], [-1, 0, 0], [e[0] + 0.004 - ri.x * 0.05, e[1] - 0.05, e[2]]), kante = { depth: 0.003, curveSegments: 14, bevelSegments: 1, bevelThickness: 0.003, bevelSize: 0.012, bevelOffset: -0.012 };
      b.dazu('stahl', new THREE.ExtrudeGeometry(beil, { ...kante, bevelSize: 0.006, bevelOffset: -0.006 }), m); b.dazu('stahl', new THREE.ExtrudeGeometry(haken, kante), m.clone());
    }
  }
  for (const [i, x] of [7.2, 7.75, 8.3].entries()) schwert(b, x, 1.62 + (i % 2) * 0.06, z0, 1);
  for (const x of [7.3, 8.45]) b.extrudiert('wappen', schildForm(), 0.04, lage([-1, 0, 0], [0, 1, 0], [0, 0, -1], [x, 1.65, z1 - 0.02]));
  dreh(b, 'holz', [[0, 0.02], [0.23, 0.02], [0.24, 0], [0.295, 0.28], [0.31, 0.45], [0.295, 0.62], [0.24, 0.9], [0.225, 0.9], [0.225, 0.86], [0, 0.86]], d.fass.x, 0, d.fass.z, 18);   // Fass mit Pfeilen
  for (const y of [0.12, 0.45, 0.78]) b.dazu('eisen', new THREE.TorusGeometry(y === 0.45 ? 0.312 : 0.268, 0.012, 5, 22), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(d.fass.x, y, d.fass.z));
  for (let i = 0; i < 7; i++) { const a = i * 0.9, x = d.fass.x + Math.cos(a) * 0.12, z = d.fass.z + Math.sin(a) * 0.12; b.rohr('holz', [x, 0.86, z], [x + Math.cos(a) * 0.05, 1.25, z + Math.sin(a) * 0.05], 0.005, 0.005, 5); b.box('leinen', x + Math.cos(a) * 0.045, 1.2, z + Math.sin(a) * 0.045, 0.03, 0.1, 0.002, 0, -a, 0); }
  for (const [x, z, g] of d.ruestKammer) ruestung(b, x, z, g);
  b.box('holz', 7.75, 2.02, z0 + 0.13, 1.7, 0.045, 0.26); for (const q of [-0.7, 0.7]) b.stab('holz', [7.75 + q, 2.0, z0 + 0.22], [7.75 + q, 1.78, z0 + 0.02], 0.05, 0.05);   // Bord mit Helmen
  for (const [i, x] of [7.1, 7.5, 7.95, 8.38].entries()) { if (i % 2) { dreh(b, 'platte', [[0.165, 0], [0.167, 0.005], [0.115, 0.035], [0.11, 0.06], [0.1, 0.12], [0.07, 0.165], [0.03, 0.185], [0, 0.188]], x, 2.043, z0 + 0.14, 30, 0.85, 0.85); } else { dreh(b, 'platte', [[0.104, 0], [0.108, 0.006], [0.1, 0.02], [0.108, 0.09], [0.108, 0.15], [0.09, 0.21], [0.05, 0.25], [0, 0.262]], x, 2.043, z0 + 0.14, 30, 0.95, 1.1); b.box('russ', x, 2.17, z0 + 0.262, 0.13, 0.01, 0.006); } }
  for (const z of [zr - 1.1, zr + 1.1]) wandleuchter(b, r.x1, 1.9, z, -1, 0); wandleuchter(b, 8.9, 1.75, z0, 0, 1);
  // Laterne an der Decke
  const lx = 7.7, ly = 2.42; b.rohr('eisen', [lx, r.hoehe, zr], [lx, ly + 0.3, zr], 0.006, 0.006, 5); dreh(b, 'eisen', [[0, 0.3], [0.03, 0.27], [0.085, 0.22], [0.09, 0.2], [0, 0.21]], lx, ly, zr, 8); dreh(b, 'eisen', [[0, 0], [0.085, 0], [0.09, 0.012], [0, 0.012]], lx, ly - 0.03, zr, 8);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; b.rohr('eisen', [lx + Math.cos(a) * 0.08, ly - 0.02, zr + Math.sin(a) * 0.08], [lx + Math.cos(a) * 0.08, ly + 0.21, zr + Math.sin(a) * 0.08], 0.005, 0.005, 4); }
  kerze(b, lx, ly - 0.018, zr, 0.12, 0.018, 42);   // Laterne: dicker Docht, heller als eine Tischkerze
}

export function einrichten(b) {
  imSaal(b); inDerKemenate(b); inDerRuestkammer(b);
  const v = M.vorraum, vb = M.dinge.vorraumBank; wandleuchter(b, v.halb, 1.85, 3.0, -1, 0); wandleuchter(b, -v.halb, 1.85, 2.05, 1, 0); wandleuchter(b, 0.02, 1.85, v.z1, 0, -1);
  {   // Türrahmen aus einzelnen Werksteinen, Sturz mit Schlussstein und schmalem Gesims
    const z = v.z1 - 0.168, zf = b.holzZufall, d = 0.036;
    for (const [i, x0, x1] of [[0, 0.064, 0.296], [1, 1.504, 1.736]]) { const h = i ? [0, 0.34, 0.83, 1.17, 1.66, 2.244] : [0, 0.47, 0.8, 1.3, 1.63, 2.244]; for (let k = 0; k < 5; k++) werkstein(b, x0 + (zf() - 0.5) * 0.004, x1 + (zf() - 0.5) * 0.004, h[k] + 0.005, h[k + 1] - 0.005, z + (zf() - 0.5) * 0.004, d); }
    const o = z - 0.01; werkstein(b, 0.064, 0.835, 2.254, 2.548, o, d); werkstein(b, 0.965, 1.736, 2.254, 2.548, o, d); werkstein(b, 0.79, 1.01, 2.236, 2.575, o - 0.009, d + 0.009, 0.05);
    for (const [a, c] of [[0.045, 0.6], [0.606, 1.2], [1.206, 1.756]]) werkstein(b, a, c, 2.58, 2.645, o - 0.03, d + 0.05);
  }
  // Vorraum: Bank mit Decke, darüber Mäntel an Haken, Wappenschild mit gekreuzten Spießen
  const bm = (vb.z0 + vb.z1) / 2; b.box('holz', 1.77, 0.45, bm, 0.36, 0.055, vb.z1 - vb.z0); for (const q of [-1, 1]) b.box('holz', 1.78, 0.21, bm + q * 0.38, 0.32, 0.42, 0.06); b.box('wolle', 1.76, 0.49, bm + 0.22, 0.33, 0.03, 0.42);
  b.box('holz', v.halb - 0.02, 1.72, bm, 0.04, 0.1, 1.0); for (const q of [-0.35, 0, 0.35]) b.rohr('eisen', [v.halb - 0.03, 1.72, bm + q], [v.halb - 0.12, 1.75, bm + q], 0.008, 0.006, 6);
  b.vorhang('wolle', [v.halb - 0.09, bm - 0.52], [v.halb - 0.09, bm - 0.18], 0.62, 1.72, 3, 0.05, 0.1); b.vorhang('leder', [v.halb - 0.09, bm + 0.2], [v.halb - 0.09, bm + 0.5], 0.75, 1.72, 3, 0.045, 0.1);
  for (const q of [-1, 1]) { b.stab('holz', [-v.halb + 0.05, 1.35, 2.35 - q * 0.75 + 0.0], [-v.halb + 0.05, 2.75, 2.35 + q * 0.55], 0.032, 0.032); b.rohr('stahl', [-v.halb + 0.05, 2.75, 2.35 + q * 0.55], [-v.halb + 0.05, 2.93, 2.35 + q * 0.72], 0.024, 0.001, 8); } b.extrudiert('wappen', schildForm(0.85), 0.045, lage([0, 0, -1], [0, 1, 0], [1, 0, 0], [-v.halb + 0.07, 2.1, 2.35]));
}
