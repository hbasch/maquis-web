// Léon, boulanger à Romans, monté au camp en juillet. Il prépare un des quatre feux, il parle de son four en attendant l'avion ; puis le troisième
// parachute ne s'ouvre pas, et le container lui casse la jambe. On le dégage, on le porte au camp à deux, et la nuit reprend. C'est lui que l'on
// emporte à la fin. Seul l'hôte fait tourner ces règles. L'accident est inventé (dit au bilan) ; des containers de plus de cent kilos tombés presque
// au milieu des hommes qui attendaient, eux, sont vrais.
// H.le : rien, il va bien ; 1, le container tombe ; 2, sa jambe est dessous ; 3, on l'a dégagé, on fait un brancard ; 4, à porter au camp ; 5, il est couché près du feu, le travail reprend. H.lt : depuis quand.
import * as L from './lieux.js'; import * as Q4 from './quatre_feux.js';

export const FEU = 3; // le feu de la clairière dont il se charge
export const AU_FEU = [5.62, 12.24], ATTEND = [2.42, 12.12]; // où il prépare son feu ; où il attend, à portée de celui du coin
/** Le container qui tombe comme une pierre : où, dans quel sens, et combien de secondes on le voit tomber. BOUT : le côté où sa jambe est prise. */
export const CHUTE = { x:1.68, z:11.39, r:-1.476, t:3.0 }, BOUT = [1.62, 10.62];
export const TOMBE = [1.05, 10.60, 1.02]; // où il est par terre, tourné vers sa jambe, qui passe dessous
const CALE = -.10, ECARTE = { x:1.95, z:11.36, r:-1.476 }; // le bout qui porte sur la jambe reste un peu levé ; où on le repousse
export const POSE = { x:.35, z:9.60, r:-Math.PI / 2 }; // le brancard, une fois fait : la tête vers le bas de la clairière, les pieds vers le camp
export const PRES = 1.7; // assez près de la table pour le poser : le milieu du brancard est à 1,36 m de celui qui arrive au repère, il ne doit pas avoir à le dépasser
const FILM = 7.7, SEUL = 45, LONG = 75; // le premier plan de l'avion ; au bout de combien Marcel le dégage, et les autres le portent
export const LEVE = 2.5; // le temps de voir le container se lever et Paulo tirer Léon de dessous

const seul = p => p.joueurs().length < 2, monte = G => G.o.filter(o => o.k === 'g' && o.e === 'monte');
/** Il prépare son feu, au pas de quelqu'un qui en a allumé toute sa vie. feux : les places de la clairière. */
export function feu(p, dt, feux) {
  const G = p.G, H = G.h; if (monte(G).some(o => o.i === FEU)) return; H.lf = (H.lf || 0) + dt; if (H.lf < 13) return;
  G.o.push({ id:820 + FEU, k:'g', e:'monte', p:null, i:FEU, x:feux[FEU][0], z:feux[FEU][1] }); p.ev('bois', { x:feux[FEU][0], z:feux[FEU][1] }); p.dit('Léon', 'Quatre feux. Au fournil, moi, j’en allumais un par nuit.', .4, { si:'calme' }); p.sale();
}

// ---------- en attendant l'avion : une phrase ne part que quand la précédente est finie
const dit = (q, s, x = .8, a) => (p, H) => H.lw > .3 && p.silence() > x && (p.dit(q, s, 0, a && { a }), true); // a : à qui il parle (jeu.js, interlocuteur)
const ATTENTE = [
  (p, H) => H.lw > 3.2 && (p.dit('Marcel', 'La nuit. On attend. Écoutez.'), true),
  // un chevreuil dérangé aboie comme un chien, et tout le monde se fige (foret_vue.js)
  (p, H) => H.lw > .3 && p.silence() > 1.2 && (p.ev('aboie'), true), (p, H) => H.lw > 2.3 && (p.dit('Paulo', 'Un chien… Ils montent avec des chiens ?', 0, { a:'Gaspard' }), true), dit('Gaspard', 'Non, un chevreuil. On l’a réveillé, il râle.', .5, 'Paulo'),
  // Baptiste vient mettre la lampe dans la main de celui qui fera la lettre
  (p, H) => H.lw > .3 && p.silence() > 1.0 && Q4.tend(p), (p, H) => (Q4.devant(p) || H.lw > 7) && (p.dit('Baptiste', Q4.LAMPE, 0, { a:'hôte' }), true), (p, H) => (H.lp || H.lw > 20 && Q4.donne(p)) && (p.sale(), true),
  dit('Paulo', 'Après la guerre, tu feras quoi, Léon ?', 1.8, 'Léon'), dit('Léon', 'Je rallume le four. Du pain blanc, pour toute la rue.', .4, 'Paulo'), dit('Marcel', 'Et moi, je viens le manger.', .4, 'Léon'),
  dit('Baptiste', 'Chut. Écoutez.', 1.3), (p, H) => H.lw > 1 && p.silence() > .7,
];
/** Vrai quand on a fini de parler : c'est là qu'on entend le moteur. */
export function attente(p, dt) { const H = p.G.h; H.lw = (H.lw || 0) + dt; if (ATTENTE[H.li || 0]?.(p, H)) { H.li = (H.li || 0) + 1; H.lw = 0; } return H.li >= ATTENTE.length || H.t > 80; }

