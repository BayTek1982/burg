// Bild, Licht und Steuerung. Mond-, Feuer- und Kerzenlicht sind in Blender vorberechnet (js/licht.js); der direkte Mondschein und das direkte Feuerlicht kommen als echte Lichter mit Schatten dazu.
import * as THREE from 'three';
import { vorbereiten } from './vorbereiten.js';
import { M, feldMitte, feuerOrt } from './masse.js';
import { Bau } from './bau.js';
import { saalBauen } from './saal.js';
import { Laeufer } from './laufen.js';
import { feuerBauen, glutAnlegen } from './feuer.js';
import { Fn, pass, mrt, output, velocity, velocityViewZ, vec2, vec3, vec4, mix, smoothstep, length, uniform, screenUV, screenCoordinate, time, interleavedGradientNoise, convertToTexture, normalWorldGeometry } from 'three/tsl';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { godrays } from 'three/addons/tsl/display/GodraysNode.js';
import { bilateralBlur } from 'three/addons/tsl/display/BilateralBlurNode.js';
import { depthAwareBlend } from 'three/addons/tsl/display/depthAwareBlend.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { staubAnlegen } from './staub.js';
import { Ton, tonProbe } from './ton.js';
import { STOFFE, LICHTKARTE, LICHT, NUR_RECHNUNG } from './stoffe.js';
import { stoffeAnlegen, bilderLaden, spiegelAn, B } from './oberflaechen.js';
import { lichtLaden, lichtAnlegen, glanzAnlegen, himmel as himmelFarbe, feuerHell, mondHell, kerzenHell, zumMond, mondTon } from './licht.js';

const el = id => document.getElementById(id);
const fehler = e => { console.error(e); el('meldung').textContent = 'Fehler: ' + (e.message || e); el('start').classList.remove('aus'); };
addEventListener('error', e => fehler(e.error || e)); addEventListener('unhandledrejection', e => { if (e.reason?.name !== 'SecurityError' && e.reason?.name !== 'WrongDocumentError') fehler(e.reason); });

const materialien = Object.fromEntries(Object.entries(STOFFE).map(([n, [f, rau, metall = 0]]) => [n, new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(...f), roughness: rau, metalness: metall })]));
for (const m of Object.values(materialien)) m.shadowSide = THREE.DoubleSide;   // sonst kriecht Mondlicht am Mauerfuß unter die Wand
materialien.glut = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(6, 1.6, 0.25) });
materialien.glut.userData.keinSchatten = true; materialien.glas.userData.keinSchatten = true;

const renderer = new THREE.WebGPURenderer({ antialias: false });   // die Kanten glättet der Bildaufbau unten
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);
try { await renderer.init(); } catch (e) { throw new Error('Die Grafikkarte antwortet gerade nicht. Bitte die Seite neu laden (F5) oder den Browser neu starten.', { cause: e }); }
renderer.onDeviceLost = i => { renderer.setAnimationLoop(null); document.exitPointerLock(); fehler(new Error('Die Grafikkarte wurde zurückgesetzt. Bitte die Seite neu laden (F5). ' + (i?.message || ''))); };

const szene = new THREE.Scene(); szene.backgroundNode = himmelFarbe(normalWorldGeometry);
const kamera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 84 : 66, innerWidth / innerHeight, 0.05, 700); kamera.rotation.order = 'YXZ';

const mitte = new THREE.Vector3(0, 3, -10);
const mond = new THREE.DirectionalLight(new THREE.Color(...LICHT.mondFarbe), LICHT.mond);
mond.target.position.copy(mitte); mond.position.copy(mitte).addScaledVector(zumMond, 60); mond.castShadow = true;
Object.assign(mond.shadow.camera, { left: -19, right: 19, top: 15, bottom: -15, near: 20, far: 100 });
mond.shadow.mapSize.setScalar(4096); mond.shadow.bias = -0.0005; mond.shadow.normalBias = 0.04;
szene.add(mond, mond.target);
{ const m = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(5, 5.4, 6) })); m.position.copy(zumMond).multiplyScalar(500); szene.add(m);   // Mondscheibe, etwas größer als echt
  const tal = new THREE.Mesh(new THREE.CircleGeometry(600, 48), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.006, 0.01, 0.014) })); tal.rotation.x = -Math.PI / 2; tal.position.y = -30; szene.add(tal); }

