// Ce que dit la forêt, à l'écran et à l'oreille. Un cri y a toujours une cause, et quelqu'un du camp l'explique une fois : le geai crie quand on monte,
// le pic noir frappe sur l'arbre mort où le bois est sec, le chevreuil dérangé aboie comme un chien, et tous se taisent avant l'avion. Les règles restent à leur place
// (arrivee.js, recolte.js, leon.js, avion.js, convoi/regles.js) ; ici, on voit et on entend. Les oiseaux dessinés viennent de reel/oiseaux.js (S.oiseaux).
import * as THREE from 'three';
import { PIC } from './lieux.js'; import { lieu, pente } from './sentier.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const SALVE = 2.35, COUPS = 16; // une salve du pic : combien de temps, combien de coups par seconde
const LA_HAUT = [-36, 30, -27]; // d'où vient l'avion : c'est là qu'on regarde quand les oiseaux se taisent
export const ABOIE = [-15.5, 13.0]; // d'où le chevreuil aboie, la nuit du parachutage : de l'autre côté du sentier
/** Le geai coupe le sentier devant l'objectif : [mètres vers le bas, mètres sur la gauche, hauteur]. */
const TRAVERSE = { arrivee:[[10.2, 2.9, 2.9], [7.9, 1.6, 1.7], [5.6, .5, 1.3], [3.4, -.5, 1.35], [1.2, -1.9, 1.9], [-1.6, -4.2, 3.4], [-8, -8, 7]], fin:[[6.9, -2.6, 2.7], [9.1, -1.3, 1.75], [11.4, -.3, 1.45], [13.5, .8, 1.7], [15.7, 2.2, 2.5], [19.3, 4.6, 4.2], [25.3, 8, 7]] /* celui-là, sur la pente où ils montent */ };

