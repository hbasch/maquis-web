// Léon à l'écran : il prépare son feu, il attend avec les autres, il court sous le parachute qui ne s'ouvre pas ; la jambe prise, on le dégage, et on
// l'emporte sur un brancard. Les règles sont dans leon.js (l'hôte) ; ici, chaque machine place les hommes, tient la caméra et dit quoi faire.
import * as THREE from 'three';
import * as L from './lieux.js';
import * as Le from './leon.js';
import { CACHE, CLAIRIERE } from './histoire.js';
import { ALLUME, PAULO } from './quatre_feux_vue.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = v => Math.max(0, Math.min(1, v)), vers = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]), lis = (a, b, t) => { t = cl((t - a) / (b - a)); return t * t * (3 - 2 * t); };
const COURSE = .95, TIRE = .42; // le temps qu'il a pour courir ; de combien Paulo le tire de dessous
/** Autour de lui, quand il est à terre : Marcel à l'autre bout du container, Paulo à genoux contre son épaule, Baptiste et Gaspard debout derrière. Personne entre les feux et lui : on le voit d'où qu'on vienne. */
const SECOURS = { Marcel:[1.78, 12.66, 1], Susz:[.30, 10.98, 1], Robert:[.40, 9.50, 0], Leon:[-.55, 12.75, 0] };
/** Une fois le brancard fait : Marcel près des pieds, Baptiste de côté ; les joueurs, un à la tête, un aux pieds. */
const ENSUITE = { Marcel:[1.05, 8.15], Robert:[1.95, 9.30] }, JOUEURS = [[.62, 12.0], [-.75, 8.05]];

