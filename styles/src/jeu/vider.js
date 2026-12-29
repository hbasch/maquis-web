// La dernière aube : vider le camp. Gaspard sort les paquets d'armes de l'abri et les pose au bord du chemin ; le joueur brûle les papiers, puis il en passe un à chacun.
// Gaspard et Paulo montent aussitôt ; Baptiste a le sien aussi, mais il attend Léon et lui ouvre le chemin. Paulo redescend prendre le brancard.
// Seul l'hôte fait tourner ces règles : elles attendent de voir les gestes (p.positions), pas toujours. Où chacun se met, et ce qu'il fait de ses mains : vider_vue.js.
// Un paquet : { id:960 à 962, k:'A', e:'sol' ou 'main', p, ab:1 tant qu'il est resté devant l'abri, rg:sa place au tas }.
// Personne ne lui passe le sien ? Au bout d'un moment, il se baisse et le prend (seSert, H.sert : lequel ; H.tse : depuis quand).
// H.sv : à qui le tour de recevoir le sien. H.tg, H.cg : depuis quand Gaspard s'occupe du même. H.tj : depuis quand on attend le joueur. H.tb : depuis quand chacun a le sien.
import * as L from './lieux.js';

/** Le tas, au bord du chemin qui monte : deux paquets côte à côte, le troisième dessus. [x, z, angle, hauteur] */
export const LOT = [[-.50, -2.95, .06, 0], [-.47, -3.21, -.05, 0], [-.50, -3.08, .12, .17]], TAS = [-.50, -3.08];
/** Devant l'abri, là où il en reste un à sortir. */
export const DEHORS = [...L.abri(1.05, -.98), L.RY_ABRI + Math.PI / 2];
/** Chacun servi, le temps qu'on a pour la boîte de Paulo avant que Marcel n'appelle au sentier ; PATIENCE : quand on est déjà tout près. */
export const BOITE = 15, PATIENCE = 40, PROCHE = 5.5;
const ORDRE = ['Gaspard', 'Paulo', 'Baptiste'], TARD = 18; // TARD : au bout de combien un geste qu'on n'a pas vu compte quand même

const pres = (P, q, r) => !!P && Math.hypot(P[0] - q[0], P[1] - q[1]) < r;
const fait = (p, n, g, f, q, r) => { const P = p.positions(n); return pres(P, q, r) && P[4] === g && P[5] >= f; };
export const servi = (H, n) => H.partis.some(c => c.n === n);
/** Le paquet dont Gaspard s'occupe : celui qu'il porte, ou celui qu'il va chercher. */
export const aSortir = G => servi(G.h, 'Gaspard') ? null : G.o.find(o => o.k === 'A' && o.p === 'Gaspard') || G.o.find(o => o.k === 'A' && o.ab) || null;
/** Les paquets à passer, celui du dessus d'abord ; un paquet qu'on a lâché plus loin vient après. */
export const auTas = G => G.o.filter(o => o.k === 'A' && o.e === 'sol' && !o.ab).sort((a, b) => (a.rg == null) - (b.rg == null) || (b.h || 0) - (a.h || 0) || b.z - a.z);
/** Le prochain : Gaspard seulement quand il a tout sorti. */
export const suivant = G => ORDRE.find(n => !servi(G.h, n) && !(n === 'Gaspard' && aSortir(G))) || null;
/** Chacun a son paquet, ou s'en est allé les mains vides. */
export const tousServis = H => H.partis.length >= ORDRE.length;
/** Léon est encore au camp : Baptiste, servi, ne part pas sans lui. */
export const attendLeon = G => { const B = G.o.find(o => o.k === 'B'), H = G.h; return !!B && B.e !== 'parti' && !B.va && !H.blesse && !H.perdu && !H.fuite; };
/** C'est le moment de le porter : les papiers brûlés, chacun servi, et, si l'on est seul, Marcel relevé ; ou le sentier perdu, ou l'ami qui tient déjà un bout. */
export const auTourDeLeon = (G, duo) => { const H = G.h, B = G.o.find(o => o.k === 'B'); return !!H.perdu || B?.e === 'attend' || !!H.papiers && tousServis(H) && (duo || ['seul', 'fait'].includes(H.ech?.e)); };

/** Marcel peut appeler : la boîte est prise et l'on a fini d'en parler, ou personne n'est parti la chercher. */
export const boiteFaite = p => { const H = p.G.h; return H.film ? H.tb > 3.6 && H.tfm > 5 : H.tb > BOITE && !(H.tb < PATIENCE && p.joueurs().some(j => pres(p.positions(j.id), L.BOITE.p, PROCHE))); };

/** La première place libre au tas. Celle du dessus demande que les deux autres soient prises. */
const libre = (G, o) => [0, 1].find(i => !G.o.some(q => q !== o && q.k === 'A' && q.e === 'sol' && q.rg === i)) ?? 2;
const pose = (G, o) => { const i = libre(G, o), [x, z, r, h] = LOT[i]; Object.assign(o, { e:'sol', p:null, ab:0, rg:i, x, z, r, h }); };

