// Les gros blocs du sentier et de la route : quatre vrais rochers relevés en photos (blender/reel/rocs.py), aux couleurs du calcaire du Vercors, celui du talus de la Baraque Feuilles et des Carteaux (photos de 1943).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { octets } from '../octets.js'; import glb from '../../assets/reel/rocs.glb?inline'; import { mat } from './matieres.js';
let R; export const rocsPrets = async () => { if (R) return; const l = []; (await new Promise((r, j) => new GLTFLoader().parse(octets(glb), '', r, j))).scene.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); const t = o.geometry.boundingBox.getSize(new THREE.Vector3()); l.push({ nom:o.name, g:o.geometry, t, hors:t.y * (1 - PIED[o.name]) }); } }); R = l.sort((a, b) => a.nom < b.nom ? -1 : 1); };
/** Les quatre relevés, tels quels. */
export const releves = () => R.map(r => r.g);
const COTES = 14, PIED = { roc3:.06, roc4:.06, roc5:.36, roc6:.28 };   // ce qui doit rester sous terre : plus haut, le bloc a sa vraie largeur ; plus bas, il se resserre et aurait l'air d'un œuf posé debout
const h1 = x => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Le relevé qui se déforme le moins pour tenir dans la place : [largeur, hauteur au-dessus du sol, profondeur] ; le pied s'enfonce de ce qui dépasse, et toujours d'une bonne main : le terrain penche. */
function choix(l, H, p, graine) {
  let m = null; for (const [i, r] of R.entries()) for (const q of [0, 1]) { const [w, d] = q ? [r.t.z, r.t.x] : [r.t.x, r.t.z], u = l / w, v = p / d, s = Math.sqrt(u * v), h = Math.max(1, H / (r.hors * s), (H + .13 + .04 * l) / (r.t.y * s)), cout = Math.abs(Math.log(u / v)) + 1.2 * Math.log(h) + .35 * Math.max(0, Math.log(r.hors * s / H)) + .25 * h1(graine + i * 7.7 + q) + .40 * (r.pris || 0); if (!m || cout < m.cout) m = { cout, r, q, s, h }; }
  m.r.pris = (m.r.pris || 0) + 1; return m;   // chacun son tour : on ne reconnaît pas le même bloc partout
}
/** Pose un bloc en p = [x, z] ; haut(x, z) : la surface. t = [demi-largeur, hauteur au-dessus du sol, demi-profondeur]. */
export function roc(haut, p, [a, H, c], ry = p[0]) {
  const { r, q, s, h } = choix(a * 1.75, H, c * 1.75, p[0] * 3.1 + p[1]), y = haut(p[0], p[1]), si = Math.sin(ry), co = Math.cos(ry), r0 = new Float32Array(COTES); let g, P, E;
  for (let k = 1, i = 0; i < 2; i++) {   // k : resserré quand un bout dépasserait de ce qui arrête le joueur
    g = r.g.clone().scale(s * k, s * h, s * k).rotateY(q * Math.PI / 2 + (h1(p[1]) > .5 ? Math.PI : 0)).translate(0, H - r.t.y * s * h, 0); P = g.attributes.position; E = Float32Array.from({ length:P.count }, (_, i) => y + P.getY(i) - haut(p[0] + co * P.getX(i) + si * P.getZ(i), p[1] - si * P.getX(i) + co * P.getZ(i)));
    // là où il sort de terre : la ligne où la surface le coupe
    r0.fill(0); const I = g.index.array; for (let t = 0; t < I.length; t++) { const i = I[t], j = I[t % 3 === 2 ? t - 2 : t + 1]; if (E[i] > 0 === E[j] > 0) continue; const f = E[i] / (E[i] - E[j]), x = P.getX(i) + f * (P.getX(j) - P.getX(i)), z = P.getZ(i) + f * (P.getZ(j) - P.getZ(i)), k = Math.floor((Math.atan2(z, x) / 2 / Math.PI + 1) * COTES) % COTES; r0[k] = Math.max(r0[k], Math.hypot(x, z)); }
    const l = Math.max(...r0); if (l <= a * .95) break; k = a * .95 / l; }
  const A = new Float32Array(P.count * 3), m = new THREE.Mesh(g, mat(r.nom)); E.forEach((e, i) => A.set([1, .5, Math.max(0, Math.min(1, 1 - e / .30))], i * 3)); g.setAttribute('aux', new THREE.BufferAttribute(A, 3));   // le pied, sali de terre
  m.castShadow = m.receiveShadow = true; m.position.set(p[0], y, p[1]); m.rotation.y = ry; m.name = 'roc';
  // pour l'ombre à son pied : pied, son contour (convoi.js) ; contour, le même un peu en dedans, car la tache a sa largeur (appui.js)
  const pied = m.userData.pied = Array.from(r0, (d, k) => d || (r0[(k + 1) % COTES] + r0[(k + COTES - 1) % COTES]) / 2); m.userData.contour = pied.map((d, k) => { const w = (k + .5) / COTES * 2 * Math.PI, q = Math.max(.05, d - .10); return [Math.cos(w) * q, 0, Math.sin(w) * q]; }); return m;
}
