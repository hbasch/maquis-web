// Le décor du convoi, fait de formes simples aux couleurs du camp. Une fonction par objet (route, camion, arbres, rochers,
// explosion) : le fil du rendu réaliste peut les remplacer une par une par des objets venus d'Unreal.
import * as THREE from 'three';
import * as R from './regles.js';
import { forme } from '../forme.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const bruit = (x, z) => { const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = hash(i, k), b = hash(i + 1, k), c = hash(i, k + 1), d = hash(i + 1, k + 1), s = t => t * t * (3 - 2 * t); return a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v); };
let graine = 7; const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;

const Y_REPLI = Math.pow(R.ROUTE - R.REPLI[1], 1.25) * .16 + R.REPLI[0] * .012;
/** Le relief : une route à flanc, un talus qui monte au nord (vers le repli), une pente qui descend au sud. */
export function relief(x, z) {
  const d = z - R.ROUTE, n = (bruit(x * .08, z * .08) - .5) * 1.6 + (bruit(x * .25 + 9, z * .25) - .5) * .35;
  const pente = d < 0 ? Math.pow(-d, 1.25) * .16 : -Math.pow(d, 1.2) * .10, plat = cl((Math.abs(d) - R.LARGE - .4) / 3), y = (pente + n) * plat + x * .012;
  // le replat du point de repli : le traîneau y tient à l'horizontale
  const e = cl((4.4 - Math.hypot(x - R.REPLI[0], z - R.REPLI[1])) / 2.6), k = e * e * (3 - 2 * e); return y + (Y_REPLI - y) * k;
}

