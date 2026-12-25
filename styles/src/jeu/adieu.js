// On embrasse sa mère avant de partir. Elle lâche sa cuillère et se retourne, il fait un pas, ils se serrent ; en se quittant, elle lui passe la main sur la joue.
// Tout se passe chez ce joueur : l'autre est dans sa cuisine, il ne voit rien de celle-ci.
import * as THREE from 'three';
import { main, serre } from './corps.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const VERS = [.865, .50], LOIN = .80, PRES = .315, COTE = .075; // d'où il vient, vu d'elle ; à quelle distance il s'arrête, puis la serre ; un peu de côté, pour que les têtes passent l'une à côté de l'autre
const SOUS = .078; // sa tête à elle, sous la sienne : le menton arrive juste au-dessus de l'épaule
export const DUREE = 6.2; // secondes ; les instants ci-dessous aussi
const q1 = Q(), q2 = Q(), q3 = Q();
/** Penche un os autour d'un axe du monde. */
const penche = (o, axe, a) => { o.parent.getWorldQuaternion(q2); o.getWorldQuaternion(q3); o.quaternion.copy(q2.invert().multiply(q1.setFromAxisAngle(axe, a)).multiply(q3)); o.updateMatrixWorld(true); };
/** Une tête, tournée comme on veut par rapport au corps : bas, vers sa gauche, penchée vers sa gauche. */
const tete = (h, cap, x, y, z, w) => { const o = h.os[4]; o.parent.getWorldQuaternion(q2); o.quaternion.slerp(q2.invert().multiply(q1.setFromEuler(new THREE.Euler(x, cap + y, -z, 'YXZ'))), w); o.updateMatrixWorld(true); };

