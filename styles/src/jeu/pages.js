// De février à novembre 1943 : le carnet tourne ses pages sur le noir, une feuille par saison, puis la radio de Londres dit le message.
// La page de gauche raconte ce que la partie a donné (les godillots, les repérages) ; à droite, un croquis à la plume.
import { trait, rond, flamme, fleche, Feuille, hash } from './carnet.js';
import * as H from './histoire.js'; import { VoixOff, POSEZ } from './photo.js';

const $ = id => document.getElementById(id), B = [0, 0, 23, 30], lis = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Une courbe souple par ces points, d'un trait de plume. */
const courbe = (p, o = {}) => { const l = [], n = p.length, q = i => o.ferme ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < (o.ferme ? n : n - 1); i++) for (let k = 0; k < 7; k++) { const t = k / 7, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); l.push([f(0), f(1)]); } if (!o.ferme) l.push(p[n - 1]); return trait(l, { amp:o.amp ?? .035, pas:9, ferme:o.ferme }); };
const place = (l, x, z, s = 1, r = 0) => l.map(([a, b]) => [x + (a * Math.cos(r) - b * Math.sin(r)) * s, z + (a * Math.sin(r) + b * Math.cos(r)) * s]);

/** Une paire de godillots : l'un debout, l'autre couché, qui montre ses clous. */
function godillots() {
  const f = new Feuille(B), t = (p, e = 1.2, o) => f.trace(courbe(p, o), 'encre', e);
  t([[5.0, 6.2], [4.9, 9], [5.2, 11.6], [4.6, 13.6], [4.6, 14.8]], 1.4); t([[4.6, 14.8], [4.6, 16], [7.4, 16.1], [7.6, 15.3], [9.6, 15.4], [14, 16], [17.4, 15.9], [18.2, 15.2], [18.2, 14.2]], 1.5, { amp:.02 });
  t([[18.2, 14.2], [17.9, 12.6], [16.4, 11.6], [14.2, 11.1], [12.3, 10.2], [11.2, 8.7], [10.8, 6.4]], 1.4); t([[5.0, 6.2], [6.6, 5.6], [8.8, 5.7], [10.8, 6.4]], 1.2); t([[5.0, 6.3], [7, 7.0], [9.2, 7.0], [10.8, 6.5]], .7); t([[4.6, 14.7], [9, 14.4], [14, 14.7], [18.2, 14.2]], .9); t([[14.6, 11.3], [14.0, 12.6], [14.1, 14.6]], .8); t([[5.2, 11.4], [7.2, 11.9], [8.2, 14.3]], .8);
  for (let i = 0; i < 5; i++) { const x = 10.5 + i * .52, z = 7.7 + i * .72; f.trace(trait([[x - 1.4, z + .1], [x + .25, z + .55]], { pas:9, amp:.03 }) + trait([[x - 1.35, z + .62], [x + .35, z + .08]], { pas:9, amp:.03 }), 'encre', .7); }
  t([[11.2, 6.9], [13.2, 5.6], [14.6, 6.5], [13.0, 7.4], [11.6, 7.2]], .7); t([[11.3, 7.2], [13.4, 8.2], [15.6, 8.0], [16.6, 9.2]], .7);
  const s = [[-6.6, -1.5], [-5.0, -2.0], [-2.8, -1.7], [-.6, -1.35], [2.2, -2.0], [5.2, -2.1], [6.8, -.9], [6.7, .8], [5.0, 1.8], [2.0, 1.5], [-.8, 1.0], [-3.2, 1.5], [-5.4, 1.7], [-6.7, .9]], S = place(s, 11.8, 23.2, 1, -.10); t(S, 1.4, { ferme:true }); t(place([[-2.7, -1.6], [-2.5, 0], [-2.9, 1.4]], 11.8, 23.2, 1, -.10), 1);
  let c = ''; for (let i = 0; i < 15; i++) for (let k = 0; k < 4; k++) { const a = -6 + i * .88, b = -1.3 + k * .87, l = a < -2.6 ? 1.5 : a < .4 ? 1.0 : 1.75 - Math.max(0, a - 4.4) * .5; if (Math.abs(b) > l - .35 || (a > -2.9 && a < -2.2)) continue; const [q] = place([[a, b + .1 * (i % 2)]], 11.8, 23.2, 1, -.10); c += rond(q[0], q[1], .17, 6, .02); } f.trace(c, 'encre', .7);
  t([[4.0, 26.6], [9, 27.1], [15, 26.7], [19.6, 26.9]], .5); return f;
}
/** Trois perce-neige qui sortent de la dernière plaque. */
function avril() {
  const f = new Feuille(B), t = (p, e = 1.1, o, c = 'encre') => f.trace(courbe(p, o), c, e);
  for (const [x, z, h, r, s] of [[8.2, 22.6, 12.4, -.18, 1], [12.6, 23.0, 15.6, .10, 1.12], [16.0, 22.8, 9.8, .30, .86]]) {
    const X = x + Math.sin(r) * h, Z = z - h, k = r < 0 ? -1 : 1; t([[x, z], [x + (X - x) * .3, z - h * .5], [X, Z + .4], [X + k * .9 * s, Z - .4], [X + k * 1.9 * s, Z + .5 * s]], 1.2);
    const p = [X + k * 2.0 * s, Z + .7 * s]; t(place([[-.35, 0], [-.5, .5], [0, .8], [.5, .5], [.35, 0]], p[0], p[1], s), 1); for (const a of [-1, 0, 1]) t(place([[a * .25, .7], [a * 1.0 - .55, 2.1], [a * 1.05, 3.4], [a * 1.0 + .55, 2.1], [a * .25, .7]], p[0], p[1], s, a * .10), 1);
    for (const a of [-1, 1]) t([[x + a * .2, z], [x + a * (.9 + h * .06), z - h * .34], [x + a * (1.7 + h * .10), z - h * .62], [x + a * (.75 + h * .05), z - h * .32], [x + a * .5, z]], .9); }
  t([[2.2, 24.2], [5.6, 22.8], [9.5, 22.5], [13.4, 23.0], [17.4, 22.7], [20.8, 24.0], [18.2, 25.6], [12.8, 26.0], [6.8, 25.8], [2.2, 24.2]], 1); for (let i = 0; i < 16; i++) { const x = 2.4 + i * 1.2, z = 27.2 + 1.2 * hash(i, 4); t([[x, z], [x + .2, z - .9], [x + .1, z - 1.5]], .6); t([[x + .3, z], [x + .7, z - .7]], .6); }
  for (const [x, z] of [[4.4, 7], [6.6, 4.4], [18.6, 8.2], [15.4, 3.4]]) f.trace(courbe([[x, z - .8], [x - .42, z + .15], [x, z + .5], [x + .42, z + .15], [x, z - .8]]), 'bleu', .9); return f;
}
/** Le troupeau monte ; dessous, l'appareil de Paulo et la boîte où il range sa pellicule. */
function juillet() {
  const f = new Feuille(B), t = (p, e = 1.1, o, c = 'encre') => f.trace(courbe(p, o), c, e);
  const brebis = (x, z, s, k) => { const Q = (l, r) => place(l.map(([a, b]) => [a * k, b]), x, z, s, r); t(Q([[-2.6, .2], [-2.9, -.9], [-1.9, -1.5], [-1.1, -2.1], [-.1, -1.8], [.9, -2.2], [1.8, -1.6], [2.7, -1.1], [2.6, 0], [1.9, .9], [.9, .8], [0, 1.1], [-1.0, .8], [-1.9, 1.0]]), 1.1, { ferme:true, amp:.06 }); t(Q([[2.4, -1.4], [3.3, -2.0], [4.3, -1.5], [4.5, -.8], [3.7, -.5], [2.8, -.6]]), 1.1); t(Q([[2.9, -1.8], [2.5, -1.3], [2.9, -1.0]]), .9); f.trace(rond(...Q([[3.7, -1.35]])[0], .09 * s, 5, .01), 'encre', .9); for (const a of [-1.7, -1.1, 1.0, 1.6]) t(Q([[a, .85], [a + .05, 2.4]]), 1.1); };
  t([[1.4, 14.4], [6, 12.6], [11, 12.9], [16, 11.2], [21.6, 9.4]], .8); brebis(6.0, 10.2, 1, 1); brebis(14.2, 9.2, .78, 1); brebis(19.0, 7.2, .55, 1);
  f.trace(rond(4.6, 4.4, 1.25, 14, .06), 'encre', 1); for (let i = 0; i < 9; i++) { const a = i * .698; f.trace(trait([[4.6 + Math.cos(a) * 1.8, 4.4 + Math.sin(a) * 1.8], [4.6 + Math.cos(a) * 2.6, 4.4 + Math.sin(a) * 2.6]], { pas:9 }), 'encre', .8); }
  // l'appareil de Paulo, ouvert, vu de côté : le dos, l'abattant, le soufflet, la platine et son objectif, le viseur
  t([[3.4, 17.6], [3.4, 25.6], [5.3, 25.7], [5.4, 17.5], [3.4, 17.6]], 1.4, { amp:.015 }); t([[3.6, 17.5], [3.9, 16.7], [4.9, 16.7], [5.2, 17.4]], 1); f.trace(trait([[5.4, 25.2], [12.4, 25.3], [12.4, 24.8], [5.4, 24.7]], { pas:9 }) + trait([[7.4, 24.7], [10.9, 20.4]], { pas:9 }), 'encre', 1.2);
  const P = [0, .17, .34, .51, .68, .85, 1].map((u, k) => [5.4 + 5.1 * u, 17.9 + 1.5 * u + (k % 2 ? .34 : 0), 24.5 - 1.1 * u - (k % 2 ? .34 : 0)]); f.trace(trait(P.map(([x, a]) => [x, a]), { pas:9 }) + trait(P.map(([x, , b]) => [x, b]), { pas:9 }), 'encre', 1.2); f.trace(P.slice(1, -1).map(([x, a, b]) => trait([[x, a], [x, b]], { pas:9 })).join(''), 'encre', .6);
  t([[10.5, 19.0], [11.2, 19.0], [11.2, 24.7], [10.5, 24.7], [10.5, 19.0]], 1.2, { amp:.015 }); t([[11.2, 20.6], [12.5, 20.7], [12.7, 21.7], [12.5, 22.7], [11.2, 22.8]], 1.3); t([[12.9, 21.1], [13.1, 21.7], [12.9, 22.3]], .7); t([[10.6, 18.9], [10.6, 18.0], [11.5, 18.0], [11.5, 18.9]], 1);
  // sa boîte à cigarettes, où il range la pellicule
  t([[15.2, 21.9], [19.8, 21.2], [21.4, 22.9], [16.6, 23.8], [15.2, 21.9]], 1.3, { amp:.02 }); t([[15.2, 21.9], [15.2, 23.0], [16.6, 25.0], [21.4, 24.0], [21.4, 22.9]], 1.3, { amp:.02 }); t([[16.6, 23.8], [16.6, 24.9]], 1); t(Array.from({ length:13 }, (_, i) => { const a = i / 12 * 6.283; return [18.3 + Math.cos(a) * 1.55 + Math.sin(a) * .35, 22.5 + Math.sin(a) * .62 - Math.cos(a) * .18]; }), .8);
  t([[1.8, 26.3], [6, 26.6], [12, 26.5], [18, 26.2], [21.6, 26.4]], .8); f.mot(7.6, 28.0, 'l’appareil de Paulo', { s:.86 }).mot(18.6, 28.0, 'sa pellicule', { s:.86 }); return f;
}
/** Septembre : ceux de Grenoble ont changé ; un croquis du plateau, sans échelle. */
function septembre() {
  const f = new Feuille(B), t = (p, e = 1.1, o, c = 'encre') => f.trace(courbe(p, o), c, e);
  f.mot(17.2, 4.2, 'Grenoble', { s:1.12 }).mot(.7, 11.7, 'Valence', { s:.92, a:'start' }).mot(11.6, 27.6, 'Die', { s:.92 }).mot(9.8, 12.9, 'le Vercors', { s:1.1 }).mot(12.7, 22.2, 'nous', { c:'bl' });
  t([[14.6, 5.8], [16.0, 9], [15.2, 12.4], [16.2, 16], [15.6, 20], [14.0, 23.6], [10.8, 25.2], [8.0, 23.4], [7.0, 19.6], [6.0, 16.4], [6.6, 12.2], [8.4, 9.0], [11.0, 6.2], [14.6, 5.8]], 1.3); let h = ''; for (const [x, z] of [[14.9, 7.4], [15.7, 10.4], [15.4, 14], [15.8, 17.8], [14.8, 21.8], [7.3, 11], [6.4, 14.4], [6.7, 18], [7.7, 22.2]]) { const d = x > 11 ? 1 : -1; for (let i = 0; i < 3; i++) h += trait([[x + d * .15, z - .5 + i * .5], [x + d * 1.0, z - .3 + i * .5]], { pas:9 }); } f.trace(h, 'encre', .5);
  t([[21.8, 6.8], [18.8, 5.8], [15.8, 4.9], [13.6, 3.2], [9.4, 4.0], [5.6, 6.6], [3.4, 10.8], [2.6, 17], [3.0, 26]], 1, {}, 'bleu'); f.trace(rond(17.4, 5.9, .5, 8, .04) + rond(2.9, 13.0, .4, 8, .04) + rond(11.6, 26.2, .4, 8, .04), 'encre', 1);
  f.trace(trait([[11.9, 19.4], [12.7, 17.9], [13.5, 19.4]], { pas:9 }) + trait([[12.7, 17.9], [12.7, 19.3]], { pas:9 }), 'encre', 1.3).trace(rond(12.7, 19.2, 1.7, 14, .10), 'rouge', 1.5);
  f.trace(fleche([[18.2, 7.2], [19.0, 10.6], [18.0, 13.6], [16.6, 15.4]], { amp:.12, t:.9 }) + fleche([[4.2, 13.6], [5.2, 14.9], [5.7, 15.4]], { amp:.05, t:.7 }), 'rouge', 1.7).mot(20.2, 15.0, 'eux', { c:'r', s:1.05 }); return f;
}
/** Novembre : les quatre feux en L, le sens du vent, la lettre à la lampe. */
function novembre() {
  const f = new Feuille(B), F = [[7, 9], [7, 14.5], [7, 20], [13, 20]]; f.mot(3.6, 4.6, 'l’avion').mot(16.6, 10.4, 'la lampe', { a:'start' }).mot(16.6, 13.4, 'K', { a:'start', s:1.5, c:'bl' });
  f.trace(F.map(([x, z]) => rond(x, z + .3, .95, 9, .07) + flamme(x, z, 1.5)).join(''), 'encre', 1.2).trace(trait(F, { amp:.04 }), 'encre', .5, ' stroke-dasharray="5 7"'); f.trace(fleche([[7, 1.6], [7.05, 4.2], [7, 6.4]], { amp:.05, t:.9 }), 'bleu', 1.5);
  const y = 14.8; f.trace(trait([[16.8, y], [18.3, y]], { pas:9 }) + rond(19.2, y, .13, 6, .01) + trait([[20.1, y], [21.6, y]], { pas:9 }), 'bleu', 2.1); f.trace(rond(15.2, 12.6, .55, 9, .04) + trait([[14.0, 11.2], [13.2, 10.2]], { pas:9 }) + trait([[14.8, 10.8], [14.6, 9.5]], { pas:9 }) + trait([[13.6, 12.4], [12.4, 12.2]], { pas:9 }), 'encre', 1);
  const T = [[2.6, 25], [5, 26.4], [8.2, 25.6], [11.4, 26.6], [14.6, 25.4], [17.8, 26.4], [20.6, 25.2], [21.2, 21.6], [20.4, 6.4], [21.2, 3.6], [18.4, 3.0], [2.4, 21.2], [2.9, 16.6], [2.2, 11.6]]; return f.bois(T.map(([x, z], i) => [x, z, 1 + .3 * hash(i, 2), 'grand']));
}

