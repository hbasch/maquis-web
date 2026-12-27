// La campagne : trois journées qui s'enchaînent, et ce qui passe de l'une à l'autre (les votes, les repérages, le butin).
// Repris du refuge Unreal (MaquisRefuge.cpp, MaquisGameInstance.cpp). Seul l'hôte fait tourner ces règles.
import * as L from './lieux.js';
import { sousToit } from './guide.js';
import * as Convoi from './convoi/regles.js';
import * as Hi from './histoire.js'; import * as Rec from './recolte.js';

/** Ce qui survit d'un jour à l'autre. dec : bit 0 feu éteint la 1re nuit, bit 1 autre ferme, bit 2 Léon reparti. */
export const camp = () => ({ dec:0, fumee:0, rep:0, butin:-1, chef:null, mult:1, chausse:{}, vus:[] });
export const OBJETS_LAISSES = n => n <= 0 ? '' : n === 1 ? 'la marmite' : n === 2 ? 'la marmite et les couvertures' : 'la marmite, les couvertures et les outils';
export const VOTES = {
  2:{ q:'Henry a des ennuis à cause de nous. On continue d’aller chez lui, ou on cherche une autre ferme ?', a:['henry', 'Garder Henry', 'On le connaît, il a du pain. Mais les gendarmes passent chez lui.'], b:['ferme', 'Chercher une autre ferme', 'Plus loin, plus sûr. Mais demain, pas de pain.'] },
  3:{ q:'Léon ne connaissait pas le mot de passe. Il reste, ou il repart ?', a:['reste', 'Léon reste', 'Un homme de plus pour le camp.'], b:['part', 'Léon repart', 'Personne ne saura qui l’a envoyé.'] } };
export const TABLE = { x:.10, z:-.10, p:[1.32, .25] }; // le pain se pose sur la table
const { AV } = Hi; // l'avion du jour

const chefDuJour = p => { const J = p.joueurs(); return J.length > 1 ? J[(p.G.j - 1) % J.length].id : null; };
export function multiplicateur(G) { let m = 1; if (G.j === 2 && G.c.dec & 1) m *= .75; if (G.j === 3 && G.c.dec & 2) m *= .85; if (G.j === 3 && G.c.butin > 0 && G.c.tous) m *= 1.2; return m; }

/** Le matin d'un nouveau jour : on remet le camp en ordre, derrière le noir. */
function nouveauJour(p, j) {
  const G = p.G; Object.assign(G, { j, ph:'matin', votes:{}, choix:null, g:null, d:null, coince:false, issue:null, expose:false, av:null, avFait:0, feu:1, d2:null, d3:null, leon:G.leon || 0 });
  G.o = []; p.tire = {}; p.attente = 4.6; p.tj = 0; p.avT = null; p.vuJour = false;
  G.c.chef = chefDuJour(p); G.c.mult = multiplicateur(G);
  if (j === 2) { G.d2 = { pain:0, eau:0, fou:0, besoin:0, ferme:null, tf:0, retour:0 }; G.o.push({ id:200, k:'s', e:'sol', p:null, x:L.FEU.seau[0], z:L.FEU.seau[1], r:.4, plein:0 }); }
  if (j === 3) { G.d3 = { couteau:0, fou:0, imprevu:0, ti:0 }; L.BILLETS3.forEach(([x, z], i) => G.o.push({ id:i, k:'b', e:'sol', p:null, m:0, x, z, r:.4 + i * 1.7 })); if (G.c.butin > 0) L.CAISSES.slice(0, Math.min(3, G.c.butin)).forEach(([x, z], i) => G.o.push({ id:300 + i, k:'c', e:'sol', p:null, x, z, r:.4 + i * .9 })); }
  p.sale();
}
export function lendemain(p) {
  const G = p.G; if (G.issue === 'vu' || G.issue === 'decouvert') { G.c.rep++; G.c.vus.push(1); }
  if (G.choix === 'eau') G.c.dec |= 1; else G.c.fumee++;
  nouveauJour(p, 2);
}
/** Retour du convoi : le matin du jour 3. */
export function retour(p) { if (p.G.h) return Hi.retour(p); nouveauJour(p, 3); }