export class ForetVue {
  constructor(h) { this.h = h; this.j = h.j; this.vols = []; this.t = 0; this.salve = null; this.cris = []; this.vifs = this.muet = 0; }
  get O() { return this.j.S.oiseaux; }
  /** Le pic noir est sur son arbre : le premier jour, dès qu'on arrive, tant que personne n'est venu à son pied. */
  get la() { const G = this.j.G; return !!this.O && G.j === 1 && (G.ph === 'travail' || G.ph === 'matin') && !G.r?.pc; }
  evenement(m) {
    const j = this.j, s = j.son, [x, z] = PIC.p;
    if (m.e === 'tape' && this.la) { this.salve = 0; s.pic([x + .3, this.O.sol + PIC.tape, z + .1]); if (!this.lu) { this.lu = 1; j.info('[ Un pic frappe un arbre, au bout de l’abri ]'); } }
    if (m.e === 'envol' && this.O) this.envol();
    if (m.e === 'geai') { this.crie([[0, m.x, m.z], [1.5, m.x + 5, m.z - 2], [2.9, m.x + 11, m.z - 5]]); j.info('[ Un geai crie ]'); }
    if (m.e === 'aboie') { const p = [ABOIE[0], j.haut(...ABOIE) + .9, ABOIE[1]]; s.aboie(p); j.info('[ Un aboiement, dans le bois ]'); this.ecoute = { t:0, p:V(...p) }; }
    if (m.e === 'chants') { this.vifs = m.d; this.muet = 0; }
    if (m.e === 'tait') { this.vifs = 0; this.muet = m.d; this.salve = null; j.info('[ Les oiseaux se taisent ]'); this.ecoute = { t:0, p:V(...LA_HAUT) }; }
  }
  /** Des cris à venir : [dans combien de secondes, x, z]. */
  crie(l) { for (const [t, x, z] of l) this.cris.push([this.t + t, [x, this.j.haut(x, z) + 6, z]]); }
  /** On arrive à son arbre : il lâche le tronc, tombe d'un mètre, prend l'air et s'en va par la trouée, vers le soleil. Chacun le voit filer droit devant soi : ça ne change rien au jeu. */
  envol() {
    const { pic, sol } = this.O, j = this.j, a = pic.part(sol), n = pic.cote; let u = V(a.x - j.c.x, 0, a.z - j.c.z), D = u.length(); if (D > 16 || D < .5) u.set(a.x, 0, a.z); u.normalize(); this.salve = null;
    const s = V(-u.z, 0, u.x); if (s.x * a.x + s.z * a.z < 0) s.negate(); const P = (d, l, h) => V(a.x + u.x * d + s.x * l, a.y + h, a.z + u.z * d + s.z * l); // vers le bois, jamais par-dessus le camp
    this.vols = this.vols.filter(v => v.o !== pic); this.vols.push({ o:pic, c:new THREE.CatmullRomCurve3([a, a.clone().addScaledVector(n, .62).addScaledVector(s, .35).add(V(0, -.30, 0)), P(.9, .9, -.10), P(2.6, 1.25, .75), P(5.4, 1.6, 2.1), P(10, 2.2, 4.1), P(17, 3.1, 6.8), P(27, 4.4, 10)], false, 'centripetal'), t:0, T:5.4, f:3.6, w:.2, e:1.4, cris:[] });
    this.h.s.ailes?.([a.x, a.y, a.z], 9, 6.4); const g = j.S.recolte?.grains; g?.neige([a.x, a.y + .3, a.z], 16, .35); g?.eclats([a.x, a.y, a.z], 5, [n.x * .4, .2, n.z * .4]);
  }
  /** Le geai part d'un sapin et traverse le sentier en criant ; ou : une clé de TRAVERSE. */
  geai(ou, dans = 0) {
    if (!this.O) return; const j = this.j, l = TRAVERSE[ou].map(([d, g, h]) => { const [x, z] = (ou === 'fin' ? pente : lieu)(d, g); return V(x, j.haut(x, z) + h, z); });
    this.vols = this.vols.filter(v => v.o !== this.O.geai); this.vols.push({ o:this.O.geai, c:new THREE.CatmullRomCurve3(l, false, 'centripetal'), t:-dans, T:4.1, f:4.6, w:0, cris:[-.55, .75, 2.1] });
  }
  pas(dt) {
    const O = this.O, j = this.j; this.t += dt; this.vifs = Math.max(0, this.vifs - dt); this.muet = Math.max(0, this.muet - dt); this.cris = this.cris.filter(([t, p]) => t > this.t || (j.son.geai(p), false)); this.regards(dt); if (!O) return;
    // sur son arbre : il frappe, puis il écoute, la tête de côté
    if (this.la && !this.vols.some(v => v.o === O.pic)) { let f = null; if (this.salve != null) { this.salve += dt; const s = this.salve - .12; if (s > SALVE) this.salve = null; else if (s > 0) f = 1 - (.5 - .5 * Math.cos(s * COUPS * 2 * Math.PI)) * (1 - .55 * lis(1.2, SALVE, s)); else f = 0; } O.pic.accroche(O.sol, f, this.t); } else if (!this.vols.some(v => v.o === O.pic)) O.pic.g.visible = false;
    for (const v of this.vols) {
      v.t += dt; while (v.cris.length && v.t >= v.cris[0]) { v.cris.shift(); j.son.geai(v.c.getPointAt(cl(v.t / v.T)).toArray()); } if (v.t < 0) { v.o.g.visible = false; continue; } const u = v.t / v.T; if (u >= 1) { v.o.g.visible = false; v.fini = 1; continue; }
      const k = u ** (v.e || 1.12), p = v.c.getPointAt(k), d = v.c.getTangentAt(k), e = v.c.getTangentAt(Math.min(1, k + .05)), plane = .85 * lis(.62, .92, Math.sin(v.t * 5.1 + 2.2)) * lis(.5, 1, v.t); v.w += dt * v.f * (1 - .75 * plane); // il bat, il se laisse porter un instant, il rebat
      v.o.vole(p, d, v.w, plane, cl((d.x * e.z - d.z * e.x) * -2.6, -.9, .9)); }
    this.vols = this.vols.filter(v => !v.fini);
  }
  /** Un bruit dans le bois : tout le monde tourne la tête du même côté, et ne bouge plus. */
  regards(dt) { const E = this.ecoute; if (!E) return; E.t += dt; const k = .85 * lis(.15, .55, E.t) * (1 - lis(4.6, 5.8, E.t)), fini = E.t > 5.9; for (const c of Object.values(this.j.C)) { if (c.h.joueur) continue; if (fini) { if (c.guette?.bois) c.guette = null; } else if (!c.guette || c.guette.bois) c.guette = { p:E.p, k, bois:1 }; } if (fini) this.ecoute = null; }
}
