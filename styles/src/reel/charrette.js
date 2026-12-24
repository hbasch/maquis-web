// La charrette à bras du convoi : deux grandes roues à douze rais cerclées de fer, un plancher à ridelles basses, deux brancards réunis
// par une barre que l'homme pousse des mains, et des fagots ficelés, un peu de neige dessus. L'avant regarde les x croissants, l'essieu est à x = 0.
import * as THREE from 'three';
import { Tas } from './cuisine.js';
import { dehors, cyl, bte, bronze } from './armee.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
let gr = 11; const al = () => (gr = (gr * 16807) % 2147483647) / 2147483647, ec = (a, b) => a + al() * (b - a);
export const RAYON = .56, BARRE = [1.93, .985]; // rayon des roues ; la barre où sont les mains : devant l'essieu, au-dessus du sol
const bois = () => dehors('charron', { color:'#6b5a45', roughness:.86 }, 'float ve=vn(vU*vec2(3.,70.)+vAux.y*30.); hB=.0008*ve; diffuseColor.rgb*=mix(.55,1.15,ve)*mix(.78,1.1,vAux.y)*(.66+.55*fb(vLp.xy*5.+vLp.z*4.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.14,.12),smoothstep(.58,.78,fb(vLp.xy*9.+vLp.z*7.+2.))*.55);', { neige:.25 });
const brins = () => dehors('fagot', { color:'#54453a', roughness:.95 }, 'float ve=vn(vU*vec2(4.,22.)+vAux.y*50.); hB=.0008*ve; diffuseColor.rgb*=mix(.45,1.35,vAux.y)*(.75+.4*ve); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.25,.19),smoothstep(.6,.8,vAux.y)*.45);', { neige:.16 });
const laine = () => dehors('vesteJetee', { color:'#2f3138', roughness:.97, side:2 }, 'hB=.010*pl(vLp.xz*6.+2.)+.0006*sin(vLp.x*1500.)*sin(vLp.z*1500.); diffuseColor.rgb*=(.7+.5*fb(vLp.xz*5.))*(.9+.2*vn(vLp.xz*200.));', { neige:.10 });

function roue() {
  const t = new Tas(), b = bois(), f = bronze('#3b3733', .7), r = RAYON, L = (p, m, n) => t.add(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n).rotateX(PI / 2), m);
  L([[r - .070, -.026], [r - .012, -.030], [r - .012, .030], [r - .070, .026], [r - .070, -.026]], b, 56); L([[r - .012, -.031], [r, -.029], [r, .029], [r - .012, .031]], f, 64); // la jante, puis le cercle de fer
  L([[.0001, -.120], [.040, -.120], [.052, -.105], [.056, -.06], [.078, -.035], [.082, .035], [.060, .062], [.052, .115], [.040, .130], [.0001, .130]], b, 22); for (const z of [-.090, .098]) L([[.0565, z - .010], [.0590, z - .010], [.0590, z + .010], [.0565, z + .010]], f, 24); L([[.0001, .128], [.022, .132], [.022, .150], [.0001, .152]], f, 14);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, c = Math.cos(a), s = Math.sin(a), z = i % 2 ? .010 : -.010; cyl(t, [c * .075, s * .075, z], [c * (r - .065), s * (r - .065), 0], [.0200, .0145], b, 8); }
  return t.finir(); }
/** Un fagot : des branches de toutes les tailles, serrées par deux liens. */
function fagot(t, x0, y0, z0, l, ry) {
  const m = brins(), M4 = new THREE.Matrix4().compose(V(x0, y0, z0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(1, 1, 1)), u = new Tas(), n = 24;
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = .135 * Math.sqrt((i + .5) / n), L_ = l * ec(.72, 1.1), dx = ec(-.09, .09), e = ec(.006, .0135), k = ec(1.15, 1.75), w = ec(-.3, .3), P = [-1, -.42, 0, .42, 1].map(q => { const g = Math.abs(q) > .9 ? k : 1; return [dx + q * L_ / 2, Math.cos(a + w * q) * r * g + ec(-.012, .012), Math.sin(a + w * q) * r * g + ec(-.012, .012)]; }); u.tube(P, e, m, 7, 5); if (i % 3 === 0) { const q = P[al() > .5 ? 4 : 0], s = Math.sign(q[0]); u.tube([[q[0] - s * .22, q[1] * .8, q[2] * .8], [q[0] - s * .08, q[1] * 1.3 + ec(-.03, .05), q[2] * 1.4], [q[0] + s * ec(.02, .10), q[1] * 1.7 + ec(-.05, .09), q[2] * 1.9]], e * .5, m, 5, 4); } }
  const co = dehors('corde', { color:'#a39d8c', roughness:.9 }, ''); for (const x of [-l * .23, l * .22]) for (const d of [-.006, .006]) u.add(new THREE.TorusGeometry(.143, .0055, 5, 26).rotateY(PI / 2), co, x + d, 0, 0);
  for (const [mat, L_] of u.l) for (const g of L_) { g.applyMatrix4(M4); if (!t.l.has(mat)) t.l.set(mat, []); t.l.get(mat).push(g); } }

