// La halte de l'appel (PRD v3, la fin) : au-dessus du ruisseau, au petit jour, le groupe autour du brancard. Tout le monde d'abord, puis un visage à la fois ; ce que voit
// le joueur quand c'est à lui de répondre ; la place vide de celui qui manque ; et Marcel, resté le dernier au sentier, qui arrive à bout de souffle.
// Chaque machine la joue pour elle : mon homme est toujours au même endroit, l'ami près du brancard. Qui parle, et quand : appel.js.
import * as THREE from 'three';
import * as L from './lieux.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), doux = v => { v = cl(v); return v * v * (3 - 2 * v); }, rad = c => [Math.sin(c), Math.cos(c)];
const CORPS = { Baptiste:'Robert', Paulo:'Susz', Gaspard:'Leon', Marcel:'Marcel', Émile:'Boby' };
/** Où chacun se tient : mètres vers la droite de l'image, mètres vers le fond, 1 : un genou en terre ; puis le cap de l'objectif quand c'est son tour. Jamais vers le camp (cap .79) : on l'a quitté. */
const PLACE = { Baptiste:[.45, 1.25, 0, -.34], Paulo:[-.95, .75, 1, -.12], Gaspard:[1.60, 1.0, 0, -.52], Émile:[1.20, .28, 1, -.46], Marcel:[-1.95, .45, 0, -.10] }, MOI = [-1.55, -.80, 0], AMI = PLACE.Émile;
const LEON = [-.10, .10], LOTS = [[.62, 2.12, .5], [1.16, 2.02, .1], [.86, 2.44, 1.2]], VIENT = [-7.2, 1.7], ENTRE = 1.9; // le brancard ; les paquets d'armes qu'on a montés ; d'où Marcel arrive, et en combien de temps
/** Les plans larges : l'objectif et ce qu'il regarde, [droite, fond, hauteur] ; l'angle. La page du carnet tient la droite de l'image : on cadre ce qui en reste. */
const LARGE = { tous:[[.10, -4.75, 1.62], [.95, .35, .92], 38], moi:[[-.55, -2.25, 1.56], [1.05, .95, 1.02], 38], arrive:[[-.85, -4.05, 1.58], [-.10, .45, .98], 38], ensemble:[[-.35, -4.75, 1.62], [.40, .35, .92], 38] };

