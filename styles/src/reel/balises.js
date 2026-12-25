// Les quatre feux de la clairière, avant qu'on les allume : le tas où l'on se sert, le fagot dans les bras, le petit bûcher dans son rond de pierres.
// Les bûches s'y couchent en étoile exactement où brûleront celles du feu (braises.js) ; des branches sèches se dressent par-dessus et partent les premières.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat } from './matieres.js'; import { BUCHES, lit } from './braises.js'; import { CLAIRIERE } from '../jeu/histoire.js'; import { FEU as LEON, AU_FEU } from '../jeu/leon.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), E = new THREE.Vector3(), lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hasard = g => () => (g = g * 48271 % 2147483647) / 2147483647;
/** De combien est tournée l'étoile du feu posé en (x, z) : la même, éteint ou allumé. */
export const etoile = (x, z) => (x * 2.7 + z * 1.9) % 6.2832;

/** Un rondin scié d'un mètre, couché selon x, de rayon 1 : [l'écorce, les deux bouts], d'un même contour. On lui donne sa longueur et sa grosseur en le posant. */
function rondin(al) {
  const N = 13, T = 7, f = [al() * 6, al() * 6, al() * 6], k = (w, h) => 1 + .075 * Math.sin(w * 2 + f[0]) + .045 * Math.sin(w * 5 + h * 5 + f[1]) + .04 * Math.sin(h * 13 + f[2] + w), arc = [(al() - .5) * .5, (al() - .5) * .5], pt = (w, h, r = 1) => { const c = Math.sin(h * Math.PI), q = k(w, h) * r; return [h - .5, Math.cos(w) * q + arc[0] * c, Math.sin(w) * q + arc[1] * c]; };
  const faire = (p, uv, ix, a) => { const g = new THREE.BufferGeometry(), n = p.length / 3, t = new Float32Array(n * 3); for (let i = 0; i < n; i++) t.set(a, i * 3); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aux', new THREE.BufferAttribute(t, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const p = [], u = [], ix = [], q = [], w = [], jx = []; for (let j = 0; j <= T; j++) for (let i = 0; i <= N; i++) { p.push(...pt(i / N * 6.2832, j / T)); u.push(i / N, j / T * .6); if (i < N && j < T) { const o = j * (N + 1) + i, b = o + N + 1; ix.push(o, o + 1, b, o + 1, b + 1, b); } }
  for (const h of [0, 1]) { const c = q.length / 3; q.push(...pt(0, h, 0)); w.push(.5, .5); for (let i = 0; i <= N; i++) { const a = i / N * 6.2832; q.push(...pt(a, h, .985)); w.push(.5 + .485 * Math.cos(a), .5 + .485 * Math.sin(a)); if (i < N) jx.push(c, c + 1 + (h ? i : i + 1), c + 1 + (h ? i + 1 : i)); } }
  return [faire(p, u, ix, [.95, .5, 0]), faire(q, w, jx, [.95, .55, 1])];
}
const pose = (x, y, z, rx, ry, rz) => ({ p:V(x, y, z), q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')) }), entre = (a, b, tour) => ({ p:a.clone().add(b).multiplyScalar(.5), q:new THREE.Quaternion().setFromUnitVectors(X, b.clone().sub(a).normalize()).multiply(Q.setFromAxisAngle(X, tour)), l:a.distanceTo(b) });

export function balises({ S, O, mx }) {
  const al = hasard(97), sc = S.sc, [ecorce, bouts] = rondin(al), { droites, sechee } = S.recolte, NB = BUCHES.length, NR = 6, Y = -.05; // l'objet posé est tenu 5 cm au-dessus du sol (jours_vue.js)
  const maille = (g, m, n, un = true) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.layers.enable(1); o.userData.unParUn = un; return o; }; // un : chacun assombrit la neige sous lui (appui.js)
  // dans les bras : trois bûches, deux dessus, une au creux, et les branches par-dessus ; [hauteur, avancée] de chacune
  const BRAS = [[0, .030], [.056, .064], [0, -.046], [.058, -.008], [.001, .100], [.106, .030]], porte = BUCHES.map(([, r0, r1, , , e], i) => ({ ...pose((al() - .5) * .07, BRAS[i][0] - .070, BRAS[i][1] + .03, i * 1.7, (al() - .5) * .14 + (i % 2 ? Math.PI : 0), (al() - .5) * .05), l:r1 - r0, e }));
  const porteR = Array.from({ length:NR }, (_, i) => ({ ...pose((al() - .5) * .10, .075 + .018 * i - .02 * Math.abs(i - 2.5), .03 + (i - 2.5) * .028, i * 1.1, (al() - .5) * .34 + (i % 2 ? Math.PI : 0), (al() - .5) * .10), l:.70, e:.62 }));
  // à terre, pour chaque feu : l'étoile de bûches, puis les branches dressées, prises entre elles
  const terre = CLAIRIERE.feux.map(([x, z], n) => { const T = etoile(x, z), h = hasard(53 + n * 7), p = (a, d, y) => V(Math.cos(a + T) * d, y + Y, -Math.sin(a + T) * d);
    const B = BUCHES.map(([a, r0, r1, h0, h1, e], i) => ({ ...entre(p(a, r0, h0), p(a, r1, h1), i * 1.7), e })), R = Array.from({ length:NR }, (_, i) => { const a = .95 + i * 1.05 + (h() - .5) * .5, r = .27 + .09 * h(), o = 2.4 + (h() - .5) * 1.4; return { ...entre(p(a, r, .035), p(a + o, .05 + .05 * h(), .36 + .10 * h()), h() * 6), e:.62 }; }); return { B, R }; });
  const place = (im, i, a, b, t, saut = 0) => { P.copy(a.p).lerp(b.p, t); P.y += saut * 4 * t * (1 - t); Q.copy(a.q).slerp(b.q, t); const l = a.l + (b.l - a.l) * t; im.setMatrixAt(i, M.compose(P, Q, E.set(l, a.e, a.e))); };
  /** Range le bois : u, les secondes depuis qu'on l'a lâché (moins que zéro : dans les bras). nb, nr : combien de bûches et de branches sont là. */
  const ranger = (g, i, u, nb = NB, nr = NR) => { const [a, b, r] = g.children, T = terre[i ?? 0]; for (let k = 0; k < NB; k++) { const t = lis(.02 + k * .05, .34 + k * .05, u); place(a, k, porte[k], T.B[k], t, .05); place(b, k, porte[k], T.B[k], t, .05); } for (let k = 0; k < NR; k++) place(r, k, porteR[k], T.R[k], lis(ATTEND + k * .07, ATTEND + .38 + k * .07, u), .10); a.count = b.count = nb; r.count = nr; for (const o of g.children) { o.instanceMatrix.needsUpdate = true; o.boundingBox = o.boundingSphere = null; } };
  const ATTEND = .95, FINI = 1.9; // les branches attendent le second geste
  const bois = () => { const g = new THREE.Group(); g.add(maille(ecorce, mat('tison'), NB), maille(bouts, mat('bout'), NB, false), maille(droites[0], sechee[0], NR)); return g; };
  /** Le fagot d'un feu, des bras au rond de pierres. etat, à chaque image : l'objet du jeu, s'il est allumé, et le temps passé. */
  S.fagotin = () => {
    const g = bois(); let u = -1, lache = null, avant; ranger(g, 0, -1);
    g.userData.etat = (o, allume, dt, joueurs) => {
      if (o.e !== 'monte') { if (lache !== null) { lache = null; u = -1; ranger(g, 0, -1); } if (avant === undefined && o.x === undefined) { const [x, z] = CLAIRIERE.tas; g.position.set(x, S.surface(x, z) + .30, z); g.rotation.y = joueurs?.find(j => j[0] === o.p)?.[1]?.ry || 0; } avant = o.e; return; } // il part du tas, pas du milieu du camp
      if (lache === null) { lache = 0; u = avant === undefined ? 9 : 0; ranger(g, o.i, u); } // celui des autres est déjà monté
      if (u < FINI) { u += dt; ranger(g, o.i, u); }
      avant = o.e; g.children[0].visible = g.children[1].visible = !allume; g.children[2].count = allume ? Math.max(0, Math.round(NR * (1 - lis(1.2, 5, lache += dt)))) : g.children[2].count; };
    return g; };

  // ---------- le rond de pierres : ramassées dans le bois, toutes différentes, enfoncées dans la neige entre les bûches
  const roches = [0, 1, 2, 3, 4, 5, 6].map(k => O['rock_moss_set_02_' + k][0]).map(m => { const g = m.geometry.clone().applyMatrix4(m.userData.centre); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(V()), d = 1 / Math.max(b.max.x - b.min.x, b.max.z - b.min.z); g.translate(-c.x, -b.min.y, -c.z); g.scale(d, d, d); return { g, h:(b.max.y - b.min.y) * d }; }), pierre = mx(O.rock_moss_set_02_0[0].material, .8, .66);
  const eteint = lit(new THREE.Group(), [0, 0, 0], { r:.46, graine:31, charbons:36 }); // après : les mêmes bûches, noires
  S.rond = i => {
    const [x, z] = CLAIRIERE.feux[i], g = new THREE.Group(), T = etoile(x, z), h = hasard(211 + i * 31), A = BUCHES.map(b => b[0]), l = [], fond = eteint.clone(); fond.position.set(0, 0, 0); fond.rotation.y = T; fond.visible = false; g.add(fond);
    for (let k = 0; k < NB; k++) { const a0 = A[k], a1 = k + 1 < NB ? A[k + 1] : A[0] + 6.2832, n = a1 - a0 > .95 ? 2 : 1; for (let j = 0; j < n; j++) l.push(a0 + (a1 - a0) * (j + 1) / (n + 1) + (h() - .5) * .16); }
    const par = {}; l.forEach((a, k) => { const q = (i * 3 + k * 2 + (k / 7 | 0)) % 7, s = .15 + .11 * h() ** 1.5, r = .50 + .07 * h(), px = Math.cos(a + T) * r, pz = -Math.sin(a + T) * r; if (i === LEON && Math.hypot(x + px - AU_FEU[0], z + pz - AU_FEU[1]) < .34) return; /* ses pieds */ (par[q] ||= []).push([px, S.surface(x + px, z + pz) - S.surface(x, z) - roches[q].h * s * (.24 + .16 * h()), pz, h() * 6.2832, s]); });
    for (const q in par) { const im = maille(roches[q].g, pierre, par[q].length); par[q].forEach(([px, py, pz, a, s], k) => im.setMatrixAt(k, M.compose(P.set(px, py, pz), Q.setFromEuler(new THREE.Euler((h() - .5) * .3, a, (h() - .5) * .3)), E.set(s, s * (.85 + .3 * h()), s)))); g.add(im); }
    // celui de Léon est commencé quand on arrive : il y travaille
    let debut = null; if (i === LEON) { debut = bois(); debut.position.y = -Y; ranger(debut, i, 9, 4, 2); g.add(debut); }
    let vu = false; g.userData.etat = (monte, allume) => { if (debut) debut.visible = !monte; if (allume) vu = true; fond.visible = vu && !allume; };
    return g; };

  // ---------- le tas : trois brassées de rondins sciés, la neige dessus, et des branches jetées contre
  S.tasBois = () => {
    const g = new THREE.Group(), h = hasard(17), rangs = [6, 5, 4, 3], l = []; let y = .05; rangs.forEach((n, r) => { for (let k = 0; k < n; k++) l.push([(h() - .5) * .07, y + (h() - .5) * .012, (k - (n - 1) / 2) * .108 + (h() - .5) * .012, h() * 6, (h() - .5) * .10 + (h() > .5 ? Math.PI : 0), .60 + .10 * h(), .046 + .012 * h()]); y += .088; });
    const m = [ecorce, bouts].map((geo, k) => { const o = maille(geo, mat(k ? 'bout' : 'rondin'), l.length, !k); l.forEach(([a, b, c, rx, ry, L, e], i) => o.setMatrixAt(i, M.compose(P.set(a, b, c), Q.setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), E.set(L, e, e)))); g.add(o); return o; });
    const b = maille(droites[1], sechee[1], 7); for (let i = 0; i < 7; i++) b.setMatrixAt(i, M.compose(P.set(.56 + .045 * i, .06 + .05 * (i % 3), (h() - .5) * .3 - .1), Q.setFromEuler(new THREE.Euler(i, 1.57 + (h() - .5) * .5, (h() - .5) * .12, 'YXZ')), E.set(.85, .7, .7))); g.add(b);
    /** n : les brassées qui restent, de 0 à 3. Celles du dessus partent d'abord. */
    g.userData.n = n => { const c = n >= 3 ? 18 : n === 2 ? 13 : n === 1 ? 8 : 4; if (m[0].count !== c) { for (const o of m) { o.count = c; o.boundingBox = o.boundingSphere = null; } b.count = 2 + Math.min(3, n) + (n > 2 ? 2 : 0); } };
    return g; };
  const r = new THREE.Group(); r.add(bois(), S.rond(0), S.tasBois()); r.visible = false; r.name = 'reserve'; sc.add(r); // leurs programmes se préparent au chargement
}