export class LeonVue {
  constructor(h) { this.h = h; this.j = h.j; this.ts = null; }
  /** On soulève le container : où on en est, de 0 à 1, entre a et b secondes après la prise. ts : quand cette machine l'a vu commencer. */
  temps(a, b) { return this.ts == null || this.n !== 3 ? 0 : lis(a, b, this.j.t - this.ts); }
  /** Paulo le tire de dessous. */
  get tire() { return this.temps(1.05, 2.15); }
  /** Un container dont un bout pèse sur une jambe : son angle, et de combien son milieu est levé. */
  cale(o) { const k = this.temps(.30, 1.30); return [o.cale - .05 * k, .05 + .22 * k]; }
  get n() { return this.h.Hs?.le || 0; }
  /** On le voit, debout ou par terre ; ensuite, c'est le brancard qu'on dessine. fait : le noir est tombé, il est dessus. */
  get la() { const G = this.j.G; return !!G.h && (G.ph === 'retour' ? G.h.etape === 'feux' : G.ph === 'para' && !this.fait && this.n < 4); }
  /** Où Paulo, Gaspard et lui attendent l'avion : derrière le noir. */
  get nuitees() { return { Susz:[...PAULO, vers(PAULO, Le.ATTEND)], Leon:[...ALLUME[Le.FEU], vers(ALLUME[Le.FEU], CLAIRIERE.feux[Le.FEU])], Inconnu:[...Le.ATTEND, 2.6] }; }
  // ---------- les hommes
  pnj(dt) {
    const j = this.j, G = j.G, I = j.C.Inconnu, F = CLAIRIERE.feux; if (!this.n) this.fait = false; I.h.mal = I.terre ? 1 : 0; if (!this.la) { this.vu = false; I.terre = false; }
    else {
      if (!this.vu) { this.vu = true; Object.assign(I, { geste:null, genou:false, terre:false, f:0, v:0, ch:null, but:null }); I.poser(...G.ph === 'retour' ? [...Le.AU_FEU, vers(Le.AU_FEU, F[Le.FEU])] : [...Le.ATTEND, 2.6]); }
      if (G.ph === 'para') this.nuit(dt, I, F); else if (!I.geste && G.o.some(o => o.k === 'g' && o.e === 'monte' && o.i === Le.FEU)) j.marche(I, Le.ATTEND, dt, 2.6); else this.arrange(I, F[Le.FEU], dt); }
    if (G.ph === 'para') this.autres(dt); this.regards(dt);
  }
  /** Penché sur les branches : il les croise, il se redresse, il en remet. */
  arrange(I, f, dt) { I.v = 0; I.sur = [f[0], f[1], .22]; if (I.geste !== 'range') { this.ps = (this.ps || 0) - dt; if (this.ps > 0) return; I.geste = 'range'; I.f = 0; } if ((I.f += dt / 2.3) >= 1) { I.geste = null; I.f = 0; this.ps = .5 + Math.random() * .7; } }
  nuit(dt, I, F) {
    const j = this.j, H = j.G.h, n = this.n, o = j.G.o.find(q => q.id === 902);
    if (n === 1 && o?.e === 'tombe') { const u = 1 - o.tt / COURSE; if (u <= 0) { I.v = 0; I.geste = null; return; } const [x, z] = Le.ATTEND, [X, Z] = Le.TOMBE, k = u * u * .35 + u * .65; I.geste = null; I.v = 2.7; I.x = x + (X - x) * k; I.z = z + (Z - z) * k; I.ry = vers(Le.ATTEND, Le.TOMBE); return; } // il court, mais trop tard
    if (n >= 1) { const [x0, z0, a] = Le.TOMBE, k = this.tire, X = x0 - Math.sin(a) * TIRE * k, Z = z0 - Math.cos(a) * TIRE * k; if (!I.terre) { I.terre = true; I.geste = null; } I.v = 0; I.x += (X - I.x) * Math.min(1, dt * 12); I.z += (Z - I.z) * Math.min(1, dt * 12); I.ry += Math.atan2(Math.sin(a - I.ry), Math.cos(a - I.ry)) * Math.min(1, dt * 14); return; }
    if (H.etape === 'moteur' && this.h.q4.tm > 1.2 && (!H.feux[2] || I.geste)) { const f = F[2], p = [f[0] - .74, f[1] - .30]; if (I.geste || j.marche(I, p, dt, vers(p, f))) { I.sur = [f[0], f[1], .15]; if (!I.geste) { I.geste = 'range'; I.f = 0; } if ((I.f += dt / 2.2) >= 1) { I.geste = null; I.f = 0; } } return; }
    I.geste = null; j.marche(I, Le.ATTEND, dt, 2.6);
  }
  autres(dt) {
    const j = this.j, C = j.C, n = this.n, va = (q, [x, z, bas], ry) => { const c = C[q]; if (c.h.joueur || c.mene || j.seLeve(c, dt)) return; c.genou = j.marche(c, [x, z], dt, ry) && !!bas; };
    if (n < 3) this.ts = null; const l = n === 3 && this.ts != null ? j.t - this.ts : -1;
    if (n === 2 || n === 3) { for (const q in SECOURS) { const p = SECOURS[q];
      if (l >= 0 && q === 'Marcel' && !C[q].h.joueur && Math.hypot(p[0] - C[q].x, p[1] - C[q].z) < .4) { const M = C.Marcel; M.genou = false; M.v = 0; M.pour = 902; M.geste = 'prend'; M.f = l < .32 ? .30 + .15 * l / .32 : .45 + .19 * lis(.32, 2.4, l); continue; } /* il lève son bout en même temps que le joueur */
      if (l >= 0 && q === 'Susz' && C[q].genou) { const S = C.Susz, o = this.pz ||= [S.x, S.z], k = TIRE * this.tire; S.x = o[0] - Math.sin(Le.TOMBE[2]) * k; S.z = o[1] - Math.cos(Le.TOMBE[2]) * k; S.v = 0; continue; } /* à genoux, il recule avec lui */
      C[q].geste = C[q].attitude = null; C[q].rt = 0; /* les bras le long du corps : personne ne met les mains dans ses poches */ C[q].presse = Math.hypot(p[0] - C[q].x, p[1] - C[q].z) > 1.5; va(q, p, vers(p, q === 'Marcel' ? [Le.CHUTE.x, Le.CHUTE.z] : Le.TOMBE)); } return; }
    if (n !== 4) { this.h.q4.nuit(dt); if (n > 4) this.h.veille(dt); return; }
    const B = [Le.POSE.x, Le.POSE.z], Q = this.h.q4; Q.paire(dt); /* Paulo et Gaspard : le premier container, puis ils reviennent au second */ if (!this.h.vient(C.Marcel, dt)) { C.Marcel.presse = false; va('Marcel', ENSUITE.Marcel, vers(ENSUITE.Marcel, B)); } if (!Q.tache('Robert', Q.eteigneur('Baptiste'))) va('Robert', ENSUITE.Robert, vers(ENSUITE.Robert, B));
  }
  /** Tout le monde lève la tête vers les parachutes, puis se tourne vers lui. */
  regards(dt) {
    const j = this.j, G = j.G, n = this.n, H = G.h, on = G.ph === 'para' && H.etape === 'largage' && n < 4, l = on ? G.o.filter(o => o.e === 'tombe') : [], p = this.mire ||= V(), but = this.but_ ||= V(); if (!on && !this.rg) return; this.rg = on;
    if (n >= 2) but.set(Le.TOMBE[0], j.haut(...Le.TOMBE) + .7, Le.TOMBE[1]); else if (l.length) but.copy(this.chute(l[l.length - 1])); p.lerp(but, 1 - Math.exp(-dt * 6)); const k = on && (n >= 2 || l.length) ? .85 : 0;
    for (const q of ['Marcel', 'Susz', 'Leon', 'Robert', 'Inconnu']) { const c = j.C[q]; if (c.guette?.bois) continue; /* il écoute la forêt (foret_vue.js) */ if (c.h.joueur || q === 'Inconnu' && n >= 2) { c.guette = null; continue; } const g = c.guette ||= { p, k:0 }; g.p = p; g.k += (k - g.k) * Math.min(1, dt * 3); if (!on) c.guette = null; }
  }
  /** Où est un container qui tombe : sous sa voile ; ou, si elle ne s'est pas ouverte, comme une pierre. */
  chute(o) { const j = this.j, t = Math.max(0, o.tt), y = j.haut(o.x, o.z); return o.to ? V(o.x - t * 1.1, y + .15 + t * 15, o.z + t * 5.2) : V(o.x - t * (o.id === 901 ? .35 : 1.05), y + 1.4 + t * 4.6, o.z + t * 2.6); } // les deux voiles ne descendent pas l'une derrière l'autre
  voile(o, v) { const j = this.j; v.position.copy(this.chute(o)); if (!v.userData.mou) return; if (o.to) { v.children[1]?.scale.set(.15, 1.35, .15); v.rotation.set(-.33 + .07 * Math.sin(j.t * 9), j.t * 3.1, .07 * Math.cos(j.t * 7.3)); } else v.rotation.set(.055 * Math.sin(j.t * 1.15 + o.id), o.id, .05 * Math.cos(j.t * .95 + o.id)); }
  // ---------- ce qui arrive
  evenement(m) {
    const j = this.j; if (m.e === 'torche') this.torche();
    if (m.e === 'ecrase') { const p = [m.x + .5, j.haut(m.x, m.z) + .1, m.z + .55], g = j.S.recolte?.grains; j.son.chute(p); g?.nuage(p, 12, .55); g?.neige([p[0], p[1] + .3, p[2]], 90, .9, 1.9); j.secoue = .14; }
    if (m.e === 'souleve') this.souleve(); if (m.e === 'degage') { j.quitte(); this.h.jr.noir(['Deux perches, de la toile : un brancard.'], () => this.brancard()); }
    if (m.e === 'seuls') { j.quitte(); this.h.jr.noir(['Personne n’a pris le brancard. Marcel et Baptiste ont porté Léon près du feu.']); }
  }
  /** D'abord la voile qui ne s'ouvre pas, suivie des yeux jusqu'à la neige ; puis lui. */
  torche() {
    const j = this.j, v = V(), T = Le.CHUTE.t; let t0 = 0; this.fait = false;
    j.filme(T + 3.0, () => { const t = j.film.t, o = j.G.o.find(q => q.id === 902) || { ...Le.CHUTE, to:1, tt:T - t, e:'tombe' }, y = j.haut(...Le.TOMBE), dt = t - t0; t0 = t;
      if (t < T + .55) { const p = o.e === 'tombe' ? this.chute(o) : V(1.7, y + .35, 11.1); if (!dt || t < .05) v.copy(p); else v.lerp(p, 1 - Math.exp(-dt * 7)); const c = [.62, 1.35, 7.15, v.x, v.y, v.z]; return [c, c, 0, 56]; } // entre Paulo et Baptiste : il tombe au milieu
      { const c = j.c, a = vers([c.x, c.z], Le.TOMBE); c.tourne(a, dt, 6); j.cy = a; j.cp = .14; } // en reprenant la main, on le voit : personne ne le cherche des yeux
      return [[3.42, 1.10, 9.42, 1.22, y + .50, 10.74], [3.10, .98, 9.56, 1.20, y + .48, 10.72], cl((t - T - .55) / 2.45), 42]; });
  }
  /** Chacun lève son bout, et Paulo le tire de dessous : vu par-dessus le container, lui derrière. */
  souleve() {
    const j = this.j, y = j.haut(...Le.TOMBE); this.ts = j.t; this.pz = null; if (j.trait?.effet?.a === 'aide') j.trait.duree = 6.5; /* il reste baissé tant que l'autre tire */ for (const n in SECOURS) j.C[n].h.g.visible = true; j.c.h.g.visible = true;
    j.filme(Le.LEVE + 1.1, k => [[4.32, 1.06, 11.95, 1.20, y + .42, 11.04], [3.98, 1.62, 11.72, .98, y + .34, 10.96], k, 40], true); j.son.bois([Le.CHUTE.x, y + .3, Le.CHUTE.z], 2);
  }
  /** Sur le noir : le brancard est fait. Chacun à sa place. */
  brancard() {
    const j = this.j, C = j.C, o = j.G.o.find(q => q.id === 900); this.fait = true; this.ts = null; C.Marcel.pour = null; C.Inconnu.terre = false; const met = (n, [x, z], a) => { const c = C[n]; if (c.h.joueur) return; Object.assign(c, { geste:null, f:0, v:0, genou:false, presse:false, but:null, ch:null }); c.poser(x, z, a); };
    if (o && o.e !== 'cache') { const l = L.bouts(o).sort((a, b) => Math.hypot(a[0] - CACHE[0], a[1] - CACHE[1]) - Math.hypot(b[0] - CACHE[0], b[1] - CACHE[1])); met('Susz', l[0], vers(l[1], l[0])); met('Leon', l[1], vers(l[1], l[0])); }
    const B = [Le.POSE.x, Le.POSE.z]; for (const n in ENSUITE) met(n, ENSUITE[n], vers(ENSUITE[n], B)); const p = JOUEURS[j.autre() && this.h.ordre() ? 1 : 0]; j.c.poser(...p, vers(p, B)); j.cy = j.c.ry; j.cp = .16;
  }
  // ---------- ce qu'on lit et ce qu'on fait ; vrai : rien d'autre pour l'instant
  cibles(add) {
    const j = this.j, G = j.G, n = this.n, id = this.h.moi; if (n === 2) add(Le.BOUT, 2.1, 'Soulever le container', () => j.fais('prend', Le.BOUT, .55, { a:'aide', id:902 }, null, Le.BOUT));
    if (n === 4) { const B = G.o.find(o => o.k === 'B'); if (B && (B.e === 'sol' || B.e === 'attend' && B.p !== id)) for (const p of this.h.libres(B)) add(p, 1.6, B.e === 'attend' ? 'Prendre l’autre bout' : 'Porter Léon', () => j.fais('prend', p, 0, { a:'saisir', id:990 }, null, [B.x, B.z])); }
    return n > 0 && n < 5;
  }
  but(lieu) {
    const j = this.j, G = j.G, n = this.n, id = this.h.moi, duo = !!j.autre(); if (n === 1 || n === 3) return null;
    if (n === 2) return { t:'Dégage la jambe de Léon', s:'Le container est tombé dessus.', urgent:1, l:[lieu(Le.TOMBE[0], Le.TOMBE[1], 'Léon', .72)] };
    if (n !== 4) return undefined; const B = G.o.find(o => o.k === 'B'); if (!B) return null;
    if (B.e === 'deux' && (B.p === id || B.p2 === id)) return { t:'Porte Léon au camp', s:'Doucement. Le long de la table, près du feu.', urgent:1, l:[lieu(L.BRANCARD.x, L.BRANCARD.z, 'Ici', .6)] };
    if (B.e === 'attend' && B.p === id) return { t:'Porte Léon au camp', s:duo ? 'Trop lourd seul : il faut quelqu’un à l’autre bout.' : 'Marcel prend les pieds.' };
    return { t:'Porte Léon au camp', s:duo ? 'À deux : chacun un bout du brancard.' : 'À deux : toi à la tête, Marcel aux pieds.', urgent:1, l:[lieu(...this.h.libres(B)[0], 'Léon', .7)] };
  }
}
