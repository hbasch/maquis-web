// Novembre : le bois de l'hiver, fendu et rangé sous la tôle, contre le mur de rondins. Modèle : la cabane des Carteaux (camp C3), où le tas monte à hauteur de hanche.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as L from './lieux.js';

const DE = .40, A = 2.78, PAS = .222, RANG = .106, RANGS = 9, PIQUETS = [L.PILE.y - .45, L.PILE.y + .45], MURS = [segment(L.PILE.x, DE, A, .24), segment(L.SKIS.u + .27, L.SKIS.v - .22, L.SKIS.v + .22, .20)]; // le tas, et les skis au coin de l'abri
function segment(u, v, w, r) { const a = L.abri(u, v), b = L.abri(u, w); return { ax:a[0], az:a[1], bx:b[0], bz:b[1], r, haut:0 }; }
const hasard = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

/** Une seule pièce, faite au chargement et gardée cachée. Rend une fonction : le tas est là, ou pas ; vrai si quelque chose a changé. */
export function bucher(j) {
  const tas = new THREE.Group(); tas.name = 'bucher'; tas.visible = false; tas.userData.sur = j.S.sc.getObjectByName('reserve_bois'); j.S.sc.add(tas);
  const pose = (g, nom) => { const o = new THREE.Mesh(g, j.S.get(nom)); o.castShadow = o.receiveShadow = true; o.layers.enable(1); tas.add(o); };
  if (j.T.tas) { const [x, z] = L.abri(0, 0); tas.position.set(x, 0, z); tas.rotation.y = L.RY_ABRI; for (const [g, nom] of j.T.tas) pose(g, nom); } // tombé dans un calcul de chocs, dans le repère de l'abri (blender/reel/buches.py)
  else empile(j, pose);
  return on => { if (tas.visible === on) return false; tas.visible = on; if (j.S.skis) j.S.skis.visible = on; if (j.S.boite) j.S.boite.g.visible = on; for (const m of j.S.skis ? MURS : MURS.slice(0, 1)) { const i = j.obs.indexOf(m); if (on && i < 0) j.obs.push(m); else if (!on && i >= 0) j.obs.splice(i, 1); } return true; };
}
/** Sans ce calcul : des moitiés rangées une à une. */
function empile(j, pose) {
  const parts = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(); let n = 0;
  for (let r = 0; r < RANGS; r++) for (let y = DE + PAS * .5 + r * .05 + (r % 2 ? PAS * .5 : 0); y < A - PAS * .4 - r * .05; y += PAS) {
    const h = k => hasard(n * 5 + k) - .5; n++;
    if (PIQUETS.some(v => Math.abs(v - y) < .12) || r === RANGS - 1 && h(1) > .12) continue; // les deux piquets traversent le tas ; le rang du dessus n'est pas fini
    const [x, z] = L.abri(L.PILE.x + h(2) * .07, y + h(3) * .03), g = 1 + h(4) * .20;
    e.set(n % 2 ? Math.PI : 0, L.PILE.r + h(3) * .12, h(1) * .05); q.setFromEuler(e); p.set(x, j.haut(...L.abri(L.PILE.x, y)) + .10 + r * RANG + h(5) * .012, z); s.set(1 + h(2) * .16, g, g); m.compose(p, q, s);
    for (const [geo, nom] of j.T['demi' + n % 2]) { const c = geo.clone().applyMatrix4(m), a = c.attributes.aux; for (let i = 0; i < a.count; i++) a.setY(i, hasard(n)); if (!parts.has(nom)) parts.set(nom, []); parts.get(nom).push(c); }
  }
  for (const [nom, l] of parts) pose(mergeGeometries(l), nom);
}
