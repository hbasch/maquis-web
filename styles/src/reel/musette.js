// La musette du joueur. Elle pend à la hanche gauche, la bretelle en travers de la poitrine ; au camp, elle va à son clou, dans l'abri.
// La bretelle est tendue au chargement sur le corps de chacun, contre ses habits, et plie avec lui. Le sac reste d'aplomb quand on se penche, et bat un peu quand on marche.
import * as THREE from 'three';
import { musette } from './pendus.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), Y = V(0, 1, 0), X = V(1, 0, 0);
const LARGE = .036, N = 26, PRES = .008; // la largeur de la bretelle, ses points de chaque côté de l'épaule, ce qui la sépare du drap
const ROND = .24, VERS = 137 * Math.PI / 180, C = .151, COUD = .92; // porté, le sac plaque sur la hanche, arrondi à ce rayon ; où il pend, compté depuis l'avant ; sa demi-largeur, et où la bretelle est cousue, dans le coin, sous le bord
const rond = (x, y, z) => V((ROND + z) * Math.sin(x / ROND), y, (ROND + z) * Math.cos(x / ROND) - ROND);
const CLAVICULE = { 6:5, 7:5, 8:5, 9:5, 10:5, 25:5, 26:5, 12:11, 13:11, 14:11, 15:11, 16:11, 27:11, 28:11 }; // le bras bouge sans elle : ce qu'il porte revient à la clavicule
const lisse = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/** Les points de ses habits autour du tronc, au repos, et les os qui les mènent. */
function tronc(h) {
  const l = [], bas = h.j[0][1] * .88, clav = k => k < h.os.length ? CLAVICULE[k] : k < h.os.length + 2 ? 5 : 11; /* au-delà, les deux os de plus de chaque bras (Vrille, hommes.js) */ for (const m of h.pieces) { if (!/^(haut|foulard|bas)$/.test(m.userData.morceau || '')) continue; const { position:P, normal:U, skinIndex:I, skinWeight:W } = m.geometry.attributes, chute = m.userData.morceau === 'haut' && h.tombe && m.geometry.morphAttributes.position, dessus = m.userData.morceau !== 'bas';
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < bas) continue; const o = []; let bras = 0; for (let q = 0; q < 4; q++) { const k = I.getComponent(i, q), w = W.getComponent(i, q), c = clav(k); if (!w) continue; if (c) bras += w; o.push([c ?? k, w]); } if (bras < .35) l.push({ x:P.getX(i), y, z:P.getZ(i), o, u:[U.getX(i), U.getY(i), U.getZ(i)], d:chute ? chute.map(a => [a.getX(i), a.getY(i), a.getZ(i)]) : null, dessus }); } }
  return l;
}
/** Le contour tendu autour de points du plan, dans l'ordre. */
function tendu(p) { const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cote = l => { const h = []; for (const c of l) { while (h.length > 1) { const [a, b] = h.slice(-2); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break; h.pop(); } h.push(c); } return h.slice(0, -1); }; return [...cote(s), ...cote(s.reverse())]; }
/** n points à égale distance le long d'une ligne. */
function egaux(l, n) { const d = [0]; for (let i = 1; i < l.length; i++) d.push(d[i - 1] + l[i].distanceTo(l[i - 1])); return Array.from({ length:n }, (_, k) => { const u = d.at(-1) * k / (n - 1); let i = 1; while (i < l.length - 1 && d[i] < u) i++; return l[i - 1].clone().lerp(l[i], (u - d[i - 1]) / Math.max(1e-6, d[i] - d[i - 1])); }); }
/** Un bord de la bretelle, du haut de l'épaule S au coin E du sac, par-devant (cote 1) ou par-derrière (-1) : une corde tendue sur le corps, coupé par un plan. */
function demi(T, S, E, cote, bord) {
  const l = Math.hypot(E.x - S.x, E.y - S.y), dx = (E.x - S.x) / l, dy = (E.y - S.y) / l, ox = S.x + dy * bord, oy = S.y - dx * bord, coin = [l, E.z - S.z], P = [coin];
  for (const p of T) { const x = p.x - ox, y = p.y - oy, u = x * dx + y * dy; if (Math.abs(x * dy - y * dx) < .014 && u < l - .005) P.push([u, p.z - S.z]); }
  let c = tendu(P); const i = c.indexOf(coin); c = [...c.slice(i), ...c.slice(0, i), coin]; const h = c.reduce((m, p, k) => p[0] < c[m][0] ? k : m, 0), A = c.slice(0, h + 1).reverse(), B = c.slice(h), z = l => l.slice(1, -1).reduce((s, p) => s + p[1], 0) / Math.max(1, l.length - 2), ch = (z(A) - z(B)) * cote > 0 ? A : B;
  const m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); // vers le dehors, d'un rien
  return ch.map((p, k) => { const a = ch[Math.max(0, k - 1)], b = ch[Math.min(ch.length - 1, k + 1)], t = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nu = (b[1] - a[1]) / t, nz = (a[0] - b[0]) / t; if (nu * (p[0] - m[0]) + nz * (p[1] - m[1]) < 0) { nu = -nu; nz = -nz; } const u = p[0] + nu * PRES, w = p[1] + nz * PRES; return V(ox + dx * u, oy + dy * u, S.z + w); });
}
/** Les os d'un point de la bretelle : ceux des habits les plus proches ; au bout, le sac. */
function porteurs(T, p, bout, sac) { const pr = []; for (const q of T) { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2; if (pr.length < 6) { pr.push([d, q]); pr.sort((a, b) => a[0] - b[0]); } else if (d < pr[5][0]) { pr[5] = [d, q]; pr.sort((a, b) => a[0] - b[0]); } } const o = new Map(); for (const [d, q] of pr) for (const [k, w] of q.o) o.set(k, (o.get(k) || 0) + w / (d + 1e-4)); const s = [...o.values()].reduce((a, b) => a + b, 0) || 1; for (const [k, w] of o) o.set(k, w / s * (1 - bout)); if (bout) o.set(sac, (o.get(sac) || 0) + bout); return o; }

