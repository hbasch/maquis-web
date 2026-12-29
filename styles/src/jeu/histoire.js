// La partie du PRD v3 : sept moments en 35 minutes, de la cuisine à l'appel des noms. Seul l'hôte fait tourner ces règles.
// Les journées du camp et le convoi gardent leurs règles (partie.js, convoi/regles.js) ; ici, ce qui les enchaîne,
// la cuisine, la leçon du Lebel, le retour, le parachutage et l'arrivée des Allemands.
// G.j vaut 9 pendant les moments écrits ici (cuisine, retour, parachutage, fin), 1 au camp, 2 au convoi.
import * as L from './lieux.js';
import { sousToit } from './guide.js';
import * as Convoi from './convoi/regles.js';
import * as Rec from './recolte.js';
import * as Sentier from './sentier.js';
import * as Arr from './arrivee.js';
import * as Ve from './veillee.js'; import * as Rv from './reveil.js';
import * as Le from './leon.js'; import * as Q4 from './quatre_feux.js'; import * as Vi from './vider.js';
import * as Av from './avion.js';
import { ENTREE } from './passage.js';

export const MUSETTE = { pain:'Le pain', couteau:'Le couteau', photo:'La photo', chandail:'Le chandail', souliers:'Les souliers de rechange' };
export const CUI = { frappe:135, fuite:22, fin:185 }; // on frappe à 2 min 15 ; après, on a 22 s pour sortir sans être vu
export const { CLAIRIERE } = Q4;
export const CACHE = L.abri(-.6, 1.0), STEN = L.abri(-.4, 1.58), AU_LIT = L.abri(-.36, .80); // sous la toile de l'abri : là où l'on cache les containers ; la première Sten est posée sur le lit du milieu, sous la lanterne ; on la prend du pied du lit
/** Une fois sous la toile, chacun a sa place ; à l'aube on en sort les armes, un paquet par container (vider.js). */
export const RANG = [[1.95, .34, 0], [1.95, .78, 0], [1.90, .56, .40]].map(([x, z, h]) => [...L.abri(x, z), h]);
export const POSTE = Sentier.POSTE, SORTIE = [2.5, -13.5], LOIN = [4.6, -25], PAPIERS = [.14, 1.26]; // tenir le sentier ; par où l'on part, et plus haut dans le bois ; les papiers sont sur la table
export const CAMARADES = ['Baptiste', 'Paulo', 'Gaspard'], FUITE = [6.4, -38]; // FUITE : bien plus haut, par où le brancard s'en va
/** L'avance qu'on a sur eux, en secondes, selon le nombre de fois où l'on s'est fait repérer. Qui ne traîne pas vide le camp en cent secondes : avec une seule minute, personne n'y arrivait. */
export const AVANCE = [240, 180, 120, 100];
const SURSIS = [26, 44], COUVRENT = { Baptiste:'Courez, tous ! Je les retiens !', Paulo:'Allez-y, courez ! Je les occupe !', Gaspard:'Filez, les petits ! Je vous couvre !' }; // le sentier perdu, ce qu'il reste pour finir : plus long quand on porte Léon ; ce que dit celui qu'on n'a pas fait partir
const CORPS = { Susz:'Paulo', Leon:'Gaspard', Robert:'Baptiste' }, PART = 30, MONTE = 19; // on ne le voit plus trente secondes après qu'il est parti ; ce qu'il en reste quand il arrive en haut du chemin
/** Ceux qui peuvent prendre le brancard à SORTIE : les camarades partis, une fois montés jusque-là. Leurs noms de corps (jeu.C). */
const releve = G => [['Paulo', 'Susz'], ['Gaspard', 'Leon'], ['Baptiste', 'Robert']].filter(([c]) => G.h.partis?.some(q => q.n === c && (q.ok || q.t < MONTE))).map(c => c[1]);
/** Ce qu'il dit en prenant son paquet, ou les mains vides (vide) ; leon : tant que Léon est au camp. */
const PREND = (n, vide, leon) => n === 'Baptiste' ? leon ? 'Je reste avec Léon. Paulo redescendra nous aider à le porter.' : 'Je passe devant. Suivez le ruisseau.' : vide ? n === 'Gaspard' ? 'Je monte. Ne traînez pas trop.' : 'J’y vais. On se retrouve en haut.' : n === 'Gaspard' ? 'Donne. J’ai porté plus lourd que ça.' : 'Donne. Je les porte jusqu’en haut.';
export const POIGNEE = 8; // cartouches poussées à chaque geste, quand on garnit un chargeur de Sten
export const NOEUDS = 2; // sans couteau, les suspentes de chaque parachute se défont à la main, en deux fois, avant de rouler la soie
export const LETTRE = { l:'K', m:'-.-', dit:'trait, point, trait' }; // la lettre de code de la nuit, à la lampe
const AILES = 5.6, DEMI_TOUR = 4.2, TOUR = 6.6; // l'avion : le temps de passer en battant des ailes ; puis, les feux allumés, de revenir au-dessus ; le tour de plus de celui qui n'a rien vu
export const { LEBEL, BORD } = Arr, PAIN = [0, .41], BALLES = [.35, 1.45]; // le fusil posé en travers du bout de la table, et d'où on l'atteint ; la miche, plus loin ; la boîte de cartouches, au coin, du côté de la main droite
export const { AV } = Av; // l'avion du jour
/** Le carnet, de février à novembre (jeu/pages.js) : les secondes laissées à chaque page, le temps de la lire (seize signes par seconde) et de regarder le croquis. Une page que tout le monde a lue se tourne avant (Espace). */
export const MOIS = [6.4, 5.2, 16.4, 7.6, 14.6], NOIR_MOIS = .85, AVANT_RADIO = 2.6 /* on cherche la station pendant la page de septembre */, LETTRE_VUE = 13;
const ECRITE = [3.8, 2.4, 11.4, 4.8, LETTRE_VUE]; // au bout de combien la page est écrite jusqu'en bas (jeu/pages.js) : on tournait avant la ligne la plus forte
export const debutPage = i => MOIS.slice(0, i).reduce((a, b) => a + b, NOIR_MOIS), pageA = t => MOIS.reduce((n, _, i) => t >= debutPage(i) ? i : n, 0);
const ELLIPSE = debutPage(MOIS.length) - .75;
/** La page est écrite jusqu'en bas : c'est là qu'on propose de la tourner. Avant, la touche finit seulement de l'écrire. */
export const ecrite = t => t - debutPage(pageA(t)) >= ECRITE[pageA(t)];
/** Où l'on va si l'on tourne maintenant ; null : trop tôt (elle vient d'arriver, la lettre n'est pas écrite), ou plus rien à gagner. */
export const apresPage = t => { const i = pageA(t), u = t - debutPage(i), der = i === MOIS.length - 1; if (u < 1.2 || der && u < LETTRE_VUE) return null; const v = der ? ELLIPSE : debutPage(i + 1) - (i === MOIS.length - 2 ? AVANT_RADIO : 0); return v > t + .5 ? v : null; };

const pres = (P, q, r) => P && Math.hypot(P[0] - q[0], P[1] - q[1]) < r;
/** La dernière nuit : il est encore au camp, on peut l'entendre. */
const encore = (H, n) => !H.partis?.some(c => c.n === n);
export const neuf = () => ({ mo:'cuisine', t:0, cu:{}, lebel:0, cart:5, feuGarde:0, causes:[], feux:[0, 0, 0, 0], tas:4, paraT:0, ouverts:0, sten:0, soie:[], av:4 * 60, fin:null });
/** Un repérage, avec sa cause (dite au bilan). */
/** Quelqu'un a-t-il pris cet objet dans sa musette ? */
export const aPris = (G, k) => !!G.h && Object.values(G.h.cu || {}).some(c => c.m.includes(k));
/** Un moment commence : on note l'heure (durées au bilan). */
function marque(p, mo) { const H = p.G.h; (H.marques ||= []).push([mo, Date.now()]); }
export function repere(p, cause) { const G = p.G; G.c.rep++; G.h.causes.push(cause); p.sale(); }

