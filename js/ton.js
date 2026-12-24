// Alle Geräusche werden selbst erzeugt (keine Tondateien): Kaminfeuer (Fauchen und Knacken), Nachtwind an den Fenstern, knarrender Dachstuhl, ein Kauz,
// Schritte auf Stein und auf Dielen, langer Nachhall des Steinsaals. Aufbau wie in Bibliothek und Grabkammer.
import { M, feuerOrt } from './masse.js';

export class Ton {
  constructor(ctx = null) { this.fertig = false; this.stumm = false; this.vorgabe = ctx; this.weg = 0; this.bein = 1; this.uhr = {}; }
  start() {
    if (this.fertig) { this.ctx.resume?.(); return; } this.fertig = true;
    const c = this.ctx = this.vorgabe ?? new AudioContext(), z = this.z = Math.random, sr = c.sampleRate; this.haupt = c.createGain(); this.haupt.gain.value = 0.85;
    const grenze = c.createDynamicsCompressor(); grenze.threshold.value = -9; grenze.ratio.value = 6; this.haupt.connect(grenze).connect(c.destination);
    // Nachhall eines hohen Steinsaals: frühe Rückwürfe von den Wänden, dann 2,6 s Ausklang; Holzdach und Teppiche schlucken die Höhen
    const n = sr * 2.6 | 0, h = c.createBuffer(2, n, sr); for (let k = 0; k < 2; k++) { const d = h.getChannelData(k); let t = 0; for (let i = 0; i < n; i++) { const s = i / sr, a = Math.min(1, 0.25 + s * 0.5); t += ((z() * 2 - 1) - t) * (1 - a * 0.82); d[i] = t * Math.exp(-s * 2.7) * (s < 0.01 ? 0 : 1); } for (const e of [0.014, 0.027, 0.031, 0.048, 0.055, 0.097]) d[(e + z() * 0.004) * sr | 0] += 0.55 * (1 - e * 6); }
    this.hall = c.createConvolver(); this.hall.buffer = h; const hg = c.createGain(); hg.gain.value = 0.55; this.hall.connect(hg).connect(this.haupt);
    // Rauschen als Rohstoff
    const r = this.rausch = c.createBuffer(1, sr * 7, sr), d = r.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = z() * 2 - 1; const naht = sr * 0.4 | 0; for (let i = 0; i < naht; i++) { const a = i / naht; d[i] = d[i] * Math.sqrt(a) + d[d.length - naht + i] * Math.sqrt(1 - a); } this.schleife = 7 - 0.4;
    const band = (puffer, typ, f, q, laut, pan = 0, tempo = 1, ende = this.schleife) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = puffer; s.loop = true; if (ende) s.loopEnd = ende; s.playbackRate.value = tempo; b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.value = laut; p.pan.value = pan; s.connect(b).connect(g).connect(p).connect(this.haupt); s.start(0, z() * 4); return { b, g, p, laut, f }; };
    // Nachtwind um die Burg: tiefes Rauschen an beiden Langwänden, dazu ein leises Pfeifen in den Fensterfugen; schwillt langsam an und ab
    this.wind = [band(r, 'lowpass', 150, 0.6, 0.11, -0.6, 0.7), band(r, 'lowpass', 210, 0.6, 0.09, 0.6, 0.85), band(r, 'bandpass', 480, 9, 0.016, -0.3), band(r, 'bandpass', 760, 12, 0.007, 0.4)];
    for (const [i, w] of this.wind.entries()) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 0.035 + i * 0.017; g.gain.value = w.laut * 0.6; o.connect(g).connect(w.g.gain); o.start(); const o2 = c.createOscillator(), g2 = c.createGain(); o2.frequency.value = 0.06 + i * 0.013; g2.gain.value = w.f * 0.22; o2.connect(g2).connect(w.b.frequency); o2.start(); }
    // Kaminfeuer: tiefes Fauchen (unruhig) und eine Schleife mit unregelmäßigen Knacksern
    const kn = c.createBuffer(1, sr * 9, sr), e = kn.getChannelData(0); let tief = 0; for (let i = 0; i < e.length; i++) { tief += ((z() * 2 - 1) - tief) * 0.03; e[i] = tief * 1.1 * (0.65 + 0.35 * Math.sin(i / sr * 4.1) * Math.sin(i / sr * 1.3)); }
    for (let k = 0; k < 260; k++) { const a = z() * (e.length - 4000) | 0, st = 0.2 + z() * z() * 1.5, l = 50 + z() * 1400 | 0; for (let i = 0; i < l; i++) e[a + i] += (z() * 2 - 1) * st * Math.exp(-i / l * 6); }
    this.feuer = [band(kn, 'bandpass', 1300, 0.45, 0, 0, 1, 0), band(r, 'lowpass', 320, 0.7, 0, 0, 0.6)]; this.feuerHall = c.createGain(); this.feuerHall.gain.value = 0.25; this.feuer[0].g.connect(this.feuerHall).connect(this.hall);
    this.uhr = { balken: 6, scheit: 4, boee: 14, eule: 25 };
  }
  laut(an) { this.stumm = !an; }
  // Ort im Raum -> Lautstärke, Richtung und Hallanteil
  ziel(x, y, z, laut, hall = 0.7) { const c = this.ctx, l = this.hoerer ?? { x: 0, y: 1.7, z: -8, gier: 0 }, dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, y - l.y, dz), q = Math.cos(l.gier) * dx - Math.sin(l.gier) * dz, g = c.createGain(), p = c.createStereoPanner(), w = c.createGain(); g.gain.value = laut / (1 + d * 0.28); w.gain.value = laut * hall / (1 + d * 0.07); p.pan.value = Math.max(-0.9, Math.min(0.9, q / (d + 0.6))); const e = c.createGain(); e.connect(g).connect(p).connect(this.haupt); e.connect(w).connect(this.hall); return e; }
  stoss(zu, t, dauer, typ, f, q, laut, anstieg = 0.002) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rausch; b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + anstieg); g.gain.exponentialRampToValueAtTime(0.0002, t + dauer); s.connect(b).connect(g).connect(zu); s.start(t, this.z() * 6, dauer + 0.05); }
  klang(zu, t, f0, f1, dauer, laut, typ = 'sine', anstieg = 0.003) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = typ; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dauer); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + anstieg); g.gain.exponentialRampToValueAtTime(0.0002, t + dauer); o.connect(g).connect(zu); o.start(t); o.stop(t + dauer + 0.02); }
  knarren(zu, t, f, laenge, laut) { const z = this.z, auf = z() < 0.5 ? 1 : -1; let q = t; for (let i = 0; i < laenge; i++) { const a = Math.sin(Math.PI * (i + 1) / (laenge + 1)); this.stoss(zu, q, 0.03, 'bandpass', f * (1 + auf * i * 0.018 + z() * 0.06), 11, laut * a, 0.003); q += 0.016 + z() * 0.02 + (1 - a) * 0.012; } }
  // Dachstuhl arbeitet in der Nachtkälte
  balken() { const z = this.z, e = this.ziel((z() - 0.5) * 7, 6 + z() * 3, -1 - z() * 15, 5, 1.2), t = this.ctx.currentTime + 0.03; if (z() < 0.6) this.knarren(e, t, 200 + z() * 220, 8 + z() * 14 | 0, 1.2); else { this.klang(e, t, 140 + z() * 60, 85, 0.09, 0.7); this.stoss(e, t, 0.04, 'bandpass', 650 + z() * 500, 2, 0.6); } }
  // Ein Scheit platzt oder sackt zusammen
  scheit() { const f = feuerOrt(), z = this.z, e = this.ziel(f[0], f[1], f[2], 3.4, 0.5), t = this.ctx.currentTime + 0.02; this.stoss(e, t, 0.05, 'bandpass', 1500 + z() * 1500, 1.2, 1.0, 0.001); this.klang(e, t, 240 + z() * 80, 120, 0.06, 0.4); if (z() < 0.4) for (let i = 1; i < 5; i++) this.stoss(e, t + i * (0.05 + z() * 0.06), 0.03, 'highpass', 2500, 0.7, 0.35 / i, 0.001); }
  // Eine Bö drückt gegen die Fenster: das Bleiglas klappert leise
  boee() { const z = this.z, s = z() < 0.75 ? -1 : 1, e = this.ziel(s * 5.6, 2 + z() * 2, -5 - z() * 10, 3.4, 0.9); let t = this.ctx.currentTime + 0.03; this.stoss(e, t, 1.6, 'bandpass', 420 + z() * 200, 5, 0.5, 0.7); for (let i = 0, n = 3 + z() * 5 | 0; i < n; i++) { this.stoss(e, t + 0.5, 0.03, 'bandpass', 1500 + z() * 900, 4, 0.22 * Math.exp(-i * 0.3)); t += 0.06 + z() * 0.07; } }
  // Draußen ruft ein Waldkauz: drei weiche Töne, weit weg hinter der Mondseite
  eule() { const z = this.z, e = this.ziel(-14 - z() * 10, 6, -4 - z() * 14, 0.8, 0.35), f = 330 + z() * 40; let t = this.ctx.currentTime + 0.05; for (const [d, p, l] of [[0.42, 0, 1], [0.16, 0.62, 0.7], [0.16, 0.2, 0.7], [0.7, 0.2, 1]]) { t += p; this.klang(e, t, f * 1.04, f * 0.93, d, 0.5 * l, 'sine', 0.06); this.klang(e, t, f * 2.08, f * 1.86, d, 0.06 * l, 'sine', 0.06); t += d; } }
  schritt(grund, laut) {
    const z = this.z, e = this.ctx.createGain(), p = this.ctx.createStereoPanner(), w = this.ctx.createGain(), t = this.ctx.currentTime + 0.005; this.bein *= -1; p.pan.value = this.bein * 0.12; w.gain.value = grund === 'stein' ? 0.6 : 0.3; e.gain.value = laut * (grund === 'stein' ? 6.5 : 4); e.connect(p).connect(this.haupt); e.connect(w).connect(this.hall);
    if (grund === 'stein') { this.stoss(e, t, 0.06, 'lowpass', 380 + z() * 80, 1, 0.55); this.stoss(e, t, 0.03, 'bandpass', 2200 + z() * 700, 1.5, 0.2, 0.001); this.stoss(e, t + 0.045 + z() * 0.015, 0.09, 'bandpass', 3400, 0.7, 0.05, 0.01); this.klang(e, t, 95 + z() * 10, 60, 0.05, 0.3); }   // Ledersohle auf Steinplatten: dumpfer Tritt, heller Absatz, etwas Sand
    else { this.klang(e, t, 105 + z() * 12, 58, 0.085, 0.65); this.stoss(e, t, 0.045, 'bandpass', 620 + z() * 200, 1.2, 0.5); this.klang(e, t + 0.004, 185 + z() * 30, 150, 0.12, 0.16, 'triangle'); if (z() < 0.3) this.knarren(e, t + 0.03, 330 + z() * 330, 5 + z() * 9 | 0, 0.4 + z() * 0.3); }   // Dielen: hohl, manche knarrt
  }
  grund(l) { return l.z < -M.saal.laenge - M.wand ? 'dielen' : 'stein'; }
  bild(dt, l, laeuft) {   // jedes Bild
    if (!this.fertig) return; const c = this.ctx, t = c.currentTime, s = M.saal; this.hoerer = { x: l.x, y: l.y + 1.6, z: l.z, gier: l.gier }; this.haupt.gain.setTargetAtTime(this.stumm || !laeuft ? 0 : 0.85, t, 0.12); if (!laeuft) return;
    // Feuer: lauter und von der Seite, je näher man steht; in den Nebenräumen gedämpft
    const f = feuerOrt(), dx = f[0] - l.x, dz = f[2] - l.z, d = Math.hypot(dx, dz), q = Math.cos(l.gier) * dx - Math.sin(l.gier) * dz, imSaal = l.z < 0.5 && l.z > -s.laenge - 0.5 && Math.abs(l.x) < s.halb + 0.5 ? 1 : 0.35, pan = Math.max(-0.85, Math.min(0.85, q / (d + 1)));
    this.feuer[0].g.gain.setTargetAtTime(imSaal * 0.9 / (1 + d * d * 0.09), t, 0.15); this.feuer[1].g.gain.setTargetAtTime(imSaal * 0.5 / (1 + d * d * 0.2), t, 0.15); for (const k of this.feuer) k.p.pan.setTargetAtTime(pan, t, 0.1);
    // Wind: an den Langwänden und in der Kemenate am Fenster lauter
    const nah = 0.6 + 0.8 * Math.min(1, Math.abs(l.x) / s.halb) ** 2; for (const w of this.wind) w.g.gain.setTargetAtTime(w.laut * nah, t, 0.5);
    const takt = { balken: () => 12 + this.z() * 26, scheit: () => 3 + this.z() * 9, boee: () => 18 + this.z() * 30, eule: () => 40 + this.z() * 70 }; for (const n in takt) if ((this.uhr[n] -= dt) < 0) { this.uhr[n] += takt[n](); this[n](); }
    const v = Math.hypot(l.vx, l.vz), g = this.grund(l), weite = v > 3 ? 1.15 : 0.75; if (this.inLuft && l.amBoden) { this.schritt(g, 0.5); this.weg = l.weg; } this.inLuft = !l.amBoden; if (l.amBoden && l.weg - this.weg > weite) { this.weg = l.weg; this.schritt(g, l.auge < 1.3 ? 0.13 : v > 3 ? 0.42 : 0.27); }
  }
}
// Zum Prüfen: jedes Geräusch einzeln rechnen und Lautstärke messen
export async function tonProbe() {
  const aus = {}; for (const n of ['wind', 'feuer', 'balken', 'scheit', 'boee', 'eule', 'stein', 'dielen', 'alles']) {
    const c = new OfflineAudioContext(2, 44100 * (n === 'alles' ? 12 : 5), 44100), t = new Ton(c); t.start(); const stumm = l => { for (const w of l) w.g.gain.value = 0; };
    if (n !== 'wind' && n !== 'alles') for (const w of t.wind) w.g.disconnect(); if (n === 'feuer' || n === 'alles') { t.feuer[0].g.gain.value = 0.5; t.feuer[1].g.gain.value = 0.25; } else stumm(t.feuer);
    if (['stein', 'dielen'].includes(n)) t.schritt(n, 0.27); else if (['balken', 'scheit', 'boee', 'eule'].includes(n)) t[n]();
    if (n === 'alles') { for (const k of ['balken', 'scheit', 'boee']) t[k](); t.schritt('stein', 0.42); }
    const b = await c.startRendering(); let s = 0, q = 0, kaputt = 0; for (const v of b.getChannelData(0)) { s = Math.max(s, Math.abs(v)); q += v * v; if (!Number.isFinite(v)) kaputt++; } aus[n] = { spitze: +(20 * Math.log10(s + 1e-9)).toFixed(1), mittel: +(10 * Math.log10(q / b.length + 1e-12)).toFixed(1), kaputt };
  } return aus;
}
