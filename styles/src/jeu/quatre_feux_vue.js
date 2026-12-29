// La clairière de novembre à l'écran : où chacun se met, ce qu'il fait de ses mains, et ce qu'on lit. Les règles sont dans quatre_feux.js (l'hôte) : elles attendent de voir
// ces gestes-là. Chaque machine mène les hommes du camp d'après l'état reçu. Léon a sa propre vue (leon_vue.js), la lampe aussi (lampe.js).
import * as L from './lieux.js';
import * as H from './histoire.js';
import * as Le from './leon.js';
import * as Av from './avion.js';
import { PLEIN } from './sentier.js';
import { sousToit } from './guide.js';
import { TRAIT } from './corps.js';
import { ALLUMEURS, CLAIRIERE, MARCEL, NOTRE, SOIE, leur, reste } from './quatre_feux.js';

const tour = a => Math.atan2(Math.sin(a), Math.cos(a)), vers = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]), loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), au = c => [c.x, c.z];
const { feux:F, tas:TAS } = CLAIRIERE, CAMP = [L.FEU.x, L.FEU.z];
const CAISSIER = [5.20, 1.92], AUTOUR = { Leon:L.VEILLE.Leon, Susz:L.VEILLE.Susz, Marcel:[4.75, -.45] }; // le soir du camion : Baptiste derrière les caisses, les autres autour du feu
// l'après-midi : Baptiste montre la clairière, Marcel est au tas de bois, Paulo garde le feu du camp
const MONTRE_ = [4.7, 8.9], AU_TAS = [.57, 5.69], PRES_TAS = [.3, 5.9], RALLUME = [2.42, -1.36], AU_CAMP = [4.55, -.15], TAILLE = L.abri(.1, -1.75), ARRIVEE = [[2.7, 3.9], [3.7, 4.1]];
// la nuit : devant quel feu chacun se baisse pour l'allumer ; où il attend
export const ALLUME = [[2.55, 7.15], [2.75, 9.45], [2.66, 12.30], [7.05, 12.95]], PAULO = [-.30, 10.62];
const VEILLE_B = [2.4, 8.6], ATTEND = [5.9, 6.1], JOUEURS = [[5.4, 7.2], [4.4, 6.55]];
const MONTRE = L.abri(.75, .60), ECART = L.abri(-2.2, -1.5), CHARGEUR = L.abri(.75, .75), LISIERE = [8.7, 5.8], AU_FEU = [2.18, .36]; // sous l'abri : où Baptiste montre la Sten, où il laisse le passage, où Marcel garnit ; tout rentré, Gaspard guette à la lisière et Baptiste retourne au feu
const AVANT = 1.05, MAIN = .15; // le temps qu'il faut pour se baisser et gratter l'allumette ; à quelle hauteur
const JOUR = { d:1.6, g:'prend' };

export class QuatreFeux {
  constructor(h) { this.h = h; this.j = h.j; this.f = {}; this.fini = {}; this.ou = {}; this.dt = 0; this.tm = 0; }
  get duo() { return !!this.j.autre(); }
  /** Celui qui fait la lettre : toujours le premier joueur. */
  get hote() { const j = this.j; return this.h.ordre() ? j.C[j.lui] : j.c; }

