// Les couvercles de la cuisine, d'après la photo de la Baraque Feuilles (1943) : le noir, bombé, posé sur un billot près du fourneau ; le grand, en tôle claire, couché contre le talus.
// Ceux du décor de départ étaient deux cônes lisses : au soleil bas, le plus grand passait pour un morceau de peau.
import * as THREE from 'three';
import { Tas } from './cuisine.js';
import { dehors, cyl } from './armee.js';
import { mat } from './matieres.js';
const ANCIENS = [[5.55, -2.35], [1.55, -2.62]];
/** Ôte les deux anciens couvercles d'une maille du décor (tôle et fer). */
export function sansCouvercles(g) {
  const p = g.attributes.position, i = g.index.array, k = [], c = [0, 2]; for (let t = 0; t < i.length; t += 3) { const [x, z] = c.map(a => (p.array[i[t] * 3 + a] + p.array[i[t + 1] * 3 + a] + p.array[i[t + 2] * 3 + a]) / 3); if (!ANCIENS.some(([a, b]) => Math.hypot(x - a, z - b) < .5)) k.push(i[t], i[t + 1], i[t + 2]); }
  g.setIndex(k); return g; }
// la suie monte du bord, la main a poli le haut et l'anse ; quelques coups ont fait sauter le noir
const noir = () => dehors('couvercleNoir', { color:'#24211e', roughness:.52, metalness:.25, side:2 }, 'float r=length(vLp.xz),su=fb(vLp.xz*9.+3.),us=fb(vLp.xz*vec2(70.,24.)); hB=.0010*fb(vLp.xz*14.)+.0003*us; diffuseColor.rgb*=.55+.8*su; float ro=smoothstep(.60,.72,fb(vLp.xz*17.+9.))*smoothstep(.10,.30,r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.045,.022)*(.6+.8*us),ro*.8); gMat=mix(mix(.62,.40,smoothstep(.22,.06,r)),.9,max(ro,.7*smoothstep(.5,.75,su))*.9);', { mat:true });
// tôle étamée ternie : des plaques grises plus ou moins mates, des rayures d'usage, la rouille prise dans la gorge du bord, le noir du feu sur un côté
const etame = () => dehors('couvercleClair', { color:'#8f8d86', roughness:.5, metalness:.30, side:2 }, 'float r=length(vLp.xz),pl=vn(vLp.xz*34.),ta=fb(vLp.xz*6.+1.),ra=smoothstep(.72,.90,vn(vec2(dot(vLp.xz,vec2(.8,.6))*260.,dot(vLp.xz,vec2(-.6,.8))*9.)))+smoothstep(.80,.95,vn(vec2(dot(vLp.xz,vec2(.3,-.95))*220.,dot(vLp.xz,vec2(.95,.3))*7.))); hB=.0016*fb(vLp.xz*7.+4.)+.0002*pl-.00015*ra; diffuseColor.rgb*=mix(.62,1.08,ta)*mix(.90,1.06,pl)*(1.+.14*ra); float go=smoothstep(.030,.004,abs(r-.335))*smoothstep(.32,.62,fb(vLp.xz*21.)),ro=max(go,smoothstep(.64,.74,fb(vLp.xz*13.+6.))*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.066,.030)*(.6+.8*vn(vLp.xz*90.)),ro*.85); float su=smoothstep(.10,.42,vLp.x+.22*(fb(vLp.xz*8.)-.5)); diffuseColor.rgb*=1.-.72*su; gMat=mix(.42+.24*ta,.88,max(ro,su*.8));', { mat:true });
/** Un couvercle : le profil du bord au milieu, l'anse en jonc rivée sur deux pattes. L'extérieur regarde vers le haut. */
function couvercle(profil, m, haut) {
  const t = new Tas(), y = profil.at(-1)[1], e = .058; t.tour(profil, m, 0, 0, 0, undefined, 44);
  t.tube([[-e, y - .004, 0], [-e + .002, y + .020, 0], [-e + .016, y + haut, 0], [e - .016, y + haut, 0], [e - .002, y + .020, 0], [e, y - .004, 0]], .0050, m, 26, 8);
  for (const s of [-1, 1]) { cyl(t, [s * e, y - .006, 0], [s * e, y + .0030, 0], .0150, m, 14); for (const z of [-.009, .009]) cyl(t, [s * e, y + .0020, z], [s * e, y + .0050, z], .0032, m, 7); }
  return t.finir(); }
/** La pose d'un plateau rond de rayon R dont le bas s'enfonce dans la neige en (x, z), sans quoi il a l'air de flotter, et qui se couche vers a jusqu'à toucher la pente. */
function couche(g, x, z, a, R, sur) {
  const y = sur(x, z) - .085, d = [Math.sin(a), Math.cos(a)], touche = t => { for (let s = .5; s <= 2; s += .1) for (const w of [-.6, 0, .6]) { const l = w * Math.sqrt(Math.max(0, 1 - (s - 1) ** 2)) * R, r = s * R * Math.cos(t); if (sur(x + d[0] * r + d[1] * l, z + d[1] * r - d[0] * l) > y + s * R * Math.sin(t) + .006) return true; } return false; };
  let t = 1.25; while (t > .1 && !touche(t)) t -= .015; const M = new THREE.Matrix4(), V = (...v) => new THREE.Vector3(...v), u = V(d[0] * Math.cos(t), Math.sin(t), d[1] * Math.cos(t)), n = V(-d[0] * Math.sin(t), Math.cos(t), -d[1] * Math.sin(t));
  M.makeBasis(V().crossVectors(n, u), n, u); g.quaternion.setFromRotationMatrix(M); g.position.set(x, y, z).addScaledVector(u, R); g.rotateY(.7); return g; }
/** sur, surNov : la hauteur de la neige en février, en novembre. */
export function couvercles(sc, sur, surNov) {
  const [bx, bz, br, bh] = [3.52, -2.66, .185, .40], y = sur(bx, bz) + .31, b = new THREE.CylinderGeometry(br, br + .015, bh, 18); b.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(b.attributes.position.count * 3).fill(.8), 3));
  const billot = new THREE.Mesh(b, [mat('rondin'), mat('bout'), mat('bout')]); billot.position.set(bx, y - bh / 2, bz); billot.castShadow = billot.receiveShadow = true;
  const A = couvercle([[.300, 0], [.304, .004], [.301, .009], [.262, .017], [.246, .021], [.240, .031], [.231, .035], [.150, .056], [.075, .066], [.0005, .069]], noir(), .046); A.position.set(bx + .012, y + .001, bz - .008); A.rotation.set(.03, .5, -.045);
  const B = couvercle([[.360, .002], [.3635, .006], [.362, .011], [.355, .0135], [.345, .012], [.335, .008], [.326, .011], [.316, .018], [.215, .031], [.208, .0345], [.201, .0325], [.110, .0390], [.0005, .0415]], etame(), .044), pose = h => { couche(B, 5.40, -2.16, Math.PI + .25, .36, h); return { p:B.position.clone(), q:B.quaternion.clone() }; };
  B.userData.nov = pose(surNov); B.rotation.set(0, 0, 0); pose(sur); A.userData.sur = billot;   // en novembre le talus a fondu : le grand se couche plus bas ; le noir suit son billot
  sc.add(billot, A, B); return { billot, A, B }; }