/** Les feuilles, de février à novembre : la date, une ligne, ce qu'on y a écrit, le croquis, et la durée à l'écran. */
export function annee(G) {
  const n = Math.max(0, G.c.butin || 0), r = G.c.rep || 0, vu = r ? [[r > 1 ? `On s’est fait repérer ${r} fois.` : 'On s’est fait repérer une fois.', 'ro', 3.0]] : [['Personne ne nous a suivis.', '', 3.0]];
  return [
    { date:'Février 1943', lieu:'Le soir du camion.', l:[[n ? `${['', 'Une caisse', 'Deux caisses', 'Trois caisses', 'Quatre caisses', 'Cinq caisses'][n] || `${n} caisses`} de godillots. On a les pieds au sec.` : 'Pas une paire. On remet du carton dans les semelles.'], ...vu], d:godillots },
    { date:'Avril', lieu:'La neige fond.', l:[['Plus de traces derrière nous. On respire.']], d:avril },
    { date:'Juillet', lieu:'Un camarade de plus : Léon.', l:[['Boulanger à Romans. Il est monté avec un sac de farine sur le dos.'], ['Un berger est passé avec ses bêtes. Paulo lui a mis son appareil dans les mains : tout le monde a posé.', '', 4.6], ['« Je n’ai rien vu », dit-il. La pellicule attendra la fin de la guerre.', '', 10.6]], d:juillet, bruits:[[3.9, 'troupeau'], [5.8, 'posez'], [9.6, 'declic']] },
    { date:'8 septembre', lieu:'L’Italie capitule.', l:[['À Grenoble, les Allemands prennent la place des Italiens.'], ['Ceux-là monteront.', 'ro', 4.0]], d:septembre },
    { date:'13 novembre 1943', lieu:'À la radio de la ferme.', l:[['« Nous irons visiter Marrakech. »', 'bl', 6], ['C’est notre message : cette nuit, un avion anglais nous lâche des armes.', '', 8.4], [`La lettre : ${H.LETTRE.l}. ${H.LETTRE.dit[0].toUpperCase()}${H.LETTRE.dit.slice(1)}.`, 'bl', 11.9]], d:novembre, radio:H.AVANT_RADIO }, // on cherche la station pendant la page d'avant
  ].map((p, i) => ({ ...p, s:H.MOIS[i] }));
}
/** Une seule prise de quatorze secondes : la station qu'on cherche, « Ici Londres. Les Français parlent aux Français. Veuillez écouter d'abord quelques messages personnels. », puis le message, dit deux fois (son/filtres.py). */
export const RADIO = 'radio';