export function monde(S, plan, haut0) {
  const g = new THREE.Group(), n = plan.h.n, ext = plan.h.ext, hg = new Float32Array(n * n);
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const x = a / (n - 1) * 2 * ext - ext, z = -(b / (n - 1) * 2 * ext - ext); hg[b * n + a] = relief(x, z); }
  const h = { n, ext }, haut = (x, z) => relief(x, z);
  g.add(sol(S, haut, ext), route(S, haut));
  const obs = [], murs = [];
  arbres(S, plan, haut, g, obs);
  for (const [p, t, k] of [[R.ABRI, [2.3, 1.9, 2.0], 1], [R.ABRI2, [1.5, 1.7, 1.15], 1], [[R.ROCHER[0] + 1.3, R.ROCHER[1] + .9], [1.9, 1.5, 1.6], 1], [[-14, 13.6], [1.2, .7, 1.0], 0], [[9.5, 6.2], [1.5, 1.0, 1.3], 0], [[-25, 7.1], [1.6, 1.1, 1.4], 0], [[14, 14.2], [1.1, .7, .9], 0]]) { const r = rocher(S, haut, p, t); g.add(r); obs.push({ ax:p[0], az:p[1], bx:p[0], bz:p[1], r:t[0] * .85, haut:1 }); }
  const fa = fanion(S, haut), rp = repli(S, haut), mt = { ax:R.REPLI[0] - .65, az:R.REPLI[1] + .15, bx:R.REPLI[0] + .65, bz:R.REPLI[1] - .15, r:.40 }; g.add(fa, rp); obs.push(mt);
  const mn = manette(S, haut); g.add(mn);
  const ch = new THREE.Group(); g.add(ch); const nv = (x, z) => haut(R.CH.x + x, R.CH.z + z) + (S.convoi?.neige(R.CH.x + x, R.CH.z + z) || 0), E = S.charge?.((x, z) => nv(x, z) - nv(0, 0)), { trou, boite, tas } = E || { trou:forme(S, new THREE.CircleGeometry(.42, 14).rotateX(-Math.PI / 2), 'braise', { ombre:false }), boite:forme(S, new THREE.BoxGeometry(.32, .22, .26), 'bois_tonneau'), tas:forme(S, new THREE.SphereGeometry(.5, 12, 6, 0, 6.3, 0, 1.2).scale(1, .32, .8), 'brun', { ombre:false }) }; ch.add(trou, boite, tas); if (E) ch.add(E.avant); // l'avant : la pelle qui attend, plantée dans la neige
  // la charge attend à côté du fanion, sans ses fils : on la prend là pour la mettre dans le trou
  const sacoche = E ? boite.clone(true) : null; if (sacoche) { sacoche.traverse(m => { if (m.isMesh && m.material.color?.getHexString() === '141414') m.visible = false; }); sacoche.rotation.y = .5; g.add(sacoche); }
  let fil = null, enMain = false; const pelles = E ? [E.avant, trou.getObjectByName('pelle')] : [];
  for (const o of obs) murs.push(o);
  obs.borne = (x, z) => [cl(x, -34, 26), cl(z, -16, 17)];
  return { g, h, hg, obs, murs, traineau:rp.userData.traineau, mt, fanion:fa, sacoche,
    /** av : où en est la pelletée en cours, de 0 à 1 ; le trou se creuse et se rebouche à mesure. */
    charge(k, haut, av = 1) { const y = haut(R.CH.x, R.CH.z); if (E) { const e = nv(0, 0); for (const o of [trou, boite, tas, E.avant]) o.position.set(R.CH.x, e, R.CH.z); E.avant.visible = !enMain && k === 0; if (sacoche) { const X = R.CH.x - .72, Z = R.CH.z - 1.62; sacoche.position.set(X, haut(X, Z) + (S.convoi?.neige(X, Z) || 0) + .19, Z); } if (pelles[1]) pelles[1].visible = !enMain; const creuse = k < 2 ? k === 0 && av >= 1 ? 0 : av : 1, bouche = k >= 2 ? av : 0, plein = k === 2 && av >= 1 ? 0 : bouche; /* en rebouchant, le tas baisse et la terre remonte dans le trou ; la neige vient à la dernière pelletée */ trou.visible = k === 1 || k === 2 || k === 0 && creuse > 0 || k === 3 && plein < 1; boite.visible = k === 2; tas.visible = k >= 3 || plein > 0; if (trou.visible) trou.userData.regle(creuse * (1 - .9 * plein), creuse * (1 - .75 * plein)); tas.position.y = e - .24 * (1 - bouche); tas.getObjectByName('jetee').visible = bouche > .8; S.fosse?.(trou.visible ? creuse * (1 - plein) : 0); /* la route s'ouvre sous lui */ if (k < 0) fa.visible = false; /* le souffle a emporté le fanion */ return; } trou.visible = k >= 1; boite.visible = k === 2; tas.visible = k >= 3; trou.position.set(R.CH.x, y + .02, R.CH.z); boite.position.set(R.CH.x, y + .02, R.CH.z); tas.position.set(R.CH.x, y, R.CH.z); },
    /** La pelle est dans les mains de quelqu'un : on ne la voit plus plantée. */
    pelle(on) { enMain = on; },
    /** k : jusqu'où il est déroulé, de la charge (0) à la manette (1) */
    fil(on, haut, k = 1) { if (!on) { if (fil) fil.visible = false; return; } if (!fil) { const pts = [], C = new THREE.CatmullRomCurve3([[R.CH.x, R.CH.z], [2.35, 8.1], [2.05, 5.6], [1.35, 3.4], [-1.1, 2.15], [R.MANETTE[0] + .4, R.MANETTE[1]]].map(([x, z]) => V(x, 0, z))); /* il contourne les rochers */ for (let i = 0; i <= 44; i++) { const { x, z } = C.getPoint(i / 44), k = Math.sin(i * .9) * .05; pts.push(V(x + k, haut(x + k, z) + .012 - (S.convoi ? .034 * cl((bruit(i * .55 + 3, 7) - .42) * 6) : 0), z)); } /* on a tiré de la neige dessus : il s'y enfonce par endroits */ fil = forme(S, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .0065, 5), 'fer', { ombre:false }); g.add(fil); fil.userData.pts = pts; } fil.visible = k > .01; fil.geometry.setDrawRange(0, Math.round(90 * Math.min(1, k)) * 30); },
    /** Le point du fil le plus proche de quelqu'un, de 0 à 1, et à quelle distance. */
    long(x, z) { const l = fil?.userData.pts; if (!l) return [1, 0]; let b = 0, d = 99; l.forEach((p, i) => { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; b = i; } }); return [b / (l.length - 1), d]; },
    manette(k) { if (mn.userData.presse) mn.userData.presse(k); else mn.userData.levier.rotation.z = .5 - 1.5 * k; },
    /** L'exploseur : où est la barre, et de quel côté on se met à genou devant. */
    poste:mn.userData.barre ? { barre:mn.userData.barre, ry:mn.userData.ry, p:((s, c) => [mn.userData.x - s * .41 + c * .14, mn.userData.z - c * .41 - s * .14])(Math.sin(mn.userData.ry), Math.cos(mn.userData.ry)) } : null };
}

