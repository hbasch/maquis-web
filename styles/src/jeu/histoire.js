// La partie du PRD v3 : sept moments en 35 minutes, de la cuisine à l'appel des noms. Seul l'hôte fait tourner ces règles.
// Les journées du camp et le convoi gardent leurs règles (partie.js, convoi/regles.js) ; ici, ce qui les enchaîne,
// la cuisine, la leçon du Lebel, le retour, le parachutage et l'arrivée des Allemands.
// G.j vaut 9 pendant les moments écrits ici (cuisine, retour, parachutage, fin), 1 au camp, 2 au convoi.
import * as L from './lieux.js';
import { sousToit } from './guide.js';
import * as Convoi from './convoi/regles.js';
import * as Rec from './recolte.js';

export const MUSETTE = { pain:'Le pain', couteau:'Le couteau', photo:'La photo', chandail:'Le chandail', souliers:'Les souliers de rechange' };
export const CUI = { frappe:120, fuite:22, fin:170 }; // on frappe à 2 min ; après, on a 22 s pour sortir sans être vu
export const CLAIRIERE = { feux:[[3.4, 7.6], [3.4, 10.1], [3.4, 12.6], [6.2, 12.6]], tas:[1.2, 5.2], centre:[5, 10] };
export const CACHE = L.abri(-.6, 1.0); // sous la toile de l'abri : là où l'on cache les containers
export const POSTE = [-1.9, 8.6], SORTIE = [2.5, -13.5], PAPIERS = [.10, -.10]; // tenir le sentier ; par où l'on part ; les papiers sont sur la table
export const ARRIVEE_ALL = [-4.6, 22]; // d'où montent les soldats (le bas du sentier)
export const CAMARADES = ['Baptiste', 'Paulo', 'Gaspard'];
export const NOEUDS = 2; // sans couteau, les suspentes de chaque parachute se défont à la main, en deux fois, avant de rouler la soie
export const LETTRE = { l:'K', m:'-.-', dit:'trait, point, trait' }; // la lettre de code de la nuit, à la lampe
export const LEBEL = [.55, -.35]; // le fusil posé sur la table
const AV = { dessus:27, fin:44 };

const pres = (P, q, r) => P && Math.hypot(P[0] - q[0], P[1] - q[1]) < r;
export const neuf = () => ({ mo:'cuisine', t:0, cu:{}, lebel:0, cart:5, feuGarde:0, causes:[], feux:[0, 0, 0, 0], tas:4, paraT:0, ouverts:0, sten:0, soie:[], av:4 * 60, fin:null });
/** Un repérage, avec sa cause (dite au bilan). */
/** Quelqu'un a-t-il pris cet objet dans sa musette ? */
export const aPris = (G, k) => !!G.h && Object.values(G.h.cu || {}).some(c => c.m.includes(k));
/** Un moment commence : on note l'heure (durées au bilan). */
function marque(p, mo) { const H = p.G.h; (H.marques ||= []).push([mo, Date.now()]); }
export function repere(p, cause) { const G = p.G; G.c.rep++; G.h.causes.push(cause); p.sale(); }

// ---------- 1. la cuisine
export function debut(p) {
  const G = p.G; G.j = 9; G.ph = 'cuisine'; G.h = neuf(); G.h.debut = Date.now(); marque(p, 'cuisine'); G.o = [];
  for (const j of p.joueurs()) G.h.cu[j.id] = { m:[], parti:0, lu:0, mere:0 };
  p.sale();
}
function cuisine(p, dt) {
  const G = p.G, H = G.h; H.t += dt;
  for (const j of p.joueurs()) H.cu[j.id] ||= { m:[], parti:0, lu:0, mere:0 };
  if (H.t >= CUI.frappe && !H.frappe) { H.frappe = 1; p.ev('frappe'); p.sale(); }
  const reste = p.joueurs().filter(j => !H.cu[j.id].parti);
  if (H.t >= CUI.fin) for (const j of reste) sortir(p, j.id, true);
  if (!reste.length) { H.tc = (H.tc || 0) + dt; if (H.tc > 1.2) camp(p); }
}
function sortir(p, id, force) {
  const H = p.G.h, c = H.cu[id]; if (!c || c.parti) return; c.parti = 1;
  if (H.frappe && H.t > CUI.frappe + CUI.fuite || force) { c.vu = 1; repere(p, 'Les gendarmes t’ont vu partir par le jardin'); }
  p.ev('sortie', { id }); p.sale();
}
/** On arrive au camp : la journée d'arrivée (règles de partie.js, sans l'averse). */
function camp(p) {
  const G = p.G; G.j = 1; G.ph = 'matin'; G.h.mo = 'camp'; G.h.t = 0; G.o = []; G.r = Rec.neuf(p.joueurs().length);
  for (const [id, c] of Object.entries(G.h.cu)) if (c.m.includes('souliers')) G.h.rechange = (G.h.rechange || 0) + 1;
  p.dits.delete('m1'); p.dits.delete('m2'); p.debut(); marque(p, 'camp');
  if (aPris(G, 'pain')) p.dit('Baptiste', 'Du pain de chez toi ? Garde-le pour ce soir. On le partagera.', 16, { si:'calme' });
  p.sale();
}

