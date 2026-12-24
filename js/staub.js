// Staubkörner in der Luft: nur dort sichtbar, wo Mondschein oder Feuerlicht hinkommt (gleiche Schatten wie der Saal). Vom Bahnhof übernommen.
import * as THREE from 'three';
import { vec3, vec4, attribute, uv, time, sin, fract, length, smoothstep, cameraPosition, cameraWorldMatrix, positionLocal, positionWorld, transformNormalToView } from 'three/tsl';
import { zumMond } from './licht.js';

export function staubAnlegen(szene) {
  const zahl = 3200, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), a = new Float32Array(zahl * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('korn', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = zahl;
  const m = new THREE.MeshLambertNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), k = attribute('korn', 'vec4'), raum = vec3(10, 6, 10);
  const zug = vec3(sin(time.mul(0.21).add(k.w.mul(40))).mul(0.25).add(time.mul(0.012)), sin(time.mul(0.17).add(k.x.mul(50))).mul(0.2).sub(time.mul(0.008)), sin(time.mul(0.19).add(k.y.mul(60))).mul(0.25));
  const mitte = fract(k.xyz.add(zug.sub(cameraPosition).div(raum))).sub(0.5).mul(raum).add(cameraPosition), gr = k.w.mul(k.w).mul(0.007).add(0.003);
  m.positionNode = mitte.add(cameraWorldMatrix.mul(vec4(positionLocal.xy, 0, 0)).xyz.mul(gr));
  const c = uv().sub(0.5), nah = length(positionWorld.sub(cameraPosition)); m.colorNode = vec3(0.9, 0.88, 0.85); m.opacityNode = smoothstep(0.5, 0.1, length(c)).mul(0.5).mul(smoothstep(0.35, 1.0, nah)).mul(smoothstep(5.0, 3.2, nah)); m.normalNode = transformNormalToView(vec3(...zumMond.toArray()));
  const n = new THREE.Mesh(g, m); n.frustumCulled = false; n.receiveShadow = true; n.castShadow = false; n.name = 'staub'; szene.add(n); return n;
}