const NOIR = H.NOIR_MOIS, TOUR = 1.05; // le noir se fait d'abord ; une feuille met une seconde à tourner
/** Le carnet qui tourne ses pages, joué par le noir des cartons (jours_vue.js, noir). */
export class Pages {
  constructor(j, l) { this.mois = true; this.j = j; this.l = l; this.n = -1; this.vo = new VoixOff(j); this.tv = 0; this.deb = l.reduce((a, p) => (a.push(a[a.length - 1] + p.s), a), [NOIR]); this.d = this.deb[l.length] + .9; }
  installe() {
    let e = $('mois'); if (!e) { e = document.createElement('div'); e.id = 'mois'; e.className = 'livre'; e.hidden = true; $('carnet').after(e); }
    e.replaceChildren(); const pg = (c, vers = e) => { const q = document.createElement('div'); q.className = 'pg ' + c; vers.append(q); return q; }; this.e = e; this.g = pg('g'); this.r = pg('d'); this.vol = document.createElement('div'); this.vol.className = 'vol'; e.append(this.vol); this.vr = pg('d', this.vol); this.vg = pg('g', this.vol);
    this.svg = this.l.map(p => { const f = p.d(); return `<svg class="dessin" viewBox="0 0 230 300" preserveAspectRatio="xMidYMid meet">${f.svg()}</svg>`; }); this.gauche(this.g, 0); this.r.innerHTML = this.svg[0]; this.vol.style.display = 'none';
  }
  gauche(q, i) { const p = this.l[i], x = (n, t, c = '') => { const y = document.createElement(n); y.textContent = t; y.className = c; return y; }; q.replaceChildren(x('h2', p.date), x('p', p.lieu, 'lieu'), ...p.l.map(([t, c]) => x('p', t, c || ''))); }
  ecrit(q, i, t) { const p = this.l[i]; [...q.querySelectorAll('p:not(.lieu)')].forEach((y, k) => y.classList.toggle('on', t > (p.l[k][2] ?? .9 + k * 1.1))); }
  /** t : temps depuis le début du noir. */
  pas(t) {
    if (!this.e) this.installe(); const D = this.deb; if (t < NOIR - .15) return; this.e.hidden = false; this.e.style.opacity = lis(NOIR - .1, NOIR + .5, t) * (1 - lis(this.d - .9, this.d - .35, t));
    let i = 0; while (i + 1 < this.l.length && t >= D[i + 1]) i++; const u = i ? Math.min(1, (t - D[i]) / TOUR) : 1;
    if (i !== this.n) { this.n = i; if (i) { this.j.son.page?.(); this.vr.innerHTML = this.svg[i - 1]; this.gauche(this.vg, i); this.r.innerHTML = this.svg[i]; this.vol.style.display = ''; this.fini = false; } }
    if (i && !this.fini) { const k = u * u * (3 - 2 * u); this.vol.style.transform = `rotateY(${(-180 * k).toFixed(2)}deg)`; this.vr.style.filter = `brightness(${(1 - .35 * Math.sin(Math.min(1, k * 2) * Math.PI / 2)).toFixed(3)})`; this.vg.style.filter = `brightness(${(.72 + .28 * Math.max(0, k * 2 - 1)).toFixed(3)})`; if (u >= 1) { this.fini = true; this.gauche(this.g, i); this.vol.style.display = 'none'; } }
    this.ecrit(this.g, u < 1 ? i - 1 : i, u < 1 ? 99 : t - D[i]); this.vo.pas(Math.max(0, t - this.tv)); this.tv = t; const saute = t - this.tv0 > .5; this.tv0 = t; for (const b of this.l[i].bruits || []) if (!b[2] && t - D[i] > b[0]) { b[2] = 1; if (saute) continue; /* on a fini la page d'un coup : pas tous ses bruits ensemble */ if (b[1] === 'posez') this.vo.dit('Paulo', POSEZ); else this.j.son[b[1]]?.(); } // ce qu'on entend de cette page-là
    const k = this.l.findIndex(p => p.radio); if (!this.poste && k > 0 && t > D[k] - this.l[k].radio) this.poste = this.j.son.dit(RADIO, null) || {};
  }
  fin() { if (this.e) this.e.hidden = true; this.vo.coupe(); this.poste?.coupe?.(); }
}
