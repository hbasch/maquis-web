// L'avion du jour passe deux fois. Le premier jour, Baptiste siffle, il étouffe le feu et il promet : « La prochaine fois, c'est à vous » (histoire.js).
// En novembre, personne ne siffle : la forêt se tait avant lui, et c'est aux joueurs d'étouffer le feu, puis de ne plus bouger. S'il voit la fumée ou
// quelqu'un dehors, c'est un repérage de plus. Seul l'hôte fait tourner ces règles ; ce qu'on voit et entend est dans histoire_vue.js, jours_vue.js et foret_vue.js.
import * as L from './lieux.js'; import { sousToit } from './guide.js';

export const AV = { annonce:0, dessus:17, fin:29 }; // on l'entend aussitôt, il est au-dessus à 17 s, il est loin à 29 s
const CHANTS = 6.5, SILENCE = 5; // les oiseaux s'appellent, puis plus rien
export const TOURNE = 14; // le temps qu'il reste à tourner quand il a vu quelque chose
const GUETTE = 4.5; // pendant ces secondes-là, il est assez près pour voir quelqu'un marcher dans la neige ; tant que le feu fume, c'est la fumée qu'il voit : on ne reproche pas à quelqu'un de courir l'étouffer

/** La forêt, avant lui. H.tu : depuis quand ; H.tait : plus un oiseau. Vrai au moment où l'on commence à l'entendre, lui. */
export function avant(p, dt) {
  const H = p.G.h, a = H.tu || 0; if (!a) p.ev('chants', { d:CHANTS + .5 }); H.tu = a + dt;
  if (a < CHANTS && H.tu >= CHANTS) { H.tait = 1; p.ev('tait', { d:SILENCE + AV.fin + 5 }); p.sale(); }
  const r = H.tu - CHANTS - SILENCE; return r >= 0 && (p.silence() > .2 || r > 4); // il laisse finir celui qui parle
}
/** On peut étouffer le feu dès que les oiseaux se taisent, avant même de l'entendre. */
export const alerte = G => !!G.av || G.h?.av2 === 1 && !!G.h.tait || G.ph === 'aube'; // au réveil, qui voit la fumée n'a pas à attendre le moteur

/** Le passage de novembre, pendant qu'on monte les quatre feux. H.av2 : 1, la forêt ; 2, il arrive ; 3, il est passé. montes : combien de feux sont montés. Vrai tant qu'il occupe tout le monde. */
export function second(p, dt, montes, repere) {
  const G = p.G, H = G.h; if (H.av2 === 3) return false;
  if (!H.av2) { if (!(montes >= 2 && H.tf > 28 || montes >= 4 || H.tf > 60)) return false; H.av2 = 1; H.tu = 0; H.tait = 0; }
  if (H.av2 === 1) {
    if (avant(p, dt)) { H.av2 = 2; H.tait = 0; G.av = { t:0, vu:null }; p.avT = { bouge:{} }; if (G.feu === 1) p.dit('Baptiste', 'Un avion ! Ce n’est pas le nôtre. Étouffez le feu du camp, vite, et plus un geste.', .5, { u:1 }); /* « le feu, vite » : on montait quatre feux, on croyait qu'il fallait les allumer */ p.sale(); }
    return false; } // jusque-là, chacun continue ce qu'il fait
  const A = G.av, T = p.avT ||= { bouge:{} }; A.t += dt;
  if (A.t > AV.dessus - GUETTE && A.t < AV.dessus) for (const j of p.joueurs()) { const q = p.positions(j.id), a = T.der?.[j.id]; if (!q) continue; const d = a ? Math.hypot(q[0] - a[0], q[1] - a[1]) : 0; if (d > .004 && G.feu !== 1 && !sousToit(q[0], q[1])) T.bouge[j.id] = (T.bouge[j.id] || 0) + Math.min(1, d); (T.der ||= {})[j.id] = [q[0], q[1]]; } // en mètres, pas en secondes : la place de l'autre n'arrive que dix fois par seconde
  if (A.vu == null && A.t >= AV.dessus) {
    A.vu = G.feu === 1 ? 'feu' : p.joueurs().some(j => (T.bouge[j.id] || 0) > 1.3) ? 'bouge' : '';
    if (A.vu) { repere(p, A.vu === 'feu' ? 'La fumée du camp, vue par l’avion en novembre' : 'Quelqu’un dehors, vu par l’avion en novembre'); p.dit('Marcel', A.vu === 'feu' ? 'Il tourne… Il a vu la fumée.' : 'Il tourne… Il a vu bouger quelqu’un.', .3, { u:1 }); }
    p.sale(); }
  if (A.t < AV.fin + (A.vu ? TOURNE : 0)) return true;
  if (A.vu) p.dit('Marcel', 'L’avion a tourné. Là-bas, quelqu’un a fait une croix sur une carte.', .3); else p.dit('Baptiste', 'Il n’a rien vu. Cette fois, c’est vous qui nous avez cachés.', .3);
  G.av = null; H.av2 = 3; H.tf = 6; /* on souffle un peu avant de reparler d'autre chose */ if (G.feu === 2) { H.rl = 1; H.trl = 0; p.dit('Baptiste', 'Rallume, Paulo. La soupe refroidit.', .8); } p.sale(); return false;
}
/** Quelqu'un jette de la neige sur les braises. Avant d'avoir entendu le moteur, ça se remarque. */
export function etouffe(p, id, main) {
  const G = p.G, H = G.h; if (G.feu !== 1 || !alerte(G)) return; G.feu = 2; p.ev('vapeur', { x:L.FEU.x, z:L.FEU.z, neige:1 });
  if (H.av2 === 1) p.dit('Baptiste', 'Tu l’as senti venir avant moi. C’est bien. Plus un geste.', .5, { u:1 }); p.sale();
}
