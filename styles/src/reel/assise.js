// Ce qui est posé sur la neige suit la neige. Celle de novembre est six fois plus mince (sol.js, MINCE) : troncs, tabouret, branches, églantiers descendent
// jusqu'à toucher, et ce qui tenait sur la terre ne bouge pas. Chaque chose se souvient de combien elle est descendue ; elle remonte quand février revient.
import * as THREE from 'three';
const V = new THREE.Vector3(), B = new THREE.Box3(), M = new THREE.Matrix4();
const GARDE = .06, HAUT = .12;   // ce qu'une chose reste enfoncée, au plus, dans la neige mince ; plus haut que cela au-dessus de la neige, elle est posée sur autre chose
const POINTS = 900;              // points regardés par maille

/** sol(x, z) : la terre nue ; epais(x, z) : la neige de février ; reste : la part qu'en garde novembre.
 *  Ce qui descend : semis, les choses semées, { l:[{ x, z, m }] } ; lot(o), une maille répétée, chaque exemplaire pour lui ; decor(o), un groupe, chaque morceau pour lui ;
 *  surface(o), un groupe dont chaque morceau a son pied sur la neige ; bloc(o), d'un seul tenant et de toute l'épaisseur (des pieux, des sièges, un barrage) ;
 *  et tout le reste, jusqu'à son premier point d'appui, sauf si tenir(o).
 *  userData.nov : { p, q }, la pose en novembre ; userData.sur : ce qui porte la chose. Rend asseoir(nov). */
export function assise(sc, { sol, epais, reste, semis, lot, decor, surface, bloc, tenir }) {
  const neige = (x, z) => Math.max(0, epais(x, z)), perte = (x, z) => neige(x, z) * (1 - reste), faits = [];
  const y = o => o.matrixAutoUpdate ? o.position.y : o.matrix.elements[13], mettre = (o, v) => { if (o.matrixAutoUpdate) o.position.y = v; else { o.matrix.elements[13] = v; o.matrixWorldNeedsUpdate = true; } };
  const vivant = o => { let k = false; o.traverse(q => { k ||= q.isSkinnedMesh || q.isBone; }); return k; }, range = o => !o.visible && Math.hypot(o.position.x, o.position.z) < .01 && o.matrixAutoUpdate;   // en réserve : le jeu la posera lui-même
  const milieu = o => { B.setFromObject(o); return B.getCenter(V); };
  function chute(o) {
    let avant = 1e9, vide = 1e9;   // le vide sous lui, en février et en novembre
    o.traverse(q => { const p = q.isMesh && !q.isInstancedMesh && q.geometry.attributes.position; if (!p) return; if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); B.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld).getCenter(V); if (B.min.y > sol(V.x, V.z) + neige(V.x, V.z) + .6) return;
      for (let i = 0, pas = Math.max(1, Math.ceil(p.count / POINTS)); i < p.count; i += pas) { V.fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld); const h = V.y - sol(V.x, V.z), e = neige(V.x, V.z); avant = Math.min(avant, h - e); vide = Math.min(vide, h - e * reste); } });
    return avant > HAUT ? 0 : Math.max(0, vide - Math.max(avant, -GARDE)); }
  const descend = (o, d) => { if (d < .004) return; d /= o.parent?.matrixWorld.elements[5] || 1; mettre(o, y(o) - d); faits.push({ o, d, y:y(o) }); };
  const surNeige = (x, h, z) => (h -= sol(x, z) + neige(x, z)) > -.10 && h < 2 * HAUT;
  function voir(o) {
    if (tenir(o) || o.isLight || o.isPoints || o.isSprite) return;
    if (o.isInstancedMesh) { if (!lot(o)) return; const a = o.instanceMatrix.array, y0 = []; for (let i = 0; i < o.count; i++) { y0.push(a[i * 16 + 13]); o.getMatrixAt(i, M); V.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); if (surNeige(V.x, V.y, V.z)) a[i * 16 + 13] -= perte(V.x, V.z); } o.instanceMatrix.needsUpdate = true; faits.push({ o, y0 }); return; }
    if (decor(o)) return o.children.slice().forEach(voir); if (surface(o)) return;
    if (range(o) && !bloc(o) || vivant(o) || o.userData.sur || !o.isMesh && !o.children.length) return;
    if (o.userData.nov) { const { p, q } = o.userData.nov; faits.push({ o, p:o.position.clone(), q:o.quaternion.clone() }); o.position.copy(p); o.quaternion.copy(q); return; }
    const c = milieu(o); if (B.isEmpty() || B.min.y < -30 || c.z < -100) return;   // en réserve sous la carte, ou sur la route
    descend(o, bloc(o) ? perte(c.x, c.z) : chute(o)); }
  function remonte({ o, d, y:v, y0, p, q }) {
    if (y0) { y0.forEach((h, i) => { o.instanceMatrix.array[i * 16 + 13] = h; }); o.instanceMatrix.needsUpdate = true; }
    else if (p) { o.position.copy(p); o.quaternion.copy(q); } else if (Math.abs(y(o) - v) < 1e-4) mettre(o, v + d); }   // si le jeu ne l'a pas déplacée entre-temps
  return nov => {
    for (const g of sc.children) if (surface(g)) for (const { position:p } of g.children) p.y = sol(p.x, p.z) + neige(p.x, p.z) * (nov ? reste : 1);
    for (const { l } of semis) for (const c of l) { const e = c.m.elements; if (!nov) { e[13] += c.bas || 0; c.bas = 0; } else if (!c.bas && surNeige(c.x, e[13], c.z)) e[13] -= c.bas = perte(c.x, c.z); }
    if (!nov) return faits.splice(0).forEach(remonte);
    sc.updateMatrixWorld(true); sc.children.slice().forEach(voir); for (const o of sc.children) { const f = o.userData.sur && faits.find(f => f.o === o.userData.sur); if (f) descend(o, f.d); } };
}
