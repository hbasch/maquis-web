// La charge sous la route : la pelle plantée dans la neige, le trou et la terre rejetée, la caisse de dynamite avec son fil, puis la terre fraîche qui la recouvre.
// jeu/convoi/decor.js montre l'un ou l'autre selon l'avancement. Origine de chaque objet : le milieu du trou, au ras de la neige.
import * as THREE from 'three';
import { Tas } from './cuisine.js';
import { dehors, cyl, bte, bronze } from './armee.js'; import { nappe, rayons, motte, amas, terre, neigeJetee, montante, bruits } from './terre.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
let gr = 19; const al = () => (gr = (gr * 16807) % 2147483647) / 2147483647, ec = (a, b) => a + al() * (b - a), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** La pelle : lame d'acier usée, manche de frêne, poignée en béquille. Le fer est en bas, à l'origine. */
export function pelle() { const u = new Tas(), f = bronze('#4a4640', .5), b = dehors('charron', { color:'#6b5a45', roughness:.86 }, 'float ve=vn(vU*vec2(3.,70.)+vAux.y*30.); hB=.0008*ve; diffuseColor.rgb*=mix(.55,1.15,ve)*mix(.78,1.1,vAux.y)*(.66+.55*fb(vLp.xy*5.+vLp.z*4.));', { neige:.25 });
  const g = new THREE.PlaneGeometry(.22, .28, 10, 8), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), k = 1 - .30 * ss(-.05, -.14, y); q.setXYZ(i, x * k, y + .14 - .035 * (1 - (x / .11) ** 2) * ss(-.04, -.14, y), .034 * (x / .11) ** 2 - .010); } g.computeVertexNormals(); f.side = 2; u.add(g, f);
  cyl(u, [0, .22, -.012], [0, .40, -.004], [.021, .017], f, 12); cyl(u, [0, .36, -.004], [0, 1.06, .012], .0165, b, 12); cyl(u, [-.062, 1.07, .012], [.062, 1.07, .012], .0155, b, 12); return u; }
function planter(x, y, z, rx, ry, rz) { const g = pelle().finir(), h = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz, 'YXZ'); h.add(g); h.name = 'pelle'; return h; }