export class Halte {
  /** tard : Marcel n'est pas là quand on commence. */
  constructor(j, F, tard) { Object.assign(this, { j, F, tard, on:false, t:0, tp:0, vue:'tous', l:[] }); }
  homme(n) { const j = this.j; return n === 'moi' ? j.c : n === 'ami' ? j.C[j.lui] : j.C[CORPS[n]]; }
  /** Sur le noir : chacun à sa place, Léon à terre au milieu d'eux. */
  place() {
    const j = this.j, F = this.F, duo = F.joueurs.length > 1, vers = L.enHalte(-.25, -1.5), gens = { ...PLACE }; if (duo) { delete gens.Émile; if (j.autre()) gens.ami = AMI; } for (const n of F.pris) delete gens[n]; gens.moi = MOI; this.on = true; j.quitte();
    this.l = Object.entries(gens).map(([n, [u, v, g]]) => { const c = this.homme(n), [x, z] = L.enHalte(...n === 'Marcel' && this.tard ? VIENT : [u, v]); Object.assign(c, { geste:null, f:0, v:0, garnit:false, presse:false, attitude:null, redescend:0 }); c.poser(x, z, n === 'moi' ? L.HALTE.cap + .3 : Math.atan2(vers[0] - x, vers[1] - z)); c.guette = { p:V(), k:0 }; return { n, c, u, v, g, th:Math.random() * 3 }; });
    this.regarde('Baptiste'); this.montre('tous'); j.filme(999, () => this.plan());
  }
  /** Ce qui est à terre : sur l'hôte comme chez l'invité, dans l'état de la partie, qui est finie. */
  objets() {
    const G = this.j.G, B = G.o.find(o => o.k === 'B'); if (this.F.blesse && B && !B.la) { const [x, z] = L.enHalte(...LEON); for (const k of ['p', 'p2', 'va', 'ici', 'lv', 'eux', 'ta', 'tb', 'tp']) delete B[k]; Object.assign(B, { la:1, e:'sol', x, z, r:-L.HALTE.cap + Math.PI * 0 }); }
    if (!G.o.some(o => o.k === 'A' && o.la)) { G.o = G.o.filter(o => o.k !== 'A' && o.k !== 'P'); LOTS.slice(0, Math.min(LOTS.length, this.F.sauve || 0)).forEach(([u, v, r], i) => { const [x, z] = L.enHalte(u, v); G.o.push({ id:970 + i, k:'A', la:1, e:'sol', p:null, x, z, r }); }); }
  }
  /** Un nouveau plan : un nom de LARGE, ou celui de l'homme qu'on regarde de près. */
  montre(n) {
    this.vue = n; this.tp = 0; const q = this.l.find(q => q.n === n), p = q || PLACE[n]; this.pres = null; if (LARGE[n]) { this.T = null; return; } if (n === 'Marcel' && this.tard) { this.ta = Math.max(this.ta || 0, ENTRE); [q.c.x, q.c.z] = L.enHalte(q.u, q.v); } this.pres = q?.c || null;
    const [x, z] = q ? [q.c.x, q.c.z] : L.enHalte(...p), T = q ? q.c.h.os[4].getWorldPosition(V()) : V(x, this.j.haut(x, z) + 1.52, z); this.T = T; this.w = (PLACE[n] || AMI)[3]; // la place de celui qui manque se regarde comme les autres
  }
  /** Vers qui l'on tourne la tête : un nom, « moi » (l'objectif), ou « loin » (d'où Marcel devrait venir). */
  regarde(n) { this.vers = n; }
  parle(n, v) { this.tais(); const c = this.l.find(q => q.n === n)?.c; if (c && v) this.voix = { c, v, t:0 }; }
  tais() { const D = this.voix; if (D) { if (D.t < D.v.duree) D.v.coupe?.(); D.c.h.voix = null; D.c.h.parle = false; this.voix = null; } }
  arrive() { this.ta = 0; this.regarde('Marcel'); }
  /** Où est l'objectif, ce qu'il regarde (la hauteur de l'un se compte du sol, celle de l'autre est vraie), et l'angle. */
  plan() {
    const j = this.j, k = 1 - Math.exp(-this.tp * .22), W = LARGE[this.vue];
    if (W) { const [[u, v, h], [U, Z, H], a] = W, av = .42 * k, [x, z] = L.enHalte(u + (U - u) * av / 5, v + av), [X, Y] = L.enHalte(U, Z), P = [x, h, z, X, j.haut(X, Y) + H, Y]; return [P, P, 0, a]; }
    const T = this.T, [s, o] = rad(this.w), D = 1.58 - .16 * k, x = T.x - s * D, z = T.z - o * D, d = .29 * D / 1.5, P = [x, T.y + .03 - j.haut(x, z), z, T.x - o * d, T.y - .035, T.z + s * d]; return [P, P, 0, 30];
  }
  pas(dt) {
    const j = this.j; if (!this.on) return; this.t += dt; this.tp += dt; this.objets(); if (j.film) j.film.t = Math.min(j.film.t, 900); const A = this.plan()[0], cam = V(A[0], j.haut(A[0], A[2]) + A[1], A[2]), W = LARGE[this.vue], D = this.voix, grains = j.S.recolte?.grains;
    if (this.pres) { const T = this.pres.h.os[4].getWorldPosition(V()); if (this.tp < .12) this.T.copy(T); else this.T.lerp(T, 1 - Math.exp(-dt * 1.2)); } // le cadre suit à peine sa tête
    if (D) { D.t += dt; D.c.h.voix = D.v.niveau(D.t - .06); D.c.h.parle = D.t < D.v.duree; if (D.t > D.v.duree + .1) this.tais(); }
    for (const c of Object.values(j.C)) if (!this.l.some(q => q.c === c)) c.h.g.visible = false;
    const [vx, vz] = this.vers === 'loin' ? L.enHalte(-6, 1.4) : [0, 0], V_ = this.l.find(q => q.n === this.vers)?.c;
    for (const q of this.l) {
      const c = q.c, la = q.n === this.vue; let [x, z] = L.enHalte(q.u, q.v); c.genou = !!q.g; c.v = 0;
      if (q.n === 'Marcel' && this.tard) { const a = L.enHalte(...VIENT), t = this.ta; if (t == null) [x, z] = a; else { const u = cl(t / ENTRE), e = u < .7 ? u / .84 : 1 - (1 - u) ** 2 * 1.85; /* il court, puis il s'arrête en trois pas */ this.ta += dt; const X = a[0] + (x - a[0]) * cl(e), Z = a[1] + (z - a[1]) * cl(e), v = Math.hypot(X - c.x, Z - c.z) / Math.max(dt, .001); x = X; z = Z; c.v = u < 1 ? Math.min(3, v) : 0; if (u < 1) c.ry = c.cap = Math.atan2(...L.enHalte(q.u, q.v).map((n, i) => n - a[i])); else c.tourne(Math.atan2(L.HALTE.o[0] - x, L.HALTE.o[1] - z), dt, 3); c.halete = u < 1 ? 0 : (c.halete || 0) + ((t < 9 ? 1 : .35) - (c.halete || 0)) * (1 - Math.exp(-dt * 3)); } }
      c.x = x; c.z = z;
      // les yeux : vers celui qui parle, ou celui qu'on attend ; de près, il répond à côté de l'objectif
      const y = p => j.haut(p[0], p[1]) + 1.5, G = c.guette ||= { p:V(), k:0 }, but = la ? V(cam.x, cam.y, cam.z).add(V(-Math.cos(this.w || 0), 0, Math.sin(this.w || 0)).multiplyScalar(.45)) : this.vers === 'moi' ? cam : this.vers === 'loin' ? V(vx, y([vx, vz]), vz) : V_ && V_ !== c ? V(V_.x, j.haut(V_.x, V_.z) + (V_.genou ? 1.1 : 1.6), V_.z) : V(j.c.x, j.haut(j.c.x, j.c.z) + 1.6, j.c.z);
      if (G.k < .02) G.p.copy(but); else G.p.lerp(but, 1 - Math.exp(-dt * 4)); G.k += ((q.n === 'moi' && this.vers === 'moi' ? 0 : .92) - G.k) * (1 - Math.exp(-dt * 4));
      // personne entre l'objectif et celui qu'on regarde
      const dx = c.x - cam.x, dz = c.z - cam.z, X = (W ? A[3] : this.T.x) - cam.x, Z = (W ? A[5] : this.T.z) - cam.z, l = Math.hypot(X, Z) || 1, f = (dx * X + dz * Z) / l, e = Math.abs(dx * Z - dz * X) / l; c.h.g.visible = la || !(Math.hypot(dx, dz) < .95 || !W && f > -.2 && f < l + .1 && e < .62);
      // l'haleine, dans le froid du matin
      q.th -= dt * (c.halete > .3 ? 3.2 : 1 + (D?.c === c ? 1.6 : 0)); if (q.th < 0) { q.th = 2.5 + Math.random(); if (c.h.g.visible && c.v < .2) { const p = c.levres().add(c.dir(0, -.01, .05)); for (let i = 0; i < 3; i++) setTimeout(() => this.on && grains?.fume([p.x, p.y, p.z]), i * 110); } }
    }
  }
  /** Le noir est retombé : on les laisse. */
  fin() { this.tais(); this.on = false; for (const { c } of this.l) Object.assign(c, { genou:false, guette:null, halete:0, v:0 }); this.l = []; this.j.film = null; }
}
