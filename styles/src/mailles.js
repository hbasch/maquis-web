// Mailles allégées : les mêmes sommets, moins de triangles. L'écart avec la vraie maille reste sous un demi-pixel
// à la distance où l'on s'en sert (à un mètre, un pixel couvre à peu près un millimètre), donc rien ne change à l'écran.
import * as THREE from 'three'; import { MeshoptSimplifier as MS } from 'three/addons/libs/meshopt_simplifier.module.js';
export const pret = MS.ready;
// ce que l'on tolère de perdre, en plus de l'écart en mètres : de combien une normale, une ombre peinte ou une coordonnée d'image peut glisser
const TOL = { normal:[3, .22], aux:[3, .2], uv:[2, .03] };
const suite = g => { const a = g.index ? g.index.array : Uint32Array.from({ length:g.attributes.position.count }, (_, i) => i), r = g.userData.fin?.[0]; return Uint32Array.from(r ? a.subarray(r[0], r[0] + r[1]) : a); };
const serre = (g, l) => new THREE.BufferAttribute(g.attributes.position.count > 65535 ? l : Uint16Array.from(l), 1);
/** Les triangles de g, réduits tant que la surface ne bouge pas de plus de err mètres. bord : le tour ne bouge pas. garde : ce que l'on surveille en plus. pres : vu de tout près, on est deux fois plus strict sur la lumière. */
export function reduire(g, err, { bord = false, garde = ['normal'], pres = false } = {}) {
  const I = suite(g), A = g.attributes, vers = new Int32Array(A.position.count).fill(-1), de = []; for (let i = 0; i < I.length; i++) { const v = I[i]; if (vers[v] < 0) { vers[v] = de.length; de.push(v); } I[i] = vers[v]; }   // seulement les sommets de ces triangles
  const lit = (noms, n) => { const f = new Float32Array(de.length * n); let k = 0; for (const [nom, t] of noms) { const a = A[nom]; for (let i = 0; i < de.length; i++) for (let j = 0; j < t; j++) f[i * n + k + j] = a.getComponent(de[i], j); k += t; } return f; };
  const p = lit([['position', 3]], 3), l = garde.filter(k => A[k]).map(k => [k, ...TOL[k]]), n = l.reduce((s, x) => s + x[1], 0), f = ['ErrorAbsolute', 'Prune']; if (bord) f.push('LockBorder');
  const e = MS.getScale(p, 3) || 1, r = n ? MS.simplifyWithAttributes(I, p, 3, lit(l, n), n, l.flatMap(([, t, tol]) => Array(t).fill(err / e / tol * (pres ? 2 : 1))), null, 0, err, f)[0] : MS.simplify(I, p, 3, 0, err, f)[0]; for (let i = 0; i < r.length; i++) r[i] = de[r[i]]; return r; }
/** La même maille avec moins de triangles : les sommets sont partagés avec l'originale. */
export function allegee(g, err, o) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(serre(g, reduire(g, err, o))); q.boundingBox = g.boundingBox; q.boundingSphere = g.boundingSphere; return q; }
/** Range plusieurs finesses à la suite dans une même maille. finesse(g, k) choisit ensuite laquelle on dessine (0 : l'originale). */
export function finesses(g, errs, o) { if (g.userData.fin) return g; const l = [suite(g), ...errs.map(e => reduire(g, e, o))], I = new Uint32Array(l.reduce((s, a) => s + a.length, 0)), r = []; let k = 0; for (const a of l) { I.set(a, k); r.push([k, a.length]); k += a.length; } g.setIndex(serre(g, I)); g.userData.fin = r; finesse(g, 0); return g; }
export function finesse(g, k) { const r = g.userData.fin; if (r) g.setDrawRange(...r[Math.min(k, r.length - 1)]); }
