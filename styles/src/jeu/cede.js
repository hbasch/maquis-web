// Deux hommes ne tiennent pas au même endroit : si la place où va c est prise, il s'arrête juste à côté, du côté où il se trouve déjà.
import * as L from './lieux.js';
const LARGE = .64;
export function cede(C, obs, c, but) {
  for (const o of Object.values(C)) {
    if (o === c || !o.h.g.visible || Math.hypot(but[0] - o.x, but[1] - o.z) > LARGE) continue;
    let dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz); if (d < .05) { dx = Math.cos(o.ry); dz = -Math.sin(o.ry); d = 1; }
    return L.pousse(obs, o.x + dx / d * (LARGE + .04), o.z + dz / d * (LARGE + .04), .2);
  }
  return but;
}
/** Personne ne reste dans le joueur : un homme debout, les mains libres, lui fait place d'un pas de côté (ses pieds suivent, voir pas.js). */
export function ecarte(C, obs, c, dt) {
  for (const o of Object.values(C)) {
    if (o === c || o.h.joueur || o.geste || o.mene || !o.h.g.visible) continue;
    const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d > .57) continue;
    const a = d < .03 ? c.ry + Math.PI / 2 : Math.atan2(dx, dz), m = Math.min(.59 - d, .9 * dt); [o.x, o.z] = L.pousse(obs, o.x + Math.sin(a) * m, o.z + Math.cos(a) * m, .2);
  }
}
