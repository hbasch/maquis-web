// Les vrais objets des deux cuisines : des relevés et des modèles libres de droits (Poly Haven, CC0), allégés et rangés dans une seule image par blender/reel/cuisine_objets.py.
// Ferme : le bidon de lait, le rouet (on refile sa laine depuis qu'on n'en trouve plus), les cuivres, le grès, le bougeoir. Logement : la pendule des années trente sur le buffet. Dans les deux, la corbeille de pommes de terre.
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { octets } from '../octets.js'; import glb from '../../assets/reel/cui_objets.glb?inline'; import { Tas, m, W, P } from './cuisine.js';
const PI = Math.PI;
// [objet, x, y, z, tourné, échelle] dans le repère de la pièce (lu à l'appel : cuisine.js importe ce fichier avant d'avoir ses cotes)
const poses = (v, Z = -P / 2) => ({
  ferme:[['bidon', -.40, 0, Z + .20, .5], ['corbeille', .10, 0, Z + .24, .12], ['rouet', -W / 2 + .34, 0, .70, PI], ['corbeille', -W / 2 + .30, 0, 1.36, 1.45, .74], ['marmite', -W / 2 + .85, 1.86, -2.11, .8], ['gres', -W / 2 + .85, 1.86, -1.33, PI / 2 + .12], ['bougeoir', -W / 2 + .86, 1.86, -.98, .4, .92], ['bassine', 1.98, 1.846, Z + .19, .25]],
  ouvrier:[['pendule', 2.28, 1.846, Z + .15, 0], ['corbeille', .10, 0, Z + .24, .12]],
})[v];
// ce qui bouche la lumière à leur place, en gros : de quoi assombrir le sol et le mur derrière eux
const MASSES = { bidon:[.22, .30, .22], corbeille:[.40, .11, .28], rouet:[.16, .55, .62], marmite:[.18, .14, .18], gres:[.18, .11, .22], bougeoir:[.08, .05, .08], bassine:[.28, .08, .24], pendule:[.34, .14, .12] };
export const fantomes = v => { const t = new Tas(); for (const [k, x, y, z, r, s = 1] of poses(v)) { const [a, b, c] = MASSES[k]; t.boite(a * s, b * s, c * s, m('suie'), x, y + b * s / 2 + .01, z, [0, r, 0]); } return t.finir(false); };
let LUS; const formes = () => LUS ||= new Promise((r, j) => new GLTFLoader().parse(octets(glb), '', r, j)).then(f => { const l = {}; f.scene.updateMatrixWorld(true); f.scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld), u = g.attributes.uv, n = u.count, a = new Float32Array(n * 3).fill(1), q = new Float32Array(n * 2); for (let i = 0; i < n; i++) { q[i * 2] = u.getX(i); q[i * 2 + 1] = 1 - u.getY(i); } for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); g.setAttribute('uv', new THREE.BufferAttribute(q, 2)); g.setAttribute('aux', new THREE.BufferAttribute(a, 3)); l[o.name.replace(/[._]\d+$/, '')] = g; }); return l; });
/** Tous les objets d'une cuisine en une seule maille, déjà posés. */
export const garnir = v => formes().then(l => { const e = new THREE.Euler(), o = new THREE.Mesh(mergeGeometries(poses(v).map(([k, x, y, z, r, s = 1]) => l[k].clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e.set(0, r, 0)), new THREE.Vector3(s, s, s))))), m('objets')); o.castShadow = o.receiveShadow = true; o.layers.enable(1); o.name = 'objets_' + v; return o; });
/** Ce qu'on met dedans : les pommes de terre des deux corbeilles, et à la ferme les pelotes de laine au pied du rouet. al : le hasard de la pièce. */
export function remplir(t, v, al) {
  for (const [k, x, , z, r, s = 1] of poses(v)) if (k === 'corbeille') { const laine = s < 1, n = laine ? 5 : 19; for (let i = 0; i < n; i++) {
    const a = i * 2.4 + al(), q = Math.sqrt((i % (laine ? 5 : 11) + .3) / (laine ? 5 : 11)), e = laine || i < 11 ? 0 : 1, X = Math.cos(a) * q * .125 * s * (e ? .7 : 1) * 1.15, Y = Math.sin(a) * q * .085 * s * (e ? .7 : 1) * 1.15, c = Math.cos(r), d = Math.sin(r);
    const g = laine ? new THREE.SphereGeometry(.040 + .006 * al(), 26, 18) : new THREE.SphereGeometry(1, 16, 12); if (!laine) { const p = g.attributes.position, h = al() * 9, l = .026 + .009 * al(); for (let j = 0; j < p.count; j++) { const x0 = p.getX(j), y0 = p.getY(j), z0 = p.getZ(j), b = 1 + .07 * Math.sin(x0 * 3 + h) + .06 * Math.sin(y0 * 4 + h * 2 + z0 * 2) + .03 * Math.sin(z0 * 7 + x0 * 5 + h); p.setXYZ(j, x0 * l * 1.38 * b, y0 * l * .86 * b, z0 * l * b); } g.computeVertexNormals(); }
    t.add(g, m(laine ? 'pelote' : 'patate'), x + X * c + Y * d, (laine ? .052 : .036 + e * .040) + .008 * al(), z - X * d + Y * c, [al() * 3, al() * 6, al() * .5]); } }
}