// Kaminfeuer: das direkte Licht ist echt (mit Schatten, die leicht mitwandern), der Widerschein ist vorberechnet
const fOrt = feuerOrt(), feuerLicht = new THREE.PointLight(new THREE.Color(...LICHT.feuerFarbe), 1, 0, 2); feuerLicht.position.set(...fOrt); feuerLicht.castShadow = true;
feuerLicht.shadow.mapSize.setScalar(1024); feuerLicht.shadow.camera.near = 0.3; feuerLicht.shadow.camera.far = 40; feuerLicht.shadow.bias = -0.0005; feuerLicht.shadow.normalBias = 0.04; feuerLicht.shadow.radius = 16;   // breites Feuer: weiche Schatten
 szene.add(feuerLicht);
const FEUER_CD = LICHT.feuerWatt / (4 * Math.PI * Math.PI);   // Watt in Blender -> Lichtstärke hier

const [licht] = await Promise.all([lichtLaden(), bilderLaden()]); stoffeAnlegen(materialien); szene.add(stoffeAnlegen.spiegel.target); lichtAnlegen(materialien, licht); glutAnlegen(materialien);
const t0 = performance.now(), bau = new Bau(); saalBauen(bau);
const burg = bau.netze(materialien, LICHTKARTE, licht.uv, NUR_RECHNUNG); szene.add(burg);
let dreiecke = 0; burg.traverse(n => { if (n.isMesh) { dreiecke += (n.geometry.index ?? n.geometry.attributes.position).count / 3; n.matrixAutoUpdate = false; } });
szene.add(feuerBauen(fOrt, bau.kerzen, B.fleck));
mond.shadow.autoUpdate = false; mond.shadow.needsUpdate = true;   // nichts bewegt sich: Schatten einmal rechnen
feuerHell.value = 1.5; kerzenHell.value = 0.35; mondHell.value = 8; feuerLicht.intensity = FEUER_CD * 1.5;
const schritt = nr => (n, von) => { el('meldung').textContent = `Die Burg wird aufgebaut … Schritt ${nr} von 2: ${n} von ${von}`; };
await glanzAnlegen(materialien, ['stahl', 'platte', 'kette', 'zinn', 'messing', 'eisen'], renderer, szene, [0, 2.2, -2 * M.joch], schritt(1));
const bauzeit = performance.now() - t0;

