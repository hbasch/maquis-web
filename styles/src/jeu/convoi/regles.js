// Le coup du camion (repris de MaquisConvoi.cpp, version simplifiée du 20/12) : trois rôles, une charge en trois temps,
// deux signaux, une manette qui ne voit pas la route, puis le pillage avant que le feu et la patrouille arrivent.
// Seul l'hôte fait tourner ces règles. Repère : la route suit z = ROUTE, le camion roule vers les x croissants.
import { retour } from '../jours.js';
import * as L from '../lieux.js';

export const ROUTE = 10, LARGE = 1.7; // demi-largeur de la chaussée
export const CH = { x:2, z:ROUTE }; // la charge, au fanion rouge
export const MANETTE = [-4.2, 1.6], ABRI = [-3.4, 4.4], ABRI2 = [-.75, 3.55]; // derrière deux gros rochers : on ne voit ni la route ni le fanion
export const ROCHER = [-19.5, 4.6]; // le poste du guetteur, au-dessus de la route
export const GARDE = [-8.9, -2.9], REPLI = [-10.5, -4.5], R_TRAINEAU = .22 /* le traîneau, tourné un peu */, ARRIVEE = [[-8.5, -9.5], [-7.2, -10.4], [-9.8, -10.6]];
export const EN_HAUT = [-8.8, -12.6], ASSEZ = 7; // où l'on se retrouve avec le traîneau chargé ; de combien de mètres de sillons il faut effacer la trace
export const LA = 5.5; // à cette distance du traîneau, on est au repli : le chef peut siffler le départ
export const COUVRE = [2.4, 4.7]; // d'où Marcel tient la route pendant qu'on vide le camion : à l'autre bout du garde
export const ROLES = { chef:'Le chef', poseur:'Le poseur', guetteur:'Le guetteur' };
export const EXPLIQUE = { chef:'guide le groupe, et siffle le décrochage après le coup.', poseur:'pose la charge au fanion rouge, se cache, puis abaisse la manette au signal.', guetteur:'au rocher, prévient dès que quelqu’un vient (deux coups de sifflet courts), puis fait la chouette pour dire « maintenant ».' };
/** Les mêmes signaux qu'au camp : deux coups courts, à couvert ; un long, on décroche. Le cri de la chouette (celui des chouans) n'alerte pas un chauffeur. */
export const CODE = 'Deux coups de sifflet : quelqu’un vient, personne ne se montre. Le cri de la chouette : on abaisse la manette.';
/** Ce qu'on dit du plan : l'écran montre en même temps chaque endroit (vue.js). */
export const PLAN = ['La charge sous la route, et le camion au fossé. Toi, tu la poses et tu tiens la manette. Moi, je guette, du rocher.', 'Les rôles sont donnés. Sur la route : le poseur met la charge au fanion rouge, le guetteur est au rocher, la manette est derrière le gros rocher.'];
export const VCAM = 4.1, LONG_CAM = 6.4, DEPART = -58; // ~15 km/h, dans la neige : lent et lisible
const PILLAGE = 95, PHARES = 78, PAS_FEU = 22;
// Le garde assis à l'arrière du camion : soufflé avec le reste, il est à plat dans la neige, derrière. Il se relève (LEVE), met en joue, et tire si personne ne l'arrête (secondes)
const GARDE_ = [-4.9, 2.2], LEVE = 15, VISE = 3.6, TIRE = 17;
// La fausse alerte : avant le camion, un homme du pays passe avec sa charrette à bras. x : l'essieu ; lui marche un peu devant.
export const PASSANT = { de:-55, v:1.45, z:ROUTE + .75, devant:1.53, loin:54, assez:13, geai:-52 };
const CAISSES = [[-1.6, 1, 0], [1.1, 1, 0], [-.4, 1, 1], [3.2, 0, 0], [-2.6, 0, 1]]; // [décalage le long du camion, grosse, côté]
const nez = c => c.x + LONG_CAM / 2;