  // ---------- mener un homme
  /** À sa place : debout, ou un genou en terre (genou), les mains occupées à garnir un chargeur (garnit), au pas de course s'il est loin (vite). Il se tourne vers celui à qui il parle. Vrai quand il y est. */
  va(n, p, ry, o = {}) {
    const j = this.j, c = j.C[n], dt = this.dt; if (c.h.joueur || c.mene || j.seLeve(c, dt)) return false; const D = loin(p, au(c)), q = !o.genou && D < .3 && j.interlocuteur(c); c.geste = null; c.presse = !!o.vite && D > 2.2;
    const la = j.marche(c, p, dt, q && loin(au(q), au(c)) > .5 ? vers(au(c), au(q)) : ry); c.genou = la && !!o.genou; c.garnit = la && !!o.garnit; c.attitude = la && o.tenue || null; return la;
  }
  /** Un geste à faire une fois : il va se mettre en p, se tourne vers ce qu'il fait (vers), et ne s'arrête plus avant la fin, même si les règles l'ont déjà compté. g : le geste ; sur : où vont ses mains, un endroit par reprise ;
   *  pour : la charge qu'il prend ; d : secondes ; cle : pour ne pas le refaire tant que l'hôte n'a pas dit qu'il l'avait vu. Vrai tant qu'il s'en occupe. */
  tache(n, T) {
    const j = this.j, c = j.C[n], dt = this.dt; let f = this.f[n]; if (c.h.joueur || c.mene) { this.f[n] = null; return !!c.mene; }
    if (!f) {
      const der = this.fini[n]; if (!T || der?.cle === T.cle && j.t - der.t < 4) return false; if (j.seLeve(c, dt)) return true;
      const a = T.ry ?? vers(T.p, T.vers); c.geste = c.attitude = null; c.genou = c.garnit = false; c.presse = !!T.vite && loin(T.p, au(c)) > 2; if (!j.marche(c, T.p, dt, a) || Math.abs(tour(a - c.ry)) > .25) return true;
      f = this.f[n] = { ...T, n:0, u:0 }; }
    const S = f.sur; c.v = 0; c.presse = false; c.sur = S ? S[f.n] : null; c.pour = f.pour ?? null; c.geste = f.g; c.f = f.u = Math.min(1, f.u + dt / f.d); if (f.u < 1) return true;
    if (S && ++f.n < S.length) { f.u = 0; return true; } c.geste = c.pour = null; c.f = 0; this.f[n] = null; this.fini[n] = { cle:f.cle, t:j.t }; return false;
  }
  /** Où il se met pour agir sur ce feu : du côté d'où il arrive, là où il n'y a personne ; il n'en change plus en chemin. */
  bord(c, i) {
    const j = this.j, n = c.h.nom, O = this.ou[n], cle = 'feu' + i; if (O?.cle === cle) return O.p; const [x, z] = F[i], a0 = vers([x, z], au(c)), gens = Object.values(j.C).filter(o => o !== c && (o.h.g.visible || o.cache)); let p = null;
    for (let k = 0; k < 20 && !p; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3, q = [x + Math.sin(a) * .95, z + Math.cos(a) * .95]; if (L.libre(j.obs, ...q, .2) && gens.every(o => loin(au(o), q) > .75)) p = q; } this.ou[n] = { cle, p:p ||= [x + Math.sin(a0) * .95, z + Math.cos(a0) * .95] }; return p;
  }
  allumeur(n) { if (this.j.G.h.etape !== 'moteur') return null; const i = ALLUMEURS(this.duo).findIndex(([q, t], i) => q === n && !this.j.G.h.feux[i] && this.tm > t - AVANT); return i < 0 ? null : { cle:'allume' + i, g:'range', p:ALLUME[i], vers:F[i], sur:[[...F[i], MAIN]], d:2.2, vite:1 }; }
  eteigneur(n) { const X = this.j.G.h.ex || {}, i = X[n] ?? -1, c = this.j.qui(n); if (i < 0 || !this.j.G.h.feux[i]) { this.ou[c.h.nom] = null; return null; } return { cle:'eteint' + i, g:'range', p:this.bord(c, i), vers:F[i], sur:[[...F[i], MAIN]], d:1.9, vite:1 }; }

