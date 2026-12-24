// Sammelt einfache Körper je Material und fügt sie zu einem Netz zusammen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { zufall } from './masse.js';

// Oberflächen-Koordinaten in Metern. Große Flächen laufen über alle Teile durch, Stäbe und Bretter bekommen die Maserung längs.
const WELT = ['stein', 'boden', 'dach', 'werkstein'], GANZ = ['glas', 'banner', 'teppich'];   // Glas behält 0 bis 1 je Scheibe
const weltUV = g => { const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); if (b >= a && b >= c) t.setXY(i, p.getX(i), -p.getZ(i)); else if (a > c) t.setXY(i, -p.getZ(i), p.getY(i)); else t.setXY(i, p.getX(i), p.getY(i)); } };
function kastenUV(g, mat, masse, flansch) {   // vor dem Drehen aufrufen
  const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, f = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const N = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), k = N.indexOf(Math.max(...N)); let [a, b] = [0, 1, 2].filter(q => q !== k); if (masse[a] > masse[b]) [a, b] = [b, a]; if (mat === 'blech' && k !== 2) { a = 2; b = k === 0 ? 1 : 0; }
    t.setXY(i, p.getComponent(i, a) + (mat === 'blech' ? 0.52 : 0), p.getComponent(i, b)); if (k === 1) f[i] = flansch;
  }
  g.userData.flansch = f;
}
const malUV = (g, a, b) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * a, t.getY(i) * b); };

