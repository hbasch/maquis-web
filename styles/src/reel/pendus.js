// Ce qui pend aux clous de l'abri : un manteau, une veste de travail et trois musettes. Le tissu est tombé tout seul contre le mur (blender/reel/pendus.py) ; il remplace les formes du premier décor, aux mêmes clous.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { octets } from '../octets.js'; import glb from '../../assets/reel/pendus.glb?inline';
import { dehors } from './armee.js'; import { abri, dansAbri, RY_ABRI } from '../jeu/lieux.js';
const MUR = 2.915;   // le devant des rondins du fond, dans le repère de l'abri
// [quoi, place le long du mur, hauteur du clou, échelle (négative : retourné), penché]
const CLOUS = [['manteau', .55, 1.62, 1, 0], ['vareuse', -1.55, 1.58, 1, 0], ['musette', -2.45, 1.36, 1, .02], ['musette', -.75, 1.40, -.94, -.05], ['musette', 1.75, 1.34, .97, .04]];
/** teinte : une autre couleur de laine que le brun du manteau et le bleu de la vareuse, « r,v,b » en lumière linéaire. */
const drap = (teinte = '') => dehors('drapPendu' + teinte, { color:'#ffffff', roughness:1, side:2 }, `vec3 lv=vLp; float fin=smoothstep(.0011,.0003,length(fwidth(lv))), bleu=step(.5,vAux.y); vec3 c=${teinte ? `vec3(${teinte})` : 'mix(vec3(.058,.046,.034),vec3(.036,.044,.056),bleu)'};
  float us=fb(lv.xy*vec2(6.,3.)+lv.z*7.), tr=vn(lv.xy*vec2(1100.,900.)+lv.z*800.); hB=.0008*fb(lv.xy*60.+lv.z*52.)+.00016*fin*tr; c*=(.70+.62*us)*mix(1.,.80+.40*tr,fin); c=mix(c,vec3(dot(c,vec3(.34)))*1.5,.34*smoothstep(.52,.78,us)*mix(.5,1.,bleu)); c*=mix(1.,1.12,step(.25,vAux.z)); diffuseColor.rgb=mix(c,vec3(.030,.023,.017),step(.75,vAux.z));`);
const toile = () => dehors('toilePendue', { color:'#ffffff', roughness:1, side:2 }, `vec3 lv=vLp; float fin=smoothstep(.0011,.0003,length(fwidth(lv))), tr=vn(lv.xy*vec2(720.,240.)+lv.z*420.)*.5+vn(lv.xy*vec2(230.,760.)+lv.z*380.)*.5, sa=fb(lv.xy*9.+lv.z*8.); hB=.0006*fb(lv.xy*70.+lv.z*60.)+.00022*fin*tr;
  vec3 c=vec3(.150,.128,.088)*mix(1.,.72+.56*tr,fin)*(.74+.5*fb(lv.xy*5.+lv.z*6.)); c=mix(c,vec3(.070,.056,.040),smoothstep(.50,.78,sa)*.55); c=mix(c,c*vec3(.60,.48,.36),step(.25,vAux.z)*step(vAux.z,.75)*.35); diffuseColor.rgb=mix(c,vec3(.10,.075,.05),step(.75,vAux.z));`);
