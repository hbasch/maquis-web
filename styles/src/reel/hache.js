// La hache du camp : une vraie, relevée en photos, le fer forgé noirci, le tranchant usé, le manche de frêne (Poly Haven, wooden_axe_02, CC0). Elle était déjà dans les objets du décor.
// Aux mesures de celle qu'elle remplace : le bas du manche en 0, le tranchant vers +x, son milieu à soixante-huit centimètres. Le S du manche est un peu redressé : les mains, elles, se suivent sur une ligne droite.
import * as THREE from 'three'; import { nomme } from './matieres.js';
const MILIEU = [[0, .010], [.023, .0055], [.07, -.005], [.117, -.017], [.164, -.018], [.211, -.014], [.258, -.0055], [.305, .003], [.352, .0135], [.399, .021], [.446, .0245], [.493, .024], [.54, .023], [.72, .024]]; // le milieu du manche, à chaque hauteur du relevé
const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, TX = 1.03, TY = 1.085, TZ = 1.06;
const milieu = y => { let i = 1; while (i < MILIEU.length - 1 && MILIEU[i][0] < y) i++; const [a, u] = MILIEU[i - 1], [b, v] = MILIEU[i]; return u + (v - u) * lis(a, b, y); }, ote = y => milieu(y) * (.68 + .32 * lis(.40, .55, y));
export function hache(o, mx) {
  const g = o.geometry.clone().applyMatrix4(o.matrixWorld), q = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(); g.computeBoundingBox(); const bas = g.boundingBox.min.y;
  for (let i = 0; i < q.count; i++) { const x = q.getZ(i), y = q.getY(i) - bas, z = -q.getX(i), d = (ote(y + .02) - ote(y - .02)) / .04; q.setXYZ(i, (x - ote(y)) * TX, y * TY, z * TZ); v.set(n.getZ(i) / TX, (n.getY(i) + d * n.getZ(i)) / TY, -n.getX(i) / TZ).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  g.computeBoundingBox(); g.computeBoundingSphere(); nomme('hache', mx(o.material, 0, .95, .92)); return [[g, 'hache']];
}
