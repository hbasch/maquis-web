// La récolte à l'écran : ce qu'on peut ramasser, couper, abattre et porter, ce qu'il reste à faire avant la nuit, et ce qui change au camp.
// Les règles sont dans recolte.js (l'hôte) ; ici, chaque machine dessine l'état reçu avec les objets de reel/recolte.js (S.recolte).
import * as THREE from 'three';
import * as L from './lieux.js';
import { suit, main, serre, TRAIT } from './corps.js';
import * as R from './recolte.js';
import { secours } from './recolte_simple.js';
const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const q0 = new THREE.Quaternion(), e0 = new THREE.Euler(), M0 = new THREE.Matrix4(), VENTRE = [[0, -.28, 0], [0, -.58, 0]];
TRAIT.chauffe = { d:3.4, c:.72, p:0 }; // debout devant le feu, les mains tendues
const pl = (n, m, s = 's') => `${n} ${m}${n > 1 ? s : ''}`;

export class Recolte {
  constructor(j) { this.j = j; this.d = j.S.recolte || secours(j.S, j.haut); this.v = {}; this.t = 0; this.calme = 0; this.feu = 1; this.fume = 0; this.seg = null; this.but1 = this.but2 = null; }
  get G() { return this.j.G; }
  get r() { return this.j.G.r; }
  get actif() { return !!this.r && this.G.j === 1; }
  get moi() { return this.j.net.self.id; }
  mien(k) { return this.G.o.find(o => o.k === k && o.p === this.moi); }
  /** La hache en main ou dans le dos de ce joueur : 'main', 'dos' ou rien. */
  hache(id) { const h = id && this.r && R.hache(this.G); return h && (h.p === id && 'main' || h.de === id && 'dos') || null; }
  /** Où est la hache quand personne ne la tient : dans la souche, sinon contre le billot (jeu.js). */
  get souche() { const h = this.r && R.hache(this.G); return h?.e === 'souche' && this.d.plantee || null; }
  /** On ne scie que la bille posée sur le chevalet. */
  get scie() { return (!this.actif || this.r.a.e === 'chevalet') && !this.j.v2?.h?.lv.fin; }
  get T() { return this.G.o.find(o => o.k === 'T'); }
  porteBille(id) { const T = this.T; return !!T && T.e === 'deux' && (T.p === id || T.p2 === id); }
  /** Où en est la journée, de 0 (matin) à 1 (fin d'après-midi) : le temps passé, ou le travail fait. */
  jour() { const G = this.G, r = this.r, k = [R.bois(r) / r.bes.m, r.l / r.bes.r, r.a.e === 'debout' ? 0 : 1, G.coupes / L.COUPES, G.o.filter(o => o.k === 'd').length / 10, G.clous.filter(c => c >= 1).length / 4].map(v => cl(v)); return cl(Math.max(r.t / R.NUIT.baisse, .8 * k.reduce((a, b) => a + b) / k.length)); }
  /** Le rappel de Baptiste quand rien n'avance. */
  suite() { const G = this.G, r = this.r; if (!this.actif) return null; return R.bois(r) < r.bes.m ? 'Il manque encore du bois mort. Sous les arbres, il est resté sec.' : r.l < r.bes.r ? 'Les lits sont posés sur la terre gelée. Il faut des branches de sapin dessous.' : r.a.e === 'debout' ? 'Le sapin mort est toujours debout. La hache est près de la table.' : this.T ? 'Le tronc est resté dans la neige. Il se porte à deux.' : null; }
  /** Ce que la main va prendre : la branche au sol, ou la branche basse d'un sapin. */
  vise(q, g) {
    const j = this.j, moi = q === j.c; let p = moi && (g === 'ramasse' ? this.vers : this.arbre); if (!p) { const l = g === 'ramasse' ? this.d.branches : this.d.sapins, d = this.moins(l, q); p = d && d[0] < 3 ? d[1] : { x:q.x + Math.sin(q.ry) * .5, z:q.z + Math.cos(q.ry) * .5, r:.3 }; }
    if (g === 'ramasse') q.vers.set(p.x, j.haut(p.x, p.z) + (p.y ?? .05), p.z); else { const D = Math.max(.01, Math.hypot(q.x - p.x, q.z - p.z)); const l = p.l || .46; q.vers.set(q.x + (p.x - q.x) / D * l, j.haut(q.x, q.z) + (p.h || 1.42), q.z + (p.z - q.z) / D * l); }
  }
  moins(l, c) { let m = null; for (const q of l) { const D = Math.hypot(q.x - c.x, q.z - c.z); if (!m || D < m[0]) m = [D, q]; } return m; }
  /** Un mur de l'abri entre la main et ce qu'elle prendrait : on ne casse pas une branche à travers les rondins. */
  rondins(q) {
    const c = this.j.c, cote = (ax, az, bx, bz, x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax) > 0; if (Math.hypot(q.x - c.x, q.z - c.z) > 5) return false;
    return this.j.murs.some(o => o.abri && cote(o.ax, o.az, o.bx, o.bz, c.x, c.z) !== cote(o.ax, o.az, o.bx, o.bz, q.x, q.z) && cote(c.x, c.z, q.x, q.z, o.ax, o.az) !== cote(c.x, c.z, q.x, q.z, o.bx, o.bz));
  }
  // ---------- ce qu'on peut faire, à portée
  cibles(add, main0) {
    const j = this.j, G = this.G, r = this.r, d = this.d; if (!r || G.ph !== 'travail') return; const a = r.a, libre = a.e !== 'debout' && a.e !== 'tombe', main = libre ? main0.filter(o => o.k !== 'H') : main0;
    const m = main.find(o => o.k === 'm'), s = main.find(o => o.k === 'r'), h = main.find(o => o.k === 'H'), cours = G.h?.lebel >= 1 && G.h.lebel < 4, vide = !main.length && !cours, T = this.T; // la leçon du Lebel : on ne commence rien d'autre, on pose ce qu'on a dans les bras
    // il y a du bois partout : les mains vides, il laisse passer les autres gestes, surtout trempé, et quand le feu en a assez il faut être dessus
    const manque = R.bois(r) + (m?.n || 0) < r.bes.m, devant = q => Math.cos(Math.atan2(q.x - j.c.x, q.z - j.c.z) - j.cy);
    if (vide || !cours && m && m.n < R.PLEIN.m) d.branches.forEach((q, i) => { if (!R.dispo(r, q, i) || this.rondins(q)) return; if (q.h) return add([q.x, q.z], manque ? 1.55 : 1.0, 'Casser du bois sec sur le tronc', () => this.tronc(q, i), manque ? vide ? .5 : 0 : 3); if (q.sec ? devant(q) > -.35 : manque && devant(q) > .55) /* trempé, il ne se propose qu'à celui qui le regarde, tout près : sinon il s'offrait partout, même face à la toile */ add([q.x, q.z], !manque ? .95 : q.sec || m ? 1.5 : 1.05, q.sec ? 'Ramasser du bois mort, bien sec' : 'Ramasser du bois mort, trempé', () => { this.vers = q; j.fais('ramasse', [q.x, q.z], .42, { a:'ramasse', i }); }, (q.sec ? 0 : 1.6) + (manque ? vide ? .6 : 0 : 3), q.y ?? .12); });
    if (vide || !cours && s && s.n < R.PLEIN.r) d.sapins.forEach((q, i) => { if ((r.sa[i] || 0) < R.PAR_SAPIN && !this.rondins(q)) add([q.x, q.z], q.r + 1.15, this.couteau() ? 'Couper des branches de sapin au couteau' : 'Casser des branches de sapin', () => { this.arbre = q; j.fais('casse', [q.x, q.z], q.r + .42, { a:'casse', i }, null, null, this.couteau() ? .62 : 1); }); });
    // les baies vont dans la poche : on les cueille les mains vides, on les donne quand on passe à la marmite
    if (vide && d.eglantiers) L.EGLANTIERS.forEach((q, i) => { if (!r.eg.includes(i)) add(q, 2.2, 'Cueillir les baies d’églantier', () => { this.arbre = { x:q[0], z:q[1], r:.4, h:1.05 }; j.fais('casse', q, .92, { a:'cueille', i }, null, null, .8); }); });
    if (vide && !(r.ch?.[this.moi] > R.TIEDE * .4)) add([L.FEU.x, L.FEU.z], 2.1, 'Se chauffer les mains', () => { const F = [L.FEU.x, L.FEU.z], ou = j.autour(F, 1.14); j.fais('chauffe', ou || F, ou ? 0 : 1.14, { a:'chauffe' }, null, F); }, .7);
    const po = r.po?.[this.moi] || 0; if (po) add(L.MARMITE.p, 2.3, `Donner les baies à Marcel (${pl(po, 'poignée')})`, () => { const F = [L.FEU.x, L.FEU.z], ou = j.autour(F, 1.0); this.arbre = { x:F[0], z:F[1], r:.4, h:1.16, l:.60 }; j.fais('casse', ou || F, ou ? 0 : 1.0, { a:'tisane' }, null, F, .8); }, -.3);
    // le lièvre : au collet, puis sur la table, où Marcel s'en charge
    if (vide && !r.li && d.lievre) add(L.LIEVRE.p, 1.8, 'Prendre le lièvre au collet', () => { this.vers = { x:L.LIEVRE.p[0], z:L.LIEVRE.p[1] }; j.fais('ramasse', L.LIEVRE.p, .45, { a:'lievre' }, null, null, 1.5); }, -.3);
    if (main.some(o => o.k === 'h')) add(L.LIEVRE.pose, 2.5, 'Poser le lièvre sur la table', () => j.fais('rend', L.LIEVRE.table, 0, { a:'marcel' }, null, L.LIEVRE.pose), -.3);
    // le sac des charbonniers : devant leur four, puis près du feu
    if (vide && !r.cb && d.four) add(L.CHARBON.sac, 1.8, 'Prendre le sac de charbon de bois', () => { const [x, z] = L.CHARBON.sac; this.vers = { x, z }; j.fais('ramasse', L.CHARBON.sac, .50, { a:'charbon' }, null, null, 1.5); }, -.3);
    if (main.some(o => o.k === 'w')) add(L.CHARBON.pose, 2.4, 'Poser le charbon près du feu', () => { const P = L.CHARBON.pose, ou = j.autour(P, .66); j.v2.vers = [...P, .42]; j.fais('range', ou || P, ou ? 0 : .66, { a:'sac' }, null, P); }, -.3);
    if (vide) for (const o of G.o) if ('mrhw'.includes(o.k) && o.e === 'sol') add([o.x, o.z], 1.5, o.k === 'm' ? 'Reprendre le bois mort' : o.k === 'h' ? 'Reprendre le lièvre' : o.k === 'w' ? 'Reprendre le sac de charbon' : 'Reprendre les branches de sapin', () => { this.vers = o; j.fais('ramasse', [o.x, o.z], .42, { a:'reprend', id:o.id }); });
    if (m) add([L.FEU.x, L.FEU.z], 2.5, `Nourrir le feu (${pl(m.n, 'branche')})`, () => { const F = [L.FEU.x, L.FEU.z], ou = j.autour(F, 1.12); j.v2.vers = [L.FEU.x + (L.TAS[0] - L.FEU.x) * .35, L.FEU.z + (L.TAS[1] - L.FEU.z) * .35, .16]; j.fais('range', ou || F, ou ? 0 : 1.12, { a:'nourrit' }, null, F); });
    if (s) add(L.LITIERE.p, 2.2, 'Étaler les branches de sapin', () => { const [x, z] = L.abri(-.3, 1.9); j.v2.vers = [x, z, .15]; j.fais('range', L.LITIERE.p, 0, { a:'etale' }, null, [x, z]); });
    if (vide && a.e === 'debout' && R.hacheLibre(G) && !G.o.some(o => o.e === 'billot')) add([L.BILLOT.x, L.BILLOT.z], 1.7, 'Prendre la hache pour abattre le sapin mort', () => j.fais('hache', L.POSTE, 0, { a:'hache' }, null, L.HACHE));
    if (h && a.e === 'debout') add([L.SAPIN.x, L.SAPIN.z], 2.2, 'Abattre le sapin mort', () => j.entre('abat'));
    // quelqu'un attend à l'autre bout : on y va même les bras pleins, le bois se pose à terre
    if (T && (vide && T.e === 'sol' || T.e === 'attend' && T.p !== this.moi && main.every(o => 'mr'.includes(o.k)))) add([T.x, T.z], 2.1, T.e !== 'attend' ? 'Porter le tronc, à deux' : !main.length ? 'Prendre l’autre bout' : 'Poser ton bois et prendre l’autre bout', () => j.v2.h.prends(T), -1);
  }
  /** Paulo et les rondins, à partir du troisième : il en prend un, l'apporte, attend que la hache ait fini, le pose sur le billot. Vrai s'il s'en occupe ; chaque machine le fait marcher, l'hôte décide. */
  apporte(c, dt) {
    const j = this.j, G = this.G, r = this.r, B = L.BILLOT; if (!this.actif || G.ph !== 'travail') { if (c.aide) { c.aide = c.kb = false; if (/^(prend|pose|range)$/.test(c.geste)) { c.geste = null; c.f = 0; } } return false; }
    const o = r.pl != null && G.o.find(o => o.id === r.pl && o.k === 'b'), g = c.geste; if (c.aide && /^(prend|pose|range)$/.test(g)) { c.v = 0; if ((c.f += dt / TRAIT[g].d) >= 1) { c.geste = null; c.f = 0; } return true; }
    if (!o) { c.kb = false; return c.aide = r.br != null && this.rentre(c, dt); } c.aide = c.kb = true; c.presse = false; const va = (p, a, d) => this.va(c, p, a, d, dt);
    if (o.e === 'sol') { return this.baisse(c, o, dt); }
    if (o.e !== 'main' || o.p !== 'Paulo') return true; this.apO = null; const pris = G.o.some(q => q.e === 'billot') || [j.c, j.autre() && j.C[j.lui]].some(q => q && q.geste === 'fend' && q.f > .06), P = pris ? L.AIDE.loin : L.AIDE.p;
    if (va(P, Math.atan2(B.x - P[0], B.z - P[1]), .14) && !pris) { c.geste = 'pose'; c.f = 0; } return true;
  }
  /** Il marche jusqu'à p et se tourne vers a ; vrai une fois en place, à d mètres près. */
  va(c, p, a, d, dt) { if (Math.hypot(p[0] - c.x, p[1] - c.z) > d) { this.j.marche(c, p, dt, a); return false; } c.v = 0; c.x += (p[0] - c.x) * Math.min(1, dt * 6); c.z += (p[1] - c.z) * Math.min(1, dt * 6); return c.tourne(a, dt, 7) < .2; }
  /** Un joueur est-il à cet endroit ? Paulo se met ailleurs plutôt que d'attendre qu'il s'en aille. */
  occupe(p, d = .6) { const j = this.j; return [j.c, j.autre() && j.C[j.lui]].some(q => q && Math.hypot(q.x - p[0], q.z - p[1]) < d); }
  /** Prendre ce qui est au sol : il vient du côté où il y a la place, et se baisse. */
  baisse(c, o, dt) {
    if (this.apO !== o.id || this.occupe(this.apP)) { this.apO = o.id; const a = Math.atan2(c.x - o.x, c.z - o.z); let m = null; for (let i = 0; i < 12; i++) { const w = a + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .52, x = o.x + Math.sin(w) * .42, z = o.z + Math.cos(w) * .42; if (L.libre(this.j.obs, x, z, .22) && !this.occupe([x, z])) { m = [x, z]; break; } } this.apP = (m || [o.x + Math.sin(a) * .42, o.z + Math.cos(a) * .42]).map(v => +v.toFixed(2)); }
    if (this.va(c, this.apP, Math.atan2(o.x - this.apP[0], o.z - this.apP[1]), .14, dt)) { c.geste = 'prend'; c.f = 0; } return true;
  }
  /** Les bûches, quand tout est fendu : Paulo en prend quatre et va les ranger ; si un joueur range les siennes, il attend son tour ; s'il reste planté devant le tas, il se met à côté. */
  rentre(c, dt) {
    const j = this.j, r = this.r; c.presse = false; if (r.br !== 'pile') { const o = this.G.o.find(o => o.id === r.br); return !o || o.e !== 'sol' || this.baisse(c, o, dt); } this.apO = null;
    const J = [j.c, j.autre() && j.C[j.lui]].filter(Boolean), la = (p, d) => J.some(q => Math.hypot(q.x - p[0], q.z - p[1]) < d), P0 = L.PILE.porte, vient = J.some(q => q.geste === 'range' || q.ira && Math.hypot(q.ira[0] - P0[0], q.ira[1] - P0[1]) < .5);
    this.plante = la(P0, .85) && !vient ? (this.plante || 0) + dt : 0; const P = this.plante > 1.2 && [...L.PILE.cote].sort((a, b) => Math.hypot(a[0] - c.x, a[1] - c.z) - Math.hypot(b[0] - c.x, b[1] - c.z)).find(p => !la(p, .62)) || P0, pris = vient || la(P, P === P0 ? .85 : .55), A = pris ? L.PILE.attend : P; if (this.va(c, A, Math.atan2(L.PILE.p[0] - A[0], L.PILE.p[1] - A[1]), .16, dt) && !pris) { c.geste = 'range'; c.f = 0; } return true;
  }
  /** Les mains chaudes, on travaille plus vite. */
  get vif() { return this.actif && this.r.ch?.[this.moi] > 0; }
  /** Les mains au feu : on les frotte l'une contre l'autre, puis on les tend, paumes vers les flammes. */
  chauffe(q) {
    const f = q.f, w = lis(.03, .18, f) * (1 - lis(.86, 1, f)), u = lis(.44, .58, f), s = Math.sin(f * 46) * .022 * lis(.14, .2, f) * (1 - lis(.40, .48, f)), y = this.j.haut(q.x, q.z), P = q.dir(0, 0, .34 + .10 * u).add(V(q.x, y + 1.08 + .02 * u, q.z));
    for (const [c, k] of [['L', 1], ['R', -1]]) { main(q.h, c, P.clone().add(q.dir((.030 + .085 * u) * k, s * k, s * k * .6)), q.dir(.7 * k, -.8, -.2), q.dir(-k * .25 * u, 1 - .8 * u, -.5 * u).normalize(), w, q.dir(-.35 * k * (1 - u), .20 + .25 * u, 1).normalize()); serre(q.h, c, .22, .26, .3, w); }
    q.vise(V(L.FEU.x, y + .45, L.FEU.z), .6 * w);
  }
  /** Une branche morte restée sur un tronc : on se met à côté, on la casse à deux mains. */
  tronc(q, i) {
    const j = this.j, a = q.dir, l = [1, -1].map(s => [q.x + Math.cos(a) * s * .60, q.z - Math.sin(a) * s * .60]).filter(p => L.libre(j.obs, p[0], p[1], .20)).sort((m, n) => Math.hypot(m[0] - j.c.x, m[1] - j.c.z) - Math.hypot(n[0] - j.c.x, n[1] - j.c.z))[0];
    this.arbre = { x:q.x, z:q.z, r:.3, h:q.h, l:.52 }; j.fais('casse', l || [q.x, q.z], l ? 0 : .6, { a:'ramasse', i }, null, [q.x, q.z], .5);
  }
  couteau() { return !!this.G.h?.cu?.[this.moi]?.m.includes('couteau'); }
  // ---------- ce qu'il faut faire
  /** La consigne pendant la récolte. suite : l'étape d'après du bois et de la toile (guide.js) ; null laisse faire le guide. */
  but({ main, lieu, suite }) {
    const j = this.j, G = this.G, r = this.r, a = r.a, c = j.c, id = this.moi, nomA = j.autre()?.name || 'l’autre', T = this.T; if (main.length) this.commence = 1; if (main.some(o => 'bdL'.includes(o.k))) return null;
    // on arrive : la musette d'abord, tant qu'on n'a rien pris d'autre
    if (!this.commence && r.t < 45 && G.h && !G.h.mus?.[id]) return { t:'Pose ta musette', s:'Ton clou t’attend, au fond de l’abri.', l:[lieu(...L.MUSETTES[j.v2.h.ordre()].p, 'Ton clou', 1.45)] };
    const m = main.find(o => o.k === 'm'), s = main.find(o => o.k === 'r'), h = main.find(o => o.k === 'H'), S = L.SAPIN, feu = lieu(L.FEU.x, L.FEU.z, 'Le feu', .9);
    if (T && T.e === 'deux' && (T.p === id || T.p2 === id)) return { t:'Porte le tronc au chevalet', s:'Au même pas, à deux.', l:[lieu(L.SCIE.x, L.SCIE.z, 'Le chevalet', 1.1)] };
    if (T && T.e === 'attend') return T.p === id ? { t:j.autre() ? `Attends ${nomA}` : 'Marcel arrive', s:'Il faut quelqu’un à l’autre bout.' } : { t:'Aide à porter le tronc', s:`${nomA} tient l’autre bout.`, urgent:1, l:[lieu(T.x, T.z, 'L’autre bout', .5)] };
    if (a.e === 'tombe') return { t:'Il tombe !', s:'Recule.', urgent:1 };
    if (main.some(o => o.k === 'h')) return { t:'Rapporte le lièvre au camp', s:'Marcel saura quoi en faire.', l:[lieu(...L.LIEVRE.pose, 'Sur la table', 1.1)] };
    if (main.some(o => o.k === 'w')) return { t:'Rapporte le charbon au camp', s:'Près du feu. Il chauffera toute la nuit, sans fumée.', l:[lieu(...L.CHARBON.pose, 'Près du feu', .8)] };
    if (h && a.e === 'debout') return { t:'Abats le sapin mort', s:'Cinq bons coups, toujours au même endroit.', p:[a.n * R.COUPS, R.COUPS], l:[lieu(S.x, S.z, 'Le sapin mort', 1.7)] };
    if (m) { const q = this.but3 = m.n < R.PLEIN.m && R.bois(r) + m.n < r.bes.m ? this.garde(this.but3, () => this.proche(c, true, 5)) : null; return q ? { t:'Du bois mort pour le feu', s:`Tu en portes ${m.n} sur ${R.PLEIN.m}. Encore, ou rapporte-les au feu.`, l:[lieu(q.x, q.z, 'Encore du sec', .35), feu] } : { t:'Porte le bois mort au feu', s:m.h ? `${pl(m.h, 'branche')} trempée${m.h > 1 ? 's' : ''} : ça fumera.` : m.n < R.PLEIN.m && R.bois(r) + m.n < r.bes.m ? `Il est sec. Tu peux en porter ${R.PLEIN.m} à la fois.` : 'Il est sec. Il brûlera sans fumer.', l:[feu] }; }
    if (s) { const q = this.but4 = s.n < R.PLEIN.r && r.l + s.n < r.bes.r ? this.garde2(this.but4, () => this.sapin(c, 5)) : null; return q ? { t:'Des branches pour les lits', s:`${pl(s.n, 'brassée')} sur ${R.PLEIN.r}. Encore, ou étale-les dans l’abri.`, l:[lieu(q.x, q.z, 'Encore une brassée', 1.3), lieu(...L.LITIERE.p, 'Les lits', .7)] } : { t:'Étale les branches dans l’abri', s:'Une couche épaisse entre la terre gelée et le dos.', l:[lieu(...L.LITIERE.p, 'Les lits', .7)] }; }
    // la toile commencée et l'abri tout proche : on finit les clous avant de repartir
    if (G.toile && G.clous.some(v => v < 1)) { const [x, z] = L.abri(1.9, 0); if (Math.hypot(x - c.x, z - c.z) < 4) return null; }
    // un rondin attend sur le billot, tout près : on le fend, la consigne ne change pas entre deux gestes
    if (a.e === 'chevalet' && j.pris !== 'fend' && G.o.some(o => o.e === 'billot') && Math.hypot(L.BILLOT.x - c.x, L.BILLOT.z - c.z) < 2.4) return null;
    return this.liste({ lieu, suite });
  }
  /** Les mains vides : la liste d'avant la nuit, dans l'ordre qu'on veut. */
  liste({ lieu, suite }) {
    const j = this.j, G = this.G, r = this.r, a = r.a, c = j.c, l = [], n = [], T = this.T, D = G.o.filter(o => o.k === 'd'), H = R.hache(G), autre = H && H.p && H.p !== this.moi;
    const fait = R.bois(r) >= r.bes.m, lits = r.l >= r.bes.r, pile = R.pile(G), clous = G.clous.filter(v => v >= 1).length, etape = a.e === 'chevalet' ? suite() : null;
    // le bois mort : la branche sèche la plus proche
    n.push(['Du bois mort pour le feu', Math.min(R.bois(r), r.bes.m), r.bes.m]); if (!fait) { const q = this.but1 = this.garde(this.but1, () => this.proche(c, true, 99)); if (q) l.push(lieu(q.x, q.z, 'Du bois sec', q.h || .4)); }
    n.push(['Des branches vertes pour les lits', Math.min(r.l, r.bes.r), r.bes.r]); if (!lits) { const q = this.but2 = this.garde2(this.but2, () => this.sapin(c, 99)); if (q) l.push(lieu(q.x, q.z, 'Des branches vertes', 1.5)); }
    // la chaîne du bois de nuit : une étape après l'autre
    const etape5 = (s, k) => n.push([s, 0, 0, '', `étape ${k} sur 5`]); if (a.e === 'debout') { etape5('Le sapin mort : l’abattre', 1); if (!autre) l.push(lieu(...L.HACHE, 'La hache', .85)); }
    else if (T) { etape5('Le sapin mort : porter le tronc à deux', 2); l.push(lieu(T.x, T.z, 'Le tronc', .5)); }
    else if (G.coupes < L.COUPES) etape5(j.eux ? 'Le sapin mort : Paulo et Gaspard le scient' : 'Le sapin mort : scier le tronc', 3);
    else if (D.length < L.N_BILLETS * 2) etape5('Le sapin mort : fendre les rondins', 4);
    else if (pile < L.N_BILLETS * 2) etape5('Le sapin mort : rentrer les bûches', 5); else n.push(['Le sapin mort : au sec, sous le toit', pile, L.N_BILLETS * 2]);
    n.push(['La toile de l’abri : la clouer', clous, 4]);
    if (etape?.l) l.push(...etape.l); if (clous < 4 && (!etape?.l || !/toile|clou/i.test(etape.t))) l.push(G.toile ? lieu(...L.CLOUS[G.clous[0] < 1 || G.clous[2] < 1 ? 0 : 1].pied, 'Clouer la toile', 1.55) : lieu(...L.ROULEAU, 'La toile', .6));
    l.sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z));
    if (n.every(([, f, t]) => t && f >= t)) return { t:'Le camp est prêt', s:'La nuit tombe. On se retrouve autour du feu.' };
    // les trouvailles : un plus, jamais une condition ; on ne dit pas où elles sont, seulement où les donner. Deux au plus à l'écran, les dernières dont on a parlé ; le carnet les garde toutes
    const tr = []; if (r.ph && !r.pb && !fait) tr.push(['Le bois sec, là où tape le pic noir', 0, 0]); if (r.eh || r.eg.length) { const poche = Object.values(r.po || {}).reduce((s, v) => s + v, 0); tr.push(poche && r.ti + poche >= R.BAIES ? ['Des baies d’églantier : à la marmite, chez Marcel', 0, 0] : ['Des baies d’églantier, pour la tisane', Math.min(r.ti + poche, R.BAIES), R.BAIES]); if (r.po?.[this.moi]) l.unshift(lieu(...L.MARMITE.p, 'La marmite', 1.1)); }
    if (r.lh && r.li < 2) tr.push(['Le collet de Gaspard, au bout des traces', 0, 0]); if (r.fh && !r.cb) tr.push(['Le four des charbonniers, derrière le poêle', 0, 0]); { const reste = tr.filter(([, f, t]) => !t || f < t).slice(-2); if (reste.length) n.push(['Si tu as le temps', 0, 0, 'titre'], ...reste.map(([s, f, t]) => [s, f, t, 'plus'])); }
    const tard = r.t > R.NUIT.baisse; return { t:'Avant la nuit', s:tard ? 'Le jour baisse. Ce qui manque manquera cette nuit.' : 'Dans l’ordre que tu veux.', n, l:l.slice(0, 5), doux:1, urgent:tard ? 1 : 0 };
  }
  garde(q, f) { const i = q && this.d.branches.indexOf(q); return q && i >= 0 && R.dispo(this.r, q, i) && Math.hypot(q.x - this.j.c.x, q.z - this.j.c.z) < 7 ? q : f(); }
  garde2(q, f) { const i = q && this.d.sapins.indexOf(q); return q && i >= 0 && (this.r.sa[i] || 0) < R.PAR_SAPIN ? q : f(); }
  /** À pied, en contournant : la carte des distances ne se refait que si le joueur a bougé. */
  apied(c) { const a = this.ap; if (a && Math.hypot(a.x - c.x, a.z - c.z) < .8 && a.e === this.obsE) return a.f; this.ap = { x:c.x, z:c.z, e:this.obsE, f:L.apied(this.j.obs, [c.x, c.z]) }; return this.ap.f; }
  /** La branche à prendre la plus proche, sèche de préférence. */
  proche(c, sec, max) { const f = this.apied(c); let m = max, b = null; this.d.branches.forEach((q, i) => { if (sec && !q.sec || q.pic && !this.r.pb || !R.dispo(this.r, q, i)) return; const D = f(q.x, q.z) - (q.a ? 4 : 0); if (D < m && D + (this.derriere(c, q) ? 6 : 0) < m) { m = D + (this.derriere(c, q) ? 6 : 0); b = q; } }); return b; }
  /** Un mur ou un tronc entre les deux. */
  derriere(c, q) { const n = Math.ceil(Math.hypot(q.x - c.x, q.z - c.z) / .3); for (let i = 1; i < n; i++) if (!L.libre(this.j.murs, c.x + (q.x - c.x) * i / n, c.z + (q.z - c.z) * i / n, .03)) return true; return false; }
  sapin(c, max) { const f = this.apied(c); let m = max + 1, b = null; this.d.sapins.forEach((q, i) => { if ((this.r.sa[i] || 0) >= R.PAR_SAPIN) return; const D = f(q.x, q.z); if (D < m) { m = D; b = q; } }); return b; }
  // ---------- chaque image
  pas(dt) {
    const j = this.j, G = this.G, r = this.r, d = this.d, S = L.SAPIN; this.t += dt;
    // le décor suit l'état : branches prises, tas, litière ; tout cela reste jusqu'à la fin de la partie
    const cle = r ? r.sp.length + '|' + r.eg.length + '|' + r.a.e + '|' + bois0(r) + '|' + r.l + '|' + G.ph : 'x'; if (cle !== this.cle) { this.cle = cle; if (r) { d.branches.forEach((q, i) => { const la = R.dispo(r, q, i) && !(q.a && G.j !== 1); if (la !== q.la) { q.la = la; d.montre(i, la); } }); d.tas(Math.min(18, bois0(r)), r.b[1] / Math.max(1, bois0(r))); d.lits(cl(r.l / r.bes.r)); d.brasier?.(bois0(r) / r.bes.m); L.EGLANTIERS.forEach((_, i) => d.eglantiers?.prend(i, r.eg.includes(i))); } }
    d.veille?.(!!r && r.l >= r.bes.r && G.j === 1 && G.ph !== 'cuisine' || G.ph === 'fin7' || G.ph === 'para' && G.h?.le > 3, dt); // le blessé au camp, on allume, et l'on veille toute la nuit
    // le sapin mort : debout le premier jour, puis couché, puis brûlé avant le retour du convoi
    const A = r?.a, vu = !!r && G.j === 1; if (A) { if (A.e === 'tombe') this.ch = (this.ch || 0) + dt; else if (A.e === 'debout') this.ch = 0; else this.ch = 9; } const deb = vu && A.e === 'debout', k = !A ? 0 : A.e === 'debout' ? 0 : this.ch;
    this.frem = (this.frem || 0) * Math.exp(-dt * 5); if (this.rebond != null && (this.rebond += dt) > 1.2) this.rebond = null; const reb = this.rebond != null ? .075 * Math.exp(-this.rebond * 4) * Math.abs(Math.sin(this.rebond * 9)) : 0; d.arbre(vu, A ? A.n : 0, k ? angle(k) - reb : this.frem * .012 * Math.sin(this.t * 38), k > 0 && this.ch >= R.CHUTE || A && A.e !== 'debout' && A.e !== 'tombe', !!G.o.find(o => o.k === 'T' && o.e !== 'sol') || A?.e === 'chevalet');
    this.obstacle(vu ? deb ? 'debout' : A.e === 'tombe' ? 'debout' : 'sol' : '', vu && d.four ? r.cb === 2 ? 'pose' : r.cb ? '' : 'sac' : '');
    if (A?.e === 'tombe' && this.ch > .25 && this.ch < R.CHUTE) { this.neige = (this.neige || 0) + dt * (20 + 90 * this.ch / R.CHUTE); const n = this.neige | 0; this.neige -= n; if (n) { const an = angle(this.ch), h = 2 + Math.random() * 6; d.grains.neige([S.x + S.f[0] * Math.sin(an) * h, j.haut(S.x, S.z) + S.entaille + Math.cos(an) * h, S.z + S.f[1] * Math.sin(an) * h], n, .5); } }
    if (this.frole) { for (const f of this.frole) if ((f.t += dt) > 0 && f.t < 1.5) { const k = 1 - f.t / 1.5, a = Math.random() * 6.283, l = f.q.r * (.35 + .6 * Math.random()); d.grains.neige([f.q.x + Math.sin(a) * l, j.haut(f.q.x, f.q.z) + 1.3 + 2.2 * Math.random(), f.q.z + Math.cos(a) * l], Math.ceil(5 * k), .5); if (Math.random() < 3 * dt * k) d.grains.nuage?.([f.q.x, j.haut(f.q.x, f.q.z) + 1.6, f.q.z], 1, .7); } if (this.frole.every(f => f.t > 1.5)) this.frole = null; }
    if (this.douche > 0) { this.douche -= dt; const n = this.nd = (this.nd || 0) + dt * 26 * Math.min(1, this.douche); this.nd -= n | 0; if (n | 0) d.grains.vapeur([L.FEU.x, j.haut(L.FEU.x, L.FEU.z) + .25, L.FEU.z], n | 0, .32); } // un seau d'eau sur les braises
    d.grains.pas(dt); d.eglantiers?.pas(dt, j.c);
    // le feu : des braises à l'arrivée, de vraies flammes quand on l'a nourri
    const k0 = r ? cl(R.bois(r) / r.bes.m) : 1, but = !this.actif || G.ph !== 'travail' ? G.j === 1 && r ? .45 + .75 * k0 ** .8 : 1 : .10 + 1.12 * k0 ** .8; this.feu += (but - this.feu) * (1 - Math.exp(-dt * .8)); this.fumee = Math.max(0, (this.fumee || 0) - dt); this.fume = this.actif ? 2.4 * cl(this.fumee / 6) + .3 * r.b[1] + (r.b[1] ? 0 : .35 - .85 * k0) : 0; // des braises qui fument à l'arrivée ; un feu de bois sec ne fume presque pas
    // sans progrès, les repères reviennent
    if (this.actif && G.ph === 'travail') { const p = JSON.stringify([r.sp.length, r.eg.length, r.ti, r.li, r.cb, r.b, r.l, r.a.e, r.a.n, G.coupes, G.o.length, G.clous, G.o.filter(o => o.e === 'pile').length]); if (p !== this.pr) { this.pr = p; this.calme = 0; } this.calme += dt; }
  }
  /** Les repères de la liste : là au début, puis ils s'effacent, et reviennent si on cherche. */
  visibles(age) { return age < 14 || this.calme > 18 || !$('carnet').hidden; }
  obstacle(e, sac) {
    const j = this.j; if (e + sac === this.obsE) return; this.obsE = e + sac; const o = j.obs; if (o.borne) { this.obsE = null; return; } for (const l of [j.obs, j.murs]) for (const s of this.seg || []) { const i = l.indexOf(s); if (i >= 0) l.splice(i, 1); }
    const [ax, az] = L.auSol(L.GLISSE + 2.63), [bx, bz] = L.auSol(L.GLISSE + 7.33), S = L.SAPIN; this.seg = e === 'debout' ? [{ ax:S.x, az:S.z, bx:S.x, bz:S.z, r:.17, haut:1 }] : e === 'sol' ? [{ ax:S.x, az:S.z, bx:S.x, bz:S.z, r:.15 }, { ax, az, bx, bz, r:.16 }] : []; if (sac) { const [x, z] = L.CHARBON[sac]; this.seg.push({ ax:x, az:z, bx:x, bz:z, r:.16 }); } j.obs.push(...this.seg); j.murs.push(...this.seg.filter(s => s.haut)); j.obs.dur = null; for (const c of Object.values(j.C)) c.but = null;
  }
  // ---------- ce qu'on porte
  /** Après les corps : fagots, brassées, bille et hache. */
  objets(dt, joueurs) {
    const j = this.j, G = this.G, vus = new Set(), h = j.haut; if (!this.r) { for (const k in this.v) this.v[k].visible = false; return; }
    for (const o of G.o) { if (!'mrT'.includes(o.k)) continue; vus.add(o.id); let v = this.v[o.id]; const neuf = !v; if (!v) { v = this.v[o.id] = o.k === 'T' ? this.d.bille : o.k === 'm' ? this.d.fagot() : this.d.ramee(); if (!v.parent) j.S.sc.add(v); } v.visible = true; v.userData.n?.(o.n, o.h);
      const but = V(), q = new THREE.Quaternion(); let k = 1 - Math.exp(-dt * 11);
      if (o.k === 'T') { if (j.v2.h.lv.dessine(o, v, dt)) continue; { but.set(o.x, h(o.x, o.z) + L.SAPIN.r * .72, o.z); const X = V(1, 0, 0).applyQuaternion(v.quaternion), s = !neuf && X.x * Math.cos(o.r) - X.z * Math.sin(o.r) < 0 ? -1 : 1, dx = Math.cos(o.r) * s, dz = -Math.sin(o.r) * s, y1 = h(o.x + dx, o.z + dz), y0 = h(o.x - dx, o.z - dz); but.y = (y0 + y1) / 2 + L.SAPIN.r * .72; q.setFromEuler(e0.set(0, Math.atan2(-dz, dx), Math.atan2(y1 - y0, 2), 'YXZ')); if (neuf) k = 1; } } // reposé, il garde le sens où on le tenait
      else if (o.e === 'main') { const c = joueurs.find(p => p[0] === o.p)?.[1]; if (!c) { v.visible = false; continue; } c.tenus.push(v); but.copy(c.avant()).add(c.dir(0, o.k === 'm' ? -.015 : .02, o.k === 'm' ? .05 : .10)); q.setFromEuler(e0.set(o.k === 'm' ? .08 : -.12, c.ry, 0, 'YXZ')); k = neuf ? 1 : 1 - Math.exp(-dt * 14); if (o.k === 'r') but.y += .008 * Math.abs(Math.sin(this.t * 6)) * (c.v > .3); suit(v, but, q, k); continue; }
      else { but.set(o.x, h(o.x, o.z) + .07, o.z); q.setFromEuler(e0.set(0, o.r || 0, 0, 'YXZ')); }
      v.userData.tn = null; v.position.lerp(but, k); v.quaternion.slerp(q, k); }
    this.lievre(dt, joueurs); this.charbon(dt, joueurs); for (const k in this.v) if (!vus.has(+k)) { const v = this.v[k]; if (v === this.d.bille) { if (j.v2.h.lv.dessineFin(v)) { v.visible = true; continue; } if (this.r.a.e === 'chevalet' || G.j !== 1) v.visible = false; } else j.S.sc.remove(v); delete this.v[k]; }
  }
  /** Le lièvre : au collet, à la main par les pattes, par terre, sur la table ; après le soir, il est dans la soupe. VENTRE : par où il touche la neige, son ombre de contact (reel/appui.js). */
  lievre(dt, joueurs) {
    const j = this.j, G = this.G, r = this.r, D = this.d.lievre; if (!D) return; const v = D.L, jour = !!r && G.j === 1 && G.ph !== 'cuisine', o = G.o.find(o => o.k === 'h'), h = j.haut; D.C.visible = jour; v.visible = jour && !!(o || !r.li); if (!v.visible) return;
    const p = V(), q = new THREE.Quaternion(), couche = (x, z, y, a, b = 0) => { const u = V(Math.sin(a), 0, Math.cos(a)), X = V(0, 1, 0).applyAxisAngle(u, b); q.setFromRotationMatrix(M0.makeBasis(X, u, V().crossVectors(X, u))); p.set(x, y, z).addScaledVector(u, .33); }; let k = 1;
    if (!o) { const [x, z] = L.LIEVRE.p; couche(x, z, h(x, z) + .045, L.LIEVRE.ry, .12); }
    else if (o.e === 'main') { const c = joueurs.find(q => q[0] === o.p)?.[1]; if (!c) { v.visible = false; return; } c.tenus.push(v); c.h.os[14].getWorldPosition(p).lerp(c.h.os[15].getWorldPosition(V()), .62); const a = Math.min(1, c.v / 1.4); q.setFromEuler(e0.set(.10 * a * Math.sin(this.t * 6.1), c.ry + .15, .05 * a * Math.sin(this.t * 3.05), 'YXZ')); p.sub(V(0, .016, .062).applyQuaternion(q)); k = c.geste ? 1 - Math.exp(-dt * 12) : 1; }
    else if (o.e === 'table') { const [x, z] = L.LIEVRE.pose; couche(x, z, h(x, z) + .845, 1.68, .05); k = 1 - Math.exp(-dt * 8); }
    else { couche(o.x, o.z, h(o.x, o.z) + .05, o.r || 0, .1); k = 1 - Math.exp(-dt * 8); }
    v.position.lerp(p, k); v.quaternion.slerp(q, k); v.children[0].userData.contour = !o || o.e !== 'main' && o.e !== 'table' ? VENTRE : null;
  }
  /** Le sac de charbon : devant le four, serré dans les bras, par terre, puis près du feu jusqu'au matin. */
  charbon(dt, joueurs) {
    const j = this.j, G = this.G, r = this.r, v = this.d.four?.sac; if (!v) return; const o = G.o.find(o => o.k === 'w'), h = j.haut; v.visible = !!r && G.j === 1 && G.ph !== 'cuisine' && (r.cb !== 1 || !!o); if (!v.visible) return;
    const p = V(), q = new THREE.Quaternion(), droit = ([x, z], a) => { p.set(x, h(x, z) - .075, z); q.setFromEuler(e0.set(.05, a, -.04, 'YXZ')); }; let k = 1;
    if (o?.e === 'main') { const c = joueurs.find(q => q[0] === o.p)?.[1]; if (!c) { v.visible = false; return; } c.tenus.push(v); p.copy(c.avant()).add(c.dir(0, -.405, -.015)); q.setFromEuler(e0.set(-.07 + .02 * Math.sin(this.t * 6) * Math.min(1, c.v), c.ry, .02 * Math.sin(this.t * 3) * Math.min(1, c.v), 'YXZ')); k = 1 - Math.exp(-dt * (this.sacP ? 16 : 9)); if (!this.sacP && v.position.distanceTo(p) < .05) this.sacP = 1; }
    else { this.sacP = 0; if (o) droit([o.x, o.z], o.r || 0); else droit(r.cb === 2 ? L.CHARBON.pose : L.CHARBON.sac, r.cb === 2 ? -.7 : .5); k = this.sacV ? 1 - Math.exp(-dt * 10) : 1; }
    this.sacV = 1; v.position.lerp(p, k); v.quaternion.slerp(q, k);
  }
  /** La main qui tient le lièvre : le bras un peu plié, pour que les oreilles ne traînent pas dans la neige. */
  tient(q, id) { if (!this.r || this.G.j !== 1 || !this.G.o.some(o => o.k === 'h' && o.e === 'main' && o.p === id)) return null; const P = q.dir(-.31, 0, .13); P.add(V(q.x, this.j.haut(q.x, q.z) + .93, q.z)); if (q.geste === 'rend') { const [x, z] = L.LIEVRE.pose, T = V(q.x + (x - q.x) * .62, this.j.haut(x, z) + 1.12 - .16 * lis(.30, .50, q.f), q.z + (z - q.z) * .62); P.lerp(T, lis(.04, .40, q.f)); } P.une = true; return P; }
  /** La hache portée dans le dos : en travers, le fer vers l'épaule droite. */
  dos(v, c) { const d = c.dos(), y = d(-.55, .83, -.05).normalize(), z = d(0, .06, -1), x = V().crossVectors(y, z).normalize(); v.quaternion.setFromRotationMatrix(M0.makeBasis(x, y, V().crossVectors(x, y))); v.position.copy(c.h.os[3].getWorldPosition(V())).add(d(.20, -.52, -.17)); v.visible = true; }
  // ---------- ce qu'on entend, ce qu'on gagne
  evenement(m) {
    const j = this.j, s = j.son, g = this.d.grains, moi = m.id === this.moi, p = j.lieu(m.x ?? j.c.x, m.z ?? j.c.z, .5), S = L.SAPIN, y = j.haut(S.x, S.z);
    if (m.e === 'chaud' && moi) this.gain('Les mains au chaud : tu travailles plus vite');
    if (m.e === 'ramasse') { if (m.y) { const q = [p[0], p[1] - .5 + m.y, p[2]]; s.sec(q); g.eclats(q, 7, [0, .5, 0]); g.neige(q, 14, .4); } else s.ramasse(p); g.neige([p[0], p[1] - .35, p[2]], 6, .25); if (moi) this.gain(`+${m.n} bois mort${m.h ? ' (trempé)' : ''}`, m.h); }
    if (m.e === 'casse') { s.casse(p); const q = this.d.sapins[m.i]; if (q) { const a = Math.atan2(m.x - q.x, m.z - q.z); g.neige([q.x + Math.sin(a) * q.r * .8, j.haut(q.x, q.z) + 1.5, q.z + Math.cos(a) * q.r * .8], 46, .55); } if (moi) this.gain('+1 brassée de sapin'); }
    if (m.e === 'cueille') { s.ramasse(p); const q = this.d.eglantiers?.l[m.i]; if (q) g.neige([q.x, q.y + 1.0, q.z], 26, .55); if (moi) this.gain('+1 poignée de baies'); }
    if (m.e === 'lievre') { s.ramasse(p); g.neige([p[0], p[1] - .35, p[2]], 10, .3); if (moi) this.gain('+1 lièvre'); }
    if (m.e === 'charbon') { s.toile(p); s.sec(p); g.neige([p[0], p[1] - .35, p[2]], 8, .3); if (moi) this.gain('+1 sac de charbon de bois'); }
    if (m.e === 'sac') { s.toile(p); s.bois(p, 1); }
    if (m.e === 'range') s.ramasse(p);
    if (m.e === 'tisane') { s.vapeur?.(p); if (moi) this.gain('Les baies dans la marmite'); }
    if (m.e === 'nourrit') { s.bois(p, Math.min(3, m.n)); if (m.h) { this.fumee = 16; s.vapeur(p); } if (!m.h) this.feu = Math.min(1.7, this.feu + .16 * m.n); if (moi) this.gain('Le feu reprend'); }
    if (m.e === 'anse') s.ramasse(p); if (m.e === 'douche') { s.vapeur(p); this.douche = 2.2; }
    if (m.e === 'etale') { s.toile(p); }
    if (m.e === 'entaille') { this.frem = m.net ? 1 : .5; s.coup([S.x, y + .75, S.z], m.net, false); if (m.id === this.moi || !m.id) j.secoue = m.net ? .014 : .006; const n = [S.x - S.f[0] * .16, y + S.entaille, S.z - S.f[1] * .16]; g.eclats(n, m.net ? 12 : 4, [-S.f[0], .8, -S.f[1]]); g.neige([S.x, y + 4.5, S.z], m.net ? 26 : 8, 1.1); }
    if (m.e === 'plante') { s.coup([S.x, y + .75, S.z], true, false); g.eclats([S.x, y + S.entaille, S.z], 3, [-S.f[0] * .4, .5, -S.f[1] * .4]); }
    if (m.e === 'craque') s.craque([S.x, y + 1, S.z]);
    if (m.e === 'chute') { s.chute(p); const D = Math.hypot(j.c.x - m.x, j.c.z - m.z); j.secoue = Math.max(j.secoue || 0, .20 * Math.exp(-D / 9)); for (let d = .6; d < 8; d += .7) { const [x, z] = L.auSol(d); g.neige([x, j.haut(x, z) + .15, z], 9, .7, 1.7); g.nuage?.([x, j.haut(x, z) + .2, z], d < 2.4 ? 4 : 7, d < 2.4 ? .6 : 1); } this.rebond = 0; this.but1 = null;
      // l'arbre frôle ses voisins : leur neige tombe à son tour, un instant après
      const [X, Z] = L.auSol(4.5); this.frole = this.d.sapins.map(q => [Math.hypot(q.x - X, q.z - Z), q]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(([, q], i) => ({ q, t:-.12 - .22 * i })); }
  }
  /** Un mot bref près du verbe : ce qu'on vient de gagner. */
  gain(t, mouille) { let e = this.ge; if (!e) { e = this.ge = document.createElement('div'); e.id = 'gain'; e.className = 'vu jeu'; document.body.append(e); } const l = document.createElement('div'); l.textContent = t; if (mouille) l.className = 'm'; e.append(l); setTimeout(() => l.classList.add('va'), 30); setTimeout(() => l.remove(), 2600); while (e.children.length > 3) e.firstChild.remove(); }
  /** Le carnet, ce jour-là. */
  lignes() { const G = this.G, r = this.r, a = r.a, D = G.o.filter(o => o.k === 'd'), P = R.pile(G), c = G.clous.filter(v => v >= 1).length; return [[`Bois mort pour le feu : ${R.bois(r)} sur ${r.bes.m}${r.b[1] ? `, dont ${r.b[1]} trempé${r.b[1] > 1 ? 's' : ''}` : ''}`, R.bois(r) >= r.bes.m], [`Branches pour les lits : ${r.l} sur ${r.bes.r}`, r.l >= r.bes.r], ['Abattre le sapin mort, le porter au chevalet', a.e === 'chevalet'], [`Scier le tronc : ${pl(G.coupes, 'coupe')} sur ${L.COUPES}`, G.coupes >= L.COUPES], [`Fendre les rondins : ${D.length / 2} sur ${L.N_BILLETS}`, D.length >= L.N_BILLETS * 2], [`Bûches sous le toit : ${P} sur ${L.N_BILLETS * 2}`, P >= L.N_BILLETS * 2], [`La toile de l’abri : ${c} clous sur 4`, c >= 4], ...(r.ph || r.pb ? [['Du bois bien sec, là où tape le pic noir', !!r.pb]] : []), ...(r.eh || r.eg.length ? [[`Baies d’églantier pour la tisane : ${Math.min(r.ti, R.BAIES)} sur ${R.BAIES}`, r.ti >= R.BAIES]] : []), ...(r.lh || r.li ? [['Le collet de Gaspard : un lièvre pour la soupe', r.li === 2]] : []), ...(r.fh || r.cb ? [['Le four des charbonniers : du charbon de bois, près du feu', r.cb === 2]] : [])]; }
}
const bois0 = r => r.b[0] + r.b[1];
/** L'arbre part lentement, puis tout d'un coup : l'angle à t secondes, couché à R.CHUTE. */
const angle = t => { const w = 1.72; return Math.min(Math.PI / 2, .021 * (Math.cosh(w * t) - 1) * (Math.PI / 2) / (.021 * (Math.cosh(w * R.CHUTE) - 1))); };
