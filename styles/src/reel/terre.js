// La terre qu'on retourne : le trou de la charge, ce qu'on en tire, ce qui la recouvre, puis le cratère. Une vraie terre à mottes relevée en photos (Poly Haven, brown_mud_dry, CC0 ; blender/reel/terres.py).
// Le relief du relevé est dans l'opacité de l'image. Là où la couche s'amincit (aux.y, de 1 à 0), il n'en reste que les mottes les plus hautes : la terre finit en miettes sur la neige, sans bord.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { P, D, N } from './matieres.js'; import { reduire } from '../mailles.js'; import { releves } from './roc.js';
const PI = Math.PI, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
/** Des mottes serrées les unes contre les autres : une bosse par case, plus ou moins haute. t : leur taille, en mètres. */
const mottes = (x, z, t) => { x /= t; z /= t; const i = Math.floor(x), j = Math.floor(z); let m = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const X = i + a, Z = j + b, k = .45 + .55 * h2(X + 3, Z), d = ((x - X - h2(X, Z)) ** 2 + (z - Z - h2(X, Z + 9)) ** 2) / (k * k * .62); if (d < 1) m = Math.max(m, k * Math.sqrt(1 - d)); } return m; };
/** Le grain de la terre remuée : de grosses mottes, et de plus petites entre elles. */
const grain = (x, z) => .034 * mottes(x + 4, z, .115) + .016 * mottes(x, z + 7, .052) + .010 * (vn(x * 9, z * 9) - .5);
const TUILE = .95, memo = {};   // l'image couvre quatre-vingt-quinze centimètres
// Au cœur, rien ne laisse voir dessous ; ailleurs, une motte est là ou n'y est pas, avec un bord d'un point.
const MIETTES = 'float he=diffuseColor.a, ep=vAux.y; ep+=.34*(fb(vWp.xz*4.6)-.5)*smoothstep(.0,.25,ep)*(1.-smoothstep(.70,1.,ep)); float se=he-1.+ep*1.04; diffuseColor.a=vAux.y>.98?2.:.5+clamp(se/(fwidth(se)+1e-4)+.5,0.,1.);';
const faire = (nom, color, o = {}) => memo[nom] ||= (() => { const m = P(new THREE.MeshStandardMaterial({ map:D('terre'), normalMap:N('terre'), roughness:.96, alphaTest:.5, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2, ...o }), { neige:0, color:MIETTES + color }); m.alphaToCoverage = true; m.normalScale.set(1.15, 1.15); m.name = nom; return m; })();
/** aux : l'ombre du creux, l'épaisseur de la couche, la suie. */
export const terre = () => faire('terre', 'diffuseColor.rgb*=vec3(1.16,1.0,.80)*mix(.50,1.12,he)*(.72+.56*fb(vWp.xz*2.1+vWp.y*3.))*(1.-.72*vAux.z);');
/** La même, sèche, de la couleur du sol battu : au pied des murs. */
export const terreSeche = () => faire('terreSeche', 'diffuseColor.rgb*=vec3(1.80,1.64,1.34)*mix(.50,1.12,he)*(.72+.56*fb(vWp.xz*2.1+vWp.y*3.));');
/** De la neige jetée par-dessus à la pelle : la même matière en miettes, blanche, un peu salie. */
export const neigeJetee = () => faire('neigeJetee', 'float sale=smoothstep(.50,.24,he*.55+.45*fb(vWp.xz*9.+vWp.y*7.+3.)); diffuseColor.rgb=mix(blanc(vWp)*mix(.70,1.,smoothstep(.0,.6,he))*mix(vec3(1.),vec3(.82,.77,.70),.5*smoothstep(.62,.32,fb(vWp.xz*7.+3.))),diffuseColor.rgb*vec3(1.16,1.0,.80),sale*.85*vAux.z); gNei=.85*(1.-sale*vAux.z);', { roughness:.8 });