export function sol(S, haut, ext) {
  if (S.convoi) return S.convoi.sol(haut);   // rendu réaliste : reel/convoi.js
  const geo = new THREE.PlaneGeometry(2 * ext, 2 * ext, 127, 127).rotateX(-Math.PI / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, haut(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
  const m = forme(S, geo, 'sol', { ombre:false }), a = geo.attributes.aux; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.abs(z - R.ROUTE); a.setXYZ(i, .8 + .2 * bruit(x * .5, z * .5), cl(.25 + .6 * bruit(x * .1 + 3, z * .1) + (d < 4 ? .3 : 0)), 0); } return m;
}
/** La route forestière : de la terre claire, deux ornières plus sombres. */
export function route(S, haut) {
  if (S.convoi) return new THREE.Group();
  const g = new THREE.Group(), mk = (w, y, mat, dz = 0) => { const n = 140, geo = new THREE.PlaneGeometry(116, w, n, 2).rotateX(-Math.PI / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + R.ROUTE + dz; p.setZ(i, z); p.setY(i, haut(x, z) + y + .02 * Math.sin(x * 1.3 + z)); } geo.computeVertexNormals(); return forme(S, geo, mat, { ombre:false, t:.6 }); };
  g.add(mk(2 * R.LARGE + .7, .035, 'planche'), mk(.36, .045, 'rondin', -.78), mk(.36, .045, 'rondin', .78)); return g;
}
/** Les arbres : on reprend ceux du camp (mêmes formes, mêmes couleurs) et on les replante autour de la route. */
export function arbres(S, plan, haut, g, obs) {
  if (S.convoi) return S.convoi.arbres(haut, g, obs);
  const tous = {}; S.sc.traverse(o => { if (o.isInstancedMesh && !tous[o.name]) tous[o.name] = o; });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), libre = (x, z, r) => Math.abs(z - R.ROUTE) > r + 3.2 && [[R.CH.x, R.CH.z - 1], R.MANETTE, R.ROCHER, R.REPLI, ...R.ARRIVEE, R.ABRI].every(p => Math.hypot(p[0] - x, p[1] - z) > r + 2.2);
  const planter = (cle, nb, zone, rayon) => { const mod = plan.inst[cle]; if (!mod) return; const L = []; for (let k = 0; k < nb * 4 && L.length < nb; k++) { const x = zone[0] + alea() * (zone[1] - zone[0]), z = zone[2] + alea() * (zone[3] - zone[2]), t = mod[(alea() * mod.length) | 0], r = rayon * t[4]; if (!libre(x, z, r) || L.some(l => Math.hypot(l[0] - x, l[2] - z) < r + 1.2)) continue; L.push([x, haut(x, z) - .05, z, alea() * 6.28, t[4], t[5]]); if (rayon > .1 && Math.hypot(x + 4, z - 2) < 32) obs.push({ ax:x, az:z, bx:x, bz:z, r:rayon * t[4] * 1.1, haut:1 }); }
    for (const [nm, im] of Object.entries(tous)) { if (!nm.startsWith(cle)) continue; const n = new THREE.InstancedMesh(im.geometry, im.material, L.length); L.forEach((i, k) => { e.set(i[5], i[3], i[5] * .7); q.setFromEuler(e); M.compose(V(i[0], i[1], i[2]), q, V(i[4], i[4] * (cle.startsWith('bloc') ? .8 : 1), i[4])); n.setMatrixAt(k, M); }); n.computeBoundingSphere(); n.castShadow = im.castShadow; n.receiveShadow = true; n.frustumCulled = true; g.add(n); } };
  graine = 7;
  planter('heros1', 6, [-30, 22, -14, 18], .3); planter('grand1', 34, [-48, 40, -36, 34], .27); planter('grand2', 26, [-48, 40, -36, 34], .27); planter('grand3', 18, [-48, 40, -36, 34], .27); planter('hetre1', 10, [-40, 30, -20, 26], .17); planter('jeune1', 26, [-36, 26, -18, 22], .12); planter('jeune2', 18, [-36, 26, -18, 22], .12);
  planter('loin1', 40, [-56, 56, -56, -24], 0); planter('loin2', 40, [-56, 56, 30, 56], 0); planter('fond1', 30, [-56, -36, -40, 40], 0); planter('fond2', 30, [36, 56, -40, 40], 0);
  planter('fougere1', 140, [-34, 26, -16, 18], 0); planter('fougere2', 90, [-34, 26, -16, 18], 0); planter('herbe1', 220, [-34, 26, -16, 18], 0); planter('herbe2', 120, [-34, 26, -16, 18], 0); planter('brindille', 120, [-30, 22, -14, 16], 0); planter('bloc1', 24, [-34, 26, -16, 18], 0); planter('bloc2', 16, [-34, 26, -16, 18], 0);
}
export function rocher(S, haut, p, [a, b, c]) { if (S.convoi) return S.convoi.rocher(haut, p, [a, b, c]); const geo = new THREE.DodecahedronGeometry(1, 1), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const v = V(q.getX(i), q.getY(i), q.getZ(i)), k = .85 + .3 * hash(v.x * 3, v.z * 3 + v.y); q.setXYZ(i, v.x * k, v.y * k, v.z * k); } geo.computeVertexNormals(); const r = forme(S, geo, 'pierre', { t:.5 }); r.scale.set(a, b, c); r.position.set(p[0], haut(...p) + b * .45, p[1]); r.rotation.y = p[0]; return r; }
export function fanion(S, haut) { if (S.fanion) { const g = S.fanion(), x = R.CH.x + .25, z = R.ROUTE - R.LARGE - .35; g.position.set(x, haut(x, z) + .05, z); g.rotation.y = .5; return g; } const x = R.CH.x + .25, z = R.ROUTE - R.LARGE - .35, g = new THREE.Group(), m = forme(S, new THREE.CylinderGeometry(.02, .025, 1.3, 5), 'rondin'), f = forme(S, new THREE.PlaneGeometry(.34, .2), 'tricot2', { ombre:false }); m.position.set(x, haut(x, z) + .62, z); f.position.set(x + .18, haut(x, z) + 1.12, z); f.material.side = THREE.DoubleSide; g.add(m, f); return g; }
/** Le point de repli : le traîneau qui attend les caisses, et un tronc couché qui le cache de la route. */
export const TRONC = [R.REPLI[0] - .95, R.REPLI[1] + 1.75], TRONC2 = [TRONC[0] - 1.04, TRONC[1] - .94]; // derrière le tronc couché, d'où l'on voit la route ; le second homme, à côté
export const R_TRAINEAU = R.R_TRAINEAU, ENFONCE = .038; // les patins dans la neige
export function repli(S, haut) { const [x, z] = R.REPLI, g = new THREE.Group();
  if (S.traineau) { const t = S.traineau(); t.position.set(x, haut(x, z) + (S.convoi?.neige(x, z) || 0) - ENFONCE, z); t.rotation.y = R_TRAINEAU; const A = [x - 3.1, z + .9], B = [x - .9, z + 2.9], l = S.tronc?.(3.1, .20) || forme(S, new THREE.CylinderGeometry(.17, .21, 3.1, 14, 6).rotateZ(Math.PI / 2), 'rondin'), y = p => haut(...p) + (S.convoi?.neige(...p) || 0) + (S.tronc ? .04 : .09), a = V(A[0], y(A), A[1]), b = V(B[0], y(B), B[1]); l.position.copy(a).add(b).multiplyScalar(.5); l.quaternion.setFromUnitVectors(V(1, 0, 0), b.sub(a).normalize()); g.add(t, l); g.userData.traineau = t; return g; }
  const t = forme(S, new THREE.PlaneGeometry(2.4, 1.8, 6, 4).rotateX(-Math.PI / 2), 'toile', { ombre:false }); t.position.set(x, haut(x, z) + .04, z); t.rotation.y = .3; const l = forme(S, new THREE.CylinderGeometry(.18, .2, 3.2, 8).rotateZ(Math.PI / 2), 'rondin'); l.position.set(x + .4, haut(x, z) + .16, z + 1.4); l.rotation.y = .5; g.add(t, l); return g; }
