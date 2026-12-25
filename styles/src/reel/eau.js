// L'eau d'un seau qu'on vide : une nappe au bord du seau, qui se resserre en tombant et se déchire avant la braise.
import * as THREE from 'three';
import { P } from './matieres.js';
const NS = 18, NR = 10, G = 9.8, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** haut(x, z) : la hauteur de la neige. Rend { coule(p, v, dt), pas(dt), pied } : p, v = d'où elle part et à quelle vitesse ; pied : où elle tombe, une fois qu'elle y est. */
export function eau(sc, haut) {
  const n = (NS + 1) * NR, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ix = [], uT = { value:0 };
  for (let i = 0; i < NS; i++) for (let k = 0; k < NR; k++) { const a = i * NR + k, b = i * NR + (k + 1) % NR; ix.push(a, a + NR, b, b, a + NR, b + NR); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setIndex(ix);
  const m = P(new THREE.MeshStandardMaterial({ color:'#ffffff', roughness:.07, transparent:true, opacity:.80, depthWrite:false, side:THREE.DoubleSide }), { neige:0, uniforms:{ uEau:uT }, head:'uniform float uEau;', color:'{ float f=fb(vec2(vWp.x*34.+vWp.z*41.,vWp.y*7.+uEau*17.)), e=smoothstep(.50,.78,f); diffuseColor.rgb=mix(vec3(.030,.038,.042),vec3(.26,.28,.29),e); diffuseColor.a*=mix(.42,.95,e)*smoothstep(.16,.34,f); }' });
  const o = new THREE.Mesh(g, m); o.name = 'jet_eau'; o.visible = o.castShadow = false; o.frustumCulled = false; sc.add(o);
  const p0 = V(), v0 = V(), c = V(), t = V(), l = V(), u = V(); let age = 0, fin = 0, vu = 0;
  const dessine = () => {
    const y1 = haut(p0.x + v0.x * .35, p0.z + v0.z * .35) + .14, T = (v0.y + Math.sqrt(v0.y * v0.y + 2 * G * Math.max(.05, p0.y - y1))) / G, s0 = Math.min(1, fin / T), s1 = Math.min(1, age / T); jet.pied = s1 >= 1 && !fin ? [p0.x + v0.x * T, y1, p0.z + v0.z * T] : null;
    if (s0 >= 1) { age = fin = 0; o.visible = false; return; } o.visible = true; uT.value = age + fin; l.set(v0.z, 0, -v0.x); if (l.lengthSq() < 1e-6) l.set(1, 0, 0); l.normalize();
    for (let i = 0; i <= NS; i++) {
      const s = s0 + (s1 - s0) * i / NS, q = s * T, ne = age + fin - q, e = Math.min(1, fin ? .15 + i / 3 : 1, s1 < 1 ? (NS - i) / 4 : 1), w = (.088 - .044 * s) * e, h = (.012 + .024 * s) * e;
      c.copy(p0).addScaledVector(v0, q); c.y -= G / 2 * q * q; t.copy(v0); t.y -= G * q; t.normalize(); u.crossVectors(l, t);
      for (let k = 0; k < NR; k++) {
        const a = k / NR * 6.2832, r = 1 + (.10 + .16 * s) * Math.sin(3 * a + ne * 41) + (.08 + .14 * s) * Math.sin(2 * a - ne * 67 + 1.3), x = Math.cos(a), y = Math.sin(a), j = (i * NR + k) * 3, X = x * w * r + .012 * s * Math.sin(ne * 53), Y = y * h * r + .010 * s * Math.sin(ne * 37 + 2); // chaque ride descend avec l'eau qui la porte
        pos[j] = c.x + l.x * X + u.x * Y; pos[j + 1] = c.y + l.y * X + u.y * Y; pos[j + 2] = c.z + l.z * X + u.z * Y; const A = x * h, B = y * w, d = Math.hypot(A, B) || 1; nor[j] = (l.x * A + u.x * B) / d; nor[j + 1] = (l.y * A + u.y * B) / d; nor[j + 2] = (l.z * A + u.z * B) / d;
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  const jet = { pied:null, coule(p, v, dt) { p0.fromArray(p); v0.fromArray(v); age += dt; fin = 0; vu = 2; dessine(); }, pas(dt) { if (age > 0 && --vu < 0) { fin += dt; dessine(); } } };
  return jet;
}
