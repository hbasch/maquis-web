// Tenir le sentier (PRD v3, moment 7) : chacun sa Sten et les chargeurs remplis la veille, chacun son tour, et le Lebel pour finir.
// Seul l'hôte fait tourner ces règles. H.arm[id] = { b:coups dans le chargeur, c:chargeurs pleins en réserve, ej:1 chargeur retiré,
// enr:1 puis 2 enrayée, n:rafales tirées, l:1 au Lebel, k:1 culasse à manœuvrer }. H.ech : l'échange, « à l'autre de tenir ».
import { boiteFaite } from './vider.js';
export const POSTE = [-1.9, 8.6], AXE = [-.184, .983], RY = Math.atan2(-.184, .983); // où l'on se met à genou ; par où descend le sentier
/** Un point repéré depuis le poste : d mètres vers le bas du sentier, l mètres sur la gauche de celui qui le tient. */
export const lieu = (d, l) => [POSTE[0] + AXE[0] * d + AXE[1] * l, POSTE[1] + AXE[1] * d - AXE[0] * l];
export const MARCEL = lieu(.06, 1.72), RELAIS = lieu(0, -1.1), REMPLIT = lieu(-1.5, 1.9); // Marcel à côté ; la place de celui qui vient en relève ; où l'on remplit ses chargeurs
export const TRONC = { p:lieu(.92, .28), l:3.5, ry:RY }, ROCHER = lieu(.62, -2.35), LEBEL = lieu(.30, -1.82); // les rondins empilés en travers, le rocher, et le Lebel posé contre
export const PLEIN = 32, RAFALE = 5, PORTEE = 2.6; // le vrai chargeur de la Sten : trente-deux cartouches
export const GAGNE = { vise:8, vite:3, lebel:15, lebelVite:5, max:15 }; // secondes où les soldats restent couchés
export const COUVRE = { Marcel:[-1.3, 3.2], Baptiste:[2.05, .62], Gaspard:[-.42, 2.72], Paulo:[1.78, -1.80] }; // le sentier perdu, d'où ils retiennent les soldats, un genou en terre dans le camp
export const RELEVE = { pas:.36, tient:24, attend:38, tenu:75 }, PERDU = .8, RESTE = 3.4; // au-delà, ils sont au tronc : le poste ne se tient plus ; RESTE : le signal donné, Marcel les retient encore ces secondes-là, puis il court derrière les autres
const pres = (P, q, r) => P && Math.hypot(P[0] - q[0], P[1] - q[1]) < r;

/** Ils avancent par bonds, un ou deux à la fois, pendant que les autres tirent : de l'orée jusqu'aux derniers sapins, chacun ses abris.
 *  Un arrêt : [mètres du poste, mètres sur le côté, la montée à partir de laquelle il y court, 1 : il y met un genou en terre]. Le dernier, qui commande, reste debout au début. */
export const BONDS = [[[16.6, 2.0, 0, 1], [14.2, 1.9, .17, 1], [11.8, 1.5, .37, 1], [8.4, 1.6, .60, 1]], [[18.2, .7, 0, 1], [15.8, .4, .08, 1], [13.4, .75, .29, 1], [9.8, .35, .52, 1]],
  [[17.4, -1.3, 0, 1], [16.2, -.9, .23, 1], [12.6, -.55, .44, 1], [8.9, -.75, .68, 1]], [[19.6, -2.0, 0], [17.4, -1.9, .12, 1], [14.3, -2.0, .33, 1], [10.6, -1.7, .56, 1]]];
