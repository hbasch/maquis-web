// L'abri entre la caméra et le joueur : ses murs, son toit et ce qui y pend s'effacent d'un bloc, sans être tranchés par le plan de coupe.
import * as THREE from 'three';
import * as L from './lieux.js';

/** Vrai pour un morceau de l'abri qui peut cacher le joueur : un mur, le toit, un objet accroché ; faux pour ce qui est posé par terre. */
const gene = b => b.u0 > -4.3 && b.u1 < 4.3 && b.v0 > -1.5 && b.v1 < 4.3 && (b.haut > .75 || b.v0 > -.4 && (b.u1 < -2.6 || b.u0 > 2.6 || b.v0 > 2.7));

/** Range en fin de liste les triangles qui peuvent gêner : les sauter ne coûte qu'un changement de plage, et leur ombre reste sur la neige. */
export function coque(sc, sol, hommes) {
  const etat = { efface:false }, v = new THREE.Vector3(), faites = new Set(), boite = new THREE.Box3(), [cx, cz] = L.abri(0, 1.4);
  sc.updateMatrixWorld(true);
  const visite = o => {
    if (hommes.has(o)) return; for (const e of o.children) visite(e);
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.name === 'sol') return;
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
      const r = racine(i); let b = blocs.get(r); if (!b) blocs.set(r, b = { u0:9, u1:-9, v0:9, v1:-9, haut:-9 });
      b.u0 = Math.min(b.u0, U[i]); b.u1 = Math.max(b.u1, U[i]); b.v0 = Math.min(b.v0, W[i]); b.v1 = Math.max(b.v1, W[i]); b.haut = Math.max(b.haut, H[i]);
    }
    const garde = [], cache = []; for (let i = 0; i < I.length; i += 3) (gene(blocs.get(racine(I[i]))) ? cache : garde).push(I[i], I[i + 1], I[i + 2]);
    if (!cache.length) return; faites.add(g); g.setIndex(garde.concat(cache));
    const e = o.matrixWorld.elements, x = e[12], z = e[14]; // un objet emporté ailleurs ne s'efface plus avec l'abri
    o.onBeforeRender = () => { if (etat.efface && e[12] === x && e[14] === z) g.setDrawRange(0, garde.length); };
    o.onAfterRender = () => { if (etat.efface) g.setDrawRange(0, Infinity); };
  };
  visite(sc); return etat;
}
