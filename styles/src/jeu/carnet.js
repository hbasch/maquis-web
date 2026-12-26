// Le carnet (Tab ou C) : une double page. À gauche, la date, ce qu'il reste à faire et, à l'encre rouge, ce qui nous a fait repérer.
// À droite, une carte dessinée à la main, aux vraies places : ce qu'on cherche y est entouré au crayon rouge, la flèche dit où l'on est.
import * as L from './lieux.js';
import * as H from './histoire.js';
import * as Se from './sentier.js';
import * as R from './convoi/regles.js';

const $ = id => document.getElementById(id), U = 10; // dix unités de dessin par mètre
export const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, r1 = v => Math.round(v * 10) / 10;
const net = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]), pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;

// ---------- le dessin, en mètres ; un trait à la main tremble un peu, toujours de la même façon
export function trait(p, { amp = .05, ferme = false, pas = .9 } = {}) {
  const l = ferme ? [...p, p[0]] : p; let d = '', k = l.length * 7.3 + l[0][0] * 3.1 + l[0][1];
  for (let i = 0; i < l.length - 1; i++) { const [ax, az] = l[i], [bx, bz] = l[i + 1], D = Math.hypot(bx - ax, bz - az) || 1, n = Math.max(1, Math.round(D / pas)), nx = -(bz - az) / D, nz = (bx - ax) / D;
    for (let j = i ? 1 : 0; j <= n; j++) { const u = j / n, w = (hash(k += 1.7) - .5) * 2 * (j === 0 || j === n ? amp * .5 : amp); d += (d ? 'L' : 'M') + r1((ax + (bx - ax) * u + nx * w) * U) + ' ' + r1((az + (bz - az) * u + nz * w) * U); } }
  return d;
}
export const rond = (x, z, r, n = 12, amp = .06) => trait(Array.from({ length:n }, (_, i) => [x + Math.cos(i / n * 6.283) * r, z + Math.sin(i / n * 6.283) * r]), { ferme:true, amp, pas:9 });
/** Un sapin vu de face, comme sur une carte d'état-major : trois étages et un bout de tronc. */
const sapin = (x, z, s) => { const X = x * U, Z = z * U, h = hash(x, z), k = s * (.85 + .3 * h), e = (y, w, t) => `M${r1(X - w * k)} ${r1(Z - y * k)}L${r1(X + (h - .5) * k)} ${r1(Z - (y + t) * k)}L${r1(X + w * k)} ${r1(Z - y * k)}`; return e(0, 4.2, 4.6) + e(3.4, 3.3, 4.2) + e(6.6, 2.3, 4) + `M${r1(X)} ${r1(Z)}v${r1(2 * k)}`; };
const hetre = (x, z, s) => rond(x, z - .75 * s, .46 * s, 9, .10) + `M${r1(x * U)} ${r1((z - .3 * s) * U)}v${r1(4 * s)}`;
const caillou = (x, z, r) => { const k = hash(x * 3, z); return trait(Array.from({ length:7 }, (_, i) => { const a = i / 7 * 6.283 + k, q = r * (.8 + .35 * hash(i, x + z)); return [x + Math.cos(a) * q, z + Math.sin(a) * q * .72]; }), { ferme:true, amp:.03, pas:9 }) + trait([[x - r * .1, z - r * .5], [x + r * .15, z], [x - r * .05, z + r * .3]], { amp:.03, pas:9 }); };
export const flamme = (x, z, s = 1) => { const X = x * U, Z = z * U; return `M${r1(X - 3 * s)} ${r1(Z + 2 * s)}c${r1(-1.5 * s)} ${r1(-4 * s)} ${r1(2 * s)} ${r1(-4.5 * s)} ${r1(2 * s)} ${r1(-9 * s)}c${r1(2.5 * s)} ${r1(3 * s)} ${r1(5 * s)} ${r1(5 * s)} ${r1(3.6 * s)} ${r1(9 * s)}`; };
const pointe = (a, b, t = .55) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]); return trait([[b[0] - Math.cos(d - .5) * t, b[1] - Math.sin(d - .5) * t], b, [b[0] - Math.cos(d + .5) * t, b[1] - Math.sin(d + .5) * t]], { amp:.02, pas:9 }); };
export const fleche = (p, o) => trait(p, o) + pointe(p[p.length - 2], p[p.length - 1], o?.t);
/** Les courbes de niveau, une par mètre, lues dans le vrai relief. */
function niveaux(h0, [x0, z0, x1, z1], creux = 0, m = 1.25) {
  const h = (x, z) => { let s = 2 * h0(x, z); for (let a = 0; a < 6.2; a += Math.PI / 4) for (const r of [1.3, 2.4]) s += h0(x + Math.cos(a) * r, z + Math.sin(a) * r); return s / 18; }; // sans les bosses d'un pas de large
  const nx = Math.ceil((x1 - x0) / m), nz = Math.ceil((z1 - z0) / m), v = [], P = (i, k) => [x0 + i * m, z0 + k * m]; let lo = 1e9, hi = -1e9, d = '';
  for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) { const y = h(...P(i, k)); v.push(y); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  for (let c = Math.ceil(lo + .01); c < hi; c++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { if (Math.hypot(...P(i + .5, k + .5)) < creux) continue; const S = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], w = [v[k * (nx + 1) + i], v[k * (nx + 1) + i + 1], v[(k + 1) * (nx + 1) + i + 1], v[(k + 1) * (nx + 1) + i]], q = [];
    for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; if ((w[e] < c) !== (w[f] < c)) { const u = (c - w[e]) / (w[f] - w[e]); q.push([S[e][0] + (S[f][0] - S[e][0]) * u, S[e][1] + (S[f][1] - S[e][1]) * u]); } } for (let e = 0; e + 1 < q.length; e += 2) d += `M${r1(q[e][0] * U)} ${r1(q[e][1] * U)}L${r1(q[e + 1][0] * U)} ${r1(q[e + 1][1] * U)}`; }
  return d;
}
/** Une feuille : ce qu'on y trace, puis les mots par-dessus, et la place des repères du moment. */
export class Feuille {
  constructor(boite) { this.b = boite; this.p = []; this.k = Math.max((boite[2] - boite[0]) / 23, (boite[3] - boite[1]) / 30); this.s = ''; this.m = ''; }
  trace(d, c = 'encre', e = 1, plus = '') { if (d) this.s += `<path class="${c}" d="${d}" stroke-width="${r1(e * this.k * 10) / 10}"${plus}/>`; return this; }
  mot(x, z, t, { c = '', a = 'middle', s = 1, r = 0 } = {}) { const w = t.length * .60 * s * this.k, X = a === 'start' ? x : a === 'end' ? x - w : x - w / 2; if (!r) this.p.push([X - .3, z - 1.1 * s * this.k, X + w + .3, z + .45 * this.k]); this.m += `<text class="${c}" x="${r1(x * U)}" y="${r1(z * U)}" text-anchor="${a}" font-size="${r1(13.5 * s * this.k)}"${r ? ` transform="rotate(${r} ${r1(x * U)} ${r1(z * U)})"` : ''}>${net(t)}</text>`; return this; }
  /** Les arbres, sauf ceux qui se marcheraient dessus ou qui couvriraient un mot : on écrit les mots d'abord. */
  bois(l, t = 1) { const vus = []; let s = ''; for (const [x, z, k, f] of [...l].sort((a, b) => a[1] - b[1])) { const [x0, z0, x1, z1] = this.b, e = .9 * this.k * t; if (x < x0 + .3 || x > x1 - .3 || z < z0 + 1 || z > z1 - .1 || vus.some(v => Math.hypot(v[0] - x, v[1] - z) < e) || this.p.some(p => x > p[0] - .35 * this.k && x < p[2] + .35 * this.k && z > p[1] && z - 1.1 * this.k < p[3])) continue; vus.push([x, z]); s += f === 'hetre' ? hetre(x, z, k * this.k * t) : sapin(x, z, k * this.k * t); } return this.trace(s, 'encre', .62); }
  svg() { return this.s + this.m; }
}

