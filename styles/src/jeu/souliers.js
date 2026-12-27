// Au bord du feu, le premier soir : les souliers de ville avec lesquels on est monté. Ils ont pris la neige, ils sèchent, ils fument :
// une paire rangée la pointe vers les braises, une autre jetée du côté du poêle. Personne n'y touche, mais on les a sous les yeux
// quand Marcel montre ses semelles de carton, et c'est pour eux qu'on arrêtera le camion (veillee.js).
import * as THREE from 'three';
import * as K from './cuisine/decor.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, ECART = .075; // d'un soulier au milieu de la paire
/** Où, le sens de la pointe, de quel côté il est tombé, de combien la pointe se lève (elle porte sur une pierre du foyer). Tous à moins de 1,05 m du feu : là, personne ne marche. */
const POSES = [{ p:[3.03, -.24], ry:2.78, r:0, a:.20 }, { p:[3.20, -.19], ry:2.94, r:0, a:.17 }, { p:[3.90, -.42], ry:PI + .55, r:0 }, { p:[4.03, -.28], ry:PI + 1.15, r:-1.38 }];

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
    POSES.forEach(({ p, ry, r, a = 0 }, i) => { const o = soulier(i % 2 ? -1 : 1), B = sol(p); o.position.copy(B); o.position.y += (r ? .046 : .052) + .14 * Math.sin(a) /* le talon reste par terre */; o.rotation.set(-a, ry, r, 'YXZ'); g.add(o); this.fument.push(B.add(V(0, .10, 0))); });
    g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); g.visible = false; g.name = 'souliers'; S.sc.add(g);
  }
  pas(dt) {
    const j = this.j, G = j.G, la = !!G.h && G.ph === 'soir'; if (this.g.visible !== la) this.g.visible = la; if (!la || G.choix === 'eau') return;
    this.t += dt; if (this.t < .13) return; this.t = 0; j.S.recolte?.grains.fume?.(this.fument[Math.random() * this.fument.length | 0].toArray());
  }
}