const staub = staubAnlegen(szene);
// ---- Bildaufbau: Saal -> Mondstrahlen im Staub -> dunkle Ecken -> Kantenglättung -> Leuchten um Flammen -> Kamera (Linse, Randabdunklung, Korn). Aufbau vom Bahnhof übernommen.
const belichtung = uniform(1.7), linse = uniform(1), pipeline = new THREE.RenderPipeline(renderer);
const grund = pass(szene, kamera); grund.setMRT(mrt({ output, velocity: vec3(velocity, velocityViewZ) })); grund.getTexture('velocity').type = THREE.HalfFloatType;
const tiefe = grund.getTextureNode('depth'), strahlen = godrays(tiefe, kamera, mond);
strahlen.raymarchSteps.value = 48; strahlen.density.value = 3.4; strahlen.maxDensity.value = 0.75; strahlen.distanceAttenuation.value = 1.0;
const strahlTon = uniform(new THREE.Color(0.42, 0.85, 1.9));   // Mondblau
const kontakt = ao(tiefe, null, kamera); kontakt.resolutionScale = 0.5; kontakt.radius.value = 0.35; kontakt.samples.value = 8; kontakt.distanceExponent.value = 1.5; kontakt.thickness.value = 0.6;
const farbig = grund.getTextureNode('output'), hell = farbig.rgb.dot(vec3(0.2126, 0.7152, 0.0722)), schatten = mix(kontakt.getTextureNode().r.mul(0.8).add(0.2), 1, smoothstep(0.35, 1.6, hell).mul(0.8));
const gemischt = depthAwareBlend(convertToTexture(vec4(farbig.rgb.mul(schatten), 1)), bilateralBlur(strahlen.getTextureNode()).getTextureNode(), tiefe, kamera, { blendColor: strahlTon, edgeRadius: 2, edgeStrength: 2 });
const ruhig = convertToTexture(traa(gemischt, tiefe, grund.getTextureNode('velocity'), kamera)), glanz = bloom(ruhig, 0.28, 0.7, 1.1);
pipeline.outputNode = Fn(() => {
  const m = screenUV.sub(0.5), r2 = m.dot(m), k = linse.mul(0.07), o = m.mul(r2.mul(k).add(1).sub(k.mul(0.5))).add(0.5), saum = m.mul(r2).mul(linse.mul(0.003));
  const f = vec3(ruhig.sample(o.add(saum)).r, ruhig.sample(o).g, ruhig.sample(o.sub(saum)).b).add(glanz.sample(o).rgb);
  const rand = mix(0.25, 1, smoothstep(0.95, 0.25, length(m.mul(vec2(1, 1.08))).mul(1.2)));
  return vec4(f.mul(rand).mul(belichtung).mul(interleavedGradientNoise(screenCoordinate.add(time.mul(61))).sub(0.5).mul(0.05).add(1)), 1);
})();

// Stufe "Schnell" (Taste G oder Adresse mit ?schnell): kleineres Bild, kein Staub, gröbere Mondstrahlen und Ecken, Feuerschatten kleiner
let schnell = new URLSearchParams(location.search).has('schnell');
const stufeWechseln = (s = !schnell) => { schnell = s; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * (s ? 0.67 : 1)); renderer.setSize(innerWidth, innerHeight); staub.visible = !s; strahlen.raymarchSteps.value = s ? 24 : 48; kontakt.samples.value = s ? 4 : 8; };
if (schnell) stufeWechseln(true);
const laeufer = new Laeufer(), tasten = new Set(), ton = new Ton(); let gesperrt = false, messwerte = false, zieht = false;
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat) ton.laut(ton.stumm); if (e.code === 'KeyG' && !e.repeat) stufeWechseln(); if (e.code === 'F3') { messwerte = !messwerte; e.preventDefault(); } if (gesperrt && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); tasten.add(e.code); });
addEventListener('keyup', e => tasten.delete(e.code)); addEventListener('blur', () => tasten.clear());
const spielen = an => { gesperrt = an; zieht = false; tasten.clear(); el('start').classList.toggle('aus', an); if (!an) el('meldung').textContent = 'Pause. Klicken zum Weitergehen.'; };
const gefangen = () => document.pointerLockElement === renderer.domElement;
// Lässt sich die Maus nicht einfangen, geht es trotzdem los: dann mit gedrückter Maustaste umsehen, Esc = Pause
let bereit = false;   // erst nach dem Übersetzen der Grafikprogramme (vorbereiten.js)
el('start').addEventListener('click', async () => { if (!bereit) return; ton.start(); try { await renderer.domElement.requestPointerLock(); } catch { /* Ersatz unten */ } setTimeout(() => { if (!gefangen()) spielen(true); }, 150); });
document.addEventListener('pointerlockchange', () => spielen(gefangen()));
addEventListener('keydown', e => { if (e.code === 'Escape' && gesperrt && !gefangen()) spielen(false); });
renderer.domElement.addEventListener('pointerdown', () => { zieht = true; if (gesperrt && !gefangen()) renderer.domElement.requestPointerLock()?.catch?.(() => {}); }); addEventListener('pointerup', () => { zieht = false; });
addEventListener('mousemove', e => { if (!gesperrt || !(gefangen() || zieht)) return; laeufer.gier -= e.movementX * 0.0021; laeufer.nick = Math.max(-1.5, Math.min(1.5, laeufer.nick - e.movementY * 0.0021)); });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); kamera.aspect = innerWidth / innerHeight; kamera.fov = innerWidth < innerHeight ? 84 : 66; kamera.updateProjectionMatrix(); });

