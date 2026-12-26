// Effacer ses traces. Le traîneau chargé laisse deux sillons qui montent droit vers le camp : au départ, l'un pousse, l'autre prend la branche de sapin
// appuyée au tronc. Tourné vers la route, il remonte à reculons : un coup de branche vers la droite, un coup vers la gauche, et devant lui la neige se referme.
// Les règles sont dans regles.js (V.br : qui tient la branche ; V.bal : combien de mètres sont effacés). Ici, chaque écran mène son joueur, et Marcel quand
// c'est lui qui passe derrière. Entre deux gestes, la branche traîne derrière celui qui la porte : elle strie la neige, elle n'efface pas.
// Un fait vrai, ailleurs : à La Balme-de-Thuy (Haute-Savoie), le 26 janvier 1944, une mère a brouillé dans la neige les pas de son fils et de ses camarades.
import * as THREE from 'three';
import { forme } from '../forme.js';
import { main, serre, balayage } from '../corps.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0), lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, tour = a => Math.atan2(Math.sin(a), Math.cos(a));
const PAS = .5, COUP = .13; // un point du sillon tous les tant ; d'une marque de la branche à la suivante
const TRAINE = 1.05, BOUT = 1.40; // quand elle traîne : de la main à l'endroit où elle appuie, à sa pointe
const PORTE = 1.50, RAYON = .62; // quand il balaie : de la main du haut à l'endroit où elle appuie ; ce qu'elle couvre autour
const DEVANT = 1.35, RECULE = .75, DUREE = .92, LOIN = 2.3; // où il se tient, au-dessus de ce qui reste à effacer ; un pas en arrière par coup ; la durée d'un coup ; jamais plus près du traîneau : quelqu'un le pousse
/** Où elle attend : le bout coupé dépasse du tronc, la pointe est dans la neige, du côté du traîneau. */
const COUPE = [-12.72, -2.34, .62], POINTE = [-11.78, -3.38, .06];
export const PRISE = [-12.10, -3.02]; // où l'on se baisse pour la prendre
const repere = (d, n) => { const x = d.clone().normalize(), z = x.clone().cross(n || HAUT).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)); };

