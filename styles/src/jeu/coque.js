// L'abri entre la caméra et le joueur : ses murs, son toit et ce qui y pend s'effacent d'un bloc, sans être tranchés par le plan de coupe.
import * as THREE from 'three';
import * as L from './lieux.js';

/** Vrai pour un morceau de l'abri qui peut cacher le joueur : un mur, le toit, un objet accroché ; faux pour ce qui est posé par terre. */
const gene = b => b.u0 > -4.3 && b.u1 < 4.3 && b.v0 > -1.5 && b.v1 < 4.3 && (b.haut > .75 || b.v0 > -.4 && (b.u1 < -2.6 || b.u0 > 2.6 || b.v0 > 2.7));

/** Ce qui peut s'effacer seul, le toit reste : les deux poteaux de l'entrée avec ce qui y est cloué, et la lanterne pendue au milieu, à hauteur de tête. En coordonnées de l'abri. */
export const SEULS = [[-.95, 0], [1.0, 0], [-.20, 1.60]];
const seul = b => SEULS.some(([u, v], i) => b.u0 > u - .28 && b.u1 < u + .28 && b.v0 > v - .45 && b.v1 < v + .45 && (i < 2 ? b.haut > 1.2 : b.bas > 1.55 && b.haut < 2));

/** Range en tête de liste ce qui s'efface seul, et en fin de liste les autres triangles qui peuvent gêner : les sauter ne coûte qu'un changement de plage, et leur ombre reste sur la neige. efface : tout l'abri ; poteaux : eux seuls, et la lanterne ; pendus : les manteaux et les musettes accrochés au mur. */
export function coque(sc, sol, hommes) {
  const etat = { efface:false, poteaux:false, pendus:false }, v = new THREE.Vector3(), faites = new Set(), boite = new THREE.Box3(), [cx, cz] = L.abri(0, 1.4);
  sc.updateMatrixWorld(true);
  const visite = o => {
    if (hommes.has(o)) return; for (const e of o.children) visite(e);
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.name === 'sol' || o.userData.linge) return;
    const g = o.geometry, p = g.attributes.position; if (!p || p.count > 45000 || faites.has(g)) return;
    if (!g.boundingBox) g.computeBoundingBox(); boite.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    if (boite.min.x > cx + 5 || boite.max.x < cx - 5 || boite.min.z > cz + 5 || boite.max.z < cz - 5) return;
    const n = p.count, I = g.index ? g.index.array : Uint32Array.from({ length:n }, (_, i) => i), chef = new Int32Array(n), cle = new Map();
    const racine = i => { while (chef[i] !== i) i = chef[i] = chef[chef[i]]; return i; };
    const U = new Float32Array(n), W = new Float32Array(n), H = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); [U[i], W[i]] = L.dansAbri(v.x, v.z); H[i] = v.y - sol;
      const k = `${v.x * 500 | 0},${v.y * 500 | 0},${v.z * 500 | 0}`, j = cle.get(k); chef[i] = j ?? i; if (j === undefined) cle.set(k, i);
    }
    for (let i = 0; i < I.length; i += 3) { const a = racine(I[i]); chef[racine(I[i + 1])] = a; chef[racine(I[i + 2])] = a; }
    const blocs = new Map();
    for (let i = 0; i < n; i++) {
      const r = racine(i); let b = blocs.get(r); if (!b) blocs.set(r, b = { u0:9, u1:-9, v0:9, v1:-9, bas:9, haut:-9 });
      b.u0 = Math.min(b.u0, U[i]); b.u1 = Math.max(b.u1, U[i]); b.v0 = Math.min(b.v0, W[i]); b.v1 = Math.max(b.v1, W[i]); b.haut = Math.max(b.haut, H[i]); b.bas = Math.min(b.bas, H[i]);
    }
    const garde = [], cache = [], pot = []; for (let i = 0; i < I.length; i += 3) { const b = blocs.get(racine(I[i])); (seul(b) ? pot : gene(b) ? cache : garde).push(I[i], I[i + 1], I[i + 2]); }
    if (!cache.length && !pot.length) return; faites.add(g); g.setIndex(pot.concat(garde, cache)); const P = pot.length, etoffe = /couverture|linge/.test(o.name + o.material?.name), sans = () => etat.efface || etoffe && etat.pendus;
    const e = o.matrixWorld.elements, x = e[12], z = e[14]; // un objet emporté ailleurs ne s'efface plus avec l'abri
    o.onBeforeRender = () => { if ((sans() || etat.poteaux && P) && e[12] === x && e[14] === z) g.setDrawRange(P, sans() ? garde.length : Infinity); };
    o.onAfterRender = () => { if (sans() || etat.poteaux) g.setDrawRange(0, Infinity); };
  };
  visite(sc); return etat;
}