const FEUER = { staerke: 0.7, kerzen: 0.2, flackern: true, wandern: 0.03 }; mondHell.value = 19; mond.intensity = LICHT.mond * 2; mond.color.setRGB(0.36, 0.6, 1.0);   // Himmel und Widerschein des Mondes viermal so hell wie gerechnet (das Auge sieht nachts mehr)
// Das Auge gewöhnt sich: in der dunklen Kemenate geht die Blende auf
const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, BLENDE = { saal: 2.9, kemenate: 10, ruest: 5, vorraum: 9 }, auge = { v: null };
const blende = (dt, sofort) => {
  const s = M.saal, k = weich(-s.laenge - 0.4, -s.laenge - M.wand - 0.6, laeufer.z), r = weich(s.halb + 0.4, s.halb + M.wand + 0.6, laeufer.x), v = weich(0.4, M.wand + 0.6, laeufer.z), ziel = BLENDE.saal * (1 - k) * (1 - r) * (1 - v) + BLENDE.kemenate * k + BLENDE.ruest * r + BLENDE.vorraum * v;
  auge.v = auge.v === null || sofort ? ziel : auge.v + (ziel - auge.v) * (1 - Math.exp(-dt * 1.2)); belichtung.value = auge.v; mond.intensity = LICHT.mond * 2 * (1 - 0.93 * k);   // in der Kemenate ist die Blende weit offen: ohne Drosseln wären die Mondflecken reinweiß
};
const an = (...c) => c.some(k => tasten.has(k)) ? 1 : 0;
let letzte = performance.now(), bilder = 0, seit = letzte, bps = 0, zeit = 0;
function bild(jetzt) {
  const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000)); letzte = jetzt; zeit += dt;
  if (gesperrt) laeufer.schritt(dt, { vor: an('KeyW', 'ArrowUp') - an('KeyS', 'ArrowDown'), seite: an('KeyD', 'ArrowRight') - an('KeyA', 'ArrowLeft'), rennen: an('ShiftLeft', 'ShiftRight'), ducken: an('KeyC'), springen: an('Space') });
  const flacker = 1 + 0.11 * Math.sin(zeit * 9.1) + 0.07 * Math.sin(zeit * 23.7 + 1.3) + 0.06 * Math.sin(zeit * 3.3) + 0.04 * Math.sin(zeit * 41.3 + 0.7);   // Mittel 1, schwankt um rund ein Viertel
  feuerHell.value = FEUER.staerke * (FEUER.flackern ? flacker : 1); feuerLicht.intensity = FEUER_CD * feuerHell.value;
  kerzenHell.value = FEUER.kerzen * (FEUER.flackern ? 1 + 0.05 * Math.sin(zeit * 6.7) + 0.04 * Math.sin(zeit * 15.3 + 2) + 0.03 * Math.sin(zeit * 2.1) : 1);
  { const w = FEUER.flackern ? FEUER.wandern : 0; feuerLicht.position.set(fOrt[0] + w * Math.sin(zeit * 5.3), fOrt[1] + w * 1.5 * Math.sin(zeit * 7.9 + 2), fOrt[2] + w * 2 * Math.sin(zeit * 4.1 + 1)); }
  const g = laeufer.weg * Math.PI / 0.75;
  kamera.position.set(laeufer.x + Math.cos(laeufer.gier) * Math.sin(g) * 0.012, laeufer.y + laeufer.auge + Math.abs(Math.cos(g)) * 0.022 - 0.022, laeufer.z - Math.sin(laeufer.gier) * Math.sin(g) * 0.012);
  kamera.rotation.set(laeufer.nick, laeufer.gier, 0);
  ton.bild(dt, laeufer, gesperrt); blende(dt); pipeline.render();
  if (++bilder && jetzt - seit > 500) { bps = bilder * 1000 / (jetzt - seit); bilder = 0; seit = jetzt; el('info').style.display = messwerte ? 'block' : 'none'; if (messwerte) el('info').textContent = `${bps.toFixed(0)} Bilder/s   x ${laeufer.x.toFixed(1)}  z ${laeufer.z.toFixed(1)}   ${laeufer.beruehrt}${schnell ? '   Stufe Schnell' : ''}`; }
}
// Erst alle Grafikprogramme übersetzen und zwei Bilder fertig rechnen lassen, dann freigeben
await vorbereiten(renderer, szene, () => bild(performance.now()), schritt(2));
for (let i = 0; i < 2; i++) { renderer._nodes.nodeFrame.update(); bild(performance.now()); await renderer.backend.device?.queue.onSubmittedWorkDone(); }
renderer.setAnimationLoop(bild); bereit = true;
el('meldung').textContent = 'Klicken zum Losgehen';