const oben = new THREE.Vector3(0, 1, 0);
// Leiste aus Holz entlang einer Punktreihe: gebrochene Kanten, Seiten leicht uneben wie mit dem Beil behauen. Achteckiger Querschnitt, je Fläche eigene Normalen.
function leisteForm(punkte, breite, hoehe, nach, rz) {
  const P = punkte.map(p => new THREE.Vector3(...p)), n = P.length, ringe = [], fase = Math.min(0.022, Math.min(breite, hoehe) * 0.13), rauh = Math.min(0.007, Math.min(breite, hoehe) * 0.028); let len = 0;
  for (let i = 0; i < n; i++) {
    const l = new THREE.Vector3().subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); let q = new THREE.Vector3().crossVectors(nach, l); if (q.lengthSq() < 1e-6) q.set(1, 0, 0); q.normalize(); const h = new THREE.Vector3().crossVectors(l, q); if (i) len += P[i].distanceTo(P[i - 1]);
    const b = breite / 2, H = hoehe / 2, f = () => fase * (0.55 + rz() * 0.9), w = () => (rz() - 0.5) * 2 * rauh, r = [w(), w(), w(), w()], e = [f(), f(), f(), f()];
    const ecken = [[b + r[0], -H + e[0]], [b + r[0], H - e[1]], [b - e[1], H + r[1]], [-b + e[2], H + r[1]], [-b - r[2], H - e[2]], [-b - r[2], -H + e[3]], [-b + e[3], -H - r[3]], [b - e[0], -H - r[3]]];
    ringe.push({ p: ecken.map(([x, y]) => P[i].clone().addScaledVector(q, x).addScaledVector(h, y)), v: len });
  }
  const pos = [], uv = [], um = [0, hoehe, hoehe, hoehe + breite, hoehe + breite, 2 * hoehe + breite, 2 * hoehe + breite, 2 * hoehe + 2 * breite, 2 * hoehe + 2 * breite];
  const drei = (a, b, c, ua, ub, uc) => { pos.push(...a, ...b, ...c); uv.push(...ua, ...ub, ...uc); };
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 8; k++) { const A = ringe[i], B = ringe[i + 1], j = (k + 1) % 8, a = [um[k], A.v], b = [um[k + 1] + (k % 2 ? fase : 0), A.v], c = [um[k + 1] + (k % 2 ? fase : 0), B.v], d = [um[k], B.v]; drei(A.p[k], A.p[j], B.p[j], a, b, c); drei(A.p[k], B.p[j], B.p[k], a, c, d); }
  for (const [R, s] of [[ringe[0], 1], [ringe[n - 1], -1]]) for (let k = 1; k < 7; k++) { const t = q => [(q % 4) * 0.05, q * 0.02]; s > 0 ? drei(R.p[0], R.p[k + 1], R.p[k], t(0), t(k + 1), t(k)) : drei(R.p[0], R.p[k], R.p[k + 1], t(0), t(k), t(k + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const holzig = (mat, a, b, c) => mat === 'holz' && [a, b, c].sort((x, y) => x - y)[0] >= 0.045 && Math.max(a, b, c) > 0.3;
export class Bau {
  constructor() { this.teile = new Map(); this.rz = zufall(4711); this.holzZufall = zufall(815); this.kerzen = []; }   // kerzen: [x, y, z, Watt] der Dochte, für Lichtrechnung und Flammen
  dazu(mat, geo, m) {
    if (m) geo.applyMatrix4(m);
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (WELT.includes(mat)) weltUV(geo);
    const z = this.rz(), t = new Float32Array(geo.attributes.position.count * 2); for (let i = 0; i < t.length; i += 2) { t[i] = z; t[i + 1] = geo.userData.flansch?.[i / 2] ?? 0; } geo.setAttribute('teil', new THREE.BufferAttribute(t, 2));
    geo.clearGroups();
    if (!this.teile.has(mat)) this.teile.set(mat, []);
    this.teile.get(mat).push(geo); return geo;
  }
  // Holzbalken oder Bogen entlang vieler Punkte
  leiste(mat, punkte, breite, hoehe, nach = oben) {
    const P = [punkte[0]]; for (let i = 1; i < punkte.length; i++) { const a = punkte[i - 1], b = punkte[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / 0.45)); for (let j = 1; j <= n; j++) P.push(a.map((v, k) => v + (b[k] - v) * j / n)); }
    return this.dazu(mat, leisteForm(P, breite, hoehe, nach, this.holzZufall));
  }
  box(mat, x, y, z, bx, by, bz, rx = 0, ry = 0, rz = 0) {
    if (holzig(mat, bx, by, bz)) {   // Holzkasten: längste Seite ist die Faserrichtung
      const M4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)), m = [bx, by, bz], k = m.indexOf(Math.max(...m)), q = (k + 1) % 3, h = (k + 2) % 3, e = [0, 0, 0], N = [0, 0, 0]; e[k] = m[k] / 2; N[h] = 1;
      const n = Math.max(1, Math.round(m[k] / 0.45)), P = Array.from({ length: n + 1 }, (_, i) => e.map(v => -v + 2 * v * i / n)); return this.dazu(mat, leisteForm(P, m[q], m[h], new THREE.Vector3(...N), this.holzZufall), M4);
    }
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    const g = new THREE.BoxGeometry(bx, by, bz); if (!GANZ.includes(mat)) kastenUV(g, mat, [bx, by, bz], 0); return this.dazu(mat, g, m);
  }
  // Tuch an der Wand: dünner Kasten, Koordinaten 0 bis 1 über das ganze Tuch; "teil.y" = Höhe geteilt durch Breite
  tuch(mat, x, y, z, breite, hoehe, ry = 0) {
    const g = new THREE.PlaneGeometry(breite, hoehe, Math.round(breite * 28), Math.round(hoehe * 8)), p = g.attributes.position, s = x * 3 + z, a = mat === 'banner' ? 0.022 : 0.011;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i) / hoehe + 0.5, t = 1 - v; p.setZ(i, 0.012 + a * (1.5 + Math.sin(u * 13 / Math.sqrt(breite) + s + Math.sin(v * 2.1 + s) * 1.1) * (0.35 + 0.65 * t) + 0.5 * Math.sin(u * 29 + v * 1.7 + s * 2) * (0.4 + 0.6 * t))); }
    g.computeVertexNormals(); g.userData.flansch = new Float32Array(g.attributes.position.count).fill(hoehe / breite); return this.dazu(mat, g, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); }
  // Vorhang: hängt in Falten zwischen zwei Punkten am Grundriss; raff = 0 bis 1 zieht ihn unten zusammen
  vorhang(mat, a, b, y0, y1, falten = 7, tief = 0.05, raff = 0) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, g = new THREE.PlaneGeometry(1, 1, falten * 10, 16), p = g.attributes.position, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u0 = p.getX(i) + 0.5, v = p.getY(i) + 0.5, eng = 1 - raff * Math.exp(-(((v - 0.42) / 0.2) ** 2)), u = u0 * eng, q = Math.sin(u0 * falten * 6.283 + Math.sin(v * 3 + falten) * 0.6) * tief * (0.6 + 0.4 * (1 - v)) + Math.sin(u0 * falten * 2.7 + 1) * tief * 0.5; p.setXYZ(i, a[0] + (b[0] - a[0]) * u + nx * q, y0 + (y1 - y0) * v, a[1] + (b[1] - a[1]) * u + nz * q); t.setXY(i, u0 * l * 1.5, v * (y1 - y0)); }
    g.computeVertexNormals(); return this.dazu(mat, g);
  }
  kugel(mat, x, y, z, r, sx = 1, sy = 1, sz = 1, seiten = 12) { const g = new THREE.SphereGeometry(r, seiten, Math.max(6, seiten * 2 / 3 | 0)); return this.dazu(mat, g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz))); }
  kasten(mat, g, masse, m) { kastenUV(g, mat, masse, 0); return this.dazu(mat, g, m); }
  // Stab von a nach b; breite quer (waagrecht), hoehe in Richtung "nach"
  stab(mat, a, b, breite, hoehe, nach = oben) {
    if (holzig(mat, breite, hoehe, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))) return this.leiste(mat, [a, b], breite, hoehe, nach);
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = new THREE.Vector3().subVectors(B, A), len = l.length(); l.normalize();
    let q = new THREE.Vector3().crossVectors(nach, l); if (q.lengthSq() < 1e-6) q.set(1, 0, 0); q.normalize();
    const h = new THREE.Vector3().crossVectors(l, q);
    const g = new THREE.BoxGeometry(breite, hoehe, len); kastenUV(g, mat, [breite, hoehe, len], mat === 'eisen' && breite >= 0.13 ? breite : 0);
    return this.dazu(mat, g, new THREE.Matrix4().makeBasis(q, h, l).setPosition(A.add(B).multiplyScalar(0.5)));
  }
  rohr(mat, a, b, r0, r1 = r0, seiten = 14) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = new THREE.Vector3().subVectors(B, A), len = l.length();
    const m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(oben, l.normalize()), new THREE.Vector3(1, 1, 1));
    const g = new THREE.CylinderGeometry(r1, r0, len, seiten); malUV(g, Math.PI * (r0 + r1), len); return this.dazu(mat, g, m);
  }
  drehkoerper(mat, punkte, x, y, z, seiten = 20) {
    const g = new THREE.LatheGeometry(punkte.map(p => new THREE.Vector2(p[0], p[1])), seiten), l = [0]; for (let j = 1; j < punkte.length; j++) l.push(l[j - 1] + Math.hypot(punkte[j][0] - punkte[j - 1][0], punkte[j][1] - punkte[j - 1][1]));
    for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * 1.6, l[i % punkte.length]);
    return this.dazu(mat, g, new THREE.Matrix4().makeTranslation(x, y, z));
  }
  viereck(mat, p) {   // vier Ecken gegen den Uhrzeigersinn
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return this.dazu(mat, g);
  }
  extrudiert(mat, form, tiefe, m) { return this.dazu(mat, new THREE.ExtrudeGeometry(form, { depth: tiefe, bevelEnabled: false, curveSegments: 14 }), m); }
  netze(materialien, karten = [], uvs = null, ohne = []) {   // karten: diese Materialien bekommen die Lichtkarten-Koordinaten, in dieser Reihenfolge
    const gruppe = new THREE.Group(), ab = {}; let summe = 0;
    for (const n of karten) { ab[n] = summe; for (const g of this.teile.get(n)) summe += g.index.count; }
    if (uvs && uvs.length !== summe * 2) throw new Error('Das vorberechnete Licht passt nicht mehr zur Halle. Bitte neu rechnen (werkzeug/licht.bat).');
    for (const [name, liste] of this.teile) {
      if (ohne.includes(name)) continue;
      if (!materialien[name]) throw new Error('Material fehlt: ' + name);
      let g = mergeGeometries(liste, false); if (!g) throw new Error('Zusammenfügen misslungen: ' + name);
      if (uvs && name in ab) { g = g.toNonIndexed(); g.setAttribute('uv1', new THREE.BufferAttribute(uvs.slice(ab[name] * 2, (ab[name] + g.attributes.position.count) * 2), 2)); }
      const n = new THREE.Mesh(g, materialien[name]); n.name = name; n.castShadow = !materialien[name].userData.keinSchatten; n.receiveShadow = true; gruppe.add(n);
    }
    return gruppe;
  }
}
