// Ce qui reste sur la table du camp : le bout d'une boule de pain gris et le couteau, deux quarts d'aluminium, la cafetière émaillée qui tient la carte, quatre gamelles.
// Le décor de départ y avait un dôme lisse, des gobelets de tôle rouillée et des bols de papier ; blender/reel/table.py les ôte de camp.glb.
import * as THREE from 'three';
import { Tas, m, miche, cafetiere } from './cuisine.js';
import { dehors, cyl } from './armee.js';
import { bol } from './soupe.js';
const PI = Math.PI, SEMELLE = .0388, BIS = '#573827'; // du milieu de la miche à la planche ; la croûte d'une farine blutée à 98 %
// ---------- matières (vLp : la place sur la table, en mètres, vLp.y depuis le bois)
// l'aluminium des quarts : terni, cabossé, rayé en rond par le sable qui sert à laver ; le noir du feu en bas
const alu = () => dehors('quart', { color:'#8a8983', roughness:.46, metalness:.42, side:2 }, 'float us=fb(vLp.xz*40.+vLp.y*46.), ra=vn(vec2(vLp.y*900.,us*5.)); hB=.0011*fb(vLp.xz*21.+vLp.y*24.)+.00004*ra; diffuseColor.rgb*=.60+.62*us+.10*ra; float su=smoothstep(.052,.004,vLp.y+.030*(fb(vLp.xz*60.+vLp.y*20.)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.048,.042),su*.72); gMat=mix(.40,.85,max(su,smoothstep(.55,.75,us)*.6));', { mat:true });
// l'émail granité gris bleu des cafetières de campagne, sauté jusqu'au fer là où il a pris des coups ; la suie du foyer monte du fond
const granite = () => dehors('cafetiereCamp', { color:'#56616b', roughness:.30 }, 'vec3 p=vLp; vec2 ax=p.xz-vec2(.035,.675); vec2 q=vec2(atan(dot(ax,vec2(.515,.857)),dot(ax,vec2(.857,-.515)))*.058,p.y+length(ax)); /* la tôle déroulée : le tour, la hauteur ; la couture est cachée sous le bec */ float gr=vn(q*400.)*.6+vn(q*610.+3.)*.4, ma=fb(q*60.), bo=smoothstep(.010,.0,abs(p.y-.008))+smoothstep(.006,.0,abs(p.y-.163)), n=fb(q*27.+vAux.y*30.)+.13*bo, ec=smoothstep(.742,.756,n); hB=.0004*fb(q*19.)-.0006*ec; diffuseColor.rgb*=.70+.42*ma; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.44,.45),smoothstep(.57,.74,gr)*(.30+.45*smoothstep(.35,.65,ma))); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.030,.024,.022),vec3(.115,.050,.022),smoothstep(.762,.80,n)*.8),ec); float su=smoothstep(.115,.008,p.y+.08*(fb(q*31.+7.)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.016,.015),su*.90); gMat=max(max(su*.9,ec),.24);', { mat:true });
// le pain gris de 1943 : serré, humide, des trous inégaux (deux tailles, un par case, tirés au sort) ; uv.x : la distance à la croûte ; uv.y : 1 si la tranche est couchée
const mie = () => dehors('mieGrise', { color:'#8b7a5f', roughness:.97 }, 'vec2 q=vU.y>.5?vLp.xz:vLp.zy; float fi=smoothstep(.0020,.0006,length(fwidth(q))), t=0.; { vec2 a=q*vec2(270.,330.)+.8*vec2(vn(q*85.),vn(q*85.+9.)), c=floor(a)+.031, f=fract(a)-.5, h=vec2(textureLod(uBr,c/64.,0.).g,textureLod(uBr,(c+vec2(21.,43.))/64.,0.).g)-.5; float r=.08+.24*textureLod(uBr,(c+vec2(37.,11.))/64.,0.).g; t=max(t,smoothstep(r,r*.5,length(f-h*.5))*step(.02,r)); } { vec2 a=q*vec2(88.,121.)+.8*vec2(vn(q*85.),vn(q*85.+9.)), c=floor(a)+.031, f=fract(a)-.5, h=vec2(textureLod(uBr,c/64.,0.).g,textureLod(uBr,(c+vec2(21.,43.))/64.,0.).g)-.5; float r=.30*smoothstep(.42,1.,textureLod(uBr,(c+vec2(37.,11.))/64.,0.).g); t=max(t,smoothstep(r,r*.5,length(f-h*.5))*step(.02,r)); } t*=fi; hB=.0005*fb(q*80.)-.0014*t; diffuseColor.rgb*=(.66+.44*fb(q*26.)+.16*vn(q*210.))*(1.-.52*t); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.042,.020),smoothstep(.0060,.0014,vU.x+.0022*(vn(q*220.)-.5))*.9);');
const hetre = () => dehors('mancheCouteau', { color:'#6d4726', roughness:.58 }, 'float f=vn(vec2(vLp.x*60.+vLp.z*30.,(vLp.z-vLp.x*.4)*520.)); hB=.00012*f; diffuseColor.rgb*=(.66+.50*f)*(.72+.5*fb(vLp.xz*46.));');
const orge = () => dehors('cafeOrge', { color:'#1d120a', roughness:.16 }, 'diffuseColor.rgb*=.8+.5*fb(vLp.xz*50.);');
// ---------- formes
/** Le tour d'une coupe : l'enveloppe de points [z, y], dans l'ordre. */
function enveloppe(l) { l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const moitie = L => { const h = []; for (const p of L) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 1e-7) h.pop(); h.push(p); } h.pop(); return h; }; return [...moitie(l), ...moitie([...l].reverse())]; }
const geo = (P, U, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
/** La mie, à plat dans la coupe, tournée vers +x (s = 1) ou vers -x. */
function face(tour, x, s = 1, plat = 0) { const n = tour.length, cz = tour.reduce((a, p) => a + p[0], 0) / n, cy = tour.reduce((a, p) => a + p[1], 0) / n, S = [1, .97, .92, .80, .5, .001], P = [], U = [], I = []; for (const k of S) for (const [z, y] of tour) { P.push(x, cy + (y - cy) * k, cz + (z - cz) * k); U.push((1 - k) * Math.hypot(z - cz, y - cy), plat); }
  for (let k = 0; k < S.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n; I.push(...(s < 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); } return geo(P, U, I); }
/** Une tranche épaisse de e, debout dans le plan de la coupe. */
function tranche(t, tour, e, x, y, z, r) { const P = [], U = [], I = [], n = tour.length; for (let i = 0; i <= n; i++) { const [Z, Y] = tour[i % n]; for (const s of [-1, 1]) { P.push(s * e / 2, Y, Z); U.push(Z + s * e, .10 + Y); } if (i < n) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
  t.add(geo(P, U, I), m('croute', BIS), x, y, z, r); for (const s of [-1, 1]) t.add(face(tour, s * (e / 2 + .0004), s, 1), mie(), x, y, z, r); }
/** Ce qui reste d'une boule, coupée à x = c ; une tranche couchée devant, une autre appuyée dessus, des miettes. */
function pain() {
  const t = new Tas(), c = -.012, g = miche(54), p = g.attributes.position, l = []; for (let i = 0; i < p.count; i++) if (p.getX(i) > c) { p.setX(i, c); l.push([p.getZ(i), p.getY(i)]); }
  const tour = enveloppe(l), bas = -SEMELLE; t.add(g, m('croute', BIS)); t.add(face(tour, c + .0008), mie());
  const petite = tour.map(([z, y]) => [z * .90, y * .93]); tranche(t, petite, .015, .142, bas + .0085, .012, [0, .32, PI / 2]); tranche(t, petite.map(([z, y]) => [z * .97, y * .97]), .014, .166, bas + .0315, -.052, [.10, -.35, PI / 2 + .19]);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .02 + .0065 * i, k = .0012 + .0022 * ((i * 7) % 5) / 5; t.add(new THREE.IcosahedronGeometry(k, 0), i % 3 ? mie() : m('croute', BIS), .055 + Math.cos(a) * r, bas + k * .7, .085 + Math.sin(a) * r * .8, [i, i * 2, 0]); }
  return t.finir(); }
/** Un quart : la timbale à bord roulé, l'anse de tôle pliée et ses deux rivets. a : où regarde l'anse ; plein : ce qu'il reste de café d'orge. */
function quart(t, x, z, a, plein) {
  const q = new Tas(), M = alu(); q.tour([[.001, 0], [.0365, 0], [.0402, .0030], [.0418, .0100], [.0428, .0765], [.0447, .0785], [.0450, .0805], [.0437, .0822], [.0420, .0812], [.0408, .0110], [.0355, .0042], [.001, .0036]], M, 0, 0, 0, undefined, 34);
  const C = new THREE.CatmullRomCurve3([[.0424, .0680], [.0520, .0710], [.0655, .0655], [.0690, .0500], [.0640, .0345], [.0530, .0250], [.0420, .0235]].map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal'), N = 16, P = [], U = [], I = [];
  for (const [u, v, w, h] of [[-1, 1, 1, 1], [1, -1, -1, -1], [1, 1, 1, -1], [-1, -1, -1, 1]]) { const b = P.length / 3; for (let i = 0; i <= N; i++) { const o = C.getPointAt(i / N), T = C.getTangentAt(i / N), l = .0078 - .0016 * Math.sin(PI * i / N); for (const [k, s] of [[u, w], [v, h]]) { P.push(o.x - T.y * s * .0007, o.y + T.x * s * .0007, k * l); U.push(i / N, k); } if (i < N) { const j = b + i * 2; I.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } } }
  q.add(geo(P, U, I), M); for (const y of [.0655, .0250]) for (const s of [-.0038, .0038]) cyl(q, [.0425, y, s], [.0448, y, s], .0017, M, 7); if (plein) q.tour([[.0410, plein], [.001, plein]], orge(), 0, 0, 0, undefined, 26);
  t.fusion(q, x, 0, z, a); }
/** Le couteau, à plat : la lame usée par la pierre, le manche de hêtre. */
function couteau(t, x, z, a) {
  const q = new Tas(), s = new THREE.Shape(), M = alu(); s.moveTo(0, -.0095); s.lineTo(.088, -.0088); s.quadraticCurveTo(.122, -.0070, .134, .0030); s.quadraticCurveTo(.100, .0072, .060, .0070); s.quadraticCurveTo(.028, .0058, 0, .0088); s.closePath();
  q.add(new THREE.ExtrudeGeometry(s, { depth:.0014, bevelEnabled:false, curveSegments:10 }).rotateX(PI / 2), M, 0, .0070, 0); q.add(new THREE.CapsuleGeometry(.0100, .094, 5, 14).rotateZ(PI / 2).scale(1, .76, 1.08), hetre(), -.056, .0078, 0); cyl(q, [-.007, .0078, 0], [.003, .0078, 0], .0098, M, 16); t.fusion(q, x, 0, z, a); }
/** L'ombre que chaque chose garde à son pied, même sans soleil : un anneau sombre qui s'efface. l : [x, z, rayon en x, en z, angle, force] ; S : [part du rayon, plus loin en mètres, noirceur] */
const PIED = [[.80, 0, 0], [.94, 0, .62], [1, .004, .50], [1, .014, .24], [1, .034, .07], [1, .062, 0]], RESERVOIR = [[.05, 0, .92], [1, .012, .92], [1, .034, .86], [1, .058, .64], [1, .088, .32], [1, .128, .11], [1, .185, 0]]; // le réservoir de la lampe cache la flamme aux planches qui le touchent : un rond d'ombre, puis la lumière
function pieds(l, S = PIED) {
  const n = 28, P = [], C = [], I = []; for (const [x, z, a, b, r, f] of l) { const d = P.length / 3; for (const [k, e, o] of S) for (let i = 0; i < n; i++) { const w = i / n * 2 * PI, u = Math.cos(w) * (a * k + e), v = Math.sin(w) * (b * k + e); P.push(x + u * Math.cos(r) + v * Math.sin(r), .0009, z - u * Math.sin(r) + v * Math.cos(r)); C.push(0, 0, 0, o * f); }
    for (let k = 0; k < S.length - 1; k++) for (let i = 0; i < n; i++) { const p = d + k * n + i, q = d + k * n + (i + 1) % n; I.push(p, q, p + n, q, q + n, p + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors:true, transparent:true, depthWrite:false, side:2, fog:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 })); o.renderOrder = 1; return o; }
/** y : le dessus de la table. Rend la matière du rond d'ombre sous la lampe-tempête : reel.js le fonce quand elle éclaire. */
export function couvert(sc, y) {
  const t = new Tas(), g = new THREE.Group(); quart(t, -.12, -.20, 2.5, .034); quart(t, .085, 1.08, -.7, 0);
  { const c = new Tas(); cafetiere(c, 0, 0, 0, granite()); t.fusion(c, .035, .006, .675, -2.6, .86); }
  bol(t, -.30, 0, .25); bol(t, .31, 0, -.15); bol(t, -.29, 0, -.80); bol(t, -.288, .0135, -.803, [.03, 1.2, -.04]); couteau(t, .175, -1.375, 2.75);
  const v = t.finir(), p = pain(); p.position.set(-.10, SEMELLE, -1.27); p.rotation.y = -.45;
  g.add(v, p, pieds([[-.12, -.20, .040, .040, 0, 1], [.085, 1.08, .040, .040, 0, 1], [-.30, .25, .040, .040, 0, 1], [.31, -.15, .040, .040, 0, 1], [-.29, -.80, .040, .040, 0, 1], [-.155, -1.295, .066, .132, -.45, .95]])); const o = pieds([[.18, .18, .062, .062, 0, 1]], RESERVOIR); g.add(o); g.position.y = y; sc.add(g); return o.material;
}
