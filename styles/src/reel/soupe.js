// La soupe du premier soir : cinq rondins debout autour du foyer, deux gamelles pleines pour ceux qui mangent encore, deux vides au pied des autres. Qui s'assoit où est dans S.veillee ; les mains, la cuillère et les lèvres sont dans jeu/corps.js.
import * as THREE from 'three';
import { Tas } from './cuisine.js'; import { dehors } from './armee.js';
/** Les places : x, z, rayon, hauteur du rondin. Les deux premières servent aussi les autres soirs, la dernière est celle du joueur (SIEGES, jeu/lieux.js). */
export const RONDINS = [[4.93, -.45, .17, .56], [4.62, .36, .17, .56], [1.56, -1.40, .185, .52], [2.16, -2.30, .165, .58], [3.75, .30, .175, .55]];
// tôle émaillée, bord bleu nuit, éclats noirs là où elle a pris des coups ; vLp : la place sur l'objet, en mètres
const email = () => dehors('gamelle', { color:'#b7b2a2', roughness:.36, side:2 }, 'float ec=smoothstep(.735,.765,fb(vLp.xy*23.+vLp.z*27.+vAux.y*30.)),bo=smoothstep(.0705,.0740,vLp.y); hB=-.0006*ec; diffuseColor.rgb*=.82+.26*fb(vLp.xz*30.+vLp.y*9.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.036,.070),bo*.92); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.024,.022),ec*(1.-.4*bo));');
const jus = () => dehors('soupe', { color:'#6b4620', roughness:.20 }, 'hB=.0012*fb(vLp.xz*70.); diffuseColor.rgb*=.66+.72*fb(vLp.xz*55.+3.);'), navet = () => dehors('rutabaga', { color:'#b98d43', roughness:.55 }, 'diffuseColor.rgb*=.78+.4*fb(vLp.xz*90.+vLp.y*60.);');
const metal = () => dehors('couvert', { color:'#a39d90', roughness:.34, metalness:.45, side:2 }, 'diffuseColor.rgb*=.76+.42*fb(vLp.xy*60.+2.);');
/** Une gamelle vide, ajoutée au tas t, posée en (x, y, z). */
export const bol = (t, x = 0, y = 0, z = 0, r) => t.tour([[.001, 0], [.036, 0], [.038, .005], [.064, .040], [.077, .070], [.082, .074], [.080, .078], [.074, .073], [.061, .044], [.034, .011], [.001, .009]], email(), x, y, z, r, 40);
function gamelle(plein) {
  const t = bol(new Tas());
  if (plein) { t.tour([[.0675, .054], [.001, .054]], jus(), 0, 0, 0, undefined, 30); [[.022, .014, .4], [-.024, .026, 1.3], [-.006, -.036, 2.2], [.038, -.020, .9], [-.042, -.012, .2]].forEach(([x, z, a], i) => t.boite(.017 + .003 * (i % 2), .014, .015, navet(), x, .053 + .002 * (i % 3), z, [.12 * i, a, .1], .003)); }
  return t.finir();
}
/** La cuillère : le bout en 0, le manche vers +y, le creux vers +z. */
function cuillere() { const t = new Tas(); t.add(new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).rotateX(Math.PI / 2).scale(.0195, .029, .011), metal(), 0, .029, 0); t.add(new THREE.CylinderGeometry(.0062, .0036, .130, 10).scale(1, 1, .36), metal(), 0, .118, -.001); return t.finir(); }
/** L'harmonica de Paulo : un peigne de poirier entre deux capots de laiton nickelé, bombés, ouverts derrière. x : la longueur ; les lèvres sont du côté des z négatifs. */
function harmonica() {
  const t = new Tas(), nickel = dehors('nickel', { color:'#7d7a74', roughness:.30, metalness:.62, side:2 }, 'float us=fb(vLp.xz*vec2(60.,140.)),gr=smoothstep(.5,.62,sin(vLp.x*420.)*.5+.5)*smoothstep(.030,.022,abs(vLp.x))*smoothstep(.006,.003,abs(vLp.z-.001)); hB=-.00025*gr; diffuseColor.rgb*=.70+.50*us; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.17,.07),smoothstep(.60,.80,fb(vLp.xz*45.+3.))*.55);');
  const poirier = dehors('poirier', { color:'#4a2c1a', roughness:.62 }, 'diffuseColor.rgb*=.72+.5*fb(vLp.xz*vec2(40.,160.));'), creux = dehors('anches', { color:'#0d0b09', roughness:.9 }, '');
  t.boite(.100, .0066, .0262, poirier, 0, 0, 0, undefined, .0012); t.boite(.090, .0128, .0180, creux, 0, 0, .0020, undefined, .001);
  const N = 18, Z = [-.0125, -.0100, -.0060, -.0010, .0045, .0095, .0128], Y = [.0036, .0064, .0086, .0096, .0098, .0092, .0084];
  for (const s of [-1, 1]) {
    const P = [], U = [], I = []; for (let i = 0; i <= N; i++) { const x = -.0490 + .098 * i / N, b = Math.min(1, (.0490 - Math.abs(x)) / .0050), e = .12 + .88 * Math.sqrt(b * (2 - b)); Z.forEach((z, j) => { P.push(x, s * (.0034 + (Y[j] - .0034) * e), z); U.push(x, z); }); }
    const m = Z.length; for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; I.push(...(s > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); t.add(g, nickel);
  }
  return t.finir();
}
/** S.gamelles[rang] : { g, cu } pour ceux qui mangent (1 et 3), puis pour les joueurs (4 et 5, menées par jeu/siege.js). montre(vrai) : la vaisselle du soir paraît ou disparaît. */
export function soupe(S, F, haut) {
  { const h = harmonica(); h.visible = false; S.sc.add(h); S.harmonica = () => h; } /* prêt au chargement, comme le reste */ const l = []; S.gamelles = [null, null, null, null]; S.gamelles.vides = [];
  for (const i of [1, 3, 4, 5]) { const g = gamelle(true), cu = cuillere(); S.sc.add(g, cu); S.gamelles[i] = { g, cu }; if (i < 4) l.push(g, cu); else g.visible = cu.visible = false; }
  for (const [i, u, v] of [[0, .30, .30], [2, -.30, .30]]) { const [x, z] = RONDINS[i], a = Math.atan2(F[0] - x, F[2] - z), X = x + Math.cos(a) * u + Math.sin(a) * v, Z = z - Math.sin(a) * u + Math.cos(a) * v, g = gamelle(false), cu = cuillere(); cu.position.set(.030, .018, .010); cu.rotation.set(-.20, .6, -.98); g.add(cu); g.position.set(X, haut(X, Z) - .008, Z); g.rotation.set(.07, i * 2.1, -.05); S.sc.add(g); l.push(g); S.gamelles.vides.push(g); }
  const montre = on => { for (const o of l) o.visible = on; }; montre(false); return montre;
}
