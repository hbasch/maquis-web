// Le corps d'un maquisard dans la journée jouable : marche, port, et mains posées sur l'outil par deux os (épaule, coude).
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const B = { L:[6, 7, 8, 9], R:[12, 13, 14, 15] }, X = V(1, 0, 0);
const a_ = V(), b_ = V(), c_ = V(), t_ = V(), e_ = V(), h_ = V(), u_ = V(), v_ = V(), q1 = Q(), q2 = Q(), q3 = Q();
function tourneMonde(os, d) { os.parent.getWorldQuaternion(q2); os.getWorldQuaternion(q3); os.quaternion.copy(q2.invert().multiply(d).multiply(q3)); os.updateMatrixWorld(true); }
/** Ferme la main : pli des doigts à la racine et au milieu, pouce de 0 (ouvert) à 1 (rabattu). */
export function serre(h, cote, c1, c2, p, w = 1) {
  const m = h.prise[cote], o = h.os, i = B[cote][3], k = 1; for (const [b, ax, a] of [[i, m.ax, c1], [i + 1, m.ax, c2], [m.pou, m.a1, m.t1 * p], [m.pou + 1, m.a2, m.t2 * p]]) o[b].quaternion.slerp(q1.setFromAxisAngle(ax, a), w * k); o[B[cote][2]].updateMatrixWorld(true);
}
/** Amène la paume sur une cible du monde ; axe : direction du manche tenu (facultatif) ; doigts : direction des doigts, axe va alors vers le pouce. */
export function main(h, cote, cible, pole, axe, w = 1, doigts) {
  const [ia, ib, ic, id] = B[cote], A = h.os[ia], F = h.os[ib], M = h.os[ic]; A.getWorldPosition(a_); F.getWorldPosition(b_); M.getWorldPosition(c_); const l1 = a_.distanceTo(b_), l2 = b_.distanceTo(c_);
  const bras = () => { // t_ : où va le poignet
    A.getWorldPosition(a_); F.getWorldPosition(b_); M.getWorldPosition(c_); t_.sub(a_); const d = Math.min(t_.length(), (l1 + l2) * .99); t_.normalize();
    v_.copy(pole).addScaledVector(t_, -pole.dot(t_)).normalize(); const co = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))); e_.copy(a_).addScaledVector(t_, l1 * co).addScaledVector(v_, l1 * Math.sqrt(1 - co * co)); h_.copy(a_).addScaledVector(t_, d);
    tourneMonde(A, q1.setFromUnitVectors(u_.copy(b_).sub(a_).normalize(), v_.copy(e_).sub(a_).normalize())); F.getWorldPosition(b_); M.getWorldPosition(c_); tourneMonde(F, q1.setFromUnitVectors(u_.copy(c_).sub(b_).normalize(), v_.copy(h_).sub(b_).normalize())); };
  u_.copy(cible).sub(a_).normalize(); t_.copy(cible).addScaledVector(doigts || u_, doigts ? -.085 : -.055); if (w < 1) t_.lerpVectors(c_, t_, w); bras();
  if (axe && w > .6) { // la main serre le manche : l'axe index-auriculaire suit le manche, au plus court
    const j = h.j, d0 = V(j[id][0] - j[ic][0], j[id][1] - j[ic][1], j[id][2] - j[ic][2]), lg = d0.length(), k0 = V(0, 0, 1); d0.normalize(); k0.addScaledVector(d0, -k0.dot(d0)).normalize(); M.getWorldQuaternion(q2); const k = k0.clone().applyQuaternion(q2), f = d0.clone().applyQuaternion(q2), ax = axe.clone().multiplyScalar(!doigts && k.dot(axe) < 0 ? -1 : 1); if (doigts) f.copy(doigts); else { M.getWorldPosition(c_); F.getWorldPosition(b_); f.multiplyScalar(.25).add(c_.sub(b_).normalize()); } /* poignet dans le prolongement de l'avant-bras */ f.addScaledVector(ax, -f.dot(ax)).normalize();
    const base = (p, q) => new THREE.Matrix4().makeBasis(p, q, p.clone().cross(q)), O = Q().setFromRotationMatrix(base(f, ax).multiply(base(d0.clone(), k0.clone()).transpose()));
    if (!doigts) { t_.copy(cible).sub(u_.copy(d0).multiplyScalar(lg * .86).addScaledVector(h.prise[cote].n, .030).applyQuaternion(O)); bras(); } // le manche passe dans la paume, pas dans les os
    M.parent.getWorldQuaternion(q2); M.quaternion.copy(q2.invert().multiply(O)); M.updateMatrixWorld(true); }
}
const mix = (k, t) => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); return a.slice(1).map((v, j) => v + (b[1 + j] - v) * u); };
// hache : prise basse (x, y, z), angle du manche (0 = droit devant, 90° = debout, 180° = derrière), dévers, écart des mains
const HACHE = [[0, .10, .84, .24, 62, .45, .40], [.12, .06, .95, .34, 58, .25, .42], [.28, .02, 1.25, .38, 80, .08, .40], [.42, 0, 1.62, .22, 138, 0, .30], [.5, 0, 1.70, .08, 168, 0, .20], [.55, 0, 1.70, .26, 120, 0, .16], [.60, 0, 1.40, .48, 52, 0, .14], [.64, 0, .985, .50, -3, 0, .13], [.74, 0, .985, .50, -3, 0, .13], [1, .10, .84, .24, 62, .45, .40]];
const R = Math.PI / 180;
export class Corps {
  constructor(h, haut) { this.h = h; this.haut = haut; this.x = h.g.position.x; this.z = h.g.position.z; this.ry = h.g.rotation.y; this.v = 0; this.geste = null; this.f = 0; this.lache = 0; this.port = 0; this.brasse = 0; }
  poser(x, z, ry) { this.x = x; this.z = z; if (ry != null) this.ry = ry; }
  tourne(a, dt, k = 9) { let d = a - this.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); this.ry += d * (1 - Math.exp(-dt * k)); return Math.abs(d); }
  /** Avant le mélangeur : choisit le clip. */
  anime(dt) {
    const h = this.h, a = h.a, g = this.geste; h.g.position.set(this.x, this.haut(this.x, this.z), this.z); h.g.rotation.y = this.ry;
    if (g === 'scie' || g === 'fend') { const c = a[g === 'scie' ? 'scier' : 'fendre']; if (h.act !== c) h.joue(g === 'scie' ? 'scier' : 'fendre', .3); c.timeScale = 0; c.time = Math.max(0, Math.min(.999, this.f)) * c.getClip().duration; return; }
    if (g === 'table') return;
    if (this.v > .12) { const c = a.marcher; if (h.act !== c) h.joue('marcher', .22, h.act === c ? 0 : .2); c.timeScale = this.v / c.v; } else if (h.act !== a.attendre) h.joue('attendre', .28, this.dec ||= Math.random() * 2);
  }
  loc(x, y, z) { return V(x, y, z).applyAxisAngle(V(0, 1, 0), this.ry).add(this.h.g.position); }
  dir(x, y, z) { return V(x, y, z).applyAxisAngle(V(0, 1, 0), this.ry); }
  epaule() { const j = this.h.j, o = this.h.os; return V(j[12][0] + .04, j[12][1] + .165, .06).sub(V(...j[2])).applyMatrix4(o[2].matrixWorld); }
  /** Le geste demande un corps de face, dos droit, tête vers l'ouvrage : on efface ce que l'attente capturée a de trop. */
  redresse(dt, joueur, veille) {
    this.tm = (this.tm ?? Math.random() * 9) + dt;
    const o = this.h.os, g = this.geste, fait = g === 'cloue' || g === 'tient' || (this.v < .3 && (this.port > .3 || this.brasse > .3)) ? 1 : !g && this.v < .15 && (joueur || veille) ? .75 : 0; this.dr = (this.dr || 0) + (fait - (this.dr || 0)) * (1 - Math.exp(-dt * 7)); const w = this.dr; if (w < .02) return;
    const q = o[0].quaternion, y = 2 * Math.atan2(q.y, q.w); q.premultiply(q1.setFromAxisAngle(V(0, 1, 0), -Math.atan2(Math.sin(y), Math.cos(y)) * w)); const p = g === 'cloue' || g === 'tient' ? .05 : .02; for (const i of [1, 2, 3]) o[i].quaternion.slerp(q1.setFromAxisAngle(X, p), w * .85); o[0].updateMatrixWorld(true);
    if (joueur || g) q1.setFromEuler(new THREE.Euler(g === 'cloue' ? -.02 : this.brasse > .3 ? .18 : .04, this.ry + (g === 'cloue' ? -.10 : 0), 0, 'YXZ')); if (joueur || g) o[3].getWorldQuaternion(q2), o[4].quaternion.slerp(q2.invert().multiply(q1), w * .85); o[4].updateMatrixWorld(true);
    if (!g && this.v < .3) for (const c of 'LR') { const s = c === 'L' ? 1 : -1, l = w * (1 - this.brasse) * (c === 'R' ? 1 - this.port : 1); if (l > .05) main(this.h, c, this.loc(s * .235, this.h.j[0][1] - .13, .06), this.dir(s * .35, 0, -1), null, Math.min(1, l * 1.25)); if (l > .05) serre(this.h, c, .26 + .05 * Math.sin(this.tm * .7 + s), .34 + .05 * Math.sin(this.tm * .9 + s), .42, l); }
  }
  /** Après le mélangeur : mains et outil en main. */
  mains(o) {
    const h = this.h, g = this.geste, bas = this.dir(0, -1, -.35), poing = (a, c = 'LR') => { for (const q of c) serre(h, q, a, a * 1.12, 1); };
    if (g === 'scie' && o.scie) { const s = o.scie, y = V(0, 1, 0); main(h, 'L', s.clone().add(V(0, .055, 0)), this.dir(1, -.9, -.3), y); main(h, 'R', s.clone().add(V(0, -.035, 0)), this.dir(-1, -.9, -.3), y); poing(1.2); }
    if (g === 'fend' && o.hache) { const [x, y0, z, an, dv, ec] = mix(HACHE, this.f), y = y0 - (o.passe ? .26 * Math.max(0, Math.min(1, (this.f - .64) / .04, (.95 - this.f) / .12)) : 0), k = h.j[4][1] / 1.55, p = this.loc(x, y * (.55 + .45 * k), z), d = this.dir(-Math.sin(dv) * .7, Math.sin(an * R), Math.cos(an * R)).normalize(); this.tenir(o.hache, p.clone().addScaledVector(d, -.07), d); main(h, 'L', p, this.dir(.9, -.75, .1), d); main(h, 'R', p.clone().addScaledVector(d, ec), this.dir(-.9, -.75, .1), d); poing(1.22); }
    if (g === 'cloue' && o.marteau && o.clou) { const f = this.f, fw = this.dir(0, 0, 1), l = f < .5 ? f * 2 : 1 - (f - .5) * 2, an = l * 1.25, d = this.dir(.45, .86, 0).applyAxisAngle(this.dir(1, 0, 0), -an * .9).normalize(), im = o.clou.clone().addScaledVector(fw, -.055), p = im.addScaledVector(this.dir(.45, .86, 0).normalize(), -.29).addScaledVector(fw, -l * .16).add(V(0, l * .10, 0)); // charnière au poignet
      const m = o.marteau; m.visible = true; const ex = fw.clone().addScaledVector(d, -fw.dot(d)).normalize(); m.position.copy(p).addScaledVector(d, -.03); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, d, ex.clone().cross(d))); main(h, 'R', p, this.dir(-1, -.6, -.2), d); main(h, 'L', o.clou.clone().add(this.dir(.13, .06, .035)), this.dir(1, -.6, 0), this.dir(-1, 0, 0), 1, this.dir(-.15, 1, .1).normalize()); poing(1.25, 'R'); serre(h, 'L', .55, .75, .85); }
    if (g === 'tient' && o.coin) { for (const [c, s] of [['L', 1], ['R', -1]]) main(h, c, o.coin.clone().add(this.dir(.13 * s, .14 * s, -.01)), this.dir(s, -.7, 0), this.dir(-s, 0, 0), 1, this.dir(0, 1, .12).normalize()), serre(h, c, .10, .14, .25); }
    if (this.port > .02) { const e = this.epaule(), a = this.dir(0, 0, 1); main(h, 'R', e.clone().addScaledVector(a, .10).add(this.dir(-.06, .04, 0)), this.dir(-.8, -.6, .5), null, this.port); serre(h, 'R', .75, .55, .35, this.port); }
    if (this.brasse > .02) { const c = this.loc(0, h.j[2][1] - .12, .30); for (const [q, s] of [['L', 1], ['R', -1]]) main(h, q, c.clone().add(this.dir(.13 * s, -.085, .05)), this.dir(.7 * s, -.7, -.6), this.dir(s, .1, 0).normalize(), this.brasse, this.dir(-.2 * s, .22, 1).normalize()), serre(h, q, .55, .60, .30, this.brasse); }
  }
  tenir(o, p, d) { o.visible = true; const x = this.dir(1, 0, 0), ex = d.clone().cross(x).normalize(); o.position.copy(p); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, d, ex.clone().cross(d))); }
}