/** Quand le jour se lève, un paquet est déjà au tas, Gaspard arrive avec le deuxième, le troisième attend devant l'abri. */
export function debut(p) {
  const G = p.G, H = G.h, [x, z, r] = DEHORS; Object.assign(H, { vd:1, sv:null, tg:0, cg:'', tj:0, tb:0, tete:0 });
  for (let i = 0; i < Math.min(LOT.length, H.recup || 0); i++) { const o = { id:960 + i, k:'A', e:'sol', p:null, x, z, r, h:0 }; G.o.push(o); if (!i) pose(G, o); else if (i === 1) Object.assign(o, { e:'main', p:'Gaspard' }); else o.ab = 1; }
}
export function pas(p, dt) {
  const G = p.G, H = G.h, solo = p.joueurs().length < 2; if (H.film) H.tfm = (H.tfm || 0) + dt; if (H.fuite) return;
  if (!H.vd) { H.vd = 1; for (const o of G.o) if (o.k === 'A' && o.e === 'sol') pose(G, o); } // une partie d'avant : les paquets attendaient devant l'abri
  const o = aSortir(G), cle = o ? o.id + o.e : ''; H.tg = H.cg === cle ? (H.tg || 0) + dt : 0; H.cg = cle;
  if (H.perdu) { for (const o of G.o) if (o.k === 'A' && o.p === 'Gaspard' && !servi(H, 'Gaspard')) { const P = p.positions('Gaspard') || TAS; Object.assign(o, { e:'sol', p:null, x:P[0], z:P[1] }); p.sale(); } H.sv = null; return; } // il lâche tout pour les retenir
  if (o?.ab) { if (fait(p, 'Gaspard', 'prend', .45, [o.x, o.z], 1.1) || H.tg > TARD) { Object.assign(o, { e:'main', p:'Gaspard', ab:0 }); p.ev('culasse', { x:o.x, z:o.z }); p.sale(); } }
  else if (o && (fait(p, 'Gaspard', 'range', .5, TAS, 1.4) || H.tg > TARD)) { pose(G, o); p.ev('culasse', { x:o.x, z:o.z }); if (!G.o.some(q => q.k === 'A' && q.ab) && o.id > 960) p.une('dernier', 'Gaspard', 'Voilà le dernier paquet d’armes.', .2, { v:4 }); p.sale(); }
  if (!H.papiers) return;
  if (!H.sv || servi(H, H.sv)) { const n = suivant(G); if (n !== H.sv) { H.sv = n; H.tj = 0; p.sale(); } }
  if (H.sv) { H.tj = (H.tj || 0) + dt; if (H.tj > (H.partis.length ? 14 : 24) && p.silence() > 1 && auTas(G).length) p.une('paquets', 'Baptiste', 'Les paquets sont au bord du chemin. Un à chacun, vite !', 0, { v:5 }); }
  if (!tousServis(H)) return; H.tb = (H.tb || 0) + dt;
  const B = G.o.find(o => o.k === 'B'), dispo = B?.e === 'sol' && !H.tete && !(solo && H.ech); // on n'envoie pas à l'abri celui qui porte Léon, ni celui que Marcel appelle
  if (H.tb > 3 && !H.film && dispo && p.silence() > .8) p.une('boite', 'Baptiste', 'La boîte de Paulo, au fond de l’abri !', 0, { si:'film', v:6 });
  if (B?.e === 'sol' && auTourDeLeon(G, !solo) && p.silence() > .3 && p.joueurs().some(j => pres(p.positions(j.id), [B.x, B.z], 7))) tete(p);
}
/** On ne lui a pas passé son paquet : il se baisse et le prend lui-même ; s'il n'y en a plus, il part les mains vides. Rend { n, o } à l'instant où il s'en va. */
export function seSert(p, dt) {
  const G = p.G, H = G.h, n = H.sv, A = G.o.filter(o => o.k === 'A'), mains = p.joueurs().some(j => A.some(o => o.e === 'main' && o.p === j.id)), fini = r => { H.sert = H.tse = 0; p.sale(); return r; };
  if (!n || servi(H, n) || H.perdu || H.don || mains) { if (mains) H.tj = Math.min(H.tj || 0, 10); return H.sert ? fini(null) : null; }
  if (!H.sert) { if ((H.tj || 0) < (H.partis.length ? 26 : 45)) return null; const o = auTas(G)[0]; if (o) { H.sert = o.id; H.tse = 0; p.sale(); } else if (!aSortir(G)) return { n, o:null }; return null; }
  const o = A.find(o => o.id === H.sert); if (o?.e !== 'sol') return fini(null); H.tse += dt; if (!fait(p, n, 'prend', .45, [o.x, o.z], 1.3) && H.tse < TARD) return null;
  Object.assign(o, { e:'main', p:n, rg:null }); p.ev('culasse', { x:o.x, z:o.z }); return fini({ n, o });
}
/** On vient le chercher : il refuse, Baptiste répond et dit qui prend quoi. */
export function tete(p) {
  const H = p.G.h; if (H.tete || H.perdu || H.blesse) return; H.tete = 1; p.dit('Léon', 'Laissez-moi. Vous irez plus vite.', .1, { u:1, poli:2.5 });
  if (attendLeon(p.G)) p.dit('Baptiste', p.joueurs().length < 2 ? 'On ne laisse personne. À toi la tête. Émile, les pieds.' : 'On ne laisse personne. Un à la tête, un aux pieds.', .2, { u:1, si:'laisse' });
}