// ---------- 2. l'arrivée au camp : l'avion à la place de l'averse, puis la leçon du Lebel
/** Appelé par partie.pas pendant le jour 1. Rend true si la règle d'origine (l'averse) doit être sautée. */
export function jour1(p, dt) {
  const G = p.G, H = G.h, D = G.o.filter(o => o.k === 'd');
  if (G.ph !== 'travail') return;
  H.t += dt; deux(p, dt); // la bille du sapin mort se porte à deux
  // l'avion : quand le bois est coupé, ou au plus tard 5 minutes après l'arrivée
  if (!H.avion && (G.coupes >= L.COUPES && D.length >= 4 || H.t > 300)) { H.avion = 1; G.av = { t:0, vu:null }; G.feu = G.feu || 1; p.ev('sifflet', { n:2, x:L.FEU.x, z:L.FEU.z, qui:'Baptiste' }); p.dit('Baptiste', 'Deux coups courts : à couvert ! L’avion. Étouffez le feu, et collez-vous à un tronc. Plus un geste.', .2); p.dit('Baptiste', 'Il passe tous les jours. Il cherche la fumée, et ce qui bouge.', 5); p.sale(); }
  if (G.av) { const A = G.av; A.t += dt; if (A.t > 8 && G.feu === 1 && !H.cache) { H.cache = 1; G.feu = 2; p.ev('vapeur', { x:L.FEU.x, z:L.FEU.z }); p.dit('Baptiste', 'Je l’étouffe. La prochaine fois, c’est à vous.', .1); p.sale(); }
    if (A.t >= AV.fin) { G.av = null; G.avFait = 1; if (G.feu === 2) G.feu = 1; p.dit('Baptiste', 'Il est passé. Il n’a rien vu : cette fois, je vous ai couverts.', .3); lebel(p); p.sale(); } }
}
function lebel(p) {
  const G = p.G; G.h.lebel = 1; G.o.push({ id:700, k:'L', e:'table', p:null, x:LEBEL[0], z:LEBEL[1] });
  p.dit('Baptiste', 'Venez voir. Le fusil du camp : un Lebel de l’autre guerre, et cinq cartouches. Pas une de plus.', 2.5);
  p.dit('Baptiste', 'Prends-le sur la table. Clic droit pour épauler, clic gauche pour la culasse. On ne tire pas : un coup s’entend jusqu’à la vallée.', 5);
}
/** La leçon est-elle faite ? Le soir n'arrive qu'après. */
export const pretSoir = G => !G.h || G.h.lebel >= 4;

// ---------- 3. le soir au feu : nettoyer le Lebel et compter les cartouches avant le vote
export function soir(p, dt) {
  const G = p.G, H = G.h; if (H.net == null) { H.net = 0; if (!G.o.some(o => o.k === 'L')) G.o.push({ id:700, k:'L', e:'table', p:null, x:LEBEL[0], z:LEBEL[1] }); p.dit('Baptiste', 'Avant de voter, le Lebel. Il a pris l’humidité : on le nettoie, et on compte les cartouches.', 2); p.sale(); }
  H.ts = (H.ts || 0) + dt; if (H.net < 3 && !H.netPasse && H.ts > 100) { H.netPasse = 1; p.dit('Baptiste', 'Tant pis pour le fusil. On vote.', 0); p.sale(); }
}
/** Le vote n'apparaît qu'une fois le fusil nettoyé (ou laissé). */
export const voteOuvert = G => !G.h || G.h.net == null || G.h.net >= 3 || !!G.h.netPasse;
/** Le soir est-il fini ? On ne part au convoi qu'une fois le fusil nettoyé, ou au bout d'une minute. */
export const soirFini = G => voteOuvert(G);

