// La route du convoi, sous la neige : le sol creusé par les roues et la même forêt que le camp. Le relief et les obstacles restent ceux du jeu (jeu/convoi).
import * as THREE from 'three'; import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'; import { matSol } from './matieres.js'; import { carreler } from './sol.js'; import * as R from '../jeu/convoi/regles.js';
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
/** Rend { hauteur de neige au-dessus du relief, tassement, terre à nu } */
function neige(x, z) {
  const d = z - R.ROUTE, a = Math.abs(d), r = 1 - ss(1.45, 2.3, a + (vn(x * .7, z * .7) - .5) * .7), o = 1 - ss(.10, .23, Math.abs(a - .78 - .06 * Math.sin(x * .23)));
  const hors = .09 + .09 * (vn(x * .4, z * .4) - .5) + .05 * (vn(x * 1.3, z * 1.3) - .5) + .15 * Math.exp(-(((a - 2.35) / .42) ** 2)) * (.6 + .8 * vn(x * .9, z));
  return [hors * (1 - r) + r * (.045 + .03 * (vn(x * 2.5, z * 3.5) - .5) - .085 * o + .035 * Math.exp(-(((Math.abs(a - .78 - .06 * Math.sin(x * .23)) - .30) / .09) ** 2))), r * (.55 + .45 * o), r * o * (.10 + .55 * vn(x * .35 + 7, d > 0 ? 3 : 8))];
}
let GR = null; const TROU = 1.15;   // la grille de la route, pour y creuser le trou de la charge
function sol(haut) {
  const nx = 420, nz = 300, n = nx * nz, P = new Float32Array(n * 3), A = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint32Array((nx - 1) * (nz - 1) * 6), H = new Float32Array(n), X = i => { const t = i / (nx - 1) * 2 - 1; return -4 + t * 38 + t ** 5 * 26; }, Z = j => { const t = j / (nz - 1) * 2 - 1; return R.ROUTE - 2 + t * 7 + t ** 5 * 49; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = X(i), z = Z(j), [e, t, u] = neige(x, z); H[k] = haut(x, z) + e; P.set([x, H[k], z], k * 3); A.set([1, t, u], k * 3); U.set([x, z], k * 2); }
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; A[k * 3] = Math.max(.5, Math.min(1, 1 - ((H[k - 1] + H[k + 1] + H[k - nx] + H[k + nx]) / 4 - H[k]) * 9)); }
  let o = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; I.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], o); o += 6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aux', new THREE.BufferAttribute(A, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals();
  GR = { g, nx, nz, haut, garde:null }; const m = carreler(g, matSol(false), nx, nz); m.name = 'sol_route'; return m;
}
/** Ce que la charge et le camion font à la route : un trou, son bourrelet, la terre rejetée en rayons, la neige raclée par le camion qui glisse au fossé. Rend le creux et la terre à nu. */
function degats(x, z, cx) {
  const dx = x - R.CH.x, dz = z - R.CH.z, a = Math.atan2(dz, dx), r = Math.hypot(dx, dz) * (1 + .10 * Math.sin(3 * a + 1) + .06 * Math.sin(7 * a + 2)), g = vn(x * 3.1 + 20, z * 3.1), rayon = ss(.35, .75, vn(a * 3.2 + 30, 2));
  let h = (r < TROU ? -.24 * (1 - (r / TROU) ** 2) : 0) + .11 * Math.exp(-(((r - TROU - .12) / .24) ** 2)) * (.6 + .8 * g), t = 1 - ss(1.1, 1.9 + 1.7 * rayon, r + (g - .5) * .7);
  if (cx !== null) { const u = 1 - ss(2.6, 3.3, Math.abs(x - cx + .3)), v = z - R.ROUTE; h += u * (-.07 * ss(.7, 1.1, v) * (1 - ss(2.1, 2.5, v)) + .17 * Math.exp(-(((v - 2.42 - .1 * g) / .20) ** 2)) * (.55 + .9 * vn(x * 1.7, 4))); t = Math.max(t, u * ss(.5, 1.0, v) * (1 - ss(2.0, 2.5, v)) * ss(.30, .62, vn(x * .9, z * 5)) * .8); }
  return [h, t];
}
function cratere(on, cx = null) {
  if (!GR) return; const { g, nx, nz } = GR, P = g.attributes.position, A = g.attributes.aux, N = g.attributes.normal; let j0 = 0, j1 = nz - 1; while (P.array[j0 * nx * 3 + 2] < R.CH.z - 4.2) j0++; while (P.array[j1 * nx * 3 + 2] > R.CH.z + 4.4) j1--; const d = j0 * nx * 3, f = (j1 + 1) * nx * 3;
  if (GR.garde) { P.array.set(GR.garde[0], d); A.array.set(GR.garde[1], d); N.array.set(GR.garde[2], d); } else GR.garde = [P, A, N].map(a => a.array.slice(d, f));
  if (on) { for (let k = d / 3; k < f / 3; k++) { const x = P.array[k * 3], z = P.array[k * 3 + 2]; if (Math.abs(x - R.CH.x) > 9) continue; const [h, t] = degats(x, z, cx); P.array[k * 3 + 1] += h; A.array[k * 3 + 1] = Math.max(A.array[k * 3 + 1], t); A.array[k * 3 + 2] = Math.max(A.array[k * 3 + 2], t); if (h < 0) A.array[k * 3] *= 1 + h * 1.6; }
    for (let j = j0 + 1; j < j1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, x = P.array[k * 3]; if (Math.abs(x - R.CH.x) > 9) continue; const y = q => P.array[q * 3 + 1], gx = (y(k + 1) - y(k - 1)) / (P.array[k * 3 + 3] - P.array[k * 3 - 3]), gz = (y(k + nx) - y(k - nx)) / (P.array[(k + nx) * 3 + 2] - P.array[(k - nx) * 3 + 2]), l = Math.hypot(gx, gz, 1); N.array[k * 3] = -gx / l; N.array[k * 3 + 1] = 1 / l; N.array[k * 3 + 2] = -gz / l; } }
  for (const a of [P, A, N]) { a.clearUpdateRanges(); a.addUpdateRange(d, f - d); a.needsUpdate = true; }
}
/** Un bloc de calcaire : grandes cassures, petites aspérités, arêtes usées. */
function rocher(S, haut, p, [a, b0, c], fin = 22) { const b = b0 * .84;
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, fin).deleteAttribute('uv').deleteAttribute('normal')), q = g.attributes.position, n = q.count, A = new Float32Array(n * 3), U = new Float32Array(n * 2), v = new THREE.Vector3(), PL = Array.from({ length:11 }, (_, i) => { const t = h2(i + p[0], 3) * 6.28, y = h2(i, p[1] + 5) * 1.5 - .5; return [new THREE.Vector3(Math.cos(t), y, Math.sin(t)).normalize(), .68 + .22 * h2(i, 9 + p[0])]; });
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(q, i); let r = 1.02; for (const [d, h] of PL) { const k = v.dot(d); if (k > .1) { const e = h / k; r = Math.min(r, e) - .035 * Math.exp(-(((r - e) / .05) ** 2)); } } r += .05 * (vn(v.x * 3 + v.y * 2 + 9, v.z * 3 - v.y) - .5) + .025 * (vn(v.x * 9 + v.y * 5, v.z * 9 + v.y * 6) - .5); { const e = v.y * r * b / .62 + p[0] + 1.3 * vn(v.x * 1.5 + 5, v.z * 1.5) + .45 * v.x - .3 * v.z, f = e - Math.floor(e), l = h2(Math.floor(e), p[1]), s = Math.pow(Math.abs(Math.cos(Math.asin(Math.max(-1, Math.min(1, v.y))))), .6); r += s * ((l - .5) * .15 * ss(0, .16, f) * ss(0, .10, 1 - f) - .035 * vn(v.x * 4 + 3, v.z * 4) * Math.exp(-((f / .07) ** 2))) + .13 * s * (Math.floor(vn(v.x * 3.4 + l * 9, v.z * 3.4 + l * 5) * 4) / 4 - .4); } q.setXYZ(i, v.x * r * a, v.y * r * b, v.z * r * c); A.set([.62 + .38 * ss(-.5, .3, v.y), .5, 0], i * 3); U.set([v.x * a + v.y * .4, v.z * c + v.y * b], i * 2); }
  g.setAttribute('aux', new THREE.BufferAttribute(A, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, S.get('pierre')); m.castShadow = m.receiveShadow = true; m.position.set(p[0], haut(p[0], p[1]) + b * .30, p[1]); m.rotation.y = p[0]; return m;
}
/** Par où l'on est venu avant le jour : les deux sillons du traîneau, retourné à la main au repli, et tout le monde derrière, en file, dans ses traces ; chacun ne s'en écarte qu'en bas. C'est le chemin du retour (CHEMIN, jeu/convoi/vue.js) : la branche de sapin qui efface l'un efface l'autre. duo : un pas de plus dans la neige. */
export function venus(S, duo) {
  const suit = (l, pas, f) => { const c = new THREE.CatmullRomCurve3(l.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.round(c.getLength() / pas); for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n); f(p.x, p.z, Math.atan2(t.x, t.z), i); } };
  const pieds = (l, k) => suit(l, .60 + .05 * h2(k, 1), (x, z, a, i) => { const s = i % 2 ? 1 : -1, w = s * .10 + .10 * (h2(i, k) - .5), d = .12 * (h2(i, k + 9) - .5); S.marque(x + Math.cos(a) * w + Math.sin(a) * d, z - Math.sin(a) * w + Math.cos(a) * d, a + s * .11 + .16 * (h2(i, k + 5) - .5)); });
  const [x, z] = R.REPLI, haut = [[-8.5, -19.4], [-9.0, -14.6], [-8.6, -9.0], [-8.75, -6.9]]; suit([...haut, [-9.6, -5.25], [x + .15, z - .12]], .14, (u, v, a, i) => S.sillon(u, v, a, .35, Math.min(1, .10 + i * .035))); /* en haut de la pente, le vent les a presque comblés */ S.sillon(x - .2, z + .04, Math.PI / 2 + .22, .82);
  const file = d => [[-8.5 + d, -19.2], [-9.0 + d, -14.6]]; pieds([...haut, [x + 1.3, z - .9]], 1); pieds([[x + 1.2, z - 1.5], [-10.4, -7.4], [-11.2, -9.5]], 2); pieds([...file(-.22), [-9.2, -12.2], [-9.8, -10.7]], 3);
  pieds([...file(.12), [-8.8, -11.9], [-8.5, -9.6]], 4); if (duo) pieds([...file(.26), [-8.4, -12.4], [-7.2, -10.5]], 6);
}
/** S.convoi : ce que jeu/convoi/decor.js appelle à la place de ses formes simples. */
export function convoi({ S, FORETS, loin, pose }) {
  const arbres = (haut, g, obs) => {
    let gr = 41; const al = () => (gr = (gr * 16807) % 2147483647) / 2147483647, L = { grand:[], lisiere:[], moyen:[], jeune:[] }, tous = [], cles = [[[R.CH.x, R.CH.z - 1], 2.4], [R.MANETTE, 2.4], [R.ROCHER, 2.6], [R.REPLI, 2.8], [R.ABRI, 2.8], ...R.ARRIVEE.map(p => [p, 2.2])];
    const libre = (x, z, r) => Math.abs(z - R.ROUTE) > r + 3.1 && cles.every(([p, d]) => Math.hypot(p[0] - x, p[1] - z) > d + r) && tous.every(t => Math.hypot(t[0] - x, t[1] - z) > r + t[2]);
    // entre la route et le repli, là où l'on ramasse les caisses : pas de branches basses devant l'objectif
    const degage = (x, z, r) => Math.hypot(x - R.CH.x - .4, z - R.CH.z + 4.4) < 3.4 + r || Math.hypot(x - R.REPLI[0] - 1.4, z - R.REPLI[1] - 1.6) < 2.6 + r || Math.hypot(x - R.ABRI2[0], z - R.ABRI2[1]) < 2 + r * .5;
    const planter = (k, nb, [x0, x1, z0, z1], s0, s1, ecart, tronc) => { for (let i = 0, n = 0; i < nb * 6 && n < nb; i++) { const x = x0 + al() * (x1 - x0), z = z0 + al() * (z1 - z0), s = s0 + al() * (s1 - s0); if (!libre(x, z, ecart)) continue; n++; tous.push([x, z, ecart]); const o = { x, y:haut(x, z) - .06, z, m:pose(new THREE.Vector3(x, haut(x, z) - .06, z), [(al() - .5) * .05, 0, (al() - .5) * .05], 1), s, a:al() * 6.28, p:[(al() - .5) * .05, (al() - .5) * .05] }; if (degage(x, z, ecart * s)) continue; L[k].push(o); if (tronc && Math.hypot(x + 4, z - 2) < 34) obs.push({ ax:x, az:z, bx:x, bz:z, r:tronc * s, haut:1 }); } };
    const pres = [-38, 30, -20, 24];
    planter('grand', 74, pres, .85, 1.2, 1.25, .27); planter('lisiere', 16, pres, .9, 1.35, 1.7, .25); planter('moyen', 26, pres, .55, 1.0, .9, .12); planter('jeune', 40, pres, .7, 1.4, .55, .08);
    for (const z of [[-62, 60, -60, -18], [-62, 60, 23, 62], [-64, -36, -20, 26], [30, 64, -20, 26]]) { planter('grand', 62, z, .9, 1.35, 1.3); planter('lisiere', 26, z, 1.1, 1.9, 1.6); }
    for (const [k, l] of Object.entries(L)) { const F = FORETS.find(f => f.k === k); if (!F || !l.length) continue; for (const t of l) t.m = pose(new THREE.Vector3(t.x, t.y, t.z), [t.p[0], t.a, t.p[1]], t.s);
      const faire = q => { if (!q) return null; const im = new THREE.InstancedMesh(q.geometry, q.material, l.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; if (q.customDepthMaterial) im.customDepthMaterial = q.customDepthMaterial; g.add(im); return im; }, ms = F.ms.map(faire), mi = F.mi?.map(faire), lo = loin.ajoute(k, F.loin.morceaux, l.length, F.loin); g.add(lo.im); FORETS.push({ k:'route_' + k, l, ms, mi, loin:lo, g }); }
  };
  S.solRoute = (x, z) => GR ? GR.haut(x, z) + neige(x, z)[0] : 0; S.cratere = cratere;
  S.convoi = { neige:(x, z) => neige(x, z)[0], sol, arbres, rocher:(haut, p, t, fin) => rocher(S, haut, p, t, fin) };
}
