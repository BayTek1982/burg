// Oberflächen (Schritt 4): Sandsteinquader mit Fugen, Bodenplatten, Eichenbalken, Dielen, Ruß, Bleiglas, dazu Eisen, Stahl, Zinn, Tuch und Wappen.
// Mauer, Boden, Putz und Holz kommen aus echten Fotos (texturen\, gemischt von werkzeug/kacheln.py), der Rest wird im Bildpunkt gerechnet. Koordinaten in Metern kommen aus bau.js.
import * as THREE from 'three';
import { Fn, vec2, vec3, float, uv, attribute, positionWorld, positionView, normalWorldGeometry, normalViewGeometry, cameraPosition, mix, smoothstep, abs, fract, floor, clamp, sin, min, max, length, dot, cross, sign, normalize, select, dFdx, dFdy, mx_noise_float, texture, reflector, normalMap, transformNormalToView, pow, uniform } from 'three/tsl';
import { STOFFE } from './stoffe.js';
import { M, feldMitte } from './masse.js';
import { kerzenHell } from './licht.js';

const wuerfel = x => fract(sin(x.mul(12.9898)).mul(43758.5453));
const wuerfel2 = (x, y) => fract(sin(x.mul(127.1).add(y.mul(311.7))).mul(43758.5453));
const grund = n => vec3(...STOFFE[n][0]);
// Feine Höhen (in Metern) kippen nur die Beleuchtung, die Form bleibt glatt. In der Ferne ausgeblendet, sonst flimmert es.
const fern = smoothstep(24, 6, length(positionWorld.sub(cameraPosition)));
const beule = h => Fn(() => {
  const H = h.mul(fern).toVar(), p = positionView, sx = dFdx(p), sy = dFdy(p), n = normalViewGeometry, r1 = cross(sy, n), r2 = cross(n, sx), det = dot(sx, r1);
  return normalize(abs(det).mul(n).sub(sign(det).mul(dFdx(H).mul(r1).add(dFdy(H).mul(r2)))));
})();
// Wappen von Eschenwacht: in Blau eine silberne liegende Mondsichel über drei silbernen Eschenblättern. p: Breite 1, Mitte 0
export const wappenBild = p => {
  const blau = vec3(0.018, 0.04, 0.13), silber = vec3(0.62, 0.64, 0.68);
  const sichel = smoothstep(0.205, 0.195, length(p.sub(vec2(0, 0.2)))).mul(smoothstep(0.165, 0.175, length(p.sub(vec2(0, 0.285)))));
  const blatt = (mx, my, kipp) => { const c = Math.cos(kipp), s = Math.sin(kipp), q = p.sub(vec2(mx, my)), x = q.x.mul(c).sub(q.y.mul(s)), y = q.x.mul(s).add(q.y.mul(c)).div(0.13), breit = max(0.0001, y.mul(y).oneMinus()).mul(0.055); return smoothstep(1.0, 0.9, abs(x).div(breit)).mul(smoothstep(1.0, 0.97, abs(y))).mul(smoothstep(0.003, 0.007, abs(x)).mul(0.35).add(0.65)); };
  const b = max(max(blatt(-0.2, -0.14, 0.45), blatt(0.2, -0.14, -0.45)), blatt(0, -0.34, 0));
  return { farbe: mix(blau, silber, max(sichel, b)), silber: max(sichel, b) };
};

