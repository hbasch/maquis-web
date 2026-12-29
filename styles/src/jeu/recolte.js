// La récolte de l'arrivée au camp (PRD v3, moment 2) : du bois mort pour le feu, un sapin mort à abattre et à porter à deux,
// des branches de sapin pour dormir. L'ordre est libre ; ce qu'on rapporte décide de la nuit. Seul l'hôte fait tourner ces règles.
// Les lieux (branches tombées, sapins à branches basses) viennent du décor dessiné : p.lieux = { branches:[{ x, z, sec, n, a }], sapins:[{ x, z, r }] }.
import * as L from './lieux.js';
import { SEUIL } from './guide.js';

export const PLEIN = { m:6, r:3 }; // ce qu'on tient dans les bras : branches mortes, brassées de sapin
export const PAR_SAPIN = 2; // brassées qu'on peut prendre sur un même arbre
export const COUPS = 5; // bons coups de hache pour abattre
export const CHUTE = 2.9; // secondes entre le dernier coup et le sol
export const NUIT = { baisse:560, fin:680 }; // le jour baisse, puis on n'y voit plus : tout le monde au feu
export const TIEDE = 90, CHAUFFE = 2.6; // après s'être chauffé les mains (en secondes, au feu), on travaille plus vite ce temps-là
export const BAIES = 3; // poignées de baies d'églantier pour que chacun ait sa tisane
export const SECOND = 'Gaspard'; // seul au camp : celui qui prend la scie quand le joueur la laisse
const besoins = n => n > 1 ? { m:18, r:9 } : { m:12, r:6 }; // deux pleines brassées chacune seul, trois à deux
const pres = (P, q, r) => P && Math.hypot(P[0] - q[0], P[1] - q[1]) < r;

/** L'état de la récolte : besoins, branches prises, brassées par sapin, feu [sec, trempé], lits, sapin mort, mains chaudes (secondes qui restent, par joueur). */
export const neuf = n => ({ bes:besoins(n), sp:[], sa:{}, b:[0, 0], l:0, a:{ e:'debout', n:0 }, t:0, eg:[], po:{}, ti:0, li:0, cb:0, ph:0, pb:0, pc:0, ch:{} }); // li : le lièvre, 0 au collet, 1 on le porte, 2 sur la table de Marcel ; cb : le sac de charbon, 0 au four, 1 on le porte, 2 près du feu
/** Tout est rentré : pour les essais qui sautent ce moment. */
export const faite = n => { const r = neuf(n); r.b = [r.bes.m, 0]; r.l = r.bes.r; r.a = { e:'chevalet', n:1 }; return r; };
export const bois = r => r.b[0] + r.b[1];
export const pile = G => G.o.filter(o => o.k === 'd' && o.e === 'pile').length;
/** Les branches du sapin mort n'existent qu'une fois l'arbre à terre. */
export const dispo = (r, q, i) => !r.sp.includes(i) && (!q.a || r.a.e === 'sol' || r.a.e === 'chevalet');
export const complet = G => !G.r || bois(G.r) >= G.r.bes.m && G.r.l >= G.r.bes.r;
/** Assez de bois pour tenir jusqu'au matin ? */
export const assez = G => !G.r || charbon(G) || bois(G.r) >= G.r.bes.m * .75 && pile(G) >= 6;
/** Le charbon des charbonniers est au camp : il chauffe jusqu'au matin, sans fumée. */
export const charbon = G => G.r?.cb === 2;
/** Trop de bois trempé dans le feu : il fume. Avec du charbon, on laisse le bois trempé de côté. */
export const fume = G => !!G.r && !charbon(G) && G.r.b[1] >= SEUIL;
/** Des lits de sapin et une toile fermée gardent la chaleur, même sans feu. */
export const lits = G => !!G.r && G.r.l >= G.r.bes.r && G.clous.every(c => c === 1);
/** Les idées en plus dont on a parlé et qui attendent : jamais plus de deux, sinon la liste s'allonge à mesure qu'on travaille. */
export const ouverts = G => { const r = G.r; return (r.ph && !r.pb && bois(r) < r.bes.m ? 1 : 0) + (r.eh && r.ti < BAIES ? 1 : 0) + (r.lh && r.li < 2 ? 1 : 0) + (r.fh && !r.cb ? 1 : 0); };
/** Ce que la première nuit a trouvé au camp, pour le bilan. */
export const compte = G => ({ m:bois(G.r), t:G.r.b[1], l:G.r.l, b:pile(G), feu:G.choix === 'feu', tient:assez(G), fume:G.choix === 'feu' && fume(G), lits:lits(G), ti:tisane(G), li:G.r.li === 2, cb:charbon(G) });
/** Assez de baies pour tout le monde : la tisane réchauffe et calme la toux. */
export const tisane = G => !!G.r && G.r.ti >= BAIES;
export const hache = G => G.o.find(o => o.k === 'H');
/** La hache est-elle au billot, libre pour fendre ? */
export const hacheLibre = G => !hache(G);

