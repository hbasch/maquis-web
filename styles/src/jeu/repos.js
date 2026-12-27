// Au repos, un homme ne se tient pas les bras pendants comme un mannequin. Sur la photo des quatre maquisards à la porte de la ferme (hiver 1944), l'un a les mains dans les poches,
// l'autre les bras croisés, le troisième tient sa ceinture. Chacun ici a ses deux attitudes, à lui seul, et passe de l'une à l'autre ; près du feu, on lui tend les mains.
// Les points sont donnés sur l'homme debout, en mètres, et suivent son bassin ou sa poitrine : la main reste dans la poche quand il se balance.
import * as THREE from 'three'; import { HABITS } from '../hommes.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pt = (h, os, x, y, z) => V(x - h.j[os][0], y - h.j[os][1], z - h.j[os][2]).applyMatrix4(h.os[os].matrixWorld), vers = (h, os, x, y, z) => V(x, y, z).transformDirection(h.os[os].matrixWorld);
/** Le bord des habits, mesuré une fois sur l'homme : jusqu'où va le tissu, dans un sens, autour d'un point. morceaux : où chercher. */
function bord(h, cle, axe, sens, autour, r, morceaux = ['bas', 'haut']) { const c = h.bords ||= {}; if (c[cle] != null) return c[cle]; let m = -1; for (const p of h.pieces) if (morceaux.includes(p.userData.morceau)) { const P = p.geometry.attributes.position, v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); let d = 0; for (const k of ['x', 'y', 'z']) if (k !== axe) d = Math.max(d, Math.abs(v[k] - autour[k])); if (d < r && v[axe] * sens > m) m = v[axe] * sens; } } return c[cle] = m; }
const COTES = [['L', 1], ['R', -1]];
export const REPOS = {
  /** Les mains dans les poches du pantalon : le poignet est au bord de la poche, la main dessous, entre la cuisse et le tissu. */
  poches(h, M, S, w, k, t, cotes = COTES) { for (const [q, s] of cotes) { const y = .868 * k, z = .052, x = bord(h, 'poche' + q, 'x', s, { y, z }, .022, ['bas']) - .064; M(h, q, pt(h, 0, s * x, y, z), vers(h, 0, .60 * s, -.20, -.80), vers(h, 0, 0, .14, .99), w, vers(h, 0, -.40 * s, -.90, .13)); S(h, q, .25, .35, .2, w); } },
  /** Les mains au feu, paumes devant. */
  feu(h, M, S, w, k, t) { for (const [q, s] of COTES) { const b = .012 * Math.sin(t * 1.3 + s); M(h, q, pt(h, 2, s * (.105 + b), 1.085 * k + b, .415), vers(h, 2, .62 * s, -.75, -.25), vers(h, 2, -s, .12, .05), w, vers(h, 2, .06 * s, .42, .90)); S(h, q, .16, .20, .1, w); } },
  /** Les bras croisés : le droit par-dessus, sa main sur le bras gauche ; la gauche glissée sous le bras droit. */
  croise(h, M, S, w, k) { const z = bord(h, 'poitrine', 'z', 1, { x:.05, y:1.17 * k }, .05, ['haut']);
    M(h, 'L', pt(h, 2, -.115, 1.185 * k, z + .030), vers(h, 2, .80, -.60, -.10), vers(h, 2, 0, 1, .1), w, vers(h, 2, -.95, .10, -.30)); S(h, 'L', .45, .50, .3, w); M(h, 'R', pt(h, 2, .120, 1.225 * k, z + .052), vers(h, 2, -.80, -.60, -.10), vers(h, 2, 0, 1, .1), w, vers(h, 2, .93, .10, -.36)); S(h, 'R', .62, .70, .3, w); },
  /** Les mains dans le dos, l'une tenant le poignet de l'autre. */
  dos(h, M, S, w, k) { const z = -bord(h, 'dos', 'z', -1, { x:0, y:.985 * k }, .05, ['haut', 'bas']) - .035; M(h, 'L', pt(h, 0, .010, .955 * k, z), vers(h, 0, .75, -.1, -.65), vers(h, 0, -.45, .89, 0), w, vers(h, 0, -.80, -.42, -.10)); S(h, 'L', .55, .6, .4, w); M(h, 'R', pt(h, 0, .055, .985 * k, z - .035), vers(h, 0, -.75, -.1, -.65), vers(h, 0, .30, .95, 0), w, vers(h, 0, .90, -.28, .08)); S(h, 'R', .95, 1.0, .8, w); },
  /** Une main sur la bretelle, à hauteur de poitrine. */
  bretelle(h, M, S, w, k, t, cotes = COTES) { for (const [q, s] of cotes) { const y = 1.215 * k, z = bord(h, 'bretelle' + q, 'z', 1, { x:.085 * s, y }, .03, ['haut']) + .018; M(h, q, pt(h, 2, .088 * s, y, z), vers(h, 2, .70 * s, -.70, -.05), vers(h, 2, .15 * s, .97, 0), w, vers(h, 2, -.80 * s, .18, -.30)); S(h, q, .95, 1.05, .5, w); } },
  /** Une bille sur l'épaule droite : le bras gauche s'écarte un peu pour l'équilibre, le poing à demi fermé. */
  libre(h, M, S, w, k) { M(h, 'L', pt(h, 0, .258, .765 * k, .070), vers(h, 0, .42, -.10, -.90), vers(h, 0, -.15, .10, .98), w, vers(h, 0, .10, -.97, .20)); S(h, 'L', .55, .66, .4, w); },
  /** Une main à la ceinture, près de la boucle, l'autre dans la poche. */
  ceinture(h, M, S, w, k) { const y = .985 * k, z = bord(h, 'ceinture', 'z', 1, { x:-.10, y }, .03) + .018; REPOS.poches(h, M, S, w, k, 0, [COTES[0]]); M(h, 'R', pt(h, 0, -.105, y - .012, z), vers(h, 0, -.85, -.05, -.50), vers(h, 0, .50, .86, .05), w, vers(h, 0, .70, -.66, .10)); S(h, 'R', .85, .95, .2, w); }
};
const ATTITUDES = { Marcel:['croise', 'poche'], Susz:['ceinture', 'poches'], Leon:['dos', 'poche'], Robert:['bretelle', 'poches'], Boby:['poches', 'croise'], Inconnu:['croise', 'poches'] }, RANG = Object.keys(ATTITUDES);
REPOS.poche = (h, M, S, w, k, t) => REPOS.poches(h, M, S, w, k, t, [h.nom === 'Marcel' ? COTES[0] : COTES[1]]);
/** À chaque image, après le geste : q, l'homme ; M et S, les mains de corps.js. Seulement pour qui attend debout, les mains vides. */
export function repose(q, dt, M, S) {
  const h = q.h, F = HABITS.feu?.(), l = ATTITUDES[h.nom], libre = l && !q.geste && !q.net && !h.joueur && !q.outil && !q.assis && q.v < .05 && !(q.bw > .05 || q.port > .05 || q.brasse > .05 || q.tw > .02 || q.mn > .02 || q.arme || q.tenus?.length) && h.act === h.a.attendre; q.rt = libre ? (q.rt || 0) + dt : 0;
  let v = null; if (q.rt > .8) { const n = RANG.indexOf(h.nom), dx = F ? F[0] - q.x : 9, dz = F ? F[1] - q.z : 9, d = Math.hypot(dx, dz), e = Math.atan2(dx, dz) - q.cap, face = Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) < .7, i = Math.floor((q.rt + n * 5.3) / (17 + n * 2.6)); v = q.attitude || (d < 2.2 && d > .75 && face && i % 2 === 0 ? 'feu' : l[(i + (d < 2.2 && face ? 1 : 0)) % l.length]); }
  if (v !== q.ra) { q.rw = (q.rw || 0) - dt / .5; if (q.rw <= 0) { q.ra = v; q.rw = 0; } } else if (v) q.rw = Math.min(1, q.rw + dt / .9);
  const w = lis(0, 1, q.rw || 0); if (!q.ra || w < .02) return; h.g.updateMatrixWorld(true); REPOS[q.ra](h, M, S, w, h.j[4][1] / 1.61, q.rt + RANG.indexOf(h.nom));
}
