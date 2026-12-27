// La clairière de novembre : le bois des quatre feux, la nuit où l'on attend l'avion, puis tout ce qu'on cache avant le jour. Chacun y fait sa part de ses mains, ceux
// du camp comme les joueurs : la règle attend de les voir faire (p.positions), mais ne les attend pas toujours. Seul l'hôte fait tourner ces règles ; où chacun se
// met, et ses gestes, sont dans quatre_feux_vue.js. L'accident de Léon est dans leon.js.
// H.mb, le bois de Marcel : 1 il va au tas ; 2 il porte sa brassée ; 3 son feu est monté. H.rl, le feu du camp étouffé pour l'avion : 1 Paulo le rallume ; 2 il brûle.
// H.lo : Baptiste vient tendre la lampe ; H.lp : elle est dans la main de celui qui fera la lettre. H.fe : Baptiste a crié d'éteindre. H.ex : quel feu éteint chacun.
// H.pw : Paulo et Gaspard laissent passer le container des joueurs ; H.p9 : ils prennent aussi celui-là, on l'a laissé dehors. H.nu : la clairière est noire.
import * as L from './lieux.js';

export const CLAIRIERE = { feux:[[3.4, 7.6], [3.4, 10.1], [3.4, 12.6], [6.2, 12.6]], tas:[1.2, 5.2], centre:[5, 10] };
export const MARCEL = 0; // le feu qu'il monte ; Léon a le sien (leon.js) ; les deux autres sont aux joueurs
export const NOTRE = 901, SOIE = 1; // le container des joueurs ; seul, la soie du joueur, l'autre est à Paulo
export const LAMPE = 'Tiens, la lampe. C’est toi qui la feras, la lettre : un trait, un point, un trait.';
const TARD = 9, ECART = 4.5; // au bout de combien un geste qu'on n'a pas vu compte quand même ; entre deux containers rangés, le temps de poser le premier (levee.js)
const CACHE = L.abri(-.6, 1.0); // le même que dans histoire.js

const seul = p => p.joueurs().length < 2, pres = (P, q, r) => !!P && Math.hypot(P[0] - q[0], P[1] - q[1]) < r, loin = (o, q) => Math.hypot(o.x - q[0], o.z - q[1]);
/** On voit cet homme faire ce geste, déjà bien avancé, à portée de q. */
const fait = (p, n, g, f, q, r = 1.5) => { const P = p.positions(n); return pres(P, q, r) && P[4] === g && P[5] >= f; };
const hote = p => p.joueurs()[0]?.id;

// ---------- l'après-midi : le bois des feux
/** Combien de brassées il reste aux joueurs : une est à Marcel tant qu'il ne l'a pas prise. */
export const reste = H => Math.max(0, H.tas - ((H.mb || 0) < 2 ? 1 : 0));
/** Marcel prend sa brassée au tas, et monte son feu. */
export function bois(p, dt) {
  const G = p.G, H = G.h, F = CLAIRIERE.feux[MARCEL], M = G.o.find(o => o.k === 'g' && o.i === MARCEL), va = n => { H.mb = n; H.tmb = 0; p.sale(); };
  if (H.mb === 3) return; H.tmb = (H.tmb || 0) + dt;
  if (M?.e === 'monte') va(3); // une partie d'avant : ce feu-là est déjà fait
  else if (!H.mb) { if (H.tf > 2.5) va(1); }
  else if (H.mb === 1) { if (fait(p, 'Marcel', 'prend', .45, CLAIRIERE.tas) || H.tmb > 20) { H.tas = Math.max(0, H.tas - 1); G.o.push({ id:820, k:'g', e:'main', p:'Marcel', i:MARCEL }); va(2); } }
  else if (!M || fait(p, 'Marcel', 'range', .5, F) || H.tmb > 25) { if (M) Object.assign(M, { e:'monte', p:null, x:F[0], z:F[1] }); va(3); p.ev('bois', { x:F[0], z:F[1] }); p.dit('Marcel', 'Celui-là, je l’ai monté.', .3, { a:'joueur' }); }
}
/** L'avion est loin : Paulo rallume le feu du camp. */
export function rallume(p, dt) {
  const G = p.G, H = G.h, F = [L.FEU.x, L.FEU.z]; if (H.rl !== 1) return; H.trl = (H.trl || 0) + dt;
  if (G.feu === 1 || fait(p, 'Paulo', 'range', .5, F) || H.trl > 16) { H.rl = 2; G.feu = 1; p.ev('bois', { x:F[0], z:F[1] }); p.sale(); }
}

