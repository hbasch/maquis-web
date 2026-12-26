// La neige tombée sur ce qui ne bouge pas : un coussin, épais au milieu, arrondi au bord, qui déborde un peu. Peinte à plat sur un couvercle, elle avait l'air d'une feuille de papier.
import * as THREE from 'three'; import { poudre } from './cabane.js';
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
/**
 * l : une liste de { p:[x, y, z], ry, a, b, e, coin, g } ; p : le milieu du dessus de l'objet ; a, b : ses demi-côtés (b absent : un rond de rayon a) ; e : l'épaisseur ; coin : [x, z, r], un coin d'où elle est tombée ; g : la graine.
 * Rend une seule maille.
 */
export function coussins(sc, l) {
  const P = [], N = [], I = [];
  for (const { p:[px, py, pz], ry = 0, a, b, e, coin, g } of l) {
    const c = Math.cos(ry), s = Math.sin(ry), o = P.length / 3, nr = 11, na = 34, w = b || a;
    // r de 0 au milieu à 1 au bord, t l'angle ; un carré aux coins arrondis, ou un rond ; le bord ondule d'un ou deux centimètres
    const place = (r, t) => { const C = Math.cos(t), S = Math.sin(t), k = b ? 1 / (Math.abs(C) ** 9 + Math.abs(S) ** 9) ** (1 / 9) : 1, q = 1 + (.05 * (vn(C * 3 + g, S * 3 + g) - .5) + .03 * (vn(C * 9 + g, S * 9) - .5)) * r; return [C * k * r * a * q, S * k * r * w * q]; };
    const haut = (r, t) => { const [x, z] = place(r, t), d = (1 - r) * Math.min(a, w), k = Math.min(1, d / (e * 1.15)), nu = coin ? ss(coin[2] + .05, coin[2] - .05, Math.hypot(x - coin[0], z - coin[1]) + .07 * (vn(x * 21 + g, z * 21) - .5)) : 0; return e * (.72 + .42 * vn(x * 5 + g, z * 5 + g) + .10 * vn(x * 17, z * 17 + g)) * Math.sqrt(Math.max(0, 1 - (1 - k) ** 2)) * (1 - nu) - .006 * nu - .002; };
    const R = [0, .16, .32, .48, .62, .74, .84, .91, .96, .99, 1.002], pt = (r, t) => { const [x, z] = place(r, t); return [x, haut(r, t), z]; };
    for (let j = 0; j < nr; j++) for (let i = 0; i <= na; i++) { const t = i % na / na * 2 * Math.PI, r = R[j], q = pt(r, t), u = pt(Math.min(1.002, r + .012), t), v = pt(Math.max(0, r - .012), t), m = pt(Math.max(r, .02), t + .03), n = pt(Math.max(r, .02), t - .03), A = [u[0] - v[0], u[1] - v[1], u[2] - v[2]], B = [m[0] - n[0], m[1] - n[1], m[2] - n[2]]; let X = B[1] * A[2] - B[2] * A[1], Y = B[2] * A[0] - B[0] * A[2], Z = B[0] * A[1] - B[1] * A[0]; if (r === 0 || !(Y > 1e-9)) [X, Y, Z] = r === 0 ? [0, 1, 0] : [Math.cos(t), .15, Math.sin(t)]; const L = Math.hypot(X, Y, Z);
      P.push(px + c * q[0] + s * q[2], py + q[1], pz - s * q[0] + c * q[2]); N.push((c * X + s * Z) / L, Y / L, (-s * X + c * Z) / L); }
    for (let j = 0; j < nr - 1; j++) for (let i = 0; i < na; i++) { const q = o + j * (na + 1) + i, n = q + na + 1; I.push(q, q + 1, n, q + 1, n + 1, n); }
  }
  const G = new THREE.BufferGeometry(), n = P.length / 3; G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); G.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [1, .5, 0][i % 3]), 3)); G.setIndex(I);
  const m = new THREE.Mesh(G, poudre()); m.name = 'coussins'; m.receiveShadow = true; sc.add(m); return m;
}