let F; const formes = () => F ||= new Promise((r, j) => new GLTFLoader().parse(octets(glb), '', r, j)).then(f => { const l = {}; f.scene.traverse(o => { if (o.isMesh) l[o.name.replace(/_\d+$/, '')] = o.geometry; }); return l; });
/** Une musette seule, à poser où l'on veut : le haut vers y, le devant vers z, le dos en z = 0. */
export const musette = () => formes().then(({ musette:g }) => { const n = g.attributes.position.count, c = g.attributes.color, a = new Float32Array(n * 3), q = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) a.set([c.getX(i), .2, c.getZ(i)], i * 3); q.setIndex(g.index); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setAttribute('aux', new THREE.BufferAttribute(a, 3)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); const o = new THREE.Mesh(q, toile()); o.castShadow = o.receiveShadow = true; return o; });
/** Une forme prête à poser : ses couleurs de points passent dans « aux » (x creux, y ton, z sorte), ses places en mètres ; retournée si s est négatif. */
const habit = (g0, ton, s = 1) => { const g = g0.clone(), n = g.attributes.position.count, c = g.attributes.color, P = g.attributes.position, a = new Float32Array(n * 3), d = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.set([c.getX(i), ton, c.getZ(i)], i * 3); d.set([P.getX(i), P.getY(i), P.getZ(i)], i * 3); } for (const q of Object.keys(g.attributes)) g.deleteAttribute(q);
  g.setAttribute('position', new THREE.BufferAttribute(d, 3)); g.setAttribute('aux', new THREE.BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } return g; };
/** Un manteau ou une vareuse à un clou : le clou en (0, 0, 0), le mur derrière z = 0. s : échelle en largeur, négative s'il est retourné. */
export const pendu = (quoi, teinte, s = 1) => formes().then(G => { const g = habit(G[quoi], quoi === 'vareuse' ? .8 : .2, s).scale(s, Math.abs(s), Math.abs(s)); g.computeVertexNormals(); const o = new THREE.Mesh(g, drap(teinte)); o.castShadow = o.receiveShadow = true; return o; });
/** haut(x, z) : la hauteur du sol. Les anciennes formes sont retirées des grands morceaux du décor (« couverture » et « linge »). */
export async function pendus(sc, haut) {
  const sol = haut(...abri(1.95, 0));
  const G = await formes(), v = new THREE.Vector3();
  sc.updateMatrixWorld(true); for (const o of sc.children) { if (!o.isMesh || !/^(couverture|linge)$/.test(o.name)) continue; const p = o.geometry.attributes.position, I = o.geometry.index ? o.geometry.index.array : Uint32Array.from({ length:p.count }, (_, i) => i), reste = [];
    for (let i = 0; i < I.length; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) { const a = I[i + k]; v.x += p.getX(a) / 3; v.y += p.getY(a) / 3; v.z += p.getZ(a) / 3; } const [a, b] = dansAbri(v.x, v.z); if (!(b > 2.45 && b < 3.2 && Math.abs(a) < 3 && v.y > sol + .55)) reste.push(I[i], I[i + 1], I[i + 2]); } o.geometry.setIndex(reste); }
  // les pierres qui tiennent les tôles s'y enfonçaient de quelques centimètres : on en voyait le dessous, du lit
  for (const o of sc.children) { if (!o.isMesh || o.name !== 'pierre') continue; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const [a, b] = dansAbri(p.getX(i), p.getZ(i)), y = sol + 2.412 - .237 * b; if (Math.abs(a) < 3.6 && b > -1 && b < 3.5 && p.getY(i) > sol + 1.2 && p.getY(i) < y) p.setY(i, y); } }
  const L = { drap:[], toile:[] }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [k, u, y, s, p] of CLOUS) { const g = habit(G[k], k === 'vareuse' ? .8 : .2, s);
    const [x, z] = abri(u, MUR), m = Math.abs(s); Q.setFromEuler(e.set(0, RY_ABRI, p, 'YXZ')); g.translate(0, k === 'musette' ? -.235 : 0, 0); g.applyMatrix4(M.compose(new THREE.Vector3(x, sol + y, z), Q, new THREE.Vector3(s, m, m))); g.computeVertexNormals(); L[k === 'musette' ? 'toile' : 'drap'].push(g); }
  const R = []; for (const [k, m] of [['drap', drap()], ['toile', toile()]]) { const o = new THREE.Mesh(mergeGeometries(L[k]), m); o.name = k === 'drap' ? 'couverture_pendue' : 'linge_pendu'; o.castShadow = o.receiveShadow = true; sc.add(o); R.push(o); } return R; }