// ---------- 1. la cuisine
export function debut(p) {
  const G = p.G; G.j = 9; G.ph = 'cuisine'; G.h = neuf(); G.h.debut = Date.now(); G.h.maison = p.maison || 0; marque(p, 'cuisine'); G.o = [];
  for (const j of p.joueurs()) G.h.cu[j.id] = { m:[], parti:0, lu:0, mere:0 };
  p.sale();
}
function cuisine(p, dt) {
  const G = p.G, H = G.h; H.t += dt;
  for (const j of p.joueurs()) H.cu[j.id] ||= { m:[], parti:0, lu:0, mere:0 };
  const pret = p.joueurs().some(j => { const c = H.cu[j.id]; if (c.m.length >= 3 && !c.parti) c.fa = (c.fa || 0) + dt; return c.fa > 5; }); // la musette est faite, sa mère a dit que c'était assez : le papier arrive
  if ((H.t > 40 || pret) && !H.glisse) { H.glisse = 1; p.sale(); } // un papier passe sous la porte d'entrée : le mot de passe
  if (H.t >= CUI.frappe && !H.frappe) { H.frappe = 1; p.ev('frappe'); p.sale(); }
  const reste = p.joueurs().filter(j => !H.cu[j.id].parti);
  if (H.t >= CUI.fin) for (const j of reste) sortir(p, j.id, true);
  if (!reste.length) { H.tc = (H.tc || 0) + dt; if (H.tc > 1.2) camp(p); }
}
function sortir(p, id, force) {
  const H = p.G.h, c = H.cu[id]; if (!c || c.parti) return; c.parti = 1;
  if (H.frappe && H.t > CUI.frappe + CUI.fuite || force) { c.vu = 1; repere(p, 'Les gendarmes t’ont vu partir par le jardin'); }
  if (!H.frappe) c.bal = 1; // parti à temps : elle a le temps de balayer ses pas (la lettre de Noël s'en souvient)
  p.ev('sortie', { id }); p.sale();
}
/** On arrive au camp, par le sentier (arrivee.js) ; puis la journée commence (règles de partie.js, sans l'averse). */
function camp(p) {
  const G = p.G; G.j = 1; G.ph = 'matin'; G.h.mo = 'camp'; G.h.t = 0; G.o = []; G.r = Rec.neuf(p.joueurs().length);
  for (const [id, c] of Object.entries(G.h.cu)) if (c.m.includes('souliers')) G.h.rechange = (G.h.rechange || 0) + 1;
  p.dits.delete('m1'); p.dits.delete('m2'); Arr.debut(p); marque(p, 'camp'); p.sale();
}
export const accueil = Arr.pas;
/** Les noms sont écrits : au travail (partie.js, debut). */
export function travail(p) { p.G.h.mie = aPris(p.G, 'pain') ? 0 : 1; }

// ---------- 2. l'arrivée au camp : l'avion à la place de l'averse, puis la leçon du Lebel
// Ce qu'on se dit d'un billot à l'autre. Les bûcherons d'Ambel et les deux copains qui ont pris les noms de Donald et Mickey (à la grange de Vauneyre) sont vrais : Parc du Vercors, « Les chemins de la liberté », route 1.
const CAUSE = [['Marcel', 'Les patates, c’est un vieux paysan. Il les laisse derrière son mur, et il ne dit rien. Nous non plus.'], ['Paulo', 'Si un garde te demande : on est bûcherons. À Ambel, ils le sont pour de vrai.'], ['Baptiste', 'Dans un autre camp, deux copains ont choisi leurs noms : Donald et Mickey. Ici, j’ai dit non.'],
  ['Gaspard', 'La nuit, écoute la neige. Elle craque sous un homme. Sous un renard, non.'], ['Baptiste', 'Personne ne descend au village sans me le dire. Un feu, ça se cache. Une langue, non.']];
/** Appelé par partie.pas pendant le jour 1. Rend true si la règle d'origine (l'averse) doit être sautée. */
export function jour1(p, dt) {
  const G = p.G, H = G.h, D = G.o.filter(o => o.k === 'd');
  // seul, le garçon roux de la table est le petit Émile : il se présente quand on passe près de lui
  if (G.ph !== 'travail') return;
  if (!H.emile && p.joueurs().length === 1 && p.silence() > 1) { const a = p.positions(p.joueurs()[0].id), b = p.positions('Boby'); if (a && b && pres(a, b, 2.3)) { H.emile = 1; p.dit('Émile', 'Salut. Je m’appelle Émile. Je suis arrivé la semaine dernière.', .1); } } // sinon, il le dira au feu (veillee.js)
  if (H.mie === 0 && H.t > 16 && p.silence() > 2 && !G.av) { H.mie = 1; p.dit('Baptiste', 'Du pain de chez toi ? Garde-le pour ce soir. On le partagera.', 0); }
  H.t += dt; deux(p, dt); // la bille du sapin mort se porte à deux
  if ((H.cause || 0) < CAUSE.length && H.t > 70 && (H.avion || !H.tu) && !G.av && !G.vl && !(H.lebel > 0 && H.lebel < 4) && p.silence() > 22 + 5 * (H.cause || 0)) { const c = CAUSE[H.cause || 0]; H.cause = (H.cause || 0) + 1; p.dit(...c, 0, { v:3 }); }
  if (H.lebel >= 4 && !H.etoile && (H.te = (H.te || 0) + dt) > 14 && p.silence() > 3) { H.etoile = 1; p.dit('Gaspard', 'L’avion prend des photos. Vus de là-haut, nos chemins font une étoile, et nous sommes au milieu.', 0, { v:6 }); } // demain, au retour du convoi, on effacera les siennes (convoi/balai.js)
  // l'avion : quand le bois est coupé, ou au plus tard 5 minutes après l'arrivée
  if (!H.avion && (H.tu || G.coupes >= L.COUPES && D.length >= 4 || H.t > 300) && Av.avant(p, dt)) { H.avion = 1; G.av = { t:0, vu:null }; for (const b of ['g', 'd']) if (G[b]) p.sort(G[b]); /* on lâche la scie */ G.feu = G.feu || 1; p.ev('sifflet', { n:2, x:L.FEU.x, z:L.FEU.z, qui:'Baptiste' }); p.dit('Baptiste', 'Deux coups courts : à couvert ! L’avion. Étouffez le feu, et collez-vous à un tronc. Plus un geste.', .2, { u:1 }); p.dit('Baptiste', 'Il passe tous les jours. Il cherche la fumée, et ce qui bouge.', 5, { av:1 }); p.sale(); }
  if (G.av) { const A = G.av; A.t += dt; if (A.t > 8 && G.feu === 1 && !H.cache) { H.cache = 1; G.feu = 2; p.ev('vapeur', { x:L.FEU.x, z:L.FEU.z }); p.dit('Baptiste', 'Je l’étouffe. La prochaine fois, c’est à vous.', .1, { av:1 }); p.sale(); }
    if (A.t > 20 && A.t < 23.6 && p.silence() > .8) p.une('tait', 'Marcel', 'Tu as remarqué ? Avant lui, plus un oiseau. Quand la forêt se tait, méfie-toi.', 0, { av:1 }); // en novembre, personne ne sifflera (avion.js)
    if (A.t >= AV.fin) { G.av = null; G.avFait = 1; H.tait = 0; if (G.feu === 2) G.feu = 1; p.dit('Baptiste', 'Il est passé. Il n’a rien vu : cette fois, je vous ai couverts.', .3); lebel(p); p.sale(); } }
}
function lebel(p) {
  const G = p.G; G.h.lebel = 1; if (!G.o.some(o => o.k === 'L')) G.o.push({ id:700, k:'L', e:'table', p:null, x:LEBEL[0], z:LEBEL[1] });
  p.dit('Baptiste', 'Venez voir. Le fusil du camp : un Lebel de l’autre guerre, et cinq cartouches. Pas une de plus.', 2.5);
  p.dit('Baptiste', 'Prends-le sur la table. Épaule, puis fais jouer la culasse. On ne tire pas : un coup s’entend jusqu’à la vallée.', 5);
}
/** La leçon est-elle faite ? Le soir n'arrive qu'après. */
export const pretSoir = G => !G.h || G.h.lebel >= 4;

