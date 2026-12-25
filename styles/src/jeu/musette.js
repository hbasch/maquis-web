// La musette de chacun, du matin du départ à la dernière nuit : on y range trois choses, on la porte à la hanche, puis elle a son clou, au fond de l'abri. Sa forme : reel/musette.js.
import * as THREE from 'three';
import * as L from './lieux.js';
import { paume } from './corps.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const HAUT = V(0, 1, 0), AVANT = /^(cuisine|matin|travail)$/, LIBRE = /^(accroche|decroche)$/, cl = v => Math.max(0, Math.min(1, v));
// ce que fait la main pour chaque objet, du point de vue de celui qui le prend (gauche, haut, devant) : où se met la paume, vers où vont le pouce et les doigts, et comme elle se ferme ; puis la place qu'il prend dans le sac
const PRISES = {
  pain:{ p:[-.135, .035, -.03], axe:[0, 1, 0], doigts:[.45, -.10, .89], ferme:[.45, .55, .5], fin:'bord', v:.42 }, chandail:{ p:[-.02, .076, -.150], axe:[1, -.30, 0], doigts:[0, -.20, .98], ferme:[.40, .50, .8], fin:'bord', v:.42 },
  souliers:{ p:[0, .126, .012], axe:[1, 0, 0], doigts:[0, -.88, .47], ferme:[1.0, 1.1, .8], fin:'talon', v:.36 }, couteau:{ p:[0, -.024, -.008], axe:[1, .05, 0], doigts:[.10, -.55, .84], ferme:[1.1, 1.2, .9], fin:'pointe', v:.03 }, photo:{ p:[-.03, .115, -.01], axe:[1, 0, 0], doigts:[0, -.80, .60], ferme:[.55, .65, .6], fin:'droit', v:.06 },
};
const AXE = V(.90, .42, 0), DOIGTS = V(.42, -.90, .10); // la main au-dessus du sac, les doigts vers le fond
/** Un repère : y vers h, z au plus près de v. */
const repere = (h, v) => { const y = h.clone().normalize(), z = v.clone().addScaledVector(y, -v.dot(y)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); };

