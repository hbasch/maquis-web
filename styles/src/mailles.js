// Mailles allégées : les mêmes sommets, moins de triangles. L'écart avec la vraie maille reste sous un demi-pixel
// à la distance où l'on s'en sert (à un mètre, un pixel couvre à peu près un millimètre), donc rien ne change à l'écran.
import * as THREE from 'three'; import { MeshoptSimplifier as MS } from 'three/addons/libs/meshopt_simplifier.module.js';
export const pret = MS.ready;
// ce que l'on tolère de perdre, en plus de l'écart en mètres : de combien une normale, une ombre peinte ou une coordonnée d'image peut glisser
const TOL = { normal:[3, .22], aux:[3, .2], uv:[2, .03] };
const suite = g => { const a = g.index ? g.index.array : Uint32Array.from({ length:g.attributes.position.count }, (_, i) => i), r = g.userData.fin?.[0]; return Uint32Array.from(r ? a.subarray(r[0], r[0] + r[1]) : a); };
// les sommets confondus (mêmes valeurs partout dans ces attributs) n'en font plus qu'un : une maille dont chaque facette a ses propres sommets ne se réduirait pas
function soude(g, I, noms) { const l = noms.map(k => g.attributes[k]).filter(Boolean), n = l.reduce((s, a) => s + a.itemSize, 0), N = g.attributes.position.count, v = new Int32Array(N * n), vers = new Int32Array(N).fill(-1), T = 1 << Math.ceil(Math.log2(N * 2 + 2)), t = new Int32Array(T).fill(-1);
  let k = 0; for (const a of l) { for (let i = 0; i < N; i++) for (let j = 0; j < a.itemSize; j++) v[i * n + k + j] = Math.round(a.getComponent(i, j) * 2e4); k += a.itemSize; }
  for (let i = 0; i < I.length; i++) { const p = I[i]; if (vers[p] < 0) { let h = 0; for (let j = 0; j < n; j++) h = Math.imul(h ^ v[p * n + j], 16777619) ^ h >>> 13; for (h &= T - 1; ; h = h + 1 & T - 1) { const q = t[h]; if (q < 0) { t[h] = vers[p] = p; break; } let j = 0; while (j < n && v[q * n + j] === v[p * n + j]) j++; if (j === n) { vers[p] = q; break; } } } I[i] = vers[p]; } return I; }
const serre = (g, l) => new THREE.BufferAttribute(g.attributes.position.count > 65535 ? l : Uint16Array.from(l), 1);
/** Les triangles de g, réduits tant que la surface ne bouge pas de plus de err mètres. bord : le tour ne bouge pas. garde : ce que l'on surveille en plus. colle : les attributs qui doivent être égaux pour que deux sommets confondus n'en fassent qu'un. pres : vu de tout près, on est deux fois plus strict sur la lumière. */
export function reduire(g, err, { bord = false, garde = ['normal'], pres = false, colle = null } = {}) {
  let I = suite(g); const A = g.attributes; if (colle && I.length < A.position.count * 4) soude(g, I, colle); /* une vraie grille se sert six fois de chaque sommet */ const vers = new Int32Array(A.position.count).fill(-1), de = []; for (let i = 0; i < I.length; i++) { const v = I[i]; if (vers[v] < 0) { vers[v] = de.length; de.push(v); } I[i] = vers[v]; }   // seulement les sommets de ces triangles
  const lit = (noms, n) => { const f = new Float32Array(de.length * n); let k = 0; for (const [nom, t] of noms) { const a = A[nom]; for (let i = 0; i < de.length; i++) for (let j = 0; j < t; j++) f[i * n + k + j] = a.getComponent(de[i], j); k += t; } return f; };
  const p = lit([['position', 3]], 3), l = garde.filter(k => A[k]).map(k => [k, ...TOL[k]]), n = l.reduce((s, x) => s + x[1], 0), f = ['ErrorAbsolute', 'Prune']; if (bord) f.push('LockBorder');
  const e = MS.getScale(p, 3) || 1, r = n ? MS.simplifyWithAttributes(I, p, 3, lit(l, n), n, l.flatMap(([, t, tol]) => Array(t).fill(err / e / tol * (pres ? 2 : 1))), null, 0, err, f)[0] : MS.simplify(I, p, 3, 0, err, f)[0]; for (let i = 0; i < r.length; i++) r[i] = de[r[i]]; return r; }
/** La même maille avec moins de triangles : les sommets sont partagés avec l'originale. */
export function allegee(g, err, o) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(serre(g, reduire(g, err, o))); q.boundingBox = g.boundingBox; q.boundingSphere = g.boundingSphere; return q; }
/** Range plusieurs finesses à la suite dans une même maille. finesse(g, k) choisit ensuite laquelle on dessine (0 : l'originale). */
export function finesses(g, errs, o) { if (g.userData.fin) return g; const l = [suite(g), ...errs.map(e => reduire(g, e, o))], I = new Uint32Array(l.reduce((s, a) => s + a.length, 0)), r = []; let k = 0; for (const a of l) { I.set(a, k); r.push([k, a.length]); k += a.length; } g.setIndex(serre(g, I)); g.userData.fin = r; finesse(g, 0); return g; }
export function finesse(g, k) { const r = g.userData.fin; if (r) g.setDrawRange(...r[Math.min(k, r.length - 1)]); }
export const nombre = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
/** Sa surface, en unités de la maille au carré. */
export function aire(g) { const I = suite(g), P = g.attributes.position; let s = 0; for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], x = P.getX(a), y = P.getY(a), z = P.getZ(a), u = P.getX(b) - x, v = P.getY(b) - y, w = P.getZ(b) - z, p = P.getX(c) - x, q = P.getY(c) - y, r = P.getZ(c) - z; s += Math.hypot(v * r - w * q, w * p - u * r, u * q - v * p) / 2; } return s; }
// dans la carte des ombres, un point couvre 12 mm : la même chose, vue par le soleil ou par une flamme, avec dix fois moins de triangles
const OMBRE = .006, OBJET = 400, minces = new WeakMap(), jumelles = new WeakMap();
/** Ce qu'on dessine à la place de o dans les ombres. neuve : a-t-on le temps d'en faire une maintenant ? */
export function jumelle(o, neuve = true) { const g = o.geometry; if (jumelle.non || o.isSkinnedMesh || o.isInstancedMesh || o.morphTargetInfluences || g.drawRange.count !== Infinity || g.attributes.position.usage !== THREE.StaticDrawUsage || nombre(g) < OBJET) return o;
  let q = minces.get(g), j = jumelles.get(o); if (!q) { if (!neuve) return o; jumelle.faites++; q = allegee(g, OMBRE / o.matrixWorld.getMaxScaleOnAxis(), { garde:[], colle:['position'] }); if (nombre(q) > .8 * nombre(g) || aire(q) < .8 * aire(g)) q = g; else g.addEventListener('dispose', () => { q.dispose(); minces.delete(g); }); minces.set(g, q); }
  if (q === g || q.attributes.position !== g.attributes.position) return o; if (!j) { j = new THREE.Mesh(); j.matrixAutoUpdate = j.matrixWorldAutoUpdate = false; j.matrixWorld = o.matrixWorld; jumelles.set(o, j); } j.geometry = q; j.material = o.material; j.layers.mask = o.layers.mask; j.frustumCulled = o.frustumCulled; return j; }
jumelle.faites = 0;