// ---------- 3. le soir au feu (veillee.js) : le pain de la maison, si on l'a pris, le Lebel à nettoyer, ce que chacun raconte ; puis le vote
export function soir(p, dt) {
  const G = p.G, H = G.h; if (H.net == null) { H.net = 0; H.pain = aPris(G, 'pain') ? 0 : 2; if (!G.o.some(o => o.k === 'L')) G.o.push({ id:700, k:'L', e:'table', p:null, x:LEBEL[0], z:LEBEL[1] }); p.sale(); }
  Ve.pas(p, dt);
}
/** On ne décide pour le feu qu'une fois la veillée finie, et on ne part au convoi qu'après. */
export const voteOuvert = G => !G.h || !!G.h.vo, soirFini = voteOuvert;

export function soirFait(p) {
  const G = p.G; if (G.choix === 'feu') { G.h.feuGarde = 1; if (!G.r) repere(p, 'Le feu gardé la nuit : la fumée au petit matin'); }
  // ce qu'on a rapporté décide de la nuit : assez de bois sec, ou de vrais lits sous une toile fermée, ou un chandail
  G.h.chaud = G.choix === 'feu' && Rec.assez(G) || Rec.lits(G) || aPris(G, 'chandail'); if (G.r) G.h.nuit = Rec.compte(G); // la tisane, elle, ne sert qu'à ne pas tousser au bord de la route
}
export function versConvoi(p) {
  const G = p.G; G.j = 2; G.h.mo = 'convoi'; Convoi.debut(p); marque(p, 'convoi');
  // la nuit d'avant revient : sans feu ni chandail, on a les mains gourdes et on marche moins vite
  G.h.chaud ??= aPris(G, 'chandail'); G.c.mult = (G.h.chaud ? 1 : .85) * (G.h.nuit?.li ? 1.06 : 1); // le ventre plein, on marche mieux
}

// ---------- 5. le retour : les godillots, puis l'ellipse et les quatre feux
export function retour(p) {
  const G = p.G, H = G.h; G.j = 9; G.ph = 'retour'; H.mo = 'retour'; H.t = 0; H.etape = 'souliers'; G.o = []; G.cv = null; G.av = null; G.feu = 1; marque(p, 'retour');
  G.c.mult = G.c.butin > 0 ? 1.12 : H.rechange ? 1.06 : 1; // les godillots, ou les souliers de rechange de la cuisine : on marche plus vite jusqu'à la fin
  const n = Math.max(0, G.c.butin); G.c.chausse = {}; G.c.tous = false;
  H.t0 = Math.random(); if (n > 0) L.CAISSES.slice(0, Math.min(3, n)).forEach(([x, z], i) => G.o.push({ id:300 + i, k:'c', e:'sol', p:null, x, z, r:.4 + i * .9 }));
  else H.etape = 'bredouille'; // rentrés les mains vides : un moment autour du feu, et la même soirée passe
  p.dit('Baptiste', n > 0 ? `${['Aucune', 'Une', 'Deux', 'Trois', 'Quatre', 'Cinq'][Math.min(5, n)]} caisse${n > 1 ? 's' : ''} de godillots. Venez au feu, il y en a pour chacun.` : 'Pas une paire. On fera avec nos semelles de carton.', n > 0 ? 2.5 : 8);
  if (!n) p.dit('Marcel', 'Venez près du feu. J’ai de la paille et du papier journal. Au fond du soulier, ça tient chaud.', 12.4);
  p.sale();
}
function retourPas(p, dt) {
  const G = p.G, H = G.h; H.t += dt;
  if (H.etape === 'souliers') H.ts = G.c.tous ? (H.ts || 0) + dt : 0; // tout le monde est chaussé : on laisse finir ceux qui parlent, puis neuf mois passent
  if (H.etape === 'souliers' && (G.c.tous ? H.ts > 2 && p.silence() > .9 || H.ts > 22 : H.t > 45) || H.etape === 'bredouille' && H.t > 21) { H.etape = 'ellipse'; H.te = 0; H.t0 = Math.random(); p.sale(); }
  if (H.etape === 'ellipse') { H.te = (H.te || 0) + dt; if (H.te > ELLIPSE) { H.etape = 'feux'; G.o = G.o.filter(o => o.k !== 'c'); /* neuf mois ont passé */ H.tas = 3; G.feu = 1; /* le quatrième fagot est déjà parti avec Léon */
    p.dit('Baptiste', 'Quatre feux dans la clairière, en L, comme sur le croquis. Le bois est au bord du camp. On ne les allume qu’au bruit du moteur.', 1);
    p.sale(); } }
  if (H.etape === 'feux') { H.tf = (H.tf || 0) + dt; const n = G.o.filter(o => o.k === 'g' && o.e === 'monte').length; if (Av.second(p, dt, n, repere)) return; // l'avion : plus personne ne monte de feu
    if (n >= 4 && H.av2 === 3) { H.te2 = (H.te2 || 0) + dt; if (H.te2 > 2 && H.rl !== 1 && p.silence() > .8 || H.te2 > 18) return para(p); }
    Le.feu(p, dt, CLAIRIERE.feux); Q4.bois(p, dt); Q4.rallume(p, dt); if (H.tf > 20 && (!H.av2 || H.av2 === 3) && p.silence() > 2.5) p.une('ski', 'Paulo', 'Les skis, contre l’abri, c’est à nous. Deux paires pour sept. Celui qui tombe passe son tour.', 0); }
}

// ---------- 6. le parachutage
function para(p) {
  const G = p.G, H = G.h; G.ph = 'para'; H.mo = 'para'; H.t = 0; H.etape = 'attente'; H.feux = [0, 0, 0, 0]; H.remplis = 0; H.code = ''; H.lampe = 0; H.faux = H.nf = H.tard = 0; H.brules = []; H.ta = H.tr = null; H.tq = 0; /* l’avion n’est ni passé ni revenu : c’est lui qu’on attend */ Q4.neuve(H); G.feu = 1; G.o = G.o.filter(o => o.k === 'g' && o.e === 'monte'); marque(p, 'para'); p.sale();
}
function paraPas(p, dt) {
  const G = p.G, H = G.h; H.t += dt; H.feux.forEach((f, i) => { if (f) (H.brules ||= [])[i] = 1; }); // ceux qui ont brûlé : éteints, on voit encore leurs braises, même dans une partie rouverte
  if (H.etape === 'attente' && Le.attente(p, dt)) { H.etape = 'moteur'; H.tm = 0; Q4.donne(p); p.ev('moteurAllie'); p.dit('Baptiste', 'Un moteur… Celui-là est pour nous ! Allumez les feux !', .3); if (p.joueurs().length === 1) p.dit('Marcel', 'On s’occupe des feux. Toi, la lampe !', 1, { si:'lettre' }); p.sale(); }
  if (H.etape === 'moteur') { H.tm += dt; Q4.allume(p);
    // il a vu la lettre : il passe en battant des ailes (jeu/halifax.js), il fait demi-tour, il revient larguer dans l'axe des feux
    if (H.ta != null) H.ta += dt; const pret = H.feux.every(Boolean) && H.lampe === 1, passe = H.ta != null && H.ta < AILES;
    if (H.tr == null && !passe && !pret && !H.tard && H.tm > 45) { H.tard = dt; if (H.lampe === 1 || !H.faux /* ses fautes lui ont déjà coûté ce tour-là */) repere(p, H.lampe !== 1 ? 'Pas de lettre à la lampe : l’avion a dû repasser' : 'Les feux allumés trop tard : l’avion a dû repasser'); p.dit('Marcel', 'Trop tard, il n’a pas eu le signal. Il fait un tour de plus… on l’entend jusqu’à la vallée.', .2); p.sale(); }
    if (H.tard) H.tard += dt; if (H.tr == null && !passe && (H.tard ? H.tard > TOUR : pret)) { H.tr = 0; p.ev('revient'); p.sale(); }
    if (H.tr != null && (H.tr += dt) > DEMI_TOUR) { H.etape = 'largage'; H.tl = 0; H.lt = 0; H.le ??= 0; p.ev('largage'); p.dit('Baptiste', 'Les voilà ! Trois containers. À deux pour chacun : ça pèse le poids de deux hommes.', 2);
      /* loin des feux : au bout de chacun, il faut la place d'un homme. X, Z : sa soie, vers la lisière, pas sur ceux qui attendent */ [[5.0, 8.9, 6.0, 7.95], [6.6, 10.2, 7.5, 10.6]].forEach(([x, z, X, Z], i) => { G.o.push({ id:900 + i, k:'C', gros:1, e:'tombe', p:null, x, z, r:.3 + i, tt:5.2 + i }); H.soie.push({ x:X, z:Z, roule:0 }); });
      p.sale(); } }
  for (const o of G.o) if (o.e === 'tombe') { o.tt -= dt; if (o.tt <= 0) { o.e = 'sol'; p.ev('pose', { x:o.x, z:o.z }); p.sale(); } }
  deux(p, dt); if (H.etape === 'largage') { Q4.paire(p, dt, o => cache(p, o)); Q4.route(p); Q4.eteint(p); }
  if (H.etape === 'largage' && !(H.le != null && Le.scene(p, dt))) { H.tl += dt; // une partie commencée avant Léon n'a pas H.le
    const caches = G.o.filter(o => o.k === 'C' && o.e === 'cache').length, notre = G.o.find(o => o.id === Q4.NOTRE); H.tn = notre?.e === 'sol' && caches >= 2 && H.nu ? (H.tn || 0) + dt : 0; if (H.tn > 45 && !H.p9) { H.p9 = 1; p.sale(); } // laissé là : Paulo et Gaspard ont fini les leurs, ils reviennent
    if ((notre?.e === 'cache' || caches >= 3) && !H.sten) { H.sten = 1; G.o.push({ id:950, k:'S', e:'sol', p:null, x:STEN[0], z:STEN[1], h:.38, r:L.RY_ABRI + Math.PI + .16 }); p.dit('Baptiste', 'Des Sten. Des mitraillettes anglaises. Prends-en une : le chargeur s’engage sur le côté, puis on arme.', caches >= 3 ? 2.4 : .6); p.sale(); }
    Q4.soie(p, dt);
    const range = caches >= 3 && H.feux.every(f => !f) && H.soie.every(s => s.roule) && H.sten >= 3; if (range) H.tq = (H.tq || 0) + dt; const fini = range && ((H.remplis || 0) >= 2 && H.tq > 1.5 && (p.silence() > .7 || H.tq > 9) || H.tq > 40); /* tout est caché : il reste un moment pour garnir les chargeurs */
    if (fini || H.tl > 210) { if (!fini) { if (H.feux.some(Boolean)) repere(p, 'Des feux laissés allumés jusqu’au jour'); if (H.soie.some(s => !s.roule)) repere(p, 'La soie d’un parachute laissée dans la clairière'); }
      H.recup = caches; fin(p); } }
}

