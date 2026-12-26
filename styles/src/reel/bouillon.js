// La soupe du chaudron : un bouillon trouble de rutabagas, de pommes de terre et de poireaux, ses yeux de gras, son écume au bord.
// Celle du décor de départ était un disque de couleur. Le bâton de Baptiste l'entraîne, puis elle ralentit quand il lâche la marmite.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { dehors } from './armee.js';
const R = .359, Y = .470, V = (...v) => new THREE.Vector3(...v);
let graine = 5; const al = () => (graine = graine * 16807 % 2147483647) / 2147483647;
/** Ôte l'ancien disque de la maille « brun » du décor. x, z : l'axe du chaudron. */
export function sansSoupe(g, x, z) {
  const p = g.attributes.position.array, i = g.index.array, k = [], dedans = a => Math.hypot(p[a * 3] - x, p[a * 3 + 2] - z) < .40 && p[a * 3 + 1] > .44 && p[a * 3 + 1] < .50;
  for (let t = 0; t < i.length; t += 3) if (!(dedans(i[t]) && dedans(i[t + 1]) && dedans(i[t + 2]))) k.push(i[t], i[t + 1], i[t + 2]);
  g.setIndex(k); return g; }
// vAux.x : le creux au bord des morceaux ; les yeux de gras sont des ronds d'or bordés de sombre, l'écume grise se range contre la paroi. La flamme est sous la marmite : elle n'éclaire pas ce qui est dedans
const jus = () => dehors('bouillon', { color:'#ffffff', roughness:.14 }, `gFoy=.15; vec2 q=vLp.xz; float r=length(q), tr=fb(q*8.+3.), fi=vn(q*120.), oe=0., bo=0.;
 for(int k=0;k<2;k++){ float s=k==0?17.:41.; vec2 g=floor(q*s), f=q*s-g-.5; float h=h21(g+float(k)*17.), d=length(f-(vec2(h21(g+3.7),h21(g.yx+9.1))-.5)*.5)-.06-.30*h*h, a=smoothstep(.45,.75,h)*smoothstep(.62,.40,fb(q*5.+float(k)*9.)); oe=max(oe,a*smoothstep(.07,-.07,d)); bo=max(bo,a*smoothstep(.13,.0,abs(d))); }
 vec3 c=mix(vec3(.085,.050,.018),vec3(.205,.135,.050),smoothstep(.28,.70,tr)); c*=1.-.30*bo; c+=vec3(.050,.028,.003)*oe; c=mix(c,vec3(.13,.15,.040),smoothstep(.83,.91,vn(q*95.+7.))*.6);
 float ec=smoothstep(.318,.352,r+.05*(fb(q*11.+5.)-.5))+.55*smoothstep(.95,.60,vAux.x)*smoothstep(.40,.62,fb(q*26.+1.)); ec=min(1.,ec)*(.55+.45*smoothstep(.25,.6,vn(q*210.))); c=mix(c,vec3(.31,.235,.130)*(.62+.6*fi),ec*.80);
 hB=.0011*vn(q*22.+vec2(uT*.35,-uT*.21))+.0008*ec*fi; diffuseColor.rgb=c*mix(.62,1.,vAux.x); gMat=mix(.17,.75,ec);`, { mat:true, mate:['.75','.70'] });
// vAux.y : ce que c'est (pomme de terre, rutabaga, poireau). Mouillés, plus sombres au ras du bouillon
const legume = () => dehors('legumes', { color:'#ffffff', roughness:.38 }, `gFoy=.15; float k=vAux.y, n=fb(vLp.xz*40.+vLp.y*31.), v=vn(vLp.xz*210.+vLp.y*170.);
 vec3 c=k<.34?mix(vec3(.38,.255,.080),vec3(.58,.43,.165),n):k<.67?mix(vec3(.30,.135,.022),vec3(.50,.255,.050),n):mix(vec3(.150,.165,.028),vec3(.42,.39,.155),smoothstep(.35,.65,fb(vec2(vLp.x*90.,vLp.z*22.)))); hB=.0007*n+.0002*v; diffuseColor.rgb=c*(.82+.30*v)*mix(.40,1.,smoothstep(-.001,.010,vLp.y));`);
/** L'eau d'un seau en février : noire, avec une peau de glace qui tient encore aux douves et que l'anse a cassée au milieu. En novembre, rien que l'eau. */
export const eauFroide = () => dehors('eauSeau', { color:'#ffffff', roughness:.06 }, `vec2 q=vLp.xz; float r=length(q), n=fb(q*15.+2.), a=fb(q*9.+5.)+.42*smoothstep(.035,.150,r)-.12, gl=(1.-uM)*smoothstep(.475,.490,a), bo=gl*smoothstep(.545,.480,a), ai=vn(vec2(dot(q,vec2(.8,.6))*30.,dot(q,vec2(-.6,.8))*260.));
 vec3 c=mix(vec3(.019,.020,.016),vec3(.085,.098,.102)*(.6+.8*n),gl); c=mix(c,vec3(.36,.39,.41),max(bo*.55,gl*.30*smoothstep(.62,.85,ai))); hB=.0009*gl+.0003*gl*ai; diffuseColor.rgb=c; gMat=mix(.05,.34,gl);`, { mat:true });