/** Le col et le revers sont épais : là où la veste dépasse la sangle, elle se soulève d'autant, sans à-coup. g, d : ses deux bords, au repos. */
function degage(T, S, [g, d]) {
  const n = g.length, a = V(), x = V(), z = V(), t = V(), dehors = [], leve = [];
  for (let i = 0; i < n; i++) {
    a.copy(g[i]).add(d[i]).multiplyScalar(.5); x.copy(d[i]).sub(g[i]); z.copy(g[Math.min(n - 1, i + 1)]).sub(g[Math.max(0, i - 1)]); const l = x.length() / 2 + .003, q = z.length() / 4 + .003; x.normalize(); z.normalize();
    const e = V().crossVectors(x, z).normalize(); if (e.dot(t.set(a.x, a.y - S.y + .25, a.z)) < 0) e.negate(); let m = -1;
    for (const p of T) if (p.dessus) { t.set(p.x, p.y, p.z).sub(a); if (Math.abs(t.dot(x)) < l && Math.abs(t.dot(z)) < q) { const v = t.dot(e); if (v < .03) m = Math.max(m, v); } }
    dehors.push(e); leve.push(i && i < n - 1 ? Math.max(0, m + PRES * 1.5) : 0);
  }
  let r = leve; for (let k = 0; k < 3; k++) r = r.map((v, i) => i && i < n - 1 ? Math.max(leve[i], (r[i - 1] + 2 * v + r[i + 1]) / 4) : v);
  for (const b of [g, d]) b.forEach((p, i) => p.addScaledVector(dehors[i], r[i]));
}
/** La bretelle d'un homme, et l'os de plus qui mène le sac. T : ses habits ; S, F, R : l'épaule, le coin de devant, le coin de derrière. */
function bretelle(h, T, S, F, R, mat) {
  const n = N * 2, sac = h.os.length, pos = [], os = [];
  for (const b of [-LARGE / 2, LARGE / 2]) { let l = [...egaux(demi(T, S, F, 1, b), N).reverse(), ...egaux(demi(T, S, R, -1, b), N)]; for (let k = 0; k < 2; k++) l = l.map((p, i) => i && i < n - 1 ? p.clone().multiplyScalar(2).add(l[i - 1]).add(l[i + 1]).multiplyScalar(.25) : p); // rien ne casse sur l'épaule
    pos.push(l); }
  degage(T, S, pos);
  for (const l of pos) { let w = l.map((p, i) => porteurs(T, p, lisse(1.3 - Math.min(i, n - 1 - i) / 5), sac)); for (let k = 0; k < 2; k++) w = w.map((m, i) => { const r = new Map(); for (const [q, f] of [[i - 1, .25], [i, .5], [i + 1, .25]]) for (const [o, v] of w[Math.max(0, Math.min(n - 1, q))]) r.set(o, (r.get(o) || 0) + v * f); return r; });
    os.push(w); }
  const g = new THREE.BufferGeometry(), A = new Float32Array(n * 6), J = new Uint16Array(n * 8), W = new Float32Array(n * 8), I = [];
  for (let b = 0; b < 2; b++) for (let i = 0; i < n; i++) { const k = i * 2 + b; pos[b][i].toArray(A, k * 3); const m = [...os[b][i]].sort((a, c) => c[1] - a[1]).slice(0, 4), s = m.reduce((a, q) => a + q[1], 0) || 1; m.forEach(([o, v], q) => { J[k * 4 + q] = o; W[k * 4 + q] = v / s; }); if (b && i < n - 1) I.push(k - 1, k, k + 1, k, k + 2, k + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); const U = new Float32Array(n * 4); for (let b = 0; b < 2; b++) for (let i = 0, d = 0; i < n; i++) { if (i) d += pos[b][i].distanceTo(pos[b][i - 1]); U.set([(b - .5) * LARGE, d], (i * 2 + b) * 2); } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); /* en travers et en long, en mètres : les côtes de la sangle (pendus.js) */ g.setAttribute('aux', new THREE.BufferAttribute(Float32Array.from({ length:n * 6 }, (_, i) => [.9, .2, .5][i % 3]), 3)); g.setIndex(I); g.computeVertexNormals();
  const o = new THREE.SkinnedMesh(g, mat); o.frustumCulled = false; o.receiveShadow = true; o.userData.appui = 0; o.name = 'bretelle'; return o;
}
/** Penché ou accroupi, la sangle reste tendue de l'épaule au coin du sac : une corde qui s'appuie sur la veste, là où la veste est vraiment (tombe.js). Menée par les seuls os, elle faisait un arc en l'air au-dessus du dos.
 *  Rend ce qui la pose : w, de 0 (celle des os) à 1 (la corde). */