export class Adieu {
  /** O : la place de la pièce dans le monde ; m : la mère (reel/cuisine.js) ; M : où elle se tient. */
  constructor(hv, O, m, M) { Object.assign(this, { hv, j:hv.j, m }); this.M = [O.x + M[0], O.z + M[1]]; this.u = V(-VERS[0], 0, -VERS[1]).normalize(); this.g = V(this.u.z, 0, -this.u.x); this.t = -1; } // u : de lui vers elle ; g : sa gauche à lui
  place(d, c = 0) { return [this.M[0] - this.u.x * d + this.g.x * c, this.M[1] - this.u.z * d + this.g.z * c]; }
  commence() { this.j.fais('embrasse', this.place(LOIN), 0, { a:'mere' }, null, this.M); }
  get on() { return this.j.c.geste === 'embrasse'; }
  /** Avant elle : où il en est, et le pas qu'il fait vers elle. */
  avant() {
    const j = this.j, u = this.m.userData; if (!this.on) { if (this.t >= 0) { this.t = -1; u.serre = 0; if (u.h) { u.h.clos = 0; u.h.g.position.y = this.sol; } } return; }
    const t = this.t = j.c.f * DUREE; if (!this.f) { this.f = 1; j.filme(DUREE * (j.trait?.duree || 1) - .15, k => this.plan(k), true); } u.serre = 1;
    const w = lis(1.15, 1.95, t) * (1 - lis(4.05, 4.85, t)); [j.ou[0], j.ou[1]] = this.place(LOIN + (PRES - LOIN) * w, COTE * lis(1.15, 1.6, t) * (1 - lis(4.6, 5.2, t))); j.ou[2] = Math.atan2(this.u.x, this.u.z);
    this.w = lis(1.35, 2.05, t) * (1 - lis(4.05, 4.60, t)); /* ses bras à lui, et son dos qui se penche */ this.b = lis(1.30, 2.05, t) * (1 - lis(5.55, 5.95, t)); /* ses bras à elle : ils ne le quittent qu'à la fin */ this.k = lis(1.20, 1.80, t) * (1 - lis(4.45, 5.0, t)); // son visage à elle, contre l'épaule : elle ne le tourne vers lui qu'une fois reculée
    if (!u.h) return; const Y = h => h.os[4].getWorldPosition(V()).y; if (this.ha == null && t > .9) this.ha = Math.max(-.06, Math.min(.09, Y(j.c.h) - Y(u.h) - SOUS)); this.sol ??= u.h.g.position.y; u.h.g.position.y = this.sol + (this.ha || 0) * lis(1.25, 1.85, t) * (1 - lis(4.55, 5.05, t)); // la petite se hausse sur la pointe des pieds, la grande plie un peu les genoux
  }
  /** Elle, une fois son corps en place : une main sur la nuque de son fils, l'autre dans son dos ; en se quittant, celle-ci fait le tour de son bras et vient sur sa joue. */
  elle() {
    const h = this.m.userData.h, c = this.j.c; if (!h || !this.on) return; const w = this.k, b = this.b, cap = h.g.rotation.y, d = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), cap), T = c.h.os[4].getWorldPosition(V()), D = c.h.os[2].getWorldPosition(V()), av = c.dir(0, 0, 1), so = .010 * Math.sin(this.t * 2.6);
    if (w > .01) { penche(h.os[1], d(1, 0, 0), .10 * w); penche(h.os[2], d(1, 0, 0), .06 * w + so * .5); tete(h, cap, .06, .55, -.12, w * .92); } h.clos = lis(1.9, 2.3, this.t) * (1 - lis(4.0, 4.3, this.t));
    const arc = (A, B, C, m) => A.multiplyScalar((1 - m) * (1 - m)).addScaledVector(B, 2 * m * (1 - m)).addScaledVector(C, m * m), n = lis(4.0, 4.6, this.t); // la droite : de la nuque au haut du bras, par-dessus l'épaule
    main(h, 'R', arc(T.clone().addScaledVector(av, -.085).add(V(0, -.035, 0)), T.clone().add(c.dir(.25, -.03, -.04)), T.clone().add(c.dir(.265, -.30, .035)), n), d(-.8, -.7, .1), d(-.45, .85, 0).lerp(d(0, .75, -.6), n).normalize(), b, d(.85, .45, 0).lerp(d(.1, .6, .75), n).normalize()); serre(h, 'R', .30, .30, .2, b);
    const m = lis(4.05, 4.65, this.t), r = lis(.45, .95, m), dos = D.clone().addScaledVector(av, -.158).add(c.dir(-.05, -.02, 0)), tour = T.clone().add(c.dir(-.48, -.34, .18)), joue = T.clone().addScaledVector(av, .032).add(c.dir(-.098, .004, 0));
    main(h, 'L', arc(dos, tour, joue, m), d(.9, -.6, .1), d(0, 1, 0).lerp(d(0, .30, -.95), r).normalize(), b, d(-.95, .15, .14).lerp(d(0, .95, .30), r).normalize()); serre(h, 'L', .22 - .14 * (1 - m), .22 - .14 * (1 - m), .2, b); /* à plat dans son dos : pliés, les doigts entraient dans la veste */
  }
  /** Lui, une fois son corps en place : il se penche un peu, il est plus grand. */
  lui(c) {
    if (!this.on || c !== this.j.c) return; const h = this.m.userData.h, w = this.w; if (!h || !(w > .01)) return; const av = c.dir(0, 0, 1), so = .010 * Math.sin(this.t * 2.6 + .4);
    c.incline(1, 1, 0, 0, .13 * w); c.incline(2, 1, 0, 0, (.15 + so) * w); tete(c.h, c.cap, .20, -.18, -.05, w * .9);
    const H = h.os[2].getWorldPosition(V()), B = h.os[1].getWorldPosition(V());
    main(c.h, 'R', H.addScaledVector(av, .125).add(c.dir(.045, .03, 0)), c.dir(-.9, -.55, .1), c.dir(0, 1, 0), w, c.dir(.96, .10, 0).normalize()); serre(c.h, 'R', .22, .22, .2, w);
    main(c.h, 'L', B.addScaledVector(av, .130).add(c.dir(-.05, .06, 0)), c.dir(.9, -.55, .1), c.dir(0, 1, 0), w, c.dir(-.96, .05, 0).normalize()); serre(c.h, 'L', .22, .22, .2, w);
  }
  /** Le plan : par-dessus son épaule droite à lui, son visage à elle. */
  plan(k) { const { u, g } = this, [x, z] = this.place(.17), P = (a, b, y) => [x - u.x * a - g.x * b, y, z - u.z * a - g.z * b], [A, B, C] = [P(1.34, 1.06, 1.60), P(1.10, .95, 1.57), P(-.05, -.02, 1.475)]; return [[...A, ...C], [...B, ...C], k, 30]; }
}