/** Le soir du jour 1 a voté : le feu gardé se paie, puis on part au convoi avant le jour. */
export function soirFait(p) {
  const G = p.G; if (G.choix === 'feu') { G.h.feuGarde = 1; if (!G.r) repere(p, 'Le feu gardé la nuit : la fumée au petit matin'); else if (Rec.fume(G)) repere(p, 'Du bois trempé dans le feu : la fumée au petit matin'); }
  // ce qu'on a rapporté décide de la nuit : assez de bois sec, ou de vrais lits sous une toile fermée, ou un chandail
  G.h.chaud = G.choix === 'feu' && Rec.assez(G) || Rec.lits(G) || aPris(G, 'chandail'); if (G.r) G.h.nuit = Rec.compte(G);
}
export function versConvoi(p) {
  const G = p.G; G.j = 2; G.h.mo = 'convoi'; Convoi.debut(p); marque(p, 'convoi');
  // la nuit d'avant revient : sans feu ni chandail, on a les mains gourdes et on marche moins vite
  G.h.chaud ??= aPris(G, 'chandail'); G.c.mult = G.h.chaud ? 1 : .85;
  if (!G.h.chaud) p.dit('Marcel', 'Je ne sens plus mes doigts. Personne n’a pris de chandail ?', 9); else if (G.choix !== 'feu' && aPris(G, 'chandail')) p.dit('Marcel', 'Sans feu, heureusement qu’il y avait ton chandail. On se l’est passé toute la nuit.', 9);
  p.dit('Baptiste', 'À l’aube, un camion de chaussures passe sur la route forestière. On y sera avant lui.', 2);
}

// ---------- 5. le retour : les godillots, puis l'ellipse et les quatre feux
export function retour(p) {
  const G = p.G, H = G.h; G.j = 9; G.ph = 'retour'; H.mo = 'retour'; H.t = 0; H.etape = 'souliers'; G.o = []; G.cv = null; G.av = null; G.feu = 1; marque(p, 'retour');
  G.c.mult = G.c.butin > 0 ? 1.12 : 1; // les godillots : on marche plus vite jusqu'à la fin
  const n = Math.max(0, G.c.butin); G.c.chausse = {}; G.c.tous = false;
  H.t0 = Math.random(); if (n > 0) L.CAISSES.slice(0, Math.min(3, n)).forEach(([x, z], i) => G.o.push({ id:300 + i, k:'c', e:'sol', p:null, x, z, r:.4 + i * .9 }));
  else H.etape = 'ellipse';
  p.dit('Baptiste', n > 0 ? `${n} caisse${n > 1 ? 's' : ''} de godillots. Venez au feu, il y en a pour chacun.` : 'Pas une paire. On fera avec nos semelles de carton.', 2.5);
  p.sale();
}
function retourPas(p, dt) {
  const G = p.G, H = G.h; H.t += dt;
  if (H.etape === 'souliers' && (G.c.tous || H.t > 45)) { H.etape = 'ellipse'; H.te = 0; H.t0 = Math.random(); p.sale(); }
  if (H.etape === 'ellipse') { H.te = (H.te || 0) + dt; if (H.te > 19) { H.etape = 'feux'; H.tas = 4; G.feu = 1;
    p.dit('Baptiste', 'Quatre feux dans la clairière, en L, comme sur le croquis. Le bois est au bord du camp. On ne les allume qu’au bruit du moteur.', 1);
    p.sale(); } }
  if (H.etape === 'feux' && G.o.filter(o => o.k === 'g' && o.e === 'monte').length >= 4) { H.te2 = (H.te2 || 0) + dt; if (H.te2 > 2) para(p); }
  if (H.etape === 'feux') marcelPorte(p, dt);
}
/** Seul, Marcel monte les feux avec le joueur : il en porte un de temps en temps. */
function marcelPorte(p, dt) {
  const G = p.G, H = G.h; if (p.joueurs().length > 1) return; H.mp = (H.mp || 0) + dt; if (H.mp < 26) return; H.mp = 0;
  const i = CLAIRIERE.feux.findIndex((_, i) => !G.o.some(o => o.k === 'g' && o.i === i)); if (i < 0) return;
  G.o.push({ id:820 + i, k:'g', e:'monte', p:null, i, x:CLAIRIERE.feux[i][0], z:CLAIRIERE.feux[i][1] }); p.dit('Marcel', 'Celui-là, je l’ai monté.', .2); p.sale();
}