/** Un morceau taillé au couteau : une boule que des plans coupent, aux arêtes un peu rondes d'avoir cuit. */
function morceau(l, h, p, coupes) {
  const g = mergeVertices((() => { const s = new THREE.IcosahedronGeometry(1, 2); s.deleteAttribute('normal'); s.deleteAttribute('uv'); return s; })(), 1e-4), a = g.attributes.position, v = V();
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); let s = 1; for (const [n, d] of coupes) s += Math.max(0, n.dot(v) / d) ** 9; v.multiplyScalar(s ** (-1 / 9)); a.setXYZ(i, v.x * l, v.y * h, v.z * p); }
  g.computeVertexNormals(); return g; }
const SORTES = [ // demi-tailles en mètres, puis où passe le couteau
  () => { const l = .024 + .008 * al(); return { t:.12, g:morceau(l, l * .85, l * 1.15, [[V(.1, 1, .1).normalize(), .45], [V(.95, .1, .3).normalize(), .55], [V(-.4, -.2, .9).normalize(), .7]]), r:l, h:.30 }; },
  () => { const l = .021 + .005 * al(), c = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)].map(n => [n, .62]); return { t:.5, g:morceau(l * 1.3, l * 1.15, l * 1.2, c), r:l, h:.25 }; },
  () => { const l = .017 + .004 * al(); return { t:.85, g:morceau(l * 1.9, l * .8, l, [[V(1, 0, 0), .62], [V(-1, 0, 0), .62]]), r:l * 1.3, h:.10 }; }];
/** Pose la soupe dans le chaudron dont l'axe est en (x, z). Rend { tourne(dt, remue) }. */
export function bouillon(sc, x, z) {
  const G = new THREE.Group(), L = [], P = []; G.position.set(x, Y, z); G.name = 'bouillon';
  for (let k = 0, e = 0; k < 24 && e < 600; e++) { // au milieu passe le bâton : les morceaux tournent autour
    const s = SORTES[[0, 1, 0, 2, 1, 0, 2][k % 7]](), r = .150 + (R - .185) * Math.sqrt(al()), a = al() * 6.2832, c = [Math.cos(a) * r, Math.sin(a) * r]; if (P.some(p => Math.hypot(p[0] - c[0], p[1] - c[1]) < p[2] + s.r + .004)) continue;
    P.push([...c, s.r]); k++; const n = s.g.attributes.position.count, u = new Float32Array(n * 3); for (let i = 0; i < n; i++) { u[i * 3] = 1; u[i * 3 + 1] = s.t; } s.g.setAttribute('aux', new THREE.BufferAttribute(u, 3));
    s.g.applyMatrix4(new THREE.Matrix4().compose(V(c[0], -s.r * s.h, c[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler((al() - .5) * .7, al() * 6.3, (al() - .5) * .7)), V(1, 1, 1))); L.push(s.g); }
  const NA = 56, C = [0, .03, .06, .09, .12, .145, .17, .195, .22, .245, .27, .295, .32, .340, .352, R], p = [], u = [], ix = [];
  C.forEach((r, j) => { for (let i = 0; i < NA; i++) { const a = i / NA * 6.2832, X = Math.cos(a) * r, Z = Math.sin(a) * r; p.push(X, .0045 * Math.max(0, (r - .345) / (R - .345)) ** 2, Z); let o = 1; for (const q of P) o = Math.min(o, THREE.MathUtils.smoothstep(Math.hypot(q[0] - X, q[1] - Z) - q[2] * .8, -.004, .018)); u.push(o, 0, 0); if (j) { const b = (j - 1) * NA + i, c = (j - 1) * NA + (i + 1) % NA; ix.push(b, c, b + NA, c, c + NA, b + NA); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(u, 3)); g.setIndex(ix); g.computeVertexNormals();
  for (const [geo, m] of [[g, jus()], [mergeGeometries(L), legume()]]) { const o = new THREE.Mesh(geo, m); o.receiveShadow = true; G.add(o); }
  sc.add(G); let w = 0; return { g:G, tourne(dt, remue) { w += ((remue ? .42 : .02) - w) * Math.min(1, dt * (remue ? 1.2 : .35)); G.rotation.y -= w * dt; } }; }
