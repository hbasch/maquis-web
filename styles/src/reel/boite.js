// La boîte de Paulo : sa pellicule, dans une boîte à cigarettes de fer, sur une planchette au fond de l'abri, à côté de sa musette.
// D'après le fonds Paul Delobeau (maquis Fort-de-France, Basses-Alpes, 1944) : il photographiait ses camarades, il gardait les négatifs dans une boîte
// à cigarettes, et ils n'ont été développés qu'après la Libération (archives04.fr). La marque du couvercle est inventée.
import * as THREE from 'three';
import { Tas } from './cuisine.js'; import { dehors } from './armee.js';
import { abri, RY_ABRI, BOITE } from '../jeu/lieux.js';
export const FER = [.122, .031, .086]; // la boîte fermée : largeur, hauteur, profondeur
const MUR = 2.915, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// la tôle peinte : un vert usé jusqu'au fer sur les arêtes, un filet et un ovale crème où l'on ne lit plus que des lignes
const fer = () => dehors('boiteFer', { color:'#ffffff', roughness:.46, metalness:.28 }, `vec3 l=vLp; vec2 q=l.xz; float us=fb(q*46.+l.y*60.), dessus=step(${(FER[1] / 2 - .0012).toFixed(4)},l.y), bo=max(abs(q.x)/${(FER[0] / 2).toFixed(4)},abs(q.y)/${(FER[2] / 2).toFixed(4)});
  float med=length(q/vec2(.038,.024)), ov=smoothstep(1.02,.99,med)*dessus, an=smoothstep(.05,.02,abs(med-.88))*dessus, fi=smoothstep(.016,.006,abs(bo-.88))*dessus*step(1.1,med);
  float lig=smoothstep(.0021,.0014,abs(abs(q.y+.001)-.0045))*step(.30,vn(vec2(q.x*620.,floor(q.y*180.)*7.+3.)))*step(abs(q.x),.022)*ov;
  vec3 c=vec3(.030,.066,.052)*(.75+.5*us), cr=vec3(.46,.38,.24)*(.72+.42*us); c=mix(c,cr,max(ov,fi)); c=mix(c,vec3(.24,.050,.032),an); c=mix(c,vec3(.045,.036,.030),lig*.85);
  float ar=max(smoothstep(.93,.995,bo),smoothstep(.0016,.0002,abs(l.y-.0035))), nu=smoothstep(.62,.80,fb(q*90.+l.y*120.+5.)*.55+ar*.52); c=mix(c,vec3(.185,.172,.155)*(.7+.6*us),nu); c=mix(c,vec3(.115,.052,.026),smoothstep(.60,.74,fb(q*70.+9.+l.y*40.))*.55*(.35+.65*nu)); hB=.00006*us; diffuseColor.rgb=c;`);
const bois = () => dehors('tablette', { color:'#ffffff', roughness:.90 }, 'vec3 l=vLp; float ve=vn(vec2(l.x*7.,(l.z+l.y)*230.))*.6+vn(vec2(l.x*19.,(l.z-l.y)*610.))*.4, us=fb(l.xz*vec2(9.,26.)+l.y*20.); hB=.00035*ve; vec3 c=mix(vec3(.150,.098,.056),vec3(.205,.172,.132),smoothstep(.40,.72,us))*mix(.60,1.16,ve); diffuseColor.rgb=c;');
const suif = () => dehors('suif', { color:'#cdbf9c', roughness:.55 }, 'hB=.0004*fb(vLp.xz*120.+vLp.y*90.); diffuseColor.rgb*=.74+.4*fb(vLp.xz*60.+vLp.y*50.);');
/** Un rectangle aux coins ronds, monté de y0 à y1, les arêtes à peine cassées. */
function pan(w, d, r, y0, y1) { const s = new THREE.Shape(), a = w / 2, b = d / 2, e = .0016; s.moveTo(-a + r, -b).lineTo(a - r, -b).absarc(a - r, -b + r, r, -Math.PI / 2, 0).lineTo(a, b - r).absarc(a - r, b - r, r, 0, Math.PI / 2).lineTo(-a + r, b).absarc(-a + r, b - r, r, Math.PI / 2, Math.PI).lineTo(-a, -b + r).absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return new THREE.ExtrudeGeometry(s, { depth:y1 - y0 - 2 * e, bevelThickness:e, bevelSize:e, bevelOffset:-e, bevelSegments:2, curveSegments:7 }).rotateX(-Math.PI / 2).translate(0, y0 + e, 0); }

/** haut(x, z) : la hauteur du sol. Rend la planchette et la boîte, cachées : elles sont là à partir de novembre (jeu/bucher.js), la boîte jusqu'à ce qu'on la prenne. */
export function boite(sc, haut) {
  const [X, Z] = abri(BOITE.u, MUR), y = haut(...abri(1.95, 0)) + BOITE.y, [w, h, d] = FER;
  const t = new Tas(), b = bois(); t.boite(.33, .021, .108, b, 0, -.0105, .052, [0, 0, .004], .004); for (const s of [-1, 1]) t.tube([[.118 * s, -.031, -.03], [.118 * s, -.029, .100]], .0085, b, 1, 7); // deux chevilles sous la planchette
  t.tour([[.0001, 0], [.0125, 0], [.0125, .024], [.0105, .029], [.0030, .031], [.0010, .033], [.0009, .040], [.0001, .040]], suif(), .125, 0, .046, [0, 0, .03], 12);
  const g = t.finir(); g.name = 'planchette'; g.position.set(X, y, Z); g.rotation.y = RY_ABRI; g.visible = false; sc.add(g);
  const f = new Tas(), m = fer(); f.add(pan(w - .0022, d - .0022, .013, -h / 2, .0032), m); f.add(pan(w, d, .014, .0038, h / 2), m); for (const s of [-1, 1]) f.tube([[.030 * s - .010, .0036, -d / 2 - .0008], [.030 * s + .010, .0036, -d / 2 - .0008]], .0019, m, 1, 6); // le fond, le couvercle, les deux charnières
  const o = f.finir(); o.name = 'boite'; o.visible = false; g.updateMatrixWorld(true); const p = g.localToWorld(V(-.028, h / 2 + .0004, .052)), q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), RY_ABRI + .16); o.position.copy(p); o.quaternion.copy(q); sc.add(o);
  return { g, o, repos:{ p, q } };
}