// ---------- 6. le parachutage
function para(p) {
  const G = p.G, H = G.h; G.ph = 'para'; H.mo = 'para'; H.t = 0; H.etape = 'attente'; H.feux = [0, 0, 0, 0]; H.remplis = 0; H.code = ''; H.lampe = 0; H.faux = 0; G.o = G.o.filter(o => o.k === 'g' && o.e === 'monte'); marque(p, 'para'); p.sale();
  p.dit('Marcel', 'La nuit. On attend. Écoutez.', 3);
  p.dit('Baptiste', `Au moteur, les feux, et la lettre à la lampe : ${LETTRE.l}, ${LETTRE.dit}. Clic gauche tenu pour un trait, bref pour un point.`, 7);
}
function paraPas(p, dt) {
  const G = p.G, H = G.h; H.t += dt;
  if (H.etape === 'attente' && H.t > 16) { H.etape = 'moteur'; H.tm = 0; p.ev('moteurAllie'); p.dit('Baptiste', 'Un moteur… Ce n’est pas le leur. Allumez les feux !', .3); p.sale(); }
  if (H.etape === 'moteur') { H.tm += dt;
    // seul, Marcel allume les feux pendant que le joueur fait la lettre
    if (p.joueurs().length === 1) { H.mf = (H.mf || 0) + dt; if (H.mf > 6) { H.mf = 0; const i = H.feux.findIndex(f => !f); if (i >= 0) { H.feux[i] = 1; p.ev('allume', { x:CLAIRIERE.feux[i][0], z:CLAIRIERE.feux[i][1], i }); if (!H.mfDit) { H.mfDit = 1; p.dit('Marcel', 'Je m’occupe des feux. Toi, la lampe !', 0); } p.sale(); } } }
    if (H.feux.every(Boolean) && H.lampe === 1 || H.tm > 45) { if (!H.feux.every(Boolean) || H.lampe !== 1) { repere(p, H.lampe !== 1 ? 'Pas de lettre à la lampe : l’avion a dû repasser' : 'Les feux allumés trop tard : l’avion a dû repasser'); p.dit('Marcel', 'Trop tard, il n’a pas eu le signal. Il fait un tour de plus… on l’entend jusqu’à la vallée.', .2); }
      H.etape = 'largage'; H.tl = 0; p.ev('largage'); p.dit('Baptiste', 'Les voilà ! Trois containers. À deux par container : ils pèsent le poids d’un homme et demi.', 2);
      [[4.6, 9.2], [6.6, 11.0], [2.2, 11.6]].forEach(([x, z], i) => { G.o.push({ id:900 + i, k:'C', gros:1, e:'tombe', p:null, x, z, r:.3 + i, tt:3 + i * 1.3 }); H.soie.push({ x:x + .9, z:z - .4, roule:0 }); });
      p.sale(); } }
  for (const o of G.o) if (o.e === 'tombe') { o.tt -= dt; if (o.tt <= 0) { o.e = 'sol'; p.ev('pose', { x:o.x, z:o.z }); p.sale(); } }
  deux(p, dt);
  if (H.etape === 'largage') { H.tl += dt;
    const caches = G.o.filter(o => o.k === 'C' && o.e === 'cache').length;
    if (caches >= 1 && !H.sten) { H.sten = 1; G.o.push({ id:950, k:'S', e:'sol', p:null, x:CACHE[0] + .8, z:CACHE[1] - .8 }); p.dit('Baptiste', 'Ouvrez-le. Des Sten ! Prends-en une : clic droit pour engager le chargeur, clic gauche pour armer.', .6); p.sale(); }
    const fini = caches >= 3 && H.feux.every(f => !f) && H.soie.every(s => s.roule) && H.sten >= 3;
    if (fini || H.tl > 210) { if (!fini) { if (H.feux.some(Boolean)) repere(p, 'Des feux laissés allumés jusqu’au jour'); if (H.soie.some(s => !s.roule)) repere(p, 'La soie d’un parachute laissée dans la clairière'); }
      H.recup = caches; fin(p); } }
}

