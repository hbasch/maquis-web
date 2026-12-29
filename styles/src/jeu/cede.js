// Deux hommes ne tiennent pas au même endroit : si la place où va c est prise, il s'arrête juste à côté, du côté où il se trouve déjà.
import * as L from './lieux.js';
const LARGE = .64;
export function cede(C, obs, c, but) {
  for (const o of Object.values(C)) {
    if (o === c || !o.h.g.visible && !o.h.joueur || Math.hypot(but[0] - o.x, but[1] - o.z) > LARGE) continue;
    let dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz); if (d < .05) { dx = Math.cos(o.ry); dz = -Math.sin(o.ry); d = 1; }
    return L.pousse(Math.hypot(...but) > 14 ? L.horsBord(obs) : obs, o.x + dx / d * (LARGE + .04), o.z + dz / d * (LARGE + .04), .2);
  }
  return but;
}
/** Personne ne reste dans le joueur : un homme debout, les mains libres, lui fait place d'un pas de côté (ses pieds suivent, voir pas.js). */
const BAS = { prend:1, pose:1, range:1, ramasse:1, casse:1, pelle:1 }; // qui se baisse prend plus de place
/** Le côté où l'on s'éloigne le mieux, au plus près de a : coincé contre un piquet ou un tas, tout droit ne mène nulle part. */
const COTES = [0, .7, -.7, 1.4, -1.4, 2.2, -2.2], place = (obs, c, lui, a) => { let k = 0, m = -1; for (const w of COTES) { const [x, z] = L.pousse(obs, c.x + Math.sin(a + w) * .3, c.z + Math.cos(a + w) * .3), d = Math.hypot(x - lui.x, z - lui.z) - Math.abs(w) * .02; if (d > m) { m = d; k = w; } } return a + k; };
export function ecarte(C, obs, c, dt, lui, libre, sens = 1) {
  // l'autre joueur, lui, ne bouge que de chez lui : c'est moi qui me décale, si j'ai les mains libres (sa machine fait de même, dans l'autre sens si nous sommes au même point).
  // Même quand la caméra l'efface parce qu'il passe devant l'objectif
  if (lui && libre) { const r = BAS[lui.geste] ? .82 : .55, dx = c.x - lui.x, dz = c.z - lui.z, d = Math.hypot(dx, dz); if (d < r) { const m = Math.min(r + .02 - d, 1.1 * dt), a = place(obs, c, lui, d < .06 ? Math.PI / 2 * sens : Math.atan2(dx, dz)); [c.x, c.z] = L.pousse(obs, c.x + Math.sin(a) * m, c.z + Math.cos(a) * m); } }
  for (const o of Object.values(C)) {
    if (o === c || o.h.joueur || o.geste || o.mene || !o.h.g.visible) continue;
    for (const q of lui ? [c, lui] : [c]) {
      const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz), r = BAS[q.geste] ? .80 : .57; if (d > r) continue;
      const a = d < .03 ? q.ry + Math.PI / 2 : Math.atan2(dx, dz), m = Math.min(r + .02 - d, .9 * dt); [o.x, o.z] = L.pousse(obs, o.x + Math.sin(a) * m, o.z + Math.cos(a) * m, .2);
    }
  }
}
