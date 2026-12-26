// Le corps d'un maquisard dans la journée jouable : marche, port, et mains posées sur l'outil par deux os (épaule, coude).
import * as THREE from 'three'; import { creuse } from './lieux.js'; import { repose } from './repos.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const B = { L:[6, 7, 8, 9], R:[12, 13, 14, 15] }, X = V(1, 0, 0), DROIT = Q();
const a_ = V(), b_ = V(), c_ = V(), t_ = V(), e_ = V(), h_ = V(), u_ = V(), v_ = V(), q1 = Q(), q2 = Q(), q3 = Q();
function tourneMonde(os, d) { os.parent.getWorldQuaternion(q2); os.getWorldQuaternion(q3); os.quaternion.copy(q2.invert().multiply(d).multiply(q3)); os.updateMatrixWorld(true); }
/** Ferme la main : pli des doigts à la racine et au milieu, pouce de 0 (ouvert) à 1 (rabattu). */
export function serre(h, cote, c1, c2, p, w = 1) {
  const m = h.prise[cote], o = h.os, i = B[cote][3], k = 1; for (const [b, ax, a] of [[i, m.ax, c1], [i + 1, m.ax, c2], [m.pou, m.a1, m.t1 * p], [m.pou + 1, m.a2, m.t2 * p]]) o[b].quaternion.slerp(q1.setFromAxisAngle(ax, a), w * k); o[B[cote][2]].updateMatrixWorld(true);
}
/** Un objet tenu rejoint sa place entre les mains et n'en bouge plus : seul l'écart du début s'efface (m, la part effacée à cette image). Il ne traîne jamais derrière celui qui marche ou se relève. */
export function suit(v, but, q, m) {
  const t = v.userData.tn; if (t) { v.position.sub(t.p).multiplyScalar(1 - m).add(but); v.quaternion.copy(t.q.invert().multiply(v.quaternion).slerp(DROIT, m).premultiply(q)); t.p.copy(but); t.q.copy(q); }
  else { v.position.lerp(but, m); v.quaternion.slerp(q, m); v.userData.tn = { p:but.clone(), q:q.clone() }; }
}
/** Où la main tient vraiment, dans le monde. */
export function paume(h, cote) { const [, , ic, id] = B[cote], j = h.j, M = h.os[ic]; return V(j[id][0] - j[ic][0], j[id][1] - j[ic][1], j[id][2] - j[ic][2]).multiplyScalar(.86).addScaledVector(h.prise[cote].n, .030).applyQuaternion(M.getWorldQuaternion(q2)).add(M.getWorldPosition(c_)); }
/** Amène la paume sur une cible du monde ; axe : direction du manche tenu (facultatif) ; doigts : direction des doigts, axe va alors vers le pouce. */
export function main(h, cote, cible, pole, axe, w = 1, doigts) {
  if (w < .02) return; if (w > .99) { pose(h, cote, cible, pole, axe, doigts); return; }
  // main à moitié posée : la pose entière, puis on revient vers le mouvement capturé
  const o = B[cote].slice(0, 3).map(i => h.os[i]), a = o.map(b => b.quaternion.clone()); pose(h, cote, cible, pole, axe, doigts); o.forEach((b, i) => b.quaternion.slerpQuaternions(a[i], b.quaternion.clone(), w)); o[0].updateMatrixWorld(true);
}
function pose(h, cote, cible, pole, axe, doigts) {
  const [ia, ib, ic, id] = B[cote], A = h.os[ia], F = h.os[ib], M = h.os[ic]; A.getWorldPosition(a_); F.getWorldPosition(b_); M.getWorldPosition(c_); const l1 = a_.distanceTo(b_), l2 = b_.distanceTo(c_);
  const bras = () => { // t_ : où va le poignet
    A.getWorldPosition(a_); F.getWorldPosition(b_); M.getWorldPosition(c_); t_.sub(a_); const d = Math.min(t_.length(), (l1 + l2) * .99); t_.normalize();
    v_.copy(pole).addScaledVector(t_, -pole.dot(t_)).normalize(); const co = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))); e_.copy(a_).addScaledVector(t_, l1 * co).addScaledVector(v_, l1 * Math.sqrt(1 - co * co)); h_.copy(a_).addScaledVector(t_, d);
    tourneMonde(A, q1.setFromUnitVectors(u_.copy(b_).sub(a_).normalize(), v_.copy(e_).sub(a_).normalize())); F.getWorldPosition(b_); M.getWorldPosition(c_); tourneMonde(F, q1.setFromUnitVectors(u_.copy(c_).sub(b_).normalize(), v_.copy(h_).sub(b_).normalize())); };
  u_.copy(cible).sub(a_).normalize(); t_.copy(cible).addScaledVector(doigts || u_, doigts ? -.085 : -.055); bras();
  if (axe) { // la main serre le manche : l'axe index-auriculaire suit le manche, au plus court
    const j = h.j, d0 = V(j[id][0] - j[ic][0], j[id][1] - j[ic][1], j[id][2] - j[ic][2]), lg = d0.length(), k0 = V(0, 0, 1); d0.normalize(); k0.addScaledVector(d0, -k0.dot(d0)).normalize(); M.getWorldQuaternion(q2); const k = k0.clone().applyQuaternion(q2), f = d0.clone().applyQuaternion(q2), ax = axe.clone().multiplyScalar(!doigts && k.dot(axe) < 0 ? -1 : 1); if (doigts) f.copy(doigts); else { M.getWorldPosition(c_); F.getWorldPosition(b_); f.multiplyScalar(.25).add(c_.sub(b_).normalize()); } /* poignet dans le prolongement de l'avant-bras */ f.addScaledVector(ax, -f.dot(ax)).normalize();
    const base = (p, q) => new THREE.Matrix4().makeBasis(p, q, p.clone().cross(q)), O = Q().setFromRotationMatrix(base(f, ax).multiply(base(d0.clone(), k0.clone()).transpose()));
    if (!doigts) { t_.copy(cible).sub(u_.copy(d0).multiplyScalar(lg * .86).addScaledVector(h.prise[cote].n, .030).applyQuaternion(O)); bras(); } // le manche passe dans la paume, pas dans les os
    M.parent.getWorldQuaternion(q2); M.quaternion.copy(q2.invert().multiply(O)); M.updateMatrixWorld(true); }
}
const mix = (k, t) => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); return a.slice(1).map((v, j) => v + (b[1 + j] - v) * u); };
// hache : prise basse (x, y, z), angle du manche (0 = droit devant, 90° = debout, 180° = derrière), dévers, écart des mains
const HACHE = [[0, .10, .84, .24, 62, .45, .40], [.12, .06, .95, .34, 58, .25, .42], [.28, .02, 1.25, .38, 80, .08, .40], [.42, 0, 1.62, .22, 138, 0, .30], [.5, 0, 1.70, .08, 168, 0, .20], [.55, 0, 1.70, .26, 120, 0, .16], [.60, 0, 1.40, .48, 52, 0, .14], [.64, 0, .985, .50, -3, 0, .13], [.74, 0, .985, .50, -3, 0, .13], [.90, .06, .89, .34, 36, .27, .14], [1, .10, .84, .24, 62, .45, .40]];
// abattre : prise basse (x, y, z), manche vers la droite (0 = devant, 90 = à droite, 150 = derrière l'épaule), hauteur du manche, écart des mains, torsion du buste (vers la droite)
const ABAT = [[0, .20, .90, .26, 58, -8, .28, 2, 12], [.14, .10, .98, .28, 84, 4, .40, 18, 4], [.32, -.06, 1.10, .25, 118, 18, .42, 38, 0], [.5, -.20, 1.25, .18, 152, 22, .36, 48, -4], [.55, -.10, 1.20, .30, 124, 26, .30, 34, 2], [.60, .08, 1.06, .33, 82, 8, .20, 10, 8], [.64, .25, .92, .46, 42, -24, .15, -12, 0], [.74, .25, .92, .46, 42, -24, .15, -12, 0], [.88, .23, .92, .34, 50, -14, .24, -4, 10], [1, .20, .90, .26, 58, -8, .28, 2, 12]]; const PLAT_ = [.25, .72, .65];
// un genou en terre derrière les rondins : le bassin et les jambes d'un tireur (le mouvement « genou » des soldats), le haut du corps reste à l'arme
const GENOU = { y:.51, q:{ 0:[0, -.247, 0, .969], 1:[.044, 0, -.024, .999], 2:[.032, .05, -.025, .998], 17:[-.6, .13, .33, .717], 18:[.756, .116, -.252, .593], 19:[-.161, .091, .103, .977], 20:[0, 0, 0, 1], 21:[.026, .235, -.097, .967], 22:[.607, .017, .035, .794], 23:[-.223, .054, .002, .973], 24:[-.319, 0, 0, .948] } }; for (const k in GENOU.q) GENOU.q[k] = new THREE.Quaternion(...GENOU.q[k]).normalize();
// assis dans la neige, la jambe gauche prise : le buste en arrière sur une main, la jambe allongée, l'autre pliée, le pied à plat (degrés, chaque os par rapport au précédent)
const TERRE = { y:.150, q:{ 0:[-34, 0, 0], 1:[12, 0, 0], 2:[14, 0, 0], 17:[-54, 4, 0], 18:[7, 0, 0], 19:[-4, 0, 0], 20:[0, 0, 0], 21:[-95, -8, 0], 22:[108, 0, 0], 23:[12, 0, 0], 24:[0, 0, 0] } }; for (const k in TERRE.q) TERRE.q[k] = new THREE.Quaternion().setFromEuler(new THREE.Euler(...TERRE.q[k].map(a => a * Math.PI / 180)));
// la pelle, un coup : où est le fer puis la poignée (vers le côté où l'on jette, hauteur, devant) : enfoncer, faire levier, soulever, jeter
const PELLE = [[0, 0, .26, .82, -.10, .96, .06], [.20, 0, .05, .80, -.10, .97, .28], [.31, 0, -.12, .82, -.08, .82, .32], [.45, 0, -.02, 1.0, -.10, .62, .22], [.60, .16, .34, 1.02, -.12, .80, .10], [.73, .84, .60, .58, -.06, .97, .10], [.81, .92, .50, .46, -.04, .95, .12], [1, 0, .26, .82, -.10, .96, .06]];
const tour = a => Math.atan2(Math.sin(a), Math.cos(a)), R = Math.PI / 180, cl = v => Math.max(0, Math.min(1, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Gestes joués d'un trait : durée, instant du contact, profondeur de la flexion. */
export const TRAIT = { prend:{ d:1.5, c:.45, p:1 }, pose:{ d:1.45, c:.54, p:.42 }, range:{ d:1.3, c:.46, p:.74 }, hache:{ d:.95, c:.46, p:.30 }, deroule:{ d:2.5, c:.60, p:.92 }, leve:{ d:1.9, c:2, p:0 }, ramasse:{ d:.85, c:.42, p:.86 }, casse:{ d:2.4, c:.72, p:.10 }, pelle:{ d:3.5, c:.60, p:.4 }, garnit:{ d:1.9, c:.90, p:0 }, saisit:{ d:1.25, c:.45, p:.14 }, rend:{ d:1.25, c:.50, p:.14 }, compte:{ d:3.4, c:.84, p:.10 }, verse:{ d:2.8, c:.50, p:.14 }, accroche:{ d:2.5, c:.62, p:0 }, decroche:{ d:2.3, c:.38, p:0 }, empoche:{ d:2.1, c:.40, p:1 }, boite:{ d:3.3, c:.40, p:0 }, embrasse:{ d:6.2, c:.01, p:0 }, poele:{ d:4.4, c:.50, p:.10 } }; // saisit, rend, compte : à hauteur de table, sans se baisser
/** Un coup de branche de sapin sur la neige : f de 0 à .5, de sa gauche vers sa droite ; de .5 à 1, le retour. u : où en est ce coup ; a : où elle est, vers la gauche ; l : de combien elle quitte la neige, le temps de reculer d'un pas. */
export const balayage = f => { const n = f < .5 ? 0 : 1, u = f * 2 - n; return { u, a:(n ? -1 : 1) * .80 * (1 - 2 * lis(.08, .66, u)), l:.10 * Math.sin(Math.PI * lis(.66, 1, u)) }; };
/** Compter n cartouches pendant le geste (f de 0 à 1) : k, celle qu'on tient ; e, où en est la main, de la rangée à la boîte (0 à .46) puis de la boîte à la rangée. */
export const compteur = (f, n) => { const u = cl((f - .14) / .70) * n, k = Math.min(n - 1, Math.floor(u)); return { k, e:u - k }; };
export class Corps {
  constructor(h, haut) { this.h = h; this.haut = haut; this.x = h.g.position.x; this.z = h.g.position.z; this.ry = h.g.rotation.y; this.v = 0; this.geste = null; this.f = 0; this.port = 0; this.brasse = 0; this.vk = .95 + Math.random() * .10; this.mw = 0; this.choc = 0; this.vu = 0; this.vers = V(); this.bw = 0; this.bp = V(); this.axe = null; this.face = false; this.biais = 0; }
  poser(x, z, ry) { this.x = x; this.z = z; if (ry != null) this.ry = ry; }
  /** Le cap du corps qu'on voit. Entre les bras d'un brancard, ou un tronc sur l'épaule, on ne tourne pas sur soi-même : il reste dans l'axe de la charge (axe : de l'autre porteur vers lui), à vingt-cinq degrés près, même quand les pas partent de côté. */
  get cap() { return this.ry + this.biais; }
  aligne(dt) {
    let w = 0; if (this.axe != null) { const e = () => tour(this.ry - this.axe - (this.face ? Math.PI : 0)); if (Math.abs(e()) > 1.85) this.face = !this.face; const d = e(); w = Math.max(-.44, Math.min(.44, d)) - d; } // face : il regarde la charge, il ne lui tourne pas le dos
    const m = 4.6 * dt, d = tour(w - this.biais) * (1 - Math.exp(-dt * 10)); this.biais += Math.max(-m, Math.min(m, d));
  }
  /** La droite (-1) ou la gauche (1) de ce qu'on porte à deux ; sans charge, celle du corps. */
  long(x, z) { const a = this.axe == null ? this.cap : this.axe + (this.face ? Math.PI : 0); return V(x, 0, z).applyAxisAngle(V(0, 1, 0), a); }
  tourne(a, dt, k = 9) { let d = a - this.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); const m = (this.net ? 6.5 : 3.8) * dt; this.ry += Math.max(-m, Math.min(m, d * (1 - Math.exp(-dt * k)))); return Math.abs(d); }
  /** Avant le mélangeur : choisit le clip. */
  anime(dt) {
    this.aligne(dt); const h = this.h, a = h.a, g = this.geste, f = this.f; h.g.position.set(this.x, this.haut(this.x, this.z), this.z); h.g.rotation.y = this.cap; if (this.hy != null) { h.os[0].position.y = this.hy; this.hy = null; } // le bassin que le genou avait baissé
    const cale = (n, t, fondu = .25) => { if (h.act !== a[n]) h.joue(n, fondu); a[n].timeScale = 0; a[n].time = Math.max(0, Math.min(.999, t)) * a[n].getClip().duration; };
    if (g === 'scie' || g === 'fend') { cale(g === 'scie' ? 'scier' : 'fendre', f, .35); return; }
    if (g === 'abat') { cale('fendre', f < .5 ? f * .55 : f < .64 ? .275 + (f - .5) / .14 * .345 : f, .35); return; }
    if (g === 'leve') { cale('lever', f / .42, .3); return; }
    if (g === 'table' || g === 'assis') { if (this.auCoin()) { const n = h.parle && a.parler_assis ? 'parler_assis' : 'ecouter_assis'; if (a[n] && h.act !== a[n]) h.joue(n, .5); } return; } // au feu, le soir, on ne parle avec les mains que quand on parle
    if (g === 'balaie') { cale('baisser', .10 + .03 * Math.sin(Math.PI * balayage(f).u), .35); return; }
    if (g === 'pelle') { const u = f * 2 % 1; cale('baisser', .5 * lis(0, .07, f) * (1 - lis(.93, 1, f)) * (.24 + .20 * lis(.08, .32, u) * (1 - lis(.50, .72, u)))); return; }
    if (TRAIT[g]) { // le clip « baisser » : debout, au plus bas au milieu, debout
      if (g === 'empoche') { cale('baisser', .5 * (this.pli?.[0] || 0) * lis(0, .38, f) * (1 - lis(.42, .72, f))); return; }
      if (g === 'poele') { cale('baisser', .5 * TRAIT.poele.p * lis(0, .22, f) * (1 - lis(.78, .98, f))); return; } // devant le foyer, un genou en terre (gw)
      const p = TRAIT[g].p * ((g === 'prend' || g === 'ramasse') && this.peu || 1); cale('baisser', g === 'deroule' ? .5 * p * lis(0, .22, f) * (1 - lis(.28, .50, f)) + .10 * lis(.62, .90, f) * (1 - lis(.92, 1, f)) : p < 1 ? .5 * p * lis(0, .40, f) * (1 - lis(.60, 1, f)) : f < .40 ? .5 * f / .40 : Math.max(.5, f)); return; }
    if (this.bas > .01 && this.v < .2) { cale('baisser', .5 * this.bas); return; } // on pose à deux : levee.js dit de combien on se baisse
    if (this.v > .14) {
      const vite = this.v > (h.act === a.courir ? 2.0 : 2.25) && this.port < .3 && this.brasse < .3, n = vite ? 'courir' : 'marcher', c = a[n], q = vite ? a.marcher : a.courir;
      if (h.act !== c) { const suite = h.act === q; h.joue(n, .22, suite ? q.time / q.getClip().duration * c.getClip().duration : .1); } c.timeScale = Math.max(.6, this.v / c.v * (vite ? 1 : 1 + .24 * Math.min(1, this.bw || 0) + .08 * Math.min(1, this.port || 0))) /* à deux sur une charge, on marche à petits pas pressés */; const pi = c.time / c.getClip().duration * 2 | 0; if (pi !== this.pied && this.v > .35) this.talon = true; this.pied = pi; }
    else { const n = h.parle && a.parler && !g ? 'parler' : 'attendre'; if (h.act !== a[n]) h.joue(n, .34, n === 'parler' ? 0 : this.dec ||= Math.random() * 2); }
  }
  /** Il mange sa soupe : la gamelle calée sur la cuisse, tenue de la main gauche ; la droite plonge la cuillère, la porte aux lèvres, la repose. Au bout d'une minute et demie, il a fini : la cuillère reste dedans. */
  mange(bol, t, w, dt) {
    const h = this.h, lo = this.dir(1, 0, 0), G = [17, 21].map(i => [h.os[i].getWorldPosition(V()), h.os[i + 1].getWorldPosition(V())]).sort((a, b) => b[1].dot(lo) - a[1].dot(lo))[0], b = G[0].lerp(G[1], .66).add(this.dir(-.035, .085, 0)), faim = t < 88 && (!bol.sol || t > 2.1), u = t / (5.1 + this.rg * .35) % 1, s = faim ? lis(.32, .50, u) * (1 - lis(.60, .80, u)) : 0;
    if (bol.sol && t < 2.2) { const p = lis(.40, 1.0, t) * (1 - lis(1.2, 1.95, t)), g = b.clone().sub(bol.sol).dot(this.dir(1, 0, 0)) > 0 ? -1 : 1; this.incline(1, 1, 0, 0, .52 * p); this.incline(2, 1, 0, 0, .40 * p); this.incline(1, 0, 0, 1, -.22 * g * p); b.lerp(bol.sol, 1 - lis(1.05, 1.95, t)); } // elle l'attendait par terre
    this.sm = s * w; this.incline(4, 1, 0, 0, .20 * s * w); const d = this.dir(-.50, .82, -.10).normalize().lerp(this.dir(-.62, -.18, .76).normalize(), s).normalize(), tour = faim ? .012 * Math.sin(t * 5) * (1 - s) : 0, p = b.clone().add(this.dir(-.012 + tour, .036, .012)).lerp(this.levres().add(this.dir(0, -.004, .006)), s).add(this.dir(-.02, 0, .07).multiplyScalar(Math.sin(Math.PI * s)));
    const z = V(0, 1, 0).addScaledVector(d, -d.y).normalize(); bol.g.position.copy(b); bol.g.rotation.y = this.ry; bol.cu.position.copy(p); bol.cu.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().cross(z), d, z)); bol.g.visible = bol.cu.visible = h.g.visible && this.auCoin() /* sitôt levé il ne l'a plus : elle le suivait jusqu'à la route du convoi */; this.tenus?.push(bol.g, bol.cu);
    main(h, 'L', b.clone().add(this.dir(.081, .026, -.002)), this.dir(.22, -.80, -.55), this.dir(.50, .85, 0).normalize(), w, this.dir(-.30, -.05, .95).normalize()); serre(h, 'L', .50, .55, .35, w);
    const r = this.fr = (this.fr ?? 1) + ((faim || !h.parle ? 1 : 0) - (this.fr ?? 1)) * (1 - Math.exp(-dt * 2.6)); main(h, 'R', p.clone().addScaledVector(d, .125), this.dir(-.30 - .40 * s, -.80 + .20 * s, -.50 + .25 * s), d, w * r); serre(h, 'R', 1.0, 1.05, .8, w * r);
  }
  /** Assis sur son rondin, au feu du soir (S.veillee donne la place, et le rang : 1 = mains jointes) ; un joueur : le geste « assis », voir siege.js. */
  auCoin() { return this.geste === 'assis' || this.geste === 'table' && !!this.auFeu && Math.hypot(this.x - this.auFeu[0], this.z - this.auFeu[1]) < .05; }
  loc(x, y, z) { return V(x, y, z).applyAxisAngle(V(0, 1, 0), this.cap).add(this.h.g.position); }
  dir(x, y, z) { return V(x, y, z).applyAxisAngle(V(0, 1, 0), this.cap); }
  /** Comme dir, mais le long de son échine : ce qu'il porte dans le dos le suit quand il se penche. */
  dos() { const g = this.dir(1, 0, 0), k = this.bf ?? 1, u = this.h.os[3].getWorldPosition(V()).sub(this.h.os[0].getWorldPosition(V())).normalize(), a = V().crossVectors(g, u).normalize(); return (x, y, z) => V().addScaledVector(g, x * k).addScaledVector(u, y).addScaledVector(a, z); }
  epaule() { const j = this.h.j, o = this.h.os; return V(j[12][0] - .070, j[12][1] + .135, .02).sub(V(...j[2])).applyMatrix4(o[2].matrixWorld); }
  /** Où l'on tient une charge contre soi : suit le buste quand il se penche, part vers le but quand on la pose. */
  avant() { const p = this.h.os[2].getWorldPosition(V()), u = this.h.os[3].getWorldPosition(V()).sub(this.h.os[1].getWorldPosition(V())).normalize(), n = this.dir(1, 0, 0).cross(u).normalize(); p.addScaledVector(u, -.10).addScaledVector(n, .31); this.cu = 0; if (this.brasse > .3 && ![1, 2, 5].includes(this.bc)) this.surCuisses(p); return this.vu > .001 ? p.lerp(this.vers, this.vu) : p; }
  /** Accroupi, ce qu'on tient dans les bras se pose sur les cuisses, contre le ventre, au lieu de passer au travers. De profil : z devant lui, y en hauteur ; r, le demi-tour du fagot. */
  surCuisses(p, r = .115) {
    const o = this.h.os, D = this.dir(0, 0, 1), P = i => { o[i].getWorldPosition(u_); return [u_.x * D.x + u_.z * D.z, u_.y]; }, c = [p.x * D.x + p.z * D.z, p.y], z0 = c[0], S = [[P(17), P(18), 1, r + .085], [P(21), P(22), 1, r + .085], [P(1), P(3), -1, r + .135]];
    for (let k = 0; k < 8; k++) for (const [a, b, s, d] of S) { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y), nx = -y / l * s, ny = x / l * s, t = ((c[0] - a[0]) * x + (c[1] - a[1]) * y) / (l * l), e = d - (c[0] - a[0]) * nx - (c[1] - a[1]) * ny; if (t > 0 && t < 1.15 && e > 0) { c[0] += nx * e; c[1] += ny * e; } }
    this.cu = lis(.02, .14, Math.hypot(c[0] - z0, c[1] - p.y)); p.addScaledVector(D, c[0] - z0); p.y = c[1];
  }
  /** Ses lèvres, une fois la tête en place : sous les yeux, devant (à un ou deux millimètres près, tous les visages les ont là). */
  levres() { return this.h.os[4].localToWorld(V(0, -.027, .121)); }
  /** Tourne la tête vers un point, sans dépasser ce qu'un cou permet. */
  vise(p, w) {
    const t = this.h.os[4], d = p.clone().sub(t.getWorldPosition(V())), l = d.length(); if (w < .02 || l < .05) return;
    const y = Math.max(-1, Math.min(1, tour(Math.atan2(d.x, d.z) - this.cap))), x = Math.max(-.5, Math.min(.85, -Math.asin(d.y / l)));
    q1.setFromEuler(new THREE.Euler(x, this.cap + y, 0, 'YXZ')); t.parent.getWorldQuaternion(q2); t.quaternion.slerp(q2.invert().multiply(q1), w); t.updateMatrixWorld(true);
  }
  incline(os, x, y, z, a) { tourneMonde(this.h.os[os], q1.setFromAxisAngle(this.dir(x, y, z), a)); }
  /** Posture, avant les mains : corps de face pour un geste, dos qui compense une charge, jambes qui enjambent le banc. */
  redresse(dt) {
    const o = this.h.os, g = this.geste, f = this.f; this.vecu = (this.vecu || 0) + dt; this.choc *= Math.exp(-dt * 14); this.gw = (this.gw || 0) + ((this.genou && !g && this.v < .35 || g === 'poele' && f > .02 && f < .80 ? 1 : 0) - (this.gw || 0)) * (1 - Math.exp(-dt * 6));
    if (this.gw > .01) { const w = lis(0, 1, this.gw), b = o[0]; this.hy = b.position.y; b.position.y += (GENOU.y * this.h.j[0][1] - b.position.y) * w; for (const i in GENOU.q) o[i].quaternion.slerp(GENOU.q[i], w); b.updateMatrixWorld(true); if (g !== 'poele') this.vise(this.loc(0, 1.05, 14), .85 * w); } // les yeux sur le sentier
    this.tw = (this.tw || 0) + ((this.terre && !g ? 1 : 0) - (this.tw || 0)) * (1 - Math.exp(-dt * 11)); if (this.tw > .01) { const w = lis(0, 1, this.tw), b = o[0], s = Math.sin((this.ts = (this.ts || 0) + dt) * 3.4); this.hy ??= b.position.y; b.position.y += (TERRE.y * this.h.j[0][1] - b.position.y) * w; for (const i in TERRE.q) o[i].quaternion.slerp(TERRE.q[i], w); b.updateMatrixWorld(true); this.incline(1, 1, 0, 0, .025 * s * w); this.incline(2, 1, 0, 0, .020 * s * w); this.vise(this.loc(.10, .20, 1.1), .75 * w); } // il respire vite, les yeux sur sa jambe
    if (this.mn > .01) { const w = this.mn, p = this.mp || 0; this.incline(1, 0, 1, 0, .26 * w); this.incline(2, 0, 1, 0, .20 * w); this.incline(1, 1, 0, 0, (.16 + .24 * p) * w); this.incline(2, 1, 0, 0, (.10 + .14 * p) * w); } // penché sur la manette, de face
    if (g === 'leve') for (const [cuisse, a, b] of [[17, .46, .76], [21, .66, .98]]) { const u = Math.sin(Math.PI * cl((f - a) / (b - a))); if (u > .01) { this.incline(cuisse, 1, 0, 0, -1.15 * u); this.incline(cuisse + 1, 1, 0, 0, 1.75 * u); } }
    const face = g === 'cloue' || g === 'tient', fait = face || (!g && this.v < .3 && (this.port > .3 || this.brasse > .3 || this.bw > .3)) ? 1 : 0; this.dr = (this.dr || 0) + (fait - (this.dr || 0)) * (1 - Math.exp(-dt * 7)); const w = this.dr;
    if (w > .02) { const q = o[0].quaternion, y = 2 * Math.atan2(q.y, q.w); q.premultiply(q1.setFromAxisAngle(V(0, 1, 0), -Math.atan2(Math.sin(y), Math.cos(y)) * w)); const p = (face ? .03 : this.brasse > .3 ? -.02 : .02) - this.choc * .03; o[0].updateMatrixWorld(true); o[0].getWorldQuaternion(q2); o[1].quaternion.slerp(q2.invert().multiply(q1.setFromEuler(new THREE.Euler(p, this.cap, 0, 'YXZ'))), w * .9); for (const i of [2, 3]) o[i].quaternion.slerp(q1.setFromAxisAngle(X, p), w * .85); o[0].updateMatrixWorld(true); }
    if (g === 'saisit' || g === 'rend') { const w = lis(.03, .38, f) * (1 - lis(.52, .94, f)), m = this.ml ? .12 * Math.min(1, this.bw * 3) : 0; this.incline(1, 1, 0, 0, (.34 + m) * w); this.incline(2, 1, 0, 0, (.24 + m) * w); this.incline(4, 1, 0, 0, -.22 * w); } // penché au-dessus de la table
    if (g === 'verse') { const w = lis(.30, .52, f) * (1 - lis(.70, .90, f)); this.incline(1, 1, 0, 0, .16 * w); this.incline(2, 1, 0, 0, .10 * w); }
    if (g === 'accroche' || g === 'decroche') { const u = g === 'accroche' ? f : 1 - f, w = lis(.08, .22, u) * (1 - lis(.30, .44, u)); this.incline(2, 1, 0, 0, .15 * w); this.incline(4, 1, 0, 0, .48 * w); } // la tête se baisse sous la bretelle
    if (g === 'boite') { const w = lis(.05, .34, f) * (1 - lis(.44, .60, f)); this.incline(1, 1, 0, 0, .15 * w); this.incline(2, 1, 0, 0, .12 * w); } // il se penche un peu par-dessus le lit
    if (g === 'empoche' && this.pli) { const w = lis(.02, .34, f) * (1 - lis(.42, .64, f)) * this.pli[1]; this.incline(1, 1, 0, 0, .58 * w); this.incline(2, 1, 0, 0, .42 * w); this.incline(4, 1, 0, 0, -.30 * w); } // penché de ce qu'il faut pour l'atteindre
    if (g === 'poele') { const w = lis(.03, .24, f) * (1 - lis(.76, .96, f)); this.incline(1, 1, 0, 0, .16 * w); this.incline(2, 1, 0, 0, .12 * w); this.incline(4, 1, 0, 0, -.08 * w); } // penché vers les braises
    if (g === 'compte') { const w = lis(.02, .13, f) * (1 - lis(.86, .99, f)); this.incline(1, 1, 0, 0, .24 * w); this.incline(2, 1, 0, 0, .18 * w); this.incline(4, 1, 0, 0, .10 * w); }
    { const w = this.fe = (this.fe || 0) + ((this.auCoin() ? 1 : 0) - (this.fe || 0)) * (1 - Math.exp(-dt * 3)), k = [.62, 1, 1, .86, .50][this.rg || 0] * w; if (w > .01) { this.incline(1, 1, 0, 0, .26 * k); this.incline(2, 1, 0, 0, .20 * k); this.incline(4, 1, 0, 0, -.23 * k); } } // au coin du feu, on se penche vers lui ; un joueur (rang 4), moins : on voit ce qu'il a devant lui
    if (g === 'pelle') { const u = f * 2 % 1, t = (lis(.50, .76, u) * (1 - lis(.84, 1, u)) * .62 - .10) * (this.ps || 1) * (this.pc ? -.6 : 1); this.incline(1, 0, 1, 0, t * .5); this.incline(2, 0, 1, 0, t * .5); }
    { const w = this.bl = (this.bl || 0) + ((g === 'balaie' ? 1 : 0) - (this.bl || 0)) * (1 - Math.exp(-dt * 7)); if (w > .01) { const a = g === 'balaie' ? balayage(f).a : 0, p = this.bs || 0; this.incline(1, 1, 0, 0, (.22 + .22 * p) * w); this.incline(2, 1, 0, 0, (.18 + .18 * p) * w); this.incline(4, 1, 0, 0, -.24 * p * w); this.incline(1, 0, 1, 0, .28 * a * w); this.incline(2, 0, 1, 0, .24 * a * w); } } // penché sur la neige, davantage quand la pente descend devant lui (bs) ; les épaules vont avec la branche
    if (g === 'abat') { const m = mix(ABAT, f), t = m[6] * R, l = m[7] * R; this.incline(1, 1, 0, 0, l * .6); this.incline(2, 1, 0, 0, l * .4); this.incline(1, 0, 1, 0, -t * .55); this.incline(2, 0, 1, 0, -t * .45); }
    if (this.port > .05 && !g) { this.incline(1, 0, 0, 1, -.08 * this.port); this.incline(1, 1, 0, 0, (this.v > .3 ? .09 : .03) * this.port); this.incline(4, 0, 0, 1, -.10 * this.port); }
    if (this.brasse > .05 && this.v > .3) this.incline(1, 1, 0, 0, -.07 * this.brasse);
    this.h.effort = this.pf && !g ? this.pf * this.bw : 0; if (this.pe && this.bw > .02 && !g) { const p = this.pe * this.bw; this.incline(1, 1, 0, 0, p * .62); this.incline(2, 1, 0, 0, p * .38); this.incline(4, 1, 0, 0, -p * .62 - this.h.effort * .7); } // tout le poids en avant, pour tirer ou pousser : le corps d'abord (effort, voir pas.js), puis le dos
    this.bf = (this.bf ?? 1) + ((this.bu && this.bw > .05 && this.flanc() < 0 ? -1 : 1) - (this.bf ?? 1)) * (1 - Math.exp(-dt * 5)); // une charge à sa droite : la crosse du fusil passe à gauche
    if (this.bu && !this.pa && this.bw > .05 && !g) { const s = this.flanc(); this.incline(1, 0, 0, 1, .09 * s * this.bw); this.incline(4, 0, 0, 1, -.07 * s * this.bw); } // le buste compense le poids qui tire d'un côté
    { const s = Math.max(this.gw, this.tw); this.h.plante?.(dt, s > .01 ? lis(0, 1, s) : 0); } if (this.gw > .01) this.h.pieds?.agenou(this.h, lis(0, 1, this.gw));   // les pieds, une fois le corps en place et avant les mains ; un genou en terre, ils ne portent plus
  }
  /** De quel côté est la poignée que l'on tient : 1 à gauche, -1 à droite. */
  flanc() { return (this.bp.x - this.x) * Math.cos(this.cap) - (this.bp.z - this.z) * Math.sin(this.cap) > 0 ? 1 : -1; }
  /** Après le mélangeur : mains et outil en main. o : ce que le jeu met à portée (scie, coupe, hache, bois, marteau, clou, coin, pris, rouleau, dt). */
  mains(o) {
    const h = this.h, g = this.geste, f = this.f, dt = o.dt || .033; let tenu = null; if (g !== this.gm) { this.gm = g; if (!this.outil) this.mw = 0; } this.mw = Math.min(1, this.mw + dt / .32);
    const W = lis(0, 1, this.mw), poing = (a, c = 'LR') => { for (const q of c) serre(h, q, a, a * 1.12, 1, W); }, deux = [['L', 1], ['R', -1]];
    if (g === 'scie' && o.scie) { const s = o.scie, y = V(0, 1, 0); main(h, 'L', s.clone().add(V(0, .055, 0)), this.dir(1, -.9, -.3), y, W); main(h, 'R', s.clone().add(V(0, -.035, 0)), this.dir(-1, -.9, -.3), y, W); poing(1.2); this.vise(o.coupe, .55 * W); }
    if ((g === 'fend' || this.outil && g !== 'abat' && (!TRAIT[g] || g === 'hache')) && o.hache) {
      const F = g === 'fend' ? f : 0, [x, y0, z, an, dv, ec] = mix(HACHE, F), y = y0 - (o.passe ? .26 * Math.max(0, Math.min(1, (F - .64) / .04, (.95 - F) / .12)) : 0), k = h.j[4][1] / 1.55, p = this.loc(x, y * (.55 + .45 * k), z), d = this.dir(-Math.sin(dv) * .7, Math.sin(an * R), Math.cos(an * R)).normalize();
      if (g === 'fend' && o.bois) { const w = lis(.55, .64, f) * (1 - lis(.76, .90, f)); p.x += (o.bois.x - p.x - .61 * d.x) * w; p.z += (o.bois.z - p.z - .61 * d.z) * w; } // le tranchant tombe au milieu du rondin
      this.hp = Math.min(1, (this.hp || 0) + dt / .35); this.tenir(o.hache, p.clone().addScaledVector(d, -.07), d, this.hp); main(h, 'L', p, this.dir(.9, -.75, .1), d, W); main(h, 'R', p.clone().addScaledVector(d, ec), this.dir(-.9, -.75, .1), d, W); poing(1.22); if (g === 'fend' && o.bois) this.vise(o.bois, .7 * W); } else if (g !== 'abat') this.hp = 0;
    // la cognée à plat : elle part derrière l'épaule droite et arrive de côté, le tranchant vers le tronc
    if (g === 'abat' && o.hache) {
      const [x, y, z, az, el, ec] = mix(ABAT, f), k = h.j[4][1] / 1.55, p = this.loc(x, y * (.55 + .45 * k), z), d = this.dir(-Math.sin(az * R) * Math.cos(el * R), Math.sin(el * R), Math.cos(az * R) * Math.cos(el * R)).normalize();
      const plat = this.dir(...PLAT_).normalize(), w = o.bois ? lis(.585, .638, f) * (1 - lis(.76, .90, f)) : 0; // au contact, le tranchant va au fond de l'entaille et s'y arrête : ni dessous, ni au travers du tronc
      if (w) p.lerp(o.bois.clone().addScaledVector(this.dir(0, 0, 1), .012 - .125 * (1 - .94 * creuse(o.bois.n || 0))).addScaledVector(plat.clone().cross(d).normalize(), -.17).addScaledVector(d, -.61), w);
      this.hp = Math.min(1, (this.hp || 0) + dt / .35); this.tenir(o.hache, p.clone().addScaledVector(d, -.07), d, this.hp, plat); main(h, 'L', p, this.dir(.9, -.75, .1), d, W); main(h, 'R', p.clone().addScaledVector(d, ec), this.dir(-.9, -.75, .1), d, W); poing(1.22); if (o.bois) this.vise(o.bois, .8 * W); }
    // la pelle : une main sur la béquille, l'autre au milieu du manche ; en recouvrant, on prend au tas et on jette dans le trou
    if (g === 'pelle' && o.pelle) {
      const u = Math.min(.9999, f) * 2 % 1, s = this.ps || 1, [px, py, pz, hx, hy, hz] = mix(PELLE, u), k = .55 + .45 * h.j[4][1] / 1.55, X = this.pc ? v => s * (.60 - .66 * v) : v => s * v, P = this.loc(X(px), py, pz), d = this.loc(this.pc ? s * (.34 - .3 * px + hx) : s * hx, hy * k, hz).sub(P).normalize(), w = lis(0, .05, f) * (1 - lis(.95, 1, f));
      const z = V(0, 1, 0).addScaledVector(d, -d.y).normalize().applyAxisAngle(d, (this.pc ? -1 : 1) * s * .95 * lis(.66, .78, u) * (1 - lis(.84, .96, u))), x = d.clone().cross(z); q1.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, d, z)); if (o.pelle.visible) { o.pelle.position.lerp(P, Math.max(w, .3)); o.pelle.quaternion.slerp(q1, Math.max(w, .3)); } else { o.pelle.visible = true; o.pelle.position.copy(P); o.pelle.quaternion.copy(q1); }
      const A = o.pelle.position, D = V(0, 1, 0).applyQuaternion(o.pelle.quaternion), T = V(1, 0, 0).applyQuaternion(o.pelle.quaternion), [hq, bq] = s > 0 ? ['R', 'L'] : ['L', 'R'], c = hq === 'R' ? -1 : 1; main(h, hq, A.clone().addScaledVector(D, 1.06), this.dir(.7 * c, -.3, -.7), T, w); main(h, bq, A.clone().addScaledVector(D, .50), this.dir(-.8 * c, -.5, -.3), D, w); serre(h, hq, 1.25, 1.3, 1, w); serre(h, bq, 1.25, 1.3, 1, w); this.vise(P, .75 * w); }
    if (g === 'balaie') this.balai?.(W); // la branche de sapin, voir convoi/balai.js
    if (g === 'cloue' && o.marteau && o.clou) {
      const fw = this.dir(0, 0, 1), l = f < .5 ? f * 2 : 1 - (f - .5) * 2, an = l * 1.25, d = this.dir(.45, .86, 0).applyAxisAngle(this.dir(1, 0, 0), -an * .9).normalize(), p = o.clou.clone().addScaledVector(fw, -.055).addScaledVector(this.dir(.45, .86, 0).normalize(), -.29).addScaledVector(fw, -l * .24).add(V(0, l * .20, 0)).add(this.dir(-l * .11, 0, 0)); // charnière au poignet
      const m = o.marteau; m.visible = true; tenu = [m, p.clone()]; const ex = fw.clone().addScaledVector(d, -fw.dot(d)).normalize(); m.position.copy(p).addScaledVector(d, -.03); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, d, ex.clone().cross(d)));
      main(h, 'R', p, this.dir(-1, -.6, -.2), d, W); main(h, 'L', o.clou.clone().add(this.dir(.13, .06, .035)), this.dir(1, -.6, 0), this.dir(-1, 0, 0), W, this.dir(-.15, 1, .1).normalize()); poing(1.25, 'R'); serre(h, 'L', .55, .75, .85, W); this.vise(o.clou, .8 * W); }
    if (g === 'tient' && o.coin) for (const [c, s] of deux) { const w = c === 'L' ? lis(0, .7, this.mw) : lis(.3, 1, this.mw); main(h, c, o.coin.clone().add(this.dir(.13 * s, .14 * s, -.01)), this.dir(s, -.7, 0), this.dir(-s, 0, 0), w, this.dir(0, 1, .12).normalize()); serre(h, c, .10, .14, .25, w); }
    // assis au coin du feu. Rang 0 : il tend les paumes vers les braises et les frotte de temps en temps ; 2 : les avant-bras sur les cuisses, mains jointes ; 1 et 3 : la gamelle sur la cuisse, la cuillère va et vient. Celui qui parle a les mains libres ; s'il mange, il laisse la cuillère dans la soupe
    if (this.fe > .02) { const bol = this.bol, w = this.fm = (this.fm || 0) + ((h.parle && !bol || this.bw > .05 || !this.auCoin() ? 0 : 1) - (this.fm || 0)) * (1 - Math.exp(-dt * 2.6)), t = this.tf = (this.tf || 0) + dt;
      if (bol) this.mange(bol, t, w, dt);
      else if (this.rg) { const c = h.os[18].getWorldPosition(V()).add(h.os[22].getWorldPosition(V())).multiplyScalar(.5).add(this.dir(0, .075 + .004 * Math.sin(t * .9), -.02)); for (const [q, s] of deux) { main(h, q, c.clone().add(this.dir(.022 * s, s * .012, 0)), this.dir(.8 * s, -.6, -.2), this.dir(.15 * s, .9, .35).normalize(), w, this.dir(-.42 * s, -.30, .85).normalize()); serre(h, q, .75, .85, .55, w); } }
      else { const u = t % 11, r = lis(6.6, 7.3, u) * (1 - lis(9.3, 10.1, u)), k = Math.sin(t * 13) * r, y = .80 + .015 * Math.sin(t * .7) - .03 * r; for (const [q, s] of deux) { main(h, q, this.loc((.105 - .082 * r) * s, y, .56 - .10 * r + .028 * k * s), this.dir(.75 * s, -.65, -.1), this.dir(-s * (1 - r) - .1 * s, r, 0).normalize(), w, this.dir(-.10 * s, .74 - .46 * r, .66).normalize()); serre(h, q, .16, .20, .15, w); } }
    } else this.fm = 0;
    if (this.port > .02) { main(h, 'R', this.epaule().add(this.dir(-.096, .116, .13)), this.dir(-.75, -1, .5), this.dir(0, 0, -1), this.port, this.dir(.77, .62, .12).normalize()); serre(h, 'R', .45, .50, .35, this.port); } // le bras passe devant la bûche, la main dessus la retient contre le cou
    if (this.brasse > .02 && this.bc === 3) { const c = this.avant(); for (const [q, s] of deux) { main(h, q, c.clone().add(this.dir(.165 * s, -.050, .090)), this.dir(.70 * s, -.60, -.70), this.dir(s, .05, 0).normalize(), this.brasse, this.dir(-.10 * s, .55, .83).normalize()); serre(h, q, .62, .72, .45, this.brasse); } } // un paquet d'armes : couché sur les avant-bras, les doigts remontent devant
    else if (this.brasse > .02 && this.bc === 5) { const c = this.avant(), k = this.brasse; main(h, 'R', c.clone().add(this.dir(-.05, -.40, .02)), this.dir(-.9, -.35, -.25), this.dir(-.60, 0, .75).normalize(), k, this.dir(.75, .05, .60).normalize()); main(h, 'L', c.clone().add(this.dir(.06, -.17, .165)), this.dir(.9, -.45, .10), this.dir(.10, 1, 0).normalize(), k, this.dir(-1, -.10, .02).normalize()); serre(h, 'R', .35, .40, .30, k); serre(h, 'L', .42, .50, .35, k); } // un sac : une main dessous, l'autre bras autour
    else if (this.brasse > .02) { const c = this.avant(), a = this.cu, X = this.bc === 4 ? .10 : 0; for (const [q, s] of deux) { main(h, q, c.clone().add(this.bc === 2 ? this.dir(.150 * s, -.095, .035) : this.bc === 1 ? this.dir(.245 * s, -.165, .06) : this.dir(.13 * s - X, -.085, .05).lerp(this.dir(.12 * s - X, -.085, .10), a)), this.dir(.7 * s, -.7, -.6).lerp(this.dir(s, -.6, -.3), a), this.dir(s, .1, 0).lerp(this.dir(.5 * s, .75, .3), a).normalize(), this.brasse, this.dir(-.2 * s, .22, 1).lerp(this.dir(-.75 * s, .35, .55), a).normalize()); serre(h, q, .55, .60, .30, this.brasse); } } // debout, les mains dessous ; accroupi (cu), le fagot est sur les cuisses, l'avant-bras passe dessous, coude dehors, et la main le retient devant
    // une charge portée à deux : les deux mains sur son bout, devant soi ou derrière
    if (this.bw > .02 && !g && this.bt) this.dessous(this.bp, this.bt, this.bw * this.bm[0], this.bw * this.bm[1]);
    else if (this.bw > .02 && !g && this.bd) this.corde(this.bp, this.bd, this.bw);
    else if (this.bw > .02 && !g && this.ha) { const c = this.avant(), y = this.dir(-.25, .80, -.55).normalize(); main(h, 'R', c.clone().add(this.dir(-.10, .13, -.10)), this.dir(-.9, -.6, -.1), y, this.bw); main(h, 'L', c.clone().add(this.dir(.03, -.04, -.03)), this.dir(.9, -.6, -.1), y, this.bw); serre(h, 'R', 1.25, 1.35, 1, this.bw); serre(h, 'L', 1.25, 1.35, 1, this.bw); } // la corde passée sur l'épaule, une main au-dessus de l'autre
    else if (this.bw > .02 && !g && this.pa) { const s0 = this.bu ? this.flanc() : 0, plat = this.pa < 0, w = Math.abs(this.pa); for (const [q, s] of deux) if (!s0 || s === s0) { main(h, q, this.bp.clone().add(this.dir(s0 ? 0 : (w < 1 ? w : .17) * s, 0, plat ? 0 : -.02)), this.dir(.6 * s, plat ? -.3 : -.8, plat ? -.8 : -.2), this.dir(-s, 0, 0), this.bw, plat ? this.dir(-.08 * s, Math.sin(this.pi || 0) - .16, Math.cos(this.pi || 0)).normalize() : this.dir(0, .9, .35).normalize()); if (plat) serre(h, q, .30, .55, .3, this.bw); else serre(h, q, .18, .22, .3, this.bw); } } // les paumes à plat contre la caisse, ou posées sur le bout des planches
    else if (this.bw > .02 && this.ml) for (const [q, s] of deux) { main(h, q, this.bp.clone().add(this.dir(.155 * s, .02, 0)), this.dir(.7 * s, -.5, -.6), V(0, 1, 0), this.bw, this.dir(-.12 * s, -.25, 1).normalize()); serre(h, q, .30, .40, .35, this.bw); } // une miche, entre les deux paumes
    else if (this.bw > .02 && (!g || this.auCoin()) && this.vt) { this.vise(this.loc(.10, 1.20, 1.7), .95 * this.bw); const l = this.levres(); this.vt(l); for (const [q, s] of deux) { main(h, q, l.clone().add(this.dir(.052 * s, -.030, .010)), this.dir(.70 * s, -1, 0), this.dir(.15 * s, .90, -.40).normalize(), this.bw, this.dir(-.75 * s, .30, .60).normalize()); serre(h, q, s > 0 ? .75 : .45, s > 0 ? .80 : .50, .6, this.bw); } } // l'harmonica : la gauche le tient, la droite se referme autour
    else if (this.bw > .02 && (!g || g === 'rend') && this.bu) { const s = this.flanc(), q = s > 0 ? 'L' : 'R'; main(h, q, this.bp, this.dir(.35 * s, -.1, -1), this.dir(0, 0, 1), this.bw); serre(h, q, 1.3, 1.35, .9, this.bw); } // une poignée de corde, le bras tendu
    else if (this.bw > .02 && !g) { const s0 = Math.sin(this.cap), k0 = Math.cos(this.cap), av = (this.bp.x - this.x) * s0 + (this.bp.z - this.z) * k0 > 0 ? 1 : -1, w = this.bw * (this.axe == null ? 1 : lis(.30, .75, this.long(0, 1).dot(this.dir(0, 0, 1)))) /* le temps de se retourner, il lâche */; for (const [q, s] of deux) { main(h, q, this.bp.clone().add(this.br ? this.long(.27 * s, 0) : this.long(.20 * s, 0)).add(V(0, this.br ? .02 : -.03, 0)), this.br ? this.dir(.35 * s, -.15, -1) : this.dir(.5 * s, -.3, -av), this.br ? this.long(0, 1) : null, w); serre(h, q, this.br ? 1.3 : 1.1, this.br ? 1.35 : 1.15, .9, this.bw); } } // entre les poignées du brancard, elles passent le long des hanches
    // garnir un chargeur : la gauche le tient debout devant soi, la droite prend une poignée de cartouches à la musette et les pousse du pouce, l'une après l'autre
    this.gn = (this.gn || 0) + ((g === 'garnit' || this.garnit ? 1 : 0) - (this.gn || 0)) * (1 - Math.exp(-dt * 7)); if (this.gn > .02 && o.chargeur) {
      if (g === 'garnit' && f < .05) this.gu = 0; const w = lis(0, 1, this.gn), u = this.gu = ((this.gu || 0) + dt / 1.9) % 1, a = lis(.05, .24, u) * (1 - lis(.93, 1, u)), n = (u - .26) / .66 * 5, e = n > 0 && n < 5 ? n % 1 : 0, b = lis(.15, .45, e) * (1 - lis(.60, .95, e)), d = this.dir(.10, .92, .34).normalize(), p = this.avant().add(this.dir(.03 - .05 * this.gw, -.07 + .17 * this.gw, -.05 + .05 * this.gw)).addScaledVector(d, -.010 * b), /* un genou en terre, au-dessus de la cuisse levée : la main passait au travers */ x = this.dir(1, 0, 0).addScaledVector(d, -this.dir(1, 0, 0).dot(d)).normalize(), T = p.clone().addScaledVector(d, .162 - .028 * b), M = o.chargeur;
      M.visible = this.gn > .3 && h.g.visible; M.position.copy(p); M.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, d, x.clone().cross(d))); if (M.children[1]) { M.children[1].visible = e > 0 && e < .5; M.children[1].position.copy(V(0, .137 - .012 * b, 0)); }
      main(h, 'L', p.clone().addScaledVector(d, -.045), this.dir(.8, -.8, -.25), d, w); serre(h, 'L', .95, 1.0, .75, w); main(h, 'R', h.os[0].getWorldPosition(V()).add(this.dir(-.17, .10, .13)).lerp(T, a).add(this.dir(-.02 * Math.sin(Math.PI * a), .03 * Math.sin(Math.PI * a), .02)), this.dir(-.8, -.7, -.3), this.dir(1, 0, .2).normalize(), w); serre(h, 'R', .85, .95, .55, w); this.vise(T, .72 * w); }
    else if (o.chargeur) o.chargeur.visible = false;
    // compter les cartouches : la droite les prend une à une dans la boîte et les met debout sur la planche, la gauche s'appuie au bord de la table
    if (g === 'compte' && o.balles) { const B = o.balles, { k, e } = compteur(f, B.n), w = lis(.02, .13, f) * (1 - lis(.86, .98, f)), t = e < .46 ? lis(0, .38, e) : lis(.50, .88, e), p = this.doigts = (e < .46 ? (k ? B.r(k - 1) : B.b).clone().lerp(B.b, t) : B.b.clone().lerp(B.r(k), t)).add(V(0, .050 + .045 * Math.sin(Math.PI * t), 0));
      main(h, 'R', p.clone().add(this.dir(-.01, .055, -.045)), this.dir(-.8, -.5, -.4), this.dir(1, 0, .2).normalize(), w, this.dir(.10, -.78, .62).normalize()); serre(h, 'R', .60, .70, .80, w); main(h, 'L', B.g, this.dir(.8, -.4, -.5), this.dir(-1, 0, 0), w, this.dir(-.1, -.25, 1).normalize()); serre(h, 'L', .25, .35, .3, w); this.vise(p, .7 * w); }
    // à terre : une main derrière soi dans la neige, l'autre serre la cuisse
    if (this.tw > .02 && !g) { const w = lis(0, 1, this.tw), K = h.os[17].getWorldPosition(V()).lerp(h.os[18].getWorldPosition(V()), .62).add(V(0, .085, 0)); main(h, 'L', this.loc(.30, .055, -.40), this.dir(.6, .1, -1), this.dir(.86, 0, .5), w, this.dir(.5, -.12, -.86).normalize()); serre(h, 'L', .12, .16, .2, w); main(h, 'R', K, this.dir(-.9, -.1, -.4), this.dir(.42, 0, -.9), w, this.dir(.90, -.18, .40).normalize()); serre(h, 'R', .85, .95, .5, w); }
    // l'exploseur : les deux mains sur la barre
    if (this.mn > .02 && this.mb && !g) for (const [q, s] of deux) { main(h, q, this.mb.clone().add(this.dir(.045 * s, 0, 0)), this.dir(.9 * s, -.15, -.5), this.dir(1, 0, 0), this.mn); serre(h, q, 1.25, 1.3, 1, this.mn); }
    // prendre et poser : les mains vont à l'objet lui-même, il ne part qu'avec elles
    if (g === 'prend' || g === 'pose' || g === 'saisit') {
      const n = o.pris || [], K = n[0]?.o.userData; if (g === 'prend' && (K?.k === 'T' || K?.k === 'c')) { const w = lis(.10, .40, f) * (K.tenu ? 1 : 1 - lis(.90, 1, f)), a = V(1, 0, 0).applyQuaternion(n[0].o.quaternion); if (K.k === 'T') this.dessous(n[0].o.position, a, w, w); else this.corde(n[0].o.position, a, w); }
      else for (const [q, s] of deux) {
        const v = n.length > 1 ? n[s > 0 ? 1 : 0] : n[0]; if (!v || (!v.b && q === 'L' && this.brasse > .5 && f < TRAIT[g].c)) continue;
        const w = !v.b ? lis(.10, .40, f) * (1 - lis(.58, .74, f)) : g !== 'pose' ? lis(.10, .40, f) * (v.o.userData.tenu ? 1 : 1 - (q === 'L' ? lis(.92, 1, f) : lis(.90, 1, f))) : (q === 'L' ? lis(.12, .28, f) : 1) * (1 - lis(.66, .84, f)); if (w < .02) continue;
        const a = V(1, 0, 0).applyQuaternion(v.o.quaternion), c = v.o.position.clone(); // les deux bouts du billet, ou une bûche dans chaque main
        if (v.b || n.length < 2) { if (Math.abs(a.y) > .7) c.add(this.dir(s * .10, .02, 0)); else c.addScaledVector(a, (a.dot(this.dir(1, 0, 0)) * s < 0 ? -1 : 1) * (v.l || .17)).add(V(0, v.b ? -(v.h || .05) : .02, 0)); }
        main(h, q, c, this.dir(s * .8, -.2, -.7), null, w); serre(h, q, .55, .65, .5, w); }
      if (n[0]) this.vise(n[0].o.position, .75 * lis(0, .15, f) * (1 - lis(.7, .95, f))); }
    if (this.anse && g !== 'verse') serre(h, 'R', 1.25, 1.35, .9, 1); this.anse = 0; // le seau pend à son anse
    if (g === 'range') this.vise(this.vers, .7 * lis(0, .15, f) * (1 - lis(.7, .95, f)));
    // vider un seau : la droite le lève devant soi et le tient par le bord, la gauche passe sous le fond et le bascule. p, a : son pied et son inclinaison ; bec, jet : d'où part l'eau
    this.seau = null; if (g === 'verse') {
      const w = lis(.04, .30, f) * (1 - lis(.78, .97, f)), t = lis(.36, .52, f) * (1 - lis(.70, .84, f)), a = .06 + 1.86 * t, u = this.dir(0, Math.cos(a), Math.sin(a)), n = this.dir(0, -Math.sin(a), Math.cos(a)), c = this.loc(-.03, 1.02 + .10 * t, .45 + .07 * t);
      this.seau = { p:c.clone().addScaledVector(u, -.17), a, w, bec:c.clone().addScaledVector(u, .17).addScaledVector(n, .12).toArray(), jet:this.dir(0, -.55, .40).toArray() }; // l'eau tombe au pied de la marmite, pas dedans
      main(h, 'R', c.clone().addScaledVector(u, .12).add(this.dir(-.175, 0, 0)).addScaledVector(n, -.02), this.dir(-.9, -.6, -.2), u, w, this.dir(.25, -.10, .95).normalize()); serre(h, 'R', .60, .75, .7, w); const v = lis(.22, .36, f) * (1 - lis(.80, .93, f)); main(h, 'L', c.clone().addScaledVector(u, -.19).add(this.dir(.03, 0, 0)), this.dir(.8, -.7, -.2), this.dir(1, 0, 0), v, n.clone()); serre(h, 'L', .25, .30, .3, v);
      this.vise(this.loc(0, .30, 1.2), .6 * lis(.05, .25, f) * (1 - lis(.8, .97, f))); }
    // la musette : la droite fait passer la bretelle par-dessus la tête et la met au clou, la gauche tient le sac (jeu/musette.js)
    if (o.musette) { const { H, S, N, r, l } = o.musette; main(h, 'R', H.clone().add(this.dir(-.01, -.03, -.03)), this.dir(-.9, -.5, -.1), null, r); serre(h, 'R', 1.0, 1.1, .8, r); main(h, 'L', S, this.dir(.9, -.7, -.2), null, l); serre(h, 'L', .45, .50, .4, l); this.vise(N, .55 * lis(.34, .50, g === 'accroche' ? f : 1 - f)); }
    // dans la cuisine : la droite prend l'objet et le glisse dans le sac, que la gauche ramène et tient ouvert
    if (o.poche) { const { H, S, r, l, axe, doigts, ferme, vise } = o.poche; main(h, 'R', H, this.dir(-.8, -.6, -.3), axe, r, doigts); serre(h, 'R', ...ferme, r); main(h, 'L', S, this.dir(.9, -.4, -.5), null, l); serre(h, 'L', .50, .60, .6, l); this.vise(vise, .7 * lis(0, .16, f) * (1 - lis(.84, .98, f))); }
    // la branche au sol : une main descend la prendre, l'autre garde le fagot
    if (g === 'ramasse') { const w = lis(.06, .40, f) * (1 - lis(.50, .82, f)); main(h, 'R', this.vers.clone().add(V(0, .05, 0)), this.dir(-.7, -.3, -.6), null, w); serre(h, 'R', .75, .85, .8, w * lis(.34, .46, f)); this.vise(this.vers, .75 * lis(0, .15, f) * (1 - lis(.6, .9, f))); }
    // la branche basse : on la prend à deux mains, on tire, elle casse
    if (g === 'casse') { const w = lis(.03, .16, f) * (1 - lis(.80, .97, f)), t = lis(.20, .70, f), s = Math.sin(f * 46) * .018 * lis(.18, .3, f) * (1 - lis(.66, .72, f)), c = this.vers.clone().add(this.dir(0, -.30 * t - .25 * lis(.70, .80, f) + s, -.20 * t - .10 * lis(.70, .80, f))); for (const [q, i] of deux) if (q === 'R' || this.brasse < .5) { main(h, q, c.clone().add(this.dir(.13 * i, .02 * i, 0)), this.dir(.8 * i, -.8, -.2), null, w); serre(h, q, 1, 1.05, .9, w); } this.vise(c, .8 * w); }
    if (g === 'hache' && o.hache && !this.outil) { const w = lis(.08, .42, f); main(h, 'R', o.hache.position.clone().addScaledVector(V(0, 1, 0).applyQuaternion(o.hache.quaternion), .47), this.dir(-.8, -.6, -.3), null, w); serre(h, 'R', 1.1, 1.2, 1, lis(.35, .5, f)); this.vise(o.hache.position, .6 * w * (1 - lis(.7, 1, f))); }
    if (g === 'deroule' && o.rouleau) { const w = lis(.05, .20, f) * (1 - lis(.90, 1, f)); for (const [q, s] of deux) { main(h, q, o.rouleau.clone().add(this.dir(s * .30, 0, -.06)), this.dir(s, -.5, -.3), null, w); serre(h, q, .8, .9, .6, w); } this.vise(o.rouleau, .8 * w); }
    repose(this, dt, main, serre); // debout, les mains vides : dans les poches, croisées, au feu (repos.js)
    // rien ne saute : un bras ou une tête ne tourne jamais plus vite qu'en vrai
    const mx = (g === 'fend' || g === 'cloue' || g === 'abat' ? 26 : g === 'prend' || g === 'pose' ? 15 : 10) * dt, P = this.pq ||= {}; for (const i of [4, 6, 7, 8, 12, 13, 14]) { const b = h.os[i], p = P[i] ||= b.quaternion.clone(), a = p.angleTo(b.quaternion); if (a > mx) b.quaternion.slerpQuaternions(p, b.quaternion.clone(), mx / a); p.copy(b.quaternion); } h.os[2].updateMatrixWorld(true);
    if (tenu) tenu[0].position.add(paume(h, 'R').sub(tenu[1])); // le marteau est dans la main, pas là où elle va
  }
  /** Un tronc tenu par-dessous, à deux mains : paumes en l'air, les doigts de l'autre côté. p : un point de son axe ; a : son axe ; l, r : combien chaque main y tient. */
  dessous(p, a, l, r) {
    const h = this.h, k = a.dot(this.dir(1, 0, 0)) < 0 ? -1 : 1, n = p.clone().sub(h.g.position).setY(0); n.addScaledVector(a, -n.dot(a)).setY(0); if (n.lengthSq() < 1e-4) n.copy(this.dir(0, 0, 1)); n.normalize().setY(.35).normalize();
    for (const [q, s, w] of [['L', 1, l], ['R', -1, r]]) if (w > .02) { main(h, q, p.clone().addScaledVector(a, k * s * .17).add(V(0, -.15, 0)), this.dir(.8 * s, -.7, -.5), a.clone().multiplyScalar(k * s), w, n); serre(h, q, .75, .9, .4, w); }
  }
  /** Une poignée de corde prise à deux mains, l'une contre l'autre. a : le sens de la corde. */
  corde(p, a, w) { for (const [q, s] of [['L', 1], ['R', -1]]) { main(this.h, q, p.clone().add(this.dir(.05 * s, 0, 0)), this.dir(.35 * s, -.1, -1), a, w); serre(this.h, q, 1.3, 1.35, .9, w); } }
  /** Outil en main : manche selon d, fer vers l'avant puis vers le bas ; k < 1 : il arrive de là où il était posé. */
  tenir(o, p, d, k = 1, axe) { o.visible = true; const ex = (axe || this.dir(1, 0, 0)).cross(d).normalize(); q1.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, d, ex.clone().cross(d))); if (k < 1) { const u = lis(0, 1, k); o.position.lerp(p, u); o.quaternion.slerp(q1, u); } else { o.position.copy(p); o.quaternion.copy(q1); } }
}