export function debut(p) {
  const G = p.G; G.ph = 'convoi'; G.o = []; G.votes = {}; G.choix = null;
  const solo = p.joueurs().length < 2, J = p.joueurs();
  G.cv = { ph:'plan', t:0, roles:{}, charge:0, tc:-9, fil:0, sif:0, cam:{ x:DEPART, v:0, e:'loin', r:0 }, res:null, demi:0, ramene:0, brule:0, blesses:0, total:0, place:0, solo, heure:10 * 60 + 10 }; // parti à l'aube, trois heures de marche
  if (solo) { G.cv.roles[J[0].id] = 'chef+poseur'; G.cv.roles.Marcel = 'guetteur'; G.cv.ph = 'place'; }
  p.attente = 6.5; p.cvT = { depart:80 + Math.random() * 35, dits:{}, marcel:0 };
  p.dit('Marcel', solo ? PLAN[0] : 'Chacun son rôle. Qui pose la charge, qui guette ?', 7.5); if (solo) p.dit('Marcel', CODE, 11);
  p.sale();
}

/** Quelqu'un arrive en pleine embuscade. Au calme, Marcel lui laisse le rocher et le sifflet, et le camion attend un peu ; s'il est déjà en route, l'arrivant prend le sifflet du chef. */
export function arrive(p, id) {
  const V = p.G.cv, T = p.cvT; if (!V || V.ph === 'plan') return; V.solo = false; if (V.roles[id]) { p.sale(); return; }
  if (V.ph === 'place' && V.roles.Marcel === 'guetteur') { delete V.roles.Marcel; V.roles[id] = 'guetteur'; T.depart = Math.max(T.depart, V.t + 36); p.dit('Marcel', 'Te voilà, toi. Prends ma place au rocher, et mon sifflet.', 1.5, { u:1 }); if (V.t > 30) p.dit('Marcel', CODE, 6.5); }
  else { for (const k in V.roles) if (V.roles[k].includes('+')) V.roles[k] = V.roles[k].replace(/chef\+|\+chef/, ''); V.roles[id] = 'chef'; if (V.ph !== 'bilan') p.dit('Baptiste', V.ph === 'pillage' ? 'Un de plus ! Aux caisses, vite !' : 'Un de plus ! Reste caché, le camion arrive.', .5, { u:1 }); }
  p.sale();
}
/** On continue sans lui : Marcel prend le guet, celui qui reste fait tout le reste, comme s'il était venu seul. */
export function part(p, id) {
  const V = p.G.cv, T = p.cvT, J = p.joueurs().filter(j => j.id !== id); if (!V || J.length !== 1) return; const moi = J[0].id;
  V.solo = true; V.roles = { [moi]:'chef+poseur', Marcel:'guetteur' }; if (V.ph === 'plan') V.ph = 'place'; if (V.ph === 'place') T.depart = Math.max(T.depart, V.t + (V.charge < 3 ? 45 : 20));
  if (V.br === id || !V.br && V.pq === moi) V.br = 'Marcel'; // la branche qu'il tenait, ou que personne n'a prise
  if (V.ph === 'place' || V.ph === 'passage') p.dit('Marcel', 'On fera à deux. Je prends le guet. Toi, la charge et la manette.', .6, { u:1 }); p.sale();
}

/** La place d'une caisse sur le traîneau : après celles de sa taille qui y sont déjà. */
const rang = (G, q) => G.o.filter(o => o.e === 'repli' && !o.gros === !q.gros).length;
/** À deux devant le traîneau : f, 1 si le premier a l'avant et l'autre l'arrière, derrière les patins ; fl, le bord par où l'on arrive. Les deux machines doivent dire pareil, sinon chacun va à la même place. */
const autour = (a, b) => { const c = Math.cos(R_TRAINEAU), s = Math.sin(R_TRAINEAU), [A, B] = [a, b].map(([x, z]) => [(x - REPLI[0]) * c - (z - REPLI[1]) * s, (x - REPLI[0]) * s + (z - REPLI[1]) * c]); return { f:A[0] <= B[0] ? 0 : 1, fl:A[1] + B[1] < 0 ? -1 : 1 }; };
const auRepli = (p, q) => { const a = q.gros && p.positions(q.p), b = a && p.positions(q.p2); if (b) Object.assign(q, autour(a, b)); q.n = rang(p.G, q); q.e = 'repli'; q.p = q.p2 = null; p.G.cv.ramene++; if (!q.gros) p.ev('bois', { x:q.x, z:q.z }); /* une grosse sonne quand les mains la posent (levee.js) */ p.sale(); };
const role = (G, id) => G.cv.roles[id] || '';
const est = (G, id, r) => role(G, id).includes(r);
const dans = (q, a, r) => q && Math.hypot(q[0] - a[0], q[1] - a[1]) < r;