const { vn, mottes, grain } = bruits;
/** Des mottes semées autour d'un point : de moins en moins serrées quand on s'éloigne. gros : combien ont une vraie forme de rocher ; h(x, z) : la surface où elles se posent. */
function seme(n, gros, [cx, cz], [r0, r1], [t0, t1], h, serre = 2, sale = 0) { return Array.from({ length:n }, (_, i) => { const a = al() * 2 * PI, k = al(), r = r0 + (r1 - r0) * k ** serre, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, g = i < gros, t = g ? ec(t0, t1) * (1.15 - .5 * k) : ec(.007, Math.min(.022, t0)); return motte(x, h(x, z), z, t, g, al, sale); }); }
const PROF = .27, BORD = .30;   // le trou : 27 cm sous la neige, 60 cm de large, assez pour la caisse
/** sol(x, z) : la hauteur de la neige autour du trou, par rapport à son milieu. */
export function charge(sol = () => 0) {
  gr = 19; const trou = new THREE.Group(), boite = new THREE.Group(), tas = new THREE.Group(), avant = planter(.55, -.16, -.62, .10, .5, .07), b = Array.from({ length:5 }, () => ec(0, 6)), T = terre(), groupe = (nom, l) => { const g = new THREE.Group(); g.name = nom; g.add(...l); return g; };
  const bord = a => BORD * (1 + .07 * Math.sin(2 * a + b[0]) + .05 * Math.sin(5 * a + b[1]) + .03 * Math.sin(9 * a + b[2]));
  // les parois coupées au fer, nettes ; au bord, la terre relevée par la pelle ; puis des miettes, plus loin du côté du tas
  const creux = (x, z, r, a) => { const u = r / bord(a), n = vn(x * 6 + 3, z * 6), ep = 1 - ss(1.42, 3.5 + .9 * Math.cos(a + .48), u + (n - .5) * 1.1); return [-PROF * (1 - ss(.70, 1.03, u)) + (.030 + .085 * n) * ss(.94, 1.28, u) * (1 - ss(1.40, 2.5, u)) + .010 + grain(x, z) * (u < 1 ? .30 : ss(.9, 1.4, u) * .6 + .3) * ep, ep, u < 1.05 ? .22 + .78 * ss(.35, 1.05, u) : 1, .55 * (1 - ss(.5, 1.0, u))]; };
  const C = [.66, -.34], monceau = (x, z, r, a) => { const n = vn(x * 5 + 9, z * 5 + 2), X = x + C[0], Z = z + C[1], ep = (1 - ss(.36, .92, r + (n - .5) * .30)) * ss(1.0, 1.22, Math.hypot(X, Z) / bord(Math.atan2(Z, X))); /* rien au-dessus du trou */ return [.215 * (1 - ss(-.05, .50, r * (1 + .12 * Math.sin(3 * a + b[3])))) + .010 + 1.15 * grain(X, Z) * ep, ep, 1, 0]; };
  const surface = (x, z) => { const q = creux(x, z, Math.hypot(x, z), Math.atan2(z, x))[0], m = monceau(x - C[0], z - C[1], Math.hypot(x - C[0], z - C[1]), Math.atan2(z - C[1], x - C[0]))[0]; return Math.max(q, m, 0) + sol(x, z); };
  { const c = nappe({ bord, fond:rayons(0, .70, 6), mur:rayons(.74, 1, 9), dehors:rayons(.02, 1, 26, 1.35), R:1.26 }, 104, creux, sol, T), d = nappe({ dehors:rayons(0, 1, 27), R:1.02 }, 88, monceau, sol, T, C), m = amas([...seme(150, 44, C, [.05, .72], [.022, .060], surface, 1.2), ...seme(90, 14, [.1, 0], [.36, 1.30], [.020, .045], surface, 1.6)], T);
    trou.add(groupe('creux', c), groupe('deblai', [...d, m]), planter(.70, .02, -.36, .16, .9, -.10));
    // le trou s'approfondit et le tas monte à chaque pelletée, puis la terre retourne d'où elle vient (jeu/convoi/decor.js)
    const u = montante(c, sol), v = montante(d, sol), w = montante([m], (x, z, y) => y - surface(x, z) + sol(x, z)); trou.userData.regle = (k, l = k) => { u(k); v(l); w(l); }; }
  { const t = new Tas(), b = dehors('charron', { color:'#6b5a45', roughness:.86 }, ''), papier = dehors('dynamite', { color:'#7d5238', roughness:.75 }, 'hB=.0003*fb(vLp.xz*40.); diffuseColor.rgb*=.72+.5*fb(vLp.xz*12.+vLp.y*20.);'), noir = bronze('#141414', .7), f = .012 - PROF;
    for (const s of [-1, 1]) { bte(t, .34, .125, .013, b, 0, f + .075, s * .108, [0, 0, 0], .002); bte(t, .013, .125, .203, b, s * .163, f + .075, 0, [0, 0, 0], .002); } bte(t, .34, .012, .21, b, 0, f + .016, 0, [0, 0, 0], .002); for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const z = -.080 + i * .032 + (k ? .015 : 0); if (k && i === 5) continue; cyl(t, [-.135 + ec(-.006, .006), f + .045 + k * .030, z], [.135, f + .045 + k * .030, z], .0155, papier, 12); }
    // les deux fils : ils sortent des bâtons, grimpent la paroi et se couchent sur la terre remuée
    for (const e of [0, 1]) t.tube([[.02, f + .10, .0], [.05, f + .15, .02 - .03 * e], [.15, f + .19, .06], ...[.235, .285, .34, .42, .52].map((r, i) => { const w = .46 + .05 * e + .10 * i * (e ? 1 : .6), x = Math.cos(w) * r, z = Math.sin(w) * r; return [x, surface(x, z) + .008, z]; })], .0045, noir, 40, 6); boite.add(t.finir()); }
  // rebouché : trois pelletées de terre, puis de la neige jetée dessus, qui n'a pas tout caché
  const bosse = (x, z, r, a) => { const n = vn(x * 5 + 1, z * 5 + 4), ep = 1 - ss(.44, 1.02, r + (n - .5) * .36), e = (u, v, w) => Math.exp(-((x - u) ** 2 + (z - v) ** 2) / w); return [(.070 * e(.07, -.05, .06) + .052 * e(-.17, .11, .030) + .046 * e(.12, .20, .026) + .030 * Math.sin(a * 3 + b[4]) * ss(.1, .3, r) * (1 - ss(.3, .6, r))) + .010 + 1.1 * grain(x + 2, z) * ep, ep, 1, 0]; };
  const jetee = (x, z, r, a) => { const n = .62 * vn(x * 4.4 + 11, z * 4.4) + .38 * vn(x * 10, z * 10 + 5), ep = ss(.30, .56, n) * (1 - ss(.52, 1.10, r + (vn(x * 4, z * 4 + 8) - .5) * .4)); return [bosse(x, z, r, a)[0] + .004 + (.012 + 1.3 * grain(x + 9, z + 5)) * ep, ep, 1, 0]; }, dessus = (x, z) => sol(x, z) + bosse(x, z, Math.hypot(x, z), Math.atan2(z, x))[0];
  tas.add(...nappe({ dehors:rayons(0, 1, 36), R:1.16 }, 104, bosse, sol, T), amas(seme(110, 26, [0, 0], [.10, 1.20], [.020, .050], dessus, 1.3), T), groupe('jetee', [...nappe({ dehors:rayons(0, 1, 36), R:1.24 }, 104, jetee, sol, neigeJetee()), amas(seme(90, 34, [0, 0], [.05, 1.10], [.022, .065], dessus, 1.2, .5), neigeJetee())]));
  return { trou, boite, tas, avant }; }
