// Manier une arme : la culasse du Lebel, l'écouvillon, le chargeur et le levier de la Sten. tenir (armee.js) porte l'arme à deux mains ; ici, une main la quitte, travaille sur la pièce, et y revient.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, cl = v => Math.max(0, Math.min(1, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mi = (a, b, k) => a + (b - a) * k;
/** La durée de chaque manœuvre en secondes, et les bruits du métal : [instant de 0 à 1, 0 léger ou 1 franc]. */
const MANIE = { culasse:{ d:2.0, s:[[.44, 1], [.68, 1], [.83, 0]] }, ouvre:{ d:1.1, s:[[.84, 1]] }, ecouvillon:{ d:4.6, s:[[.95, 1], [.985, 0]] }, chargeur:{ d:1.7, s:[[.80, 1]] }, arme:{ d:1.05, s:[[.56, 1]] }, tape:{ d:.6, s:[[.45, 1]] }, ote:{ d:.95, s:[[.36, 0]] } };
/** L'arme pendant qu'on la manœuvre : à hauteur de poitrine, le canon devant soi. Debout : la crosse au sol, le canon devant le visage. */
export const PRET = { o:[-.15, -.345, .27], d:[.60, .20, .775] }, DEBOUT = { o:[-.02, .285, .30], d:[.04, .992, .11] };
const COURSE = .085, TIRE = .095, BAGUETTE = .80; // la culasse du Lebel recule, le levier de la Sten aussi ; longueur de l'écouvillon

/** Fait avancer la manœuvre de l'homme c et place les pièces de l'arme v. Rend ce que font ses mains : { R, L : { p, a, w } } (p et a dans le repère de l'arme, ou p dans le monde si m), et combien l'arme est levée ou debout. */
export function manie(v, c, dt, bruit) {
  const u = v.userData, m = c.man, M = m && MANIE[m.g], r = { R:null, L:null, pret:0, debout:0 }; let f = 0;
  if (m?.g === 'ecouvillon' && c.v > .4 && m.f < .82) m.f = .82; // il s'en va : la baguette sort, l'arme remonte
  if (M) { m.vu = 1; const f0 = m.f; f = m.f = Math.min(1, m.f + dt / M.d); for (const [t, n] of M.s) if (f0 < t && f >= t) bruit?.(n); r.pret = lis(0, .30 / M.d, f) * (1 - lis(1 - .32 / M.d, 1, f)); if (f >= 1) c.man = null; }
  const est = g => !!M && m.g === g;
  if (u.culasse) { // le levier se lève, la culasse recule ; puis l'inverse
    let a = u.ouvert ? 1 : 0, s = a, w = 0;
    if (est('culasse')) { a = lis(.14, .27, f) * (1 - lis(.70, .83, f)); s = lis(.28, .44, f) * (1 - lis(.50, .68, f)); w = lis(0, .13, f) * (1 - lis(.85, 1, f)); u.ouvert = 0; }
    if (est('ouvre')) { a = lis(.24, .50, f); s = lis(.52, .84, f); w = lis(0, .22, f) * (1 - lis(.86, 1, f)); if (f >= 1) u.ouvert = 1; }
    if (est('ecouvillon')) { r.pret = lis(.86, .92, f) * (1 - lis(.97, 1, f)); r.debout = lis(0, .12, f) * (1 - lis(.82, .92, f)); s = 1 - lis(.92, .95, f); a = 1 - lis(.955, .985, f); w = lis(.87, .92, f) * (1 - lis(.985, 1, f)); if (f >= 1) u.ouvert = 0; }
    const t = a * PI / 2; u.culasse.rotation.x = -t; u.culasse.position.x = -COURSE * s; if (w > .01) r.R = { p:V(-.262 - COURSE * s, .040 + .066 * Math.sin(t), .066 * Math.cos(t)), a:V(0, Math.sin(t), Math.cos(t)), w };
  }
  if (u.baguette) { const la = est('ecouvillon') && f > .10 && f < .86; u.baguette.visible = la; if (la) { const k = .5 - .5 * Math.cos(2 * PI * 3 * cl((f - .17) / .62)), x = .655 + .05 + .34 * (1 - k); u.baguette.position.x = x; r.R = { p:V(x + .02, .030, 0), a:V(1, 0, 0), w:lis(.05, .16, f) * (1 - lis(.80, .87, f)) }; } }
  if (u.chargeur) {
    const C = u.chargeur; C.position.set(0, 0, 0); let la = !u.vide; const sac = () => c.h.os[0].getWorldPosition(V()).add(c.dir(.21, .06, .07)), G = V(.110, .030, -.215);
    if (est('chargeur')) { la = f >= .24; const e = lis(.26, .60, f), z = -.15 * (1 - lis(.62, .79, f)), S = v.worldToLocal(sac()), B = G.clone().add(V(0, 0, z)), p = S.lerp(B, e); p.y += .05 * Math.sin(PI * e); if (la) C.position.copy(p).sub(G); r.L = { p, a:V(0, 0, 1), w:lis(0, .22, f) * (1 - lis(.84, 1, f)) }; }
    else if (est('ote')) { la = f < .80; const z = -.16 * lis(.30, .48, f), e = lis(.48, .78, f), B = G.clone().add(V(0, 0, z)), p = B.lerp(v.worldToLocal(sac()), e); if (la) C.position.copy(p).sub(G); r.L = { p, a:V(0, 0, 1), w:lis(0, .26, f) * (1 - lis(.82, 1, f)) }; if (f >= 1) u.vide = 1; }
    else if (est('tape')) { const z = mi(-.40, -.325, lis(.30, .45, f)) - .05 * lis(.50, .62, f); r.L = { p:V(.110, .030, z), a:V(0, 1, 0), w:lis(0, .26, f) * (1 - lis(.62, 1, f)) }; r.pret *= .6; }
    C.visible = la;
  }
  if (u.levier) { let s = u.levee ?? 0; if (est('arme')) { s = lis(.26, .56, f); r.R = { p:V(.020 - TIRE * s, .038, .050), a:V(0, 0, 1), w:lis(0, .24, f) * (1 - lis(.64, 1, f)) }; if (f >= 1) u.levee = 1; } u.levier.position.x = -TIRE * s; }
  return r;
}
export { BAGUETTE };
