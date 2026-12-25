// Ce qui ne doit pas tomber entre leurs mains : la chemise de carton et ses feuilles, le cahier où sont les noms, des cartes d'identité à demi
// remplies, le tout ficelé en croix. Posé sur la table du camp, porté à deux mains, brûlé au matin de l'attaque.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Tas, fil } from './cuisine.js';
import { dehors, bte } from './armee.js';
let gr = 41; const al = () => (gr = (gr * 16807) % 2147483647) / 2147483647, ec = (a, b) => a + al() * (b - a), R0 = [0, 0, 0];
// des lignes d'écriture à l'encre, sur le dessus seulement ; la tranche montre les feuilles
const feuille = () => dehors('feuille', { color:'#cfc3a6', roughness:.93 }, 'vec2 q=vLp.xz; float li=smoothstep(.0016,.0006,abs(fract(q.y/.0085)-.5)*.0085-.0008), mo=step(.34,vn(vec2(q.x*95.+vAux.y*50.,floor(q.y/.0085)*7.3))), ma=smoothstep(.135,.120,abs(q.x-.008)); diffuseColor.rgb*=(.80+.28*fb(q*9.+vAux.y*20.))*mix(.86,1.06,vAux.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.065,.16),li*mo*ma*.55*step(.5,vAux.y)); diffuseColor.rgb*=mix(1.,.80,smoothstep(.55,.8,fb(q*14.+3.)));');
const carton = () => dehors('carton', { color:'#7a5d3e', roughness:.92 }, 'hB=.0006*fb(vLp.xz*60.); diffuseColor.rgb*=.70+.5*fb(vLp.xz*10.+vLp.y*30.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.34,.24),smoothstep(.60,.8,fb(vLp.xz*24.+7.))*.35);');
const toile = () => dehors('cahier', { color:'#33302e', roughness:.8 }, 'hB=.0004*vn(vLp.xz*900.); diffuseColor.rgb*=.75+.5*fb(vLp.xz*16.);'), ficelle = () => dehors('corde', { color:'#a39d8c', roughness:.9 }, '');
/** Largeur .32 (x), profondeur .24 (z), épaisseur .055 ; le milieu à zéro. */
export function papiers() {
  const t = new Tas(), y0 = -.027, bo = (w, h, d, m, x, y, z, ry) => t.add(fil(new RoundedBoxGeometry(w, h, d, 1, Math.min(.0012, h * .4)), w, h, d), m, x, y, z, [0, ry, 0], al());
  bo(.325, .0035, .240, carton(), 0, y0, 0, 0);
  for (let i = 0; i < 11; i++) bo(.297 + ec(-.012, .008), .0024 + al() * .0014, .210 + ec(-.010, .006), feuille(), ec(-.008, .008), y0 + .0045 + i * .0033, ec(-.007, .007), ec(-.055, .055));
  bo(.325, .0032, .240, carton(), .003, y0 + .0415, .002, .03);
  bo(.170, .0085, .218, toile(), -.050, y0 + .0480, -.003, .09); bo(.070, .0010, .045, feuille(), -.054, y0 + .0528, .045, .09); // le cahier des noms, et son étiquette
  bo(.128, .0022, .086, feuille(), .092, y0 + .0445, .058, -.24); bo(.128, .0022, .086, feuille(), .098, y0 + .0470, .040, .12); // deux cartes qui dépassent
  const c = ficelle(), h = .0545, boucle = p => t.tube(p, .0019, c, 40, 5);
  boucle([[-.166, y0 - .003, .010], [-.166, y0 + h * .6, .010], [-.120, y0 + h, .010], [0, y0 + h + .001, .010], [.120, y0 + h * .9, .010], [.167, y0 + h * .55, .010], [.167, y0 - .003, .010]]);
  boucle([[-.010, y0 - .003, -.124], [-.010, y0 + h * .7, -.123], [-.010, y0 + h, -.080], [-.010, y0 + h + .001, 0], [-.010, y0 + h, .080], [-.010, y0 + h * .7, .124], [-.010, y0 - .003, .124]]);
  for (const s of [-1, 1]) boucle([[-.010, y0 + h, .010], [-.010 + s * .020, y0 + h + .010, .020], [-.010 + s * .036, y0 + h + .002, .030], [-.010 + s * .044, y0 + h - .001, .046]]);
  const g = t.finir(); g.userData.papiers = true; return g;
}