// ---------- 7. l'arrivée des Allemands
function fin(p) {
  const G = p.G, H = G.h; G.ph = 'fin7'; H.mo = 'fin'; H.t = 0; G.feu = 0;
  const av = Math.max(60, 240 - 60 * G.c.rep); H.av = av; H.gagne = 0; H.pas = 0; H.tirs = 0;
  H.partis = []; H.pris = []; H.papiers = 0; H.chargeurs = H.sten >= 3 ? 1 + Math.max(1, Math.min(3, H.remplis || 0)) : 1; H.ej = 0; marque(p, 'fin'); H.balles = 18; H.cart = H.cart ?? 5;
  G.o = G.o.filter(o => o.k === 'C' && o.e === 'cache'); G.o.push({ id:980, k:'P', e:'table', p:null, x:PAPIERS[0], z:PAPIERS[1] }, { id:990, k:'B', gros:1, e:'sol', p:null, x:L.abri(1.2, 1.95)[0], z:L.abri(1.2, 1.95)[1], r:L.RY_ABRI + Math.PI / 2 });
  H.postes = {}; const J = p.joueurs(); if (J.length === 1) H.postes.Marcel = 'sentier';
  p.dit('Baptiste', 'Des moteurs dans la vallée. Ils ont vu les feux. Ils montent.', .5);
  if (aPris(G, 'photo')) p.dit('Baptiste', 'Ta photo aussi, avec les papiers. Il y a l’adresse au dos.', 9);
  p.dit('Baptiste', J.length > 1 ? 'L’un tient le sentier avec la Sten. L’autre brûle les papiers et fait partir les camarades. Le blessé partira le dernier, à deux.' : 'Marcel tient le sentier. Toi : les papiers au feu, et fais partir les camarades. Le blessé, on le portera à deux. Puis un long coup de sifflet, et Marcel décroche.', 3.5);
  p.sale();
}
function finPas(p, dt) {
  const G = p.G, H = G.h; H.t += dt; if (H.fin) { H.tf = (H.tf || 0) + dt; return; }
  // la progression des soldats : de 0 (au bas du sentier) à 1 (dans le camp)
  const plaque = H.plaque > 0; if (plaque) H.plaque -= dt; else H.pas += dt / H.av;
  const tenu = Object.entries(H.postes).some(([id, r]) => r === 'sentier' && (id === 'Marcel' || pres(p.positions(id), POSTE, 2.2)));
  if (!tenu) H.pas += dt / H.av * .6; // personne au sentier : ils montent plus vite
  if (H.postes.Marcel === 'sentier' && !plaque && H.balles > 0) { H.mt = (H.mt || 0) + dt; if (H.mt > 9) { H.mt = 0; tir(p, 'Marcel'); } }
  // les camarades appelés partent par le haut, l'un après l'autre
  for (const c of H.partis) if (c.t != null) { c.t -= dt; if (c.t <= 0) { c.t = null; c.ok = 1; p.sale(); } }
  const B = G.o.find(o => o.k === 'B'); deux(p, dt);
  if (B && B.e === 'deux' && pres([B.x, B.z], SORTIE, 2.5)) { B.e = 'parti'; H.blesse = 1; p.sale(); }
  const tous = H.partis.filter(c => c.ok).length >= CAMARADES.length && H.papiers && H.blesse;
  // tout est fait : on attend le long coup de sifflet du décrochage (sinon, les soldats arrivent)
  if (tous && !H.pret) { H.pret = 1; p.dit('Baptiste', p.joueurs().length > 1 ? 'Tout le monde est en route. Un long coup de sifflet, et ceux du sentier décrochent.' : 'Tout le monde est en route. Va couvrir Marcel au sentier, et siffle : il décroche derrière toi.', .3); p.sale(); }
  if (tous && H.decroche || H.pas >= 1) terminer(p, tous);
  if (H.pas > .45 && !H.dit45) { H.dit45 = 1; p.dit('Baptiste', 'Ils sont à mi-pente. Faites vite.', 0); }
  if (H.pas > .8 && !H.dit80) { H.dit80 = 1; p.dit('Marcel', 'Je les vois entre les arbres ! Il faut partir, maintenant !', 0); }
  p.tk = (p.tk || 0) + dt; if (p.tk > .5) { p.tk = 0; p.sale(); }
}
function tir(p, id) {
  const H = p.G.h; if (H.balles <= 0) { if (H.chargeurs > 1 && id === 'Marcel') { H.chargeurs--; H.balles = 18; H.ej = 0; } return; }
  if (id !== 'Marcel') { H.nr = (H.nr || 0) + 1; if (H.nr % 4 === 3) { H.enr = 1; p.ev('culasse', { x:POSTE[0], z:POSTE[1] }); p.dit('Marcel', 'Enrayée ! Tape sous le chargeur, et réarme.', 0); p.sale(); return; } }
  H.balles -= 3; H.tirs++; H.plaque = Math.max(H.plaque || 0, 0) + 8; p.ev('rafale', { x:POSTE[0], z:POSTE[1], id }); p.sale();
}
function terminer(p, tous) {
  const G = p.G, H = G.h; if (H.fin) return; const J = p.joueurs();
  const partis = H.partis.filter(c => c.ok).map(c => c.n), pris = CAMARADES.filter(n => !partis.includes(n));
  const M = (H.marques || []).map(([mo, t], i, a) => [mo, Math.round(((a[i + 1]?.[1] ?? Date.now()) - t) / 1000)]);
  H.fin = { net:H.net ?? 3, duree:Math.round((Date.now() - (H.debut || Date.now())) / 1000), moments:M, musette:[...new Set(Object.values(H.cu).flatMap(c => c.m))], photo:aPris(G, 'photo'), chaud:!!H.chaud, nuit:H.nuit || null, remplis:H.remplis || 0, sif:!!H.decroche, tous, partis, pris, blesse:!!H.blesse, papiers:!!H.papiers, joueurs:J.map(j => j.name), avance:H.av, causes:H.causes.slice(), recup:H.recup || 0, rechange:H.rechange || 0, butin:G.c.butin, cart:H.cart };
  G.ph = 'noms'; H.mo = 'noms'; p.dit('Baptiste', tous ? 'Tout le monde est parti. On ne se retourne pas.' : 'Ils sont dans le camp. Ceux qui restent, on ne peut plus rien pour eux.', .2); p.sale();
}