window.BG = { spiegelAn, mondTon, spiegel: stoffeAnlegen.spiegel, bild, laeufer, bau, kerzenHell, stufeWechseln, augeSofort: () => blende(0, true), ton, tonProbe, pipeline, strahlen, strahlTon, glanz, kontakt, linse, belichtung, staub, kamera, szene, renderer, mond, feuerLicht, FEUER, feuerHell, mondHell, materialien, tasten, ohneMenue: () => { el('start').classList.add('aus'); gesperrt = true; },
  BLENDE, sicht: (x, z, gier = 0, nick = 0) => { Object.assign(laeufer, { x, z, gier, nick, y: 0, vx: 0, vz: 0, vy: 0 }); blende(0, true); },
  groesse: (b, h) => { renderer.setPixelRatio(1); renderer.setSize(b, h, false); kamera.aspect = b / h; kamera.updateProjectionMatrix(); },
  // Rechenzeit je Bild in ms: wartet nach jedem Bild, bis die Grafikkarte fertig ist
  rechne: async (n = 40) => { const q = renderer.backend.device.queue; renderer.setAnimationLoop(null); for (let i = 0; i < 8; i++) { bild(performance.now()); await q.onSubmittedWorkDone(); } const z = []; for (let i = 0; i < n; i++) { const a = performance.now(); bild(performance.now()); await q.onSubmittedWorkDone(); z.push(performance.now() - a); } renderer.setAnimationLoop(bild); z.sort((a, b) => a - b); return { mittel: +(z.reduce((a, b) => a + b) / n).toFixed(1), median: +z[n >> 1].toFixed(1), p95: +z[Math.floor(n * 0.95)].toFixed(1) }; },
  // Zeit je Bild: n Bilder hintereinander, dann einmal warten, bis die Grafikkarte fertig ist
  messen: async (b = 2560, h = 1440, n = 30) => { const q = renderer.backend.device.queue; renderer.setAnimationLoop(null); BG.groesse(b, h); const neu = () => { renderer._nodes.nodeFrame.update(); bild(performance.now()); }; for (let i = 0; i < 5; i++) neu(); await q.onSubmittedWorkDone(); const a = performance.now(); for (let i = 0; i < n; i++) neu(); await q.onSubmittedWorkDone(); const ms = (performance.now() - a) / n; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); renderer.setAnimationLoop(bild); return +ms.toFixed(2); },
  stand: () => ({ bps: +bps.toFixed(1), dreiecke, bauzeit: Math.round(bauzeit), webgpu: !!renderer.backend.isWebGPUBackend, x: laeufer.x, y: laeufer.y, z: laeufer.z, aufrufe: renderer.info.render.drawCalls }) };