// ---------- la nuit : la lampe, puis les feux
/** Baptiste vient vers celui qui fera la lettre ; le voilà devant lui ; elle passe d'une main à l'autre (leon.js, ATTENTE). */
export const tend = p => { p.G.h.lo = 1; p.sale(); return true; };
export const devant = p => { const B = p.positions('Baptiste'), J = p.positions(hote(p)); return !!J && pres(B, J, 1.75); };
export const donne = p => { const H = p.G.h; if (!H.lp) { H.lo = H.lp = 1; p.sale(); } return true; };
/** Pour chaque feu, celui qui l'allume, et combien de secondes après avoir entendu le moteur. À deux, celui qui n'a pas la lampe a les deux premiers pour lui ; s'il traîne, Marcel les fait. */
export const ALLUMEURS = duo => duo ? [['Marcel', 24], ['Marcel', 24], ['Léon', 3.2], ['Gaspard', 4.4]] : [['Marcel', 4.4], ['Baptiste', 3.2], ['Léon', 2.6], ['Gaspard', 3.6]];
function met(p, i, on) { const H = p.G.h, [x, z] = CLAIRIERE.feux[i]; H.feux[i] = on; p.ev(on ? 'allume' : 'vapeur', { x, z, i, neige:on ? 0 : 1 }); p.sale(); }
export function allume(p) { const H = p.G.h; ALLUMEURS(!seul(p)).forEach(([n, t], i) => { if (!H.feux[i] && H.tm > t && (fait(p, n, 'range', .5, CLAIRIERE.feux[i]) || H.tm > t + TARD)) met(p, i, 1); }); }

