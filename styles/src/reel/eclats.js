// Ce que la hache et la scie ont semé : de longues esquilles, des éclats épais, des écorces décollées. Autour d'un billot, presque tout tombe à moins d'un mètre cinquante ; plus loin, un éclat de loin en loin.
// Le bois frais est jaune ; après quelques jours de neige il a grisé, et ce qu'on a piétiné est brun. La sciure sous le chevalet est dans le dessin du sol (matieres.js).
import * as THREE from 'three'; import { mat } from './matieres.js'; import { BILLOT, SCIE } from '../jeu/lieux.js';
const hasard = g => () => (g = g * 48271 % 2147483647) / 2147483647;
/** Un éclat, le fil du bois selon x : un bout tranché net et de biais par la hache, l'autre arraché, qui finit en pointe. L, l, e : ses mesures en mètres. */
export function eclat(L, l, e, g) {
  const al = hasard(g), N = 6, S = [], P = [], U = [], biais = (al() - .5) * 1.1, cintre = (al() - .5) * .9, pointe = (al() - .5) * .8, v0 = .12 + .6 * al(), u0 = al();
  for (let i = 0; i <= N; i++) { const t = i / N, k = 1 - Math.max(0, (t - .52) / .48) ** 1.4 * .94, w = l / 2 * k * (.82 + .30 * al()), h = e / 2 * (.35 + .65 * k) * (.75 + .5 * al()), y = (t > .5 ? (t - .5) * 2 * pointe * l / 2 : 0), z = cintre * L * (t - .5) ** 2; S.push([[-w, -h], [w, -h * .8], [w, h * .7], [-w, h]].map(([a, b]) => [(t - .5) * L + (i ? 0 : a * biais), z + b, y + a])); }
  const tri = (...q) => { for (const [p, u] of q) { P.push(...p); U.push(u0 + p[0] / .36, v0 + u * l / .30); } };
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const n = (k + 1) % 4, a = S[i][k], b = S[i][n], c = S[i + 1][n], d = S[i + 1][k], u = k % 2 ? .5 : 0, v = k % 2 ? .7 : 1; tri([a, u], [c, v], [b, v]); tri([a, u], [d, u], [c, v]); }
  tri([S[0][0], 0], [S[0][1], .4], [S[0][2], .8]); tri([S[0][0], 0], [S[0][2], .4], [S[0][3], .8]); tri([S[N][0], 0], [S[N][2], .4], [S[N][1], .8]); tri([S[N][0], 0], [S[N][3], .4], [S[N][2], .8]);
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.computeVertexNormals(); const A = new Float32Array(P.length); for (let i = 0; i < A.length; i += 3) A.set([1, .85, 0], i); G.setAttribute('aux', new THREE.BufferAttribute(A, 3)); return G;
}
/** sur(x, z) : la hauteur de la neige. */
export function eclats(sc, sur) {
  const al = hasard(9173), cloche = () => al() + al() + al() - 1.5, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), C = new THREE.Color();
  for (const [L, l, e, n, g] of [[.150, .017, .008, 46, 11], [.098, .032, .012, 62, 23], [.064, .044, .016, 70, 37], [.118, .024, .010, 34, 53]]) {
    const im = new THREE.InstancedMesh(eclat(L, l, e, g), mat('fendu'), n);
    for (let i = 0; i < n; i++) {
      const scie = i % 9 === 8, c = scie ? SCIE : BILLOT, a = al() * 6.2832, r = scie ? .15 + al() * .8 : i % 7 === 0 ? 1.2 + al() * 1.5 : .30 + Math.abs(cloche()) * .85, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r * .92, k = .62 + .75 * al() ** 1.5;
      im.setMatrixAt(i, M.compose(p.set(x, sur(x, z) + e * k * .22, z), Q.setFromEuler(E.set(cloche() * .28, al() * 6.2832, cloche() * .24 + (al() < .1 ? 1.2 : 0), 'YXZ')), s.set(k * (.8 + .5 * al()), k, k)));
      const f = al(); im.setColorAt(i, f < .42 ? C.setRGB(1.06, 1.12, 1.24) : f < .80 ? C.setRGB(.70, .77, .90) : C.setRGB(.47, .43, .41)); }
    im.name = 'copeaux'; im.receiveShadow = true; im.frustumCulled = false; sc.add(im);
  }
}