export const B = {};   // Bilder
export const spiegelAn = uniform(1);
export async function bilderLaden() {
  const l = new THREE.TextureLoader(), hol = async (n, datei, f) => { let t; try { t = await l.loadAsync('texturen/' + datei); } catch { throw new Error('Ein Bild fehlt: texturen/' + datei); } t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = f ? THREE.SRGBColorSpace : THREE.NoColorSpace; B[n] = t; };
  await Promise.all([...['mauer', 'platten', 'putz', 'eiche'].flatMap(n => [hol(n + 'F', n + '-f.webp', 1), hol(n + 'N', n + '-n.webp')]), hol('fleck', 'fleck.webp'), hol('koernung', 'koernung.webp'), hol('jagd', 'jagd.webp', 1), hol('wald', 'wald.webp', 1)]);
}
export function stoffeAnlegen(mat) {
  const u = uv(), w = positionWorld, ng = normalWorldGeometry, teil = attribute('teil', 'vec2').x, s = M.saal;
  const setze = (n, farbe, rauh, hoehe, metall) => { const m = mat[n]; if (!m) throw new Error('Material fehlt: ' + n); m.colorNode = farbe; m.roughnessNode = clamp(rauh, 0.06, 1); if (hoehe) m.normalNode = beule(hoehe); if (metall !== undefined) m.metalnessNode = float(metall); return m; };
  const fein = mx_noise_float(w.mul(24));
  const oben = smoothstep(0.6, 0.95, ng.y);

  // ---- Große Flächen aus echten Fotos (texturen\\, gemischt von werkzeug/kacheln.py). Neigung: Rot/Grün der -n-Kacheln, Blau = Höhe
  const farbe = (n, p) => texture(B[n + 'F'], p).rgb, fn = (n, p) => texture(B[n + 'N'], p).rgb, fleck = (m, v = 0) => texture(B.fleck, u.div(m).add(v)).rgb;
  const nah = smoothstep(5, 1.2, length(w.sub(cameraPosition))), korn = texture(B.koernung, u.div(0.62)).rgb, kornN = korn.xy.mul(2).sub(1).mul(nah);   // feine Körnung nur aus der Nähe
  // Neigung auf Flächen mit Weltkoordinaten (bau.js: weltUV): u und v zeigen in feste Richtungen
  const wandNormale = t => Fn(() => {
    const a = abs(ng), oben = a.y.greaterThanEqual(max(a.x, a.z)), seite = a.x.greaterThan(a.z), T = select(oben, vec3(1, 0, 0), select(seite, vec3(0, 0, -1), vec3(1, 0, 0))), Bi = select(oben, vec3(0, 0, -1), vec3(0, 1, 0));
    return transformNormalToView(normalize(ng.add(T.mul(t.x)).add(Bi.mul(t.y))));
  })();
  const holzNormale = t => normalMap(vec3(t.mul(0.5).add(0.5), 1));
  {
    const k = M.kamin, zk = feldMitte(k.feld), P = u.div(8), H = fn('mauer', P).toVar(), n0 = H.xy.mul(2).sub(1), f1 = fleck(9.7), f2 = fleck(3.1, 0.37), f3 = fleck(1.3, 0.7), lauf = texture(B.fleck, vec2(u.x.div(4.3), u.y.div(11))).b;
    let f = farbe('mauer', P).mul(f1.x.mul(0.8).add(0.6)).mul(f2.y.mul(0.5).add(0.75));
    // Kalkputz: hält sich zuerst in den Fugen und Vertiefungen, oben an der Wand mehr als unten
    const pm = f1.y.mul(0.62).add(f2.x.mul(0.5)).add(f3.y.mul(0.16)).sub(H.z.mul(0.15)).add(smoothstep(0.4, 4.0, w.y).mul(0.07)), putz = smoothstep(0.66, 0.69, pm), pRand = smoothstep(0.62, 0.66, pm).mul(putz.oneMinus()), Q = u.div(2.2).add(0.31), pn = fn('putz', Q).xy.mul(2).sub(1);
    f = mix(f.mul(pRand.mul(-0.25).add(1)), farbe('putz', Q).mul(f3.x.mul(0.5).add(0.62)).mul(f2.z.mul(0.5).add(0.7)).mul(0.82), putz);
    const nassL = smoothstep(0.56, 0.72, lauf).mul(smoothstep(6.5, 3.5, w.y)), fuss = smoothstep(1.3, 0.0, w.y.add(f3.x.mul(0.9)).sub(0.45));   // Wasserläufe und aufsteigende Feuchte
    f = f.mul(mix(vec3(1), vec3(0.6, 0.62, 0.6), nassL)).mul(mix(vec3(1), vec3(0.5, 0.52, 0.48), fuss)).mul(korn.z.mul(2).sub(1).mul(nah).mul(0.35).add(1));
    const russ = smoothstep(2.1, 0.2, abs(w.z.sub(zk))).mul(smoothstep(k.sturz - 0.5, k.sturz + 0.25, w.y)).mul(smoothstep(k.haubeBis + 1.6, k.sturz + 0.4, w.y)).mul(smoothstep(s.halb - 2.0, s.halb - 0.95, w.x)).mul(f3.x.mul(0.9).add(0.4)).clamp(0, 1);
    const innen = smoothstep(s.halb - 0.98, s.halb - 0.9, w.x).mul(smoothstep(1.35, 1.25, abs(w.z.sub(zk)))).mul(smoothstep(k.sturz + 0.1, k.sturz - 0.1, w.y)).mul(max(smoothstep(-0.9, -0.5, ng.x), smoothstep(s.halb - 0.12, s.halb - 0.07, w.x))).mul(f3.x.mul(0.22).add(0.86).min(1)).mul(mix(1, 0.88, oben)).clamp(0, 1);   // Feuerraum: dick verrußt, auf dem Herdboden Asche
    f = f.mul(mix(1, 0.2, russ.mul(0.85))).mul(mix(1, 0.03, innen)).mul(mix(1, 0.3, smoothstep(s.halb - 0.12, s.halb - 0.07, w.x).mul(innen)));
    const m = setze('stein', f, H.z.mul(-0.12).add(0.95).sub(nassL.max(fuss).mul(0.22))); 
    const kante = smoothstep(s.halb - 0.8, s.halb - 0.87, w.x).mul(smoothstep(0.5, 0.8, ng.x.negate())).mul(smoothstep(k.b / 2 + 0.24, k.b / 2 + 0.12, abs(w.z.sub(zk)))).mul(smoothstep(k.sturz + 0.24, k.sturz + 0.12, w.y));   // Stirnseite am Feuerloch: sonst fangen geneigte Steinkanten Feuerlicht von hinten
    m.normalNode = wandNormale(mix(n0.mul(1.15), pn.mul(1.3), putz).add(kornN.mul(0.5)).mul(kante.mul(-0.92).add(1)));
  }
  {
    // Boden: in den Fugen und Mulden steht Wasser, begangene Stellen sind blank. Die Spiegelung kommt aus einem echten zweiten Blick (reflector)
    const P = u.div(8).add(0.13), H = fn('platten', P).toVar(), n0 = H.xy.mul(2).sub(1), f1 = fleck(5.3), f2 = fleck(1.9, 0.4), tief = f1.x.mul(0.75).add(f2.y.mul(0.35)).sub(H.z.mul(0.3)), nass = smoothstep(0.34, 0.52, tief), wasser = smoothstep(0.53, 0.57, tief);
    const matt = fleck(0.9, 0.2).y, f = farbe('platten', P).mul(f1.y.mul(0.7).add(0.65)).mul(mix(1, 0.55, nass)).mul(mix(1, 0.72, wasser)).mul(korn.z.mul(2).sub(1).mul(nah).mul(0.3).add(1));
    const rauh = mix(mix(matt.mul(0.35).add(0.5), matt.mul(0.3).add(0.2), nass), 0.05, wasser).toVar(), t = n0.mul(mix(mix(1, 0.75, nass), 0.03, wasser)).add(kornN.mul(mix(0.35, 0.0, wasser)));
    const m = setze('boden', f, rauh); m.normalNode = wandNormale(t);
    const kippe = t.mul(vec2(0.10, -0.10)), sp = reflector({ resolutionScale: 0.5, generateMipmaps: true, bounces: false }); sp.target.rotateX(-Math.PI / 2); stoffeAnlegen.spiegel = sp;
    const blick = normalize(cameraPosition.sub(w)), cosw = max(dot(blick, normalize(vec3(t.x, 1, t.y.negate()))), 0.02), fres = pow(cosw.oneMinus(), 5).mul(0.96).add(0.04).mul(mix(1, 0.4, smoothstep(0.2, 0.8, rauh)));
    sp.uvNode = sp.uvNode.add(kippe); const verwischt = sp.level(rauh.mul(7).clamp(0, 5.5));
    m.emissiveNode = verwischt.rgb.min(vec3(6)).mul(fres).mul(smoothstep(0.85, 0.35, rauh)).mul(smoothstep(0.7, 0.95, ng.y)).mul(spiegelAn);
  }
  // Holz: Maserung läuft in der Kachel senkrecht (v). Jedes Brett und jeder Balken zeigt einen anderen Ausschnitt
  const eiche = (p, z) => { const q = p.div(vec2(1.2, 4.8)).add(vec2(fract(z.mul(17.3)), fract(z.mul(5.71)))); return { f: farbe('eiche', q), n: fn('eiche', q) }; };
  const trocken = smoothstep(4.3, 5.8, w.y);   // Dachstuhl: trocken und ausgeblichen, heller als Tafel und Türen (wie im Zielbild)
  {
    const b = 0.21, nr = floor(u.y.div(b)), z1 = wuerfel(nr.add(3)), d = fract(u.y.div(b)), fuge = smoothstep(0.0, 0.05, d).mul(smoothstep(1.0, 0.95, d)), e = eiche(vec2(u.y, u.x), z1), n = e.n.xy.mul(2).sub(1).yx;
    const m = setze('dach', e.f.mul(vec3(1.35, 1.2, 1.06)).mul(z1.mul(0.7).add(0.65)).mul(mix(0.18, 1, fuge)).mul(fleck(3.7).x.mul(0.8).add(0.6)), float(0.9)); m.normalNode = holzNormale(n.mul(1.1).add(vec2(0, smoothstep(0.05, 0, d).sub(smoothstep(0.95, 1, d)).mul(-0.7))));
  }
  {
    const e = eiche(u, teil), n = e.n.xy.mul(2).sub(1), f = e.f.mul(teil.mul(0.45).add(0.8)).mul(vec3(1.06, 0.96, 0.84)), staub = oben.mul(0.16).mul(fleck(1.1).x);
    const m = setze('holz', mix(f, vec3(0.2, 0.17, 0.13), staub).mul(trocken.mul(1.3).add(1)), e.n.z.mul(-0.32).add(0.82)); m.normalNode = holzNormale(n.mul(1.2));
  }
  {
    const b = 0.27, nr = floor(u.x.div(b)), z1 = wuerfel(nr.add(teil.mul(40)).add(2)), d = fract(u.x.div(b)), stoss = fract(u.y.div(3.1).add(z1)), quer = smoothstep(0.0, 0.003, stoss).mul(smoothstep(1.0, 0.997, stoss));
    const fuge = smoothstep(0.0, 0.03, d).mul(smoothstep(1.0, 0.97, d)).mul(quer), nagel = smoothstep(0.007, 0.005, length(vec2(abs(d.sub(0.5)).sub(0.33).mul(b), min(stoss, stoss.oneMinus()).mul(3.1).sub(0.05)))), e = eiche(u, z1), n = e.n.xy.mul(2).sub(1);
    const m = setze('dielen', mix(e.f.mul(vec3(1.14, 0.96, 0.8)).mul(z1.mul(0.6).add(0.7)).mul(mix(0.12, 1, fuge)), vec3(0.03, 0.028, 0.026), nagel), mix(float(0.9), e.n.z.mul(-0.3).add(0.72).sub(fleck(1.7).y.mul(0.2)), fuge)); m.normalNode = holzNormale(n.mul(0.95).add(vec2(smoothstep(0.04, 0, d).sub(smoothstep(0.96, 1, d)).mul(-0.6), 0)));
  }
  setze('russ', grund('russ').mul(fein.mul(0.3).add(1)), float(1));
  // Bleiglas: kleine Rauten in Bleiruten, das Glas grünlich und uneben. Durchsichtig, die Ruten nicht.
  {
    const q = vec2(select(abs(ng.x).greaterThan(0.5), w.z, w.x), w.y), a = q.x.div(0.13).add(q.y.div(0.19)), b = q.x.div(0.13).sub(q.y.div(0.19)), rute = smoothstep(0.42, 0.455, max(abs(fract(a).sub(0.5)), abs(fract(b).sub(0.5)))), scheibe = wuerfel2(floor(a), floor(b));
    const m = setze('glas', mix(vec3(0.3, 0.42, 0.36).mul(scheibe.mul(0.5).add(0.6)), vec3(0.03, 0.03, 0.035), rute), mix(float(0.12), 0.7, rute));
    m.transparent = true; m.depthWrite = true; m.side = THREE.DoubleSide; m.opacityNode = mix(scheibe.mul(0.2).add(0.62), 1, rute);   // schreibt Tiefe: sonst sammeln die Mondstrahlen den Dunst bis zum Himmel auf und das Fenster wird weiß
    // Altes, trübes Glas streut das Mondlicht: jede Scheibe leuchtet etwas anders, auf der Mondseite deutlich, gegenüber schwach
    m.emissiveNode = mix(vec3(0.075, 0.15, 0.2), vec3(0.06, 0.13, 0.3), scheibe).mul(scheibe.mul(0.75).add(0.5)).mul(mx_noise_float(vec3(q.x.mul(9), q.y.mul(9), 3)).mul(0.35).add(0.9)).mul(rute.oneMinus()).mul(mix(1, 0.3, smoothstep(-1, 1, w.x))).mul(mix(1, 0.22, smoothstep(-s.laenge - 1.0, -s.laenge - 1.6, w.z)));
    m.normalNode = beule(mx_noise_float(vec3(q.x.mul(40), q.y.mul(40), 1)).mul(0.0012).mul(rute.oneMinus()).add(rute.mul(0.003)));
  }

  // ---- Einrichtung (Schritt 5)
  const narbe = mx_noise_float(w.mul(60)).mul(0.5).add(0.5);
  setze('eisen', grund('eisen').mul(narbe.mul(0.8).add(0.6)), narbe.mul(0.3).add(0.45), narbe.mul(0.0008), 0.85);                        // geschmiedet, dunkel
  { const alt = texture(B.fleck, vec2(w.x.add(w.z), w.y).mul(1.3)).rgb, schliff = texture(B.koernung, vec2(w.x.add(w.z).mul(6), w.y.mul(0.9))).rgb.z, rost = smoothstep(0.62, 0.8, alt.x.add(narbe.sub(0.5).mul(0.25)));   // blank geschliffen, feine Schleifspuren, wenige angelaufene Stellen
    setze('stahl', mix(grund('stahl').mul(alt.y.mul(0.45).add(0.68)).mul(schliff.mul(0.25).add(0.87)), vec3(0.12, 0.085, 0.06), rost.mul(0.55)), schliff.mul(0.14).add(alt.y.mul(0.16)).add(0.16).add(rost.mul(0.3)), null, 1); }
  { const f1 = texture(B.fleck, vec2(w.x.add(w.z), w.y).mul(0.9)).rgb, kratz = texture(B.koernung, vec2(w.x.add(w.z.mul(0.7)).mul(1.1), w.y.mul(5))).rgb, rost = smoothstep(0.6, 0.78, f1.y.add(kratz.z.mul(0.12)));   // Plattenharnisch: geschliffener Stahl, angelaufen, Rostflug in den Winkeln
    const m = setze('platte', mix(grund('platte').mul(f1.x.mul(0.7).add(0.5)), vec3(0.1, 0.075, 0.055), rost.mul(0.3)), mix(f1.y.mul(0.22).add(0.13).add(kratz.z.mul(0.12)), 0.6, rost.mul(0.4)), null, 1); m.metalnessNode = mix(float(1), 0.6, rost.mul(0.4)); }
  {   // Rinde: rissige Längsschuppen; Hirnholz: Jahresringe, dunkler Kern, Trockenrisse (u = Abstand von der Mitte in Metern)
    const schuppe = mx_noise_float(vec3(u.x.mul(70), u.y.mul(16), teil.mul(50))), fur = smoothstep(-0.25, 0.25, schuppe.add(mx_noise_float(w.mul(120)).mul(0.25)));
    setze('rinde', grund('rinde').mul(fur.mul(1.1).add(0.35)).mul(teil.mul(0.5).add(0.75)), float(0.96), fur.mul(0.003));
    const wob = u.add(mx_noise_float(vec3(u.mul(30), teil.mul(40))).mul(0.005)), r = length(wob), ringe = sin(r.mul(1150).add(teil.mul(9))).mul(0.5).add(0.5), wi = wob.normalize(), risse = smoothstep(0.42, 0.6, mx_noise_float(vec3(wi.mul(3.4), teil.mul(30).add(r.mul(9))))).mul(smoothstep(0.012, 0.03, r));
    setze('hirnholz', grund('hirnholz').mul(ringe.mul(0.35).add(0.7)).mul(mix(0.62, 1.05, smoothstep(0.012, 0.045, r))).mul(risse.mul(-0.5).add(1)).mul(teil.mul(0.3).add(0.8)), float(0.92), ringe.mul(0.0004).sub(risse.mul(0.002))); }
  {   // Bucheinbände: jedes Buch anderes Leder oder Pergament, an den Kanten abgegriffen, eingeprägte Linien neben den Bünden
    const t = fract(teil.mul(7.13)), F = [[0.1, 0.045, 0.02], [0.05, 0.062, 0.035], [0.32, 0.24, 0.14], [0.075, 0.018, 0.014], [0.03, 0.036, 0.055], [0.17, 0.09, 0.036]]; let f = vec3(...F[0]); for (let i = 1; i < 6; i++) f = select(t.greaterThan(i / 6), vec3(...F[i]), f);
    const alt = mx_noise_float(w.mul(38)).mul(0.5).add(0.5), ab = smoothstep(0.55, 0.85, mx_noise_float(vec3(w.x.mul(150), w.y.mul(26), w.z.mul(150))).mul(0.5).add(0.5)), fuss = smoothstep(0.02, 0.004, u.y);
    setze('einband', mix(f.mul(alt.mul(0.7).add(0.55)), f.mul(1.7).add(0.03), ab.mul(0.5)).mul(fuss.mul(-0.35).add(1)), alt.mul(0.2).add(0.45), narbe.mul(0.0006).add(ab.mul(0.0003))); }
  {   // Werkstein: glatter behauen als die Mauer, schräge Meißelspuren, jeder Stein eigener Ton
    const p = u.div(1.7).add(vec2(teil.mul(3.1), teil.mul(5.7))), f1 = texture(B.fleck, p.mul(0.8)).rgb, hieb = sin(u.x.add(u.y.mul(0.7)).mul(430).add(mx_noise_float(vec3(u.mul(16), teil.mul(20))).mul(5))).mul(0.5).add(0.5), fuss = smoothstep(0.9, 0.0, w.y.add(f1.x.mul(0.5)).sub(0.2));
    const m = setze('werkstein', farbe('putz', p).mul(vec3(0.82, 0.79, 0.74)).mul(teil.mul(0.35).add(0.72)).mul(f1.x.mul(0.7).add(0.55)).mul(hieb.mul(nah).mul(0.12).add(0.94)).mul(mix(1, 0.5, fuss)), float(0.92)); m.normalNode = wandNormale(fn('putz', p).xy.mul(2).sub(1).mul(0.9).add(kornN.mul(0.5)).add(vec2(hieb.sub(0.5).mul(nah).mul(0.14)))); }
  {   // Kettengeflecht: versetzte Reihen kleiner Ringe
    const q = u.div(0.0095), reihe = floor(q.y), r = length(vec2(fract(q.x.add(reihe.mul(0.5))).sub(0.5), fract(q.y).sub(0.5).mul(0.85))), ring = smoothstep(0.17, 0.05, abs(r.sub(0.34)));
    setze('kette', grund('kette').mul(mix(float(0.45), ring.mul(0.95).add(0.1), nah)), mix(float(0.6), ring.mul(-0.3).add(0.75), nah), ring.mul(0.0012), 0.95); }
  setze('papier', grund('papier').mul(mix(1, 0.35, smoothstep(0.1, 0.35, sin(u.y.mul(230))).mul(smoothstep(0.35, 0.6, mx_noise_float(vec3(u.x.mul(60), floor(u.y.mul(36.6)), 1)).add(0.6))).mul(smoothstep(0.08, 0.1, u.x)).mul(smoothstep(0.92, 0.9, u.x)).mul(0.75))), float(0.95));   // Zeilen nur angedeutet, nichts lesbar
  setze('zinn', grund('zinn').mul(narbe.mul(0.25).add(0.85)), narbe.mul(0.2).add(0.3), null, 0.7);
  setze('messing', mix(grund('messing'), vec3(0.2, 0.14, 0.06), smoothstep(0.45, 0.9, narbe).mul(0.5)), narbe.mul(0.25).add(0.28), null, 1);
  setze('ton', grund('ton').mul(mx_noise_float(w.mul(vec3(9, 60, 9))).mul(0.15).add(0.95)), float(0.55));
  setze('brot', grund('brot').mul(mx_noise_float(w.mul(45)).mul(0.25).add(1)).mul(mix(0.75, 1.25, oben)), float(0.9), mx_noise_float(w.mul(70)).mul(0.0015));
  setze('leder', grund('leder').mul(narbe.mul(0.5).add(0.75)), narbe.mul(0.2).add(0.45));
  { const faden = sin(w.x.add(w.z).mul(900)).mul(sin(w.y.mul(900))).mul(0.1).add(1), falte = mx_noise_float(w.mul(vec3(7, 2, 7)));
    setze('leinen', grund('leinen').mul(faden).mul(falte.mul(0.12).add(0.95)), float(0.95), falte.mul(0.006));
    setze('wolle', grund('wolle').mul(mx_noise_float(w.mul(220)).mul(0.25).add(1)).mul(falte.mul(0.2).add(0.95)), float(1), falte.mul(0.008));
    setze('fell', grund('fell').mul(mx_noise_float(w.mul(vec3(260, 30, 260))).mul(0.45).add(1)).mul(mx_noise_float(w.mul(4)).mul(0.6).add(0.9)).mul(mx_noise_float(w.mul(vec3(70, 20, 34))).mul(0.5).add(1)), float(1), mx_noise_float(w.mul(vec3(260, 30, 260))).mul(0.003).add(mx_noise_float(w.mul(vec3(70, 20, 34))).mul(0.008))); }
  // Kerzen: oben scheint die Flamme durch das Wachs (u.y = Höhe an der Kerze in Metern)
  { const m = setze('wachs', grund('wachs'), float(0.55)); m.emissiveNode = vec3(1.0, 0.5, 0.16).mul(smoothstep(0.07, 0.17, u.y)).mul(0.5).mul(kerzenHell); }
  // Wappenschild über dem Kamin (u in Metern, Schild 0,9 m breit) und Banner (u von 0 bis 1 über das Tuch)
  { const p = u.div(0.9), b = wappenBild(p), alt = mx_noise_float(w.mul(30)).mul(0.5).add(0.5);
    setze('wappen', b.farbe.mul(alt.mul(0.3).add(0.8)), mix(float(0.6), 0.4, b.silber), b.silber.mul(0.002), b.silber.mul(0.6)); }
  { const hoch = attribute('teil', 'vec2').y, p = vec2(u.x.sub(0.5), u.y.sub(0.6).mul(hoch)), b = wappenBild(p), rand = smoothstep(0.44, 0.45, abs(u.x.sub(0.5))).max(smoothstep(0.035, 0.03, u.y.mul(hoch)));
    const falte = sin(u.x.mul(19).add(mx_noise_float(vec3(u.x.mul(3), u.y.mul(2), teil.mul(9))).mul(2.5))), gewebe = sin(u.x.mul(700)).mul(sin(u.y.mul(700).mul(hoch))).mul(0.08).add(1);
    const zacke = abs(fract(u.x.mul(3)).sub(0.5)).mul(2);   // unten in drei Zacken geschnitten
    const m = setze('banner', mix(b.farbe.mul(mix(1, 0.75, b.silber)), vec3(0.42, 0.29, 0.1).mul(sin(u.x.add(u.y.mul(hoch)).mul(420)).mul(0.25).add(0.85)), rand.mul(0.9)).mul(falte.mul(0.14).add(0.92)).mul(gewebe), float(0.95), sin(u.y.mul(hoch).mul(900)).mul(0.0002));
    m.alphaTestNode = float(0.5); m.opacityNode = select(u.y.mul(hoch).lessThan(zacke.mul(0.22)), 0, 1); m.side = THREE.DoubleSide; }
  // Wandteppiche: gemalte Vorlagen (werkzeug/teppiche.py), Fäden als feine Rippen. Welche Vorlage, entscheidet das Seitenverhältnis
  { const hoch = attribute('teil', 'vec2').y, seite = hoch.greaterThan(0.77), kem = hoch.lessThan(0.69), p = vec2(select(kem, u.x.oneMinus(), u.x), u.y), bild = select(seite, texture(B.wald, p).rgb, texture(B.jagd, p).rgb), faden = u.y.mul(hoch).mul(select(seite, 2.6, 3.4)).div(0.0062), rippe = pow(abs(sin(faden.mul(3.1416))), 0.6), garn = mx_noise_float(vec3(u.x.mul(420), floor(faden).mul(7.31), 2));   // Rippen: 6 mm je Faden, jeder Faden aus unregelmäßig gefärbter Wolle
    const m = setze('teppich', bild.mul(2.3).mul(mix(float(1), rippe.mul(0.5).add(0.62), nah)).mul(garn.mul(nah).mul(0.16).add(1)).mul(fleck(2.1).x.mul(0.6).add(0.7)), float(1), rippe.mul(0.0011).add(garn.mul(0.0003))); m.side = THREE.DoubleSide; }
  for (const n of ['wolle', 'leder', 'leinen', 'papier', 'platte', 'kette', 'einband']) mat[n].side = THREE.DoubleSide;
}