export function debut(p) {
  const G = p.G, j = G.j, n = G.c.chef && p.joueurs().find(q => q.id === G.c.chef)?.name; G.ph = 'travail'; p.sale();
  const chef = n ? `Le chef du jour, c’est ${n}. Si le vote du soir est partagé, c’est lui qui tranche.` : null;
  if (j === 2) {
    p.dit('Baptiste', G.c.dec & 1 ? 'Nuit glacée, sans feu. On a les mains gourdes : tout ira moins vite aujourd’hui.' : 'Une bonne nuit au chaud. La fumée a traîné entre les arbres jusqu’au matin.', 1.2);
    p.dit('Baptiste', 'Il nous faut du pain, et de la paille pour les lits. Henry en a, à sa ferme, au bout du sentier.', 5);
    p.dit('Marcel', 'Et deux seaux d’eau de la source pour la marmite. La source est en bas, à l’est.', 4.5);
    if (chef) p.dit('Baptiste', chef, 4);
    p.dit('Marcel', 'Regardez mes semelles : du carton. Sans souliers, dans la neige, on ne tiendra pas l’hiver.', 9);
  } else {
    p.dit('Baptiste', G.c.dec & 2 ? 'Pas de pain ce matin : la nouvelle ferme est loin. On a faim, on travaille moins vite.' : 'Henry a fait dire qu’il ne savait rien, aux gendarmes. Il garde le pain pour nous.', 1.2);
    if (G.c.butin > 0) p.dit('Marcel', 'Des souliers ! Venez au feu, il y en a pour chacun.', 4);
    else if (G.c.butin === 0) p.dit('Marcel', 'Pas une paire. On fera avec nos semelles de carton.', 4);
    p.dit('Baptiste', 'Morgane, la liaison, a fait dire qu’un garçon monterait aujourd’hui. Il faut lui faire un lit, et du bois pour la soupe.', 4.5);
    if (chef) p.dit('Baptiste', chef, 4);
  }
}