export function act(p, m, id, main, P) {
  if (m.a === 'lebel' && (p.G.cv?.roles[id] || '').includes('guetteur')) return tireLebel(p, id);
  const G = p.G, V = G.cv; if (!V) return;
  if (m.a === 'role' && V.ph === 'plan') { const pris = Object.entries(V.roles).find(([k, r]) => r === m.r && k !== id); if (pris) return; V.roles[id] = m.r; const J = p.joueurs(); if (J.every(j => V.roles[j.id])) { if (!Object.values(V.roles).includes('guetteur')) V.roles.Marcel = 'guetteur'; if (!Object.values(V.roles).includes('poseur')) { const c = J.find(j => V.roles[j.id] === 'chef'); if (c) V.roles[c.id] = 'chef+poseur'; } if (!Object.values(V.roles).some(r => r.includes('chef'))) { const g = J.find(j => V.roles[j.id] === 'guetteur') || J[0]; V.roles[g.id] += '+chef'; } V.ph = 'place'; p.dit('Baptiste', PLAN[1], 1); p.dit('Marcel', CODE, 10); } p.sale(); }
  if (m.a === 'charge' && est(G, id, 'poseur') && V.charge < 3 && dans(P, [CH.x, CH.z - 1.1], 2.2)) {
    if (V.t - V.tc < 1.6) { p.dit('Marcel', 'Doucement : la terre se tasse. Attends un instant.', 0); return; }
    V.charge++; V.tc = V.t; p.ev('creuse', { x:CH.x, z:CH.z }); if (V.charge === 3) V.fil = 1; p.sale(); }
  if (m.a === 'manette' && est(G, id, 'poseur') && dans(P, MANETTE, 1.8) && V.fil && (V.ph === 'place' || V.ph === 'passage')) tire(p, id);
  if (m.a === 'siffle' && est(G, id, 'guetteur')) siffle(p);
  if (m.a === 'saisir' && V.ph === 'pillage') { const q = G.o.find(o => o.id === m.id); if (!q || !dans(P, [q.x, q.z], 2.4) || main.length) return;
    if ((q.e === 'camion' || q.e === 'sol') && !q.gros) { q.e = 'main'; q.p = id; p.sale(); }
    else if ((q.e === 'camion' || q.e === 'sol') && q.gros) { if (V.solo) { q.e = 'attend'; q.p = id; q.ta = 0; if (V.conv?.e !== 'revient') p.dit('Marcel', 'J’arrive, je prends l’autre bout.', 0, { v:2.5 }); } else { q.e = 'attend'; q.p = id; if (!(p.t - p.lourd < 150)) { p.lourd = p.t; p.dit('Baptiste', 'Trop lourd seul : il faut un camarade à l’autre bout.', 1.6, { v:3, si:'lourd' }); } } p.sale(); }
    else if (q.e === 'attend' && q.p !== id) { q.e = 'deux'; q.p2 = id; p.sale(); } }
  if (m.a === 'depose' && V.ph === 'pillage' && dans(P, REPLI, 2.8)) { const q = main.find(o => o.k === 'c' && o.e === 'main'); if (q) auRepli(p, q); }
  // le départ : l'un pousse le traîneau, l'autre efface les traces à la branche de sapin (balai.js). Seul, Marcel fait ce que le joueur ne fait pas
  if (V.ph === 'bilan' && V.ramene) {
    if (m.a === 'pousse') { V.pq = id; p.sale(); }
    if (m.a === 'pousse' && V.solo && !V.br) { V.br = 'Marcel'; p.dit('Marcel', 'Pousse. Moi, je m’occupe des traces.', .2, { u:1 }); p.sale(); }
    if (m.a === 'branche' && !V.br) { V.br = id; if (V.solo) p.dit('Marcel', 'Toi, la branche. Je pousse.', .2, { v:7 }); p.sale(); }
    if (m.a === 'balaie' && (V.br === id || V.br === 'Marcel') && m.n > (V.bal || 0)) { V.bal = m.n; p.sale(); }
  }
  if (m.a === 'decroche' && V.ph === 'pillage' && est(G, id, 'chef') && dans(P, REPLI, LA + .4) && !main.length) { p.ev('sifflet', { n:1, qui:id, x:P[0], z:P[1] }); fin(p, 'On laisse le reste. On décroche.'); }
}