/** L'arbre est à terre, on n'en a plus besoin : dans la souche si elle est à portée, sinon dans le dos. */
function range(p, h, id) { const S = L.SAPIN; if (pres(p.positions(id), [S.x, S.z], 2.3)) { Object.assign(h, { e:'souche', p:null }); p.ev('plante', { x:S.x, z:S.z, id }); } else Object.assign(h, { e:'dos', de:id, p:null }); }

export function pas(p, dt) {
  const G = p.G, r = G.r; if (!r) return; r.t += dt; const a = r.a, H = hache(G);
  if (a.e === 'tombe' && (p.chute = (p.chute || 0) + dt) > CHUTE) { a.e = 'sol'; const S = L.SAPIN; G.o.push({ id:711, k:'T', gros:1, e:'sol', p:null, x:S.bille[0], z:S.bille[1], r:S.ry }); p.ev('chute', { x:S.bille[0], z:S.bille[1] }); p.dit('Paulo', 'Sec comme un os, il s’est brisé en tombant. Le tronc au chevalet, à deux. Les branches, au feu.', 1.6, { si:'bille' }); p.sale(); }
  // une fois l'arbre à terre, on la plante dans la souche ; loin d'elle, on la passe dans le dos. Elle retrouve le billot quand on revient au camp, ou quand la bille est au chevalet
  if (H && (a.e === 'sol' || a.e === 'chevalet') && H.e === 'main' && (p.dos = (p.dos || 0) + dt) > 1.0) { range(p, H, H.p); p.sale(); }
  if (H && H.e === 'souche' && a.e === 'chevalet') { G.o.splice(G.o.indexOf(H), 1); p.sale(); }
  if (H && H.e === 'dos') { const P = p.positions(H.de); if (!P || pres(P, [L.BILLOT.x, L.BILLOT.z], 3.4)) { G.o.splice(G.o.indexOf(H), 1); p.sale(); } }
  const T = G.o.find(o => o.k === 'T'); if (T && T.e === 'deux' && (pres([T.x, T.z], [L.SCIE.x, L.SCIE.z], 1.75) || pres(p.positions(T.p), [L.SCIE.x, L.SCIE.z], 1.55) || T.p2 && pres(p.positions(T.p2), [L.SCIE.x, L.SCIE.z], 1.55)) /* le premier des deux est au chevalet : il s'y pose, sans chercher l'endroit */) { G.o.splice(G.o.indexOf(T), 1); a.e = 'chevalet'; p.dit('Paulo', p.joueurs().length > 1 ? 'C’est bon, il tient. Prenez chacun une poignée de la scie, et débitez le tronc.' : 'C’est bon, il tient. Prends l’autre poignée de la scie, on débite le tronc.', 2.6, { si:'scie' }); p.sale(); }
  const plus = ouverts(G) < 2; if (plus && r.t > 105 && !r.eh && !G.av && a.e !== 'tombe') { r.eh = 1; if (!r.eg.length) p.dit('Marcel', 'Si tu vois de l’églantier, rapporte les baies. En tisane, ça tient la gorge.', 0, { v:25, re:1 }); }
  else if (plus && r.t > 145 && !r.lh && !G.av && a.e !== 'tombe') { r.lh = 1; if (!r.li) p.dit('Gaspard', 'J’ai posé un collet, hier, au bout des traces de lièvre. Va voir s’il a pris.', 0, { v:25, re:1 }); p.sale(); }
  else if (plus && r.t > 200 && !r.fh && !G.av && a.e !== 'tombe') { r.fh = 1; if (!r.cb) p.dit('Gaspard', 'Derrière le poêle, après les petits sapins, il y a un four de charbonniers. Va voir s’il reste du charbon.', 0, { v:25, re:1 }); p.sale(); }
  if (r.t > 32 && !r.bh && !G.av && a.e !== 'tombe') { r.bh = 1; if (!r.sp.some(i => p.lieux?.branches[i]?.h)) p.dit('Gaspard', 'Les branches basses des sapins sont mortes, et bien sèches. Casse-les sur le tronc, ça prend tout seul.', 0, { v:25, re:1 }); }
  for (const id in r.ch ||= {}) if ((r.ch[id] -= dt) <= 0) { delete r.ch[id]; p.sale(); }
  if (r.t > 100 && !G.av && !Object.keys(r.ch).length && p.joueurs().some(j => !G.o.some(o => o.p === j.id) && pres(p.positions(j.id), [L.FEU.x, L.FEU.z], 2.6))) p.une('ch', 'Marcel', 'Approche, chauffe-toi les mains. Avec les doigts raides, on ne fait rien de bon.', .1, { v:12 });
  aide(p, dt); rentre(p, dt); releve(p, dt); pic(p, dt);
  if (r.t > NUIT.baisse && !r.bas && !G.av) { r.bas = 1; p.dit('Baptiste', 'Le jour baisse. Finissez ce que vous avez en main.', 0); p.sale(); }
}
const voit = P => { if (!pres(P, L.PIC.p, 4.9)) return false; const [u, v] = L.dansAbri(P[0], P[1]); return !(v > -.2 && v < 3 && u > -3 && u < 3.1); }; // derrière les rondins de l'abri, il ne nous voit pas
/** Le pic noir, au bout de l'abri : une salve toutes les demi-minutes, et il s'envole dès qu'on arrive au pied de son arbre. On l'entend d'abord ; Marcel dit ensuite ce que ça veut dire.
 *  r.pc : il est parti ; r.ph : Marcel en a parlé ; r.pb : on a pris du bois là-bas. */