// ---------- 7. l'arrivée des Allemands
function fin(p) {
  const G = p.G, H = G.h; G.ph = 'fin7'; H.mo = 'fin'; H.t = 0; G.feu = 0;
  H.av = AVANCE[Math.min(G.c.rep, AVANCE.length - 1)]; H.gagne = 0; H.fuite = H.sursis = H.haut = 0; H.pas = 0; H.tirs = 0;
  H.partis = []; H.pris = []; H.papiers = 0; marque(p, 'fin'); H.cart = H.cart ?? 5;
  G.o = G.o.filter(o => o.k === 'C' && o.e === 'cache'); H.sauve = 0; Vi.debut(p);
  G.o.push({ id:980, k:'P', e:'table', p:null, x:PAPIERS[0], z:PAPIERS[1] }, { id:990, k:'B', gros:1, e:'sol', p:null, ...L.BRANCARD });
  const J = p.joueurs(); Sentier.debut(p); p.dit('Marcel', 'Écoutez, le geai !', .3);
  p.dit('Baptiste', H.causes.some(c => /feux laissés/.test(c)) ? 'Les Allemands. Ils ont vu les feux. Ils montent par le sentier.' : 'Les Allemands. Ils ont entendu l’avion. Ils montent par le sentier.', 1.0); // qui a tout éteint n'y est pour rien
  if (aPris(G, 'photo')) p.dit('Baptiste', 'Ta photo aussi, avec les papiers. Il y a l’adresse au dos.', 10);
  p.dit('Baptiste', J.length > 1 ? 'L’un au sentier, avec la Sten. L’autre, les papiers au feu ! Tant pis pour la fumée, ils savent où on est.' : 'Marcel, tiens-les au sentier. Toi, les papiers au feu ! Tant pis pour la fumée, ils savent où on est.', 4.5, { re:1, a:'joueur' }); // un seul ordre à la fois : le reste vient en son temps
  p.sale();
}
/** Ceux qui prennent le brancard sont-ils chacun à côté de celui dont ils prennent le bout ? Sinon, il sauterait de l'un à l'autre. */
const aCote = (p, B) => (B.eux || []).every((k, i) => { const a = p.positions(k), b = p.positions(i ? B.p2 : B.p); return a && b && pres(a, b, 1.15); });
/** Il a son paquet, ou il part sans : un mot, et il monte. seul : personne ne le lui a passé. */
function monte(p, n, seul) {
  const H = p.G.h; H.partis.push({ n, t:PART }); p.dit(n, PREND(n, seul, Vi.attendLeon(p.G)), .1, { v:6, a:'joueur' });
  if (n === 'Paulo' && !H.film) { H.filmDit = 1; p.dit('Paulo', 'Ma pellicule ! Au fond de l’abri, dans la boîte. Il y a toutes nos têtes, là-dessus.', .3, { si:'film', v:12, a:'joueur' }); } p.sale();
}
function finPas(p, dt) {
  const G = p.G, H = G.h; H.t += dt; if (H.fin) { H.tf = (H.tf || 0) + dt; return; }
  Sentier.pas(p, dt); Vi.pas(p, dt); { const q = !H.fuite && Vi.seSert(p, dt); if (q) monte(p, q.n, true); }
  if (H.don && (H.don.t -= dt) <= 0) { const o = G.o.find(o => o.id === H.don.id); if (o && o.p === H.don.de) o.p = H.don.n; H.don = null; p.sale(); }
  // les camarades servis partent par le haut, l'un après l'autre ; Baptiste, avec Léon
  for (const c of H.partis) if (c.t != null && !(c.n === 'Baptiste' && Vi.attendLeon(G))) { c.t -= dt; if (c.t <= 0) { c.t = null; c.ok = 1; const i = G.o.findIndex(o => o.k === 'A' && o.p === c.n); if (i >= 0) { G.o.splice(i, 1); H.sauve++; } p.sale(); } }
  const B = G.o.find(o => o.k === 'B'); deux(p, dt);
  if (!H.fievre && p.joueurs().length === 1 && H.papiers && H.partis.length >= CAMARADES.length && B?.e === 'sol') { H.fievre = 1; p.dit('Émile', 'Il a de la fièvre. Il ne faut pas traîner.', 2.5, { v:5, si:'fievre' }); }
  // on le passe à ceux qui attendent en haut du chemin : ils l'emportent, on le voit partir. Seul, il en faut un, Émile tient l'autre bout ; à deux, il en faut deux
  const solo = p.joueurs().length === 1, N = solo ? 1 : 2; if (B && B.e !== 'parti' && !B.va && pres([B.x, B.z], SORTIE, 10)) for (const k of releve(G)) { const r = B.eux ||= []; if (r.length < N && !r.includes(k)) { r.push(k); const i = G.o.findIndex(o => o.k === 'A' && o.p === CORPS[k]); if (i >= 0) { G.o.splice(i, 1); H.sauve++; } /* son paquet est resté là-haut */ p.sale(); } }
  const la = (B?.eux || []).length >= N, emporte = () => { const q = [B.eux[0], solo ? 'Boby' : B.eux[1]], z = i => B.ici ? L.bouts(B)[i][1] : p.positions(i ? B.p2 : B.p)?.[1] ?? 0, k = z(0) < z(1) ? 0 : 1; /* celui de devant mène, l'autre suit */ Object.assign(B, { e:'deux', va:24, p:q[k], p2:q[1 - k] });
    const bap = solo && !H.perdu && Vi.servi(H, 'Baptiste'); for (const c of H.partis) if (c.n === 'Baptiste' && c.t != null) c.t = Math.min(c.t, 12);
    if (B.eux[0] === 'Susz' && !B.ici) p.dit('Paulo', solo ? 'C’est bon, je l’ai. On se retrouve là-haut.' : bap ? 'Donnez, on le prend.' : 'Donnez, on le prend. On vous attend là-haut.', .1, { u:1 }); if (bap) p.dit('Baptiste', 'Va chercher Marcel. On vous attend au ruisseau.', .2, { u:1, a:'joueur' }); if (solo) p.dit('Émile', 'Je reste avec lui. À tout à l’heure.', .3, { u:1 }); p.sale(); };
  if (B?.ici) { if (!B.va && la && B.e === 'sol') { const P = L.bouts(B); if (B.eux.every((k, i) => pres(p.positions(k), P[i], .5)) || (B.tp = (B.tp || 0) + dt) > 15) emporte(); } } // posé là, les premiers qui montent l'emportent
  else if (B?.e !== 'deux') H.passe = null;
  else if (!B.va && (H.passe != null || pres([B.x, B.z], SORTIE, 2.5)) && (H.passe = (H.passe || 0) + dt, aCote(p, B) || H.passe > 5)) { H.blesse = 1; if (la) emporte(); else { Object.assign(B, { e:'sol', p:null, p2:null, ici:1 }); p.ev('ici'); p.sale(); } }
  if (B?.va && B.e === 'deux' && (B.va -= dt) <= 0) { B.e = 'parti'; p.sale(); }
  if (solo && B?.e === 'attend' && !H.pieds && pres(p.positions('Boby'), L.bouts(B)[1], 1.4)) { H.pieds = 1; p.dit('Émile', 'Je prends les pieds. À trois, on lève.', 0, { u:1 }); }
  const tous = H.partis.filter(c => c.ok).length >= CAMARADES.length && H.papiers && H.blesse;
  // tout est fait : on attend le long coup de sifflet du décrochage (sinon, les soldats arrivent)
  if (tous && !H.pret) { H.pret = 1; if (!H.perdu) p.dit('Marcel', p.joueurs().length > 1 ? 'Les autres sont en haut ! Donnez un long coup de sifflet, et on décroche.' : Object.entries(H.postes).some(([id, r]) => id !== 'Marcel' && r === 'sentier') ? 'Les autres sont en haut ! Couvre-moi, on va décrocher.' : 'Les autres sont en haut ! Viens me couvrir, on va décrocher.', .3, { si:'couvrir', u:1 }); p.sale(); }
  // le signal donné, ou le sentier perdu : on court par le haut, Marcel devant, jusqu'aux premiers arbres. Perdu avant d'avoir fini, on a une demi-minute, puis on court quand même, sans ceux qui restent
  const faits = H.partis.length >= CAMARADES.length && H.papiers && H.blesse, porte = B?.e === 'deux' && !B.va && !H.blesse, en_haut = p.joueurs().every(j => pres(p.positions(j.id), SORTIE, 3.4));
  if (H.perdu && !H.fuite) { if (!H.sursis && B?.e === 'sol' && !H.blesse) p.dit('Léon', 'Partez ! Ne m’attendez pas !', 3.4, { u:1, si:'laisse' }); const s = H.sursis || 0; H.sursis = s + dt; if (s < 13 && H.sursis >= 13 && !faits) p.dit('Marcel', 'Vite ! Je ne les tiendrai pas longtemps !', 0, { u:1, poli:3, v:5 }); H.haut = en_haut && !porte ? (H.haut || 0) + dt : 0; }
  if (!H.fuite && (tous && H.decroche || H.perdu && (faits || H.sursis > SURSIS[porte || B?.e === 'attend' ? 1 : 0] || H.haut > 4))) {
    const reste = !H.perdu && !H.vide; /* en bon ordre : Marcel leur fait garder la tête baissée, et il part le dernier (sentier.js) */ if (reste) p.dit('Marcel', p.joueurs().length > 1 ? 'Courez, par le haut ! Je les retiens, et je vous suis !' : 'Cours, par le haut ! Je les retiens, et je te suis !', .1, { u:1 }); else if (!H.perdu || !faits) p.dit('Marcel', 'On décroche ! Par le haut, cours !', .15, { u:1 });
    Object.assign(H, { fuite:1, tc:0 }); for (const id in H.postes) H.postes[id] = 'camp'; if (reste) { Object.assign(H, { retient:Sentier.RESTE, mt:9 }); H.postes.Marcel = 'sentier'; Object.assign(Sentier.arme(H, 'Marcel'), { b:Sentier.PLEIN, ej:0, enr:0 }); } else Object.assign(H, { plaque:0, perdu:1, pas:Math.max(H.pas, Sentier.PERDU) });
    if (B?.e === 'attend') Object.assign(B, { e:'sol', p:null }); const restent = CAMARADES.filter(n => !H.partis.some(c => c.n === n)); for (const n of restent) { Sentier.arme(H, n); H.postes[n] = 'couvre'; } if (restent.length) p.dit(restent[0], COUVRENT[restent[0]], 1.7, { u:1 }); p.sale();
  }
  if (H.fuite) { H.tc += dt; if (H.tc > 1.2 && en_haut && !porte || H.tc > 32) terminer(p); }
  if (!H.papiers && H.t > (G.o.some(o => o.k === 'P' && o.p) /* il les a en main : on ne le presse que s'il traîne */ ? 48 : 26) && encore(H, 'Baptiste')) p.une('fp', 'Baptiste', 'Les papiers d’abord ! Il y a des noms, là-dedans.', 0, { v:6 });
  if (H.pas > .45 && !H.dit45) { H.dit45 = 1; if (!H.pret && !H.fuite && !H.perdu) { if (H.partis.some(c => c.n === 'Baptiste')) p.dit('Marcel', 'Ils sont à mi-pente ! Dépêchez-vous !', 0); else p.dit('Baptiste', 'Ils sont à mi-pente. Faites vite.', 0); } }
  if (H.pas > .64 && !H.dit80) { H.dit80 = 1; if (!H.decroche && !H.fuite && !H.perdu) p.dit('Marcel', 'Je les vois entre les arbres ! Il faut partir, maintenant !', 0); }
  p.tk = (p.tk || 0) + dt; if (p.tk > .5) { p.tk = 0; p.sale(); }
}
function terminer(p) {
  const G = p.G, H = G.h; if (H.fin) return; const J = p.joueurs(), a = k => G.o.filter(o => o.k === k && o.p && o.e === 'main').length;
  const partis = H.partis.map(c => c.n), pris = CAMARADES.filter(n => !partis.includes(n)), papiers = H.papiers ? 1 : a('P') ? 2 : 0 /* 2 : on court avec */, tous = !pris.length && !!H.blesse; H.sauve = (H.sauve || 0) + a('A'); // les paquets de ceux qui courent avec
  const M = (H.marques || []).map(([mo, t], i, a) => [mo, Math.round(((a[i + 1]?.[1] ?? Date.now()) - t) / 1000)]);
  H.fin = { net:H.net ?? 3, rate:!!H.rate, pain:H.pain, duree:Math.round((Date.now() - (H.debut || Date.now())) / 1000), moments:M, musette:[...new Set(Object.values(H.cu).flatMap(c => c.m))], photo:aPris(G, 'photo'), mus:{ ...H.mus }, chaud:!!H.chaud, nuit:H.nuit || null, remplis:H.remplis || 0, sif:!!H.decroche, tous, partis, pris, blesse:!!H.blesse, papiers, film:!!H.film, joueurs:J.map(j => j.name), avance:H.av, causes:H.causes.slice(), recup:H.recup || 0, sauve:H.sauve || 0, rechange:H.rechange || 0, offre:H.offre, butin:G.c.butin, cart:H.cart, balai:G.c.cv?.traces === 1 ? G.c.cv.br : null };
  G.ph = 'noms'; H.mo = 'noms'; if (pris.includes('Baptiste')) p.dit('Marcel', 'Ils sont dans le camp. Baptiste les a retenus. On ne s’arrête pas.', .2); else p.dit('Baptiste', tous ? 'Tout le monde est parti. On ne se retourne pas.' : 'Ils sont dans le camp. Ceux qui restent, on ne peut plus rien pour eux.', .2); p.sale();
}