function corde(h, T, B, dans) {
  const n = N * 2, A = B.geometry.attributes.position, p = V(), t = V(), haut = T.filter(q => q.dessus), formes = haut.find(q => q.d)?.d.length || 0;
  const pts = Array.from({ length:n }, (_, i) => { p.fromBufferAttribute(A, i * 2).add(t.fromBufferAttribute(A, i * 2 + 1)).multiplyScalar(.5); const pr = haut.map(q => [(q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2, q]).sort((a, b) => a[0] - b[0]).slice(0, 6), b = V(), u = V(), o = new Map(), d = Array.from({ length:formes }, () => V()); let s = 0;
    for (const [e, q] of pr) { const w = 1 / (e + 1e-4); s += w; b.addScaledVector(q, w); u.addScaledVector(t.fromArray(q.u), w); for (const [k, v] of q.o) o.set(k, (o.get(k) || 0) + v * w); q.d?.forEach((c, k) => d[k].addScaledVector(t.fromArray(c), w)); } u.normalize(); const l = [...o].sort((a, c) => c[1] - a[1]).slice(0, 4), so = l.reduce((a, q) => a + q[1], 0);
    return { b:b.divideScalar(s).addScaledVector(u, PRES), u, d:d.map(c => c.divideScalar(s)), o:l.map(([k, v]) => [k, v / so]), bout:lisse(1.3 - Math.min(i, n - 1 - i) / 5), q:V(), n:V(), p:V(), e:V(), c:V() }; });
  const os = [...new Set(pts.flatMap(q => q.o.map(o => o[0])))], M = new Map(os.map(k => [k, new THREE.Matrix4()])), G = new THREE.BufferGeometry(); for (const k of ['uv', 'aux']) G.setAttribute(k, B.geometry.attributes[k]); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); G.setIndex(B.geometry.index);
  const o = new THREE.Mesh(G, B.material), a = V(), b = V(), x = V(), y = V(), I = h.pieces.find(m => m.userData.morceau === 'haut')?.morphTargetInfluences; o.frustumCulled = false; o.receiveShadow = true; o.userData.appui = 0; o.visible = false; o.name = 'bretelle'; dans.add(o);
  // le brin i0 à i1, tendu : dans le plan de la corde et du dehors, l'enveloppe des points de la veste
  const tends = (i0, i1) => { a.copy(pts[i0].p); b.copy(pts[i1].p); x.copy(b).sub(a); const L = x.length(); x.divideScalar(L); y.set(0, 0, 0); for (let i = i0; i <= i1; i++) y.add(pts[i].n); y.addScaledVector(x, -y.dot(x)).normalize(); const f = [[0, 0, a]], l = []; for (let i = i0 + 1; i < i1; i++) { t.copy(pts[i].q).sub(a); const u = t.dot(x); if (u > .004 && u < L - .004) l.push([u, t.dot(y), pts[i].q]); } l.sort((p, q) => p[0] - q[0]); l.push([L, 0, b]);
    for (const c of l) { while (f.length > 1) { const [p, q] = f.slice(-2); if ((q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) < 0) break; f.pop(); } f.push(c); }
    for (let i = i0; i <= i1; i++) { const u = L * (i - i0) / (i1 - i0); let k = 1; while (k < f.length - 1 && f[k][0] < u) k++; pts[i].c.copy(f[k - 1][2]).lerp(f[k][2], Math.max(0, Math.min(1, (u - f[k - 1][0]) / Math.max(1e-5, f[k][0] - f[k - 1][0])))); }
    for (let i = i0 + 1; i < i1; i++) pts[i].c.lerp(t.copy(pts[i - 1].c).add(pts[i + 1].c).multiplyScalar(.5), .5);
    // devant, accroupi, elle est prise entre le ventre et la cuisse levée : ce qui passerait au travers ne se dessine pas
    h.os[17].getWorldPosition(a); h.os[18].getWorldPosition(b).sub(a); const l2 = b.lengthSq(); for (let i = i0; i <= i1; i++) { const u = Math.max(0, Math.min(1, t.copy(pts[i].c).sub(a).dot(b) / l2)); pts[i].pris = !i0 && i && i < i1 && t.addScaledVector(b, -u).length() < .140 - .035 * u; } if (!i0) { const p0 = pts.findIndex(q => q.pris); let p1 = i1; if (p0 > 0) { while (!pts[p1].pris) p1--; for (let k = p0 < 7 ? 0 : p0; k < p1; k++) pts[k].pris = true; } } };   // du sac à la cuisse, il n'en restait qu'une languette
  return { o, pose(w) { h.tombe?.(); for (const [k, m] of M) m.multiplyMatrices(h.os[k].matrixWorld, h.sk.boneInverses[k]);
    pts.forEach((r, i) => { B.getVertexPosition(i * 2, r.p).applyMatrix4(B.matrixWorld); B.getVertexPosition(i * 2 + 1, r.e).applyMatrix4(B.matrixWorld); t.copy(r.p); r.p.add(r.e).multiplyScalar(.5); r.e.sub(t); p.copy(r.b); r.d.forEach((d, k) => p.addScaledVector(d, I[k])); r.q.set(0, 0, 0); r.n.set(0, 0, 0); for (const [k, v] of r.o) { const m = M.get(k); r.q.addScaledVector(t.copy(p).applyMatrix4(m), v); r.n.addScaledVector(t.copy(r.u).transformDirection(m), v); } r.n.normalize(); });
    tends(0, N - 1); tends(N, n - 1); const P = G.attributes.position; pts.forEach((r, i) => { t.copy(pts[Math.min(n - 1, i + 1)].c).sub(pts[Math.max(0, i - 1)].c); p.crossVectors(t, r.n).normalize().multiplyScalar(LARGE); if (p.dot(r.e) < 0) p.negate(); p.lerp(r.e, Math.max(r.bout, 1 - w)); if (r.pris) p.multiplyScalar(Math.max(0, 1 - 2 * w)); r.p.lerp(r.c, w); P.setXYZ(i * 2, r.p.x - p.x / 2, r.p.y - p.y / 2, r.p.z - p.z / 2); P.setXYZ(i * 2 + 1, r.p.x + p.x / 2, r.p.y + p.y / 2, r.p.z + p.z / 2); }); P.needsUpdate = true; G.computeVertexNormals(); } };
}
/** Le sac seul, sans la petite boucle des musettes déjà pendues. */
function sansBoucle(g) { const q = g.clone(), P = g.attributes.position, I = g.index.array, l = [], a = q.attributes.aux; for (let i = 0; i < a.count; i++) a.setX(i, Math.max(.62, a.getX(i))); /* son dos, contre le mur, était dans l'ombre */ for (let i = 0; i < I.length; i += 3) if (Math.max(P.getY(I[i]), P.getY(I[i + 1]), P.getY(I[i + 2])) < .012) l.push(I[i], I[i + 1], I[i + 2]); q.setIndex(l); return q; }