export class Musettes {
  constructor(hv) {
    const j = this.j = hv.j; this.hv = hv; this.l = j.S.musette || {}; this.clous = []; if (!this.l.Weygand) return;
    this.mur = new THREE.Quaternion().setFromAxisAngle(HAUT, L.RY_ABRI); const [a, b] = L.abri(0, -1), [c, d] = L.abri(0, 0), dehors = V(a - c, .25, b - d).normalize();
    this.clous = L.MUSETTES.map(m => { const o = j.faire('clou'); o.position.set(m.p[0], j.ysol + m.y, m.p[1]); o.quaternion.setFromUnitVectors(HAUT, dehors); return o; });
  }
  /** Le joueur qui porte ce corps (rien, si c'est un homme du camp), et où est sa musette : 1 sur lui, 2 à son clou, 0 nulle part. */
  id(n) { const j = this.j, c = j.C[n]; return c === j.c ? this.hv.moi : c === j.C[j.lui] && j.autre()?.id || null; }
  ou(n) { const G = this.j.G, id = this.j.lancee && G.h && this.id(n); if (!id) return 0; const m = G.h.mus?.[id] || 0; return m === 2 || !m && AVANT.test(G.ph) ? 1 : 2; }
  /** Son clou : le premier pour l'hôte, le second pour l'autre. */
  clou(n) { return L.MUSETTES[n === 'Weygand' ? 0 : 1]; }
  /** Où pend le sac au clou : la bretelle tendue, le dos contre les rondins. */
  pendue(m, k) { const N = V(k.p[0], this.j.ysol + k.y, k.p[1]); return { N, M:V(k.sac[0], N.y - Math.sqrt(Math.max(.01, m.L ** 2 - m.C ** 2)), k.sac[1]) }; }
  /** On la passe par-dessus la tête, on l'accroche ; ou l'inverse. Rend ce que tiennent les mains (corps.js) ; elle est dessinée ici, entre le corps et le clou. */
  geste(c, dt) {
    const n = c.h.nom, m = this.l[n]; if (!m || !LIBRE.test(c.geste)) return null; const f = c.geste === 'accroche' ? c.f : 1 - c.f, P = V(), q = new THREE.Quaternion(), { N, M } = this.pendue(m, this.clou(n));
    m.vu(true); m.pas(dt); m.hanche(P, q); const quitte = lis(.10, .40, f), va = lis(.24, .62, f), H = this.passe(c, m, N, f);
    const A = P.clone(), B = c.loc(.40, P.y - c.h.g.position.y + .06, .24), u = 1 - va, D = A.multiplyScalar(u * u).addScaledVector(B, 2 * u * va).addScaledVector(M, va * va); q.slerp(this.mur, lis(.22, .60, f)); // le sac quitte la hanche par le côté, et finit contre le mur
    if (quitte > 0) { m.vu(false); m.libre(true); m.tend(H, D, q, quitte >= 1 ? null : i => lis(.10 + .05 * (1 - i), .22 + .05 * (1 - i), f)); } else m.libre(false);
    const S = D.clone().add(V(-.10, -.17, .075).applyQuaternion(q)); return { H, S, N, r:lis(.02, .11, f) * (1 - lis(.68, .86, f)), l:lis(.14, .30, f) * (1 - lis(.66, .82, f)), tete:lis(.10, .22, f) * (1 - lis(.30, .44, f)) };
  }
  // ---------- dans la cuisine : ranger un objet
  /** Il va prendre k, l'objet o de la pièce, qui est en p. Rend où se mettre : tout près, du côté où il est déjà, sans passer à travers un meuble. */
  vers(k, o, p) {
    const j = this.j, c = j.c, l = this.l[c.h.nom]; if (!l) return null; this.remet(); let b = null, m = 1e9; o.userData.repos ||= { p:o.position.clone(), q:o.quaternion.clone() };
    for (let r = .44; r < 1; r += .06) for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, x = p[0] + Math.sin(a) * r, z = p[1] + Math.cos(a) * r; if (!L.libre(j.obs, x, z, .18)) continue; let g = Math.hypot(x - c.x, z - c.z) + Math.max(0, r - .62) * 3; for (let t = .2; t < 1; t += .2) if (!L.libre(j.obs, c.x + (x - c.x) * t, c.z + (z - c.z) * t, .08)) { g += 4; break; } if (g < m) { m = g; b = [x, z, r]; } }
    if (!b) return null; // de combien se baisser, puis se pencher, pour que la main arrive
    const y = o.userData.repos.p.y + PRISES[k].p[1], bas = cl((.78 - y) / .62), D = b[2] + PRISES[k].p[2]; let a = 0; while (a < 1.05 && Math.hypot(.16, D - .47 * Math.sin(.75 * bas + a), y - (.95 - .38 * bas + .47 * Math.cos(.75 * bas + a))) > .55) a += .05; c.pli = [bas, a]; this.prise = { k, o, t:0 }; return b;
  }
  /** L'objet retrouve sa place : il ne se voit plus, mais une autre partie peut commencer. */
  remet() { const e = this.prise; if (!e) return; const r = e.o.userData.repos; e.o.position.copy(r.p); e.o.quaternion.copy(r.q); e.o.scale.setScalar(1); this.prise = null; }
  /** L'objet se voit-il encore dans la pièce ? la : il n'est pas encore à lui, selon l'hôte. */
  vu(k, la) { const e = this.prise; return e?.k !== k ? la : e.mis ? la && e.t > .8 : e.f > 0 || la; }
  /** La droite prend l'objet où il est, l'amène devant soi et le glisse dans le sac, que la gauche a ramené. Rend ce que font les mains (corps.js) ; e.C, e.Q : où en est l'objet. */
  empoche(c, dt) {
    const m = this.l[c.h.nom], e = this.prise; if (!m || !e || c.geste !== 'empoche' || c !== this.j.c) return null; const f = e.f = c.f, P = V(), q = Q(), k = PRISES[e.k], w = a => c.dir(...a), t = lis(.44, .70, f), mix = (a, b) => w(a).lerp(w(b), t).normalize();
    m.tire(.95 * lis(.24, .50, f) * (1 - lis(.86, 1, f))); m.hanche(P, q);
    if (!e.g) { const r = e.o.userData.repos, g = w(k.p); e.p = e.o.parent.localToWorld(r.p.clone()); e.g = g; const x = k.fin === 'bord' ? V(g.x, 0, g.z).normalize() : V(0, 0, 1).applyQuaternion(r.q); e.fin = k.fin === 'droit' ? r.q.clone().invert() : k.fin === 'pointe' ? Q().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2) : repere(V(0, 1, 0), V(0, 0, 1)).multiply(repere(k.fin === 'bord' ? x : x.negate(), HAUT).invert()); } // au premier instant, tourné vers lui : par où on le tient, et dans quel sens il entrera dans le sac
    const u = lis(.42, .70, f), d = lis(.70, .81, f), A = c.loc(.02, P.y - c.h.g.position.y + .24, .40), B = V(0, .17 - .33 * d, .042).applyQuaternion(q).add(P), T = Q().slerp(q.clone().multiply(e.fin), lis(.44, .68, f));
    e.C = e.p.clone().multiplyScalar((1 - u) ** 2).addScaledVector(A, 2 * u * (1 - u)).addScaledVector(B, u * u); e.T = T; e.H = e.g.clone().applyQuaternion(T).add(e.C);
    return { H:e.H, axe:mix(k.axe, AXE), doigts:mix(k.doigts, DOIGTS), ferme:k.ferme, S:V(-.06, -.015, .07).applyQuaternion(q).add(P), r:lis(.04, .34, f) * (1 - lis(.84, .97, f)), l:lis(.22, .44, f) * (1 - lis(.84, .97, f)), vise:e.p.clone().lerp(P, u) };
  }
  /** L'objet suit la main dès qu'elle l'a pris, et disparaît dans le sac. */
  porte(dt) {
    const e = this.prise, c = this.j.c; if (!e) return; const r = e.o.userData.repos;
    if (c.geste === 'empoche' && (e.f || 0) < .81) { if (!(e.f >= .40) || !e.C) return; e.o.position.copy(e.o.parent.worldToLocal(paume(c.h, 'R').sub(e.H).multiplyScalar(lis(.40, .52, e.f)).add(e.C))); e.o.quaternion.copy(r.q).premultiply(e.T); if (e.k === 'chandail') e.o.scale.z = 1 - .38 * lis(.42, .66, e.f); /* la laine se tasse dans la main */ return; }
    if (c.geste === 'empoche') e.mis = 1; else if (this.j.va?.g === 'empoche') return; if (!e.mis) { this.remet(); return; } // dérangé avant de l'avoir pris
    e.t += dt; if (e.t > 1.2 && c.geste !== 'empoche') this.remet();
  }
  /** Ce que contient la musette de chacun l'épaissit ; le pain n'y est plus une fois partagé. */
  plein(n) { const G = this.j.G, l = G.h?.cu?.[this.id(n)]?.m || [], e = this.prise; return cl(l.reduce((s, k) => s + (k === 'pain' && G.h.pain > 0 && G.ph !== 'cuisine' || e?.k === k && !(e.f > .62) && this.j.C[n] === this.j.c ? 0 : PRISES[k]?.v || 0), 0)); }
  /** Le haut de la bretelle, dans la main droite : de l'épaule, par-dessus la tête, devant soi, puis au clou. */
  passe(c, m, N, f) {
    const g = c.h.g.position, t = c.h.os[4].getWorldPosition(V()).y - g.y, l = [m.point(.46, V()), c.loc(-.17, t + .09, .05), c.loc(.02, t + .145, .18), c.loc(.05, t - .04, .41), N.clone()]; return new THREE.CatmullRomCurve3(l, false, 'centripetal').getPoint(lis(.10, .62, f));
  }
  /** Une fois par image, après les corps : portée, elle bat à la hanche ; pendue, elle ne bouge plus. */
  pas(dt) {
    const j = this.j, G = j.G, abri = !/^(cuisine|convoi)$/.test(G.ph) && !this.hv.on && !j.v2.cv.on, mur = abri && !j.coque.efface; this.clous.forEach(o => { o.visible = mur && !!G.h; });
    this.porte(dt);
    for (const n in this.l) { const m = this.l[n], c = j.C[n], e = this.ou(n); const v = this.plein(n); m.v = m.v == null ? v : m.v + (v - m.v) * (1 - Math.exp(-dt * 6)); m.gros(m.v); if (c.geste !== 'empoche') m.tire(0); if (LIBRE.test(c.geste) && e) { m.pend = 0; continue; } // geste() la dessine
      m.vu(e === 1); if (e === 1) m.pas(dt); m.libre(e === 2 && mur); if (e === 2 && m.pend !== e) { const { N, M } = this.pendue(m, this.clou(n)); m.tend(N, M, this.mur); } m.pend = e; }
  }
}