// ---------- les cartes
const BOITE = { camp:[-11.4, -14.9, 11.6, 15.1], route:[-24, -18.6, 9.6, 24.4], depart:[0, 0, 23, 30] };
function arbresDuCamp(j) { const T = { heros:1.2, grand:1.1, loin:1, fond:1, jeune:.72, hetre:1 }, l = []; for (const [k, v] of Object.entries(j.plan.inst)) { const f = k.replace(/\d$/, ''); if (T[f]) for (const i of v) if (Math.hypot(i[0], i[2]) < 20) l.push([i[0], i[2], T[f], f]); } return l; }
function camp(j, m) {
  const f = new Feuille(BOITE.camp), A = L.abri, S = L.SCIE, F = L.FEU, d = (a, b) => Se.lieu(a, b);
  f.trace(m.niveaux, 'terre', .55);
  // l'abri : trois murs de rondins, le toit de tôle rayé, la façade ouverte ou fermée par la toile
  f.trace(trait([A(-2.9, 0), A(-2.9, 3), A(2.9, 3), A(2.9, 0)]), 'encre', 1.5).trace([-2.2, -1.5, -.8, -.1, .6, 1.3, 2, 2.6].map(x => trait([A(x, .25), A(x, 2.8)], { amp:.04 })).join(''), 'encre', .4); if (m.toile) f.trace(trait([A(1, -.05), A(2.9, -.05)]), 'encre', 1.5);
  // la table et ses bancs, le feu dans ses pierres, la corde à linge, le mur de pierres, le ruisseau de la source
  f.trace(trait([[-.45, -1.3], [.45, -1.3], [.45, 1.15], [-.45, 1.15]], { ferme:true }) + trait([[-.88, -1.35], [-.88, 1.2]]) + trait([[.88, -1.35], [.88, 1.2]]), 'encre', 1);
  f.trace(Array.from({ length:8 }, (_, i) => rond(F.x + Math.cos(i * .785) * .72, F.z + Math.sin(i * .785) * .72, .17, 6, .03)).join('') + flamme(F.x, F.z + .1), 'encre', .8);
  f.trace(Array.from({ length:9 }, (_, i) => rond(.9 + i * .65, -3.05 + .06 * (i % 2), .30, 7, .04)).join(''), 'encre', .55);
  f.trace(Array.from({ length:3 }, (_, i) => trait([[8.3, 4.9 + i * .42], [8.6, 4.72 + i * .42], [8.95, 4.95 + i * .42], [9.3, 4.74 + i * .42], [9.7, 4.95 + i * .42]], { amp:.02, pas:9 })).join(''), 'bleu', .9);
  if (m.recolte) { f.trace(trait([[S.x - .85, S.z], [S.x + .85, S.z]]) + [-.6, .6].map(x => trait([[S.x + x - .22, S.z - .35], [S.x + x + .22, S.z + .35]]) + trait([[S.x + x + .22, S.z - .35], [S.x + x - .22, S.z + .35]])).join('') + rond(L.BILLOT.x, L.BILLOT.z, .33, 9, .04), 'encre', .9).mot(S.x - .1, S.z + 1.25, 'la scie').mot(L.BILLOT.x + .55, L.BILLOT.z + .32, 'le billot', { a:'start', s:.92 }); }
  if (m.sapin === 'debout') f.trace(trait([[L.SAPIN.x, L.SAPIN.z], [L.SAPIN.x + .05, L.SAPIN.z - 1.9]]) + [.5, .9, 1.3].map((y, i) => trait([[L.SAPIN.x - .42 + i * .08, L.SAPIN.z - y + .2], [L.SAPIN.x, L.SAPIN.z - y], [L.SAPIN.x + .42 - i * .08, L.SAPIN.z - y + .2]], { pas:9 })).join(''), 'encre', 1).mot(L.SAPIN.x + .3, L.SAPIN.z + .95, 'le sapin mort');
  if (m.sapin === 'sol') f.trace(trait([[L.SAPIN.x, L.SAPIN.z], L.auSol(7)], { amp:.03 }), 'encre', 1.5);
  // la clairière du parachutage : les quatre feux en L
  if (m.feux) { const C = H.CLAIRIERE.feux; f.trace(trait([C[0], C[1], C[2], C[3]], { amp:.03 }), 'encre', .5, ' stroke-dasharray="4 5"').trace(C.map(([x, z]) => rond(x, z, .34, 7, .03) + flamme(x, z - .05, .55)).join(''), 'encre', .9).mot(5.2, 14.5, 'les quatre feux'); }
  // les deux chemins : celui de la vallée, et celui du ruisseau, par où l'on part
  f.trace([-.55, .55].map(c => trait([d(-1.2, c), d(2.6, c * 1.05), d(6.4, c * 1.1)], { amp:.09 })).join(''), 'encre', .8, ' stroke-dasharray="7 5"').mot(...(m.feux ? d(5.0, -.95) : d(2.8, 1.35)), 'la vallée', { a:m.feux ? 'end' : 'start' });
  f.trace(fleche([[1.9, -4.2], [2.4, -7.5], [2.2, -10.6], H.SORTIE], { amp:.10, t:.7 }), 'encre', .8, ' stroke-dasharray="7 5"').mot(3.1, -12.2, 'le ruisseau', { a:'start' });
  f.mot(0, -1.75, 'la table').mot(F.x + 1.15, F.z + .75, 'le feu', { a:'start' }).mot(...A(0, 3.85), 'l’abri').mot(8.9, 7.1, 'la source');
  if (m.fin) f.trace(fleche([d(6.2, -.9), d(4.4, -.2), d(2.3, 0)], { amp:.05, t:.8 }), 'rouge', 1.7).mot(...d(4.7, -1.5), 'ils montent', { c:'r', a:'end', s:1.05 });
  if (m.sentier) f.trace(trait([d(.9, -1.65), d(.9, 1.85)], { amp:.03 }) + trait([d(1.25, -1.6), d(1.25, 1.8)], { amp:.03 }), 'encre', 1.2);
  return f.bois(arbresDuCamp(j).filter(([x, z]) => z > -4 || Math.abs(x - 2.2) > 1.1));
}
function route(j, m) {
  const f = new Feuille(BOITE.route), z = R.ROUTE, b = R.LARGE, M = j.v2.cv.monde, petit = o => o.ax === o.bx && o.az === o.bz && o.r < .42; f.trace(m.niveaux, 'terre', .5);
  f.trace(trait([[-24, z - b], [9.5, z - b]], { amp:.10 }) + trait([[-24, z + b], [9.5, z + b]], { amp:.10 }), 'encre', 1.2).trace(trait([[-24, z - .5], [9.5, z - .5]]) + trait([[-24, z + .5], [9.5, z + .5]]), 'encre', .4, ' stroke-dasharray="9 7"');
  f.trace([[R.ABRI, 1.5], [R.ABRI2, 1.0], [[R.ROCHER[0] + 1.3, R.ROCHER[1] + .9], 1.35]].map(([p, r]) => caillou(p[0], p[1], r)).join(''), 'encre', 1);
  // la charge au fanion, le fil, la manette ; le traîneau au repli
  f.trace(trait([[R.CH.x, R.CH.z - .2], [2.35, 8.1], [2.05, 5.6], [1.35, 3.4], [-1.1, 2.15], [R.MANETTE[0] + .4, R.MANETTE[1]]], { amp:.06 }), 'encre', .7, ' stroke-dasharray="3 4"').trace(trait([[R.MANETTE[0], R.MANETTE[1] + .3], [R.MANETTE[0], R.MANETTE[1] - .7]], { pas:9 }) + trait([[R.MANETTE[0] - .5, R.MANETTE[1] - .7], [R.MANETTE[0] + .5, R.MANETTE[1] - .7]], { pas:9 }), 'encre', 1.4);
  f.trace(trait([[R.CH.x + .25, z - b + .3], [R.CH.x + .25, z - b - 1.7]], { pas:9 }), 'encre', 1).trace(trait([[R.CH.x + .25, z - b - 1.7], [R.CH.x + 1.35, z - b - 1.35], [R.CH.x + .25, z - b - 1]], { pas:9, amp:.03 }) + 'Z', 'rouge plein', 1);
  const [x, y] = R.REPLI; f.trace(trait([[x - .9, y - .35], [x + 1.0, y - .35]]) + trait([[x - .9, y + .35], [x + 1.0, y + .35]]) + [-.6, 0, .6].map(q => trait([[x + q, y - .35], [x + q, y + .35]])).join(''), 'encre', 1).trace(fleche([[x + .6, y - 1.6], [x + 1.6, y - 3.8], [R.ARRIVEE[0][0] + .1, R.ARRIVEE[0][1] - 1.4]], { amp:.10, t:1 }), 'encre', .8, ' stroke-dasharray="7 5"');
  f.trace(fleche([[-23, z + 3.1], [-17.4, z + 3.1]], { t:1 }), 'encre', 1.1).mot(-16.8, z + 3.5, 'le camion', { a:'start' }).mot(9.0, z + 3.5, 'la route', { a:'end' }).mot(R.CH.x - .9, z - b - .9, 'la charge', { a:'end' }).mot(R.MANETTE[0] - .4, R.MANETTE[1] - 1.3, 'la manette').mot(R.ROCHER[0] + 1.2, R.ROCHER[1] - 1.0, 'le guetteur').mot(x - 1.4, y + .3, 'le traîneau', { a:'end' }).mot(R.ARRIVEE[0][0] + 1.4, R.ARRIVEE[0][1] - .9, 'le camp', { a:'start' });
  return f.bois((M?.obs || []).filter(petit).map(o => [o.ax, o.az, o.r > .2 ? 1.05 : .75, o.r > .2 ? 'grand' : 'jeune']), .86);
}
/** De la maison au camp : un croquis donné par quelqu'un, sans échelle. */
function depart() {
  const f = new Feuille(BOITE.depart), T = [[3, 21.5], [5.2, 22.6], [1.9, 23.6], [2.2, 18.4], [6.2, 17.6], [9.6, 15.6], [3.9, 14.9], [6.8, 13.4], [12.6, 14.2], [4.9, 11.2], [9.2, 10.9], [15.7, 12.4], [12.9, 10.2], [7.2, 8.6], [16.6, 9.4], [10.4, 7.4], [19.2, 11.4], [19.6, 7.4], [5.1, 6.6], [18, 4.6], [8.2, 4.8]];
  f.bois(T.map(([x, z], i) => [x, z, 1 + .25 * hash(i), i % 6 === 4 ? 'hetre' : 'grand'])); const m = (x, z, s) => trait([[x - 1.3 * s, z], [x - 1.3 * s, z - 1.3 * s], [x, z - 2.3 * s], [x + 1.3 * s, z - 1.3 * s], [x + 1.3 * s, z], [x - 1.3 * s, z]], { amp:.04 }) + trait([[x - 1.6 * s, z - 1.1 * s], [x, z - 2.45 * s], [x + 1.6 * s, z - 1.1 * s]], { amp:.04 }) + trait([[x - .3 * s, z], [x - .3 * s, z - .75 * s], [x + .25 * s, z - .75 * s], [x + .25 * s, z]], { amp:.02 });
  f.trace(m(8, 27, 1.15), 'encre', 1.2).trace(m(15.6, 26, .72) + m(18.4, 26.7, .72) + m(16.8, 23.9, .62), 'encre', .7).trace(trait([[23, 21.6], [17.6, 21.2], [13.2, 23.2], [12.6, 26.8], [14.2, 30]], { amp:.08 }) + trait([[23, 22.8], [18, 22.3], [14.4, 23.9], [13.8, 26.7], [15.4, 30]], { amp:.08 }), 'encre', .9);
  f.trace(fleche([[7.4, 24.2], [6.6, 20.6], [8.2, 18.4], [7.4, 15.8], [10.6, 13], [9.2, 9.6], [12.6, 8], [12.9, 5.6]], { amp:.16, t:.9 }), 'rouge', 1.5, ' stroke-dasharray="8 5"').trace(trait([[0, 12.7], [3, 12.9], [6, 11.9], [9.6, 12.3], [14, 11.2], [18, 11], [23, 9.6]], { amp:.14 }), 'bleu', 1);
  f.trace(trait([[11.1, 4.7], [12.9, 2.5], [14.7, 4.7]]) + trait([[12.9, 2.5], [12.9, 4.6]], { amp:.03 }) + flamme(16, 4.4, .8), 'encre', 1.2);
  f.mot(8.6, 28.7, 'la maison').mot(17.9, 28.3, 'le village', { s:.92 }).mot(4.6, 25.2, 'le jardin', { a:'end', s:.92 }).mot(18.6, 20.4, 'les gendarmes', { c:'r' }).mot(1, 10.6, 'le ruisseau', { a:'start', s:.92 }).mot(12.8, 1.7, 'Baptiste', { s:1.15 });
  return f;
}