function pic(p, dt) {
  const G = p.G, r = G.r; if (r.pc || G.av || G.h?.tait || r.a.e === 'tombe') return; if (p.joueurs().some(j => voit(p.positions(j.id)))) { r.pc = 1; p.ev('envol'); p.sale(); return; }
  if ((p.tape = (p.tape ?? 15) - dt) > 0) return; p.tape = 23 + 11 * Math.random(); p.ev('tape');
  if (r.t > 52 && !r.ph) { r.ph = 1; if (!r.pb && bois(r) < r.bes.m) p.dit('Marcel', 'Tu entends taper ? C’est un pic noir, sur un arbre mort. Là-bas, le bois est bien sec.', 3.0, { v:10, re:1 }); p.sale(); }
}
/** Paulo est à côté depuis cinq secondes et n'a pas fait son geste : un joueur est planté à sa place. On compte le geste quand même, rien ne doit s'arrêter là. */
const traine = (p, S, q, dt, r = 1.4) => (p.att = pres(S, q, r) ? (p.att || 0) + dt : 0) > 5;
/** Deux rondins fendus, tu as compris le geste : à partir du troisième, Paulo les apporte et les pose sur le billot. r.pl : celui dont il s'occupe. */
export const PRIS = .45, POSE = .54; // où en sont ses gestes quand sa main se ferme, et quand elle lâche (corps.js, TRAIT)
function aide(p, dt) {
  const G = p.G, r = G.r, S = p.positions('Paulo'), mien = () => G.o.find(o => o.id === r.pl && o.k === 'b'); if (r.a.e !== 'chevalet' || G.coupes < L.COUPES || !S || G.av || G.h && !G.avFait) return; const o = r.pl != null && mien();
  if (r.pl != null && (!o || o.e === 'billot' || o.e === 'main' && o.p !== 'Paulo')) { r.pl = null; p.sale(); return; } // quelqu'un l'a pris avant lui
  if (!o) { if (G.o.filter(q => q.k === 'd').length < 4) return; const l = G.o.filter(q => q.k === 'b' && q.e === 'sol').map(q => [Math.hypot(q.x - S[0], q.z - S[1]), q]).sort((a, b) => a[0] - b[0])[0]; if (l) { r.pl = l[1].id; p.sale(); } return; }
  if (p.silence() > 2 && p.joueurs().some(j => pres(p.positions(j.id), [L.BILLOT.x, L.BILLOT.z], 3.4))) /* pas au milieu de la leçon du Lebel */ p.une('pl', 'Paulo', 'Toi, tu fends. Moi, je t’apporte les rondins.', .2);
  if (o.e === 'sol' && (S[4] === 'prend' && S[5] >= PRIS && pres(S, [o.x, o.z], .9) || traine(p, S, [o.x, o.z], dt))) { p.att = 0; o.e = 'main'; o.p = 'Paulo'; p.ev('bois', { x:o.x, z:o.z }); p.sale(); }
  else if (o.e === 'main' && !G.o.some(q => q.e === 'billot') && (S[4] === 'pose' && S[5] >= POSE || traine(p, S, [L.BILLOT.x, L.BILLOT.z], dt, 2.4))) { p.att = 0; Object.assign(o, { e:'billot', p:null, x:L.BILLOT.x, z:L.BILLOT.z, n:0 }); r.pl = null; p.ev('bois', { x:L.BILLOT.x, z:L.BILLOT.z }); p.sale(); }
}
/** Seul, deux coupes suffisent pour apprendre : si l'on quitte la scie, Gaspard prend la place et finit avec Paulo. */
export const passe = (G, n) => !!G.r && n === 1 && G.r.a.e === 'chevalet' && G.coupes >= 2 && G.coupes < L.COUPES;
function releve(p, dt) {
  const G = p.G; if (!passe(G, p.joueurs().length) || G.av) { p.seulT = 0; return; } const J = p.joueurs()[0].id;
  if ((G.g === J || G.d === J) && G.coupes === 2) p.une('g2', SECOND, 'Laisse-moi ta place, petit. Je finis avec Paulo.', 1.1, { v:8 });
  if (G.g || G.d) { p.seulT = 0; return; } if ((p.seulT = (p.seulT || 0) + dt) > .7) { G.g = SECOND; G.d = 'Paulo'; p.sale(); }
}
/** Tout est fendu : Paulo rentre les bûches avec toi, par brassées de quatre. r.br : la bûche qu'il va prendre, ou 'pile' quand il a les bras pleins. */
function rentre(p, dt) {
  const G = p.G, r = G.r, S = p.positions('Paulo'), D = G.o.filter(o => o.k === 'd'); if (r.a.e !== 'chevalet' || D.length < L.N_BILLETS * 2 || !S || G.av || G.h && !G.avFait) return;
  const mains = D.filter(o => o.p === 'Paulo'), sol = D.filter(o => o.e === 'sol'), loin = o => Math.hypot(o.x - S[0], o.z - S[1]), n = typeof r.br === 'number' ? D.find(o => o.id === r.br) : null, [, , , , g, f] = S;
  if (p.brf && !(g === p.brf && f > .3)) p.brf = null; // un geste ne compte qu'une fois
  if (r.br == null || n && n.e !== 'sol') { const v = mains.length < 4 && sol.length ? sol.sort((a, b) => loin(a) - loin(b))[0].id : mains.length ? 'pile' : null; if (v !== (r.br ?? null)) { r.br = v; p.sale(); } return; }
  if (p.silence() > 2 && p.joueurs().some(j => pres(p.positions(j.id), S, 6))) p.une('pr', 'Paulo', 'Je prends l’autre moitié des bûches. À deux, c’est vite rentré.', .2);
  if (p.brf) return;
  if (n && (g === 'prend' && f >= PRIS && pres(S, [n.x, n.z], .9) || traine(p, S, [n.x, n.z], dt))) { p.att = 0; p.brf = g; for (const o of [n, ...sol.filter(o => o !== n && Math.hypot(o.x - n.x, o.z - n.z) < .9).sort((a, b) => loin(a) - loin(b))].slice(0, Math.min(2, 4 - mains.length))) { o.e = 'main'; o.p = 'Paulo'; } p.ev('bois', { x:n.x, z:n.z }); r.br = null; p.sale(); }
  else if (r.br === 'pile' && (g === 'range' && f >= .5 && pres(S, L.PILE.porte, 1.2) || traine(p, S, L.PILE.porte, dt, 1.7))) { p.att = 0; p.brf = g; for (const o of mains) { const k = pile(G); Object.assign(o, { e:'pile', p:null, n:k, ...L.casePile(k) }); } p.ev('bois', { x:S[0], z:S[1], n:mains.length }); r.br = null; p.sale(); }
}
/** La nuit est tombée avant la fin : on s'arrête là, ce qui manque se paiera cette nuit. */
export const nuit = G => !!G.r && G.r.t > NUIT.fin;
/** Le soir commence : on ne garde rien de la récolte dans les mains, et le feu brûle ce qu'on lui a donné. */
export function soir(p) {
  const G = p.G; if (!G.r) return; for (const b of [G.g, G.d]) if (b) p.sort(b); for (const o of G.o) if (o.p === 'Paulo') { o.e = 'sol'; o.p = null; } G.r.pl = G.r.br = null; if (G.o.some(o => o.k === 'h' && o.e !== 'table')) G.r.li = 2; if (G.o.some(o => o.k === 'w')) G.r.cb = 2; /* rapportés au feu en courant */ G.o = G.o.filter(o => !'mrHThw'.includes(o.k)); if (G.r.a.e === 'tombe') G.r.a.e = 'sol'; if (!charbon(G)) G.mouille += G.r.b[1];
}
/** Ce que Baptiste dit en s'asseyant. */
export const mot = G => charbon(G) ? 'On a du charbon de bois. Le feu tiendra jusqu’au matin, et il ne fumera pas.' : fume(G) ? 'Il y a trop de bois trempé dans ce feu. Il va fumer toute la nuit.' : !assez(G) ? 'On n’a pas rentré assez de bois. Il ne tiendra pas jusqu’au matin.' : 'Le bois est sec, et il y en a assez. Vous avez bien travaillé.';