/** Le cratère d'une charge enterrée sous la route : un cône dans la terre gelée, un bourrelet de mottes et de plaques, la terre projetée en rayons. bord(angle) : son rayon (convoi.js creuse la route du même). */
export function cratere(sol, bord, prof) {
  gr = 77; const rayon = a => ss(.34, .74, vn(a * 3.2 + 30, 2)), T = terre();
  const f = (x, z, r, a) => { const R = bord(a), u = r / R, n = vn(x * 3.1 + 20, z * 3.1), d = r - R, ep = 1 - ss(.55, 1.0 + 2.1 * rayon(a), d + (n - .5) * .8); return [-prof * (1 - Math.min(1, u) ** 2) ** 1.15 + .17 * Math.exp(-(((d - .13) / .23) ** 2)) * (.45 + .95 * n) + .035 * ep * (d > 0) + .012 + (u < 1 ? 1.5 : 1.25) * grain(x, z) * ep + (d > -.3 && d < .7 ? .05 * mottes(x + 2, z + 1, .24) : 0) * ss(-.3, 0, d) * (1 - ss(.35, .7, d)), ep, .30 + .70 * ss(.15, 1.05, u), .85 * (1 - ss(.30, 1.25, u + (n - .5) * .3))]; };
  const dessus = (x, z) => sol(x, z) + Math.max(0, f(x, z, Math.hypot(x, z), Math.atan2(z, x))[0]), g = new THREE.Group(); g.name = 'cratere';
  const c = nappe({ bord, fond:rayons(0, .45, 7), mur:rayons(.50, 1, 13), dehors:rayons(.008, 1, 44, 1.5), R:4.3 }, 168, f, sol, T), m = [amas([...seme(170, 90, [0, 0], [.92, 2.5], [.045, .20], dessus, 1.7), ...seme(260, 40, [0, 0], [1.0, 4.4], [.02, .07], dessus, 1.5)], T), amas(seme(80, 34, [0, 0], [1.15, 3.8], [.04, .13], dessus, 1.3, 1), neigeJetee())]; g.add(...c, ...m);
  // la terre s'étale à mesure qu'elle retombe (boum.js)
  const u = montante(c, sol), v = montante(m, (x, z, y) => y - dessus(x, z) + sol(x, z)); g.userData.regle = k => { u(k); v(k); }; return g; }
/** Le repère du poseur : un chiffon rouge noué à un piquet de noisetier. Origine au pied. */
export function fanion() {
  gr = 5; const t = new Tas(), b = dehors('noisetier', { color:'#5a4a3a', roughness:.9 }, 'hB=.0008*vn(vLp.xy*60.); diffuseColor.rgb*=.7+.6*fb(vLp.xy*9.+vLp.z*5.);', { neige:.2 }), r = dehors('chiffon', { color:'#8c2a22', roughness:.95, side:2 }, 'hB=.0004*tis(vU*900.); diffuseColor.rgb*=.72+.5*fb(vU*7.);');
  t.tube([[0, -.15, 0], [.012, .35, .006], [-.006, .78, -.004], [.010, 1.12, .004]], .0125, b, 18, 8);
  const g = new THREE.PlaneGeometry(1, 1, 18, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = .5 - p.getY(i), l = .27 * u; p.setXYZ(i, .012 + l * (.90 - .25 * v) , 1.05 - v * .19 * (1 - .15 * u) - .16 * u * u - .02 * Math.sin(u * 5), .030 * Math.sin(u * 9 + v * 3) * u + .014 * Math.sin(v * 8 + u * 4) * (.3 + u)); } g.computeVertexNormals(); t.add(g, r);
  for (const y of [1.04, .87]) t.add(new THREE.TorusGeometry(.017, .008, 6, 14).rotateX(PI / 2), r, .004, y, 0); return t.finir(); }
