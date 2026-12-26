// Ce qui reste quand on a fini : la caisse de godillots ouverte, un feu éteint avec ses bûches noires ; la soie roulée sous ses branches vient de soies.js.
// Et les pierres qu'on pose en rond avant d'allumer. Branché sur S (S.caissePleine, S.feuMort, S.pierres) ; tout est dessiné une fois au chargement, rien ne se prépare en cours de partie.
import * as THREE from 'three';
import { Tas, soulier } from './cuisine.js';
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
  const C = caissePleine(), R0 = S.rouleau(), P = pierres(O, mx), g = new THREE.Group(); g.add(C.clone(), R0, feuMort()); if (P) { g.add(P.clone()); S.pierres = () => P.clone(); }
  g.traverse(o => { if (o.isMesh) { o.userData.garde = true; o.visible = false; o.frustumCulled = false; } }); g.position.y = -50; S.sc.add(g); // dessinés une fois au chargement
  Object.assign(S, { caissePleine:() => { const g = C.clone(), n = g.children.length; g.userData = { h:C.userData.h, paires:C.userData.paires.map(p => g.children[C.children.indexOf(p)]) }; return g; }, feuMort });
}
