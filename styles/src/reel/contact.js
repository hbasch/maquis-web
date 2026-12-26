// Ce qui touche la neige, vu de dessus : une carte faite au chargement avec les vraies formes des objets posés dans le camp.
// La neige remonte un peu contre eux, et le ciel n'éclaire plus à leur pied. Sans elle, tonneaux, caisses et bûches ont l'air posés sur une nappe.
import * as THREE from 'three';
const N = 1024, L = 22, X0 = -11, Z0 = -10, PAS = L / N;   // 22 m de côté autour du camp : 2,1 cm par point
let tapis = null;   // ce que la neige gagne en hauteur contre les objets, de 0 à 1
export const CONTACT = { uCo:{ value:new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat) } }; CONTACT.uCo.value.needsUpdate = true;
const borne = (v, a, b) => v < a ? a : v > b ? b : v;
/** Trois moyennes glissantes de suite, dans les deux sens : presque un flou gaussien, en quelques millisecondes. */
function flou(src, r) { let a = src, b = new Float32Array(N * N); const w = 1 / (2 * r + 1); for (let k = 0; k < 3; k++) for (const [pas, saut] of [[1, N], [N, 1]]) { for (let j = 0; j < N; j++) { const o = j * saut; let s = 0; for (let i = -r; i <= r; i++) s += a[o + borne(i, 0, N - 1) * pas]; for (let i = 0; i < N; i++) { b[o + i * pas] = s * w; s += a[o + Math.min(N - 1, i + r + 1) * pas] - a[o + Math.max(0, i - r) * pas]; } } if (a === src) a = new Float32Array(N * N); [a, b] = [b, a]; } return a; }
let C, Hm, sol0, G; const h = (x, z) => { const i = borne(Math.round((x - X0) * 10), 0, 220), j = borne(Math.round((z - Z0) * 10), 0, 220), k = j * 221 + i; return Number.isNaN(G[k]) ? G[k] = sol0(X0 + i / 10, Z0 + j / 10) : G[k]; };
const pose = (x, y, z) => { const i = (x - X0) / PAS | 0, j = (z - Z0) / PAS | 0; if (i < 0 || j < 0 || i >= N || j >= N) return; const e = y - h(x, z), w = e < -.4 ? 0 : e < .025 ? 1 : 1 - (e - .025) / .15, k = j * N + i; if (w > C[k]) C[k] = w; if (e > Hm[k]) Hm[k] = e; };
/** Marque dans la carte ce qu'une maille a près du sol : des points serrés sur chaque triangle, chacun pesé par sa hauteur au-dessus de la neige. */
function empreinte(o) {
  const B = new THREE.Box3(), W = new THREE.Matrix4(), v = new THREE.Vector3(), g = o.geometry, p = g.attributes.position, ix = g.index?.array; if (!g.boundingBox) g.computeBoundingBox(); const n = ix ? ix.length : p.count, P = new Float32Array(p.count * 3);
  for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) { if (o.isInstancedMesh) { o.getMatrixAt(q, W); W.premultiply(o.matrixWorld); } else W.copy(o.matrixWorld); B.copy(g.boundingBox).applyMatrix4(W); if (B.max.x < X0 || B.min.x > X0 + L || B.max.z < Z0 || B.min.z > Z0 + L) continue;
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(W).toArray(P, i * 3);
    for (let t = 0; t < n; t += 3) { let a = (ix ? ix[t] : t) * 3, b = (ix ? ix[t + 1] : t + 1) * 3, c = (ix ? ix[t + 2] : t + 2) * 3; const ax = P[a], az = P[a + 2]; if (ax < X0 - 1 || az < Z0 - 1 || ax > X0 + L + 1 || az > Z0 + L + 1) continue; const s = h(ax, az); if (Math.min(P[a + 1], P[b + 1], P[c + 1]) > s + .5 || Math.max(P[a + 1], P[b + 1], P[c + 1]) < s - .7) continue;
      const d = (u, w) => Math.hypot(P[u] - P[w], P[u + 1] - P[w + 1], P[u + 2] - P[w + 2]), ab = d(a, b), bc = d(b, c), ca = d(c, a); if (bc >= ab && bc >= ca) [a, b, c] = [b, c, a]; else if (ca >= ab) [a, b, c] = [c, a, b];   // le plus grand côté d'abord : le moins de points possible
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2], l = Math.hypot(ux, uy, uz) || 1e-6, ha = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / l, nv = Math.max(1, Math.ceil(ha / PAS)), nu = Math.max(1, Math.ceil(l / PAS)); if (nu * nv > 4e5) continue;
      for (let j = 0; j <= nv; j++) { const f = j / nv, m = Math.max(1, Math.ceil(nu * (1 - f))); for (let i = 0; i <= m; i++) { const e = i / m * (1 - f); pose(P[a] + ux * e + wx * f, P[a + 1] + uy * e + wy * f, P[a + 2] + uz * e + wz * f); } } } }
}
function ombrer() { const fin = flou(C, 1), pres = flou(C, 4), large = flou(C, 11), d = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) d[k] = 255 * borne(1 - (1 - .50 * fin[k]) * (1 - .62 * pres[k]) * (1 - .60 * large[k]), 0, 1);
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; CONTACT.uCo.value.dispose(); CONTACT.uCo.value = t; }
/** objets : les mailles posées dans le camp ; sol(x, z) : la hauteur de la neige sans eux ; troncs : [x, z, rayon] ; suite : contactsEnPlus viendra, et fera l'ombre de tout d'un coup. */
export function contacts(objets, sol, troncs, suite) { C = new Float32Array(N * N); Hm = new Float32Array(N * N); G = new Float32Array(221 * 221).fill(NaN); sol0 = sol; objets.forEach(empreinte); { const haut = Float32Array.from(C, (c, k) => c * Math.min(1, Hm[k] / .32)); tapis = flou(haut, 5); } /* une bûche de dix centimètres n'arrête pas autant de neige qu'un tonneau */ // les troncs, eux, gardent leur creux (voir sol.js) : ils ne comptent que pour l'ombre
  for (const [x, z, r] of troncs) for (let j = Math.floor((z - r - Z0) / PAS); j <= (z + r - Z0) / PAS; j++) for (let i = Math.floor((x - r - X0) / PAS); i <= (x + r - X0) / PAS; i++) if (i >= 0 && j >= 0 && i < N && j < N && Math.hypot(X0 + i * PAS - x, Z0 + j * PAS - z) < r) C[j * N + i] = 1;
  if (!suite) ombrer(); }
/** Ce que le jeu pose ensuite et qui ne bouge plus : l'ombre seule, sans changer la hauteur de la neige. */
export function contactsEnPlus(groupes) { for (const g of groupes) g?.traverse(o => { if (o.isMesh) empreinte(o); }); ombrer(); C = Hm = G = null; }
/** De 0 (rien) à 1 (sous un objet) : la neige s'est amassée au bord. */
export function amas(x, z) { if (!tapis) return 0; const i = (x - X0) / PAS - .5, j = (z - Z0) / PAS - .5; if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0; const a = i | 0, b = j | 0, u = i - a, v = j - b, k = b * N + a; return (tapis[k] * (1 - u) + tapis[k + 1] * u) * (1 - v) + (tapis[k + N] * (1 - u) + tapis[k + N + 1] * u) * v; }
export const LIRECONTACT = `{ vec2 u=(vWp.xz-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/${L.toFixed(1)}; vec4 g=vec4(gx,gy)/${L.toFixed(1)}; if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){ float o=textureGrad(uCo,u,g.xy,g.zw).r; diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.38,.46),o); } }`;
