// Flammen im Kamin und an den Kerzen, ihr Schein und die Funken: kleine Vierecke, die sich zur Kamera drehen.
// Alle Bewegung rechnet die Grafikkarte aus der Zeit. Vorlage: Fackeln der Grabkammer (eigener Bau).
import * as THREE from 'three';
import { attribute, texture, vec2, vec3, float, fract, floor, sin, cos, time, smoothstep, length, mix, hash, cameraWorldMatrix, mx_noise_float, abs, max, pow, exp, uv, positionWorld } from 'three/tsl';
import { zufall } from './masse.js';
import { feuerHell, kerzenHell } from './licht.js';

function vierecke(liste) {   // liste: [[x, y, z, a, b, c, d], …]
  const pos = [], ecke = [], kenn = [], ind = []; let n = 0;
  for (const q of liste) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(q[0], q[1], q[2]); ecke.push(a, b); kenn.push(q[3] ?? 0, q[4] ?? 0, q[5] ?? 0, q[6] ?? 0); } ind.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('ecke', new THREE.Float32BufferAttribute(ecke, 2)); g.setAttribute('kenn', new THREE.Float32BufferAttribute(kenn, 4)); g.setIndex(ind); g.computeBoundingSphere(); g.boundingSphere.radius += 2; return g;
}
const e = attribute('ecke', 'vec2'), k = attribute('kenn', 'vec4'), ort = attribute('position', 'vec3');
const rechts = cameraWorldMatrix.element(0).xyz, hoch = cameraWorldMatrix.element(1).xyz, quer = vec3(rechts.x, 0, rechts.z).normalize();
const stoff = () => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const dot2 = v => v.x.mul(v.x).add(v.y.mul(v.y));

// herd: [x, y, z] Mitte der Flammen; kerzen: [[x, y, z], …] Dochtspitzen
export function feuerBauen(herd, kerzen, rauschen) {
  const gruppe = new THREE.Group(), rz = zufall(99), t = time, x = e.x, y = e.y.mul(0.5).add(0.5);
  // Flammenzungen: kenn = (Saat, halbe Breite, halbe Höhe, Unruhe). Stehen senkrecht, drehen sich nur um die Hochachse
  const zunge = (helligkeit, tempo) => {
    const m = stoff(), s = k.x.mul(37), u = k.w, n1 = mx_noise_float(vec3(x.mul(1.5), y.mul(2.0).sub(t.mul(2.3 * tempo)), s)), n2 = mx_noise_float(vec3(x.mul(3.6), y.mul(4.6).sub(t.mul(4.4 * tempo)), s.add(7)));
    const xx = x.add(n1.mul(0.42).add(n2.mul(0.16)).mul(u).mul(y.add(0.15))), form = abs(xx).div(pow(y.oneMinus(), 0.75).mul(0.62).add(0.03));
    const glut = smoothstep(1.0, 0.1, form).mul(smoothstep(0.0, 0.12, y)).mul(smoothstep(1.0, 0.7, y.add(n1.mul(0.18).mul(u))));
    m.positionNode = ort.add(quer.mul(e.x.mul(k.y))).add(vec3(0, 1, 0).mul(e.y.mul(k.z).add(k.z)));
    m.colorNode = mix(vec3(1.0, 0.2, 0.025), vec3(1.0, 0.78, 0.36), smoothstep(0.25, 0.85, glut.mul(y.mul(-0.5).add(1.25)))).mul(glut).mul(helligkeit);
    return m;
  };
  // Kaminfeuer: 24 einzelne Flammen. Jede ist unten bauchig und oben spitz, ihre Mittellinie schlängelt sich nach oben, Höhe und Breite schwanken; Kern gelb, Rand tief orange
  // kenn = (Saat, halbe Breite der Fläche, halbe Höhe, Tempo). Vorab als Rechenbild geprüft
  const kaminflammen = () => {
    const m = stoff(), s = k.x.mul(7.3), r = p => texture(rauschen, p).rgb, y2 = max(y.mul(k.z).mul(2), 0.0001), xm = x.mul(k.y), b0 = k.y.mul(0.45), L = t.mul(k.w);
    const zug = r(vec2(xm.mul(0.42).add(s), y2.mul(0.36).sub(L.mul(0.33)))), xx = xm.add(zug.x.sub(0.5).mul(0.7).mul(y2.add(0.05))).add(zug.y.sub(0.5).mul(0.35).mul(y2));
    const f1 = r(vec2(s.mul(1.7), L.mul(-0.10))).x, f2 = r(vec2(xx.mul(1.7).add(s.mul(2.3)), y2.mul(0.22).sub(L.mul(0.34)))).x, f3 = r(vec2(xx.mul(2.6).add(s.mul(3.1)), y2.mul(0.4).sub(L.mul(0.6)))).x;
    const H = k.z.mul(2).mul(f1.sub(0.5).mul(0.9).add(f2.sub(0.5).mul(1.1)).add(0.62).clamp(0.12, 1)), v = y2.div(H), mitte = zug.x.sub(0.5).mul(0.55).mul(y2).add(sin(y2.mul(9).sub(L.mul(7)).add(s.mul(5))).mul(0.018).mul(v));
    const breit = b0.mul(0.9).mul(pow(v.oneMinus().clamp(0.0001, 1), 0.75)).mul(v.mul(3).clamp(0, 1).mul(0.45).add(0.55)).mul(f3.sub(0.5).mul(1.1).add(1)), q = abs(xm.sub(mitte)).div(max(breit, 0.001));
    const d = smoothstep(1.0, 0.3, q).mul(smoothstep(0.0, 0.12, v)).mul(smoothstep(1.0, 0.97, v)).mul(smoothstep(1.0, 0.85, abs(x))), kern = d.mul(v.mul(-0.72).add(1.12)).mul(f3.mul(0.9).add(0.62)).clamp(0, 1);
    m.positionNode = ort.add(quer.mul(e.x.mul(k.y))).add(vec3(0, 1, 0).mul(e.y.mul(k.z).add(k.z)));
    m.colorNode = mix(mix(vec3(0.6, 0.05, 0.004), vec3(1.0, 0.24, 0.022), smoothstep(0.05, 0.42, kern)), vec3(1.0, 0.55, 0.13), smoothstep(0.42, 0.95, kern)).mul(pow(kern, 1.5)).mul(feuerHell.mul(1.7));
    return m;
  };
  const l = []; for (let i = 0; i < 24; i++) { const p = (i / 23 - 0.5) * 2; l.push([herd[0] + 0.08 + (rz() - 0.5) * 0.34, herd[1] - 0.42 + rz() * 0.07, herd[2] + p * 0.47 + (rz() - 0.5) * 0.08, rz(), 0.19 + rz() * 0.15, (0.27 + 0.29 * rz()) * (1.3 - 0.75 * p * p), 0.85 + rz() * 0.5]); }
  gruppe.add(new THREE.Mesh(vierecke(l), kaminflammen()));
  gruppe.add(new THREE.Mesh(vierecke(kerzen.map(p => [p[0], p[1] - 0.035, p[2], rz(), 0.011, 0.026, 0.35])), zunge(kerzenHell.mul(9), 0.45)));
  // Schein um die Flammen
  const sch = stoff(); sch.positionNode = ort.add(rechts.mul(e.x.mul(k.y))).add(hoch.mul(e.y.mul(k.y)));
  sch.colorNode = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.55, 0.2), k.z).mul(exp(dot2(e).mul(-4.5))).mul(k.w).mul(mix(feuerHell, kerzenHell, k.z));
  gruppe.add(new THREE.Mesh(vierecke([[herd[0] - 0.05, herd[1], herd[2], 0, 1.3, 0, 0.045], ...kerzen.map(p => [p[0], p[1] - 0.01, p[2], 0, 0.13, 1, 0.5])]), sch));
  // Funken: steigen aus dem Kamin auf, taumeln, verglühen
  const fu = stoff(), dauer = k.y.mul(1.2).add(0.9), lauf = t.div(dauer).add(k.x.mul(31)), u = fract(lauf), nr = floor(lauf), zuf = q => hash(nr.mul(13).add(k.z.mul(700)).add(q));
  const da = smoothstep(0.35, 0.6, zuf(4)), flug = vec3(sin(u.mul(9).add(k.x.mul(40))).mul(0.06).add(zuf(1).sub(0.5).mul(0.25)).mul(u).sub(u.mul(u).mul(0.1)), u.mul(zuf(3).mul(0.8).add(0.5)), cos(u.mul(8).add(k.y.mul(40))).mul(0.06).add(zuf(2).sub(0.5).mul(0.5)).mul(u).add(zuf(5).sub(0.5).mul(0.9)));
  fu.positionNode = ort.add(flug).add(rechts.mul(e.x.mul(0.005))).add(hoch.mul(e.y.mul(0.008)));
  fu.colorNode = vec3(1.0, 0.5, 0.12).mul(smoothstep(1, 0.2, length(e))).mul(u.oneMinus()).mul(da).mul(7);
  gruppe.add(new THREE.Mesh(vierecke(Array.from({ length: 36 }, () => [herd[0], herd[1] - 0.2, herd[2], rz(), rz(), rz()])), fu));
  gruppe.traverse(n => { n.renderOrder = 5; n.castShadow = n.receiveShadow = false; });
  return gruppe;
}