export function manette(S, haut) { if (S.exploseur) { const [x, z] = R.MANETTE, g = new THREE.Group(), b = S.exploseur(); b.position.set(x + .45, haut(x + .45, z + .55) + (S.convoi?.neige(x + .45, z + .55) || 0) - .075, z + .55); b.rotation.y = -2.7; g.add(b); b.updateMatrixWorld(true); { const sol = (X, Z) => haut(X, Z) + (S.convoi?.neige(X, Z) || 0) + .045, F = [x + .4, z]; for (const s of [-1, 1]) { const p = b.localToWorld(V(s * .07, .222, .05)), q = b.localToWorld(V(s * .085, .215, .115)), r = b.localToWorld(V(s * .05, .06, .15)), m = [(r.x + F[0]) / 2 + s * .05, (r.z + F[1]) / 2]; g.add(forme(S, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p, q, r, V(m[0], sol(...m), m[1]), V(F[0], sol(...F), F[1])]), 30, .0055, 5), 'fer')); } } Object.assign(g.userData, { presse:b.userData.presse, barre:b.userData.barre, ry:Math.PI - 2.7, x:x + .45, z:z + .55 }); return g; } const [x, z] = R.MANETTE, g = new THREE.Group(), b = forme(S, new THREE.BoxGeometry(.32, .22, .22), 'bois_tonneau'), l = new THREE.Group(), t = forme(S, new THREE.CylinderGeometry(.015, .015, .4, 5), 'fer'), p = forme(S, new THREE.CylinderGeometry(.02, .02, .22, 5).rotateX(Math.PI / 2), 'manche'); t.position.y = .2; p.position.y = .4; l.add(t, p); l.position.y = .11; l.rotation.z = .5; b.add(l); b.position.set(x + .45, haut(x + .45, z + .55) + .11, z + .55); b.rotation.y = .4; g.add(b); g.userData.levier = l; return g; }