// ---------- porter à deux (bille, containers, Léon) : seul, un homme du camp prend l'autre bout ; à la fin Marcel tient le sentier, c'est donc Boby
export const aide = (G, o) => o.k === 'B' && G.ph === 'fin7' ? 'Boby' : o.p === 'Susz' ? 'Leon' /* Paulo et Gaspard portent ensemble (quatre_feux.js) */ : 'Marcel';
const BOUT = ['Je prends l’autre bout.', 'À l’armée, c’est le mulet qui portait ça.', 'Le dernier. Plie les genoux, garde ton dos.']; // Marcel, d'un container à l'autre
/** Un container à sa place sous la toile (le bruit et les mains : levee.js). */
function cache(p, o) { const G = p.G, n = () => G.o.filter(q => q.k === 'C' && q.e === 'cache').length, [x, z, h] = RANG[n() % 3], loin = q => { const P = p.positions(q); if (!P) return 9; const [a, b] = L.dansAbri(P[0], P[1]); return Math.hypot(a - ENTREE[0], b - ENTREE[1]); }; Object.assign(o, { e:'cache', f:loin(o.p) < loin(o.p2) ? 1 : 0 /* qui entre le premier et va au fond : les deux machines doivent dire pareil */, p:null, p2:null, x, z, h, r:L.RY_ABRI }); p.tca = p.t; p.dit('Baptiste', ['Un container sous la toile. Il en reste deux.', 'Celui-là aussi, sous la toile. Il en reste un.', 'Trois. Tout est là.'][n() - 1] || '', n() > 2 ? 1.6 : 4.0); p.sale(); }
function deux(p, dt) {
  const G = p.G, solo = p.joueurs().length === 1;
  for (const o of G.o) {
    if (o.e === 'attend' && (o.gros || o.k === 'T') && !pres(p.positions(o.p), [o.x, o.z], 2.9)) { o.e = 'sol'; o.p = null; p.sale(); } // on s'est éloigné : elle retombe
    if (o.e === 'attend' && (solo || o.p === 'Susz')) { const q = aide(G, o); /* il va à l'autre bout, il se baisse, on lève ensemble */ if (L.tientAussi(o, p.positions(o.p), p.positions(q), dt)) { o.e = 'deux'; o.p2 = q; if (q === 'Marcel') { const n = o.k === 'C' ? G.o.filter(c => c.k === 'C' && c.e === 'cache').length : 0; if (n) p.une('bout' + n, 'Marcel', BOUT[n] || BOUT[0], 0); else p.dit('Marcel', BOUT[0], 0); } p.sale(); } }
    if (o.k === 'B' && o.e !== 'deux' && o.lv) o.lv = 0;
    if (o.e === 'deux') { const a = p.positions(o.p), b = p.positions(o.p2); if (!a) { o.e = 'sol'; o.p = o.p2 = null; p.sale(); continue; }
      if (o.k === 'B' && b && o.lv !== 9) { const P = L.bouts(o), d = (q, r) => Math.hypot(q[0] - r[0], q[1] - r[1]); if (Math.min(Math.max(d(a, P[0]), d(b, P[1])), Math.max(d(a, P[1]), d(b, P[0]))) > .45 && (o.lv = (o.lv || 0) + dt) < 4) continue; o.lv = 9; } // tant que chacun n'est pas à son bout, le brancard ne bouge pas : son milieu suivrait celui qui arrive, et l'autre avec
      const m = b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : [a[0] - Math.sin(a[2]) * .7, a[1] - Math.cos(a[2]) * .7]; o.x = m[0]; o.z = m[1]; if (b && (o.k === 'B' || o.k === 'C')) o.r = Math.atan2(b[1] - a[1], a[0] - b[0]); /* reposée, elle reste dans le sens où on la portait */
      if (o.k === 'C' && pres(m, CACHE, 2.2) && Q4.libre(p)) cache(p, o); }
  }
}

