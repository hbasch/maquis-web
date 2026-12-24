// La charge sous la route : la pelle plantée dans la neige, le trou et la terre rejetée, la caisse de dynamite avec son fil, puis la terre fraîche qui la recouvre.
// jeu/convoi/decor.js montre l'un ou l'autre selon l'avancement. Origine de chaque objet : le milieu du trou, au ras de la neige.
import * as THREE from 'three';
import { Tas } from './cuisine.js';
import { dehors, cyl, bte, bronze } from './armee.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
let gr = 19; const al = () => (gr = (gr * 16807) % 2147483647) / 2147483647, ec = (a, b) => a + al() * (b - a), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TERRE = 'hB=.020*fb(vLp.xz*9.)+.009*vn(vLp.xz*38.+vLp.y*30.)+.004*vn(vLp.xz*110.); diffuseColor.rgb*=mix(.42,1.25,fb(vLp.xz*5.+vLp.y*9.))*(.70+.55*vn(vLp.xz*44.+vLp.y*20.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.215,.195),smoothstep(.84,.90,vn(vLp.xz*76.+3.))*.6);';
const terre = () => dehors('terreFraiche', { color:'#46382b', roughness:1 }, TERRE, { neige:0 }), fond = () => dehors('terreTrou', { color:'#46382b', roughness:1 }, TERRE + ' diffuseColor.rgb*=mix(.05,1.,smoothstep(.13,.34,length(vLp.xz)));', { neige:0 });
/** Une nappe en rond posée sur la neige (sol : sa hauteur autour du trou) : épaisseur donnée par f(r, angle), bord irrégulier qui plonge dessous. */
function nappe(R, f, sol, cx = 0, cz = 0, na = 64, nr = 20) { const P = [], U = [], I = [], b = Array.from({ length:9 }, () => ec(-1, 1)), bord = a => 1 + .10 * Math.sin(a * 2 + b[0] * 3) + .07 * Math.sin(a * 5 + b[1] * 3) + .045 * Math.sin(a * 11 + b[2] * 3);
  for (let j = 0; j <= nr; j++) for (let i = 0; i < na; i++) { const a = i / na * 2 * PI, r = j / nr * R * (1 + (bord(a) - 1) * j / nr), x = Math.cos(a) * r, z = Math.sin(a) * r; P.push(x, f(j / nr, a) + sol(cx + x, cz + z), z); U.push(Math.cos(a) * r, Math.sin(a) * r); }
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const p = j * na + i, q = j * na + (i + 1) % na; I.push(p, q, p + na, q, q + na, p + na); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
/** Des mottes : petites, écrasées, de moins en moins serrées quand on s'éloigne. */
function mottes(t, sol, n, cx, cz, r0, r1, y = 0) { for (let i = 0; i < n; i++) { const a = al() * 2 * PI, k = al(), r = r0 + (r1 - r0) * k * k, s = ec(.012, .040) * (1 - .45 * k), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const v = V(p.getX(j), p.getY(j), p.getZ(j)), q = 1 + .26 * Math.sin(v.x * 5.1 + i) * Math.cos(v.z * 4.3 + i * 2) + .16 * Math.sin(v.y * 7 + i * 3); p.setXYZ(j, v.x * q, v.y * q, v.z * q); } g.computeVertexNormals(); t.add(g.scale(s, s * .72, s * ec(.8, 1.2)), terre(), cx + Math.cos(a) * r, y + s * .35 + sol(cx + Math.cos(a) * r, cz + Math.sin(a) * r), cz + Math.sin(a) * r, [0, al() * 6, 0]); } }
/** La pelle : lame d'acier usée, manche de frêne, poignée en béquille. Le fer est en bas, à l'origine. */
export function pelle() { const u = new Tas(), f = bronze('#4a4640', .5), b = dehors('charron', { color:'#6b5a45', roughness:.86 }, 'float ve=vn(vU*vec2(3.,70.)+vAux.y*30.); hB=.0008*ve; diffuseColor.rgb*=mix(.55,1.15,ve)*mix(.78,1.1,vAux.y)*(.66+.55*fb(vLp.xy*5.+vLp.z*4.));', { neige:.25 });
  const g = new THREE.PlaneGeometry(.22, .28, 10, 8), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), k = 1 - .30 * ss(-.05, -.14, y); q.setXYZ(i, x * k, y + .14 - .035 * (1 - (x / .11) ** 2) * ss(-.04, -.14, y), .034 * (x / .11) ** 2 - .010); } g.computeVertexNormals(); f.side = 2; u.add(g, f);
  cyl(u, [0, .22, -.012], [0, .40, -.004], [.021, .017], f, 12); cyl(u, [0, .36, -.004], [0, 1.06, .012], .0165, b, 12); cyl(u, [-.062, 1.07, .012], [.062, 1.07, .012], .0155, b, 12); return u; }