// ---------- porter à deux (bille, containers, blessé) : seul, un homme du camp prend l'autre bout ; à la fin Marcel tient le sentier, c'est donc Boby
export const aide = (G, o) => o.k === 'B' ? 'Boby' : 'Marcel';
function deux(p, dt) {
  const G = p.G, solo = p.joueurs().length === 1;
  for (const o of G.o) {
    if (o.e === 'attend' && (o.gros || o.k === 'T') && !pres(p.positions(o.p), [o.x, o.z], 2.9)) { o.e = 'sol'; o.p = null; p.sale(); } // on s'est éloigné : elle retombe
    if (o.e === 'attend' && solo) { const q = aide(G, o), M = p.positions(q); o.ta = (o.ta || 0) + dt; if (o.ta > 1.2 && (!M || pres(M, [o.x, o.z], 2.1)) || o.ta > 11) { o.e = 'deux'; o.p2 = q; if (q === 'Marcel') p.dit('Marcel', 'Je prends l’autre bout.', 0); p.sale(); } }
    if (o.e === 'deux') { const a = p.positions(o.p), b = p.positions(o.p2); if (!a) { o.e = 'sol'; o.p = o.p2 = null; p.sale(); continue; } const m = b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : [a[0] - Math.sin(a[2]) * .7, a[1] - Math.cos(a[2]) * .7]; o.x = m[0]; o.z = m[1];
      if (o.k === 'C' && pres(m, CACHE, 2.2)) { o.e = 'cache'; o.p = o.p2 = null; p.ev('pose', { x:o.x, z:o.z }); p.dit('Baptiste', ['Un. Sous la toile.', 'Deux.', 'Trois. Tout est là.'][G.o.filter(q => q.k === 'C' && q.e === 'cache').length - 1] || '', .2); p.sale(); } }
  }
}