/** Le guetteur tire au Lebel sur le garde qui s'est relevé : une cartouche de moins, il s'enfuit. */
export function tireLebel(p, id) { const G = p.G, V = G.cv, K = V?.conv; if (!K || K.e !== 'revient' || !G.h || G.h.cart <= 0) return;
  // le Lebel pas nettoyé la veille : la culasse encrassée refuse le premier coup
  if ((G.h.net ?? 3) < 2 && !G.h.rate) { G.h.rate = 1; K.t = Math.max(.6, K.t - 3); p.ev('culasse', { x:K.x, z:K.z ?? ROUTE }); p.dit('Marcel', 'Le coup ne part pas ! Le fusil est sale… Recommence !', 0); p.sale(); return; } G.h.cart--; K.e = 'fuit'; p.ev('lebel', { x:K.x, z:K.z ?? ROUTE, id }); p.dit('Marcel', id === 'Marcel' ? 'Je l’ai fait courir. Une cartouche de moins.' : 'Il court ! Une cartouche de moins.', .3); p.sale(); }
/** Le guetteur prévient : d'abord deux coups courts, quelqu'un vient ; puis le cri de la chouette, « maintenant ».
 *  Pour la charrette, les deux coups courts sont justes. Une route vide, ou la chouette sans camion : Marcel le reprend. */
const signal = (p, n) => { if (n > 1) p.ev('chouette'); else p.ev('sifflet', { n:2 }); p.sale(); };
/** Une partie rouverte quand le camion est sur nous : il recule un peu, qu'on ait le temps de se retrouver avant le cri de la chouette. */
export function rouvre(V) { const c = V?.cam; if (V?.ph === 'passage' && c.e === 'roule' && V.sif > 0) { V.sif = 1; c.x = Math.min(c.x, CH.x - 3.5 - LONG_CAM / 2 - 6 * VCAM); } }
function siffle(p) {
  const V = p.G.cv; if (V.sif >= 2 || V.ph === 'pillage' || V.ph === 'bilan' || V.t - (p.cvT.sif ?? -9) < 1.5) return; p.cvT.sif = V.t; // le temps d'ôter le sifflet de sa bouche : une touche tapée deux fois ne dit pas « maintenant »
  if (V.cam.e === 'loin') { if ((V.faux || 0) >= 2) return; V.faux = (V.faux || 0) + 1; if (V.faux > 1 || V.fa?.e !== 'passe') p.cvT.reprend = 2.6; signal(p, V.faux); return; }
  V.sif++; signal(p, V.sif);
}

