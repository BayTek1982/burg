// Vorberechnetes Licht, dreimal: Mond mit Himmel, Widerschein des Kaminfeuers, Kerzen. Feuer und Kerzen werden im Spiel nur heller und dunkler (flackern).
import * as THREE from 'three';
import { vorbereiten } from './vorbereiten.js';
import { Fn, vec3, float, uniform, texture, texture3D, uv, positionWorld, normalWorld, normalWorldGeometry, select, pow, max, mix, pmremTexture } from 'three/tsl';
import { M } from './masse.js';
import { LICHT, GITTER, LICHTKARTE } from './stoffe.js';

export const zumMond = new THREE.Vector3(M.mond.x, M.mond.y, M.mond.z).normalize();
export const himmel = Fn(([d]) => {   // genau wie in werkzeug/licht_blender.py
  const hoch = pow(max(d.y, 0), 0.5);
  return vec3(...LICHT.zenit).mul(hoch).add(vec3(...LICHT.horizont).mul(hoch.oneMinus())).mul(LICHT.himmel);
});

export async function lichtLaden() {
  const hol = async n => { const a = await fetch('licht/' + n); if (!a.ok) throw new Error('Licht fehlt: ' + n); return a; };
  const [info, uvs, km, kf, kk, gm, gf, gk] = await Promise.all([hol('licht.json').then(a => a.json()), ...['karte-uv.bin', 'karte-mond.bin', 'karte-feuer.bin', 'karte-kerzen.bin', 'gitter-mond.bin', 'gitter-feuer.bin', 'gitter-kerzen.bin'].map(n => n === 'karte-uv.bin' ? hol(n).then(a => a.arrayBuffer()) : hol(n + '.gz').then(a => new Response(a.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()))]);
  const karte = d => { const k = new THREE.DataTexture(new Uint32Array(d), info.groesse, info.groesse, THREE.RGBFormat, THREE.UnsignedInt5999Type); k.minFilter = k.magFilter = THREE.LinearFilter; k.channel = 1; k.needsUpdate = true; return k; };
  const [nx, ny, nz] = info.gitter.zahl, gitter = d => { const g = new THREE.Data3DTexture(new Uint16Array(d), nx, ny, nz * 6); g.format = THREE.RGBAFormat; g.type = THREE.HalfFloatType; g.minFilter = g.magFilter = THREE.LinearFilter; g.needsUpdate = true; return g; };
  return { info, uv: new Float32Array(uvs), karte: { mond: karte(km), feuer: karte(kf), kerzen: karte(kk) }, gitter: { mond: gitter(gm), feuer: gitter(gf), kerzen: gitter(gk) } };
}

const PI = Math.PI;
export const mondHell = uniform(1), feuerHell = uniform(1), kerzenHell = uniform(1), mondTon = uniform(new THREE.Color(0.62, 0.92, 1.5));   // Nachtblau: das Auge sieht schwaches Licht bläulich.   // feuerHell und kerzenHell flackern
const seiten = g => {   // Licht aus sechs Richtungen an diesem Ort
  const [nx, ny, nz] = GITTER.zahl, von = vec3(...GITTER.von), weite = vec3(...GITTER.bis.map((b, i) => b - GITTER.von[i]));
  const p = positionWorld.add(normalWorldGeometry.mul(0.2)).sub(von).div(weite).clamp(0, 1).mul(vec3(nx - 1, ny - 1, nz - 1)).add(0.5).toVar();
  return seite => texture3D(g, vec3(p.x.div(nx), p.y.div(ny), p.z.add(seite.mul(nz)).div(nz * 6))).level(0).rgb;
};
const ausGitter = (g, n) => { const lies = seiten(g), q = n.mul(n); return lies(select(n.x.greaterThan(0), float(0), float(1))).mul(q.x).add(lies(select(n.y.greaterThan(0), float(2), float(3))).mul(q.y)).add(lies(select(n.z.greaterThan(0), float(4), float(5))).mul(q.z)); };
export const gitterLicht = l => Fn(() => ausGitter(l.gitter.mond, normalWorld).mul(mondHell).mul(mondTon).add(ausGitter(l.gitter.feuer, normalWorld).mul(feuerHell)).add(ausGitter(l.gitter.kerzen, normalWorld).mul(kerzenHell)).mul(PI))();
// Lichtkarte: genau, aber sie kennt nur die glatte Wand. Wie viel eine geneigte Stelle (Steinkante, Fuge) mehr oder weniger abbekommt, sagt das Gitter mit seinen sechs Richtungen.
const relief = g => { const hell = v => v.dot(vec3(0.3, 0.5, 0.2)), a = hell(ausGitter(g, normalWorld)), b = hell(ausGitter(g, normalWorldGeometry)); return a.add(1e-5).div(b.add(1e-5)).clamp(0.25, 2.4); };
export const karteLicht = l => Fn(() => texture(l.karte.mond, uv(1)).rgb.mul(mondHell).mul(mondTon).mul(relief(l.gitter.mond)).add(texture(l.karte.feuer, uv(1)).rgb.mul(feuerHell).mul(relief(l.gitter.feuer))).add(texture(l.karte.kerzen, uv(1)).rgb.mul(kerzenHell).mul(relief(l.gitter.kerzen))).mul(PI))();
export function lichtAnlegen(materialien, l) { for (const [n, m] of Object.entries(materialien)) if (!m.isMeshBasicNodeMaterial) m.lightMapNode = LICHTKARTE.includes(n) ? karteLicht(l) : gitterLicht(l); }

// Spiegelungen für Metall (Rüstungen, Zinn, Messing, Eisen): der Saal einmal ringsum aufgenommen. Nur der Glanz, kein zusätzliches Streulicht. Vom Bahnhof übernommen.
export async function glanzAnlegen(materialien, namen, renderer, szene, ort, melden) {
  const pm = new THREE.PMREMGenerator(renderer), rund = () => pm.fromScene(szene, 0, 0.1, 100, { size: 256, position: new THREE.Vector3(...ort) });
  await vorbereiten(renderer, szene, () => rund().dispose(), melden); const ziel = rund();
  for (const n of namen) {
    const m = materialien[n], env = pmremTexture(ziel.texture).rgb, grau = vec3(env.dot(vec3(0.3, 0.5, 0.2)));
    // Stahl bleibt fürs Auge grau, auch im Feuerschein (sonst sieht er wie Kupfer aus): der Widerschein wird entfärbt und leicht gekühlt
    m.envNode = n === 'platte' ? mix(env, grau.mul(vec3(0.94, 1, 1.1)), 0.68).mul(2.3) : n === 'stahl' || n === 'kette' ? mix(env, grau.mul(vec3(0.94, 1, 1.1)), 0.75).mul(1.3) : env; const vorher = m.setupEnvironment.bind(m);
    m.setupEnvironment = b => { const k = vorher(b), setup = k.setup.bind(k); k.setup = builder => { const i = builder.context.irradiance; builder.context.irradiance = vec3(0).toVar(); setup(builder); builder.context.irradiance = i; }; return k; };
    m.needsUpdate = true;
  }
}