// ---------- les actions des joueurs pendant ces moments
export function act(p, m, id, main, P) {
  const G = p.G, H = G.h, o = i => G.o.find(q => q.id === i); if (!H) return;
  if (m.a === 'siffle') { p.ev('sifflet', { n:m.n || 1, x:P?.[0], z:P?.[1], qui:id });
    if (G.ph === 'fin7' && (m.n || 1) === 1 && H.pret && (p.joueurs().length > 1 || pres(P, POSTE, 3))) { H.decroche = 1; p.sale(); }
    else if (G.ph === 'fin7' && (m.n || 1) === 1 && H.pret) p.dit('Marcel', 'Pas encore ! Viens me couvrir au sentier, d’abord.', 0);
    return; }
  if (G.ph === 'cuisine') { const c = H.cu[id] ||= { m:[], parti:0, lu:0, mere:0 }; if (c.parti) return;
    if (m.a === 'musette' && MUSETTE[m.o] && !c.m.includes(m.o) && c.m.length < 3) { c.m.push(m.o); p.sale(); }
    if (m.a === 'lu') { c.lu |= m.v; p.sale(); }
    if (m.a === 'mere') { c.mere = 1; p.sale(); }
    if (m.a === 'sortir') sortir(p, id);
    return; }
  if (G.j === 1 && m.a === 'saisir' && m.id === 700 && H.lebel >= 1) { const q = o(700); if (q && q.e === 'table' && !main.length) { q.e = 'main'; q.p = id; if (H.lebel < 2) H.lebel = 2; p.sale(); } return; }
  if (G.j === 1 && m.a === 'epaule' && H.lebel === 2) { H.lebel = 3; p.dit('Baptiste', 'La crosse au creux de l’épaule. La joue contre le bois.', .1); p.sale(); return; }
  if (G.j === 1 && m.a === 'culasse' && H.lebel === 3) { H.lebel = 4; const q = o(700); if (q) Object.assign(q, { e:'table', p:null, x:LEBEL[0], z:LEBEL[1] }); p.dit('Baptiste', 'Lève, tire, pousse, rabats. Voilà. Maintenant tu sais le charger. Repose-le.', .1); p.dit('Baptiste', 'On garde les cartouches pour le jour où il le faudra.', 4); p.dit('Baptiste', 'Et retiens le sifflet. Deux coups courts : à couvert. Un long : on décroche, on part. Touche T, ou Maj et T pour deux courts.', 4); p.ev('culasse', { x:P?.[0], z:P?.[1] }); p.sale(); return; }
  if (G.ph === 'soir' && m.a === 'ouvre' && main.some(q => q.k === 'L') && H.net === 0) { H.net = 1; p.ev('culasse', { x:P?.[0], z:P?.[1] }); p.sale(); return; }
  if (G.ph === 'soir' && m.a === 'ecouvillon' && main.some(q => q.k === 'L') && H.net === 1) { H.net = 2; Object.assign(main.find(q => q.k === 'L'), { e:'table', p:null, x:LEBEL[0], z:LEBEL[1] }); p.dit('Baptiste', 'Propre. Le canon brille. Maintenant, les cartouches.', .2); p.sale(); return; }
  if (G.ph === 'soir' && m.a === 'compte' && H.net === 2) { H.net = 3; p.dit('Baptiste', `${['Aucune', 'Une', 'Deux', 'Trois', 'Quatre', 'Cinq'][H.cart ?? 5]}. Pas une de plus.`, .2); p.sale(); return; }
  if (G.j === 1 && m.a === 'pose' && main.some(q => q.k === 'L')) { const q = main.find(q => q.k === 'L'); Object.assign(q, { e:'table', p:null, x:LEBEL[0], z:LEBEL[1] }); p.sale(); return; }
  if (G.j === 1) return;
  if (m.a === 'saisir') { const q = o(m.id); if (!q || main.length) return;
    if (q.k === 'c' && q.e === 'sol' && pres(P, [q.x, q.z], 2.3)) { G.c.chausse[id] = 1; G.c.tous = p.joueurs().every(j => G.c.chausse[j.id]); p.ev('bois', { x:q.x, z:q.z }); p.dit('Marcel', 'Ça, c’est des souliers. Des clous dessous, du cuir épais.', .2); p.sale(); return; }
    if (q.k === 'g' && q.e === 'tas' && pres(P, [q.x, q.z], 2.2)) { q.e = 'main'; q.p = id; p.sale(); return; }
    if ((q.k === 'C' || q.k === 'B') && (q.e === 'sol' || q.e === 'attend') && pres(P, [q.x, q.z], 2.4)) { if (q.e === 'sol') { q.e = 'attend'; q.p = id; q.ta = 0; if (p.joueurs().length > 1) p.dit('Baptiste', 'Trop lourd seul : il faut quelqu’un à l’autre bout.', 0); } else if (q.p !== id) { q.e = 'deux'; q.p2 = id; } p.sale(); return; }
    if (q.k === 'S' && q.e === 'sol' && pres(P, [q.x, q.z], 2.2)) { q.e = 'main'; q.p = id; if (H.sten < 1) H.sten = 1; p.sale(); return; }
    if (q.k === 'P' && q.e === 'table' && pres(P, [q.x, q.z], 2.2)) { q.e = 'main'; q.p = id; p.sale(); return; } }
  if (m.a === 'lache') { for (const q of main) { if (q.k === 'C' || q.k === 'B') continue; q.e = 'sol'; q.p = null; q.x = P[0]; q.z = P[1]; } for (const q of G.o) if ((q.e === 'attend' && q.p === id) || (q.e === 'deux' && (q.p === id || q.p2 === id))) { q.e = 'sol'; q.p = q.p2 = null; } p.sale(); }
  if (m.a === 'tas' && H.etape === 'feux' && !main.length && pres(P, CLAIRIERE.tas, 2.2) && H.tas > 0) { H.tas--; G.o.push({ id:800 + H.tas, k:'g', e:'main', p:id }); p.sale(); }
  if (m.a === 'monte') { const q = main.find(q => q.k === 'g'), i = m.i; if (!q || G.o.some(r => r.k === 'g' && r.e === 'monte' && r.i === i) || !pres(P, CLAIRIERE.feux[i], 2)) return; Object.assign(q, { e:'monte', p:null, i, x:CLAIRIERE.feux[i][0], z:CLAIRIERE.feux[i][1] }); p.ev('bois', { x:q.x, z:q.z }); p.sale(); }
  if (m.a === 'allume' && G.ph === 'para' && H.etape !== 'attente' && pres(P, CLAIRIERE.feux[m.i], 2)) { H.feux[m.i] = H.etape === 'largage' ? 0 : 1; p.ev(H.feux[m.i] ? 'allume' : 'vapeur', { x:CLAIRIERE.feux[m.i][0], z:CLAIRIERE.feux[m.i][1], i:m.i }); p.sale(); }
  if (m.a === 'soie' && G.ph === 'para') { const s = H.soie[m.i]; if (s && !s.roule && pres(P, [s.x, s.z], 2)) { if (!H.cu[id]?.m.includes('couteau') && (s.n || 0) < NOEUDS) s.n = (s.n || 0) + 1; else s.roule = 1; p.sale(); } }
  if (m.a === 'signal' && G.ph === 'para' && H.etape === 'moteur' && H.lampe !== 1 && (m.s === '-' || m.s === '.')) { H.code += m.s; p.ev('signal', { s:m.s, x:P?.[0], z:P?.[1], qui:id });
    if (H.code.length >= LETTRE.m.length) { if (H.code === LETTRE.m) { H.lampe = 1; p.dit('Baptiste', `${LETTRE.l}. Il a vu : il bat des ailes.`, .4); } else { if (!H.faux) { H.faux = 1; repere(p, 'Une mauvaise lettre à la lampe : l’avion a fait un tour de plus'); } p.dit('Marcel', `Ce n’est pas la lettre ! Il tourne… Recommence : ${LETTRE.dit}.`, .3); } H.code = ''; }
    p.sale(); return; }
  if (m.a === 'remplit' && G.ph === 'para' && H.sten >= 3 && (H.remplis || 0) < 3 && pres(P, CACHE, 2.6)) { H.remplis = (H.remplis || 0) + 1; p.ev('culasse', { x:P[0], z:P[1] }); if (H.remplis === 1 && p.joueurs().length === 1) { H.remplis++; p.dit('Marcel', 'J’en remplis un aussi. Trente-deux cartouches, une à une.', .2); } p.sale(); }
  if (m.a === 'chargeur' && main.some(q => q.k === 'S') && H.sten === 1) { H.sten = 2; p.ev('culasse', { x:P[0], z:P[1] }); p.sale(); }
  if (m.a === 'arme' && main.some(q => q.k === 'S') && H.sten === 2) { H.sten = 3; Object.assign(main.find(q => q.k === 'S'), { e:'dos', p:null, de:id }); p.ev('culasse', { x:P[0], z:P[1] }); p.dit('Baptiste', 'Elle est armée. Le cran de sûreté : la culasse dans l’encoche. Ça tire par rafales, garde le doigt court.', .1); p.dit('Baptiste', 'On n’a le temps de remplir que deux chargeurs chacun. Puis on éteint tout, et on roule la soie.', 4.5); p.sale(); }
  // la fin
  if (G.ph === 'fin7') {
    if (m.a === 'poste') { H.postes[id] = H.postes[id] === 'sentier' ? 'camp' : 'sentier'; p.sale(); }
    if (m.a === 'tir' && H.postes[id] === 'sentier' && pres(P, POSTE, 2.4) && !H.enr) tir(p, id);
    // désenrayer en deux temps : clic droit tape sous le chargeur, clic gauche réarme
    if (m.a === 'tape' && H.enr === 1) { H.enr = 2; p.ev('culasse', { x:P[0], z:P[1] }); p.sale(); }
    if (m.a === 'rearme' && H.enr === 2) { H.enr = 0; p.ev('culasse', { x:P[0], z:P[1] }); p.sale(); }
    // recharger en deux temps : R retire le chargeur vide, clic droit engage le plein
    if (m.a === 'recharge' && !H.ej && H.chargeurs > 1 && H.balles < 18) { H.ej = 1; H.balles = 0; p.ev('culasse', { x:P[0], z:P[1] }); p.sale(); }
    if (m.a === 'engage' && H.ej) { H.ej = 0; H.chargeurs--; H.balles = 18; p.ev('culasse', { x:P[0], z:P[1] }); p.sale(); }
    if (m.a === 'brule' && main.some(q => q.k === 'P') && pres(P, [L.FEU.x, L.FEU.z], 2.2)) { const q = main.find(q => q.k === 'P'); G.o.splice(G.o.indexOf(q), 1); H.papiers = 1; p.ev('flamme', { x:L.FEU.x, z:L.FEU.z }); p.dit('Baptiste', 'Les noms, les adresses : plus rien.', .1); p.sale(); }
    if (m.a === 'appelle' && CAMARADES.includes(m.n) && !H.partis.some(c => c.n === m.n)) { H.partis.push({ n:m.n, t:30 }); p.dit(m.n, m.n === 'Baptiste' ? 'Je passe devant. Suivez le ruisseau.' : 'J’y vais. On se retrouve en haut.', .1); p.sale(); }
  }
}