/** L'homme à la charrette : il vient de l'ouest, à son pas, et ne sait rien de nous. */
function passant(p, dt, une) {
  const G = p.G, V = G.cv, T = p.cvT, F = V.fa ||= { e:'loin', x:PASSANT.de, v:0 }, lui = F.x + PASSANT.devant;
  if (T.reprend > 0 && (T.reprend -= dt) <= 0) { if (V.cam.e === 'loin') p.dit('Marcel', 'Non, pas encore ! Ce n’était pas le camion.', 0, { u:1 }); V.faux = 0; p.sale(); }
  if (F.e === 'loin') { if (V.ph === 'place' && (V.charge >= 1 || V.t > 34)) { F.e = 'passe'; F.v = PASSANT.v; p.sale(); } return; }
  if (F.e === 'fuit') { F.t = (F.t || 0) + dt; return; }
  if (F.e !== 'passe') return; if (!T.geai && lui > PASSANT.geai) { T.geai = 1; p.ev('geai', { x:-45, z:ROUTE - 7 }); } // le geai l'a vu avant nous : Baptiste l'a dit le premier jour
  // Marcel guette : il prend d'abord ce bruit pour le camion
  if (V.roles.Marcel === 'guetteur' && V.ph === 'place') { if (lui > -45 && !T.trompe) { T.trompe = 1; siffle(p); } if (lui > -35) une('charrette', 'Marcel', 'Une charrette à bras. Ce n’est pas pour nous, laisse-la passer.'); }
  // la nuit d'avant revient encore : sans tisane, l'un de nous tousse au plus mauvais moment, quand il est au-dessus de la charge ; lui s'arrête, écoute le bois, et repart
  if (V.ph === 'place' && !T.toux && G.h?.nuit && !G.h.nuit.ti && lui > CH.x - .4 && lui < CH.x + 4) {
    const q = p.joueurs().map(j => ({ id:j.id, p:p.positions(j.id) })).filter(q => q.p && Math.abs(q.p[1] - ROUTE) > LARGE + 1.5).sort((a, b) => Math.hypot(a.p[0] - lui, a.p[1] - ROUTE) - Math.hypot(b.p[0] - lui, b.p[1] - ROUTE))[0];
    if (q) { T.toux = 5.2; V.toux = q.id; p.ev('toux', { x:q.p[0], z:q.p[1], id:q.id }); p.sale(); }
  }
  if (T.toux != null && F.x > 24 && V.ph === 'place') une('toux', 'Marcel', 'Tousse dans ta manche, la prochaine fois. On t’entend de la route.', .4);
  const ecoute = T.toux > 0 && (T.toux -= dt) > 0 && T.toux < 4.8; if (V.ecoute !== ecoute) { V.ecoute = ecoute; p.sale(); }
  // quelqu'un debout sur la route, devant lui : il s'arrête, il attend, puis il continue son chemin
  const trou = V.charge > 0 && V.charge < 3 && lui > CH.x - 1.5 && lui < CH.x + 1 && (F.tr = (F.tr || 0) + dt) < 3.4; // le trou est ouvert devant lui : il le regarde, et il a compris
  const face = p.joueurs().some(j => { const q = p.positions(j.id); return q && Math.abs(q[1] - ROUTE) < LARGE + .5 && q[0] > lui - .5 && q[0] - lui < 7; }), v = ecoute || trou || face && (F.st = (F.st || 0) + dt) < 9 ? 0 : PASSANT.v;
  if (face || trou) une('vus', 'Marcel', 'Il nous a vus. Il ne dira rien.', .9); if (v !== F.v) { F.v = v; p.sale(); } F.x += F.v * dt; if (F.x > PASSANT.loin) { F.e = 'parti'; p.sale(); } if (V.faux === 1 && lui > PASSANT.assez && !(T.reprend > 0)) { V.faux = 0; p.sale(); } /* il est passé : on attend de nouveau */
}