// ---------- les actions des joueurs pendant ces moments
export function act(p, m, id, main, P) {
  const G = p.G, H = G.h, o = i => G.o.find(q => q.id === i); if (!H) return;
  if (m.a === 'siffle') { p.ev('sifflet', { n:m.n || 1, x:P?.[0], z:P?.[1], qui:id });
    if (G.ph === 'fin7' && (m.n || 1) === 1 && H.pret && (p.joueurs().length > 1 || pres(P, POSTE, 3))) { H.decroche = 1; p.sale(); }
    else if (G.ph === 'fin7' && (m.n || 1) === 1 && H.pret) p.dit('Marcel', 'Pas encore ! Viens me couvrir au sentier, d’abord.', 0);
    return; }
  if (m.a === 'etouffe') return Av.etouffe(p, id, main);
  if (G.ph === 'cuisine') { const c = H.cu[id] ||= { m:[], parti:0, lu:0, mere:0 }; if (c.parti) { if (m.a === 'chouette') p.ev('appel', { id }); return; }
    if (m.a === 'musette' && MUSETTE[m.o] && !c.m.includes(m.o) && c.m.length < 3) { c.m.push(m.o); p.sale(); }
    if (m.a === 'lu') { c.lu |= m.v; p.sale(); }
    if (m.a === 'mere') { c.mere = 1; p.sale(); }
    if (m.a === 'sortir') sortir(p, id);
    return; }
  // la musette à son clou, le premier jour ; la dernière nuit, on la reprend, ou elle reste
  if (m.a === 'accroche') { if (G.j === 1 && G.ph === 'travail' && !H.mus?.[id]) { (H.mus ||= {})[id] = 1; p.une('mu1', 'Gaspard', 'Un clou, un lit de sapin. Te voilà chez toi.', .6); p.sale(); } return; }
  if (m.a === 'pellicule') { if (G.ph === 'fin7' && !H.film && !H.fin) { H.film = id; p.ev('pellicule', { qui:id }); p.sale(); } return; } // la boîte de Paulo (jeu/pellicule.js)
  if (m.a === 'decroche') { if (G.ph === 'fin7' && H.mus?.[id] !== 2) { (H.mus ||= {})[id] = 2; if (!H.partis.some(c => c.n === 'Baptiste')) p.une('mu2', 'Baptiste', 'Prends-la. Qu’ils ne trouvent rien à ton nom.', .3); p.sale(); } return; }
  if (m.a === 'page') { if (G.ph !== 'retour' || H.etape !== 'ellipse' || m.i !== pageA(H.te)) return; const v = apresPage(H.te); if (v == null) return; if (!ecrite(H.te)) { H.te = debutPage(m.i) + ECRITE[m.i]; p.sale(); return; } (H.pg ||= {})[id] = m.i; if (p.joueurs().every(j => H.pg[j.id] === m.i)) H.te = v; p.sale(); return; }
  if (G.ph === 'matin') { Arr.act(p, m, id); return; } if (G.ph === 'soir' && Ve.act(p, m, id)) return;
  if (G.j === 1 && m.a === 'saisir' && m.id === 700 && H.lebel >= 1) { const q = o(700); if (q && q.e === 'table' && !main.length) { q.e = 'main'; q.p = id; if (H.lebel < 2) H.lebel = 2; p.sale(); } return; }
  if (G.j === 1 && m.a === 'epaule' && H.lebel === 2) { H.lebel = 3; p.dit('Baptiste', 'La crosse au creux de l’épaule. La joue contre le bois.', .1, { si:'epaule' }); p.sale(); return; }
  if (G.j === 1 && m.a === 'culasse' && H.lebel === 3) { H.lebel = 4; const q = o(700); if (q) Object.assign(q, { e:'table', p:null, x:LEBEL[0], z:LEBEL[1] }); p.dit('Baptiste', 'Lève, tire, pousse, rabats. Voilà, tu as le geste. Repose-le.', .1); p.dit('Baptiste', 'On garde les cartouches pour le jour où il le faudra.', 4); p.dit('Baptiste', 'Et retiens le sifflet. Deux coups courts : à couvert. Un long : on décroche, on part.', 4); p.ev('culasse', { x:P?.[0], z:P?.[1] }); p.sale(); return; }
  if (G.ph === 'soir' && m.a === 'pain' && H.pain === 0 && H.cu[id]?.m.includes('pain')) { H.pain = 1; G.o.push({ id:702, k:'p', e:'table', p:null, x:PAIN[0], z:PAIN[1] }); p.dit('Baptiste', 'On partage le pain. Un bout chacun, et la croûte pour demain.', .6); p.dit('Paulo', 'Ça sent la maison.', 5); p.sale(); return; }
  if (G.ph === 'soir' && m.a === 'ouvre' && main.some(q => q.k === 'L') && H.net === 0) { H.net = 1; p.ev('culasse', { x:P?.[0], z:P?.[1] }); p.sale(); return; }
  if (G.ph === 'soir' && m.a === 'ecouvillon' && main.some(q => q.k === 'L') && H.net === 1) { H.net = 2; Object.assign(main.find(q => q.k === 'L'), { e:'table', p:null, x:LEBEL[0], z:LEBEL[1] }); p.dit('Baptiste', 'Propre. Le canon brille. Maintenant, les cartouches.', 3.6); p.sale(); return; }
  if (G.ph === 'soir' && m.a === 'compte' && H.net === 2) { H.net = 3; p.dit('Baptiste', `${['Aucune', 'Une', 'Deux', 'Trois', 'Quatre', 'Cinq'][H.cart ?? 5]}. Pas une de plus.`, .2); p.sale(); return; }
  if (G.j === 1 && m.a === 'pose' && main.some(q => q.k === 'L')) { const q = main.find(q => q.k === 'L'); Object.assign(q, { e:'table', p:null, x:LEBEL[0], z:LEBEL[1] }); p.sale(); return; }
  if (G.j === 1) return;
  if (m.a === 'saisir') { const q = o(m.id); if (!q || main.length) return;
    if (q.k === 'A' && q.e === 'sol' && !q.ab && pres(P, [q.x, q.z], 2.4)) { q.e = 'main'; q.p = id; q.h = 0; delete q.rg; p.ev('culasse', { x:q.x, z:q.z }); p.sale(); return; }
    if (q.k === 'c' && q.e === 'sol' && pres(P, [q.x, q.z], 2.3)) { G.c.chausse[id] = 1; G.c.tous = p.joueurs().every(j => G.c.chausse[j.id]); p.ev('bois', { x:q.x, z:q.z }); p.une('godillots', 'Marcel', 'Ça, c’est des souliers. Des clous dessous, du cuir épais.', .2); p.une('lace', 'Marcel', 'Lace bien. Un soulier mal lacé, c’est une ampoule.', .6, { a:'joueur' }); if (G.c.tous) { p.une('pointure', 'Paulo', 'Du quarante-trois. Comme l’année.', .9); p.une('allemagne', 'Gaspard', 'Ces souliers devaient partir pour l’Allemagne. Comme vous.', 1.6); if (H.offre && H.offre !== 2) p.une('rendus', 'Marcel', 'Tiens, tes souliers. Ils m’ont porté jusqu’ici.', 2.2); } p.sale(); return; }
    if (q.k === 'g' && q.e === 'sol' && pres(P, [q.x, q.z], 2.2)) { q.e = 'main'; q.p = id; p.sale(); return; }
    if (q.k === 'C' && (q.id !== Q4.NOTRE || q.p === 'Susz')) return; // les deux autres sont à Paulo et Gaspard
    if ((q.k === 'C' || q.k === 'B') && (q.e === 'sol' || q.e === 'attend') && pres(P, [q.x, q.z], 2.4)) { if (q.e === 'sol') { q.e = 'attend'; q.p = id; q.ta = q.tb = 0; if (q.k === 'B' && G.ph === 'fin7') Vi.tete(p); if (p.joueurs().length > 1 && encore(H, 'Baptiste') && !(p.t - p.lourd < 150)) { p.lourd = p.t; p.dit('Baptiste', 'Trop lourd seul : il faut quelqu’un à l’autre bout.', 1.6, { si:'lourd' }); /* si l'ami arrive aussitôt, on ne le dit pas */ } /* pas à chaque essai */ } else if (q.p !== id) { q.e = 'deux'; q.p2 = id; } p.sale(); return; }
    if (q.k === 'S' && q.e === 'sol' && pres(P, [q.x, q.z], 2.2)) { q.e = 'main'; q.p = id; q.h = 0; if (H.sten < 1) H.sten = 1; p.sale(); return; }
    if (q.k === 'P' && (q.e === 'table' || q.e === 'sol') && pres(P, [q.x, q.z], 2.2)) { q.e = 'main'; q.p = id; if (!H.perdu && !Vi.servi(H, 'Paulo') && encore(H, 'Baptiste')) { p.une('couv1', 'Paulo', 'Et les couvertures ?', .3, { v:12, a:'Baptiste' }); p.une('couv2', 'Baptiste', 'On laisse tout. On ne prend que les armes.', .4, { v:14, a:'Paulo' }); } p.sale(); return; } }
  if (m.a === 'lache') { for (const q of main) { if (q.k === 'C' || q.k === 'B') continue; q.e = 'sol'; q.p = null; q.x = P[0]; q.z = P[1]; } for (const q of G.o) if ((q.e === 'attend' && q.p === id) || (q.e === 'deux' && (q.p === id || q.p2 === id))) { q.e = 'sol'; q.p = q.p2 = null; } p.sale(); }
  if (m.a === 'tas' && H.etape === 'feux' && !main.length && pres(P, CLAIRIERE.tas, 2.2) && Q4.reste(H) > 0) { H.tas--; G.o.push({ id:800 + H.tas, k:'g', e:'main', p:id }); p.sale(); }
  if (m.a === 'monte') { const q = main.find(q => q.k === 'g'), i = m.i; if (!q || i === Le.FEU || i === Q4.MARCEL || G.o.some(r => r.k === 'g' && r.e === 'monte' && r.i === i) || !pres(P, CLAIRIERE.feux[i], 2)) return; Object.assign(q, { e:'monte', p:null, i, x:CLAIRIERE.feux[i][0], z:CLAIRIERE.feux[i][1] }); p.ev('bois', { x:q.x, z:q.z }); p.sale(); }
  if (G.ph === 'para' && (Q4.act(p, m, id, P) || Le.act(p, m, P))) return;
  if (m.a === 'soie' && G.ph === 'para') { const s = H.soie[m.i]; if (s && !s.roule && pres(P, [s.x, s.z], 2)) { if (!H.cu[id]?.m.includes('couteau') && (s.n || 0) < NOEUDS) s.n = (s.n || 0) + 1; else { s.roule = 1; p.une('soie1', 'Paulo', 'De la soie, de la vraie. Ma mère en ferait dix chemises.', .4, { a:'joueur' }); p.une('soie2', 'Gaspard', 'On la cache. Au matin, l’avion allemand cherchera du blanc.', .6); } p.sale(); } }
  if (m.a === 'signal' && G.ph === 'para' && H.etape === 'moteur' && H.lampe !== 1 && H.tr == null && !H.tard && (m.s === '-' || m.s === '.') && !(p.t - (p.tFaux ?? -9) < 1 /* il finit sa lettre, il ne sait pas encore qu'elle est fausse */)) {
    // chaque signe est jugé aussitôt ; faux, on reprend la lettre au début. À la troisième faute, l'avion refait un tour, et on l'entend
    const bon = m.s === LETTRE.m[H.code.length]; p.ev('signal', { s:m.s, x:P?.[0], z:P?.[1], qui:id, non:bon ? 0 : 1 }); H.code = bon ? H.code + m.s : '';
    if (H.code === LETTRE.m) { H.lampe = 1; H.ta = 0; p.ev('ailes', { qui:id }); p.dit('Baptiste', `${LETTRE.l}. Il a vu : il bat des ailes.`, .4, { u:1, poli:1.8 }); }
    if (!bon) { p.tFaux = p.t; H.nf = (H.nf || 0) + 1; if (H.nf === 3) { H.faux = 1; repere(p, 'Une mauvaise lettre à la lampe : l’avion a fait un tour de plus'); } /* la première fois en entier, la deuxième en court ; après, l'écran suffit */ if (H.nf < 3) p.dit('Marcel', H.nf < 2 ? `Ce n’est pas la lettre ! Il tourne… Recommence : ${LETTRE.dit}.` : 'Non, pas ça. Long, court, long.', .3, { si:'signal' }); }
    p.sale(); return; }
  if (m.a === 'remplit' && G.ph === 'para' && H.sten >= 3 && (H.remplis || 0) < 3 && pres(P, CACHE, 2.6)) { const g = H.garni ||= {}; g[id] = (g[id] || 0) + POIGNEE; if (g[id] === POIGNEE && !H.remplis && !H.gm && p.joueurs().length === 1 && pres(p.positions('Marcel'), CACHE, 3.2)) { H.gm = 1; p.dit('Marcel', 'J’en remplis un aussi. Trente-deux cartouches, une à une.', .2); }
    if (g[id] >= Sentier.PLEIN) { g[id] = 0; H.remplis = (H.remplis || 0) + 1; if (p.joueurs().length === 1 && H.gm !== 2) { H.gm = 2; H.remplis++; } /* seul, Marcel a rempli le sien */ p.ev('culasse', { x:P[0], z:P[1] }); } p.sale(); }
  if (m.a === 'chargeur' && main.some(q => q.k === 'S') && H.sten === 1) { H.sten = 2; p.ev('culasse', { x:P[0], z:P[1] }); p.sale(); }
  if (m.a === 'arme' && main.some(q => q.k === 'S') && H.sten === 2) { H.sten = 3; Object.assign(main.find(q => q.k === 'S'), { e:'dos', p:null, de:id }); p.ev('culasse', { x:P[0], z:P[1] }); p.dit('Baptiste', 'Elle est armée. Pour la sûreté, la culasse dans l’encoche. Ça part en rafale : garde le doigt léger.', .1); p.dit('Baptiste', 'Un chargeur plein chacun. Après, on roule la soie.', 4.5); p.sale(); }
  // la fin
  if (G.ph === 'fin7') {
    Sentier.act(p, m, id, P);
    if (m.a === 'brule' && main.some(q => q.k === 'P') && pres(P, [L.FEU.x, L.FEU.z], 2.2)) { const q = main.find(q => q.k === 'P'), dx = P[0] - L.FEU.x, dz = P[1] - L.FEU.z, l = Math.hypot(dx, dz) || 1; Object.assign(q, { e:'brule', p:null, x:L.FEU.x + dx / l * .27 + dz / l * .13, z:L.FEU.z + dz / l * .27 - dx / l * .13 }); /* poussés dans les flammes, sous la marmite */ H.papiers = 1; p.ev('flamme', { x:q.x, z:q.z }); if (encore(H, 'Baptiste')) { p.dit('Baptiste', 'Les noms, les adresses : plus rien.', .1); if (G.o.some(o => o.k === 'A') && !Vi.tousServis(H)) p.dit('Baptiste', 'Les Sten, maintenant. Passe-les aux autres. On se retrouve au ruisseau, là-haut.', .3); } p.sale(); }
    if (m.a === 'appelle' && CAMARADES.includes(m.n) && !H.partis.some(c => c.n === m.n)) { const A = main.find(q => q.k === 'A'); if (A) H.don = { id:A.id, de:id, n:m.n, t:.85 }; /* « Donne. », et le paquet passe d'un homme à l'autre */ monte(p, m.n, !A); }
  }
}