/** Ce qui se prend dans les bras : seau, pain, botte de fougère, couteau. Un seul à la fois. */
const PORTE = { s:1, p:1, f:1, k:1 };
export function act(p, m, id, main, P) {
  const G = p.G; if (G.h && G.ph !== 'convoi') return Hi.act(p, m, id, main, P); if (G.j === 1) return; if (G.ph === 'convoi') return Convoi.act(p, m, id, main, P); const d2 = G.d2, d3 = G.d3, o = id => G.o.find(q => q.id === id), pres = (q, r = 1.5) => q && Math.hypot(q.x - P[0], q.z - P[1]) < r;
  if (m.a === 'saisir') { const q = o(m.id); if (!q || q.e !== 'sol' || main.length || !pres(q, 2.3)) return; q.e = 'main'; q.p = id; if (q.k === 'k') { d3.couteau = 1; G.o.splice(G.o.indexOf(q), 1); p.dit('Marcel', 'Le couteau ! Au bord de l’eau. Qui l’a laissé là ?', .4); } if (q.k === 'c') { q.e = 'sol'; q.p = null; G.c.chausse[id] = 1; const J = p.joueurs(); G.c.tous = J.every(j => G.c.chausse[j.id]); G.c.mult = multiplicateur(G); p.ev('bois', { x:q.x, z:q.z }); p.dit('Marcel', G.c.tous ? 'Tout le monde est chaussé. On marchera au sec.' : 'Elles te vont ? Les pieds au sec, ça change tout.', .3); } p.sale(); }
  if (m.a === 'partir' && d2 && !d2.pain && !d2.ferme && !main.length) { d2.ferme = id; d2.tf = 24; p.ev('depart', { id }); p.sale(); }
  if (m.a === 'remplir') { const s = main.find(q => q.k === 's'); if (s && !s.plein && Math.hypot(P[0] - L.SOURCE.p[0], P[1] - L.SOURCE.p[1]) < 2) { s.plein = 1; p.ev('eau', { x:L.SOURCE.x, z:L.SOURCE.z }); p.sale(); } }
  if (m.a === 'verse') { const s = main.find(q => q.k === 's'); if (s && s.plein) { s.plein = 0; d2.eau++; p.ev('verse', { x:L.MARMITE.x, z:L.MARMITE.z }); if (d2.eau === 2) p.dit('Marcel', 'Ça suffit pour la soupe. Merci.', .4); p.sale(); } }
  if (m.a === 'couper') { const D = d2 || d3; if (main.length || (d3 && !d3.couteau)) return; G.o.push({ id:400 + (p.nf = (p.nf || 0) + 1), k:'f', e:'main', p:id }); p.ev('fougere', { x:L.FOUGERE.x, z:L.FOUGERE.z }); p.sale(); }
  if (m.a === 'etale') { const f = main.find(q => q.k === 'f'); if (!f) return; const D = d2 || d3, i = d2 ? 0 : 1; G.o.splice(G.o.indexOf(f), 1); D.fou++; G.o.push({ id:500 + D.fou + i * 10, k:'f', e:'lit', p:null, n:D.fou - 1, l:i }); p.ev('fougere', { x:L.LITS[i].p[0], z:L.LITS[i].p[1] }); const B = d2 ? d2.besoin : 2; if (D.fou === B) p.dit('Baptiste', 'Ça fera un lit. Mieux que la terre.', .5); p.sale(); }
  if (m.a === 'table') { const q = main.find(q => q.k === 'p'); if (!q) return; Object.assign(q, { e:'table', p:null, x:TABLE.x, z:TABLE.z }); d2.pain = 2; p.dit('Marcel', 'Du pain ! Ce soir, on mange.', .4); p.sale(); }
  if (m.a === 'etouffe' && G.feu === 1) { G.feu = 2; p.ev('vapeur', { x:L.FEU.x, z:L.FEU.z }); p.sale(); }
  if (m.a === 'rallume' && G.feu === 2 && !G.av) { G.feu = 1; p.ev('bois', { x:L.FEU.x, z:L.FEU.z }); p.sale(); }
}

/** Le soir : on a voté. */
export function decide(p, c, id) {
  const G = p.G, j = G.j;
  if (j === 1) { p.attente = c === 'feu' ? 7.4 : 3.8; p.ev(c === 'feu' ? 'nourrit' : 'douche', { x:L.FEU.x, z:L.FEU.z, n:2, h:0, id }); p.dit('Gaspard', c === 'feu' ? 'Alors on le garde. À la grâce de Dieu.' : 'Bon. Serrez-vous sous les couvertures.', .5); const seul = p.joueurs().length < 2, avis = seul && G.h?.avis; /* ce que Marcel aurait fait : il a été écouté, ou bien il se range */
    if (avis && avis === c) p.dit('Marcel', 'Tu m’as écouté. Ça ne m’arrive pas tous les jours.', .7); else if (avis === 'feu') p.dit('Marcel', 'C’est dit. On n’en parle plus.', .7); else if (c === 'feu' && !Rec.charbon(G)) p.dit('Marcel', seul ? 'Bon. Une bûche à la fois, et rien que du bois sec.' : 'Une bûche à la fois. La fumée se voit de la vallée.', .9); return; } // seul, il a déjà parlé de la vallée en votant
  const b = c === VOTES[j].b[0]; if (b) G.c.dec |= 1 << (j - 1);
  p.dit('Baptiste', { henry:'On garde Henry. Mais on ira au pain par le bois, jamais par la route.', ferme:'On cherchera une autre ferme. Plus loin, plus sûre.', reste:'Léon reste. On lui fait une place sous la toile.', part:'Léon redescend dans la nuit. Personne ne dit rien.' }[c], .5);
  if (j === 2) { p.dit('Marcel', 'Un camion allemand passe demain matin sur la route forestière. Dedans, des souliers. On part avant le jour.', 4.5); p.attente = 14; }
  if (j === 3) { if (b) G.leon = 2; p.attente = 8; }
  p.sale();
}