/** La manette : on juge où était le nez du camion quand la charge a sauté. */
function tire(p, id) {
  const G = p.G, V = G.cv, c = V.cam, d = nez(c) - CH.x, F = V.fa; if (V.res) return;
  // un homme du pays est à côté de la charge : personne n'appuie
  if (F?.e === 'passe' && F.x + PASSANT.devant > CH.x - 9 && F.x < CH.x + 7) { if (!(V.t - (p.cvT.non ?? -9) < 3)) { p.cvT.non = V.t; p.dit('Marcel', 'Attends ! Il y a un homme sur la route.', 0, { u:1 }); } return; }
  // la route est vide et la chouette n'a rien dit : on retient sa main, une fois. Celui qui recommence fait tout sauter pour rien
  if ((c.e === 'loin' || d < -30) && Math.max(V.sif, V.faux || 0) < 2 && !(V.t - V.tot > 1.5)) { if (V.tot == null) { V.tot = V.t; p.dit('Marcel', 'Pas encore ! Attends le cri de la chouette.', 0, { u:1 }); p.sale(); } return; }
  V.boum = { t:V.t }; p.ev('boum', { x:CH.x, z:CH.z });
  for (const j of p.joueurs()) { const q = p.positions(j.id); if (q && Math.hypot(q[0] - CH.x, q[1] - CH.z) < 7) V.blesses++; }
  if (V.blesses) p.dit('Baptiste', 'Un des nôtres était trop près. Il est blessé.', 1.5);
  if (F?.e === 'passe') { F.e = 'fuit'; F.v = 0; F.t = 0; if (c.e === 'loin') return rate(p, 'Trop tôt ! C’était une charrette, pas le camion. Toute la vallée a entendu.', 'Raté : c’était une charrette'); }
  if (c.e === 'loin' || d < -30) return rate(p, 'Trop tôt : la route est vide. Le camion, s’il vient, fera demi-tour.', 'Raté : trop tôt');
  if (d < -4) { c.e = 'recule'; return rate(p, 'Trop tôt : le souffle devant les phares. Le camion recule et repart.', 'Raté : trop tôt'); }
  if (d > 8.2) return rate(p, 'Trop tard : le camion est passé.', 'Raté : trop tard');
  c.e = 'couche'; c.v = 0; V.demi = d > 3.5 ? 1 : 0; V.ph = 'pillage'; V.tp = 0; p.cvT.feu = PAS_FEU;
  CAISSES.forEach(([dx, gros, cote], i) => G.o.push({ id:600 + i, k:'c', gros, e:'camion', x:c.x + dx, z:ROUTE + (cote ? 1.3 : -2.3), r:gros && cote ? .15 : .3 + i * .7, p:null })); // la grosse caisse tombée contre l'épave est couchée le long d'elle : ses deux bouts restent libres
  V.total = CAISSES.length; if (V.demi) { for (const q of G.o.slice(0, 2)) { q.e = 'feu'; V.brule++; } }
  p.dit('Baptiste', V.demi ? 'Seul l’arrière a sauté : la moitié du chargement brûle déjà. Le chauffeur s’enfuit. Vite !' : 'Le camion est couché dans le fossé. Le chauffeur s’enfuit dans les bois : il va donner l’alerte. Vite, aux caisses !', 2.2);
  p.dit('Marcel', 'Tout au traîneau, en haut de la pente. Petite caisse seul, grosse caisse à deux.', 5.5); if (G.h) V.conv = { e:'sol', x:c.x + GARDE_[0], z:ROUTE + GARDE_[1], t:0 };
  p.sale();
}
/** suite : ce qui nous trahit. Un camion passé sans que rien n'ait sauté n'a rien vu ; c'est ce qu'on laisse sur la route qui parlera. */
function rate(p, s, titre, suite = 'Repérés : ils savent maintenant qu’un groupe se cache dans la forêt.') { const V = p.G.cv; V.res = titre; V.ph = 'bilan'; V.tb = 0; p.dit('Baptiste', s, 1.4); p.dit('Baptiste', suite, 4); p.sale(); }
function fin(p, s) { const V = p.G.cv, K = V.conv; if (K?.e === 'revient' && V.roles.Marcel === 'guetteur' && p.G.h.cart > 0) { p.G.h.rate = 1; tireLebel(p, 'Marcel'); } /* on ne part pas avec un fusil dans le dos : Marcel tire d'abord */ else if (K && K.e !== 'fuit') K.e = 'sol'; /* il garde la tête basse : personne ne reste pour le chercher */ for (const q of p.G.o) if (q.e !== 'repli' && q.e !== 'feu') q.e = 'perdu'; V.res = !V.ramene ? 'Rien ramené' : V.demi ? 'À moitié : seul l’arrière a sauté' : 'Réussi'; V.ph = 'bilan'; V.tb = 0; p.dit('Baptiste', s, .3); p.sale(); }