  // ---------- les godillots, le soir du camion
  placeCaisses() { const P = au(this.j.c), l = { Robert:[...CAISSIER, vers(CAISSIER, P)] }; for (const n in AUTOUR) l[n] = [...AUTOUR[n], vers(AUTOUR[n], n === 'Marcel' ? P : CAMP)]; this.h.place(l); }
  souliers(dt) { this.dt = dt; const P = au(this.j.c); this.va('Robert', CAISSIER, vers(CAISSIER, P)); for (const n in AUTOUR) this.va(n, AUTOUR[n], vers(AUTOUR[n], n === 'Marcel' ? P : CAMP)); return true; }
  /** Un genou en terre, il lace les souliers neufs : vu de tout près, du côté du feu. */
  lace(o) {
    const j = this.j, c = j.c; if (j.G.ph !== 'retour') return; const a = vers(au(c), [o.x, o.z]), s = Math.sin(a), k = Math.cos(a), [X0, Z0] = L.pousse(j.obs, c.x - .42 * s, c.z - .42 * k, .2), P = (x, z) => [X0 + k * x + s * z, Z0 - s * x + k * z]; j.fais('lace', [X0, Z0], 0, null, null, [o.x, o.z]); /* il recule d'un pas : la caisse ne cache pas le soulier */
    const vue = (x, y, z, X, Y, Z) => { const [p, q] = P(x, z), [u, v] = P(X, Z); return [p, y, q, u, j.haut(u, v) + Y, v]; }; j.filme(TRAIT.lace.d + .1, u => [vue(2.02, .74, .46, 0, .60, .10), vue(1.74, .62, .60, 0, .55, .14), u, 46], true);
  }

  // ---------- novembre, l'après-midi
  /** Derrière les pages du carnet, ou derrière le noir d'une partie rouverte : chacun est déjà au travail, et les joueurs, près du bois, voient la clairière. */
  place() {
    const j = this.j, h = this.h, i = j.perso === 'Weygand' ? 0 : 1; this.f = {}; this.fini = {}; this.ou = {}; this.pose = j.G.h.t0; this.tf = 0; this.assis = false;
    h.place({ Robert:[...MONTRE_, vers(MONTRE_, ARRIVEE[0])], Marcel:[...PRES_TAS, vers(PRES_TAS, TAS)], Susz:[...L.VEILLE.Susz, vers(L.VEILLE.Susz, CAMP)], Leon:[...TAILLE, .6] });
    j.c.poser(...L.pousse(j.obs, ...ARRIVEE[i]), vers(ARRIVEE[i], [4.6, 9.4])); j.cy = j.c.ry; j.cp = .08; if (this.duo) j.C[j.lui].poser(...ARRIVEE[1 - i], vers(ARRIVEE[1 - i], [4.6, 9.4]));
  }
  /** Marcel monte son feu, Paulo rallume celui du camp, Baptiste retourne à sa marmite. Vrai : personne d'autre ne les mène. */
  novembre(dt) {
    const j = this.j, h = this.h, N = j.G.h, C = j.C; this.dt = dt; if (N.etape === 'souliers') return this.souliers(dt); if (N.etape === 'ellipse') return this.pose === N.t0; if (N.etape !== 'feux') return false;
    if (this.pose !== N.t0) this.place(); /* on arrive en route */ this.tf = (this.tf || 0) + (h.jr.seq ? 0 : dt); const B = C.Robert, f = F[MARCEL];
    if (!this.tache('Marcel', N.mb === 1 ? { ...JOUR, cle:'bois', p:AU_TAS, vers:TAS, pour:'tas' } : N.mb === 2 ? { cle:'monte', g:'range', p:ALLUME[MARCEL], vers:f, sur:[[...f, .20], [...f, .34]], d:1.9 } : null) && N.mb !== 2) N.mb >= 3 ? this.va('Marcel', AU_CAMP, vers(AU_CAMP, CAMP)) : this.va('Marcel', PRES_TAS, vers(PRES_TAS, TAS));
    if (!this.tache('Susz', N.rl === 1 ? { cle:'rallume', g:'range', p:RALLUME, vers:CAMP, sur:[[...CAMP, MAIN]], d:2.2, vite:1 } : null)) this.va('Susz', L.VEILLE.Susz, vers(L.VEILLE.Susz, CAMP));
    this.va('Leon', TAILLE, .6);
    if (B.sorti) this.assis = true; /* il revient de l'abri : histoire_vue.js, alerte */ else if (!this.assis) { if (N.mb >= 3 || this.tf > 14) { B.presse = false; this.assis = j.seRassied(B, h.jr.assis.Robert, dt); } else this.va('Robert', MONTRE_, vers(MONTRE_, ARRIVEE[0])); }
    return true;
  }

