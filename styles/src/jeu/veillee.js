// La veillée du premier soir : on mange, on partage le pain, on nettoie le Lebel, et chacun dit d'où il vient ; un air d'harmonica, la question
// de Marcel, et seulement alors on décide pour le feu. On s'assoit d'abord avec eux, la gamelle à la main (siege.js) : les récits s'écoutent assis, le fusil vient après. Seul l'hôte fait tourner ces règles. Une phrase ne part que quand la précédente est finie
// (p.silence, en secondes) : personne ne se coupe la parole, et rien n'arrive en retard. Les récits de réfractaires sont ceux de l'époque :
// le train du départ qu'on laisse partir, le fusil enterré en juin 40, l'âge qu'on a menti.
// H.v : { i:où l'on en est, t:depuis quand, a:depuis quand Paulo joue, s, r:{ joueur:sa réponse à Paulo, puis à Marcel }, m:{ joueur:sa maison } }. H.as : la soupe est servie, on peut s'asseoir. H.nl : le fusil est à nettoyer. H.q0, puis H.qu : 1, on lui a demandé ; 2, on n'attend plus. H.vo : on vote.
// H.offre : les souliers de rechange. 0, on peut les donner à Marcel ; 2, personne n'en a ; sinon, celui qui les a donnés. Marcel les rend quand il a ses godillots (histoire.js).
// La première question arrive tôt : quatre-vingts secondes à écouter sans que personne ne s'intéresse à vous, c'était long. Le métier d'avant, chacun pouvait le taire : ce qu'on ne sait pas, on ne peut pas le dire.
import * as Rec from './recolte.js';
import { SIEGES, FEU } from './lieux.js';
export const AIR = 25.2, TEMPS = 20; // la durée de l'air ; le temps pour répondre
const DESACCORD = 9, MUET = 20; // le vote à deux : ce qu'on laisse pour s'entendre ; pour que l'autre se décide
/** Ce qu'on peut répondre à « qui as-tu laissé ? » : la ferme (le père est prisonnier depuis juin 1940), ou l'appartement de l'ouvrier (le frère est parti en juin 1942). */
export const REPONSES = [['Ma mère, toute seule à la ferme.', 'Mon père est prisonnier, depuis quarante.', 'Je n’ai pas envie d’en parler.'], ['Ma mère, toute seule.', 'Mon frère est parti là-bas. On n’a plus de nouvelles.', 'Je n’ai pas envie d’en parler.']];
/** Et ce qu'on faisait avant : la terre à la ferme ; la chaussure à Romans, d'où viennent justement les godillots du lendemain. */
export const AVANT = [['La ferme. Les vaches, le bois, les foins.', 'Rien. J’attendais que ça passe.', 'Je préfère ne pas le dire.'], ['La chaussure, à Romans. Je cousais les semelles.', 'Rien. J’attendais que ça passe.', 'Je préfère ne pas le dire.']];
const ECHO = [[['Marcel', 'Un paysan ! Trouve-moi une vache, et je te fais une vraie soupe.'], ['Marcel', 'À Romans ? Attends de voir mes semelles. Tu vas pleurer.']], ['Baptiste', 'On attendait tous. Mais ça ne passe pas tout seul.'], ['Gaspard', 'Tu as raison. Ce qu’on ne sait pas, on ne peut pas le dire.']];
/** Les deux questions, et ce qu'on y répond autour du feu : ces phrases-là se disent de près (veillee_vue.js). */
export const Q0 = ['Et toi, tu faisais quoi, avant ?', 'Et vous deux, vous faisiez quoi, avant ?'], Q1 = 'Et toi, qui est-ce que tu as laissé, en bas ?';
const RETOUR = [['Marcel', 'Elles attendent toutes. La mienne aussi.'], ['Gaspard', 'Il reviendra. Et nous, on sera là.'], ['Baptiste', 'Personne n’est obligé. Ici, on a tous laissé quelqu’un.']];