/** La charrette à bras de la fausse alerte : la barre que l'on pousse regarde les x croissants, l'essieu est à x = 0. */
export const ESSIEU = .56, BARRE = [1.93, .985];
export function charrette(S) {
  if (S.charrette) return S.charrette();
  const g = new THREE.Group(), add = (geo, mat, x, y, z, o) => { const m = forme(S, geo, mat, o); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.BoxGeometry(1.8, .07, .80), 'bois_tonneau', -.1, .73, 0); for (const s of [-1, 1]) add(new THREE.BoxGeometry(2.0, .06, .06), 'rondin', .95, .84, s * .37).rotation.z = .13;
  add(new THREE.CylinderGeometry(.022, .022, .82, 8).rotateX(Math.PI / 2), 'rondin', BARRE[0], BARRE[1], 0); for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(.13, .13, 1.3, 9).rotateZ(Math.PI / 2), 'rondin', -.1, i < 3 ? .90 : 1.12, i < 3 ? (i - 1) * .26 : (i - 3.5) * .26);
  g.userData.roues = [-1, 1].map(s => add(new THREE.CylinderGeometry(ESSIEU, ESSIEU, .06, 18).rotateX(Math.PI / 2), 'rondin', 0, ESSIEU, s * .505)); return g;
}
/** Le camion : un Opel à plateau bâché, gris, phares ronds. L'avant regarde les x croissants. */
export function camion(S) {
  if (S.camion) return S.camion();
  const g = new THREE.Group(), add = (geo, mat, x, y, z, o) => { const m = forme(S, geo, mat, o); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.BoxGeometry(6.2, .22, 1.5), 'fer', 0, .62, 0); // châssis
  add(new THREE.BoxGeometry(3.4, .55, 2.2), 'ardoise', -1.35, 1.05, 0); // plateau
  add(new THREE.BoxGeometry(3.4, .85, 2.16), 'toile', -1.35, 1.75, 0); // la bâche : ridelles de toile
  add(new THREE.CylinderGeometry(1.08, 1.08, 3.4, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), 'toile', -1.35, 2.17, 0).scale.set(1, .38, 1); // et son toit arrondi
  add(new THREE.BoxGeometry(1.35, 1.25, 2.0), 'ardoise', 1.05, 1.55, 0); // cabine
  add(new THREE.BoxGeometry(.04, .5, 1.6), 'verre', 1.74, 1.85, 0, { ombre:false }); // pare-brise
  add(new THREE.BoxGeometry(1.4, .75, 1.15), 'ardoise', 2.35, 1.25, 0); // capot
  add(new THREE.BoxGeometry(.06, .66, 1.0), 'fer', 3.07, 1.2, 0); // calandre
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(1.5, .12, .5), 'ardoise', 2.3, .9, s * .88); const p = add(new THREE.CylinderGeometry(.13, .13, .12, 12).rotateZ(Math.PI / 2), 'lampe', 3.05, 1.12, s * .62, { ombre:false }); p.material = p.material; }
  const roues = []; for (const [x, z] of [[2.2, 1], [2.2, -1], [-1.9, 1], [-1.9, -1], [-.9, 1], [-.9, -1]]) { const r = add(new THREE.CylinderGeometry(.45, .45, .28, 14).rotateX(Math.PI / 2), 'fer', x, .45, z * .88); roues.push(r); }
  g.userData.roues = roues; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}