/** Les rochers derrière lesquels ils s'arrêtent : [où, demi-largeur, hauteur et épaisseur]. */
export const COUVERTS = [[12.58, .76, .64, .90, .44], [15.40, -.92, .56, .84, .42], [11.02, 1.52, .48, .82, .40], [15.80, 2.06, .50, .78, .40], [17.40, .74, .46, .74, .38]].map(([d, l, ...t]) => [lieu(d, l), t]);
/** La file, au premier plan de la fin (sentier_vue.js) : ils montent entre les arbres, à l'écart du camp. MONTE : d'où ils partent, et la pente ; FILE : [mètres déjà faits, mètres sur le côté]. OUVRE : avant ces secondes-là, personne ne tire et personne n'avance. */
export const MONTE = { p:[18, -22], d:[-.375, -.927] }, FILE = [[6.4, .75], [5.0, -.55], [3.4, .60], [1.8, -.80]], OUVRE = 10;
export const pente = (s, l) => [MONTE.p[0] + MONTE.d[0] * s + MONTE.d[1] * l, MONTE.p[1] + MONTE.d[1] * s - MONTE.d[0] * l];
/** Où en est le soldat i quand la montée en est à k (0 : au bas du sentier, 1 : dans le camp). Le sentier perdu, deux contournent les rondins, deux tirent par-dessus. autre : il a traversé le sentier. */
export function voie(k, i, autre) {
  if (k < PERDU) { let s = BONDS[i][0]; for (const b of BONDS[i]) if (k >= b[2]) s = b; return autre ? [...lieu(s[0] - .5, s[1] > 0 ? Math.max(-2.2, s[1] - 2.3) : Math.min(2.2, s[1] + 2.3)), 1] : [...lieu(s[0], s[1]), s[3] || 0]; }
  const u = (k - PERDU) / (1 - PERDU), c = i === 0 ? 1 : i === 3 ? -1 : 0; if (!c) return u < .55 ? lieu(1.75, i === 1 ? .85 : -.95) : lieu(-1.5 - 4 * (u - .55), i === 1 ? 2.9 : -3.3);
  const d = 6 - 12 * u; return lieu(d, c * (1.7 + 1.5 * Math.max(0, Math.min(1, (5.5 - d) / 3))));
}
export const arme = (H, id) => (H.arm ||= {})[id] ||= { b:PLEIN, c:0, ej:0, enr:0, n:0, l:0, k:0 };
export const munitions = a => a.b + a.c * PLEIN;
/** Un chargeur à moitié changé, une cartouche coincée : cela ne passe pas d'un moment à l'autre, il prend et il laisse son arme prête. */
const remet = a => { if (a.ej) { a.ej = 0; if (a.c > 0) { a.c--; a.b = PLEIN; } } a.enr = 0; };
/** Marcel tire bas : l'un d'eux au moins se couche. */
const arrose = p => { const H = p.G.h, i = Math.random() * 4 | 0; tir(p, 'Marcel', { v:1, i, c:voie(H.pas, i) }); };
/** Ceux qui tiennent le sentier, à leur place. */
export const tireurs = p => Object.entries(p.G.h.postes).filter(([id, r]) => r === 'sentier' && (id === 'Marcel' || pres(p.positions(id), POSTE, PORTEE))).map(([id]) => id);

/** Les Allemands montent : on partage les chargeurs remplis au parachutage. Seul, Marcel tient d'abord. */
export function debut(p) {
  const H = p.G.h, J = p.joueurs(), R = H.sten >= 3 ? Math.max(1, Math.min(3, H.remplis || 0)) : 0; H.arm = {}; H.postes = {}; H.ech = null; H.plaque = H.perdu = H.tenu = H.releves = H.mt = H.vide = H.lecon = 0;
  if (J.length === 1) { H.postes.Marcel = 'sentier'; arme(H, 'Marcel'); arme(H, J[0].id).c = R; } else J.forEach((j, i) => { arme(H, j.id).c = i ? R >> 1 : R - (R >> 1); });
}

/** Quelqu'un arrive pendant l'assaut : il a une Sten et un chargeur ; si Marcel tient le sentier, il continue. */
export function arrive(p, id) { arme(p.G.h, id); p.sale(); }
/** On continue sans lui : Marcel prend le sentier, et celui qui reste retourne au camp, comme s'il était venu seul. */
export function part(p, id) {
  const H = p.G.h, J = p.joueurs().filter(j => j.id !== id); delete H.arm?.[id]; delete H.postes?.[id]; if (!H.postes || J.length !== 1 || H.perdu || H.pret || H.postes.Marcel) { p.sale(); return; }
  H.postes = { Marcel:'sentier' }; Object.assign(arme(H, 'Marcel'), { b:PLEIN, c:0 }); H.ech = null; H.mt = 0; p.dit('Marcel', 'Je tiens le sentier. Toi, fais partir les autres !', .4, { u:1 }); p.sale();
}

