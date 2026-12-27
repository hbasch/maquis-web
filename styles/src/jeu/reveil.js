// Le réveil : ce qu'on a voté la veille se voit au matin. Le feu gardé avec du bois vert fume, et l'avion de l'aube cherche les fumées : il reste une
// douzaine de secondes pour jeter de la neige dessus et revenir sous le toit. Éteint, il n'y a rien à voir d'en haut, mais on a gelé. Puis on part :
// trois heures de marche jusqu'au camion. Seul l'hôte fait tourner ces règles ; ce qu'on voit est dans reveil_vue.js.
// G.h.rv : { t:depuis quand, e:0 on se lève, 1 l'avion est là, 2 il est passé, on part }. G.issue : ce que l'avion a vu.
import * as Rec from './recolte.js';
import * as L from './lieux.js';
import { sousToit } from './guide.js';
import { aPris, repere, versConvoi } from './histoire.js';

export const VOIT = 12.8, FIN = 26.5; // après le premier bruit de moteur : l'avion est assez près pour voir ; il est loin
const NOIR = 7.7, CALME = 13; // l'écran noir et ses deux cartons ; le temps de se lever, de sortir et de regarder autour de soi avant de l'entendre
/** Le feu a-t-il tenu jusqu'au matin ? Fume-t-il ? */
export const tenu = G => G.choix === 'feu' && (Rec.fume(G) || Rec.assez(G)), fume = G => G.choix === 'feu' && G.feu === 1 && Rec.fume(G);
/** Ce qu'on lit sur le noir. */
export const cartons = G => ['Le lendemain, à l’aube.', G.choix !== 'feu' ? 'Il a gelé toute la nuit.' : Rec.fume(G) ? 'Le bois vert a fumé toute la nuit.' : Rec.assez(G) ? 'Le feu a tenu jusqu’au matin.' : 'Le feu s’est éteint avant le jour.'];

export function debut(p) {
  const G = p.G, H = G.h; G.ph = 'aube'; H.mo = 'aube'; H.rv = { t:0, e:0 }; G.av = null; G.issue = null; G.feu = tenu(G) ? 1 : 2;
  for (const o of G.o) if (o.vote && o.e !== 'feu') { const [x, z] = L.FEU[o.k === 'd' ? 'buche' : 'seau']; Object.assign(o, { e:'sol', p:null, x, z }); } else if (o.p && o.e === 'main') p.pose(o, o.p); // rien ne reste dans les mains d'hier soir
  p.sale();
}
/** Ce que chacun dit de la nuit, une fois debout. */
function nuit(p) {
  const G = p.G, H = G.h, laine = aPris(G, 'chandail');
  if (fume(G)) p.dit('Gaspard', 'Regardez cette fumée. Le bois était trempé.', .2);
  else if (tenu(G)) { p.dit('Paulo', 'Le feu a tenu. Pour une fois, j’ai dormi.', .2); if (laine) p.dit('Marcel', 'Ton chandail est passé d’un tour de garde à l’autre, toute la nuit.', .9); }
  else if (laine) p.dit('Marcel', 'Sans feu, heureusement qu’il y avait ton chandail. On se l’est passé toute la nuit.', .2);
  else if (!H.chaud) p.dit('Marcel', 'Je ne sens plus mes doigts. Personne n’a pris de chandail ?', .2);
}
/** L'avion est au-dessus : la fumée d'abord, puis quelqu'un dehors. Un seul repérage, même s'il a vu les deux. */
function juge(p) {
  const G = p.G, A = G.av, dehors = p.joueurs().some(j => { const q = p.positions(j.id); return q && !sousToit(q[0], q[1]); });
  G.issue = fume(G) ? 'vu' : dehors ? 'decouvert' : G.choix === 'eau' ? 'froid' : 'sauf'; A.vu = { vu:'feu', decouvert:'bouge' }[G.issue] || '';
  if (A.vu) repere(p, A.vu === 'feu' ? 'Du bois trempé dans le feu : la fumée au petit matin' : 'Quelqu’un dehors, vu par l’avion de l’aube');
  p.dit('Gaspard', { froid:'Il continue tout droit. Il n’y avait rien à voir.', vu:'Il fait demi-tour. Il a vu la fumée.', decouvert:'Il fait demi-tour. Il a vu quelqu’un.', sauf:'Il continue tout droit. Il n’a rien vu.' }[G.issue], 5.2, { av:1 }); p.sale();
}
export function pas(p, dt) {
  const G = p.G, H = G.h, R = H.rv, A = G.av; R.t += dt;
  if (R.e === 0) {
    if (!R.d && R.t > NOIR - .3) { R.d = 1; nuit(p); }
    if (R.t > NOIR + CALME && p.silence() > .5 || R.t > NOIR + 24) { R.e = 1; G.av = { t:0, vu:null }; p.ev('sifflet', { n:2, x:L.FEU.x, z:L.FEU.z, qui:'Baptiste' }); p.dit('Gaspard', 'Un moteur ! Tout le monde sous le toit !', .7, { u:1 }); if (fume(G)) p.dit('Baptiste', 'Le feu, d’abord ! De la neige dessus, vite !', 2.4, { u:1, poli:9, si:'fume' }); p.sale(); }
    return; }
  if (A) {
    A.t += dt; if (G.feu === 2 && G.choix === 'feu' && Rec.fume(G)) H.neige = 1; /* on s'en souviendra en novembre (avion.js) */ if (!G.issue && A.t >= VOIT) juge(p); if (A.t < FIN) return;
    G.av = null; R.e = 2; R.t = 0; if (A.vu) p.dit('Baptiste', 'Il sait où nous chercher, maintenant. Raison de plus pour ne pas traîner.', .2); else if (H.neige) p.dit('Baptiste', 'Bien, la neige sur le feu. Il s’en est fallu de peu.', .2);
    p.dit('Baptiste', 'En route. On a trois heures de marche, et il faut y être avant le camion.', .5); p.sale(); return; }
  if (R.e === 2 && (R.t > 3 && p.silence() > .7 || R.t > 24)) { R.e = 3; versConvoi(p); }
}
