// Le corps d'un maquisard dans la journée jouable : marche, port, et mains posées sur l'outil par deux os (épaule, coude).
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const B = { L:[6, 7, 8, 9], R:[12, 13, 14, 15] }, X = V(1, 0, 0);
const a_ = V(), b_ = V(), c_ = V(), t_ = V(), e_ = V(), h_ = V(), u_ = V(), v_ = V(), q1 = Q(), q2 = Q(), q3 = Q();
function tourneMonde(os, d) { os.parent.getWorldQuaternion(q2); os.getWorldQuaternion(q3); os.quaternion.copy(q2.invert().multiply(d).multiply(q3)); os.updateMatrixWorld(true); }
/** Amène la paume sur une cible du monde ; axe : direction du manche tenu (facultatif). */
export function main(h, cote, cible, pole, axe, w = 1) {
  const [ia, ib, ic, id] = B[cote], A = h.os[ia], F = h.os[ib], M = h.os[ic]; A.getWorldPosition(a_); F.getWorldPosition(b_); M.getWorldPosition(c_); const l1 = a_.distanceTo(b_), l2 = b_.distanceTo(c_);
  h.os[id].getWorldPosition(h_); u_.copy(cible).sub(a_).normalize(); t_.copy(cible).addScaledVector(u_, -.055); if (w < 1) t_.lerpVectors(c_, t_, w); t_.sub(a_); const d = Math.min(t_.length(), (l1 + l2) * .99); t_.normalize();
  v_.copy(pole).addScaledVector(t_, -pole.dot(t_)).normalize(); const co = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))); e_.copy(a_).addScaledVector(t_, l1 * co).addScaledVector(v_, l1 * Math.sqrt(1 - co * co)); h_.copy(a_).addScaledVector(t_, d);
  tourneMonde(A, q1.setFromUnitVectors(u_.copy(b_).sub(a_).normalize(), v_.copy(e_).sub(a_).normalize())); F.getWorldPosition(b_); M.getWorldPosition(c_); tourneMonde(F, q1.setFromUnitVectors(u_.copy(c_).sub(b_).normalize(), v_.copy(h_).sub(b_).normalize()));
  if (axe && w > .9) { // la main serre le manche : l'axe index-auriculaire suit le manche, au plus court
    const j = h.j, d0 = u_.set(j[id][0] - j[ic][0], j[id][1] - j[ic][1], j[id][2] - j[ic][2]).normalize(), k0 = v_.set(0, 0, 1); k0.addScaledVector(d0, -k0.dot(d0)).normalize(); M.getWorldQuaternion(q2); const k = k0.clone().applyQuaternion(q2), f = d0.clone().applyQuaternion(q2), ax = axe.clone().multiplyScalar(k.dot(axe) < 0 ? -1 : 1); f.addScaledVector(ax, -f.dot(ax)).normalize();
    const base = (p, q) => new THREE.Matrix4().makeBasis(p, q, p.clone().cross(q)); const R = base(f, ax).multiply(base(d0.clone(), k0.clone()).transpose()); q1.setFromRotationMatrix(R); M.parent.getWorldQuaternion(q2); M.quaternion.copy(q2.invert().multiply(q1)); M.updateMatrixWorld(true); }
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
  /** Après le mélangeur : mains et outil en main. */
  mains(o) {
    const h = this.h, g = this.geste, bas = this.dir(0, -1, -.35);
    if (g === 'scie' && o.scie) { const s = o.scie, y = V(0, 1, 0); main(h, 'L', s.clone().add(V(0, .055, 0)), this.dir(1, -.9, -.3), y); main(h, 'R', s.clone().add(V(0, -.035, 0)), this.dir(-1, -.9, -.3), y); }
    if (g === 'fend' && o.hache) { const [x, y, z, an, dv, ec] = mix(HACHE, this.f), k = h.j[4][1] / 1.55, p = this.loc(x, y * (.55 + .45 * k), z), d = this.dir(-Math.sin(dv) * .7, Math.sin(an * R), Math.cos(an * R)).normalize(); this.tenir(o.hache, p.clone().addScaledVector(d, -.07), d); main(h, 'L', p, this.dir(.9, -.75, .1), d); main(h, 'R', p.clone().addScaledVector(d, ec), this.dir(-.9, -.75, .1), d); }
    if (g === 'cloue' && o.marteau && o.clou) { const f = this.f, fw = this.dir(0, 0, 1), l = f < .5 ? f * 2 : 1 - (f - .5) * 2, an = l * 1.25, d = this.dir(.45, .86, 0).applyAxisAngle(this.dir(1, 0, 0), -an * .9).normalize(), im = o.clou.clone().addScaledVector(fw, -.055), p = im.addScaledVector(this.dir(.45, .86, 0).normalize(), -.29).addScaledVector(fw, -l * .16).add(V(0, l * .10, 0)); // charnière au poignet
      const m = o.marteau; m.visible = true; const ex = fw.clone().addScaledVector(d, -fw.dot(d)).normalize(); m.position.copy(p).addScaledVector(d, -.03); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, d, ex.clone().cross(d))); main(h, 'R', p, this.dir(-1, -.6, -.2), d); main(h, 'L', o.clou.clone().add(this.dir(.12, .10, .0)), this.dir(1, -.6, 0)); }
    if (g === 'tient' && o.coin) { main(h, 'L', o.coin.clone().add(this.dir(.13, .16, 0)), this.dir(1, -.5, 0)); main(h, 'R', o.coin.clone().add(this.dir(-.13, -.16, 0)), this.dir(-1, -.5, 0)); }
    if (this.port > .02) { const e = this.epaule(), a = this.dir(0, 0, 1); main(h, 'R', e.clone().addScaledVector(a, .10).add(this.dir(-.06, .04, 0)), this.dir(-.8, -.6, .5), null, this.port); }
    if (this.brasse > .02) { const c = this.loc(0, h.j[2][1] - .12, .30); main(h, 'L', c.clone().add(this.dir(.10, -.10, .02)), this.dir(.9, -.7, -.5), null, this.brasse); main(h, 'R', c.clone().add(this.dir(-.10, -.10, .02)), this.dir(-.9, -.7, -.5), null, this.brasse); }
  }
  tenir(o, p, d) { o.visible = true; const x = this.dir(1, 0, 0), ex = d.clone().cross(x).normalize(); o.position.copy(p); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, d, ex.clone().cross(d))); }
}