function planter(x, y, z, rx, ry, rz) { const g = pelle().finir(), h = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz, 'YXZ'); h.add(g); h.name = 'pelle'; return h; }

/** sol(x, z) : la hauteur de la neige autour du trou, par rapport à son milieu. */
export function charge(sol = () => 0) {
  gr = 19; const trou = new THREE.Group(), boite = new THREE.Group(), tas = new THREE.Group(), avant = planter(.55, -.16, -.62, .10, .5, .07);
  { const t = new Tas(), b = [ec(0, 6), ec(0, 6)], bourrelet = a => .055 + .030 * Math.sin(a * 3 + b[0]) + .018 * Math.sin(a * 7 + b[1]);
    t.add(nappe(.78, (r, a) => r < .30 ? .014 : r < .50 ? .014 + bourrelet(a) * ss(.30, .50, r) : bourrelet(a) * (1 - ss(.50, .92, r)) + .014 - .040 * ss(.6, 1, r), sol), fond()); t.add(nappe(.46, (r, a) => .21 * (1 - ss(0, .95, r)) * (1 + .10 * Math.sin(a * 4)) + .010 - .040 * r, sol, .66, -.34), terre(), .66, 0, -.34); mottes(t, sol, 90, 0, 0, .40, 1.15); mottes(t, sol, 44, .66, -.34, .26, .85); trou.add(t.finir(), planter(.70, .02, -.36, .16, .9, -.10)); }
  { const t = new Tas(), b = dehors('charron', { color:'#6b5a45', roughness:.86 }, ''), papier = dehors('dynamite', { color:'#7d5238', roughness:.75 }, 'hB=.0003*fb(vLp.xz*40.); diffuseColor.rgb*=.72+.5*fb(vLp.xz*12.+vLp.y*20.);'), noir = bronze('#141414', .7);
    for (const s of [-1, 1]) { bte(t, .34, .125, .013, b, 0, .075, s * .108, [0, 0, 0], .002); bte(t, .013, .125, .203, b, s * .163, .075, 0, [0, 0, 0], .002); } bte(t, .34, .012, .21, b, 0, .016, 0, [0, 0, 0], .002); for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const z = -.080 + i * .032 + (k ? .015 : 0); if (k && i === 5) continue; cyl(t, [-.135 + ec(-.006, .006), .045 + k * .030, z], [.135, .045 + k * .030, z], .0155, papier, 12); }
    t.tube([[.02, .10, .0], [.05, .135, .02], [.12, .145, .05], [.19, .135, .09], [.25, .05, .16], [.42, .015, .22]], .0045, noir, 26, 6); t.tube([[.02, .10, .0], [.04, .125, -.02], [.11, .15, .03], [.19, .142, .08], [.26, .05, .17], [.42, .012, .24]], .0045, noir, 26, 6); boite.add(t.finir()); }
  { const t = new Tas(), b = [ec(0, 6), ec(0, 6)]; t.add(nappe(.82, (r, a) => .115 * (1 - ss(0, .95, r)) * (1 + .14 * Math.sin(a * 3 + b[0]) + .09 * Math.sin(a * 6 + b[1])) + .012 * Math.sin(r * 21 + a * 5) * (1 - r) + .012 - .042 * ss(.45, 1, r), sol), terre()); mottes(t, sol, 120, 0, 0, .34, 1.20); mottes(t, sol, 22, 0, 0, .0, .42, .085); tas.add(t.finir()); }
  return { trou, boite, tas, avant }; }
/** Le repère du poseur : un chiffon rouge noué à un piquet de noisetier. Origine au pied. */
export function fanion() {
  gr = 5; const t = new Tas(), b = dehors('noisetier', { color:'#5a4a3a', roughness:.9 }, 'hB=.0008*vn(vLp.xy*60.); diffuseColor.rgb*=.7+.6*fb(vLp.xy*9.+vLp.z*5.);', { neige:.2 }), r = dehors('chiffon', { color:'#8c2a22', roughness:.95, side:2 }, 'hB=.0004*sin(vU.x*900.)*sin(vU.y*900.); diffuseColor.rgb*=.72+.5*fb(vU*7.);');
  t.tube([[0, -.15, 0], [.012, .35, .006], [-.006, .78, -.004], [.010, 1.12, .004]], .0125, b, 18, 8);
  const g = new THREE.PlaneGeometry(1, 1, 18, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = .5 - p.getY(i), l = .27 * u; p.setXYZ(i, .012 + l * (.90 - .25 * v) , 1.05 - v * .19 * (1 - .15 * u) - .16 * u * u - .02 * Math.sin(u * 5), .030 * Math.sin(u * 9 + v * 3) * u + .014 * Math.sin(v * 8 + u * 4) * (.3 + u)); } g.computeVertexNormals(); t.add(g, r);
  for (const y of [1.04, .87]) t.add(new THREE.TorusGeometry(.017, .008, 6, 14).rotateX(PI / 2), r, .004, y, 0); return t.finir(); }
