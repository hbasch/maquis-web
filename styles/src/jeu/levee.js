// Les lourdes charges, à deux : le tronc, une grosse caisse, un container. On se baisse chacun à son bout, on lève ensemble, et les mains ne la quittent plus.
// L'hôte ne connaît que trois états (au sol ; « attend », un homme tient un bout ; « deux »). Ici, chaque machine en fait un seul mouvement : du sol à la hanche, de la hanche à l'épaule, puis de l'épaule au chevalet.
import * as THREE from 'three';
import * as L from './lieux.js';
import { REPLI } from './convoi/regles.js'; import { CLAIRIERE } from './histoire.js'; import { passage, gene, ENTREE } from './passage.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, tour = a => Math.atan2(Math.sin(a), Math.cos(a)), mi = (a, b, k) => a + (b - a) * k;
/** La charge est une ligne qui passe par son milieu. t : du milieu au bout ; g : du milieu à la prise ; e : hauteur de la ligne, posée ; un : hauteur de la prise tant qu'on attend l'autre ; deux : hauteur de la ligne, levée à deux ; loin : de la prise à l'homme, baissé puis debout ; h : quand on la monte ou qu'on se tourne pour partir, compté du lever à deux ; d : le temps de la lever, celui des jambes qui se déplient. */
const SORTE = {
  T:{ t:1.05, g:L.PRISE, e:L.SAPIN.r * .72, un:.80, deux:.80, loin:[.44, .36, .27], h:[.70, 1.60] },
  c:{ t:.475, g:.475, e:.24, un:.62, deux:.60, loin:[.56, .45, .355], h:[.80, 1.40], d:.80 },
  C:{ t:.875, g:.84, e:.17, un:.90, deux:.91, loin:[.285, .285, .285], h:[.60, .90] } };
/** La poignée de corde d'une caisse, tendue : du bout de la ligne à la main, vers le dehors et vers le haut. */
const CORDE = [.068, .058 + .071];
const DESCEND = .85, LACHE = 1.30; // au chevalet : le temps de le descendre, puis de retirer les mains
const POSE = 1.10, RETIRE = 1.50; // au traîneau : on la hisse par-dessus le bord, on la pose, on retire les mains
const DEPOSE = .95, DEBOUT = 1.65; // sous la toile : on le descend, puis on se redresse
const ENSEMBLE = 1.15; // le brancard : le temps de se lever à deux
const COUCHE = 1.05, RELEVE = 1.70; // à sa place : on le descend ensemble, puis on se redresse
const RELAIE = 1.0; // d'une paire de mains à l'autre