  // ---------- la nuit
  /** Derrière le noir : chacun près du feu qu'il allumera. */
  placeNuit() {
    const j = this.j, i = j.perso === 'Weygand' ? 0 : 1, [x, z] = L.pousse(j.obs, ...JOUEURS[i]), M = this.duo ? ATTEND : ALLUME[MARCEL]; this.f = {}; this.fini = {}; this.ou = {}; this.la = null; this.tm = 0;
    j.c.poser(x, z, vers([x, z], [3.4, 10.1])); j.cy = j.c.ry; this.h.place({ Marcel:[...M, this.duo ? -.56 : vers(M, F[MARCEL])], Robert:[...VEILLE_B, .35], ...this.h.leon.nuitees });
  }
  nuit(dt) {
    const j = this.j, h = this.h, G = j.G, N = G.h, C = j.C, duo = this.duo, n = N.le || 0, E = N.etape, B = C.Robert, M = C.Marcel; this.dt = dt; this.tm = E === 'moteur' ? Math.max(this.tm + dt, N.tm || 0) : 0; // l'hôte n'envoie l'heure que de temps en temps
    const caisses = G.o.filter(o => o.k === 'C'), tout = n > 4 && caisses.filter(o => o.e === 'cache').length >= 3, N1 = caisses.find(o => o.id === NOTRE), feu = i => ({ tenue:N.feux[i] ? 'feu' : null });
    // Marcel : l'autre bout de ce que porte le joueur ; son feu, qu'il allume et qu'il éteint ; puis un chargeur
    if (h.vient(M, dt)) this.f.Marcel = null; else if (!this.tache('Marcel', this.allumeur('Marcel') || this.eteigneur('Marcel'))) {
      if (n < 5) duo ? this.va('Marcel', ATTEND, -.56) : this.va('Marcel', ALLUME[MARCEL], vers(ALLUME[MARCEL], F[MARCEL]), N.feux[MARCEL] ? feu(MARCEL) : { genou:1 });
      else if (!N.fe) { M.v = 0; M.geste = null; } /* il parle à Léon */ else if (!duo && N1?.e === 'sol' && !N.p9) { const [x, z, a] = this.bouts(N1)[0]; this.va('Marcel', [x - Math.sin(a) * .5, z - Math.cos(a) * .5], a, { vite:1 }); } /* il attend le joueur, au bout qu'il prendra */
      else if (!duo && tout && N.sten >= 3 && (N.remplis || 0) < 2) this.va('Marcel', CHARGEUR, -.10, { garnit:1 }); else this.va('Marcel', AU_CAMP, vers(AU_CAMP, CAMP)); }
    // Baptiste : la lampe à celui qui fera la lettre, son feu, puis ceux du fond à éteindre ; sous l'abri, il montre la Sten
    const lecon = N.sten >= 1 && N.sten < 3; this.tS = lecon ? 9 : Math.max(0, (this.tS || 0) - dt); /* le temps de finir ses deux phrases */
    if (E === 'attente' && N.lo && !N.lp) this.jl = j.t + 1.7; /* il ne repart pas avant de l'avoir lâchée (lampe.js) */ if (E === 'attente' && N.lo && j.t < (this.jl || 0)) this.tend(B); else if (!this.tache('Robert', this.allumeur('Baptiste') || this.eteigneur('Baptiste'))) {
      if (this.tS > 0) { const p = caisses.some(o => o.e === 'deux') ? ECART : MONTRE; this.va('Robert', p, vers(p, H.AU_LIT), { vite:1 }); } // un container arrive : il se met dehors et laisse le passage
      else if (n < 5) this.va('Robert', VEILLE_B, .35); else if (!N.nu) { B.v = 0; B.geste = null; } else if (tout) this.va('Robert', AU_FEU, 2.45); else this.va('Robert', ECART, vers(ECART, [0, 4]), { vite:1 }); }
    if (!this.paire(dt)) {
      const s = !duo && tout && N.soie?.[0], S = s && [s.x - .42, s.z + .42]; // seul, la première soie est pour Paulo : il s'y met quand les chargeurs sont pleins
      if (!this.tache('Susz', s && !s.roule && N.remplis >= 2 ? { ...JOUR, cle:'soie', p:S, vers:[s.x, s.z] } : null)) s && !s.roule ? this.va('Susz', S, vers(S, [s.x, s.z]), { genou:1, vite:1 }) : n > 4 ? this.va('Susz', L.VEILLE.Susz, vers(L.VEILLE.Susz, CAMP)) : this.va('Susz', PAULO, vers(PAULO, Le.ATTEND));
      if (!this.tache('Leon', this.allumeur('Gaspard'))) tout ? this.va('Leon', LISIERE, 1.9) : n > 4 ? this.va('Leon', ATTEND, 0) : this.va('Leon', ALLUME[Le.FEU], vers(ALLUME[Le.FEU], F[Le.FEU]), feu(Le.FEU)); }
  }
  /** Baptiste vient devant celui qui fera la lettre, à un mètre, du côté où il se trouve déjà ; s'il bouge, il le suit. */
  tend(B) {
    const q = au(this.hote), l = this.la; if (!l || loin(l.q, q) > .7) { const a = vers(q, au(B)); this.la = { q, p:L.pousse(this.j.obs, q[0] + Math.sin(a) * 1.05, q[1] + Math.cos(a) * 1.05, .2) }; }
    this.va('Robert', this.la.p, vers(au(B), q), { vite:loin(q, au(B)) > 4 });
  }
  /** Les deux bouts d'un container, d'abord celui du côté de l'abri. */
  bouts(o) { return L.postes(o).sort((a, b) => loin(a, H.CACHE) - loin(b, H.CACHE)); }
  /** Paulo et Gaspard, à deux sur un container : Paulo devant, du côté de l'abri. Faux : ils n'ont rien à porter. */
  paire(dt) {
    const j = this.j, h = this.h, G = j.G, N = G.h, P = j.C.Susz, o = leur(G); this.dt = dt; if (!o || !(N.le >= 4)) return false;
    if (o.e === 'deux' || o.e === 'attend') { this.f.Susz = null; if (o.e === 'attend') h.vient(j.C.Leon, dt); else if (!P.mene && N.pw) { P.v = 0; P.geste = null; } /* il laisse passer les joueurs */ else if (!P.mene) this.va('Susz', H.CACHE); return true; }
    const [A, B] = this.bouts(o), a = (q, r) => [q[0] - Math.sin(q[2]) * r, q[1] - Math.cos(q[2]) * r]; // chacun à son bout ; Gaspard attend un pas derrière que Paulo se baisse
    if (!this.tache('Susz', N.le >= 5 ? { ...JOUR, cle:'c' + o.id, p:A.slice(0, 2), ry:A[2], pour:o.id, vite:1 } : null)) this.va('Susz', a(A, .3), A[2], { vite:1 }); this.va('Leon', a(B, .35), B[2], { vite:1 }); return true;
  }