export function act(p, m, id, main, P) {
  const G = p.G, r = G.r; if (!r || G.ph !== 'travail') return; const a = r.a, B = p.lieux?.branches || [], S = p.lieux?.sapins || [];
  // un geste qui veut les deux mains range la hache dans le dos quand l'arbre est à terre
  const h = main.find(o => o.k === 'H'); if (h && a.e !== 'debout' && a.e !== 'tombe' && m.a !== 'quitte') { range(p, h, id); main.splice(main.indexOf(h), 1); }
  if (m.a === 'ramasse') { const q = B[m.i]; if (!q || !dispo(r, q, m.i) || !pres(P, [q.x, q.z], 1.9)) return; let f = main.find(o => o.k === 'm'); if (main.length && !f || f && f.n >= PLEIN.m) return; if (!f) { f = { id:p.nr = (p.nr || 720) + 1, k:'m', e:'main', p:id, n:0, h:0 }; G.o.push(f); } const n = Math.min(q.n || 1, PLEIN.m - f.n); f.n += n; if (!q.sec) f.h += n; if (q.pic) f.pi = r.pb = 1; r.sp.push(m.i); p.ev('ramasse', { x:q.x, z:q.z, id, n, h:q.sec ? 0 : 1, ...(q.h ? { y:q.h } : {}) }); p.sale(); }
  if (m.a === 'chauffe') { if (main.length || !pres(P, [L.FEU.x, L.FEU.z], 2.3)) return; (r.ch ||= {})[id] = TIEDE; p.ev('chaud', { id }); p.sale(); }
  if (m.a === 'casse') { const q = S[m.i]; if (!q || (r.sa[m.i] || 0) >= PAR_SAPIN || !pres(P, [q.x, q.z], q.r + 1.4)) return; let f = main.find(o => o.k === 'r'); if (main.length && !f || f && f.n >= PLEIN.r) return; if (!f) { f = { id:p.nr = (p.nr || 720) + 1, k:'r', e:'main', p:id, n:0 }; G.o.push(f); } f.n++; r.sa[m.i] = (r.sa[m.i] || 0) + 1; p.ev('casse', { x:P[0], z:P[1], id, i:m.i }); p.sale(); }
  if (m.a === 'nourrit') { const f = main.find(o => o.k === 'm'); if (!f || !pres(P, [L.FEU.x, L.FEU.z], 2.6)) return; const av = bois(r); r.b[0] += f.n - f.h; r.b[1] += f.h; G.o.splice(G.o.indexOf(f), 1); p.ev('nourrit', { x:L.FEU.x, z:L.FEU.z, n:f.n, h:f.h, id });
    if (f.h) p.une('rm1', 'Marcel', 'Ton bois est trempé. Il fume, et on nous voit de la vallée. Prends-le sous les sapins, il est sec.', .5, { re:1 });
    const pi = f.pi && !f.h && !r.pd; if (pi) { r.pd = 1; p.une('rp2', 'Marcel', 'Il est bien sec, ce bois. Tu as suivi le pic noir ?', .6); }
    if (av < r.bes.m && bois(r) >= r.bes.m) p.une('rm2', 'Marcel', 'Avec ça, le feu tiendra jusqu’au matin.', f.h ? 5 : pi ? 4.4 : .6, { re:1 }); p.sale(); }
  if (m.a === 'etale') { const f = main.find(o => o.k === 'r'); if (!f || !pres(P, L.LITIERE.p, 2.6)) return; const av = r.l; r.l += f.n; G.o.splice(G.o.indexOf(f), 1); p.ev('etale', { x:L.LITIERE.p[0], z:L.LITIERE.p[1], n:f.n, id }); if (!av) p.une('rr1', 'Gaspard', 'Du sapin sous le dos, c’est bien. Sur la terre, on gèle toute la nuit.', .5, { re:1 }); if (av < r.bes.r && r.l >= r.bes.r) p.une('rr2', 'Gaspard', 'Ça, ce sont de bons lits. Même sans feu, on ne gèlera pas cette nuit.', av ? .5 : 4, { re:1 }); p.sale(); }
  if (m.a === 'hache' && a.e === 'debout' && !main.length && hacheLibre(G) && !G.o.some(o => o.e === 'billot')) { G.o.push({ id:710, k:'H', e:'main', p:id }); p.une('ra1', 'Paulo', 'Le sapin mort, au bord de la clairière. L’entaille est faite de l’autre côté : tape en face, toujours au même endroit.', .3, { si:'entaille' }); p.sale(); }
  if (m.a === 'abat' && a.e === 'debout' && main.some(o => o.k === 'H') && pres(P, L.SAPIN.pied, 1.2)) { const net = m.q > .78; a.n = Math.min(1, a.n + (net ? 1 : m.q * .45) / COUPS); if (a.n > .985) a.n = 1; p.ev('entaille', { x:L.SAPIN.x, z:L.SAPIN.z, net, id }); if (a.n >= 1) { a.e = 'tombe'; p.chute = 0; p.ev('craque', { x:L.SAPIN.x, z:L.SAPIN.z }); p.dit('Paulo', 'Il part ! Reculez !', .05, { u:1 }); } else if (!net && m.q < .5) p.une('ra2', 'Paulo', 'Laisse la hache partir jusqu’au bout avant de frapper.', .3, { si:'debout' }); p.sale(); }
  if (m.a === 'saisir' && m.id === 711 && main.every(o => 'mr'.includes(o.k))) { const T = G.o.find(o => o.k === 'T'); if (!T || !pres(P, [T.x, T.z], 2.6)) return; for (const o of main) pose(p, o, id); if (T.e === 'sol') { T.e = 'attend'; T.p = id; T.ta = 0; if (p.joueurs().length > 1) p.dit('Paulo', 'Trop lourd, tout seul. Il faut quelqu’un à l’autre bout.', 0, { si:'attend' }); } else if (T.e === 'attend' && T.p !== id) { T.e = 'deux'; T.p2 = id; } p.sale(); }
  if (m.a === 'cueille') { const q = L.EGLANTIERS[m.i]; if (!q || r.eg.includes(m.i) || main.length || !pres(P, q, 2)) return; r.eg.push(m.i); r.po[id] = (r.po[id] || 0) + 1; p.ev('cueille', { x:P[0], z:P[1], id, i:m.i }); p.sale(); }
  if (m.a === 'tisane') { const n = r.po[id] || 0; if (!n || !pres(P, L.MARMITE.p, 2.6)) return; const av = r.ti; r.ti += n; r.po[id] = 0; p.ev('tisane', { x:L.FEU.x, z:L.FEU.z, id, n }); if (av < BAIES && r.ti >= BAIES) p.dit('Marcel', 'Avec ça, il y aura de la tisane pour tout le monde.', .6); else if (!av) p.une('re2', 'Marcel', 'Des gratte-culs ! Ne ris pas, c’est leur nom. Il m’en faudrait encore.', .6); p.sale(); }
  if (m.a === 'lievre') { if (r.li || main.length || !pres(P, L.LIEVRE.p, 2)) return; r.li = 1; G.o.push({ id:712, k:'h', e:'main', p:id }); p.ev('lievre', { x:L.LIEVRE.p[0], z:L.LIEVRE.p[1], id }); p.sale(); }
  if (m.a === 'marcel') { const o = main.find(o => o.k === 'h'); if (!o || !pres(P, L.LIEVRE.pose, 2.4)) return; Object.assign(o, { e:'table', p:null }); r.li = 2; p.ev('range', { x:L.LIEVRE.pose[0], z:L.LIEVRE.pose[1], id }); p.dit('Marcel', 'Un beau lièvre ! Ce soir, il y aura de la viande dans la soupe.', .5); p.sale(); }
  if (m.a === 'charbon') { if (r.cb || main.length || !pres(P, L.CHARBON.sac, 2)) return; r.cb = 1; G.o.push({ id:713, k:'w', e:'main', p:id }); p.ev('charbon', { x:L.CHARBON.sac[0], z:L.CHARBON.sac[1], id }); p.sale(); }
  if (m.a === 'sac') { const o = main.find(o => o.k === 'w'); if (!o || !pres(P, L.CHARBON.pose, 2.4)) return; G.o.splice(G.o.indexOf(o), 1); r.cb = 2; p.ev('sac', { x:L.CHARBON.pose[0], z:L.CHARBON.pose[1], id }); p.dit('Marcel', 'Du charbon de bois ! Ça chauffe toute la nuit, et ça ne fume pas.', .5); p.sale(); }
  if (m.a === 'reprend') { const q = G.o.find(o => o.id === m.id); if (!q || q.e !== 'sol' || main.length || !pres(P, [q.x, q.z], 2)) return; q.e = 'main'; q.p = id; p.sale(); }
}
/** On lâche ce qu'on tient : le bois et le sapin restent par terre, la hache retourne au billot, la bille reste où elle est. Rend vrai si c'est fait ici. */
export function pose(p, o, id) {
  const G = p.G; if (!'mrHThw'.includes(o.k)) return false;
  if (o.k === 'H') G.o.splice(G.o.indexOf(o), 1);
  else if (o.k === 'T') { const P = p.positions(o.p), Q = o.p2 && p.positions(o.p2); if (P && Q) o.r = Math.atan2(P[1] - Q[1], Q[0] - P[0]); o.e = 'sol'; o.p = o.p2 = null; } // dans l'axe des deux porteurs
  else { const P = p.positions(id) || [0, 2.4, 0]; Object.assign(o, { e:'sol', p:null, x:P[0] + Math.sin(P[2]) * .6, z:P[1] + Math.cos(P[2]) * .6, r:P[2] + 1.4 }); }
  p.sale(); return true;
}