export class Levee {
  constructor(hv) { this.hv = hv; this.j = hv.j; this.l = {}; this.fin = null; }
  gere(o) { return !!SORTE[o.k] && (o.k !== 'c' || !!o.gros); }
  /** On la lève encore : personne ne marche avec. */
  tient(o) { if (o?.k === 'B') return !!this.b?.re || !!this.b?.vu && this.b.h < 1; const u = o && this.l[o.id]; return !!u && u.h < 1; }
  /** Un container passe à côté des deux poteaux de l'entrée, jamais au travers : le bout qui suit tourne autour. a : l'homme qui mène ; x, z : où l'autre irait. */
  contourne(id, a, x, z) {
    const M = (this.cotes ||= {})[id] ||= [], d = Math.hypot(x - a.x, z - a.z); let b = Math.atan2(x - a.x, z - a.z);
    L.POTEAUX.forEach(([X, Z], i) => { const r = Math.hypot(X - a.x, Z - a.z), w = tour(b - Math.atan2(X - a.x, Z - a.z)); if (r > d + .2 || r < .32 || Math.abs(w) > 1.3) { M[i] = 0; return; } const s = M[i] ||= w < 0 ? -1 : 1, e = Math.asin(.31 / r); if (w * s < e) b += s * e - w; });
    return [a.x + Math.sin(b) * d, a.z + Math.cos(b) * d];
  }
  objet(o) { return o.k === 'T' ? this.j.rec.v[o.id] : this.hv.jr.v[o.id + 'g']; }
  /** Une fois par image, après les pas : où en est chaque charge, et la place de ceux qui la lèvent. */
  pas(dt) {
    const j = this.j, G = j.G; for (const c of Object.values(j.C)) { c.mene = false; c.bas = 0; c.axe = null; }
    for (const o of G.o) { if (o.e !== 'deux' || !'BCT'.includes(o.k) || this.tient(o)) continue; const A = this.hv.porteur(o.p), B = this.hv.porteur(o.p2); if (!A || !B) continue; A.axe = Math.atan2(A.x - B.x, A.z - B.z); B.axe = A.axe + Math.PI; } // levée, elle tient chacun dans son axe (corps.js, aligne)
    for (const o of G.o) {
      if (o.k === 'B') { this.brancard(o, dt); continue; }
      if (!this.gere(o) || o.e !== 'attend' && o.e !== 'deux') continue; const A = this.hv.porteur(o.p); if (!A) continue;
      const u = this.l[o.id] ||= this.neuve(o, A); u.vu = true; u.o = o; u.A = A; u.B = o.e === 'deux' ? this.hv.porteur(o.p2) : null; u.ta += dt; this.leve(u, dt);
      // personne ne vient et l'on veut partir : on la repose
      if (o.e === 'attend' && A === j.c && j.autre()) { u.las = j.bouge && !j.c.geste ? (u.las || 0) + dt : 0; if (u.las > 1.1) { u.las = -9; j.envoie({ a:'lache' }); } }
    }
    for (const id in this.l) { const u = this.l[id]; if (u.vu) { u.vu = false; continue; } delete this.l[id]; const o = G.o.find(q => q.id === u.o.id); if (u.o.k === 'T' && u.B && u.h === 1 && G.j === 1 && G.r?.a.e === 'chevalet') this.arrive(u); else if ((o?.k === 'c' && o.e === 'repli' || o?.k === 'C' && o.e === 'cache') && !(u.B && u.h === 1 && this[o.k === 'c' ? 'range' : 'cache'](u, o))) j.son.bois([o.x, j.haut(o.x, o.z) + .5, o.z], 3); }
    if (this.fin) { this.accorde(this.fin); this[this.fin.k === 'T' ? 'descend' : 'hisse'](dt); }
  }
  /** Chaque machine choisit les places d'après ce qu'elle voit : si elles ne s'accordent pas, les deux joueurs vont au même bout. L'invité cède, il prend la place que l'hôte laisse. */
  accorde(f) {
    const j = this.j, lui = j.autre() && j.C[j.lui]; if (!lui || f.d || f.va || f.dit /* l'hôte l'a déjà écrit sur la caisse */ || !this.hv.ordre()) return; const a = f.qui.find(w => w.c === j.c), b = f.qui.find(w => w.c === lui); if (!a || !b) return;
    const loin = w => { const [x, z] = w.p || [w.x, L.SCIE.z + f.s * .27]; return Math.hypot(lui.x - x, lui.z - z); }; if (loin(a) + .35 < loin(b)) { a.c = lui; b.c = j.c; }
  }
  /** Le blessé sur son brancard. Le premier s'accroupit entre les bras, les mains aux poignées, et attend ; quand l'autre y est aussi, ils se lèvent ensemble. h : de 0, à terre, à 1, porté. */
  brancard(o, dt) {
    const j = this.j, b = this.b ||= { h:0, las:0 }; if (o.e !== 'sol') b.fin = null; else if (b.fin || b.qui && b.h >= 1 && Math.hypot(o.x - L.BRANCARD.x, o.z - L.BRANCARD.z) < .1) { b.vu = false; this.couche(o, b, dt); return; }
    if (this.relaie(o, b, dt)) return; if (o.e !== 'attend' && o.e !== 'deux') { b.h = b.las = 0; b.vu = false; b.qui = null; return; } b.qui = o.e === 'deux' ? [this.hv.porteur(o.p), this.hv.porteur(o.p2)] : null;
    if (!b.vu && o.e === 'deux') b.h = o.ici ? 0 : 1; b.vu = true; if (b.h >= 1) return; // on arrive en cours de route : il est déjà levé
    const A = this.hv.porteur(o.p), B = o.e === 'deux' ? this.hv.porteur(o.p2) : null, P = L.bouts(o), i = A && Math.hypot(A.x - P[0][0], A.z - P[0][1]) > Math.hypot(A.x - P[1][0], A.z - P[1][1]) ? 1 : 0; if (B) b.h = Math.min(1, b.h + dt / ENSEMBLE);
    [A, B].forEach((c, n) => { if (!c) return; const ici = c === j.c || !c.h.joueur; if (c.geste === 'prend' && ici) { c.geste = null; c.f = c.vu = 0; } c.bas = 1 - lis(0, 1, b.h); if (ici) this.mene(c, [...P[n ? 1 - i : i], c.ry], dt); });
    if (o.e === 'attend' && A === j.c && j.autre()) { b.las = j.bouge ? b.las + dt : 0; if (b.las > 1.1) { b.las = -9; j.envoie({ a:'lache' }); } } // personne ne vient et l'on veut partir
  }
  /** En haut du chemin, on le passe à d'autres : il ne bouge pas, ceux qui le prennent viennent aux poignées là où elles sont, et le joueur qui le lâche s'écarte d'un pas. Vrai tant que les mains changent. */
  relaie(o, b, dt) {
    const j = this.j, q = o.e === 'deux' ? [this.hv.porteur(o.p), this.hv.porteur(o.p2)] : null; if (!q?.[0] || !q[1]) { b.av = b.re = null; return false; }
    if (!o.va) { b.av = q.map(c => ({ c, x:c.x, z:c.z, ry:c.ry })); return false; }
    if (b.av && !b.re) { const P = b.av, d = (c, p) => Math.hypot(c.x - p.x, c.z - p.z), l = d(q[0], P[0]) + d(q[1], P[1]) <= d(q[0], P[1]) + d(q[1], P[0]) ? P : [P[1], P[0]]; b.re = { t:0, l:l.map((p, i) => ({ ...p, n:q[i], s:q[i] === p.c ? 0 : (p.x - q[i].x) * Math.cos(p.ry) - (p.z - q[i].z) * Math.sin(p.ry) < 0 ? -1 : 1 })) }; }
    b.av = null; const r = b.re; if (!r) return false; if ((r.t += dt) > RELAIE) { b.re = null; return false; }
    for (const p of r.l) { if (!p.n.h.joueur) this.mene(p.n, [p.x, p.z, p.ry], dt); if (p.s && p.c === j.c && r.t < .7) { const m = 1 - Math.exp(-dt * 4.5), X = p.x + Math.cos(p.ry) * p.s * .85, Z = p.z - Math.sin(p.ry) * p.s * .85; [j.c.x, j.c.z] = L.pousse(j.obs, j.c.x + (X - j.c.x) * m, j.c.z + (Z - j.c.z) * m, .2); } }
    return true;
  }
  /** Le blessé est arrivé près de la table : les deux porteurs vont jusqu'à sa place sans le lâcher, se baissent ensemble, puis se redressent. Avant, le brancard y glissait tout seul, parfois sous les pieds de celui qui menait. */
  couche(o, b, dt) {
    const j = this.j; let f = b.fin; if (!f) {
      const [A, C] = b.qui, P = L.bouts(o), d = (c, i) => Math.hypot(c.x - P[i][0], c.z - P[i][1]); b.qui = null; if (!A || !C) return; const i = d(A, 0) + d(C, 1) <= d(A, 1) + d(C, 0) ? 0 : 1, a = Math.atan2(P[0][0] - P[1][0], P[0][1] - P[1][1]);
      f = b.fin = { id:o.id, t:0, d:0, qui:[[A, i], [C, 1 - i]].map(([c, k]) => ({ c, p:P[k], face:Math.abs(tour(c.ry - a)) < Math.PI / 2 ? a : a + Math.PI })) }; } // chacun garde le dos, ou le visage, tourné vers lui
    f.t += dt; if (f.d > RELEVE) { b.h = b.las = 0; b.fin = null; return; } if (f.d) f.d += dt; let reste = 0; const [A, C] = f.qui.map(w => w.c); if (!f.d) { A.axe = Math.atan2(A.x - C.x, A.z - C.z); C.axe = A.axe + Math.PI; }
    for (const { c, p, face } of f.qui) {
      const X = p[0] - c.x, Z = p[1] - c.z, D = Math.hypot(X, Z), e = tour(Math.atan2(X, Z) - face); reste = Math.max(reste, D); c.bas = lis(0, COUCHE * .92, f.d) * (1 - lis(COUCHE + .14, RELEVE, f.d)); if (c !== j.c && c.h.joueur) continue; if (f.d) { this.mene(c, [...p, face], dt); continue; }
      c.mene = true; c.geste = null; c.v += ((D > .04 ? Math.min(1.35, D * 3 + .15) : 0) - c.v) * (1 - Math.exp(-dt * 8)); const m = Math.min(D, c.v * dt); if (D > .001) [c.x, c.z] = L.pousse(j.obs, c.x + X / D * m, c.z + Z / D * m, .2); c.tourne(face + (D > .25 && Math.abs(e) < 2.2 ? Math.max(-1.1, Math.min(1.1, e)) : 0), dt, 6); }
    if (!f.d && (reste < .12 || f.t > 2.6)) f.d = .001;
  }
  /** Le brancard que cet homme est en train de poser : ses mains ne le quittent qu'à terre. */
  depose(q) { const f = this.b?.fin; return f && f.d < COUCHE + .10 && f.qui.some(w => w.c === q) ? this.j.G.o.find(o => o.id === f.id) : null; }
  dessineB(v, dt) {
    const f = this.b.fin, [A, C] = f.qui.map(w => w.c), h = this.j.haut, e = 1 - lis(0, COUCHE, f.d), m = q => h(q.x, q.z) + .05 + (.765 * q.h.j[4][1] / 1.55 - .05) * e, a = m(A), c = m(C), X = V(1, 0, 0).applyQuaternion(v.quaternion), k = 1 - Math.exp(-dt * 16); let ry = Math.atan2(C.z - A.z, A.x - C.x), rz = Math.atan2(a - c, Math.max(.6, Math.hypot(A.x - C.x, A.z - C.z)));
    if (X.x * Math.cos(ry) - X.z * Math.sin(ry) < 0) { ry += Math.PI; rz = -rz; } v.position.lerp(V((A.x + C.x) / 2, (a + c) / 2, (A.z + C.z) / 2), k); v.quaternion.slerp(Q.setFromEuler(new THREE.Euler(0, ry, rz, 'YXZ')), k); return true;
  }
  neuve(o, A) {
    const x = Math.cos(o.r || 0), z = -Math.sin(o.r || 0), s = (A.x - o.x) * x + (A.z - o.z) * z < 0 ? -1 : 1, v = this.objet(o), u = { o, S:SORTE[o.k], x:o.x, z:o.z, u:[x * s, z * s], ta:0, tb:0, h:0 }; // u : du milieu vers celui qui l'a prise le premier
    const X = v ? V(1, 0, 0).applyQuaternion(v.quaternion) : V(x, 0, z); u.s = X.x * u.u[0] + X.z * u.u[1] < 0 ? -1 : 1; // le modèle est peut-être dans l'autre sens
    if (o.k === 'T') { const q = L.aCote(o); u.w = q.w; u.vers = [q.vers, q.vers]; u.face = [q.face, q.face]; }
    else { const r = Math.atan2(-u.u[0], -u.u[1]); u.vers = [r, r + Math.PI]; if (o.k === 'c') { const D = REPLI, k = -u.u[1] * (D[0] - o.x) + u.u[0] * (D[1] - o.z) < 0 ? -1 : 1, a = Math.atan2(-u.u[1] * k, u.u[0] * k); u.face = [a, a]; } else { if (this.hv.ouvre(o, [A.x, A.z])) u.vers[1] = r; u.face = u.vers; } } // une caisse s'emporte côte à côte, le visage vers le repli ; un container, l'un derrière l'autre
    if (o.e === 'deux') u.ta = u.tb = 9; // on arrive en cours de route : elle est déjà levée
    return u;
  }
  /** Du sol à la hanche, puis à l'épaule (ou tournés vers le chemin). P : les deux prises, sur la ligne du milieu. */
  leve(u, dt) {
    const j = this.j, S = u.S, [ux, uz] = u.u, H = j.haut, B = u.B; if (u.h === 1) { u.P = null; return; }
    if (B) { const [x, z] = this.place(u, 1, V(u.x - ux * S.g, 0, u.z - uz * S.g), 0, 0), loin = Math.hypot(B.x - x, B.z - z); if (!u.tb && B !== j.c && !B.h.joueur && loin > .7) { B.presse = true; if (loin < (u.dm ?? 99) - .05) { u.dm = loin; u.im = 0; } else u.im += dt; if (u.im > 3) this.droit(B, x, z, loin, dt); else j.marche(B, [+x.toFixed(2), +z.toFixed(2)], dt, u.vers[1]); } else u.tb += dt; }
    const D = S.d || .62, a = lis(0, D, u.ta), b = lis(0, D, u.tb), h = u.h = lis(...S.h, u.tb), F = V(u.x - ux * S.t, 0, u.z - uz * S.t), P = V(u.x + ux * S.g, 0, u.z + uz * S.g), hP = H(P.x, P.z); F.y = H(F.x, F.z) + S.e; P.y = hP + mi(S.e, S.un, a);
    const n = P.sub(F).normalize(), A = F.clone().addScaledVector(n, S.t + S.g), C = F.addScaledVector(n, S.t - S.g); // seul, l'autre bout reste dans la neige
    if (b) { A.lerp(V(u.x + ux * S.g, hP + S.deux, u.z + uz * S.g), b); const x = u.x - ux * S.g, z = u.z - uz * S.g; C.lerp(V(x, H(x, z) + S.deux, z), b); } u.P = [A, C]; u.k = [a, b];
    [u.A, u.tb ? B : null].forEach((c, i) => { if (!c || c !== j.c && c.h.joueur || h >= 1) return; const p = this.place(u, i, u.P[i], u.k[i], h); this.mene(c, p, dt); if (c === j.c && u.o.k === 'T' && h > 0) this.regarde(p[2], dt); });
  }
  /** Il n'avance plus vers sa place, quoi que ce soit qui l'arrête : il y va tout droit, sinon la charge resterait là et le joueur avec elle. */
  droit(c, x, z, loin, dt) { c.v += (1.3 - c.v) * Math.min(1, dt * 5); const m = Math.min(loin, c.v * dt); c.tourne(Math.atan2(x - c.x, z - c.z), dt, 6); c.x += (x - c.x) / loin * m; c.z += (z - c.z) / loin * m; }
  /** Où se tient l'homme du bout i : de côté pour le tronc, au bout pour le reste. */
  place(u, i, p, k, h) { const l = u.S.loin, d = mi(mi(l[0], l[1], k), l[2], h), [x, z] = u.w || (i ? [-u.u[0], -u.u[1]] : u.u); return [p.x + x * d, p.z + z * d, u.vers[i] + tour(u.face[i] - u.vers[i]) * h]; }
  mene(c, p, dt) { const m = 1 - Math.exp(-dt * 10); c.mene = true; c.v = 0; c.x += (p[0] - c.x) * m; c.z += (p[1] - c.z) * m; c.ry += tour(p[2] - c.ry) * m; if (c === this.j.c && c.geste) this.j.ou = p; }
  /** Le regard du joueur accompagne le demi-tour, sans l'imposer. */
  regarde(a, dt) { const j = this.j; j.cy += tour(a - j.cy) * (1 - Math.exp(-dt * 2.4)); }
  /** Les deux prises à cette image ; à l'épaule, elles suivent le corps de chacun. */
  prises(u) { return u.h === 1 ? [u.A.epaule(), u.B.epaule()] : u.P.map((p, i) => { const c = i ? u.B : u.A; return u.o.k === 'T' && u.h && c ? p.clone().lerp(c.epaule(), u.h) : p; }); }
  oriente(v, A, C, s, bas = 0) { const x = A.clone().sub(C).normalize().multiplyScalar(s), z = x.clone().cross(HAUT).normalize(), y = z.clone().cross(x); v.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); v.position.copy(A).add(C).multiplyScalar(.5).addScaledVector(y, -bas); }
  /** Met la charge où on la tient ; faux quand le dessin habituel s'en charge (posée, ou une caisse avec laquelle on marche). */
  dessine(o, v, dt) {
    if (this.fin?.id === o.id) return this.dessineRange(v, dt); if (o.k === 'B') return this.b?.re ? true : this.b?.fin ? this.dessineB(v, dt) : false;
    const u = this.l[o.id]; if (!u || !u.B && o.e === 'deux' || u.h === 1 && o.k !== 'T' || u.h < 1 && !u.P) return false; const p0 = v.position.clone(), q0 = v.quaternion.clone(), [A, C] = this.prises(u); this.oriente(v, A, C, u.s, o.k === 'C' ? u.S.e : 0);
    if (u.ta < .3) { const m = 1 - Math.exp(-dt * 20); v.position.lerpVectors(p0, v.position.clone(), m); v.quaternion.slerpQuaternions(q0, v.quaternion.clone(), m); }
    if (o.k === 'c') { const t = Math.asin(Math.max(-1, Math.min(1, (A.y - C.y) / A.distanceTo(C)))), m = 1 - Math.exp(-dt * 14); for (const a of v.children) if (a.userData.anse) { const sien = a.userData.anse === u.s; a.rotation.z += (a.userData.anse * (sien ? 1.92 - t : u.tb ? 1.92 + t : 0) - a.rotation.z) * m; } } // la corde se tend du côté où l'on tire
    return true;
  }
  /** Ce que cet homme a dans les mains : l'endroit, comment on le tient, et combien chaque main y tient. Rien s'il ne lève rien. */
  prise(q) {
    const f = this.fin, qui = f ? f.qui.findIndex(w => w.c === q) : -1; if (f && f.k !== 'T' && qui >= 0) return f.k === 'c' ? this.poignee(f, qui) : this.dessousC(f, qui);
    if (f?.k === 'T') { const i = qui; if (i < 0) return null; if (!f.d) return null; const p = this.poses(f)[i].clone(), w = 1 - lis(.90, LACHE, f.d), g = lis(0, DESCEND, f.d); p.tronc = f.axe; p.l = w * lis(.08, .45, g); p.r = w * lis(.02, .35, g); p.w = 1; p.penche = .22 * g * w; return p; }
    for (const id in this.l) {
      const u = this.l[id], i = u.A === q ? 0 : u.B === q ? 1 : -1; if (i < 0 || !u.P || u.h === 1 || i && !u.tb) continue; const k = u.o.k, [A, C] = this.prises(u), n = A.clone().sub(C).normalize(), p = (i ? C : A).clone(), s = i ? -1 : 1, y = V(0, 1, 0).addScaledVector(n, -n.y).normalize(); p.w = 1; p.tenu = true;
      if (k === 'T') { p.tronc = n; p.l = 1 - lis(.50, .90, u.h); p.r = 1 - lis(.40, .80, u.h); p.penche = .20 * (1 - u.h) * u.k[i]; }
      else if (k === 'c') { p.x += u.u[0] * s * CORDE[0]; p.z += u.u[1] * s * CORDE[0]; p.y += CORDE[1]; if (u.h > .5) p.une = true; else p.deux = V(-u.u[1], 0, u.u[0]); p.penche = u.h > .5 ? 0 : .12; }
      else p.addScaledVector(y, -u.S.e);
      return p; }
    return null;
  }
  /** Le poids de la charge sur l'épaule droite, de 0 à 1 ; null pour qui ne porte pas le tronc. */
  epaule(q) { const f = this.fin; if (f?.k === 'T') return f.qui.some(w => w.c === q) ? 1 - lis(.05, .55, lis(0, DESCEND, f.d)) : null; for (const id in this.l) { const u = this.l[id]; if (u.o.k === 'T' && (u.A === q || u.B === q)) return lis(.45, .95, u.h); } return null; }
  /** Pour les mains qui descendent la prendre : un repère sur la prise de cet homme, avec l'écart des mains et ce qu'il y a dessous. */
  repere(q) {
    const j = this.j, m = q.manche ||= new THREE.Object3D(), p = this.prise(q), moi = q === j.c, but = moi ? j.trait?.effet?.id : q.h.joueur ? null : q.pour; m.userData.tenu = !!p; let k = null, x = null;
    if (moi ? j.trait?.effet?.a === 'tas' : q.pour === 'tas') { if (moi ? j.trait.fait : q.f >= .45) { q.cible = []; return m; } const [X, Z] = CLAIRIERE.tas; m.position.set(X, j.haut(X, Z) + [.15, .15, .24, .33][Math.min(3, j.G.h.tas || 0)], Z); m.quaternion.copy(Q.setFromUnitVectors(V(1, 0, 0), V(Math.cos(q.ry), 0, -Math.sin(q.ry)))); Object.assign(m.userData, { k:'g', prise:[.19, .02], peu:[.95, .95, .88, .80][Math.min(3, j.G.h.tas || 0)] }); return m; } // le bois des feux : la brassée du dessus
    { const g = moi && j.trait?.effet?.a === 'saisir' && j.G.o.find(o => o.k === 'g' && o.id === but), v = g && this.hv.jr.v[g.id]; if (v) { if (g.e !== 'sol') { q.cible = []; return m; } m.position.copy(v.position); m.quaternion.copy(v.quaternion); Object.assign(m.userData, { k:'g', prise:[.19, .02], peu:.95 }); return m; } } // le même, lâché en chemin
    if (p) { m.position.copy(p); k = p.tronc ? 'T' : p.deux || p.une ? 'c' : 'C'; x = p.tronc || p.deux || q.dir(1, 0, 0); }
    else for (const o of j.G.o) { if (!this.gere(o) || !['sol', 'attend', 'camion'].includes(o.e) || (moi || but != null) && but !== o.id) continue; const v = this.objet(o); if (!v) continue; const X = V(1, 0, 0).applyQuaternion(v.quaternion); for (const s of [1, -1]) { const e = v.position.clone().addScaledVector(X, s * (o.k === 'c' ? .519 : SORTE[o.k].g)); if (Math.hypot(e.x - q.x, e.z - q.z) > (but != null ? .75 : .52)) continue; k = o.k; m.position.copy(e); if (k === 'c') m.position.y -= .03; x = k === 'T' ? X : V(0, 0, 1).applyQuaternion(v.quaternion); } }
    if (!k) return null; m.userData.k = k; m.quaternion.copy(Q.setFromUnitVectors(V(1, 0, 0), V(x.x, x.y, x.z).normalize())); m.userData.prise = k === 'T' ? [.17, .11] : k === 'c' ? [.055, .001] : [.19, .02]; return m;
  }
  // ---------- le tronc arrive au chevalet : on se met le long, on le descend dans les croix, puis on retire les mains
  arrive(u) {
    const S = L.SCIE, { A, B } = u, k = (A.z + B.z) / 2 < S.z ? -1 : 1, x = [S.x - k * L.PRISE, S.x + k * L.PRISE], d = (c, i) => Math.hypot(c.x - x[i], c.z - S.z - k * .27), i = d(A, 0) + d(B, 1) <= d(A, 1) + d(B, 0) ? 0 : 1;
    this.fin = { k:'T', u, s:k, t:0, d:0, qui:[{ c:A, x:x[i] }, { c:B, x:x[1 - i] }], face:-k * Math.PI / 2, vers:k > 0 ? Math.PI : 0, axe:V(x[i] - x[1 - i], 0, 0).normalize(), y:this.j.haut(S.x, S.z) + S.haut };
  }
  /** Où sont les deux prises pendant qu'on le descend : de l'épaule de chacun au chevalet. */
  poses(f) { const g = lis(0, DESCEND, f.d); return f.qui.map(w => w.c.epaule().lerp(V(w.x, f.y, L.SCIE.z), g)); }
  descend(dt) {
    const j = this.j, f = this.fin, z = L.SCIE.z; f.t += dt; if (j.G.ph !== 'travail') { this.fin = null; return; }
    if (!f.d) { let la = true; for (const { c, x } of f.qui) { const X = x - c.x, Z = z + f.s * .27 - c.z, D = Math.hypot(X, Z); if (D > .10) la = false; if (c !== j.c && c.h.joueur) continue; c.mene = true; c.geste = null; if (D > .03) { c.v += (Math.min(1.15, D * 3 + .15) - c.v) * (1 - Math.exp(-dt * 8)); const m = Math.min(D, c.v * dt); c.x += X / D * m; c.z += Z / D * m; } else c.v = 0; c.tourne(D > .45 ? Math.atan2(X, Z) : f.face, dt, 8); } if (la || f.t > 2.6) f.d = .001; }
    else { f.d += dt; const g = lis(0, DESCEND, f.d); for (const { c, x } of f.qui) if (c === j.c || !c.h.joueur) this.mene(c, [x, z + f.s * mi(.27, .46, g), f.face + tour(f.vers - f.face) * g], dt); if (f.d > DESCEND * .94 && !f.son) { f.son = 1; j.son.bois(j.lieu(L.SCIE.x, z, .7), 3); } if (f.d > LACHE) this.fin = null; }
  }
  /** Le tronc qu'on descend ; faux s'il n'y en a pas. */
  dessineFin(v) { const f = this.fin; if (f?.k !== 'T') return false; const [A, C] = this.poses(f); this.oriente(v, A, C, f.u.s); return true; }
  // ---------- la caisse arrive au traîneau : l'un derrière les patins, l'autre contre le bord ; ils la hissent par-dessus, la posent, la lâchent
  range(u, o) {
    const cv = this.hv.jr.cv, T = cv.tr, R = this.j.S.rangs?.gros[o.n], { A, B } = u; if (!R || !cv.on || !T || T.on) return false;
    const but = V(), q = new THREE.Quaternion(); cv.surTraineau(R, but, q); const X = V(1, 0, 0).applyQuaternion(q), flanc = c => (c.x - T.x) * Math.sin(T.a) + (c.z - T.z) * Math.cos(T.a), s = o.fl ?? (flanc(A) + flanc(B) < 0 ? -1 : 1); // du côté par où l'on arrive
    const P = [[R[0] - .94, .12 * s], [R[0] + .68, .66 * s]].map(p => cv.auTraineau(...p)), loin = (c, i) => Math.hypot(c.x - P[i][0], c.z - P[i][1]), a = o.f ?? (loin(A, 0) + loin(B, 1) <= loin(A, 1) + loin(B, 0) ? 0 : 1); // le plus près de l'arrière passe derrière : à deux, c'est l'hôte qui le dit
    const homme = (c, i) => { const e = but.clone().addScaledVector(X, i ? .54 : -.54); return { c, p:P[i], bord:i, face:Math.atan2(e.x - P[i][0], e.z - P[i][1]) }; };
    this.fin = { k:'c', id:o.id, u, t:0, d:0, pres:0, pose:POSE, fin:RETIRE, haute:R[1] > .9, but, x:X.multiplyScalar(a ? 1 : -1), qui:[homme(A, a), homme(B, 1 - a)], dit:o.f != null }; return true;
  }
  /** Sous la toile : le premier entré va au fond et se met le long du container ; l'autre le pose par le bout, du côté de l'entrée. Le chemin des deux est tracé d'avance (passage.js). */
  cache(u, o) {
    const { A, B } = u, j = this.j, ou = q => L.dansAbri(q.x, q.z), loin = c => { const p = ou(c); return Math.hypot(p[0] - ENTREE[0], p[1] - ENTREE[1]); }, [x, y] = ou(o), a = o.f ?? (loin(A) < loin(B) ? 1 : 0), dy = .62 /* accroupi derrière lui, il lui faut la place de ses genoux */, X = V(Math.cos(o.r), 0, -Math.sin(o.r)), P = [L.abri(x - u.S.g - .30, y), L.abri(x + .40, y + dy)], F = [Math.atan2(X.x, X.z), L.RY_ABRI], homme = (c, i) => ({ c, p:P[i], bord:i, face:F[i] });
    const va = passage(gene(j.obs, j.G.o.filter(q => q.k === 'C' && q.e === 'cache' && q !== o).map(ou), j.G.toile), ou(a ? A : B), ou(a ? B : A), [x, y], dy);
    this.fin = { k:'C', id:o.id, u, t:0, d:0, pres:0, pose:DEPOSE, fin:DEBOUT, haute:!!o.h, va, q:va.a(0), but:V(o.x, this.j.haut(o.x, o.z) + .05 + u.S.e + (o.h || 0), o.z), x:X, qui:[homme(A, a), homme(B, 1 - a)] }; return true;
  }
  /** Le container pendant qu'on le range : son milieu et son axe, de l'homme de l'entrée vers celui du fond. */
  axe(f) {
    const a = L.RY_ABRI + f.q.a, n = V(Math.cos(a), 0, -Math.sin(a)), [x, z] = L.abri(...f.q.m), m = V(x, this.j.haut(x, z) + f.u.S.deux, z), g = lis(0, DEPOSE, f.d); return { m:m.lerp(f.but, g), n:n.lerp(f.x, g).normalize() };
  }
  /** Les deux bouts de la charge, des mains des deux hommes à sa place. */
  bouts(f) {
    if (f.k === 'C') { const { m, n } = this.axe(f), s = f.qui[0].bord ? .875 : -.875; return [m.clone().addScaledVector(n, s), m.addScaledVector(n, -s)]; }
    const [a, b] = f.qui.map(w => w.c), H = this.j.haut, m = V((a.x + b.x) / 2, (H(a.x, a.z) + H(b.x, b.z)) / 2 + .60 + .10 * f.pres, (a.z + b.z) / 2), n = V(a.x - b.x, 0, a.z - b.z).normalize();
    const y = mi(m.y, f.but.y + .13, lis(0, .52, f.d)) - .13 * lis(.80, POSE, f.d), g = lis(.20, .92, f.d); m.lerp(f.but, g); m.y = y; n.lerp(f.x, g).normalize(); return [m.clone().addScaledVector(n, .475), m.addScaledVector(n, -.475)];
  }
  /** Les deux hommes suivent le chemin tracé, l'autre joueur aussi : sans quoi le container suivrait l'un et quitterait les mains de l'autre. Chacun marche devant soi, celui qui suit le visage vers la charge, celui qui mène lui tournant le dos ; au fond, il se tourne et la laisse glisser le long de lui. */
  passe(f, dt) {
    const { n } = this.axe(f); f.pres = f.q.k; for (const { c, bord, face } of f.qui) {
      const [x, z] = L.abri(...(bord ? f.q.F : f.q.P)), X = x - c.x, Z = z - c.z, v = dt > 0 ? Math.hypot(X, Z) / dt : 0, s = bord ? 1 : -1, dehors = Math.atan2(n.x * s, n.z * s), vers = bord ? dehors : dehors + Math.PI, ecart = Math.atan2(X, Z) - vers; c.mene = true; c.geste = null; c.x = x; c.z = z; c.v += (Math.min(v, 1.6) - c.v) * (1 - Math.exp(-dt * 10));
      if (bord && f.q.k > .30) c.tourne(face, dt, 7); else { c.axe = dehors; c.face = !bord; c.tourne(vers + (v > .25 ? Math.max(-1.3, Math.min(1.3, Math.atan2(Math.sin(ecart), Math.cos(ecart)))) : 0), dt, 8); } } // ses pas partent de côté ou en arrière plutôt que de lui faire tourner le dos à la charge
    if (f.t >= f.va.T) f.d = .001;
  }
  hisse(dt) {
    const j = this.j, f = this.fin, cv = this.hv.jr.cv; f.t += dt; if (f.k === 'c' ? !cv.on || cv.tr.on : j.G.ph !== 'para') { this.fin = null; return; }
    if (f.va) { if (!f.d) f.q = f.va.a(f.t); if (f.qui.some(w => w.c === j.c)) { const { n } = this.axe(f); this.regarde(Math.atan2(n.x, n.z), dt * .8); } if (!f.d) { this.passe(f, dt); return; } } // le regard suit le container
    if (!f.d) {
      let reste = 0; for (const { c, p, face } of f.qui) {
        const X = p[0] - c.x, Z = p[1] - c.z, D = Math.hypot(X, Z); reste = Math.max(reste, D); if (c !== j.c && c.h.joueur) continue; c.mene = true; c.geste = null;
        c.v += ((D > .04 ? Math.min(1.35, D * 3 + .15) : 0) - c.v) * (1 - Math.exp(-dt * 8)); const m = Math.min(D, c.v * dt); if (D > .001) [c.x, c.z] = L.pousse(j.obs, c.x + X / D * m, c.z + Z / D * m, .25); c.tourne(D > .5 ? Math.atan2(X, Z) : face, dt, 8); }
      f.pres = Math.max(f.pres, lis(1.5, .4, reste)); if (reste < .12 || f.t > 3.2) f.d = .001; return; }
    f.d += dt; for (const { c, p, face } of f.qui) { if (c === j.c || !c.h.joueur || f.va) this.mene(c, [...p, face], dt); if (f.k === 'C') c.bas = (f.haute ? .55 : 1) * lis(0, DEPOSE * .92, f.d) * (1 - lis(DEPOSE + .14, DEBOUT + .15, f.d)); }
    if (f.d > f.pose - .05 && !f.son) { f.son = 1; j.son.bois([f.but.x, f.but.y, f.but.z], 3); } if (f.d > f.fin) this.fin = null;
  }
  dessineRange(v, dt) {
    const f = this.fin, p0 = v.position.clone(), q0 = v.quaternion.clone(), [A, C] = this.bouts(f); this.oriente(v, A, C, f.u.s, f.k === 'C' ? f.u.S.e : 0); if (f.t < .35) { const m = 1 - Math.exp(-dt * 18); v.position.lerpVectors(p0, v.position.clone(), m); v.quaternion.slerpQuaternions(q0, v.quaternion.clone(), m); }
    for (const a of v.children) if (a.userData.anse) a.rotation.z += (a.userData.anse * (f.d < POSE + .08 ? 1.92 : 0) - a.rotation.z) * (1 - Math.exp(-dt * 12)); return true;
  }
  /** Sous le container : au bout, ou le long quand on s'est mis à côté. */
  dessousC(f, i) {
    const { m, n } = this.axe(f), w = f.qui[i], p = m.addScaledVector(n, w.bord ? mi(f.u.S.g, .40, f.pres) : -f.u.S.g), v = V(w.c.x - p.x, 0, w.c.z - p.z).normalize(), g = lis(0, DEPOSE, f.d); if (w.bord) p.addScaledVector(v, .15 * f.pres);
    p.y -= f.u.S.e; p.w = 1 - lis(DEPOSE + .05, DEPOSE + .34, f.d); p.penche = p.w * (w.bord ? .25 : .10) * g; return p;
  }
  /** La main sur la corde : une seule en marchant, les deux pour la hisser. */
  poignee(f, i) {
    const E = this.bouts(f), n = E[i].clone().sub(E[1 - i]).setY(0).normalize(), p = E[i].addScaledVector(n, CORDE[0]), w = 1 - lis(POSE + .04, POSE + .34, f.d); p.y += CORDE[1]; p.w = w;
    if (f.pres < .45) { p.une = true; p.penche = 0; } else { p.deux = V(-n.z, 0, n.x); p.penche = w * mi(.10, f.qui[i].bord ? f.haute ? .30 : .52 : .16, lis(.10, .80, f.d)); } return p;
  }
}
