// L'arrivée au camp : Paulo amène les nouveaux par le sentier, Baptiste les arrête avec le Lebel et demande le mot du papier ;
// puis chacun donne son nom de maquis, que Baptiste écrit dans le carnet. Seul l'hôte fait tourner ces règles.
// Personne ne perd ici : le bon mot, un mauvais ou le silence, on entre. Ce qui change, c'est la façon dont on est reçu.
// H.acc : 1, arrêtés sur le sentier ; 2, à la table pour le nom ; 3, c'est fait et la journée commence. H.halte : Baptiste a crié.
import * as L from './lieux.js';
import { lieu } from './sentier.js';

export const GARDE = [-1.4, 7.3], TABLE = [-.86, 1.80]; // où Baptiste barre le sentier ; où il écrit, au bout de la table
export const LEBEL = [.02, 1.30], BORD = [.16, 1.86]; // le fusil posé en travers du bout de la table, et d'où on l'atteint
/** Où chacun s'arrête : seul, ou l'hôte puis l'autre joueur ; et Paulo, un pas devant. [mètres vers le bas du sentier, mètres sur la gauche] */
export const PLACES = { seul:[[3.75, .04]], deux:[[3.75, .30], [4.0, -.85]], Paulo:[2.5, .82] };
export const place = q => lieu(...q);
/** Les réponses : le mot du papier, un mot de travers, et l'aveu ; il n'est pas le même pour qui a lu le papier et l'a oublié. */
export const REPONSES = lu => ['Pas pour qui marche.', 'Trois jours à pied.', lu ? 'Je ne sais plus.' : 'Je n’ai pas lu le papier.'];
export const JUGE = 'Bon. Mais ici, le mot, c’est ce qui nous garde en vie.', ENTRE = 'C’est bon. Venez vous chauffer.'; // à ces mots, il abaisse le fusil
const pres = (P, q, r) => P && Math.hypot(P[0] - q[0], P[1] - q[1]) < r;

export function debut(p) { const H = p.G.h; H.acc = 1; H.halte = 0; H.noms = {}; H.ta = 0; p.sale(); }
export function pas(p, dt) {
  const G = p.G, H = G.h, J = p.joueurs(); H.ta += dt;
  if (H.acc === 1 && H.ta > 90) mot(p, J[0].id, 3); // personne au clavier : on finit par entrer
  if (H.acc === 2) {
    const B = p.positions('Baptiste'), la = pres(B, TABLE, 1.2); if (!G.o.some(o => o.k === 'L') && (pres(B, BORD, .3) || H.ta > 25)) { fusil(G); p.sale(); } // il pose le fusil du camp : l'arme restera là jusqu'à la leçon
    if (la && J.some(j => pres(p.positions(j.id), TABLE, 3))) { p.une('ar1', 'Baptiste', J.length > 1 ? 'Ici, il n’y a pas de bleus. On est six, maintenant.' : 'Ici, il n’y a pas de bleus. Tu es le sixième du camp.', .3); p.une('ar1b', 'Baptiste', 'On cache ceux qui refusent de partir en Allemagne. Et on attend des armes.', .45); p.une('ar2', 'Baptiste', 'Ton nom de maquis, je l’écris là. Le vrai, garde-le pour toi.', .6); }
    else if (H.ta > 30) p.une('ar3', 'Baptiste', 'Approche, personne ne va te mordre. Ton nom de maquis ?', 0);
    if (J.every(j => H.noms[j.id]) || H.ta > 120) { H.acc = 3; for (const j of J) if (!H.noms[j.id]) nomme(p, j, ''); p.debut(); }
  }
}
/** Essais : tout le monde est entré. */
export function saute(p) { const H = p.G.h; H.acc = 3; for (const j of p.joueurs()) nomme(p, j, j.name); fusil(p.G); p.debut(); }
const fusil = G => G.o.push({ id:700, k:'L', e:'table', p:null, x:LEBEL[0], z:LEBEL[1] });
function mot(p, id, v) {
  const H = p.G.h; H.acc = 2; H.mot = v; H.ta = 0; p.ev('mot', { id, v });
  if (v === 0) p.dit('Baptiste', ENTRE, .2);
  else { if (v === 1) p.dit('Baptiste', 'Ce n’est pas le mot.', .2); if (v === 2) p.dit('Baptiste', 'Au moins, tu ne mens pas.', .2); p.dit('Paulo', 'Baisse ton fusil. J’ai vu les papiers, à la scierie.', .3); p.dit('Baptiste', JUGE, .4); }
  p.dit('Baptiste', 'Le geai vous a annoncés. Quand il crie, quelqu’un monte.', .9, { v:9 }); // ce cri-là, on le réentendra au bord de la route, et à la fin
  p.sale();
}
/** Le nom écrit dans le carnet. Qui n'en donne pas est appelé par son numéro, comme au camp C3. */
function nomme(p, j, n) { const H = p.G.h, i = p.joueurs().indexOf(j); H.noms[j.id] = j.name = String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 16) || (p.joueurs().length > 1 && !i ? 'Le cinquième' : 'Le sixième'); p.sale(); }
export function act(p, m, id) {
  const H = p.G.h;
  if (m.a === 'arrive' && H.acc === 1 && !H.halte) { H.halte = 1; p.ev('culasse', { x:GARDE[0], z:GARDE[1] }); p.dit('Baptiste', 'Halte ! Qui est avec toi, Paulo ?', 0, { u:1 }); p.dit('Paulo', 'Du renfort, Baptiste. Trois nuits qu’on marche.', .1); p.dit('Baptiste', 'Laisse-moi faire. Le Vercors est loin ?', .2); p.sale(); }
  if (m.a === 'mot' && H.acc === 1 && H.halte && m.v >= 0 && m.v <= 3) mot(p, id, m.v);
  if (m.a === 'nom' && H.acc === 2 && !H.noms[id]) { const j = p.joueurs().find(j => j.id === id); if (!j) return; nomme(p, j, m.n); p.une('ar4', 'Baptiste', 'C’est écrit. Si les Allemands montent un jour, cette page brûle la première.', .5); }
}