// ---------- après la chute : les feux d'abord, puis les containers
/** Qui éteint quoi, décidé ici et lu par les deux machines. Baptiste a les deux du fond, l'un pendant qu'on porte Léon, l'autre en criant ; les deux premiers sont aux joueurs, et seul, Marcel en fait un. */
export function eteint(p) {
  const G = p.G, H = G.h, F = H.feux, X = H.ex ||= {}, B = G.o.find(o => o.k === 'B'), pour = (n, i) => { const v = i != null && F[i] ? i : -1; if ((X[n] ?? -1) !== v) { X[n] = v; p.sale(); } }; if (!(H.le >= 4)) return;
  if (H.le === 4) pour('Baptiste', B?.e === 'deux' ? 3 : null);
  else {
    if (!H.fe && F.some(Boolean) && (p.silence() > .5 && H.tl > 3 || H.tl > 11)) { H.fe = 1; p.dit('Baptiste', 'Les feux, maintenant ! On nous voit de toute la vallée.', .1); if (seul(p)) p.dit('Émile', 'Je reste avec lui.', .5, { a:'joueur' }); p.sale(); }
    pour('Baptiste', F[3] ? 3 : F[2] && H.tl > 5 ? 2 : H.tl > 34 ? F[1] ? 1 : 0 : null); pour('Marcel', !seul(p) || !H.fe ? null : F[1] ? 1 : H.tl > 24 ? 0 : null);
    if (!H.nu && F.every(f => !f)) { H.nu = 1; p.dit('Baptiste', 'Voilà. On n’y voit plus rien, et eux non plus.', .8); p.dit('Baptiste', 'Aux containers, maintenant. Vite.', 1, { si:'caisses' }); p.sale(); }
    if (H.tl > 80) F.forEach((f, i) => { if (f) met(p, i, 0); });
    // en passant près du brancard
    if (H.tl > 14 && p.silence() > 1.2 && p.joueurs().some(j => pres(p.positions(j.id), [L.BRANCARD.x, L.BRANCARD.z], 2.8))) p.une('sauver', 'Léon', 'Je ne vais pas me sauver, va.', 0, { v:4, a:'joueur' });
    if (seul(p) && H.tl > 24 && p.silence() > 1.2 && pres(p.positions(hote(p)), [L.BRANCARD.x, L.BRANCARD.z], 3)) p.une('froid', 'Émile', 'Il a froid. Je lui ai donné ma couverture.', 0, { v:4, a:'joueur' });
  }
  for (const n in X) { const i = X[n]; if (i >= 0 && F[i] && fait(p, n, 'range', .5, CLAIRIERE.feux[i])) met(p, i, 0); }
}
/** Le container dont Paulo et Gaspard s'occupent : le premier pendant qu'on porte Léon, puis celui de l'accident. */
export const leur = G => [900, 902, G.h.p9 ? NOTRE : 0].map(i => G.o.find(o => o.id === i)).find(o => o && o.e !== 'cache' && o.e !== 'tombe') || null;
/** Paulo prend un bout, Gaspard l'autre (histoire.js, deux), et ils vont à l'abri. rang : le mettre sous la toile. */
export function paire(p, dt, rang) {
  const G = p.G, H = G.h, o = leur(G), N = G.o.find(o => o.id === NOTRE); if (!o || !(H.le >= 4)) return; const a = o.id + o.e; H.tp = H.pe === a ? (H.tp || 0) + dt : 0; H.pe = a;
  if (o.e === 'sol' && H.le >= 5) { if (L.bouts(o).some(q => fait(p, 'Paulo', 'prend', .45, q, .7)) || H.tp > 22) { Object.assign(o, { e:'attend', p:'Susz', ta:0, tb:0 }); if (o.id === 902) p.une('ane', 'Paulo', 'Ça pèse un âne mort !', .3, { a:'Gaspard' }); p.sale(); } }
  else if (o.e === 'attend' && o.p === 'Susz') { if (H.tp > 14) { Object.assign(o, { e:'deux', p2:'Leon' }); p.sale(); } }
  else if (o.e === 'deux' && o.p === 'Susz') {
    if (o.id === 902 && H.tp > 1.2) p.une('ane2', 'Gaspard', 'Un âne mort, j’en ai porté un. C’était plus facile.', 0, { v:6, a:'Paulo' });
    // l'entrée de l'abri est étroite : les joueurs passent d'abord
    const w = N?.e === 'deux' && N !== o && loin(o, CACHE) > 5.5 && loin(N, CACHE) < loin(o, CACHE) + 3 ? 1 : 0; if (w !== (H.pw || 0)) { H.pw = w; p.sale(); } if (w) H.tp = Math.min(H.tp, 30);
    if (H.tp > 50) rang(o); }
}
/** Un container vient d'être rangé : on laisse aux deux hommes le temps de le poser. */
export const libre = p => !(p.t - (p.tca ?? -99) < ECART);
/** Ce qu'on se dit en portant, quand les deux paires sont à portée de voix. */
export function route(p) {
  const G = p.G, o = i => G.o.find(o => o.id === i), A = o(NOTRE), B = o(902); if (A?.e !== 'deux' || !seul(p) || !B) return; const P = p.positions('Paulo'); if (!pres(P, [A.x, A.z], 9)) return;
  if (p.silence() > 1.6) { p.une('four1', 'Paulo', 'Cinq minutes avant, il me parlait de son four.', 0, { a:'Marcel' }); p.une('four2', 'Marcel', 'Il le rallumera, son four. Allez, avance.', .2, { a:'Paulo' }); }
}
/** Seul, Paulo roule la première soie, à côté du joueur qui roule la sienne. */
export function soie(p, dt) {
  const H = p.G.h, s = H.soie[0]; if (!s || s.roule || !seul(p) || leur(p.G) || !(H.remplis >= 2)) return; H.ts0 = (H.ts0 || 0) + dt;
  if (fait(p, 'Paulo', 'prend', .5, [s.x, s.z]) || H.ts0 > 30) { s.roule = 1; p.une('soie1', 'Paulo', 'De la soie, de la vraie. Ma mère en ferait dix chemises.', .4, { a:'joueur' }); p.une('soie2', 'Gaspard', 'On la cache. Au matin, l’avion allemand cherchera du blanc.', .6); p.sale(); }
}
export function act(p, m, id, P) {
  const G = p.G, H = G.h;
  if (m.a === 'lampe') { if (H.etape === 'attente' && H.lo && !H.lp && id === hote(p) && pres(P, p.positions('Baptiste') || P, 2.6)) donne(p); return true; }
  if (m.a === 'allume') { const i = m.i, F = CLAIRIERE.feux[i]; if (H.etape === 'attente' || !F || !pres(P, F, 2)) return true; const on = H.etape === 'largage' ? 0 : 1; if (on !== (H.feux[i] ? 1 : 0)) met(p, i, on); return true; }
  return false;
}
/** La nuit commence : rien n'est encore fait. */
export const neuve = H => Object.assign(H, { lo:0, lp:0, fe:0, nu:0, ex:{}, pw:0, p9:0, tp:0, pe:'', ts0:0, rl:2 });