  // ---------- ce qu'on peut faire, à portée
  cibles(add, main, tient) {
    const j = this.j, h = this.h, G = j.G, N = G.h, id = h.moi, vide = !main.length, duo = this.duo;
    if (G.ph === 'retour') {
      if (vide && reste(N) > 0) add(TAS, 2.2, 'Prendre du bois pour un feu', () => j.fais('prend', TAS, j.S.tasBois ? .80 : .6, { a:'tas' })); if (vide) for (const o of G.o) if (o.k === 'g' && o.e === 'sol') add([o.x, o.z], 1.9, 'Reprendre le bois', () => j.fais('prend', [o.x, o.z], .5, { a:'saisir', id:o.id }));
      if (G.feu === 1 && Av.alerte(G)) add([L.FEU.x - .35, L.FEU.z + .30], 2.2, 'Étouffer le feu', () => j.fais('range', CAMP, .95, { a:'etouffe' })); // dès que les oiseaux se taisent
      if (tient('g')) for (const i of this.libres()) { const f = F[i]; add(f, 2, 'Monter le feu ici', () => { const v = h.jr.vers = [...f, .20]; j.fais('range', f, .74, { a:'monte', i }, () => { v[2] = .34; j.fais('range', f, .74, null); }); }); }
      return; }
    if (N.etape === 'attente') { const B = j.C.Robert; if (N.lo && !N.lp && !h.ordre()) add(au(B), 1.9, 'Prendre la lampe', () => j.envoie({ a:'lampe' }), 0, 1.2); return; }
    const feu = (i, s) => add(F[i], 2, s, () => { h.jr.vers = [...F[i], MAIN]; j.fais('range', F[i], .74, { a:'allume', i }); }, this.pris(i) ? 1 : 0);
    if (N.etape === 'moteur') { if (duo) for (const i of [0, 1]) if (!N.feux[i]) feu(i, 'Allumer le feu'); return; }
    N.feux.forEach((on, i) => { if (on) feu(i, 'Éteindre le feu'); });
    const caisse = G.o.find(o => o.id === NOTRE); if (vide && caisse && caisse.p !== 'Susz' && (caisse.e === 'sol' || caisse.e === 'attend' && caisse.p !== id)) add([caisse.x, caisse.z], 2.3, caisse.e === 'attend' ? 'Prendre l’autre bout' : 'Prendre le container', () => h.prends(caisse));
    const S = G.o.find(o => o.k === 'S'); if (S && S.e === 'sol' && vide) add([S.x, S.z], 2, 'Prendre la Sten', () => S.h ? j.fais('prend', H.AU_LIT, 0, { a:'saisir', id:950 }, null, [S.x, S.z]) : j.fais('prend', [S.x, S.z], .48, { a:'saisir', id:950 }));
    const n = N.remplis || 0; if (N.sten >= 3 && n < 3 && !G.o.some(o => o.k === 'C' && o.e !== 'cache')) add(H.CACHE, 2.4, N.garni?.[id] ? `Pousser d’autres cartouches (${N.garni[id]} sur ${PLEIN})` : `Garnir un chargeur de Sten (${n} plein${n > 1 ? 's' : ''})`, () => { const [p, r] = h.garnir(); j.fais('garnit', p, 0, { a:'remplit' }, null, r); });
    const cou = N.cu?.[id]?.m.includes('couteau'), dehors = G.o.some(o => o.k === 'C' && o.e === 'sol');
    N.soie.forEach((s, i) => { if (s.roule || !vide || G.o.some(o => o.e === 'tombe') || !duo && !i && loin(au(j.C.Susz), [s.x, s.z]) < 1.2) return; add([s.x, s.z], 1.8, cou ? 'Couper les cordes au couteau et rouler la soie' : (s.n || 0) < H.NOEUDS ? `Défaire les cordes à la main, sans couteau (${s.n || 0} sur ${H.NOEUDS})` : 'Rouler la soie', () => j.fais('prend', [s.x, s.z], .6, { a:'soie', i }), dehors ? .8 : 0); });
  }
  /** Les feux que les joueurs ont encore à monter. */
  libres() { return F.map((f, i) => i).filter(i => i !== MARCEL && i !== Le.FEU && !this.monte(i)); }
  monte(i) { return this.j.G.o.some(o => o.k === 'g' && o.e === 'monte' && o.i === i); }
  /** Un homme du camp s'occupe déjà de ce feu. */
  pris(i) { return ['Marcel', 'Robert'].some(n => this.f[n]?.cle?.endsWith(String(i)) && loin(au(this.j.C[n]), F[i]) < 1.5); }

