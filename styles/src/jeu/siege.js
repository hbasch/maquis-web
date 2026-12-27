// S'asseoir au feu, à la veillée : l'hôte sur le rondin libre, l'invité sur celui d'Émile. On passe devant son siège, on s'assoit, on prend sa gamelle
// par terre ; marcher suffit pour se relever. Le geste s'appelle « assis » : il part sur le réseau comme les autres, et l'ami voit la même chose
// (corps.js tient la pose, les mains et la cuillère). Une fois assis, si la souris ne bouge pas, le regard va de lui-même vers celui qui parle.
import * as THREE from 'three';
import * as L from './lieux.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, tour = a => Math.atan2(Math.sin(a), Math.cos(a));
const DEVANT = .42, DESCEND = .75, REMONTE = .55, DEBOUT = new THREE.Quaternion(); // où sont les pieds, depuis le milieu du siège ; le temps de s'asseoir, de se relever
/** De quel côté du joueur passe la caméra (1 : à droite, -1 : à gauche). À gauche pour les deux : l'hôte n'a pas Marcel devant l'objectif, et l'invité n'a pas le poêle et son tuyau au milieu du cercle. Puis la gamelle qui attend au pied du siège : de côté, devant. */
const COTE = [-1, -1], BOL = [[.26, .34], [-.28, .32]];
/** Le siège i : où, tourné vers le feu, et où l'on est debout devant. */
const siege = i => { const [x, z] = L.SIEGES[i], ry = Math.atan2(L.FEU.x - x, L.FEU.z - z); return { x, z, ry, dx:x + Math.sin(ry) * DEVANT, dz:z + Math.cos(ry) * DEVANT }; };
export class Siege {
  constructor(j) { this.j = j; this.e = null; this.t = 0; } // e : va (on y va), bas (on s'assoit), la (assis), leve (on se relève)
  get i() { return this.j.net.isHost ? 0 : 1; }
  get s() { return this.S_ ||= siege(this.i); }
  get cote() { return COTE[this.i]; }
  /** Où la gamelle du joueur i attend, au pied de son siège. */
  bol(i) { const s = siege(i), [u, v] = BOL[i]; return [s.x + Math.cos(s.ry) * u + Math.sin(s.ry) * v, s.z - Math.sin(s.ry) * u + Math.cos(s.ry) * v]; }
  get assis() { return this.e === 'bas' || this.e === 'la'; }
  /** On vient de se relever : la touche qui a servi à cela ne doit pas voter dans la foulée. */
  get frais() { return this.e === 'leve' || this.tl < .9; }
  va() { if (this.e || this.j.c.geste || this.j.va) return; this.e = 'va'; this.t = 0; }
  /** On quitte la place : le geste est fini, le corps revient sur ses pieds. */
  leve() { const c = this.j.c; if (this.assis) { this.e = 'leve'; this.t = 0; this.p = [c.x, c.z]; } else if (this.e === 'va') this.e = null; }
  pas(dt) {
    const j = this.j, c = j.c, on = j.G.ph === 'soir' && (!j.fondu || j.fondu.fait) && j.v2.seq?.fait !== false, lui = j.autre() && j.C[j.lui];
    this.tl = (this.tl ?? 9) + dt; this.corps(c, this.i); if (lui) this.corps(lui, 1 - this.i); this.gamelles(on, [this.i ? lui : c, this.i ? c : lui], dt); if (!on) { this.e = null; return; }
    if (!this.e) return; const s = this.s, k = 1 - Math.exp(-dt * 9); this.t += dt;
    if (this.e === 'va') { // devant le siège, puis dos à lui
      if (c.geste || j.va || j.bouge && this.t > .5 || this.t > 9) { this.e = null; return; } c.mene = true;
      if (j.marche(c, [s.dx, s.dz], dt, s.ry) && Math.abs(tour(s.ry - c.ry)) < .14) { this.e = 'bas'; this.t = 0; this.p = [c.x, c.z]; c.geste = 'assis'; c.f = c.v = 0; }
    } else if (this.e === 'bas') { const u = lis(.10, DESCEND, this.t); c.x = this.p[0] + (s.x - this.p[0]) * u; c.z = this.p[1] + (s.z - this.p[1]) * u; c.ry += tour(s.ry - c.ry) * k; if (!this.son && this.t > DESCEND * .7) { this.son = 1; j.son.bois([s.x, j.haut(s.x, s.z) + .4, s.z], .35); } if (this.t > DESCEND) this.e = 'la'; }
    else if (this.e === 'la') { this.son = 0; c.x = s.x; c.z = s.z; c.ry = s.ry; }
    else { const u = lis(0, REMONTE, this.t); c.mene = true; c.v = 0; c.x = this.p[0] + (s.dx - this.p[0]) * u; c.z = this.p[1] + (s.dz - this.p[1]) * u; if (this.t > REMONTE) { this.e = null; this.tl = 0; } }
    this.regard(dt);
  }
  /** Le feu d'abord, puis celui qui parle, sans jamais perdre le feu de vue. La souris reprend la main. */
  regard(dt) {
    const j = this.j, c = j.c; if (!this.assis) { this.cy = null; return; } const base = this.s.ry + this.cote * .10;
    if (this.cy == null) { this.ta = 0; this.fige = 9; } else if (Math.abs(tour(j.cy - this.cy)) > 1e-4) { this.fige = 0; this.ta = 9; } else this.fige += dt; this.ta += dt;
    if (this.ta < 1.8) { const k = 1 - Math.exp(-dt * 3); j.cy += tour(base - j.cy) * k; j.cp += (.13 - j.cp) * k; }
    else if (this.fige > 6) { // celui qui parle est déjà à l'image : on ne bouge pas. Hors de l'image, le regard y va sans se presser, et une seule fois par personne
      const q = j.dit_ && j.qui(j.dit_.q); if (q && q !== c && q.x != null && q !== this.vu) { const a = base + .75 * cl(tour(Math.atan2(q.x - c.x, q.z - c.z) - base), -.8, .8), d = tour(a - j.cy); if (this.tourne === q || Math.abs(tour(Math.atan2(q.x - c.x, q.z - c.z) - j.cy)) > .60) { this.tourne = q; j.cy += Math.sign(d) * Math.min(Math.abs(d), dt * Math.min(.45, Math.abs(d) * 1.4)); if (Math.abs(d) < .03) { this.vu = q; this.tourne = null; } } } else if (!q) this.vu = this.tourne = null; }
    this.cy = j.cy;
  }
  /** Ce qu'il faut à un corps pour tenir assis : le mouvement à sa taille, et sa gamelle la première fois ; ensuite, les paumes vers le feu. */
  corps(c, i) {
    const B = this.j.C.Boby.h, G = this.j.S.gamelles, on = c.geste === 'assis'; if (this.j.G.ph === 'soir') c.h.a.ecouter_assis ||= B.a.ecouter_assis.pour(c.h.j[0][1] / B.j[0][1]);
    if (on === !!c.siege) return; c.siege = on; if (!on) { c.bol = null; return; } c.tf = c.fm = 0; const b = !this.j.G.h?.nl && G?.[4 + i]; c.bol = b || null; c.rg = b ? 4 : 0;
  }
  /** Les gamelles des joueurs attendent au pied du siège ; en se relevant, on repose la sienne. */
  gamelles(on, C, dt) {
    const G = this.j.S.gamelles; if (!G?.[4]) return; if (G.vides && on && C[1]) G.vides[0].visible = false; // le rondin d'Émile est à l'invité
    for (const i of [0, 1]) {
      const b = G[4 + i], la = on && !!C[i]; if (!la) { b.g.visible = b.cu.visible = false; b.sol = null; continue; }
      const neuf = !b.sol; if (neuf) { const s = siege(i), [u, v] = BOL[i], x = s.x + Math.cos(s.ry) * u + Math.sin(s.ry) * v, z = s.z - Math.sin(s.ry) * u + Math.cos(s.ry) * v; b.sol = V(x, this.j.haut(x, z) - .008, z); b.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.20, .6, -.98)); b.cs = V(.030, .018, .010).add(b.sol); }
      if (C[i].bol === b) continue; const k = neuf ? 1 : 1 - Math.exp(-dt * 10); b.g.visible = b.cu.visible = true; b.g.position.lerp(b.sol, k); b.g.quaternion.slerp(DEBOUT, k); b.cu.position.lerp(b.cs, k); b.cu.quaternion.slerp(b.q, k);
    }
  }
  /** Une cuillerée quand on veut : le clic avance la main. */
  clic() { const c = this.j.c, T = 5.1 + c.rg * .35, u = (c.tf || 0) / T % 1; if (this.e !== 'la' || !c.bol || c.tf < 2.2) return; if (u < .30) c.tf += (.30 - u) * T; else if (u > .82) c.tf += (1.30 - u) * T; }
}