/** La musette d'un homme. Portée : vu(oui), puis pas(dt) après le corps ; hanche(p, q), où est le haut du sac et son sens, dans le monde.
 *  tire(a) : la main la ramène devant soi, de a radians. gros(v) : ce qu'elle contient l'épaissit, de 0 (vide) à 1.
 *  En main ou au clou : libre(oui), puis tend(H, p, q, m) : H, d'où pend la bretelle ; p, q, le haut du sac et son sens ; m(i), de 0 à 1, ce qui de la bretelle a quitté le corps (i : de 0 au sac à 1 en haut). L : la longueur d'un brin. */
export async function musettes(h, sc) {
  const pendu = await musette(), j = h.j, b = j[6][0], y = j[0][1] * 1.07, S = V(-.60 * b, j[3][1], .02), M = V(.77 * b, y, -.58 * b), lacet = Q().setFromAxisAngle(Y, VERS), [F, R] = [-C, C].map(x => rond(x * COUD, -.04, .012).applyQuaternion(lacet).add(M));
  const forme = sansBoucle(pendu.geometry), sac = g => { const o = new THREE.Mesh(g, pendu.material); o.castShadow = o.receiveShadow = true; o.userData.appui = 0; o.layers.enable(1); return o; };
  // porté : la même toile, arrondie sur la hanche et plus ou moins épaisse
  const ronde = forme.clone(), P0 = forme.attributes.position, N0 = forme.attributes.normal; let ep = 0; for (const k of ['position', 'normal']) ronde.setAttribute(k, forme.attributes[k].clone());
  const epais = s => { if (Math.abs(s - ep) < .004) return; ep = s; const A = ronde.attributes.position, B = ronde.attributes.normal; for (let i = 0; i < P0.count; i++) { const x = P0.getX(i), p = rond(x, P0.getY(i) - .010, P0.getZ(i) * s + .004), n = V(N0.getX(i), N0.getY(i), N0.getZ(i) / s).normalize().applyAxisAngle(Y, x / ROND); A.setXYZ(i, p.x, p.y, p.z); B.setXYZ(i, n.x, n.y, n.z); } A.needsUpdate = B.needsUpdate = true; ronde.computeBoundingSphere(); };
  const P = new THREE.Object3D(), porte = sac(ronde); P.position.copy(M).sub(V(...j[0])); P.quaternion.copy(lacet); P.add(porte); h.os[0].add(P);
  const T = tronc(h), B = bretelle(h, T, S, F, R, pendu.material), n = B.geometry.attributes.position.count / 2; B.bind(new THREE.Skeleton([...h.os, P], [...h.sk.boneInverses.slice(0, h.os.length).map(m => m.clone()), new THREE.Matrix4().compose(M, lacet, V(1, 1, 1)).invert()]), new THREE.Matrix4()); h.g.add(B);
  const K = corde(h, T, B, sc), chute = [0, 1, 2, 3, 4].map(k => { const r = T.filter(q => q.d && (q.x - M.x) ** 2 + (q.y - M.y) ** 2 + (q.z - M.z) ** 2 < .06 ** 2), v = V(); for (const q of r) v.add(V(...q.d[k])); return v.divideScalar(r.length || 1); }), I = h.pieces.find(m => m.userData.morceau === 'haut')?.morphTargetInfluences;   // le sac suit la veste sur laquelle il pend
  // la même, hors du corps : le sac, et la bretelle en deux brins droits
  const g = new THREE.Group(), s2 = new THREE.Group(), G = new THREE.BufferGeometry(); for (const k of ['uv', 'aux']) G.setAttribute(k, B.geometry.attributes[k]); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); G.setIndex(B.geometry.index); G.computeVertexNormals(); const brins = new THREE.Mesh(G, pendu.material); brins.frustumCulled = false; brins.receiveShadow = true; brins.userData.appui = 0; brins.layers.enable(1); const seul = sac(forme); seul.position.set(0, -.010, .004); s2.add(seul); g.add(s2, brins); g.visible = false; g.name = 'musette'; sc.add(g);
  const q = Q(), d = Q(), k = Q(), u = V(), a = V(), p = V(), v = V(), v0 = V(), p0 = V(), z = V(), c = V(), e = V(); epais(.52); const M0 = P.position.clone(), M1 = M0.clone(), L0 = lacet.clone(); let on = true, penche = false, t = 0, vt = 0, neuf = true, L = 0; { const A = B.geometry.attributes.position; for (let i = 1; i < n; i++) L += a.fromBufferAttribute(A, i * 2).distanceTo(u.fromBufferAttribute(A, i * 2 - 2)) / 2; }
  return { g, L, C, vu(oui) { if (oui !== on) { on = oui; neuf = true; } porte.visible = oui; K.o.visible = oui && penche; B.visible = oui && !penche; }, libre(oui) { g.visible = oui; }, tire(a) { P.position.copy(M1.copy(M0).applyAxisAngle(Y, -a)); lacet.setFromAxisAngle(Y, -a).multiply(L0); }, gros(v) { seul.scale.z = .52 + .62 * v; if (on) epais(.52 + .62 * v); }, hanche(p_, q_) { P.updateWorldMatrix(true, false); P.getWorldPosition(p_); P.getWorldQuaternion(q_); },
    /** Un point du milieu de la bretelle portée, dans le monde. i : de 0, au sac devant, à 1, au sac derrière. */
    point(i, r) { const o = Math.round(i * (n - 1)) * 2; B.getVertexPosition(o, r); B.getVertexPosition(o + 1, e); return r.add(e).multiplyScalar(.5).applyMatrix4(B.matrixWorld); },
    tend(H, p_, q_, m) {
      s2.position.copy(p_); s2.quaternion.copy(q_); z.set(0, 0, 1).applyQuaternion(q_); const A = G.attributes.position, l = n / 2;
      for (const s of [0, 1]) { c.set((s ? C : -C) * COUD, -.04, .012).applyQuaternion(q_).add(p_); a.crossVectors(u.copy(H).sub(c).normalize(), z).normalize().multiplyScalar(LARGE / 2); // les deux brins, à plat dans le plan du sac
        for (let i = 0; i < l; i++) { const f = i / (l - 1), r = m ? m(f) : 1, o = (s ? n - 1 - i : i) * 2; for (let b = 0; b < 2; b++) { u.copy(c).lerp(H, f).addScaledVector(a, b ? 1 : -1); if (r < 1) { B.getVertexPosition(o + b, e).applyMatrix4(B.matrixWorld); u.lerp(e, 1 - r); } A.setXYZ(o + b, u.x, u.y, u.z); } } }
      A.needsUpdate = true; G.computeVertexNormals(); g.updateMatrixWorld(true); },
    pas(dt) { if (!on || !(dt > 0) || !h.g.visible) { if (!h.g.visible) K.o.visible = false; return; } if (h.tombe) { h.tombe(); P.position.copy(M1); chute.forEach((v, k) => P.position.addScaledVector(v, I[k])); }
      // d'aplomb : le sac se redresse des trois quarts de ce dont le bassin se penche
      h.os[0].getWorldQuaternion(q); u.copy(Y).applyQuaternion(d.copy(q).invert()); const e = Math.acos(Math.min(1, Math.max(-1, u.y))); d.identity(); if (e > .002) d.setFromAxisAngle(a.crossVectors(Y, u).normalize(), Math.min(.95, e * .75));
      // il bat : un pendule accroché à la hanche, qui ne rentre pas dedans
      P.getWorldPosition(p); if (neuf || p.distanceTo(p0) > .6) { neuf = false; p0.copy(p); v0.set(0, 0, 0); t = vt = 0; } v.copy(p).sub(p0).divideScalar(dt).lerp(v0, Math.exp(-dt * 16)); z.set(0, 0, 1).applyQuaternion(k.copy(d).multiply(lacet).premultiply(q)); const f = Math.max(-5, Math.min(5, v.clone().sub(v0).dot(z) / dt)); v0.copy(v); p0.copy(p);
      const pas = Math.min(.05, dt); vt += (-61 * (t - .03) - 7 * vt - f / .17) * pas; t += vt * pas; if (t < 0) { t = 0; vt = Math.abs(vt) * .2; } if (t > .45) { t = .45; vt = 0; }
      P.quaternion.copy(d).multiply(lacet).multiply(k.setFromAxisAngle(X, -t)); P.updateMatrixWorld(true); const w = lisse((e - .12) / .25); penche = w > .001; K.o.visible = penche; B.visible = !penche; if (penche) K.pose(w); } };
}