export function pas(p, dt) {
  const G = p.G, V = G.cv, T = p.cvT, c = V.cam, J = p.joueurs(); V.t += dt; const une = (k, q, s, d = 0, o) => { if (T.dits[k]) return; T.dits[k] = 1; p.dit(q, s, d, o); };
  if (V.ph !== 'plan') passant(p, dt, une);
  if (V.ph === 'plan') { if (V.t > 40) { for (const [i, j] of J.entries()) if (!V.roles[j.id]) V.roles[j.id] = ['poseur', 'chef', 'guetteur'].find(r => !Object.values(V.roles).includes(r)) || 'chef'; act(p, { a:'role', r:V.roles[J[0].id] }, J[0].id, [], null); } return; }
  // le camion part à son heure, prêt ou pas
  const pret = V.charge === 3 && J.every(j => { const q = p.positions(j.id); return est(G, j.id, 'poseur') ? dans(q, MANETTE, 2) : est(G, j.id, 'guetteur') ? dans(q, ROCHER, 2.5) : true; });
  if (V.ph === 'place') { if (pret && !T.pret) { T.pret = 1; T.depart = Math.min(T.depart, V.t + 20 + Math.random() * 12); p.dit('Baptiste', 'Tout est en place. On attend. Silence.', .3); }
    const passe = V.fa?.e === 'parti' || V.fa?.x > PASSANT.assez; if (passe && V.t > T.depart * .55 && T.depart - V.t > 7) une('montre', 'Baptiste', 'Toujours rien. Il devrait déjà être là. On reste.', 0);
    if (passe && !T.geai2 && V.t > T.depart - 2.4) { T.geai2 = 1; p.ev('geai', { x:-48, z:ROUTE - 7 }); }
    if (V.t > T.depart && passe) { V.ph = 'passage'; c.e = 'roule'; c.v = VCAM; p.ev('moteur'); une('moteur', 'Marcel', 'Un moteur, loin, dans la vallée. À vos places.', .2); p.sale(); } }
  if (c.e === 'roule') { c.x += c.v * dt; if (c.x > 70) { c.e = 'parti'; c.v = 0; } }
  if (c.e === 'recule') { c.v = Math.max(c.v - dt * 6, -5); c.x += c.v * dt; c.r = 1; if (c.x < DEPART) c.e = 'parti'; }
  if (V.ph === 'passage' && c.e === 'roule') {
    // Marcel guette pour celui qui est seul (ou pour le groupe s'il n'y a pas de guetteur)
    if (V.roles.Marcel === 'guetteur' || !p.joueurs().some(j => (V.roles[j.id] || '').includes('guetteur'))) { /* Marcel guette, ou remplace un guetteur parti */ if (V.sif === 0 && c.x > -46) siffle(p); if (V.sif === 1 && nez(c) >= CH.x - 3.5) siffle(p); }
    // la charge mal recouverte se voit, un homme sur la route se voit dans les phares
    if (V.charge < 3 && nez(c) > CH.x - 18) { if (V.charge) { c.e = 'recule'; c.v = 0; return rate(p, 'Le chauffeur a vu la terre fraîche. Le camion recule et repart.', 'Raté : la charge n’était pas prête'); } une('nue', 'Baptiste', 'Le camion arrive et la charge n’est pas posée !', 0, { u:1 }); }
    for (const j of J) { const q = p.positions(j.id); if (q && Math.abs(q[1] - ROUTE) < LARGE + .4 && q[0] > nez(c) && q[0] - nez(c) < 32) { c.e = 'recule'; c.v = 0; return rate(p, 'Le chauffeur a vu quelqu’un dans ses phares. Il pile, recule et repart.', 'Raté : quelqu’un était dans les phares'); } }
    if (nez(c) - CH.x > 12) return V.charge ? rate(p, 'Le camion est passé. Personne n’a abaissé la manette.', 'Raté : le camion est passé', 'La charge est restée sous la route. Ils la trouveront, et ils sauront qu’on est là.') : rate(p, 'Il est passé, et rien n’a sauté.', 'Raté : la charge n’était pas prête', 'Et notre fanion rouge est resté au bord de la route. Ils vont le trouver.');
  }
  if (V.ph === 'pillage') {
    V.tp += dt; T.feu -= dt; if (T.feu < 0) { T.feu = PAS_FEU; const q = G.o.find(o => o.e === 'camion'); if (q) { q.e = 'feu'; V.brule++; p.ev('flamme', { x:q.x, z:q.z }); p.sale(); } }
    for (const q of G.o) { // les caisses portées suivent leurs porteurs ; posées au repli, elles sont sauves
      if (q.e === 'deux' || q.e === 'attend') { const a = p.positions(q.p), b = q.p2 ? p.positions(q.p2) : null; if (q.e === 'attend' && a && !dans(a, [q.x, q.z], 3)) { q.e = 'sol'; q.p = null; p.sale(); continue; } /* parti sans attendre */ if (q.e === 'attend' && V.solo && a && V.conv?.e !== 'revient' && L.tientAussi(q, a, p.positions('Marcel'), dt)) { q.e = 'deux'; q.p2 = 'Marcel'; p.sale(); } if (q.e === 'deux' && a) { const m = b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : [a[0] - Math.sin(a[2]) * .7, a[1] - Math.cos(a[2]) * .7]; q.x = m[0]; q.z = m[1]; if (dans(m, REPLI, 2.2)) auRepli(p, q); } }
      if (q.e === 'main') { const a = p.positions(q.p); if (a) { q.x = a[0]; q.z = a[1]; if (dans(a, REPLI, 2.1) && (q.tr = (q.tr || 0) + dt) > 4) auRepli(p, q); } } }
    // le garde se relève : le guetteur a le Lebel (partie du PRD v3 seulement)
    const K = G.h && V.conv; if (K) {
      const porte = V.solo && G.o.some(o => o.p2 === 'Marcel' || o.e === 'attend'); // seul, Marcel finit d'abord de porter : il n'a que deux mains
      if (K.e === 'sol' && V.tp > LEVE && V.tp < PHARES - 12 && !porte) { K.e = 'revient'; K.t = 0; une('conv', 'Marcel', V.roles.Marcel === 'guetteur' ? 'Il en reste un, derrière le camion ! Je le tiens au Lebel, continue.' : 'Il en reste un, derrière le camion ! Guetteur, le Lebel !', 0, { u:1 }); p.sale(); }
      if (K.e === 'revient') { K.t += dt; if (V.roles.Marcel === 'guetteur' && K.t > VISE) tireLebel(p, 'Marcel'); else if (K.t > TIRE) { K.e = 'tire'; K.t = 0; p.ev('mauser', { x:K.x, z:K.z }); une('conv2', 'Baptiste', 'Il nous tire dessus ! Tout le monde en arrière, laissez le reste !', .3, { u:1 }); V.blesses = 1; V.tp = Math.max(V.tp, PILLAGE - 4); p.sale(); } }
      T.tk2 = (T.tk2 || 0) + dt; if (K.e === 'revient' && T.tk2 > .5) { T.tk2 = 0; p.sale(); } }
    if (V.tp > PHARES) une('phares', 'Baptiste', 'Des phares au bout de la route. On décroche !', 0);
    if (V.tp > PILLAGE || !G.o.some(o => o.e === 'camion' || o.e === 'main' || o.e === 'deux' || o.e === 'attend')) fin(p, V.tp > PILLAGE ? 'Trop tard pour le reste : la patrouille arrive.' : 'Tout ce qu’on a pu sauver est au repli.');
  }
  if (V.ph === 'bilan') { V.tb += dt; const bien = !V.res?.startsWith('Raté'), traine = bien && V.ramene > 0, la = J.every(j => traine && V.br === j.id ? V.bal >= ASSEZ : dans(p.positions(j.id), traine ? EN_HAUT : ARRIVEE[0], traine ? 3.4 : 3)); /* en haut ; celui qui efface, lui, a fini son travail */ if (!traine && V.tb > (bien ? 3.2 : 8)) une('rentre', 'Marcel', 'On rentre. Par le haut, et en silence.');
    if (traine) { // le traîneau laisse deux sillons : quelqu'un les efface, ou on les suivra
      if (V.tb > 3) une('tr1', 'Baptiste', 'Et toutes ces traces ? Un enfant les suivrait jusqu’au camp.', .1); if (V.tb > 3.2 && !V.br) une('tr2', 'Baptiste', 'L’un pousse, l’autre efface. La branche de sapin est contre le tronc.', .2, { si:'branche' });
      if (V.bal >= ASSEZ) une('tr3', 'Baptiste', 'Plus rien derrière nous. Personne n’est passé par ici.', .3); else if (la && V.tb > 10 && !V.br || V.tb > 40) une('tr4', 'Baptiste', 'Personne n’a effacé nos traces. Ils n’auront qu’à les suivre.', 0);
      V.th = la && V.tb > 10 && (!V.br || V.bal >= ASSEZ) ? (V.th || 0) + dt : 0; }
    if (V.tb > (traine ? 45 : 26) || (traine ? V.th > 4.2 : la && V.tb > (bien ? 7 : 12))) { const ok = V.res === 'Réussi' || V.res === 'Rien ramené' || V.res?.startsWith('À moitié'); G.c.butin = ok ? V.ramene : 0; if (!ok) { G.h?.causes.push('Le camion manqué : la route sera surveillée'); G.c.rep++; G.c.vus.push('convoi'); } const net = traine && V.bal >= ASSEZ; if (G.h && traine && !net) { G.h.causes.push('Les traces du traîneau, restées dans la neige'); G.c.rep++; G.c.vus.push('traces'); } G.c.cv = { res:V.res, ramene:V.ramene, total:V.total, brule:V.brule, blesses:V.blesses, traces:traine ? net ? 1 : 2 : 0, br:V.br || null }; G.cv = null; retour(p); } }
  T.tick = (T.tick || 0) + dt; if (T.tick > .4 && (c.e === 'roule' || c.e === 'recule' || V.fa?.e === 'passe' || G.o.some(o => o.e === 'main' || o.e === 'deux'))) { T.tick = 0; p.sale(); }
}