/**
 * Une nappe en rond. bord(a) : le rayon du trou, de (R) à (f) ; fond et mur : les anneaux du dedans, de 0 à 1 ; dehors : ceux d'après, de 0 à 1, jusqu'au rayon R. Sans trou, tout est dehors.
 * f(x, z, r, a) rend [hauteur au-dessus de la neige, épaisseur 0 à 1, ombre 0 à 1, suie] ; sol : la neige autour. L'image est posée à plat sur le fond et dehors, enroulée sur les parois : rien ne s'étire.
 * Rend deux mailles sur les mêmes sommets : le cœur, qui porte une ombre, et les miettes autour, qui n'en portent pas.
 */
export function nappe({ bord = () => 0, fond = [], mur = [], dehors, R }, na, f, sol, mat, [cx, cz] = [0, 0]) {
  const S = [...fond, ...mur], nr = S.length + dehors.length, n = nr * na, p = new Float32Array(n * 3), A = new Float32Array(n * 3), I = [];
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = i / na * 2 * PI, B = bord(a), r = j < S.length ? S[j] * B : B + dehors[j - S.length] * (R - B), x = Math.cos(a) * r, z = Math.sin(a) * r, [y, ep, ao, su] = f(x, z, r, a), k = (j * na + i) * 3; p.set([cx + x, y + sol(cx + x, cz + z), cz + z], k); A.set([ao, ep, su], k); }
  for (let j = 0; j < nr - 1; j++) for (let i = 0; i < na; i++) { const q = j * na + i, w = j * na + (i + 1) % na; I.push(q, w, q + na, w, w + na, q + na); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal.array;
  // trois morceaux aux coutures doublées : le fond, la paroi, le dehors
  const V = { position:[], normal:[], aux:[], uv:[] }, c = [], b = [], pose = (j0, j1, enroule) => { const o = V.uv.length / 2, m = na + 1, L = new Float32Array(m); for (let j = j0; j <= j1; j++) for (let i = 0; i < m; i++) { const k = (j * na + i % na) * 3; V.position.push(p[k], p[k + 1], p[k + 2]); V.normal.push(N[k], N[k + 1], N[k + 2]); V.aux.push(A[k], A[k + 1], A[k + 2]); if (j > j0) L[i] += Math.hypot(p[k] - p[k - na * 3], p[k + 1] - p[k + 1 - na * 3], p[k + 2] - p[k + 2 - na * 3]); if (enroule) V.uv.push(i / na * Math.max(1, Math.round(2 * PI * bord(0) / TUILE)), L[i] / TUILE); else V.uv.push(p[k] / TUILE, p[k + 2] / TUILE); }
    for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < na; i++) { const q = o + j * m + i, e = [q, q + 1, q + m, q + 1, q + 1 + m, q + m], t = e.map(k => V.aux[k * 3 + 1]), lo = Math.min(...t); if (Math.max(...t) > .004) (lo > .985 ? c : b).push(...e); } };
  const F = fond.length, M = S.length; if (F > 1) pose(0, F - 1); if (mur.length) pose(F - 1, M - 1, true); pose(Math.max(0, M - 1), nr - 1);
  const G = new THREE.BufferGeometry(); for (const k in V) G.setAttribute(k, new THREE.Float32BufferAttribute(V[k], k === 'uv' ? 2 : 3));
  return [[c, true], [b, false]].filter(([l]) => l.length).map(([l, ombre]) => { const q = new THREE.BufferGeometry(); for (const k in G.attributes) q.setAttribute(k, G.attributes[k]); q.setIndex(l); const m = new THREE.Mesh(q, mat); m.userData.appui = 0; /* une terre étalée n'est pas une caisse posée : la tache d'appui (appui.js) en faisait un carré bleu dans la neige */ m.castShadow = ombre; m.receiveShadow = true; if (ombre) m.layers.enable(1); else m.renderOrder = 3; return m; });
}
/** n rayons de a à b, plus serrés au début quand k > 1. */
export const rayons = (a, b, n, k = 1) => Array.from({ length:n }, (_, i) => a + (b - a) * (i / (n - 1)) ** k);

