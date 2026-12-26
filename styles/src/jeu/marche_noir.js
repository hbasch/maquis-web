// La marche dans le noir. Entre deux lieux l'écran est noir, mais on marche : on entend les pas dans la neige, ceux de devant et ceux de derrière,
// le vent dans les cimes, et ce qu'on laisse dans son dos. Chacun a la sienne : rien ne compte dans les règles, rien ne passe par le réseau.
const alea = (a, b) => a + Math.random() * (b - a), lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** file : ceux qui marchent, vus de moi : [mètres devant, mètres à droite, secondes par pas, force, à partir de quand] ; devant 0, c'est moi. deux : celui qu'on n'a qu'à deux. vient : il nous rattrape.
 *  vent : sa force. luge : le traîneau derrière nous, vide ou chargé. suite : l'image s'ouvre sur des hommes qui marchent encore. */
const MARCHES = {
  fuite:{ file:[[0, 0, .42, 2]], vent:1.4, dos:'balai' }, // on sort par le jardin, seul et vite
  fuite2:{ file:[[0, 0, .36, 2.2]], vent:1.4, dos:'porte' }, // on frappait déjà
  file:{ file:[[2.3, .1, .60, 2], [0, 0, .60, 1.7]], deux:[-2.1, -.1, .60, 2], vent:2.2, nuit:1, suite:1 },
  lisiere:{ file:[[0, 0, .60, 1.7, 4.2]], deux:[-2.0, .2, .46, 2.2], vient:1, vent:1.8 }, // on l'attend à l'orée du bois : il arrive en courant, puis on part
  route:{ file:[[4.6, -.3, .58, 2], [2.2, .2, .61, 2], [0, 0, .60, 1.6], [-2.2, .4, .57, 2], [-4.4, -.2, .62, 2]], vent:1.8, luge:.6 },
  retour:{ file:[[4.2, -.3, .70, 2.1], [2.0, .3, .74, 2.1], [0, 0, .72, 1.8], [-2.6, -.4, .69, 2.1]], vent:1.5, luge:1.1 },
};
export class MarcheNoire {
  /** s : les sons fabriqués (convoi/sons.js). */
  constructor(j, s) { this.j = j; this.s = s; this.on = false; }
  /** La force du vent, ou rien si l'on ne marche pas. */
  get vent() { return this.on ? this.M.vent : null; }
  /** Un point autour de moi, au ras de la neige : devant, à droite. */
  ou(av, dr, h = 0) { const j = this.j, o = j.oreille, d = j.ouie; if (!o || !d || !Number.isFinite(o.x + d.x + d.z)) return [0, 0, 0]; /* la toute première image, la caméra n'est pas encore posée */ const n = Math.hypot(d.x, d.z) || 1, x = d.x / n, z = d.z / n; return [o.x + x * av - z * dr, o.y - 1.6 + h, o.z + z * av + x * dr]; }
  /** À chaque image ; S : le noir en cours (jours_vue.js), S.m : [[à partir de quelle seconde, quelle marche]]. */
  pas(dt, S) {
    let q = null; for (const e of S?.m || []) if (S.t >= e[0] - .01) q = e; const M = q && MARCHES[q[1]];
    if (!M || S.t > S.d - (M.suite ? 1 : .7)) { this.on = false; this.q = null; return; }
    if (q !== this.q) { this.q = q; this.M = M; this.t = q === S.m[0] ? .1 : -.7; /* le temps passe : un silence, puis d'autres pas */ this.on = true; this.fait = {}; this.gl = .2; this.ba = 0; const l = M.deux && this.j.autre() ? [...M.file, M.deux] : M.file; this.l = l.map(([av, dr, T, v, de = 0], i) => ({ av, dr, T, v, n:de + .15 + T * ((i * .37) % 1), k:i })); }
    this.t += dt; const t = this.t, j = this.j, force = M.suite ? 1 : 1 - .85 * lis(S.d - 2.4, S.d - .8, S.t); if (t < 0) return;
    for (const p of this.l) if (t > p.n) { p.n += p.T * alea(.95, 1.06); p.k++; const c = p.k & 1 ? .11 : -.11; if (M.vient && p.av && t > 4) p.T = .60; j.son.pas(this.ou(M.vient && p.av ? Math.min(p.av, -11 + 2.3 * t) : p.av, p.dr + c), p.v * force * lis(-.1, .8, t), !p.av); }
    if (M.luge && (this.gl -= dt) < 0) { this.gl = .72; this.s.glisse(this.ou(-2.4, .3), M.luge * force); }
    if (M.nuit && t > 1.1 && !this.fait.nuit) { this.fait.nuit = 1; j.son.hulotte?.(this.ou(9, -11, 6)); }
    // ce qu'on laisse derrière soi, à l'instant où on le lit
    if (M.dos && S.t > q[0] + 4.4 && S.t < q[0] + 7.6) {
      if (M.dos === 'porte') { if (!this.fait.dos) { this.fait.dos = 1; j.son.toque?.(this.ou(-9, 2, 1.3), 3); } if (S.t > q[0] + 5.9 && !this.fait.cede) { this.fait.cede = 1; j.son.cede?.(this.ou(-10, 2, 1)); } }
      else if ((this.ba -= dt) < 0) { this.ba = alea(.50, .62); this.s.balai(this.ou(-6 - 2.2 * (S.t - q[0] - 4.4), 1.5), 1.1); }
    }
  }
}
