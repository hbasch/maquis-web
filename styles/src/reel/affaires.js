// Ce que la mère laisse prendre, vu de près quand on se penche dessus : le chandail plié, les souliers de rechange, le couteau du père et la photo de famille.
// Formes du chandail et du soulier : blender/reel/affaires.py ; les deux portraits : blender/reel/portrait.py. Chacun se pose avec les repères de cuisine.js (l'origine là où la main vient le prendre, jeu/musette.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { octets } from '../octets.js'; import glb from '../../assets/reel/affaires.glb?inline';
import ferme from '../../assets/reel/photo_ferme.webp?inline'; import ouvrier from '../../assets/reel/photo_ouvrier.webp?inline';
import { dehors } from './armee.js'; import { peau } from './peau.js'; import { P, tex } from './matieres.js';
const PI = Math.PI, borne = (v, a, b) => Math.min(b, Math.max(a, v)), lis = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// ---------- matières
// une grosse maille tricotée à la main : des mètres de tricot en uv, qui suivent les plis ; vAux.z > 0 : les côtes. De loin la maille s'efface au lieu de papillonner. raies : une autre laine, un rang sur six
const maille = (nom, c, raies = '') => dehors('maille' + nom, { color:c, roughness:1 }, `vec2 tu=vU; float lo=length(fwidth(tu)), cote=step(.25,vAux.z), vis=smoothstep(.0022,.0007,lo), fin=smoothstep(.0010,.0003,lo), rg=floor(tu.y*200.+.5); vec2 q=tu*vec2(230.,200.); q.y+=abs(fract(q.x)-.5)*1.1;
  float ma=abs(sin(3.1416*q.x))*(.55+.45*abs(sin(3.1416*q.y))), ct=abs(sin(tu.x*820.)); ma=mix(ma,ct*(.70+.20*abs(sin(3.1416*q.y))),cote); ${raies}
  hB=mix(.0015,.0010,cote)*ma*vis+.0014*fb(vLp.xz*24.+vLp.y*19.)+.00022*fin*vn(vec2(q.x*9.,q.y*5.)); diffuseColor.rgb*=mix(.92,.56+.62*ma,vis)*mix(1.,.72+.4*ct,cote*(1.-vis)*smoothstep(.0035,.0014,lo));
  diffuseColor.rgb*=.92+.16*vn(vec2(tu.y*200.,tu.x*4.)); diffuseColor.rgb*=mix(.26,1.08,vAux.x)*(.80+.36*fb(vLp.xz*13.+vLp.y*11.));`);