/** Les formes d'une motte : les vrais rochers du jeu, à trente centimètres comme à trois, avec une centaine de triangles ; les plus petites, un caillou à vingt faces. */
let FORMES = null;
const formes = () => FORMES ||= [...releves().map(g => { const q = g.clone(), I = (q.computeBoundingBox(), q.boundingBox), c = I.getCenter(new THREE.Vector3()), t = I.getSize(new THREE.Vector3()), k = 1 / Math.max(t.x, t.y, t.z); q.translate(-c.x, -c.y, -c.z).scale(k, k * 1.15, k); return seche(q, reduire(q, .022, { garde:[] })); }), ...[1, 2, 3].map(i => { const g = new THREE.IcosahedronGeometry(.5, 0), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), q = 1 + .34 * Math.sin(x * 7 + i * 2) * Math.cos(z * 6 + i) + .22 * Math.sin(y * 9 + i * 3); p.setXYZ(k, x * q, y * q * .8, z * q); } g.computeVertexNormals(); return g; })];
/** Seulement les triangles gardés, chacun avec ses propres sommets, et des normales adoucies entre voisins. */
function seche(g, I) { const P = g.attributes.position, m = new Map(), p = [], J = []; for (const i of I) { if (!m.has(i)) { m.set(i, p.length / 3); p.push(P.getX(i), P.getY(i), P.getZ(i)); } J.push(m.get(i)); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(J); q.computeVertexNormals(); return q.toNonIndexed(); }
/** Une motte de la taille t, posée en (x, y, z), un peu enfoncée. grosse : une vraie forme de rocher ; sale : pour la neige, ce qu'elle a pris de terre. */
export function motte(x, y, z, t, grosse, al, sale = 0) { const F = formes(), g = (grosse ? F[al() * 4 | 0] : F[4 + (al() * 3 | 0)]).clone(), n = g.attributes.position.count, A = new Float32Array(n * 3), U = new Float32Array(n * 2), M = new THREE.Matrix4().compose(new THREE.Vector3(x, y + t * .16, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(al() * 6, al() * 6, al() * 6)), new THREE.Vector3(t, t * (.62 + .3 * al()), t)); g.deleteAttribute('uv'); g.deleteAttribute('aux'); g.applyMatrix4(M);
  const p = g.attributes.position, o = al() * 7; for (let i = 0; i < n; i++) { const h = (p.getY(i) - y) / t; A.set([.55 + .45 * ss(-.1, .5, h), 1, sale], i * 3); U.set([(p.getX(i) + p.getY(i) * .5) / TUILE + o, (p.getZ(i) + p.getY(i) * .7) / TUILE + o], i * 2); } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('aux', new THREE.BufferAttribute(A, 3)); return g; }
export function amas(l, mat) { const m = new THREE.Mesh(mergeGeometries(l), mat); m.userData.appui = 0; m.castShadow = m.receiveShadow = true; m.layers.enable(1); return m; }
/** Une couche qui monte et s'étale à mesure qu'on y met de la terre : rend regle(k), de 0 (rien) à 1. dessous(x, z, y) : où serait ce point s'il n'y avait rien. */
export function montante(l, dessous) {
  const vus = new Set(), A = l.map(m => m.geometry.attributes).filter(a => !vus.has(a.position) && vus.add(a.position)).map(({ position:p, aux }) => { p.setUsage(THREE.DynamicDrawUsage); aux.setUsage(THREE.DynamicDrawUsage); const n = p.count; return { p, aux, n, y:Float32Array.from({ length:n }, (_, i) => p.getY(i)), b:Float32Array.from({ length:n }, (_, i) => dessous(p.getX(i), p.getZ(i), p.getY(i))), e:Float32Array.from({ length:n }, (_, i) => aux.getY(i)) }; }); let K = 1;
  return k => { k = Math.round(k * 16) / 16; if (k === K) return; K = k; const q = ss(0, .55, k); for (const { p, aux, n, y, b, e } of A) { for (let i = 0; i < n; i++) { p.array[i * 3 + 1] = b[i] + (y[i] - b[i]) * k; aux.array[i * 3 + 1] = e[i] * q; } p.needsUpdate = aux.needsUpdate = true; } }; }
export const bruits = { ss, vn, mottes, grain };