export class Balai {
  constructor(cv) { this.cv = cv; this.j = cv.j; this.l = []; }
  /** On arrive sur la route : la branche est contre le tronc, rien à effacer. L'objet : son bout coupé à l'origine, la pointe vers les x croissants. */
  debut() {
    const S = this.j.S; if (!this.g) { const g = this.g = new THREE.Group(), r = S.recolte?.ramee?.(); if (r) { r.userData.n?.(1); r.scale.set(1.08, 1, 1.05); r.position.x = .98; g.add(r); } const b = forme(S, new THREE.CylinderGeometry(.011, .018, .80, 7, 3).rotateZ(Math.PI / 2), 'rondin'); b.position.x = .34; g.add(b); g.name = 'balai'; }
    this.cv.monde.g.add(this.g); this.l = []; this.w = 0; this.k = 1; this.q = null; this.der = null; this.env = 0; this.pris = 0; this.e = this.de = 0; this.tenu = this.veut = false; this.pose(1); for (const q of Object.values(this.j.C)) q.balai = w => this.tient(q, w);
  }
  /** On quitte la route : plus personne ne balaie. */
  fin() { this.tenu = this.veut = false; for (const q of Object.values(this.j.C)) { if (q.geste === 'balaie') { q.geste = null; q.f = 0; } q.balai = null; } if (this.j.va?.g === 'balaie') this.j.va = null; }
  pose(k) { const h = this.j.haut, a = V(COUPE[0], h(COUPE[0], COUPE[1]) + COUPE[2], COUPE[1]), b = V(POINTE[0], h(POINTE[0], POINTE[1]) + POINTE[2], POINTE[1]); this.g.position.lerp(a, k); this.g.quaternion.slerp(repere(b.sub(a)), k); }
  /** Le corps de celui qui la tient, une fois qu'il l'a en main. */
  get porteur() { const j = this.j, b = this.cv.emporte && this.cv.V.br; return !b ? null : b === j.net.self.id ? j.c : b === 'Marcel' ? this.pris ? j.C.Marcel : null : j.autre()?.id === b ? j.C[j.lui] : null; }
  // ---------- le long du sillon, en mètres depuis l'endroit où le traîneau était chargé
  a(e) { const l = this.l, i = Math.max(0, Math.min(l.length - 2, Math.floor(e / PAS))), p = l[i], q = l[i + 1] || p, u = Math.max(0, Math.min(1, e / PAS - i)); return p ? [p.x + (q.x - p.x) * u, p.z + (q.z - p.z) * u] : [...PRISE]; }
  /** Jusqu'où l'on peut remonter à reculons sans buter sur celui qui pousse. */
  get haut() { return (this.l.length - 1) * PAS - LOIN; }
  /** Le traîneau est assez loin : il y a la place de se mettre derrière lui. */
  get pret() { return this.haut >= DEVANT; }
  /** Combien de mètres de sillon sont effacés. */
  get fait() { let n = 0; for (const p of this.l) if (p.s) n++; return n * PAS; }
  /** Où se tenir, au-dessus du premier bout de sillon qui reste. */
  get debout() { const i = this.l.findIndex(p => !p.s); return Math.max(DEVANT, Math.min((i < 0 ? this.l.length : i) * PAS + DEVANT, this.haut)); }
  ou() { return this.pret ? this.a(this.debout) : this.a(0); }
  /** Où il est pendant le coup, et vers quoi il regarde : ce qu'il vient de laisser derrière le traîneau. */
  place(q = this.j.c) { const u = q.geste === 'balaie' ? q.f * 2 % 1 : 0, e = this.e + this.de * lis(.48, 1, u), p = this.a(e), v = this.a(e - 1); return [p[0], p[1], Math.atan2(v[0] - p[0], v[1] - p[1])]; }
  // ---------- le geste
  entre() { this.e = this.debout; this.de = 0; this.tenu = this.veut = false; this.j.c.f = 0; this.j.entre('balaie'); }
  clic(b) { this.tenu = b; if (b) this.veut = true; }
  /** Un coup suit l'autre tant que le clic est tenu ; à la fin de chacun, un pas en arrière. */
  coup(q, dt, veut) {
    const n = q.f < .5 ? 0 : .5; let u = (q.f - n) * 2; if (u <= 0) { if (!veut) return; this.veut = false; this.de = Math.max(0, Math.min(RECULE, this.haut - this.e)); }
    u += dt / DUREE; if (u >= 1) { this.e += this.de; this.de = 0; q.f = n ? 0 : .5; } else q.f = n + u / 2;
  }
  /** Le joueur : appelé tant que son geste est « balaie ». */
  joueur(dt) { const j = this.j; this.coup(j.c, dt, this.tenu || this.veut); j.cy += tour(j.c.ry - j.cy) * (1 - Math.exp(-dt * 1.2)); /* le regard tourne avec le chemin ; la souris reste libre */ }
  /** Marcel, quand personne d'autre ne l'a prise : il va la chercher, puis il remonte à reculons derrière le traîneau. */
  marcel(M, dt) {
    const cv = this.cv; if (M.geste === 'prend') { M.f = Math.min(1, M.f + dt / 1.2); if (M.f > .45) this.pris = 1; if (M.f >= 1) { M.geste = null; M.f = 0; } return; }
    if (!this.pris) { if (cv.va(M, [PRISE[0] + .24, PRISE[1] - .24], dt, -.785, 3.1)) { M.geste = 'prend'; M.f = 0; } return; }
    if (M.geste !== 'balaie') { this.e = this.debout; this.de = 0; const [x, z, a] = this.place(M); if (!this.pret) { cv.va(M, [PRISE[0] + .9, PRISE[1] - .9], dt, 1.9, 1.4); return; } if (cv.va(M, [x, z], dt, a, 2.6) && Math.abs(tour(a - M.ry)) < .25) { M.geste = 'balaie'; M.f = 0; } return; }
    this.coup(M, dt, true); const [x, z, a] = this.place(M), k = Math.min(1, dt * 6); M.x += (x - M.x) * k; M.z += (z - M.z) * k; M.v = 0; M.tourne(a, dt, 6);
  }
  /** Les mains sur le manche, la droite au bout, et la branche au bout des mains (appelé par le corps, une fois le buste en place). Dans la côte, la neige est plus bas devant lui : elle appuie plus près de ses pieds. */
  tient(q, w) {
    const g = this.g; if (!g || this.porteur !== q) return; const h = q.h, { a, l } = balayage(q.f), s = Math.sin(a), o = Math.cos(a), k = .55 + .45 * h.j[4][1] / 1.55, H = this.j.haut, C = V(), av = q.dir(0, 0, 1), y0 = h.g.position.y, p = q.bs = Math.max(0, Math.min(1, (y0 - H(q.x + av.x, q.z + av.z)) / .62)), P = q.loc(-.08 - .10 * s, (.92 - .24 * p) * k, .50 + .08 * p);
    for (let r = 1.50; r > .55; r -= .05) { C.copy(q.dir(s * r, 0, o * r)).add(h.g.position); C.y = H(C.x, C.z) + .03 + l; if (C.distanceTo(P) <= PORTE) break; }
    const d = C.clone().sub(P).normalize(), u = this.ici ? Math.max(w, .25) : 1; this.ici = C; g.position.lerp(P.clone().addScaledVector(d, -.05), u); g.quaternion.slerp(repere(d), u); const O = g.position, D = V(1, 0, 0).applyQuaternion(g.quaternion);
    main(h, 'R', O.clone().addScaledVector(D, .06), q.dir(-.85, -.45, -.25), D, w); main(h, 'L', O.clone().addScaledVector(D, .46), q.dir(.85, -.50, -.10), D, w); serre(h, 'R', 1.3, 1.35, 1, w); serre(h, 'L', 1.3, 1.35, 1, w); q.vise(C, .7 * w);
  }
  /** Entre deux gestes : la main droite, un peu en arrière de la hanche ; elle va et vient avec la branche. */
  main(q) { return V(q.x, this.j.haut(q.x, q.z) + .80, q.z).add(q.dir(-.25 - .05 * Math.sin(this.w), 0, -.16)); }
  prise(q) { if (this.porteur !== q || q.geste) return null; const P = this.main(q); P.une = true; P.effort = .05; P.penche = .06; return P; }
  // ---------- la neige : là où la branche appuie, tous les treize centimètres, dans le sens où elle va
  passe(x, z, f = 1) {
    const S = this.j.S; if (!this.der) { this.der = [x, z]; return false; } const [X, Z] = this.der, l = Math.hypot(x - X, z - Z); if (l < COUP) return false; const n = Math.min(8, Math.ceil(l / .16)); for (let i = 1; i <= n; i++) S.balaie?.(X + (x - X) * i / n, Z + (z - Z) * i / n, Math.atan2(x - X, z - Z), f); this.der = [x, z];
    if (f === 1) for (const p of this.l) if (!p.s && Math.hypot(p.x - x, p.z - z) < RAYON) p.s = 1; return true;
  }
  pas(dt) {
    const j = this.j, cv = this.cv, T = cv.tr, g = this.g, S = j.S; if (!g || !T) return; const q = this.porteur;
    if (cv.emporte && T.on) { const p = cv.auTraineau(-.86, 0); if (!this.l.length) for (const x of [-2.36, -1.86, -1.36]) { const p = cv.auTraineau(x, 0); this.l.push({ x:p[0], z:p[1] }); } /* là où on l'a chargé, tout est piétiné */ const d = this.l[this.l.length - 1]; if (!d || Math.hypot(p[0] - d.x, p[1] - d.z) >= PAS) this.l.push({ x:p[0], z:p[1] }); }
    if (!q) { this.q = null; this.pose(Math.min(1, dt * 9)); return; } if (q !== this.q) { this.q = q; this.k = 0; this.der = this.ici = null; } this.k = Math.min(1, this.k + dt / .5);
    if (q.geste === 'balaie') {
      const { u } = balayage(q.f), C = this.ici; this.k = .4; q.tenus?.push(g); if (u > 0 && !this.son) { this.son = 1; cv.s.balai?.([q.x, j.haut(q.x, q.z), q.z], 1); } if (!u || u > .9) this.son = 0;
      if (C && u > .06 && u < .70) { if (this.passe(C.x, C.z) && u > .16) S.recolte?.grains.neige?.([C.x, C.y + .03, C.z], 3, .26, .45); } else this.der = null;
    } else {
      this.ici = null; const v = Math.min(q.v || 0, 1.8), w0 = this.w; this.w += v * dt * 4.0; const s = Math.sin(this.w), H = this.main(q), a = q.cap + Math.PI + .30 * s * Math.min(1, v / .5), dx = Math.sin(a), dz = Math.cos(a), G = V(H.x + dx * BOUT, 0, H.z + dz * BOUT); G.y = j.haut(G.x, G.z) + .05;
      const d = G.clone().sub(H).normalize(), k = this.k < 1 ? 1 - Math.exp(-dt * 12) : 1, r = repere(d); g.position.lerp(H.addScaledVector(d, -.12), k); g.quaternion.slerp(r, k); q.tenus?.push(g);
      const x = H.x + dx * TRAINE, z = H.z + dz * TRAINE; if (this.k >= 1) this.passe(x, z, .22); if (Math.cos(w0) * Math.cos(this.w) < 0) { S.recolte?.grains.neige?.([x, j.haut(x, z) + .06, z], 4, .22, .35); cv.s.balai?.([x, j.haut(x, z), z], v); }
    }
    const f = Math.floor(this.fait); if (f > this.env && (q === j.c || cv.V.br === 'Marcel' && j.net.isHost)) { this.env = f; j.envoie({ a:'balaie', n:f }); }
  }
}
