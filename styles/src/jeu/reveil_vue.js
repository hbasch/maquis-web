// Le réveil, à l'écran : on ouvre les yeux sous la tôle, on se lève, et l'on voit ce qu'il reste du feu. Quand l'avion passe, on le voit entre les sapins,
// puis on voit ce que lui voit (plan_ dans jeu.js). Les règles sont dans reveil.js (l'hôte).
import * as L from './lieux.js';
import * as Rv from './reveil.js';
import { sousToit } from './guide.js';
const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const LIT = [[.75, 2.05], [-1.25, 2.05]], SORT = [[.95, -1.9], [-.45, -1.8]], DEBOUT = SORT.map(p => L.abri(...p)); // l'hôte, puis l'invité, dans le repère de l'abri : où il a dormi, la tête au fond ; où il est une fois sorti, devant l'auvent, d'où l'on voit le feu
const T = [0, 2.5, 3.5, 4.8, 6.3, 8.2]; // couché ; il s'assied, il est debout, il passe entre les poteaux, il est dehors (secondes)
/** Une courbe douce par des points donnés à des heures données. */
const glisse = (K, t) => { let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++; const h = T[i + 1] - T[i], u = Math.max(0, Math.min(1, (t - T[i]) / h)), m = k => k <= 0 || k >= K.length - 1 || K[k - 1].every((v, n) => v === K[k][n]) ? K[k].map(() => 0) : K[k].map((_, n) => (K[k + 1][n] - K[k - 1][n]) / (T[k + 1] - T[k - 1])), a = m(i), b = m(i + 1), u2 = u * u, u3 = u2 * u; return K[i].map((v, n) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * a[n] + (3 * u2 - 2 * u3) * K[i + 1][n] + (u3 - u2) * h * b[n]); };

export class ReveilVue {
  constructor(h) { this.h = h; this.j = h.j; this.vu = 1; }
  /** Derrière le noir : la lumière de l'aube, les hommes autour de ce qu'il reste du feu, les joueurs debout devant leur lit. */
  installe() {
    const j = this.j, i = this.h.ordre(), lui = j.autre() && j.C[j.lui], feu = j.G.feu === 1; j.installe('aube'); this.vu = 0;
    for (const n of ['Boby', 'Marcel', 'Susz', 'Leon']) { const c = j.C[n]; if (!c.h.joueur) { c.bol = null; c.rg = feu ? 0 : 1; } } // plus de soupe : les paumes vers le feu, ou les mains jointes devant les cendres
    for (const [c, k] of [[j.c, i], [lui, 1 - i]]) if (c) { const [x, z] = L.pousse(j.obs, ...DEBOUT[k]); c.poser(x, z, Math.atan2(L.FEU.x - x, L.FEU.z - z)); } j.cy = j.c.ry; j.cp = .04;
  }
  /** Couché, les yeux sur la tôle ; on tourne la tête vers le jour ; on se lève, on sort de l'abri, et l'on voit le camp : le feu qui tient, qui fume, ou les cendres. */
  reveille() {
    const j = this.j, i = this.h.ordre(), l = LIT[i], d = i ? -.62 : 0, K = [[...l, .52], [...l, .52], [l[0] - .12, 1.66, .92], [.30 + d, .80, 1.50], [.18 + d, -.45, 1.55], [...SORT[i], 1.55]], h = L.abri(l[0], .9), y = j.haut(...L.abri(...l)), f = [L.FEU.x, j.haut(L.FEU.x, L.FEU.z) + 1.0, L.FEU.z], b = L.abri(-.2, -7);
    const tole = [h[0], y + 1.62, h[1]], jour = [b[0], y + 1.25, b[1]]; j.c.h.g.visible = false;
    j.filme(T.at(-1) + .3, () => { const t = j.film.t, [u, v, e] = glisse(K, t), [x, z] = L.abri(u, v), pas = lis(4.8, 5.5, t) * (1 - lis(7.4, 8.2, t)), P = [x, e + .016 * pas * Math.sin(t * 10.4), z, ...mix(mix(tole, jour, lis(1.9, 3.7, t)), f, lis(5.5, 7.9, t))]; return [P, P, 0, 58 - 3 * lis(5, 8, t)]; }, true); this.sort = j.film;
  }
  pas() {
    const j = this.j, S = this.h.jr.seq; if (j.G.ph !== 'aube') { this.vu = 1; return; }
    if (this.sort && j.film !== this.sort) { this.sort = null; j.cm = .3; } // de ses yeux, l'objectif recule derrière son épaule
    if (!this.vu && (!S || S.fait && S.t > S.d - .95)) { this.vu = 1; if (!j.G.av) this.reveille(); }
  }
  /** Ils se lèvent au bruit du moteur et courent sous le toit ; ils y restent. */
  pnj(dt) { if (!this.h.alerte(dt)) for (const n in L.VEILLE) { const c = this.j.C[n]; if (!c.h.joueur) c.v = 0; } }
  cibles(add, main) { const j = this.j, G = j.G; if (G.choix === 'feu' && G.feu === 1 && !G.issue && !main.length) add([L.FEU.x - .35, L.FEU.z + .30], 2.2, 'Jeter de la neige sur le feu', () => j.fais('range', [L.FEU.x, L.FEU.z], .95, { a:'etouffe' })); }
  but() {
    const j = this.j, G = j.G, R = G.h.rv, toit = sousToit(j.c.x, j.c.z), fume = Rv.fume(G), au = (x, z, n, h) => [{ x, z, n, h, e:'' }]; if (!R) return null;
    if (G.av) {
      if (G.issue) return A(G) ? { t:'Il a vu quelque chose', s:'Il revient au-dessus du camp.' } : { t:'Il s’en va', s:'Attends qu’on ne l’entende plus.' };
      if (fume) return { t:'Étouffe le feu', s:'De la neige sur les braises, puis reviens sous le toit.', urgent:1, l:au(L.FEU.x, L.FEU.z, 'Le feu', 1) };
      return toit ? { t:'Ne bouge plus', s:'Reste sous le toit jusqu’à ce que l’avion soit passé.' } : { t:'Cache-toi sous le toit de l’abri', s:'Depuis l’avion, on voit un homme à découvert.', urgent:1, l:au(...L.abri(-.35, .15), 'À couvert', 1.7) }; }
    if (R.e) return { t:'En route', s:'Trois heures de marche, jusqu’à la route forestière.' };
    return fume ? { t:'Le feu fume', s:'Dans l’air froid du matin, on voit cette fumée de loin.', l:au(L.FEU.x, L.FEU.z, 'Le feu', 1) } : { t:'Au camp, à l’aube', s:G.feu === 1 ? 'Le feu a tenu. On part bientôt.' : 'Le feu est froid. On part bientôt.' };
  }
}
const A = G => G.issue === 'vu' || G.issue === 'decouvert';