// ce qu'on dit au camp à celui qui arrive en route ; au convoi, c'est Marcel (convoi/regles.js)
const ACCUEIL = { travail:['Baptiste', 'Encore un qui monte ! Pose ton sac, il reste à faire avant la nuit.'], soir:['Paulo', 'Un de plus autour du feu. Faites-lui une place.'], retour:['Baptiste', 'Tu arrives juste. Approche-toi du feu.'], para:['Gaspard', 'Ah, te voilà. Cette nuit, il faut des bras.'], fin7:['Baptiste', 'Toi, prends cette Sten ! On vide le camp.'] };
/** Un ami arrive en route, ou revient : la partie avait commencé sans lui, il n'est pas passé par la cuisine. */
export function arrive(p, id) {
  const G = p.G, H = G.h; if (!H) return; if (G.ph !== 'cuisine' && !H.cu[id]) {
    H.cu[id] = { m:[], parti:1, lu:0, mere:1 }; const l = H.etape === 'ellipse' && G.ph === 'retour' ? null : ACCUEIL[G.ph === 'retour' && H.etape === 'feux' ? 'para' : G.ph]; if (l && encore(H, l[0])) p.dit(l[0], l[1], 8.2, { v:8 }); // il l'entend quand son noir se lève
  }
  if (G.ph === 'fin7') Sentier.arrive(p, id);
}
export function part(p, id) { const G = p.G, H = G.h; if (!H) return; if (G.ph === 'fin7') Sentier.part(p, id); if (H.etape === 'souliers' && G.ph === 'retour') G.c.tous = p.joueurs().every(j => j.id === id || G.c.chausse[j.id]); }

