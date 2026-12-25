// L'arme portée dans le dos : en travers, le canon vers l'épaule gauche, posée contre la veste. Elle touche toujours : quelques points de ses habits sont suivis à chaque image, et le plus saillant la tient.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), COU = 3; // le cou, dans l'ordre des os de hommes.json
/** x : l'axe du canon ; p : du cou à l'arme (à gauche, en haut, vers l'avant) ; s : le flanc de l'arme qui touche le dos. La Sten se porte sans son chargeur, le puits vers le dehors. */
const BANDE = { L:{ x:[.62, .78, -.075], p:[.02, -.27, -.125], s:-1 }, S:{ x:[.62, .78, -.075], p:[.02, -.27, -.12], s:1 } };
const HABITS = /haut|bas|cuir|foulard|capote|veste/, TRONC = new Set([0, 1, 2, 3, 5, 11]), CARREAU = .03, LAINE = .006; // ce que le drap cède sous l'arme

/** Le repère de l'arme, posé dans celui du dos (d : vers la gauche, le long de l'échine, vers l'avant). */
function repere(d, B) { const x = d(...B.x).normalize(), y = V().crossVectors(d(0, -.06 * B.s, B.s), x).normalize(); return { x, y, z:V().crossVectors(x, y) }; }

/** De quoi l'arme est épaisse du côté du dos, par carreau de trois centimètres le long du canon et en travers. */
function empreinte(v, s) {
  if (v.userData.empreinte) return v.userData.empreinte; const E = new Map(), p = V(), m = new THREE.Matrix4(); v.updateWorldMatrix(true, true); const inv = v.matrixWorld.clone().invert();
  v.traverseVisible(o => { if (!o.isMesh) return; m.multiplyMatrices(inv, o.matrixWorld); const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); const k = Math.round(p.x / CARREAU) + ',' + Math.round(p.y / CARREAU); if (!(E.get(k) >= p.z * s)) E.set(k, p.z * s); } });
  if (E.size) v.userData.empreinte = E; return E;
}
/** Les points de ses habits qui peuvent toucher l'arme, choisis une fois sur le corps au repos : sous elle, le plus saillant de chaque tranche. */
function appuis(c, v, B, k) {
  const H = (c.h.pieces || []).filter(m => m.visible && HABITS.test(m.userData.morceau || '')), cote = (c.bf ?? 1) < 0 ? -1 : 1, cle = k + cote + H.map(m => m.userData.morceau).join(), A = c.appuis ||= {}; if (A[cle]) return A[cle];
  const E = empreinte(v, B.s), j = c.h.j, cou = V(...j[COU]), g = V(1, 0, 0), u = cou.clone().sub(V(...j[0])).normalize(), a = V().crossVectors(g, u).normalize(), d = (x, y, z) => V().addScaledVector(g, x * cote).addScaledVector(u, y).addScaledVector(a, z), R = repere(d, B), O = cou.add(d(B.p[0], B.p[1], 0)), T = new Map(), p = V();
  for (const m of H) { const { position:P, skinIndex:I, skinWeight:W } = m.geometry.attributes; for (let i = 0; i < P.count; i++) {
    let f = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, f)) f = q; if (!TRONC.has(I.getComponent(i, f))) continue;
    p.fromBufferAttribute(P, i).sub(O); const t = Math.round(p.dot(R.x) / CARREAU), e = E.get(t + ',' + Math.round(p.dot(R.y) / CARREAU)); if (e === undefined || p.dot(a) > 0) continue;
    const z = p.dot(R.z) * B.s - e; if (!(T.get(t)?.z <= z)) T.set(t, { m, i, e, z }); } }
  const l = [...T.values()]; if (E.size) A[cle] = l; return l;
}
/** Pose l'arme dans son dos, contre ce qui en dépasse le plus : une omoplate debout, le milieu du dos quand il se penche, les reins quand il se baisse. */
export function bandouliere(v, c, k) {
  if (v.userData.chargeur) v.userData.chargeur.visible = false;
  const B = BANDE[k] || BANDE.L, d = c.dos(), R = repere(d, B), a = d(0, 0, 1), O = c.h.os[COU].getWorldPosition(V()).add(d(B.p[0], B.p[1], 0)), n = R.z.dot(a) * B.s, p = V(); let z = 9;
  for (const q of appuis(c, v, B, k)) { q.m.applyBoneTransform(q.i, p.fromBufferAttribute(q.m.geometry.attributes.position, q.i)); z = Math.min(z, (p.applyMatrix4(q.m.matrixWorld).sub(O).dot(R.z) * B.s - q.e) / n); }
  v.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R.x, R.y, R.z)); v.position.copy(O).addScaledVector(a, z > 8 ? B.p[2] : Math.max(-.32, Math.min(-.03, z + LAINE)));
}
