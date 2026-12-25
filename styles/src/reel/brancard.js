// Le brancard de fortune de Léon : une toile de parachute cousue autour de deux perches, qui plie sous son poids, une couverture tombée toute seule sur ses jambes et une musette sous sa tête (blender/reel/brancard.py).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { octets } from '../octets.js'; import glb from '../../assets/reel/brancard.glb?inline';
import { dehors } from './armee.js'; import { musette } from './pendus.js';
// vU.x : la place le long de la couverture, du rabat aux pieds ; ses deux raies suivent donc les plis
const laine = () => dehors('laineBrancard', { color:'#ffffff', roughness:1, side:2 }, `vec3 lv=vLp; float fin=smoothstep(.0011,.0003,length(fwidth(lv))), tr=vn(lv.xz*vec2(900.,1050.)+lv.y*820.), us=fb(lv.xz*vec2(5.,7.)+lv.y*6.), l=(vU.x-.1)*1.456, raie=smoothstep(.030,.022,abs(l-.165))+smoothstep(.030,.022,abs(l-1.14));
  hB=.0010*fb(lv.xz*64.+lv.y*58.)+.0002*fin*tr; vec3 c=vec3(.092,.074,.051)*(.66+.68*us)*mix(1.,.78+.44*tr,fin); diffuseColor.rgb=mix(c,vec3(.215,.190,.150)*(.72+.5*us),clamp(raie,0.,1.)*.8);`);
const toile = () => dehors('toileBrancard', { color:'#ffffff', roughness:.92, side:2 }, `vec3 lv=vLp; float fin=smoothstep(.0011,.0003,length(fwidth(lv))), tr=vn(lv.xz*vec2(700.,260.)+lv.y*400.)*.5+vn(lv.xz*vec2(240.,740.)+lv.y*380.)*.5, sa=fb(lv.xz*vec2(4.,7.)+lv.y*6.+2.), co=smoothstep(.004,.0015,abs(abs(lv.z)-.238));
  hB=.0010*fb(lv.xz*vec2(46.,60.)+lv.y*50.)+.0002*fin*tr-.0012*co; vec3 c=vec3(.345,.315,.245)*mix(1.,.78+.44*tr,fin)*(.80+.34*fb(lv.xz*5.)); c=mix(c,c*vec3(.60,.52,.42),smoothstep(.46,.76,sa)*.75); diffuseColor.rgb=c*(1.-.35*co*fin);`);
let G; const formes = () => G ||= new Promise((r, j) => new GLTFLoader().parse(octets(glb), '', r, j)).then(f => { const l = {}; f.scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry, c = g.attributes.color, n = c.count, a = new Float32Array(n * 3), u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a.set([c.getX(i), .5, 0], i * 3); u.set([c.getY(i), c.getZ(i)], i * 2); } g.deleteAttribute('color'); g.setAttribute('aux', new THREE.BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); l[o.name] = g; }); return l; });
/** Pose la toile, la couverture et la musette sur g, dont x va vers la tête. */
export const brancard = g => Promise.all([formes(), musette()]).then(([l, m]) => { for (const [k, t] of [['toile', toile()], ['couverture', laine()]]) { const o = new THREE.Mesh(l[k], t); o.castShadow = o.receiveShadow = true; g.add(o); }
  m.rotation.set(-Math.PI / 2, 0, Math.PI / 2, 'YXZ'); m.position.set(.675, .004, .012); g.add(m); }); // à plat, le rabat sous la nuque