export function pas(p, dt) {
  const G = p.G, H = G.h, J = p.joueurs(), qui = tireurs(p), porte = G.o.some(o => o.k === 'B' && o.e === 'deux' && !o.va), avant = H.plaque;
  if (H.fuite && H.retient > 0) { // le signal est donné : il vide son chargeur, qu'ils gardent la tête baissée le temps que les autres prennent de l'avance ; puis il court à son tour
    H.retient -= dt; if ((H.mt = (H.mt || 0) + dt) > .85) { H.mt = 0; arrose(p); } if (H.retient <= 0) { H.postes.Marcel = 'camp'; Object.assign(H, { perdu:1, plaque:0, pas:Math.max(H.pas, PERDU) }); p.sale(); } return; }
  if (H.fuite) { H.pas = Math.min(Object.values(H.postes).includes('couvre') ? PERDU + .1 : .999, H.pas + dt * (1 - PERDU) / 15); return; } // on a décroché : plus personne ne les retient, ou bien ceux qui sont restés
  if (H.perdu) { H.pas = Math.min(PERDU + .06, H.pas + dt * .0025); return; } // ils sont au tronc ; Marcel les y retient un moment (histoire.js, sursis)
  if (H.t < OUVRE) return; // on les voit monter ; l'avance ne court qu'une fois la main rendue
  // couchés, ils n'avancent pas ; personne au sentier, ils montent plus vite
  if (H.plaque > 0) H.plaque = Math.max(0, H.plaque - dt); else H.pas += dt / H.av; if (H.vide && !qui.some(id => id !== 'Marcel')) H.pas += dt * .035; /* Marcel n'a plus rien à tirer : ils courent */ else if (!qui.length) H.pas += dt / H.av * .6;
  if (avant > 0 && !H.plaque && H.tenait && qui.some(id => id !== 'Marcel') && H.releves < 2) { H.releves++; p.dit('Marcel', 'Attention, ils se relèvent !', 0, { u:1, v:2.5 }); } H.tenait = H.plaque > 2 || H.plaque > 0 && H.tenait;
  // qui s'éloigne du tronc ne tient plus le sentier
  for (const j of J) { const q = p.positions(j.id); if (q && H.postes[j.id] === 'sentier' && !pres(q, POSTE, PORTEE + 1)) { H.postes[j.id] = 'camp'; remet(arme(H, j.id)); p.sale(); } } // celui qui revient d'une coupure n'a pas encore de place
  if (H.pas > PERDU && !H.perdu) { H.perdu = 1; H.plaque = 0; p.dit('Marcel', 'Ils arrivent sur nous ! On décroche, vite !', 0, { u:1 }); for (const id in H.postes) H.postes[id] = 'camp'; H.postes.Marcel = 'couvre'; arme(H, 'Marcel') /* à deux, il n'en avait pas encore */; H.ech = { e:'fait' }; p.sale(); return; }
  { const id = H.pret && J.length === 1 && qui.find(id => id !== 'Marcel'); if (id) dernier(p, dt, id); }
  if (J.length === 1 || /sentier|remplit/.test(H.postes.Marcel)) marcel(p, dt, (J.find(j => qui.includes(j.id)) || J[0]).id, porte); else relais(p, dt, qui[0], porte);
  const nv = qui.find(id => id !== 'Marcel'); if (nv && !H.lecon) { H.lecon = 1; p.dit('Marcel', 'Vise, et tire court. Quand ils se couchent, attends.', .4, { u:1, poli:7 /* Baptiste dit à chacun ce qu'il a à faire : qu'il finisse */ }); }
}
/** Seul, les autres en haut : une dernière rafale pour qu'ils se couchent, et c'est le moment de siffler. H.der : 1, on la tire ; 2, ils sont à terre. H.td : depuis quand on l'attend. */
function dernier(p, dt, id) {
  const H = p.G.h, a = arme(H, id), dit = (s, d) => p.dit('Marcel', s, d, { u:1, a:'joueur' }); if (H.der === 2) return;
  if (!H.der) { remet(a); H.td = 0; if (a.l ? H.cart > 0 : munitions(a) > 0) { H.der = 1; H.plaque = 0; /* ils se relèvent : on voit sur qui l'on tire */ dit('Une bonne rafale, qu’ils baissent la tête !', .2); p.sale(); return; } }
  else { H.td += dt; if (!(H.plaque > 2) && H.td < 12) return; }
  H.der = 2; if (!(H.plaque > 2) && !H.vide) arrose(p); if (H.plaque > 2) dit('Ils sont couchés. Siffle, et cours ! Je te suis.', .5); p.sale();
}
/** Seul : Marcel tient, puis son chargeur est vide et il faut le remplacer le temps qu'il en remplisse un. */
function marcel(p, dt, id, porte) {
  const H = p.G.h, M = arme(H, 'Marcel'), E = H.ech, seul = () => { H.ech = { e:'seul', t:20 }; p.dit('Marcel', 'Trop tard, je me débrouille seul. Continue !', 0, { u:1 }); p.sale(); };
  if (H.postes.Marcel === 'sentier') {
    if (M.b > 0 && !(H.plaque > 1) && H.der !== 1 /* c'est au joueur */ && (H.mt = (H.mt || 0) + dt) > 3.4) { H.mt = 0; const i = Math.random() * 4 | 0; tir(p, 'Marcel', { v:Math.random() < .7 ? 1 : 0, i, c:voie(H.pas, i) }); }
    if (M.b <= 0 && M.c > 0 && (M.t = (M.t || 0) + dt) > 3) { M.t = 0; M.c--; M.b = PLEIN; p.ev('culasse', { x:MARCEL[0], z:MARCEL[1] }); p.sale(); }
    // son chargeur est vide, ou les camarades sont en route : c'est le moment de l'échange
    if (!E && (M.b <= 0 || H.papiers && H.partis.length >= 3 && boiteFaite(p))) { M.b = 0; H.postes.Marcel = 'remplit'; if (porte || H.pret) seul(); else { H.ech = { e:'appel', t:0 }; p.dit('Marcel', 'Mon chargeur est vide ! Viens tenir le sentier, pendant que j’en remplis un autre.', .2, { u:1, poli:3.2 }); } p.sale(); }
    if (E?.e === 'fait' && M.b <= 0 && M.c <= 0 && !H.vide) { H.vide = 1; p.dit('Marcel', 'Plus une cartouche. On se replie !', 0); }
  }
  const la = H.postes[id] === 'sentier' && pres(p.positions(id), POSTE, PORTEE), reprend = () => { Object.assign(M, { b:PLEIN, c:1 }); H.postes.Marcel = 'sentier'; H.ech = { e:'fait' }; H.mt = 0; p.ev('culasse', { x:REMPLIT[0], z:REMPLIT[1] }); p.sale(); };
  if (E?.e === 'appel') { E.t += dt; if (la) { H.ech = { e:'tient', t:RELEVE.tient, id }; H.plaque = H.tenait = 0; if (!H.lecon) { H.lecon = 1; p.dit('Marcel', 'Vise, et tire court. Quand ils se couchent, attends.', .1, { u:1, a:'joueur' }); } /* ils sont debout quand on arrive : on voit d'un coup sur qui l'on tire */ p.sale(); } else if (porte || E.t > RELEVE.attend) seul(); }
  if (E?.e === 'tient') { if (la) E.t -= dt; if (E.t < 9 && !E.m) { E.m = 1; p.dit('Marcel', 'Encore un peu ! J’ai presque fini.', 0, { v:3, a:'joueur' }); } if (E.t <= 0) { reprend(); H.postes[id] = 'camp'; remet(arme(H, id)); p.dit('Marcel', !H.papiers ? 'C’est bon, je reprends. Les papiers au feu, vite !' : H.partis.length >= 3 ? 'C’est bon, je reprends. Va chercher Léon.' : 'C’est bon, je reprends. Retourne au camp, fais partir les autres.', .1, { u:1, a:'joueur' }); } }
  if (E?.e === 'seul') { E.t -= dt; if (E.t <= 0) reprend(); }
}
/** À deux : au signal de Baptiste, on échange. */
function relais(p, dt, A, porte) {
  const H = p.G.h, E = H.ech; if (A) H.tenu = (H.tenu || 0) + dt;
  if (!E && A && !H.pret && !porte && (H.pas > RELEVE.pas || munitions(arme(H, A)) <= 0 || H.tenu > RELEVE.tenu)) { H.ech = { e:'appel', de:A, t:0 }; if (H.partis.some(c => c.n === 'Baptiste')) p.dit('Marcel', 'Changez de place, vous deux !', 0, { u:1, poli:3 }); else p.dit('Baptiste', 'Changez ! Que l’autre prenne le sentier.', 0, { u:1, poli:3 }); p.sale(); }
  if (E?.e !== 'appel') return; E.t += dt; const B = Object.entries(H.postes).find(([id, r]) => id !== E.de && r === 'sentier' && pres(p.positions(id), POSTE, PORTEE));
  if (B) { H.postes[E.de] = 'camp'; remet(arme(H, E.de)); H.ech = { e:'fait' }; p.sale(); } else if (E.t > 45) { H.ech = { e:'fait' }; p.sale(); }
}
/** Une rafale, ou un coup de Lebel. m.v : quelqu'un était dans la ligne de mire ; m.i : lequel ; m.c : où les balles arrivent. */
export function tir(p, id, m = {}) {
  const H = p.G.h, a = arme(H, id), P = id === 'Marcel' ? MARCEL : POSTE, ev = l => p.ev('rafale', { x:P[0], z:P[1], id, v:m.v ? 1 : 0, i:m.i, c:Array.isArray(m.c) ? m.c.slice(0, 2).map(v => +(+v).toFixed(2)) : null, l }); if (a.ej || a.enr) return;
  if (a.l) { if (a.k || !(H.cart > 0)) return; H.cart--; a.k = 1; H.plaque = Math.min(GAGNE.max, (H.plaque || 0) + (m.v ? GAGNE.lebel : GAGNE.lebelVite)); H.tirs++; ev(1); p.sale(); return; }
  if (a.b <= 0) return;
  const calme = H.pret || H.ech?.e === 'tient' && H.ech.t < 5; // une panne à l'instant où la consigne change, on n'aurait pas le temps de s'en sortir
  if (id !== 'Marcel' && ++a.n % 5 === 4 && !calme) { a.enr = 1; p.ev('culasse', { x:P[0], z:P[1] }); const dit = a.n < 5 ? 'Enrayée ! Tape sous le chargeur, et réarme.' : a.n < 10 ? 'Encore ! Un bon coup dessous, et réarme.' : ''; if (dit) p.dit('Marcel', dit, 0, { u:1, si:'enraye' }); /* la troisième fois, on sait : l'écran suffit */ p.sale(); return; }
  a.b = Math.max(0, a.b - RAFALE); H.tirs++; H.plaque = Math.min(GAGNE.max, (H.plaque || 0) + (m.v ? GAGNE.vise : GAGNE.vite)); ev(0);
  // la Sten est vide et il n'y a plus de chargeur : le Lebel, posé contre le rocher, avec ce qu'il reste de cartouches
  if (id !== 'Marcel' && munitions(a) <= 0 && H.cart > 0 && !Object.entries(H.arm).some(([q, b]) => q !== id && b.l)) { a.l = 1; p.dit('Marcel', 'Le Lebel est contre le rocher. Prends-le, il reste des cartouches.', .3, { u:1 }); }
  p.sale();
}
export function act(p, m, id, P) {
  const H = p.G.h, a = arme(H, id), bruit = () => { p.ev('culasse', { x:P[0], z:P[1] }); p.sale(); };
  if (m.a === 'poste' && !H.perdu) { for (const o of p.G.o) if (o.k === 'A' && o.p === id) Object.assign(o, { e:'sol', p:null, x:P[0] + AXE[1] * 1.1, z:P[1] - AXE[0] * 1.1 - .5 }); H.postes[id] = H.postes[id] === 'sentier' ? 'camp' : 'sentier'; remet(a); p.sale(); }
  if (m.a === 'tir' && H.postes[id] === 'sentier' && pres(P, POSTE, PORTEE)) tir(p, id, m);
  // désenrayer en deux temps : clic droit tape sous le chargeur, clic gauche réarme
  if (m.a === 'tape' && a.enr === 1) { a.enr = 2; bruit(); }
  if (m.a === 'rearme' && a.enr === 2) { a.enr = 0; bruit(); }
  // recharger en deux temps : R retire le chargeur vide, clic droit engage le plein
  if (m.a === 'recharge' && !a.l && !a.ej && !a.enr && a.c > 0 && a.b < PLEIN) { a.ej = 1; a.b = 0; bruit(); }
  if (m.a === 'engage' && a.ej) { a.ej = 0; a.c--; a.b = PLEIN; bruit(); }
  if (m.a === 'verrou' && a.l && a.k) { a.k = 0; bruit(); }
}