// ---------- la page de gauche
const CARTES = { cuisine:'depart', convoi:'route' };
/** Ce qu'il y a d'écrit à cette heure de l'histoire : date, lieu, lignes [texte, fait], rappel. */
export function page(j) {
  const G = j.G, h = G.h, v = j.v2, n = f => G.o.filter(f).length;
  if (!h || G.j === 2 && G.ph !== 'convoi' || G.j === 3) return { date:G.j > 1 ? `Jour ${G.j}` : 'Avant la nuit', lieu:'', l:v.lignes() || [], rappel:'' };
  const siffle = h.lebel >= 4 ? 'Sifflet. Deux coups courts : à couvert. Un long : on décroche.' : '';
  if (G.ph === 'cuisine') { const c = h.cu[j.net.self.id], m = c?.m || []; return { date:'Février 1943', lieu:'À la maison, avant le jour.', l:[[`Dans la musette : ${m.map(k => H.MUSETTE[k].toLowerCase()).join(', ') || 'trois choses, pas plus'}`, m.length >= 3], ['Partir par la porte de derrière, avant qu’on frappe', !!c?.parti]], rappel:'Par le jardin et le bois, jamais par la route. Là-haut, demander Baptiste. Personne n’y dit son vrai nom.' }; }
  if (G.ph === 'matin') return { date:'Février 1943', lieu:'Au camp, à l’arrivée.', l:[['Répondre à celui qui garde le sentier', h.acc > 1], ['Donner ton nom de maquis à Baptiste', !!h.noms?.[j.net.self.id]]], rappel:'Un mot de passe se retient. Il ne s’écrit nulle part.' };
  if (G.ph === 'convoi') return { date:'Le lendemain', lieu:'Sur la route, avant huit heures.', l:v.cv.lignes(), rappel:'Deux coups de sifflet courts : quelqu’un vient. La chouette : maintenant. Un long : on décroche.' };
  if (G.ph === 'soir') { const g = G.choix; return { date:'Février 1943', lieu:'Au camp, le premier soir.', l:[['Nettoyer le Lebel, il a pris l’humidité', h.net == null || h.net >= 2], ['Compter les cartouches', h.net == null || h.net >= 3], [g ? `Le feu, cette nuit : ${g === 'eau' ? 'éteint' : 'gardé'}` : 'Décider ensemble : garder le feu, ou l’éteindre', !!g]], rappel:siffle }; }
  if (G.ph === 'retour' && h.etape === 'bredouille') return { date:'Le même soir', lieu:'Au camp, les mains vides.', l:[['Des godillots pour chacun', false]], rappel:siffle };
  if (G.ph === 'retour' && h.etape === 'souliers') return { date:'Le même soir', lieu:'Au camp, avec les caisses.', l:[['Des godillots pour chacun', !!G.c.tous]], rappel:siffle };
  if (G.ph === 'retour') { const m = n(o => o.k === 'g' && o.e === 'monte'); return { date:'13 novembre 1943', lieu:'L’avion vient cette nuit.', l:[[`Quatre feux prêts dans la clairière, en L : ${m} sur 4`, m >= 4], ['Ne les allumer qu’au bruit du moteur', false], ['Quand les oiseaux se taisent : le feu, puis plus un geste', h.av2 === 3 && !h.causes.some(c => /avion en novembre/.test(c))]], rappel:`La lettre de la nuit : ${H.LETTRE.l}, ${H.LETTRE.dit}.` }; }
  if (G.ph === 'para') { const c = n(o => o.k === 'C' && o.e === 'cache'), s = h.soie.filter(q => q.roule).length, vu = h.etape === 'largage', le = h.le > 0 ? [['Porter Léon au camp, à deux', h.le >= 5]] : []; return { date:'13 novembre 1943', lieu:'La nuit du parachutage.', l:[[`Au moteur : les quatre feux, et la lettre ${H.LETTRE.l} à la lampe`, vu], ...le, [`Les containers sous l’abri : ${c} sur 3`, c >= 3], ['Apprendre la Sten', h.sten >= 3], [`Garnir les chargeurs : ${Math.min(2, h.remplis || 0)} sur 2`, (h.remplis || 0) >= 2], ['Éteindre les feux', vu && h.feux.every(f => !f)], [`Rouler la soie : ${s} sur 3`, vu && s >= 3 && h.soie.every(q => q.roule)]], rappel:vu ? siffle : `${H.LETTRE.l} : ${H.LETTRE.dit}.` }; }
  if (G.ph === 'fin7' || G.ph === 'noms') { const p = h.partis?.length || 0, B = G.o.find(o => o.k === 'B'); return { date:'14 novembre 1943', lieu:`Avant l’aube. On a ${pl(Math.max(1, Math.round((h.av || 60) / 60)), 'minute')} d’avance.`, l:[['Les papiers au feu : pas un nom ne doit rester', !!h.papiers], [`Un paquet de Sten à chacun, et qu’ils partent : ${p} sur ${H.CAMARADES.length}`, p >= H.CAMARADES.length], ['Léon, à deux, le dernier', !!h.blesse || B?.e === 'parti'], ...(h.film || h.filmDit ? [['La boîte de Paulo, au fond de l’abri : sa pellicule', !!h.film]] : []), ['Un long coup de sifflet, et on court au ruisseau', !!h.decroche]], rappel:'' }; }
  const l = G.r ? j.rec.lignes() : v.lignes() || []; if (h.lebel >= 1) l.push(['La leçon du Lebel, avec Baptiste', h.lebel >= 4]); return { date:'Février 1943', lieu:'Au camp, avant la nuit.', l, rappel:siffle || 'Le bois sec est sous les arbres. Trempé, il fume, et la fumée se voit.' };
}

