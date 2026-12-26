// On va droit devant soi, vers un repère ou vers ce que l'on a vu, et un rocher, un arbre ou un mur est sur le chemin : resté collé contre lui un instant,
// l'homme en fait le tour tout seul, tant que l'on garde la touche. Le regard reste doucement sur le repère ; dès que l'on tourne la tête, on reprend la main.
import * as L from './lieux.js';
const PRES = 1.6, CARTE = 10.7 /* la carte des pas s'arrête là */, ANGLE = .6, BORD = .8 /* un repère au bord de l'image */, COLLE = .2, TETE = .35, LOIN = 5, DETOUR = 1.7, VITE = 1.05 /* rad/s : le tour de tête le plus vif */;
const tour = a => Math.atan2(Math.sin(a), Math.cos(a)), ecart = (a, b) => Math.abs(tour(a - b)), borne = v => Math.max(-CARTE, Math.min(CARTE, v)), dehors = (x, z) => Math.abs(x) > CARTE + 1 || Math.abs(z) > CARTE + 1;
export class Contourne {
  constructor() { this.fin(); }
  fin() { this.k = 0; this.d = null; }
  /** a : le cap voulu, tout droit devant ; l : les repères affichés ; lourds : ce qui est posé à terre et qu'on n'enjambe pas ; verbe : un geste est proposé. Rend le cap à prendre. */
  cap(a, c, obs, lourds, l, verbe) {
    if (this.d && ecart(a, this.d.a) > TETE) this.fin(); if (!this.d && this.k < COLLE) return a; if (dehors(c.x, c.z)) { this.fin(); return a; }
    const proche = m => { let q = null; for (const p of l || []) { const v = this.d ? Math.hypot(p.x - this.d.x, p.z - this.d.z) /* le même, où qu'il soit */ : ecart(Math.atan2(p.x - c.x, p.z - c.z), a); if (v < m && Math.hypot(p.x - c.x, p.z - c.z) > (verbe ? PRES : .5)) { m = v; q = p; } } return q; };
    let q = this.d?.seul ? this.d : proche(this.d ? 1 : ANGLE);
    if (this.d && !q) { this.fin(); return a; }
    if (!this.d) { const A = q ? null : this.devant(a, c, obs, verbe), B = q || A || proche(BORD); if (!B) { this.k = -.6; /* on ne refait pas la carte à chaque image */ return a; } this.d = { x:B.x, z:B.z, a, seul:!!A, ch:B.ch || L.chemin(obs, [borne(B.x), borne(B.z)]) }; q = this.d; }
    const X = q.x - c.x, Z = q.z - c.z, D = Math.hypot(X, Z); if (this.d.seul && D < .8) { this.fin(); return a; } this.vers = Math.atan2(X, Z);
    let clair = true; for (let r = .35; r < Math.min(D - .6, 3.2) && clair; r += .2) clair = L.libre(obs, c.x + X / D * r, c.z + Z / D * r, .24);
    const [x, z] = L.evite(lourds, c.x, c.z, clair ? [q.x, q.z] : this.d.ch(c.x, c.z)); return Math.hypot(x - c.x, z - c.z) > .05 ? Math.atan2(x - c.x, z - c.z) : this.vers;
  }
  /** Le regard, pendant ce détour : il garde le repère devant soi. Sans cela il sort de l'image, et l'on passe à côté. */
  regard(cy, dt) { if (!this.d || this.d.seul) return cy; const q = Math.max(-VITE, Math.min(VITE, tour(this.vers - cy) * 2.4)) * dt; this.d.a += q; return cy + q; }
  /** Aucun repère par là : un point à cinq mètres devant, si le détour est court. Contre un mur, une table, on ne part pas se promener. */
  devant(a, c, obs, verbe) {
    if (verbe || this.k < COLLE * 1.6) return null; const [x, z] = L.pousse(obs, borne(c.x + Math.sin(a) * LOIN), borne(c.z + Math.cos(a) * LOIN)), D = Math.hypot(x - c.x, z - c.z); if (D < 2.5 || ecart(Math.atan2(x - c.x, z - c.z), a) > .5) return null;
    const ch = L.chemin(obs, [x, z]); let X = c.x, Z = c.z, s = 0; for (let i = 0; i < 60 && Math.hypot(X - x, Z - z) > .4; i++) { const [u, v] = ch(X, Z), d = Math.hypot(u - X, v - Z); if (d < .02) break; s += d; X = u; Z = v; if (s > D * DETOUR) return null; }
    return Math.hypot(X - x, Z - z) < .8 ? { x, z, ch } : null;
  }
  /** part : ce que ce pas a vraiment gagné, de 0 (collé) à 1. */
  pas(part, dt) { if (!this.d) this.k = part < .35 ? this.k + dt : 0; }
}