const doublure = () => dehors('doublure', { color:'#6a5238', roughness:.95, side:2 }, 'hB=.0005*fb(vLp.xz*90.+vLp.y*70.); diffuseColor.rgb*=vAux.x*vAux.x*(.6+.7*fb(vLp.xz*34.+vLp.y*28.));');
const lame = () => dehors('lame', { color:'#8f8b82', roughness:.36, metalness:.45 }, 'float us=fb(vLp.xz*vec2(60.,150.)), ra=vn(vec2(vLp.x*40.,vLp.z*2600.)); hB=.00002*ra; diffuseColor.rgb*=.62+.55*us+.14*ra; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.115,.10),smoothstep(.55,.80,fb(vLp.xz*vec2(90.,120.)+4.))*.55); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.61,.58),smoothstep(.86,.97,vU.y)*.7); diffuseColor.rgb*=1.-.75*(1.-smoothstep(.0,.0012,abs(vU.y-.20)*.018))*step(.18,vU.x)*step(vU.x,.42);'); // taches d'un acier qui n'est pas inoxydable, fil affûté plus clair, le creux pour l'ongle
const hetre = () => dehors('hetre', { color:'#8a5a30', roughness:.52 }, 'float f=vn(vec2(vLp.x*26.,vLp.z*420.+vLp.y*300.)), po=fb(vec2(vLp.x*34.,vLp.z*60.+vLp.y*50.)); hB=.00012*f+.0004*smoothstep(.62,.70,po); diffuseColor.rgb*=(.70+.42*f)*(.78+.42*po); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.045,.026),smoothstep(.56,.74,fb(vLp.xz*vec2(28.,46.)+vLp.y*40.+3.))*.5); diffuseColor.rgb*=mix(.55,1.,vAux.x);');
const virole = () => dehors('virole', { color:'#9a9488', roughness:.40, metalness:.45 }, 'float us=fb(vLp.xz*140.+vLp.y*120.); hB=.00003*vn(vLp.zy*2400.); diffuseColor.rgb*=.60+.65*us; diffuseColor.rgb*=1.-.8*step(abs(vLp.z+.004),.0011)*step(vLp.y,.1);');
const cadre = () => dehors('cadrePhoto', { color:'#3a2517', roughness:.50 }, 'float l=abs(vU.y)>abs(vU.x)*1.27?vLp.x:vLp.y, tr=abs(vU.y)>abs(vU.x)*1.27?vLp.y:vLp.x, f=vn(vec2(l*22.,tr*900.)); hB=.00015*f; diffuseColor.rgb*=(.66+.50*f)*(.80+.4*fb(vLp.xy*30.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.155,.095),smoothstep(.60,.80,vAux.y)*.55);');
// ---------- formes
let F; const formes = () => F ||= new Promise((r, j) => new GLTFLoader().parse(octets(glb), '', r, j)).then(f => { const l = {}; f.scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry, c = g.attributes.color, n = c.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3); g.deleteAttribute('color'); g.setAttribute('aux', new THREE.BufferAttribute(a, 3)); l[o.name] = g; }); return l; });
// une fois lues (reel.js les attend au chargement), les formes se posent tout de suite : jeu/souliers.js s'en sert dès le premier instant
let LUES; export const affairesPretes = () => formes().then(l => LUES = l); const avec = f => LUES ? f(LUES) : formes().then(f);
const piece = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.layers.enable(1); return o; };
/** Une surface en grille : f(i, j) rend [x, y, z, u, v, ombre]. */
function nappe(ni, nj, f) { const P = [], U = [], A = [], I = []; for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const [x, y, z, u = 0, v = 0, o = 1] = f(i / ni, j / nj); P.push(x, y, z); U.push(u, v); A.push(o, .5, 0); } for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * (nj + 1) + j, b = a + nj + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aux', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
/** Le chandail, sur l'assise de la chaise, à peu près droit dessus. Dans le logement, « j'ai défait deux vieux tricots pour le faire » : la seconde laine revient en raies. */
export function chandail(v) { const g = new THREE.Group(); avec(l => { const o = piece(l.chandail, v === 'ouvrier' ? maille('Deux', '#4f4a40', 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.110,.043,.034),step(4.5,mod(rg,7.))*(1.-cote));') : maille('', '#4b5a45')); o.position.y = -.030; o.rotation.y = -2.36; g.add(o); }); return g; }
/** Les souliers, côte à côte, l'un un peu en avant. */
export function souliers() {
  const g = new THREE.Group(), Z = [[0, 0, 0], [0, 0, 0]], cuir = peau({ cuir:'#54381f', iris:'#000', poil:'#000' }, 'cuir', Z, null);
  g.userData = { semelle:true, ecart:.066, tige:.015 }; // pour jeu/souliers.js, qui n'en prend qu'un et le retourne sur un piquet
  avec(l => { for (const s of [-1, 1]) { const o = new THREE.Group(); o.add(piece(l.soulier, cuir), piece(l.doublure, doublure())); o.scale.x = s; o.position.set(s * .066, -.052, s * .012); o.rotation.y = s * .09; g.add(o); } }); return g; }
/** Le couteau de poche à virole, manche de hêtre, ouvert et posé à plat : la lame dans la virole, la queue du manche un peu relevée. */
export function couteau() {
  const y0 = -.0355, X0 = -.052, L = .108, axe = x => .0022 * Math.sin((x - X0) / L * PI * 1.1), h = t => .0098 + .0030 * Math.sin(PI * Math.min(1, t * 1.25)) ** 1.5 - .0022 * lis(.62, .80, t) + .0026 * lis(.80, .97, t); // la demi-hauteur du manche, de la virole à la queue
  const manche = nappe(30, 20, (a, b) => { const t = a > .97 ? 1 : a / .97, r = a > .97 ? .02 : 1, x = X0 - L * t - (a > .97 ? .0008 : 0) + .004 * lis(.9, 1, t) * Math.cos(b * 2 * PI), k = b * 2 * PI, c = Math.cos(k), s = Math.sin(k), H = h(t) * r * (1 - .10 * lis(.975, 1, t)); return [x, y0 + .0012 * t + H * .74 * Math.sign(s) * Math.abs(s) ** .86, axe(x) + H * Math.sign(c) * Math.abs(c) ** .92, t, b, s < -.3 ? .7 : 1]; });
  const v = nappe(6, 24, (a, b) => { const k = b * 2 * PI, r = a < .08 || a > .92 ? .0103 : .0109; return [-.0525 + .0125 * a, y0 + r * .82 * Math.sin(k), r * Math.cos(k), a, b, 1]; });
  // la lame, dite yatagan : le dos se creuse puis remonte vers la pointe, le fil fait un ventre
  const dos = t => -.0072 + .0030 * Math.sin(PI * t) - .0052 * lis(.55, 1, t) ** 1.4, fil = t => t < .80 ? .0078 + .0026 * Math.sin(PI * t / .9) : .0078 + .0026 * Math.sin(PI * .8 / .9) - (.0078 + .0026 * Math.sin(PI * .8 / .9) - dos(1)) * ((t - .80) / .20) ** 1.9, LA = .086;
  const face = s => nappe(34, 5, (a, b) => { const z = dos(a) + (fil(a) - dos(a)) * b, e = .00095 * (1 - b ** 2.2) * (1 - .55 * a) + .00006; return [-.0415 + LA * a, y0 + s * e, z, a, b, lis(0, .08, a) * .6 + .4]; }), haut = face(1), bas = face(-1); bas.setIndex([...bas.index.array].reverse()); bas.computeVertexNormals(); haut.setIndex([...haut.index.array]); haut.computeVertexNormals();
  const arete = nappe(34, 1, (a, b) => [-.0415 + LA * a, y0 + (b ? 1 : -1) * (.00095 * (1 - .55 * a) + .00006), dos(a), a, .5, 1]);
  const g = new THREE.Group(), lm = lame(); lm.side = 2; const vm = virole(); vm.side = 2; const hm = hetre(); hm.side = 2; g.add(piece(manche, hm), piece(v, vm), piece(mergeGeometries([haut, bas, arete]), lm)); g.children.forEach(o => { o.position.x = -X0 + L / 2; }); return g; // l'origine au milieu du manche : c'est par là qu'on le prend
}
/** La photo dans son cadre, debout sur le buffet : une moulure à deux gorges, le tirage sous verre, un pied derrière. */
let IM; const tirage = v => { IM ||= { ferme:tex(ferme, true, false), ouvrier:tex(ouvrier, true, false) }; const t = IM[v] || IM.ferme; return faits[v] ||= P(new THREE.MeshStandardMaterial({ map:t, roughness:.34 }), { neige:0 }); }, faits = {};
export function photo(v = 'ferme') {
  const w = .059, h = .078, prof = [[0, 0], [.0006, .0040], [.0045, .0062], [.0072, .0050], [.0098, .0078], [.0142, .0084], [.0168, .0060], [.0172, -.0070]]; // (vers le dehors, vers l'avant)
  const G = []; for (let k = 0; k < 4; k++) { const n = k % 2 ? [0, 1] : [1, 0], s = k < 2 ? 1 : -1; const a = nappe(prof.length - 1, 1, (i, j) => { const [d, z] = prof[Math.round(i * (prof.length - 1))], t = (j ? 1 : -1), x = n[0] ? s * (w + d) : t * s * (w + d), y = n[1] ? s * (h + d) : -t * s * (h + d); return [x, y, z, x, y, 1]; }).toNonIndexed(); a.computeVertexNormals(); const A = a.attributes.aux; for (let i = 0; i < A.count; i++) A.setY(i, a.attributes.position.getZ(i) > .0045 ? .9 : .2); G.push(a); }
  const g = new THREE.Group(), o = new THREE.Group(), c = cadre(); c.side = 2; const im = new THREE.Mesh(new THREE.PlaneGeometry(w * 2 + .001, h * 2 + .001), tirage(v)); im.position.z = .0008; im.receiveShadow = true; im.layers.enable(1);
  const dos = nappe(1, 1, (i, j) => [(i ? 1 : -1) * (w + .0165), (j ? 1 : -1) * (h + .0165), -.0068, i, j, .8]), pied = nappe(1, 1, (i, j) => [(i ? 1 : -1) * (j ? .012 : .020), j ? .030 : -.0835, j ? -.0075 : -.058, i, j, .8]); o.add(piece(mergeGeometries(G), c), im, piece(mergeGeometries([dos, pied]), c)); o.rotation.x = -.20; o.position.y = .0355; g.add(o); return g;
}