export class Carnet {
  constructor(j) { this.j = j; this.cle = this.cc = this.co = ''; this.age = 0; this.el = $('carnet'); }
  get ouvert() { return !this.el.hidden; }
  bascule(on = this.el.hidden) { if (on === this.ouvert || on && this.j.v2?.seq) return; this.el.hidden = !on; this.vu = 1; this.j.son.page(); if (on) { this.ecrit(); if (this.lache) this.serre(); this.dessine(); } else if (this.j.guide) this.j.guide.age = Math.min(this.j.guide.age || 0, 3); } // refermé, les repères restent un moment à l'écran
  /** Les mots ; aussi dans la pause. */
  ecrit() {
    const j = this.j, G = j.G, P = page(j), h = G.h, D = G.o.filter(o => o.k === 'd' && o.m > .5).length;
    const rouge = [...(h?.causes || []).map(c => `Repérés : ${c.charAt(0).toLowerCase()}${c.slice(1)}.`), ...(!h && G.c.rep ? [`Repérés : ${G.c.rep} fois.`] : []), ...(D ? [`${pl(D, 'bûche')} ${D > 1 ? 'ont' : 'a'} pris l’eau : le bois mouillé fume.`] : [])], k = JSON.stringify([P, rouge]); if (k === this.cle) return; this.cle = k;
    for (const q of ['taches', 'reste']) $(q).replaceChildren(...P.l.map(([s, f]) => { const e = document.createElement('li'); e.append(Object.assign(document.createElement('span'), { textContent:s })); if (f) e.className = 'fait'; return e; }));
    $('cdate').textContent = P.date; $('clieu').textContent = P.lieu; $('note').replaceChildren(...rouge.map(s => Object.assign(document.createElement('span'), { textContent:s }))); $('rappel').textContent = P.rappel; $('codec').textContent = j.net.self.code ? `Code de la partie : ${j.net.self.code}` : ''; this.serre();
  }
  /** Une longue liste s'écrit plus serré, pour tenir dans la page. */
  serre() { const g = this.el.querySelector('.g'); if (!this.ouvert) { this.lache = 1; return; } this.lache = 0; g.style.removeProperty('--l'); const l = parseFloat(getComputedStyle(g).lineHeight); for (let k = .96; k > .6 && g.scrollHeight > g.clientHeight + 2; k -= .04) g.style.setProperty('--l', (l * k).toFixed(2) + 'px'); }
  /** La carte du moment, redessinée seulement quand elle change ; puis les repères, à chaque image. */
  dessine() {
    const j = this.j, G = j.G, h = G.h, c = CARTES[G.ph] || 'camp', a = G.r?.a.e, m = { toile:!!G.toile, recolte:G.j === 1, sapin:G.j === 1 && G.r ? a === 'debout' ? 'debout' : a === 'sol' || a === 'tombe' ? 'sol' : '' : '', feux:G.ph === 'retour' && h?.etape === 'feux' || G.ph === 'para', fin:G.ph === 'fin7', sentier:G.ph === 'para' || G.ph === 'fin7' }, k = c + JSON.stringify(m), s = $('cplan');
    if (k !== this.cc) { this.cc = k; const B = BOITE[c]; if (c !== 'depart') m.niveaux = (this.nv ||= {})[c] ||= niveaux(j.haut, B, c === 'camp' ? 7 : 0); const f = c === 'camp' ? camp(j, m) : c === 'route' ? route(j, m) : depart(); this.k = f.k; this.b = B; s.setAttribute('viewBox', B.map((v, i) => i < 2 ? v * U : (v - B[i - 2]) * U).join(' ')); s.innerHTML = `${f.svg()}<g id="cbut"></g><g id="clui" class="lui"><circle r="${r1(3.4 * f.k)}"/><text x="${r1(5.5 * f.k)}" y="${r1(4 * f.k)}" font-size="${r1(13 * f.k)}"></text></g><path id="cmoi" class="moi" d="M0 ${r1(8.5 * f.k)}L${r1(-4.6 * f.k)} ${r1(-4.6 * f.k)}L0 ${r1(-2 * f.k)}L${r1(4.6 * f.k)} ${r1(-4.6 * f.k)}Z"/>`; this.co = ''; }
    // le crayon rouge : autour de ce qu'on cherche en ce moment
    const K = this.k, [x0, z0, x1, z1] = this.b, dans = (x, z, e = .8) => [Math.max(x0 + e, Math.min(x1 - e, x)), Math.max(z0 + e, Math.min(z1 - e, z))], but = c === 'depart' ? [{ x:7.9, z:25.6 }] : (j.guide?.b?.l || []).slice(0, 4), o = but.map(q => `${r1(q.x)},${r1(q.z)}`).join('|');
    if (o !== this.co) { this.co = o; $('cbut').innerHTML = `<path class="rouge" stroke-width="${r1(1.7 * K)}" d="${but.map(q => { const [x, z] = dans(q.x, q.z), r = (c === 'depart' ? 2.3 : but.length > 1 ? .85 : 1.05) * K; return rond(x, z, r, 14, .10 * K) + rond(x + .06 * K, z - .05 * K, r * 1.10, 13, .10 * K); }).join('')}"/>`; }
    const M = $('cmoi'), q = j.c, E = $('clui'), A = j.autre(), l = A && j.C[j.lui]; M.style.display = c === 'depart' || !q ? 'none' : ''; if (q) { const [x, z] = dans(q.x, q.z, .4); M.setAttribute('transform', `translate(${r1(x * U)} ${r1(z * U)}) rotate(${r1(-q.ry * 57.2958)})`); }
    E.style.display = c === 'depart' || !l ? 'none' : ''; if (l) { const [x, z] = dans(l.x, l.z, .4); E.setAttribute('transform', `translate(${r1(x * U)} ${r1(z * U)})`); if (E.lastChild.textContent !== A.name) E.lastChild.textContent = A.name; }
  }
  /** Chaque image : la carte suit tant que le carnet est ouvert ; au camp, un mot pour dire qu'il existe. */
  pas(dt) {
    const j = this.j, G = j.G; if (this.phv !== G.ph) { this.phv = G.ph; if (this.ouvert && /noms|fin$|bilan/.test(G.ph)) this.el.hidden = true; } if (this.ouvert && j.v2?.seq) this.el.hidden = true; // un écran noir : on le range
    if (this.ouvert) this.dessine(); else if (!this.vu && G.h && G.ph === 'travail' && !j.intro && !j.dit_ && (this.age += dt) > 24) { this.vu = 1; j.info('Tab : le carnet, avec la carte du camp.'); }
  }
}
