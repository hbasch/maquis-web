// Au bord du feu, le premier soir : les souliers de ville avec lesquels on est monté. Ils ont pris la neige, ils sèchent, ils fument :
// une paire enfilée à l'envers sur deux piquets, une autre posée par terre du côté du poêle. Personne n'y touche, mais on les a sous les yeux
// quand Marcel montre ses semelles de carton, et c'est pour eux qu'on arrêtera le camion (veillee.js).
import * as THREE from 'three';
import * as K from './cuisine/decor.js';
import { forme } from './forme.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, ECART = .075; // d'un soulier au milieu de la paire
/** Sur les piquets : le pied, le haut (de combien il penche), le sens de la pointe. Par terre : où, le sens, et de quel côté il est tombé. Tous à moins de 0,95 m du feu : là, personne ne marche. */
const PIQUETS = [{ p:[2.99, -.15], h:.53, v:[.02, -.05], ry:PI + 1.22 }, { p:[3.24, -.11], h:.47, v:[-.02, -.09], ry:PI + .86 }], POSES = [{ p:[3.90, -.42], ry:PI + .55, r:0 }, { p:[4.03, -.28], ry:PI + 1.15, r:-1.38 }];

/** Un seul des deux souliers : les triangles de son côté. */
function un(paire, s) {
  const g = new THREE.Group(), v = V(); paire.updateMatrixWorld(true);
  paire.traverse(o => {
    if (!o.isMesh) return; const G = o.geometry, P = G.attributes.position, I = G.index, n = I ? I.count : P.count, l = [], x = i => v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).x;
    for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k); if ((x(t[0]) + x(t[1]) + x(t[2])) * s > 0) l.push(...t); }
    if (!l.length) return; const q = new THREE.BufferGeometry(); for (const k in G.attributes) q.setAttribute(k, G.attributes[k]); q.setIndex(l);
    const m = new THREE.Mesh(q, o.material); m.applyMatrix4(o.matrixWorld); m.position.x -= s * (paire.userData.ecart || ECART); g.add(m);
  });
  return g;
}
/** La semelle : le modèle simple, fait pour être posé, est ouvert dessous. Celui du rendu réaliste (reel/affaires.js) a la sienne ; tige : de combien la sienne penche vers le dehors. */
function semelle(paire, s) {
  let c; paire.traverse(o => { c ||= o.isMesh && o.material; }); const mat = c.clone(), f = new THREE.Shape(), n = 28; mat.onBeforeCompile = c.onBeforeCompile; mat.customProgramCacheKey = c.customProgramCacheKey; mat.color?.multiplyScalar(.42); // le même cuir, plus noir : elle a marché dans la boue
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = Math.cos(a), q = Math.sin(a), z = .1425 * Math.sign(c) * Math.abs(c) ** .86 + .1425, u = z / .285, w = u > .7 ? .049 - .10 * Math.max(0, u - .8) : u > .4 ? .036 + .043 * (u - .4) : .034; f[i ? 'lineTo' : 'moveTo'](w * Math.sign(q) * Math.abs(q) ** .75 + s * .012 * Math.sin(u * 3), z - .14); }
  const g = new THREE.ShapeGeometry(f).rotateX(PI / 2), p = g.attributes.position; g.setAttribute('aux', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(.8), 3)); const m = new THREE.Mesh(g, mat); m.position.y = -.0495; m.rotation.y = s * .10; return m;
}
export class Souliers {
  constructor(j) {
    this.j = j; this.t = 0; const S = j.S, g = this.g = new THREE.Group(), soulier = s => { const p = K.objet(S, 'souliers'), o = un(p, s); if (!p.userData.semelle) o.add(semelle(p, s)); o.userData.tige = -s * (p.userData.tige || 0); return o; }, sol = ([x, z]) => V(x, j.haut(x, z), z); this.fument = [];
    PIQUETS.forEach(({ p, h, v, ry }, i) => {
      const B = sol(p), T = B.clone().add(V(v[0], h, v[1])), o = soulier(i ? 1 : -1); B.y -= .06; // le piquet entre par l'ouverture et bute sous la semelle ; la pointe retombe un peu
      o.quaternion.setFromEuler(new THREE.Euler(.24 + i * .10, ry, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), PI)); o.position.copy(T).sub(V(o.userData.tige, -.032, -.070).applyQuaternion(o.quaternion));
      const L = B.distanceTo(T), b = forme(S, new THREE.CylinderGeometry(.0065, .0095, L, 6, 3), 'manche'), q = b.geometry.attributes.position; for (let k = 0; k < q.count; k++) q.setX(k, q.getX(k) + .006 * Math.sin(q.getY(k) * 13 + i * 2)); b.position.copy(B).lerp(T, .5); b.quaternion.setFromUnitVectors(V(0, 1, 0), T.clone().sub(B).normalize()); g.add(o, b); this.fument.push(T);
    });
    POSES.forEach(({ p, ry, r }, i) => { const o = soulier(i ? 1 : -1), B = sol(p); o.position.copy(B); o.position.y += r ? .046 : .052; o.rotation.set(0, ry, r, 'YXZ'); g.add(o); this.fument.push(B.add(V(0, .10, 0))); });
    g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); g.visible = false; g.name = 'souliers'; S.sc.add(g);
  }
  pas(dt) {
    const j = this.j, G = j.G, la = !!G.h && G.ph === 'soir'; if (this.g.visible !== la) this.g.visible = la; if (!la || G.choix === 'eau') return;
    this.t += dt; if (this.t < .13) return; this.t = 0; j.S.recolte?.grains.fume?.(this.fument[Math.random() * this.fument.length | 0].toArray());
  }
}