// ---------- le troisième container
const va = (p, n) => { const H = p.G.h; H.le = n; H.lt = 0; p.sale(); };
/** Vrai tant que la scène tient tout le monde : on ne range pas les containers pendant ce temps. */
export function scene(p, dt) {
  const G = p.G, H = G.h, B = G.o.find(o => o.k === 'B'); if (H.le >= 5) return false; H.lt = (H.lt || 0) + dt;
  if (!H.le) { if (H.lt > FILM) { G.o.push({ id:902, k:'C', gros:1, e:'tombe', p:null, x:CHUTE.x, z:CHUTE.z, r:CHUTE.r, tt:CHUTE.t, to:1, cale:CALE }); H.soie.push({ x:.80, z:12.1, roule:0 }); va(p, 1); p.ev('torche'); p.dit('Paulo', 'Son parachute ne s’ouvre pas ! Écarte-toi, Léon !', .1, { u:1 }); } }
  else if (H.le === 1) { if (G.o.find(o => o.id === 902)?.e !== 'tombe') { va(p, 2); p.ev('ecrase', { x:BOUT[0], z:BOUT[1] }); p.dit('Léon', 'Ah ! Ma jambe !', .35, { u:1 }); p.dit('Baptiste', 'Léon est touché ! Deux perches et de la toile, vite !', .7, { u:1 }); } }
  else if (H.le === 2) { if (H.lt > SEUL) { va(p, 3); H.lt = LEVE; } } // personne n'est venu : ils l'ont fait entre eux, derrière le noir
  else if (H.le === 3) { if (!H.nb && H.lt >= LEVE) { H.nb = 1; p.ev('degage'); } if (H.lt > LEVE + 1.6) { // derrière le noir : le container écarté, sa toile roulée, Léon sur le brancard ; Paulo et Gaspard partent devant avec un container
    const o = i => G.o.find(q => q.id === i), C = o(902), A = o(900); if (C) { Object.assign(C, ECARTE); delete C.cale; } H.soie[H.soie.length - 1].roule = 1; if (A?.e === 'sol') Object.assign(A, { e:'deux', p:'Susz', p2:'Leon' }); H.tp = 0;
    G.o.push({ id:990, k:'B', gros:1, e:'sol', p:null, ...POSE }); va(p, 4); } }
  else if (H.le === 4) { if (B?.e === 'deux') { H.lq = (H.lq || 0) + dt; if (H.lq > 2.6) p.une('le8', 'Léon', 'Je pèse plus lourd qu’un sac de farine.', 0); if (Math.hypot(B.x - L.BRANCARD.x, B.z - L.BRANCARD.z) < 5.5) p.une('le9', 'Marcel', 'Tiens bon, boulanger. On y est presque.', .2); if (Math.hypot(B.x - L.BRANCARD.x, B.z - L.BRANCARD.z) < PRES) couche(p, B); } else if (H.lt > LONG) { if (!H.seuls) { H.seuls = H.lt; p.ev('seuls'); p.sale(); } else if (H.lt > H.seuls + 1.4) couche(p, B); } } // derrière un noir : sinon le brancard traversait le camp tout seul
  return true;
}
/** On le pose à sa place de la nuit, le long de la table, et on retourne au travail. */
function couche(p, B) { if (B) Object.assign(B, { e:'sol', p:null, p2:null, ...L.BRANCARD }); p.G.h.tl = 0; va(p, 5); p.ev('bois', { x:L.BRANCARD.x, z:L.BRANCARD.z }); p.dit('Marcel', 'La jambe est cassée. Il ne marchera pas.', .5); p.dit('Léon', 'Et demain, qui fera le pain ?', .6, { a:seul(p) ? 'Émile' : 'Marcel' }); if (seul(p)) p.dit('Émile', 'Moi. Tu me diras comment.', .7, { a:'Léon' }); else p.dit('Marcel', 'Moi. Tu me montreras.', .7, { a:'Léon' }); }
export function act(p, m, P) { const H = p.G.h; if (m.a !== 'aide' || H.le !== 2 || !P || Math.hypot(P[0] - BOUT[0], P[1] - BOUT[1]) > 2.6) return false; va(p, 3); H.nb = 0; p.ev('souleve'); return true; }
/** Essais, et parties commencées avant lui : il est déjà couché. */
export function saute(H) { H.le = 5; }
export { seul };