export function pas(p, dt) {
  const G = p.G; if (G.j === 9) return Hi.pas(p, dt); if (G.j === 1) return; if (G.ph === 'convoi') return Convoi.pas(p, dt);
  if (G.ph === 'matin') { p.attente -= dt; if (p.attente < 0) debut(p); return; }
  if (G.ph === 'soir' && G.choix) { p.attente -= dt; if (p.attente < 0) { if (G.j === 2) Convoi.debut(p); else { G.ph = 'fin'; } p.sale(); } return; }
  if (G.ph !== 'travail') return;
  p.tj += dt; const d2 = G.d2, d3 = G.d3;
  if (d2) {
    if (d2.ferme) { d2.tf -= dt; if (d2.tf < 0) { const id = d2.ferme; d2.ferme = null; d2.pain = 1; d2.besoin = 3; d2.retour = p.tj; G.o.push({ id:250, k:'p', e:'main', p:id }); p.ev('retour', { id }); p.dit('Baptiste', 'Pas de paille ? Alors ce sera de la fougère. Trois bottes, au fond de l’abri.', 2.5); p.dit('Baptiste', 'La fougère pousse à l’ouest, sous les grands arbres.', 4); p.sale(); } }
    if (!G.avFait && !G.av && (d2.retour && p.tj > d2.retour + 50 || p.tj > 170)) avion(p);
  }
  if (d3) {
    if (!d3.imprevu && p.tj > 35) { d3.imprevu = 1; d3.ti = p.tj; G.leon = 1; G.o.push({ id:260, k:'k', e:'sol', p:null, x:L.COUTEAU[0], z:L.COUTEAU[1], r:.6 }); p.dit('Léon', 'Bonjour. C’est Morgane qui m’envoie.', 3); p.dit('Baptiste', 'Le mot de passe ?', 3.2); p.dit('Léon', 'Elle ne m’a rien dit d’autre. Je m’appelle Léon.', 3.4); p.dit('Gaspard', 'Et le couteau du camp n’est plus sur la planche. Sans lui, on ne coupe pas la fougère.', 3.5); p.sale(); }
    if (!G.avFait && !G.av && d3.imprevu && p.tj > d3.ti + 45) avion(p);
  }
  if (G.av) passe(p, dt);
  if (!G.av && G.avFait && fait(G)) { p.fini = (p.fini || 0) + dt; if (p.fini > 3) { p.fini = 0; soir(p); } }
}
/** L'objectif du jour est-il rempli ? */
export function fait(G) {
  if (G.d2) return G.d2.pain === 2 && G.d2.eau >= 2 && G.d2.besoin && G.d2.fou >= G.d2.besoin;
  const d3 = G.d3, pile = G.o.filter(o => o.k === 'd' && o.e === 'pile').length, J = Object.keys(G.c.chausse).length;
  return d3.couteau && d3.fou >= 2 && pile >= 4 && (G.c.butin <= 0 || G.c.tous);
}
function soir(p) {
  const G = p.G; G.ph = 'soir'; G.votes = {}; G.choix = null; p.attente = 0;
  p.dit('Baptiste', 'Le soir tombe. Tout le monde au feu.', 2);
  if (p.vuJour) { p.dit('Marcel', 'L’avion a tourné. Là-bas, quelqu’un a fait une croix sur une carte.', 4.5); p.dit('Marcel', `Le jour où ils monteront, on aura moins de temps pour partir. Il faudra laisser ${OBJETS_LAISSES(G.c.rep)}.`, 4.5); }
  p.dit('Baptiste', VOTES[G.j].q, 5); p.sale();
}

