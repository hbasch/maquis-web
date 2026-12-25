// Se jeter à plat ventre dans la neige : le bassin, le dos et les jambes sont posés ici ; les bras, les mains et la tête gardent la direction
// qu'ils ont debout quand l'homme vise. Les os n'ont pas de rotation au repos : une direction se donne donc dans le repère de l'homme (il regarde les z croissants).
import * as THREE from 'three';
const Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), POS = new THREE.Vector3(), l = new THREE.Quaternion(), v = new THREE.Quaternion();
const poses = [], HAUT = new THREE.Vector3(0, 1, 0), PENTE = new THREE.Quaternion(), VISE = new THREE.Quaternion();
/** Les directions propres à chacun : jambes plus ou moins ouvertes, un genou un peu remonté. */
function pose(i) { return poses[i] ||= (() => { const o = [.16, .24, .12, .20][i % 4], g = [0, .34, .10, 0][i % 4], d = [.18, 0, .06, .40][i % 4];
  return { hips:Q(1.50, [.06, -.05, .03, -.08][i % 4]), spine:Q(1.32), chest:Q(1.02), neck:Q(.42), legL:Q(1.47, o + g * .8, 0), shinL:Q(1.56 + g * .2, o - g * .5, 0), footL:Q(2.25, .55), legR:Q(1.47, -o - d * .8, 0), shinR:Q(1.56 + d * .2, -o + d * .5, 0), footR:Q(2.25, -.55) }; })(); }
const GARDE = ['head', 'armL', 'forL', 'handL', 'armR', 'forR', 'handR'];   // ce qui garde la direction de la visée
/** k : 0 debout, 1 à plat. À appeler après l'animation, avant de placer l'arme ; nom et parent des os viennent du fichier des personnages.
 *  sol : la normale du terrain sous lui, dans son repère, il s'y couche de tout son long ; plongee : de combien ce qu'il vise est plus bas que lui, en radians. */
export function coucher(h, k, i, noms, pa, sol, plongee = 0) {
  if (sol) PENTE.setFromUnitVectors(HAUT, sol); else PENTE.identity(); VISE.copy(Q(.10 + plongee));   // l'arme un peu plus bas que debout, contre la neige
  const P = pose(i), W = h.wd ||= noms.map(() => new THREE.Quaternion()), N = h.wn ||= noms.map(() => new THREE.Quaternion());
  h.os.forEach((o, j) => { const p = pa[j], n = noms[j]; if (p < 0) W[j].copy(o.quaternion); else W[j].copy(W[p]).multiply(o.quaternion);
    if (P[n]) N[j].copy(PENTE).multiply(P[n]); else if (GARDE.includes(n)) N[j].copy(VISE).multiply(W[j]); else N[j].copy(N[p]).multiply(o.quaternion); });
  h.os.forEach((o, j) => { const p = pa[j]; if (p < 0) l.copy(N[j]); else l.copy(v.copy(N[p]).invert()).multiply(N[j]); o.quaternion.slerp(l, k); });
  h.os[0].position.lerp(POS.set(0, .175, .12), k);
}