/** Sa veste, jetée sur les fagots : pousser donne chaud. */
function veste(t, x0, y0) {
  const g = new THREE.PlaneGeometry(.56, .96, 26, 44).rotateX(-PI / 2), p = g.attributes.position, h = (x, z) => y0 + .612 - .36 * Math.pow(Math.min(1, Math.max(0, Math.abs(z) - .10) / .38), 1.5) + .016 * Math.sin(x * 21 + z * 9) + .014 * Math.sin(z * 17 - x * 6);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), X = x0 + x * (1 + .10 * Math.sin(z * 7 + 1)) + .05 * z, Z = z * (1 + .06 * Math.sin(x * 9)); p.setXYZ(i, X, h(x, z), Z); } g.computeVertexNormals(); t.add(g, laine());
  for (const [s, a] of [[1, .10], [-1, -.06]]) { const m = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.16, .16], [.27, .27], [.33 + a, .40], [.30 + a, .52]].map(([x, z]) => V(x0 + x, h(x, z) + .012 - (z > .45 ? .06 : 0), z * s))), 18, .056, 10); t.add(m, laine()); } }

export function charrette() {
  gr = 11; const g = new THREE.Group(), t = new Tas(), b = bois(), f = bronze('#3b3733', .7), y0 = .70, R = [];
  // l'essieu, les brancards d'une pièce avec le châssis, et la barre au bout
  cyl(t, [0, RAYON, -.56], [0, RAYON, .56], .021, f, 12); bte(t, .10, .085, .84, b, 0, RAYON + .055, 0, [0, 0, 0], .008);
  for (const s of [-1, 1]) { const z = s * .37; t.tube([[-1.02, y0, z], [-.2, y0, z], [.62, y0, z], [1.25, y0 + .10, z], [BARRE[0] + .02, BARRE[1] - .015, z]], .030, b, 40, 9); for (const x of [-.86, -.30, .28, .70]) cyl(t, [x, y0 + .02, z + s * .045], [x + .01, y0 + .30, z + s * .075], .014, b, 7); t.tube([[-1.0, y0 + .29, z + s * .072], [0, y0 + .305, z + s * .078], [.80, y0 + .29, z + s * .072]], .018, b, 20, 7); }
  cyl(t, [BARRE[0], BARRE[1], -.41], [BARRE[0], BARRE[1], .41], .021, b, 12); for (const x of [-.92, -.45, .05, .52]) bte(t, .055, .040, .74, b, x, y0 - .005, 0, [0, 0, 0], .005);
  for (let i = 0; i < 7; i++) bte(t, 1.72 + ec(-.03, .03), .019, .104, b, -.13 + ec(-.012, .012), y0 + .034, -.333 + i * .111, [0, 0, 0], .003); cyl(t, [.98, y0 + .03, .30], [1.02, .10, .33], .017, b, 8); // la béquille, qui pend
  // trois fagots en bas, deux dessus, tenus par une corde
  for (let i = 0; i < 3; i++) fagot(t, -.12 + ec(-.05, .05), y0 + .195, -.255 + i * .255, 1.30, ec(-.05, .05)); for (let i = 0; i < 2; i++) fagot(t, -.10 + ec(-.06, .06), y0 + .415, -.125 + i * .25, 1.22, ec(-.07, .07));
  const co = dehors('corde', { color:'#a39d8c', roughness:.9 }, ''); for (const x of [-.55, .35]) t.tube([[x, y0 + .29, -.445], [x + .01, y0 + .47, -.33], [x + .02, y0 + .585, -.12], [x, y0 + .575, .12], [x - .01, y0 + .46, .34], [x, y0 + .29, .445]], .0075, co, 28, 6);
  veste(t, .02, y0); g.add(t.finir()); for (const s of [-1, 1]) { const r = roue(); if (s < 0) r.rotation.y = PI; const w = new THREE.Group(); w.position.set(0, RAYON, s * .505); w.add(r); g.add(w); R.push(w); }
  g.userData.roues = R; return g; }