  // ---------- ce qu'on lit
  but(lieu, main) {
    const j = this.j, h = this.h, G = j.G, N = G.h, id = h.moi, duo = this.duo, ami = j.autre()?.name;
    if (G.ph === 'retour') {
      if (G.av && G.av.t < Av.AV.fin - 5 + (G.av.vu ? Av.TOURNE : 0)) return G.feu === 1 && G.av.t < Av.AV.dessus ? { t:'Étouffe le feu du camp', s:'Ce n’est pas l’avion anglais. Celui-là cherche la fumée des maquis.', urgent:1, l:[lieu(...CAMP, 'Le feu du camp', 1)] } : { t:'Ne bouge plus', s:sousToit(j.c.x, j.c.z) ? 'Sous le toit, il ne te voit pas.' : 'Il voit ce qui bouge. Attends qu’il soit passé.', urgent:1 };
      const n = F.filter((f, i) => this.monte(i)).length, l = this.libres(), aTerre = G.o.find(o => o.k === 'g' && o.e === 'sol'), p = [n, 4];
      if (main.some(o => o.k === 'g') && l.length) { const q = h.proche(l.map(i => [...F[i], i]), 'feu'); return { t:'Monte le feu', s:'Dans la clairière, en L. Sans l’allumer.', p, l:[lieu(q[0], q[1], 'Un feu ici', .5)] }; }
      if (reste(N) > 0 || aTerre) return { t:'Quatre feux pour cette nuit', s:l.length > 1 ? `Marcel et Léon montent chacun le leur. Les deux autres sont à ${duo ? 'vous' : 'toi'}.` : 'Encore un. Le bois est au bord du camp.', p, l:[aTerre ? lieu(aTerre.x, aTerre.z, 'Le bois', .5) : lieu(...TAS, 'Le bois coupé', .55)] };
      return { t:n < 4 ? 'Quatre feux pour cette nuit' : 'Les quatre feux sont prêts', s:n < 4 ? l.length ? `${ami || 'L’autre'} porte le dernier. On ne les allume qu’au bruit du moteur.` : 'Marcel et Léon finissent les leurs. On ne les allume qu’au bruit du moteur.' : 'On ne les allume qu’au bruit du moteur. Il n’y a plus qu’à attendre la nuit.', p }; }
    const lettre = `La lettre ${H.LETTRE.l}, vers l’avion : ${H.LETTRE.m.split('').map(x => x === '-' ? 'un trait' : 'un point').join(', ')}`, moi = !h.ordre();
    if (N.etape === 'attente') { if (moi && N.lo && !N.lp) { const B = j.C.Robert; return { t:'Prends la lampe', s:'Baptiste te la tend. C’est avec elle qu’on parle à l’avion.', l:[lieu(B.x, B.z, 'La lampe', 1.3)] }; }
      return { t:'Écoute', s:!N.lp ? 'Quand on entendra l’avion anglais, on allumera les feux.' : moi ? `Au bruit du moteur, à toi. ${lettre}.` : 'Au bruit du moteur, tu allumeras les deux premiers feux.' }; }
    if (N.etape === 'moteur') {
      if (N.tr != null) return { t:'L’avion revient', s:'Lève les yeux.' }; if (N.tard) return { t:'Il fait un tour de plus', s:'Il n’a pas eu le signal à temps. Les feux restent allumés.', urgent:1 };
      if (moi) return N.lampe !== 1 ? { t:`La lettre ${H.LETTRE.l} à la lampe`, s:`Vers l’avion, au clic gauche : ${lettre.split(' : ')[1]}.`, urgent:1 } : { t:'Il nous a vus', s:'Lève les yeux.' };
      const l = [0, 1].filter(i => !N.feux[i]); if (!l.length) return N.lampe === 1 ? { t:'Il nous a vus', s:'Lève les yeux.' } : { t:'Tes feux brûlent', s:`${ami || 'Marcel'} fait la lettre à la lampe.` }; const q = h.proche(l.map(i => [...F[i], i]), 'feu');
      return { t:'Allume les feux !', s:'Les deux premiers sont à toi. Il cherche le L dans le noir.', urgent:1, p:[2 - l.length, 2], l:[lieu(q[0], q[1], 'Un feu', .4)] }; }
    { const b = h.leon.but(lieu); if (b !== undefined) return b; }
    const C = G.o.filter(o => o.k === 'C'), cache = C.filter(o => o.e === 'cache').length, tien = C.find(o => o.id === NOTRE), S = G.o.find(o => o.k === 'S'), porte = o => o.e === 'deux' && (o.p === id || o.p2 === id);
    if (h.lv.fin?.k === 'C' && h.lv.fin.qui.some(w => w.c === j.c)) return { t:'Pose le container', s:`Doucement, sous la toile${['', '', ', contre l’autre', ', contre les autres'][cache] || ''}.` };
    if (tien?.e === 'attend' && tien.p === id) return { t:duo ? `Attends ${ami}` : 'Marcel arrive', s:duo ? 'Trop lourd seul : il faut quelqu’un à l’autre bout. G : le reposer.' : 'Il prend l’autre bout.' };
    if (tien && porte(tien)) return { t:'Porte le container à l’abri', s:'Sous la toile, au fond.', l:[lieu(...H.CACHE, 'Le fond de l’abri', 1.2)] };
    if (tien?.e === 'attend' && tien.p !== 'Susz') return { t:'Aide à porter', s:'Prends l’autre bout du container.', urgent:1, l:[lieu(tien.x, tien.z, 'L’autre bout', .6)] };
    const f = F.map((f, i) => [...f, i]).filter(q => N.feux[q[2]]);
    if (f.length) { if (!N.fe) return null; /* on vient de poser Léon : on lui parle */ const X = N.ex || {}, l = f.filter(q => q[2] !== X.Marcel && q[2] !== X.Baptiste && (!duo || q[2] < 2)), q = l.length && h.proche(l, 'feu'); return { t:'Éteins les feux', s:l.length ? 'De la neige dessus. On les voit de toute la vallée.' : 'Les derniers sont pour Marcel et Baptiste.', urgent:1, p:[4 - f.length, 4], l:q ? [lieu(q[0], q[1], 'Un feu', .4)] : [] }; }
    if (main.some(o => o.k === 'S') && N.sten < 3) return N.sten === 1 ? { t:'Engage le chargeur', s:'Clic droit : sur le côté gauche, jusqu’au déclic.' } : { t:'Arme la Sten', s:'Clic gauche : tire la culasse en arrière.' };
    if (S && S.e === 'sol' && N.sten < 3) return { t:'La Sten', s:'Prends-en une, Baptiste montre.', l:[lieu(S.x, S.z, 'La Sten', S.h ? .85 : .5)] };
    if (tien?.e === 'sol' && !N.p9) return { t:'Rentre le container', s:duo ? 'Paulo et Gaspard ont les deux autres. Celui-là est à vous deux.' : 'Paulo et Gaspard ont les deux autres. Celui-là est à Marcel et toi.', l:[lieu(tien.x, tien.z, 'Le container', .6)] };
    if (cache < 3) return { t:'Laisse-leur le passage', s:'Paulo et Gaspard rentrent le dernier container.' };
    if (N.sten >= 3 && (N.remplis || 0) < 2) return { t:'Remplis un chargeur', s:`${duo ? N.remplis ? 'Un chacun : le premier est plein' : 'Un chacun' : 'Marcel fait l’autre'}. Sous la toile, cartouche par cartouche : ça servira, s’ils montent.`, l:[lieu(...H.CACHE, 'Le fond de l’abri', 1.2)] };
    const s = N.soie.map((s, i) => [s.x, s.z, i]).filter(q => !N.soie[q[2]].roule), k = N.soie.length;
    if (s.length) { const q = !duo && s.find(q => q[2] === SOIE) || h.proche(s, 'soie'); return { t:'Roule la soie', s:!duo && !q[2] ? 'Paulo s’en occupe.' : 'Une toile pareille se voit d’avion, au matin.', p:[k - s.length, k], l:[lieu(q[0], q[1], 'La soie', .3)] }; }
    return { t:'Tout est caché', s:'On attend le jour.' };
  }
  /** La neige qu'on jette sur les braises, et la vapeur qui monte. */
  evenement(m) {
    if (m.e !== 'vapeur' || !m.neige) return; const j = this.j, g = j.S.recolte?.grains, p = [m.x, j.haut(m.x, m.z) + .22, m.z]; g?.neige?.([p[0], p[1] + .15, p[2]], 34, .35); g?.vapeur?.(p, 16); this.fume = { p, t:1.6 };
  }
  /** Après l'extinction, un reste de vapeur au-dessus des bûches. */
  pas(dt) { const f = this.fume, g = this.j.S.recolte?.grains; if (!f || !g?.vapeur) return; f.t -= dt; f.n = (f.n || 0) + dt * 14; const n = f.n | 0; f.n -= n; if (n) g.vapeur(f.p, n); if (f.t < 0) this.fume = null; }
}