/** Le pas de l'hôte pendant ces moments (G.j vaut 9). */
export function pas(p, dt) {
  const G = p.G; if (!G.h) return;
  if (G.ph === 'cuisine') cuisine(p, dt);
  else if (G.ph === 'retour') retourPas(p, dt);
  else if (G.ph === 'para') paraPas(p, dt);
  else if (G.ph === 'fin7') finPas(p, dt);
}
/** Essais : ?saut=cuisine|camp|soir|convoi|retour|para|fin. */
export function saut(p, x) {
  const G = p.G; debut(p); if (x === 'cuisine') return;
  for (const c of Object.values(G.h.cu)) { c.parti = 1; c.m = ['pain', 'chandail', 'souliers']; }
  if (x === 'camp') return camp(p);
  G.toile = 1; G.clous = [1, 1, 1, 1]; G.coupes = L.COUPES; G.h.lebel = 4; G.h.avion = 1; G.avFait = 1; G.r = Rec.faite(p.joueurs().length);
  if (x === 'soir') { camp(p); G.r = Rec.faite(p.joueurs().length); G.ph = 'travail'; for (let i = 0; i < L.N_BILLETS * 2; i++) G.o.push({ id:10 + i, k:'d', e:'pile', p:null, m:0, n:i, ...L.casePile(i) }); return; }
  if (x === 'convoi') return versConvoi(p);
  G.c.butin = 3; G.c.cv = { res:'Réussi', ramene:3, total:5, brule:2, blesses:0 };
  if (x === 'retour') return retour(p);
  retour(p); G.c.tous = true; G.h.etape = 'feux';
  CLAIRIERE.feux.forEach(([fx, fz], i) => G.o.push({ id:820 + i, k:'g', e:'monte', p:null, i, x:fx, z:fz }));
  if (x === 'para') return para(p);
  G.h.sten = 3; para(p); fin(p);
}