// Glutbett und verkohlte Scheite: glühen in Adern, die langsam wandern
export function glutAnlegen(mat, herdZ = -6.225) {
  const w = positionWorld, puls = mx_noise_float(w.mul(7).add(vec3(time.mul(0.6), 0, time.mul(0.4)))).mul(0.35).add(0.75);
  // Glut: innen gelbrot, außen graue Asche; jedes Stück glüht verschieden stark
  const stueck = attribute('teil', 'vec2').x, glimm = mx_noise_float(w.mul(26).add(vec3(0, time.mul(0.09), 0))).mul(0.5).add(0.5), heiss = smoothstep(0.42, 1.05, glimm.mul(0.55).add(stueck.mul(0.6)).add(smoothstep(0.75, 0.0, abs(w.z.sub(herdZ))).mul(0.25)).sub(0.1));
  mat.glut.colorNode = mix(vec3(0.022, 0.017, 0.014).mul(mx_noise_float(w.mul(90)).mul(0.5).add(0.8)), mix(vec3(0.42, 0.045, 0.0), vec3(1.3, 0.42, 0.03), smoothstep(0.4, 1.0, heiss)), heiss.mul(heiss)).mul(puls).mul(feuerHell);
  const riss = smoothstep(0.12, 0.0, abs(mx_noise_float(w.mul(vec3(34, 34, 12))))).mul(smoothstep(0.75, 0.2, w.y)).mul(smoothstep(-0.2, 0.5, mx_noise_float(w.mul(5).add(time.mul(0.15)))));
  mat.scheit.colorNode = vec3(0.005, 0.0042, 0.0036).mul(mx_noise_float(w.mul(vec3(60, 60, 14))).mul(0.6).add(1));   // verkohlt; die Flamme steht so nah, dass helleres Holz überstrahlt
  mat.scheit.emissiveNode = vec3(1.6, 0.3, 0.02).mul(riss).mul(puls).mul(feuerHell.mul(0.7)).mul(smoothstep(1.1, 0.9, w.y.add(abs(uv().x).mul(0))));
}
