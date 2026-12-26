// Moins de triangles là où l'œil ne les voit pas. Une grosse maille du décor a deux versions de loin : les mêmes sommets, moins de triangles (mailles.js), et un écart qui reste sous un demi-point de l'écran.
// L'échange se fait juste avant le dessin et l'originale revient aussitôt après : le reste du jeu ne connaît qu'elle.
import * as THREE from 'three'; import { allegee, aire, nombre, jumelle } from '../mailles.js';
const GROS = 3000, ECART = [.0015, .0045];   // à partir de combien de triangles on s'en occupe, l'écart de chaque version en mètres
const faites = new WeakMap(), C = new THREE.Vector3();
const bonne = o => { const g = o.geometry; return o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.userData.entier && !o.morphTargetInfluences && !g.userData.fin && g.attributes.position?.usage === THREE.StaticDrawUsage && nombre(g) >= GROS; };
/** La version k d'une maille, faite une fois. Une tige plus mince que l'écart s'écraserait sur elle-même : la surface fondrait, on garde alors la version d'avant. */
function version(o, k) { const g = o.geometry; let f = faites.get(g); if (!f) { faites.set(g, f = { A:aire(g), l:[] }); g.addEventListener('dispose', () => { for (const q of f.l) if (q !== g) q.dispose(); faites.delete(g); }); }
  if (!f.l[k]) { const q = allegee(k ? f.l[k - 1] : g, ECART[k] / o.matrixWorld.getMaxScaleOnAxis(), { garde:['normal', 'aux', 'uv'], pres:true, colle:Object.keys(g.attributes) }), ok = nombre(q) < .75 * nombre(k ? f.l[k - 1] : g) && aire(q) > .93 * f.A; f.l[k] = ok ? q : k ? f.l[k - 1] : g; }
  return f.l[k]; }
export function leger(sc) {
  let L = [], tour = 0; const mises = [], file = [];
  const liste = () => { L = []; sc.traverseVisible(o => { if (bonne(o)) L.push(o); }); for (const o of L) if (!faites.get(o.geometry)?.l[1] && !file.includes(o)) file.push(o); };   // ce qui paraît en cours de partie : une version par image
  return {
    /** Pour comparer : tout en pleine finesse. */
    get off() { return !!jumelle.non; }, set off(v) { jumelle.non = v; },
    /** Ce qu'il y a de gros là-dedans, ou qui fait une ombre mobile. vu : seulement ce qui se voit déjà. */
    grosses(l, vu) { const s = []; for (const o of l) o?.[vu ? 'traverseVisible' : 'traverse'](q => { if (bonne(q) || q.isMesh && q.layers.isEnabled(1)) s.push(q); }); return s; },
    /** Tout de suite : au chargement, ou sur un noir. */
    prepare(o) { if (bonne(o)) { version(o, 0); version(o, 1); } if (o.layers.isEnabled(1) && !o.userData.morceau) jumelle(o); tour = 0; },
    /** h : la hauteur de l'image en points. */
    pose(cam, h) { if (mises.length) this.ote(); if (jumelle.non) return; if (!(tour-- > 0)) { tour = 40; liste(); } const o = file.shift(); if (o) version(o, faites.get(o.geometry)?.l[0] ? 1 : 0); if (o && !faites.get(o.geometry).l[1]) file.push(o);
      const px = 1.1 * Math.tan(cam.fov * Math.PI / 360) / h; for (const o of L) { const g = o.geometry, f = faites.get(g); if (!f || g.drawRange.count !== Infinity) continue; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, e = (C.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(cam.position) - s.radius * o.matrixWorld.getMaxScaleOnAxis()) * px, q = e > ECART[1] && f.l[1] || e > ECART[0] && f.l[0]; if (q && q !== g && q.attributes.position === g.attributes.position) { mises.push(o, g); o.geometry = q; } } },
    ote() { for (let i = 0; i < mises.length; i += 2) mises[i].geometry = mises[i + 1]; mises.length = 0; } };
}