const libre = (p, v, s) => v.t > .3 && p.silence() > s, seul = p => p.joueurs().length < 2;
/** Quelqu'un répond à ce qui vient d'être dit. */
export const REPLIQUES = new Set([...ECHO[0], ...ECHO.slice(1), ...RETOUR].map(q => q[1]));
/** Tous assis au feu : personne ne passe à travers un siège, qui est au milieu du sien y est assis. */
const assis = p => p.joueurs().every(j => { const q = p.positions(j.id); return q && SIEGES.some(([x, z]) => Math.hypot(q[0] - x, q[1] - z) < .12); });
/** Une phrase, dite quand le silence a duré s secondes ; c : à quelle condition. */
const dit = (q, s, x = .8, c) => (p, v) => c && !c(p) || libre(p, v, x) && (p.dit(q, typeof s === 'function' ? s(p.G) : s), true);
const SUITE = [
  (p, v) => v.t > 4.6 && (p.dit('Baptiste', Rec.mot(p.G)), true),
  (p, v) => { const H = p.G.h; if (H.pain === 0 && v.t > 40) H.pain = 2; return H.pain !== 0; }, // le pain de la maison ; ou il reste dans la musette
  (p, v) => libre(p, v, .6) && (p.G.h.as = 1, p.dit('Baptiste', 'Allez, à la soupe ! Il reste de la place, près de Marcel.'), true), // c'est lui qui est à la marmite
  (p, v) => v.t > 1 && assis(p) || v.t > 18, // on attend qu'ils soient assis, mais pas toute la nuit
  dit('Marcel', G => G.r?.li === 2 ? 'Du lièvre et des rutabagas. Mangez tout, demain on marche.' : 'Des rutabagas, encore. Mais c’est chaud.', 1.2),
  dit('Paulo', 'Ici, au moins, on n’a froid que dans le dos.', 1.6, assis),
  (p, v) => !seul(p) || !!p.G.h.emile || libre(p, v, 1.4) && (p.G.h.emile = 1, p.dit('Émile', 'On n’a pas eu le temps de se parler. Moi, c’est Émile.'), true), // le garçon roux : il ne l'a pas encore dit
  dit('Marcel', 'La tisane est chaude. Buvez, ça passe mieux que ça ne sent.', 1.2, p => Rec.tisane(p.G)),
  dit('Paulo', 'À Grenoble, j’étais charpentier. En Allemagne, ils m’auraient fait monter leurs baraques.', 2.2), dit('Paulo', 'J’aime mieux monter la nôtre.', .5),
  (p, v) => libre(p, v, .8) && (p.dit('Paulo', Q0[+!seul(p)]), true),
  (p, v) => libre(p, v, .15) && ((p.G.h.q0 = 1), true),
  (p, v) => { const H = p.G.h, J = p.joueurs(), S = H.v.s ||= {}; if (!J.every(j => S[j.id] != null) && v.t < TEMPS + 2) return false; H.q0 = 2; for (const m of [0, 1]) if (J.some(j => S[j.id] === 0 && (H.v.m?.[j.id] || 0) === m)) p.dit(...ECHO[0][m], .3); for (const n of [1, 2]) if (J.some(j => (S[j.id] ?? 2) === n)) p.dit(...ECHO[n], .3); return true; },
  dit('Gaspard', 'Mon nom était sur la liste du train. J’y suis allé, à la gare. Sur le quai d’en face.', 2.2),
  dit('Émile', 'J’ai dit que j’avais vingt ans. J’en ai dix-sept. Ne le dites pas à Baptiste.', 2.2, seul), dit('Baptiste', 'Je le sais depuis le premier soir.', .5, seul),
  dit('Marcel', 'Remue, Baptiste, remue, ça attache.', 2.2), dit('Marcel', 'À l’armée, je faisais la soupe pour deux cents. En quarante, j’ai tout laissé, sauf la louche.', .4),
  dit('Marcel', 'Regardez mes semelles : du carton. Sans souliers, dans la neige, on ne tiendra pas l’hiver.', 1.8),
  (p, v) => { const H = p.G.h; if (H.offre == null) { H.offre = p.joueurs().some(j => H.cu[j.id]?.m.includes('souliers')) ? 0 : 2; p.sale(); } return H.offre !== 0 || v.t > 8; }, // celui qui en a pris de rechange, à la maison, peut les lui donner
  dit('Baptiste', 'Demain, un camion passe par la route forestière. Des godillots de Romans, pour les Allemands. Il n’ira pas plus loin.', .9), // pourquoi on y va, puis comment on le sait, et avec quoi
  dit('Gaspard', 'Des Allemands, à Romans ? Je n’y ai vu que des Italiens.', .8), dit('Baptiste', 'Les Italiens gardent la ville. Les Allemands, eux, viennent se servir.', .5), // la zone italienne, jusqu'en septembre (pages.js)
  dit('Paulo', 'Il monte tous les mardis. Un chauffeur, un garde à l’arrière, et pas d’escorte. Je l’ai compté trois fois.', .7), dit('Baptiste', 'On a six bâtons de dynamite, pris sur un chantier. De quoi faire une charge, pas deux.', .8),
  (p, v) => libre(p, v, 1) && (p.G.h.nl = 1, p.dit('Baptiste', 'Le Lebel a pris l’humidité. On le nettoie ce soir, et on compte les cartouches.'), true),
  dit('Baptiste', 'Ce fusil, mon père l’a porté à Verdun. En quarante, il l’a enterré sous les pommes de terre.', 1.4),
  (p, v) => p.G.h.net >= 3 || v.t > 60, // le fusil avant la musique
  dit('Baptiste', 'Sors ton harmonica, Paulo. Joue doucement.', 1.2),
  (p, v) => libre(p, v, .5) && (p.G.h.v.a = .001, p.ev('air'), true),
  (p, v) => v.t > 8 && libre(p, v, .5) && (p.dit('Marcel', Q1), true),
  (p, v) => libre(p, v, .2) && ((p.G.h.qu = 1), true),
  (p, v) => { const H = p.G.h, J = p.joueurs(); if (!J.every(j => H.v.r[j.id] != null) && v.t < TEMPS + 2) return false; H.qu = 2; for (const n of [0, 1, 2]) if (J.some(j => (H.v.r[j.id] ?? 2) === n)) p.dit(...RETOUR[n], .3); return true; },
  p => p.G.h.v.a > AIR, // on écoute jusqu'au bout
  dit('Marcel', 'Ça fait du bien. On se croirait un dimanche.', .9),
  dit('Baptiste', 'Tant pis pour le fusil. On vote.', .8, p => p.G.h.net < 3 && (p.G.h.netPasse = 1)),
  dit('Gaspard', 'L’avion repassera à l’aube. S’il reste de la fumée, il la verra.', 1.6),
  (p, v) => libre(p, v, .6) && (ouvre(p), p.dit('Baptiste', Rec.lits(p.G) ? 'Avec des lits pareils, on tiendrait même sans feu. Alors, on le garde ou on l’éteint ?' : 'Sans feu, on va geler. Alors, on le garde ou on l’éteint ?'), p.dit('Baptiste', seul(p) ? 'Ici, c’est le dernier arrivé qui parle le premier. Alors, la bûche, ou le seau ?' : 'Ici, les derniers arrivés parlent les premiers. Alors, la bûche, ou le seau ?', .5, { si:'indecis' }), true),
];
// ---------- le vote, avec les mains : une bûche à remettre au feu, ou le seau d'eau à vider dessus. Prendre l'un des deux, c'est dire son avis, et tout le monde le voit ;
// on peut en changer tant qu'on ne l'a pas porté au feu. H.va : 0, on en parle encore ; 1, on est d'accord (seul : Marcel a dit son avis) ; 2, on ne l'est pas, mais il faut bien que quelqu'un le fasse.
function ouvre(p) { const G = p.G; for (const o of [...G.o]) if (o.p && o.e === 'main' && p.joueurs().some(j => j.id === o.p)) p.pose(o, o.p); /* le Lebel resté dans les mains de celui qui ne l'a pas fini : on vote les mains libres */ G.h.vo = 1; G.h.va = 0; G.votes = {}; [['feu', 722, 'd', FEU.buche, .6], ['eau', 723, 's', FEU.seau, 0]].forEach(([vote, id, k, [x, z], r]) => G.o.push({ id, k, vote, e:'sol', p:null, m:0, x, z, r })); }
function choisit(p, id, v) {
  const G = p.G, H = G.h, o = G.o.find(o => o.vote === v), P = p.positions(id); if (!H.vo || G.choix || !o || G.votes[id] === v || !P) return;
  if (o.e === 'sol') { if (Math.hypot(o.x - P[0], o.z - P[1]) > 2.3) return; const tient = G.o.find(q => q.vote && q.p === id); if (tient) p.pose(tient, id); Object.assign(o, { e:'main', p:id }); p.ev(v === 'feu' ? 'bois' : 'anse', { x:o.x, z:o.z }); }
  else { const tient = G.o.find(q => q.vote && q.p === id); if (tient) p.pose(tient, id); } // l'autre l'a déjà en main : on est de son avis
  G.votes[id] = v; p.tv = 0; const V = p.joueurs().map(j => G.votes[j.id]);
  if (seul(p)) { if (!H.avis) { H.avis = v === 'feu' ? 'eau' : 'feu'; p.dit('Marcel', H.avis === 'eau' ? Rec.charbon(G) ? 'Moi, je l’éteindrais. Même sans fumée, la lueur se voit de loin.' : 'Moi, je l’éteindrais. La fumée se voit depuis la vallée.' : 'Moi, je le garderais. Demain, on marche trois heures, et personne n’aura dormi.', .5); p.dit('Baptiste', 'Vous n’êtes pas d’accord. C’est toi qui tranches.', 4.6, { si:'vote' }); } }
  else if (V.every(Boolean) && new Set(V).size > 1 && !H.da) { H.da = 1; p.dit('Baptiste', 'Vous n’êtes pas d’accord. Parlez-vous, on ne fera rien à moitié.', .3, { si:'vote' }); }
  p.sale();
}
function parle(p, dt) {
  const G = p.G, H = G.h, V = p.joueurs().map(j => G.votes[j.id]), dits = V.filter(Boolean); p.tv = dits.length ? (p.tv || 0) + dt : 0;
  const tr = !dits.length ? 0 : seul(p) ? +(!!H.va || p.tv > 4.4) : dits.length === V.length && new Set(V).size < 2 ? 1 : p.tv > (dits.length === V.length ? DESACCORD : MUET) ? 2 : 0; if (tr !== H.va) { H.va = tr; p.sale(); }
}
/** La bûche est dans le feu, ou le seau vidé dessus : rend ce qui est décidé. */
export function tranche(p, id, P) {
  const G = p.G, H = G.h, o = G.o.find(o => o.vote && o.p === id); if (!o || !H.va || G.choix || !P || Math.hypot(P[0] - FEU.x, P[1] - FEU.z) > 2.6) return null;
  if (o.k === 'd') Object.assign(o, { e:'feu', p:null, x:FEU.x, z:FEU.z }); else o.vide = 1; return o.vote;
}
export function pas(p, dt) {
  if (p.G.h.vo && !p.G.choix) parle(p, dt); const H = p.G.h, v = H.v ||= { i:0, t:0, a:0, r:{} }, f = SUITE[v.i]; v.t += dt; if (v.a) v.a += dt; if (f?.(p, v)) { v.i++; v.t = 0; p.sale(); }
}
export function act(p, m, id) {
  const H = p.G.h; if (m.a === 'choisit') { choisit(p, id, m.v); return true; }
  if (m.a === 'donne') { if (H.offre !== 0 || !H.cu[id]?.m.includes('souliers')) return true; H.offre = id; H.rechange = Math.max(0, (H.rechange || 0) - 1); p.ev('don', { id }); p.dit('Marcel', 'Pour moi ? Tu es fou. Merci. Demain, je marcherai au sec.', .25, { u:1, poli:1.2 }); p.sale(); return true; }
  if (m.a === 'laisse' && m.q === 0) { const S = H.v.s ||= {}; if (H.q0 !== 1 || S[id] != null) return true; S[id] = m.v === 0 || m.v === 1 ? m.v : 2; (H.v.m ||= {})[id] = m.m ? 1 : 0; p.ev('laisse', { id, q:0, v:S[id], tu:m.v < 0 ? 1 : 0 }); p.sale(); return true; }
  if (m.a !== 'laisse' || H.qu !== 1 || H.v.r[id] != null) return false; H.v.r[id] = m.v === 0 || m.v === 1 ? m.v : 2; p.ev('laisse', { id, v:H.v.r[id], tu:m.v < 0 ? 1 : 0 }); p.sale(); return true; }