// lumière de passage : prêtée par le rendu réaliste (S.lueur), sinon une vraie lampe
const lueur = (S, ...a) => S.lueur?.(...a) || new THREE.PointLight(...a);
/** L'explosion : un éclair, une boule qui gonfle, des éclats, puis la fumée. */
export function explosion(S, p) {
  if (S.boum) return S.boum.explosion(p);
  const g = new THREE.Group(); S.sc.add(g); const flash = lueur(S, '#ffb35a', 0, 30, 1.6); flash.position.set(p[0], p[1] + 1.2, p[2]); g.add(flash);
  const boule = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color:'#ffd9a0', transparent:true, depthWrite:false })); boule.position.set(...p); g.add(boule);
  const eclats = Array.from({ length:16 }, (_, i) => { const m = forme(S, new THREE.BoxGeometry(.12 + .1 * hash(i, 1), .05, .1), i % 3 ? 'brun' : 'pierre'); m.position.set(...p); m.v = V((hash(i, 2) - .5) * 9, 5 + 7 * hash(i, 3), (hash(i, 4) - .5) * 9); g.add(m); return m; });
  const fumee = fum(g, p, 18, 1.4); let t = 0;
  return { pas(dt) { t += dt; flash.intensity = 60 * Math.exp(-t * 6); boule.scale.setScalar(.5 + 4.2 * (1 - Math.exp(-t * 7))); boule.material.opacity = Math.max(0, 1 - t * 2.2); boule.visible = t < .6; for (const m of eclats) { if (m.position.y < p[1] && t > .2) continue; m.v.y -= 9.8 * dt; m.position.addScaledVector(m.v, dt); m.rotation.x += dt * 9; } fumee.pas(dt, t); if (t > 30) this.fin(); }, fin() { this.mort = true; S.sc.remove(g); } };
}
/** Sous un petit feu : bûches croisées, braises, neige fondue et noircie. */
let SOL; function foyer(S, g, p) {
  if (!SOL) { const n = 64, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / 31.5 - 1, y = j / 31.5 - 1, r = Math.hypot(x, y) + .5 * (bruit(i * .13, j * .13) - .5), a = cl((1 - r) / .45); d.set([30, 24, 20, 235 * a], (j * n + i) * 4); }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; SOL = new THREE.MeshBasicMaterial({ map:t, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4 }); }
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.1).rotateX(-Math.PI / 2), SOL); sol.position.set(p[0], p[1] - .02, p[2]); sol.renderOrder = 2; g.add(sol);
  for (let i = 0; i < 5; i++) { const b = forme(S, new THREE.CylinderGeometry(.045 + .02 * hash(i, 3), .05 + .02 * hash(i, 4), .78, 8).rotateZ(Math.PI / 2), 'rondin'); b.position.set(p[0], p[1] + .03 * i, p[2]); b.rotation.set(0, i * 1.05 + hash(i, 1) * .5, (hash(i, 2) - .5) * .35); g.add(b); }
  const br = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.035, 0), new THREE.MeshBasicMaterial({ color:'#ff6a1c' }), 26), M = new THREE.Matrix4(); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .34 * Math.sqrt(i / 26); M.makeTranslation(p[0] + Math.cos(a) * r, p[1] + .0 + .03 * hash(i, 9), p[2] + Math.sin(a) * r); br.setMatrixAt(i, M); } g.add(br);
}
/** Un feu qui dure : flammes qui battent et une colonne de fumée. base : d'où il part, s'il ne brûle pas par terre sur ses bûches (le camion, une caisse). */
export function feu(S, p, k = 1, base = null) {
  if (S.boum && base) return S.boum.brasier(p, k, base);
  const g = new THREE.Group(); S.sc.add(g); const F = S.flammes?.[0], fl = []; // les flammes mêmes du feu de camp, plus grandes
  if (S.petitFeu && k < .6) S.petitFeu(g, p, k); else { if (S.lueur && k < .6) foyer(S, g, p); for (let i = 0; i < 9; i++) { const f = F ? new THREE.Mesh(F.geometry, F.material) : new THREE.Mesh(new THREE.ConeGeometry(.35 * k, 1.4 * k, 6, 1, true), new THREE.MeshBasicMaterial({ color:'#ff9a3a' })); const s = (S.lueur && k < .6 ? .55 + 1.35 * hash(i, 7) ** 1.6 : 1.1 + .9 * hash(i, 7)) * k; f.scale.set(s, s * 1.3, 1); f.position.set(p[0] + (hash(i, 5) - .5) * (S.lueur && k < .6 ? 1.5 : 2.6) * k, p[1] - .1, p[2] + (hash(i, 6) - .5) * 1.4 * k); f.y0 = f.position.y; f.s0 = s; f.renderOrder = 6; f.frustumCulled = false; g.add(f); fl.push(f); } }
  const vif = (S.petitFeu && k < .6 ? 18.5 : 8) * k, l = lueur(S, '#ffa050', vif, 14, 1.8); l.position.set(p[0], p[1] + (S.lueur && k < .6 ? 1.1 : 1.5), p[2]); g.add(l); const fumee = fum(g, [p[0], p[1] + 1, p[2]], k < .6 ? 24 : 14, Math.max(.45, k));
  const N = g.userData.nappes, prend = v => { const m = N ? Math.min(1, .10 + (v / 2.6) ** 1.5 * .9) : 1; N?.forEach(f => { f.scale.y = f.userData.h * m; }); return m; }; prend(0); // on vient de l'allumer : il prend en deux ou trois secondes
  let t = 0; return { g, pas(dt) { t += dt; const pr = prend(t); fl.forEach((f, i) => { const s = .85 + .2 * Math.sin(t * (5 + i) + i * 2); f.scale.y = f.s0 * 1.3 * s; }); l.intensity = vif * pr * (S.lueur ? .98 + .13 * Math.sin(t * 11.3 + p[0]) + .08 * Math.sin(t * 23.7 + 2 * p[2]) + .07 * Math.sin(t * 4.9 + p[0] + p[2]) : .8 + .25 * Math.sin(t * 17)); fumee.pas(dt, t); }, fin() { this.mort = true; S.sc.remove(g); } };
}
let ROND; // une bouffée aux bords doux
const bouffee = () => { if (ROND) return ROND; const n = 64, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / 31.5 - 1, y = j / 31.5 - 1, r = Math.hypot(x, y) + .35 * (bruit(i * .11, j * .11) - .5), a = cl(1 - r / .9); d.set([255, 255, 255, 255 * a * a * (3 - 2 * a) * .8], (j * n + i) * 4); } ROND = new THREE.DataTexture(d, n, n); ROND.magFilter = ROND.minFilter = THREE.LinearFilter; ROND.needsUpdate = true; return ROND; };
function fum(g, p, n, k) {
  // un petit feu : la fumée part du bout des flammes, éclairée par elles, monte droit, puis se couche dans le vent et se déchire ; jamais un faisceau aux bords droits
  const petit = k < .6, op = petit ? .13 : .55, pas_ = petit ? .16 : .45, chaud = new THREE.Color('#a8683a'), froid = new THREE.Color('#33353b');
  const m = Array.from({ length:n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:bouffee(), color:petit ? '#4a4c52' : '#5d5853', transparent:true, opacity:0, depthWrite:false })); s.position.set(...p); s.t0 = i * pas_; s.a = hash(i, 5) - .5; s.b = hash(i, 11) - .5; s.c = hash(i, 17); s.material.rotation = s.c * 6.28; g.add(s); return s; });
  return { pas(dt, t) { for (const s of m) { const a = ((t - s.t0) % (n * pas_)); if (t < s.t0) continue; const u = a / (n * pas_); if (petit) { const h = u * 9 * k, e = Math.min(1, u * 2.2); s.position.set(p[0] + (s.a * 1.5 + .45 * Math.sin(u * 7 + s.t0 * 1.9 + p[0])) * e * e, p[1] - .42 + h * (1 - .18 * u) + s.b * .5 * e, p[2] + 3.1 * u ** 1.7 + (s.c - .5) * 1.1 * e); s.scale.setScalar((.55 + u * 3.2) * k * (.65 + s.c * .8)); s.material.rotation += dt * .25 * s.a; s.material.color.lerpColors(chaud, froid, cl((h - .15) / 1.5)); s.material.opacity = op * cl(u / .06) * (1 - u) ** 1.35 * (.35 + 1.1 * cl(bruit(s.t0 * 2.3 + t * .11, p[0] + u * 3) * 1.6 - .3)) * (1 + 1.1 * (1 - cl(h / 1.2))); continue; } s.position.set(p[0] + Math.sin(u * 3 + s.t0 * (petit ? .6 : 1)) * (petit ? .35 : .8) * u, p[1] + u * 9 * k, p[2] + u * 2.5); s.scale.setScalar((.8 + u * 4) * k); s.material.opacity = op * Math.sin(Math.PI * u) * (1 - u * .3); } } };
}
