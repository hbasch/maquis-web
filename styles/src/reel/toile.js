// La toile du toit, roulée et ficelée, avant qu'on la tende sur l'abri : un vrai rouleau, dont on voit les tours aux deux bouts, le bord cousu qui se rabat sur le dernier tour,
// les plis de la bâche et la taille qu'elle prend sous la ficelle. Aux mesures du premier décor : le long de x, 1,90 m, l'axe à dix centimètres du sol.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const TAU = Math.PI * 2, L = .95, LIENS = [-.56, .49], TOURS = 3.9, EP = .0125, U = 60, W = 44; // demi-longueur, où sont les ficelles, tours, écart entre deux tours, finesse le long et autour
const cl = v => Math.max(0, Math.min(1, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let gr = 77; const al = () => (gr = gr * 16807 % 2147483647) / 2147483647; const PH = Array.from({ length:12 }, () => al() * TAU);
// de grandes bosses molles, puis des plis qui partent des ficelles et s'effacent
const mou = (x, a) => .0058 * Math.sin(x * 5.1 + PH[0] + Math.sin(a + PH[1])) + .0042 * Math.sin(x * 9.7 + a * 2 + PH[2]) + .0030 * Math.sin(a * 3 + x * 3.1 + PH[3]);
const serre = x => { let s = 0; for (const l of LIENS) s = Math.max(s, Math.exp(-(((x - l) / .075) ** 2))); return s; };
const plis = (x, a) => { let s = 0; for (const l of LIENS) { const d = Math.abs(x - l); s += Math.exp(-d * 7) * lis(.012, .06, d) * Math.pow(.5 + .5 * Math.sin(a * 9 + PH[5] + x * 4 + 1.6 * Math.sin(a * 2 + PH[6])), 2.2); } return s; };
/** Un point du rouleau : x le long, a l'angle depuis le bord cousu (0 en haut, vers l'avant), t le nombre de tours sous la surface. */
const lieu = (x, a, t = 0) => { const r = .0965 - EP * t + (t > .5 ? 0 : mou(x, a) * (1 - .7 * serre(x)) - .0190 * serre(x) + .0125 * plis(x, a)), y = Math.cos(a) * r, z = Math.sin(a) * r; return [x, .10 + Math.max(y * .97, -.094), z * 1.05]; }; // il s'écrase un peu sur ce qui le porte
const geo = (P, UV, A, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('aux', new THREE.Float32BufferAttribute(A, 3)); return g; };
export function rouleau() {
  // le dehors : un tour entier et le recouvrement du bord, dont l'ourlet fait une marche de quelques millimètres
  const P = [], UV = [], A = [], I = [], bout = (s, a) => s * (L + .010 * Math.sin(a * 1.3 + PH[7 + (s > 0 ? 1 : 0)]) + .006 * Math.sin(a * 3.1 + PH[9]));
  const a0 = .55, ang = j => a0 + TAU * 1.06 * (1 - j / W); // du bord cousu jusqu'à passer dessous
  for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) { const a = ang(j), k = j / W, x0 = -1 + 2 * i / U, x = x0 * Math.abs(bout(Math.sign(x0) || 1, a)), sous = cl((k - .895) / .05), ourlet = .0030 * (1 - lis(.0, .06, k)) * lis(0, .004, k), p = lieu(x, a); const c = [0, .10, 0], f = 1 + (ourlet - .0045 * sous) / .096; p[1] = c[1] + (p[1] - c[1]) * f; p[2] *= f; P.push(...p); UV.push(x * 1.4, a * .1 * 1.4); const s = serre(x), pl = plis(x, a); A.push(cl(1 - .45 * s - .35 * Math.max(0, .35 - pl) * Math.exp(-Math.min(...LIENS.map(l => Math.abs(x - l))) * 7) - .55 * lis(.90, .945, k) - .30 * lis(.35, -.95, Math.cos(a))), .5 + .16 * Math.sin(a * 2 + x * 2.3), 0); }
  for (let i = 0; i < U; i++) for (let j = 0; j < W; j++) { const q = i * (W + 1) + j, r = q + W + 1; I.push(q, r, q + 1, r, r + 1, q + 1); }
  const dehors = geo(P, UV, A, I), l = [dehors];
  // les bouts : la bande de toile vue par la tranche, tour après tour ; chaque tour dépasse un peu plus ou un peu moins que son voisin
  for (const s of [-1, 1]) { const p = [], u = [], a = [], ix = [], n = Math.round(TOURS * 26), prof = q => .008 * Math.sin(q * 1.9 + PH[10]) + .006 * Math.sin(q * 5.3 + PH[11]) + .004 * q; // les tours du milieu rentrent
    for (let j = 0; j <= n; j++) { const t = TOURS * j / n, an = a0 + TAU * t, xb = s * (L - .004 - prof(t)), e = .0042; for (const [dx, dr] of [[-.055, .5], [0, .5], [0, -.5], [-.055, -.5]]) { const q = lieu(xb + s * dx, an, t + .85) /* sous le dernier tour, jamais au travers */; const f = 1 + dr * e / Math.max(.02, .0965 - EP * t); q[1] = .10 + (q[1] - .10) * f; q[2] *= f; p.push(...q); u.push((xb + s * dx) * 1.4, an * .14); a.push(dx ? .10 : .80 - .30 * (dr < 0 ? 1 : 0), .5 + .1 * Math.sin(t * 7), 0); } }
    for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) { const q = j * 4 + k, r = q + 4; s > 0 ? ix.push(q, r, q + 1, r, r + 1, q + 1) : ix.push(q, q + 1, r, r, q + 1, r + 1); }
    l.push(geo(p, u, a, ix).toNonIndexed()); }
  l[0] = dehors.toNonIndexed(); const lisse = l.map((g, i) => { if (i) { g.computeVertexNormals(); } return g; });
  // la ficelle : deux tours côte à côte, un nœud et ses deux brins sur le dessus
  const F = [], corde = (pts, r, n) => { const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), false, 'centripetal'), g = new THREE.TubeGeometry(c, n, r, 6).toNonIndexed(), m = g.attributes.position.count, a = new Float32Array(m * 3); for (let i = 0; i < m; i++) { a[i * 3] = .85; a[i * 3 + 1] = .5; } g.setAttribute('aux', new THREE.BufferAttribute(a, 3)); F.push(g); };
  for (const x of LIENS) { const pts = []; for (let i = 0; i <= 44; i++) { const a = -.35 + TAU * 2 * i / 44, q = lieu(x + .010 * (i / 44 * 2 - 1) + .003 * Math.sin(a * 2), a), f = 1 + .0042 / .085; pts.push([q[0], .10 + (q[1] - .10) * f, q[2] * f]); } corde(pts, .0036, 88);
    const h = lieu(x, -.30), y = .10 + (h[1] - .10) * 1.06, z = h[2] * 1.06; corde([[x - .012, y, z - .010], [x + .008, y + .007, z - .004], [x + .010, y + .006, z + .008], [x - .008, y + .008, z + .006], [x - .010, y + .003, z - .008]], .0040, 14); corde([[x, y + .004, z], [x + .022, y + .012, z + .006], [x + .046, y + .001, z - .004], [x + .062, y - .012, z - .020]], .0034, 10); corde([[x, y + .004, z], [x - .018, y + .011, z + .012], [x - .036, y - .002, z + .024], [x - .042, y - .016, z + .038]], .0034, 10); }
  return [[mergeGeometries(lisse), 'toile'], [mergeGeometries(F), 'linge']];
}