/** Le pas de l'hôte pendant ces moments (G.j vaut 9). */
export function pas(p, dt) {
  const G = p.G; if (!G.h) return;
  if (G.ph === 'cuisine') cuisine(p, dt);
  else if (G.ph === 'retour') retourPas(p, dt);
  else if (G.ph === 'para') paraPas(p, dt);
  else if (G.ph === 'fin7') finPas(p, dt);
}
/** Essais : ?saut=cuisine|camp|bois|soir|aube|gel|fumee|convoi|retour|para|fin (bois : au camp, une fois les noms écrits ; aube, gel, fumee : le réveil, selon ce qu'on a voté). */
export function saut(p, x) { const dit = p.dit; let fin = false; p.dit = () => {}; try { fin = saute(p, x, () => { p.dit = dit; }); } finally { p.dit = dit; } return fin; }
function saute(p, x, parle) {
  const G = p.G; if (x === 'cuisine') parle(); debut(p); if (x === 'cuisine') return;
  for (const c of Object.values(G.h.cu)) { c.parti = 1; c.m = ['pain', 'chandail', 'souliers']; }
  if (x === 'camp' || x === 'bois') { parle(); camp(p); if (x === 'bois') Arr.saute(p); return; }
  G.toile = 1; G.clous = [1, 1, 1, 1]; G.coupes = L.COUPES; G.h.lebel = 4; G.h.avion = 1; G.avFait = 1; G.r = Rec.faite(p.joueurs().length);
  if (x === 'soir') { parle(); camp(p); Arr.saute(p); G.r = Rec.faite(p.joueurs().length); for (let i = 0; i < L.N_BILLETS * 2; i++) G.o.push({ id:10 + i, k:'d', e:'pile', p:null, m:0, n:i, ...L.casePile(i) }); return; }
  if (x === 'aube' || x === 'gel' || x === 'fumee') { camp(p); Arr.saute(p); G.r = Rec.faite(p.joueurs().length); for (let i = 0; i < L.N_BILLETS * 2; i++) G.o.push({ id:10 + i, k:'d', e:'pile', p:null, m:0, n:i, ...L.casePile(i) }); if (x === 'gel') { G.r.l = 0; for (const c of Object.values(G.h.cu)) c.m = ['pain', 'couteau', 'photo']; } if (x === 'fumee') G.r.b[1] = 6; G.h.as = G.h.nl = G.h.vo = 1; G.h.net = 3; G.h.pain = 1; G.choix = x === 'gel' ? 'eau' : 'feu'; soirFait(p); parle(); return Rv.debut(p); }
  if (x === 'convoi') { parle(); return versConvoi(p); }
  G.c.butin = 3; G.c.cv = { res:'Réussi', ramene:3, total:5, brule:2, blesses:0 };
  if (x === 'retour') { parle(); return retour(p); }
  retour(p); G.c.tous = true; G.h.etape = 'feux';
  CLAIRIERE.feux.forEach(([fx, fz], i) => G.o.push({ id:820 + i, k:'g', e:'monte', p:null, i, x:fx, z:fz }));
  if (x === 'para') { parle(); return para(p); }
  para(p); Le.saute(G.h); G.h.sten = 3; G.h.remplis = 2; G.h.recup = 3; RANG.forEach(([x, z, h], i) => G.o.push({ id:900 + i, k:'C', gros:1, e:'cache', p:null, x, z, h, r:L.RY_ABRI })); parle(); fin(p);
}
