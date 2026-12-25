// Ce qui reste quand on a fini : la caisse de godillots ouverte, la soie roulée sous une branche de sapin, un feu éteint avec ses bûches noires.
// Et les pierres qu'on pose en rond avant d'allumer. Branché sur S (S.caissePleine, S.rouleau, S.feuMort, S.pierres) ; tout est dessiné une fois au chargement, rien ne se prépare en cours de partie.
import * as THREE from 'three';
import { Tas, soulier } from './cuisine.js';
import { dehors, soieSol } from './armee.js';
import { boisCaisse, caisse } from './caisses.js';
import { lit } from './braises.js';
import { mat } from './matieres.js';
const PI = Math.PI;
/** Une petite caisse sans son couvercle : deux paires dedans, debout, le couvercle appuyé contre un grand côté. userData.paires : à cacher à mesure qu'on les prend. */
function caissePleine() {
  const g = caisse(0, true), H = g.userData.h, b = boisCaisse(), paires = [-1, 1].map(s => { const t = new Tas(); for (const q of [-1, 1]) soulier(t, q); const p = t.finir(); p.scale.set(.90, 1.34, .94); p.position.set(s * .137, .070, s * .006); p.rotation.y = s < 0 ? PI + .05 : -.04; g.add(p); return p; });
  const f = new Tas(); f.boite(.54, .012, .34, b, 0, -.012, 0); g.add(f.finir()); // le carton entre deux couches : on ne voit pas le fond
  const c = new Tas(); for (let i = 0; i < 3; i++) c.boite(.60, .017, .128, b, 0, 0, -.133 + i * .133, undefined, .002); for (const s of [-1, 1]) c.boite(.062, .016, .40, b, s * .225, .016, 0, undefined, .002);
  const l = c.finir(); l.position.set(.03, -H / 2 + .185, .272); l.rotation.set(1.22, .03, 0, 'YXZ'); g.add(l); g.userData.paires = paires; return g;
}
/** La soie roulée et ficelée avec ses suspentes. */
function rouleau() {
  const t = new Tas(), D = .34, geo = new THREE.CylinderGeometry(1, 1, 2 * D, 52, 44, true).rotateZ(PI / 2), p = geo.attributes.position, lie = [-.16, .17], corde = dehors('corde', { color:'#a39d8c', roughness:.9 }, '');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), a = Math.atan2(p.getZ(i), p.getY(i)); let r = .128 * (1 + .075 * Math.sin(3 * a + 1.1 + x * 2.4) + .05 * Math.sin(5 * a - x * 7) + .035 * Math.sin(9 * a + x * 16) + .022 * Math.sin(17 * a - x * 31));
    for (const l of lie) r *= 1 - .27 * Math.exp(-(((x - l) / .034) ** 2)); r *= 1 - .34 * Math.max(0, (Math.abs(x) - .24) / .10) ** 1.6; p.setXYZ(i, x + .016 * Math.sin(3 * a + 2) * Math.sign(x) * Math.max(0, Math.abs(x) / D - .6), Math.cos(a) * r * .86, Math.sin(a) * r * 1.10);
  }
  geo.computeVertexNormals(); t.add(geo, soieSol()); for (const s of [-1, 1]) t.add(new THREE.SphereGeometry(.088, 22, 14).scale(.34, .84, 1.08), soieSol(), s * (D - .012), 0, 0);
  for (const l of lie) { for (const e of [-.008, .006]) t.add(new THREE.TorusGeometry(.0985, .0050, 6, 36).rotateY(PI / 2).scale(1, .87, 1.10), corde, l + e, 0, 0); t.tube([[l, .088, .010], [l + .030, .104, .030], [l + .055, .074, .062], [l + .050, .030, .098]], .0045, corde, 12, 5); }
  const g = new THREE.Group(), c = t.finir(); c.position.y = .085; g.add(c); return g;
}
/** Un feu qu'on vient d'éteindre : la même étoile de bûches, froide, à peine une braise dans les fentes. */
const froid = {}, FROID = { value:.010 }, eteinte = n => froid[n] ||= (() => { const v = mat(n), m = v.clone(); m.onBeforeCompile = s => { v.onBeforeCompile(s); s.uniforms.uBra = FROID; }; m.customProgramCacheKey = v.customProgramCacheKey; m.forceSinglePass = v.forceSinglePass; return m; })();
let FEU; function feuMort(i = 0) { FEU ||= (() => { const g = lit(new THREE.Group(), [0, 0, 0], { vif:true, r:.66, graine:31, charbons:44 }); g.traverse(o => { if (o.isMesh) o.material = eteinte(o.name === 'cendres' ? 'cendres_vif' : 'tison_vif'); }); return g; })(); const o = FEU.clone(); o.rotation.y = i * 1.9; return o; }
/** Huit pierres en rond, prises aux rochers du décor. */
function pierres(O, mx) {
  const P = [0, 1, 2, 3, 4, 5, 6].map(k => O['rock_moss_set_02_' + k]?.[0]).filter(Boolean), M = new THREE.Matrix4(), g = new THREE.Group(); if (!P.length) return null;
  const T = P.map(p => { const b = new THREE.Box3().setFromBufferAttribute(p.geometry.attributes.position).applyMatrix4(p.userData.centre).getSize(new THREE.Vector3()); return Math.max(b.x, b.y, b.z); });
  for (let i = 0; i < 8; i++) { const k = i % P.length, a = i / 8 * 2 * PI + .12 * Math.sin(i * 5), r = .50 + .03 * Math.sin(i * 3 + 1), m = new THREE.Mesh(P[k].geometry, mx(P[k].material, .25, .75)); M.compose(new THREE.Vector3(Math.cos(a) * r, -.035, Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(.2 * Math.sin(i), i * 2.3, .2 * Math.cos(i * 2))), new THREE.Vector3().setScalar((.215 + .04 * Math.sin(i * 7)) / T[k])).multiply(P[k].userData.centre).decompose(m.position, m.quaternion, m.scale); m.castShadow = m.receiveShadow = true; m.layers.enable(1); g.add(m); }
  return g;
}
export function restes({ S, O, mx }) {
  const C = caissePleine(), R0 = rouleau(), P = pierres(O, mx), g = new THREE.Group(); g.add(C.clone(), R0.clone(), feuMort()); if (P) { g.add(P.clone()); S.pierres = () => P.clone(); }
  g.traverse(o => { if (o.isMesh) { o.userData.garde = true; o.visible = false; o.frustumCulled = false; } }); g.position.y = -50; S.sc.add(g); // dessinés une fois au chargement
  Object.assign(S, { caissePleine:() => { const g = C.clone(), n = g.children.length; g.userData = { h:C.userData.h, paires:C.userData.paires.map(p => g.children[C.children.indexOf(p)]) }; return g; }, rouleau:() => R0.clone(), feuMort });
}