// ---------- l'avion du jour : on l'entend, on étouffe le feu, plus personne ne bouge
function avion(p) {
  const G = p.G; G.av = { t:0, vu:null }; p.avT = { bouge:{} }; p.der = 1;
  if (G.j === 2) { p.dit('Marcel', 'Un moteur ! L’avion. Étouffez le feu, et plus un geste jusqu’à ce qu’il soit passé.', .2); p.dit('Marcel', 'Sous le toit, ou couché contre un arbre. Il voit ce qui bouge.', 4); }
  else p.dit('Marcel', 'Un moteur…', .2);
}
function passe(p, dt) {
  const G = p.G, A = G.av, T = p.avT; A.t += dt;
  if (A.t > AV.dessus - 6 && A.t < AV.dessus) for (const j of p.joueurs()) { const q = p.positions(j.id); if (!q) continue; const a = T.der?.[j.id]; if (a && Math.hypot(q[0] - a[0], q[1] - a[1]) > .02 && !sousToit(q[0], q[1])) T.bouge[j.id] = (T.bouge[j.id] || 0) + dt; (T.der ||= {})[j.id] = [q[0], q[1]]; }
  if (A.vu == null && A.t >= AV.dessus) {
    const feu = G.feu === 1, qui = p.joueurs().filter(j => (T.bouge[j.id] || 0) > .6); A.vu = feu ? 'feu' : qui.length ? 'bouge' : '';
    if (A.vu) { G.c.rep++; G.c.vus.push(G.j); p.vuJour = true; p.dit('Marcel', feu ? 'Il tourne… Il a vu la fumée.' : `Il tourne… Il a vu bouger ${qui.length > 1 || p.joueurs().length > 1 ? 'quelqu’un' : 'quelque chose'}.`, .3); }
    p.sale();
  }
  if (A.t >= AV.fin + (A.vu ? 14 : 0)) { if (!A.vu) p.dit('Marcel', 'Il continue. Il n’a rien vu.', .1); if (G.feu === 2) G.feu = 1; G.av = null; G.avFait = 1; p.sale(); }
}
export { AV };
/** Essais : ?saut=j2, ?saut=convoi ou ?saut=j3 dans l'adresse, comme le menu F7 du refuge Unreal. Les jours sautés sont faits d'office. */
export function saut(p, x) {
  if (x !== 'j2' && x !== 'j3') return Hi.saut(p, x);
  const G = p.G; G.toile = 1; G.clous = [1, 1, 1, 1]; G.coupes = 4; if (x === 'j2') return nouveauJour(p, 2);
  if (x === 'convoi') { G.j = 2; return Convoi.debut(p); }
  if (x === 'j3') { G.c.butin = 3; G.c.cv = { res:'Réussi', ramene:3, total:5, brule:2, blesses:0 }; return retour(p); }
}

/** Un joueur revient (page rechargée) : il reprend le rôle et la place de chef de celui qui n'est plus là. */
export function arrive(p, id) {
  const G = p.G, la = new Set(p.joueurs().map(j => j.id)), V = G.cv;
  if (V) for (const k of Object.keys(V.roles)) if (k !== 'Marcel' && k !== id && !la.has(k)) { V.roles[id] = V.roles[k]; delete V.roles[k]; break; }
  if (G.c?.chef && !la.has(G.c.chef)) G.c.chef = id;
  if (V) Convoi.arrive(p, id); Hi.arrive(p, id); p.sale();
}
/** On continue sans lui : ce qui se fait à deux se refait comme seul. */
export function part(p, id) { if (p.G.cv) Convoi.part(p, id); Hi.part(p, id); }
