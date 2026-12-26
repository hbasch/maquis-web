// La soie des parachutes, affalée sur la neige, puis roulée en ballot : trois coupoles qui se sont vidées et couchées toutes seules dans un calcul de tissu (blender/reel/soies.py), avec leurs fuseaux cousus et leurs suspentes coupées.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { octets } from '../octets.js'; import glb from '../../assets/reel/soies.glb?inline'; import glbBallot from '../../assets/reel/ballot.glb?inline';
import { dehors } from './armee.js'; import { jetees, aiguilles } from './lits.js';
/** Où elles s'étalent dans la clairière : les places de jeu/histoire.js et leon.js, et ETALE de histoire_vue.js. */
export const SOIES = [[7.30, 6.80], [8.26, 9.31], [1.54, 13.41]];
// uv.x : le fuseau (0 à 22, une couture à chaque nombre entier) ; uv.y : du sommet à l'ourlet. q : la même chose en mètres sur la toile, pour que les plis fins suivent le tissu et pas le sol
const toile = () => dehors('soieAffalee', { color:'#dad7ce', roughness:.70, side:2 }, `vec2 q=vec2(vU.x*.742*vU.y,vU.y*2.6); float dc=(.5-abs(fract(vU.x)-.5))*.742*vU.y,ou=(1.-vU.y)*2.6,net=smoothstep(.0042,.0014,fwidth(dc)+fwidth(ou)),co=1.-smoothstep(.009,.012,min(dc,ou));
  hB=.0040*pl(vec2(q.x*6.,q.y*1.9)+3.)+.0016*pl(vec2(q.x*17.,q.y*7.))+.0013*exp(-dc*dc*900.)*sin(q.y*88.+5.*fb(q*7.))+.0010*co;
  diffuseColor.rgb*=.90+.16*fb(q*2.4+7.); diffuseColor.rgb*=1.-.10*co; diffuseColor.rgb*=1.-.34*net*(1.-smoothstep(.0008,.0020,abs(min(dc,ou)-.0085)));`);
const corde = () => dehors('corde', { color:'#a39d8c', roughness:.9 }, '');
/** Les formes d'un fichier, par leur nom. */
async function formes(u) {
  const sc = (await new Promise((r, j) => new GLTFLoader().parse(octets(u), '', r, j))).scene, F = {}; sc.updateMatrixWorld(true);
  sc.traverse(o => { if (!o.isMesh) return; const s = o.geometry.attributes, n = s.position.count, g = new THREE.BufferGeometry(), lit = (a, k) => { const t = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) t[i * k + c] = a ? a.getComponent(i, c) : c ? 0 : 1; return new THREE.BufferAttribute(t, k); }; g.setAttribute('position', lit(s.position, 3)); g.setAttribute('normal', lit(s.normal, 3)); g.setAttribute('uv', lit(s.uv, 2)); g.setAttribute('aux', lit(s.color, 3)); g.setIndex(o.geometry.index); g.applyMatrix4(o.matrixWorld); F[o.name.replace(/_\d+$/, '')] = g; }); return F;
}
/** Le ballot (blender/reel/ballot.py), long de quatre-vingts centimètres, et deux branches jetées dessus : elles plient jusqu'à terre et laissent voir ses bouts. */
function ballot(F) {
  const g = new THREE.Group(), JET = [[-.10, .30, 1], [.13, -.12, -1]], v = jetees(2, 1311, (i, x, y, z) => { const [ox, a, s] = JET[i], c = Math.cos(a) * .86, d = Math.sin(a) * .86, X = ox + s * (z * c + x * d), Z = s * (x * c - z * d), h = .262 * Math.exp(-((Z / .27) ** 2) - (Math.max(0, Math.abs(X) - .30) / .14) ** 2); return [X, h + .012 + i * .016 + y * .7, Z, Math.max(.25, Math.min(1, .45 + .16 * i + 2.2 * h * .6 + 1.5 * y))]; });
  for (const [f, m] of [[F.ballot, toile()], [F.ficelle, corde()], [v, aiguilles()]]) { const o = new THREE.Mesh(f, m); o.castShadow = o.receiveShadow = true; o.layers.enable(1); if (f === v) o.userData.touffe = 1; g.add(o); } return g;
}
/** Charge les trois soies et les garde cachées ; S.soie(i) donne la sienne à chaque parachute, S.rouleau() ce qu'elle devient une fois roulée, sous ses branches. */
export async function soies(S) {
  const [F, roule] = await Promise.all([formes(glb), formes(glbBallot)]), garde = new THREE.Group(), R0 = ballot(roule); garde.visible = false; S.sc.add(garde); S.rouleau = () => R0.clone();
  const l = [0, 1, 2].map(i => { const g = new THREE.Group(); for (const [k, m] of [['soie', toile()], ['suspentes', corde()]]) { const o = new THREE.Mesh(F[k + i], m); o.castShadow = o.receiveShadow = true; o.layers.enable(1); g.add(o); } g.userData.drape = true; garde.add(g); return g; });
  S.soie = i => { const g = l[i % 3]; g.removeFromParent(); return g; };
  // La seconde coupole descend en dérive, penchée du côté de la clairière : droite au-dessus de son container, elle passait dans les branches du sapin voisin. pe : de combien, à la hauteur de la toile, dans son repère
  const Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), A = new THREE.Matrix4(), B = new THREE.Matrix4(), HAUT = 6.6, PIED = 1.72, DUREE = 1.9, voile = S.voile, brin = (o, r, a, b, c, d, m, h) => { o.matrixAutoUpdate = false; o.matrix.set(r, a, 0, b, 0, m, 0, h, 0, c, r, d, 0, 0, 0, 1); };
  S.voile = i => { const v = voile(), u = v.userData; u.pe = i === 1 ? new THREE.Vector3(-1.25, 0, -.45).applyAxisAngle(Y, -(900 + i)) : new THREE.Vector3(); for (const o of v.children[1].children) o.userData.appui = 0; /* la boîte de ses suspentes posait un rectangle sombre sur la neige */ const { x, z } = u.pe, H = HAUT - PIED; if (i === 1) for (const o of v.children[1].children) brin(o, 1, x / H, -x * PIED / H, z / H, -z * PIED / H, 1, 0); return v; };
  // le container a touché : la coupole continue de descendre, part de côté, se vide sur la neige, et la toile affalée prend sa place. Vrai tant qu'on la voit encore
  S.affale = (v, dt, x, z, oeil) => { const u = v.userData, t = v.children[1]; if (!u.vole || !t) return false; if ((u.fa = (u.fa || 0) + dt / DUREE) >= 1) { u.vole = false; return false; }
    const k = u.fa, e = k * k * (3 - 2 * k), f = 1 - e, bas = S.surface(x, z) - v.position.y, y = HAUT - (HAUT - .25 - bas) * k, w = Math.min(1, Math.max(.16, (y - bas + .1) / 2.9)), b = 1 + .05 * Math.sin(k * 26) * Math.min(1, k * 5), H = HAUT - PIED, L = u.pe; v.children[0].visible = false; v.rotation.x *= 1 - Math.min(1, dt * 4); v.rotation.z *= 1 - Math.min(1, dt * 4); p.set(x - v.position.x, 0, z - v.position.z).applyAxisAngle(Y, -v.rotation.y);
    const y0 = 2.35 + (bas + .1 - 2.35) * Math.min(1, k * 2), m = (y - y0) / 3.95, X = L.x * f + p.x * e, Z = L.z * f + p.z * e, d = Math.hypot(p.x, p.z) || 1; t.children.forEach((o, i) => { if (i) return brin(o, 1 - .62 * e, L.x * f / H + p.x * e / 3.95, -L.x * f * PIED / H - p.x * e * .595, L.z * f / H + p.z * e / 3.95, -L.z * f * PIED / H - p.z * e * .595, m, y0 - m * 2.35); // les suspentes mollissent
      o.matrixAutoUpdate = false; o.matrix.makeTranslation(X, y, Z).multiply(A.makeScale(1, w, 1)).multiply(B.makeRotationAxis(new THREE.Vector3(p.z / d, 0, -p.x / d), .85 * e)).multiply(A.makeScale((1 - .34 * e) * b, 1 - .30 * e, (1 - .34 * e) / b)).multiply(B.set(1, L.x * f / H, 0, -L.x * f * HAUT / H, 0, 1, 0, -HAUT, 0, L.z * f / H, 1, -L.z * f * HAUT / H, 0, 0, 0, 1)); });
    if (oeil) t.visible = Math.hypot(v.position.x + (x - v.position.x) * e - oeil.x, v.position.z + (z - v.position.z) * e - oeil.z) > 2.5 || oeil.y < v.position.y + y - 1.6; /* elle ne se pose pas sur la caméra */ return true; };
  // on la roule : d'abord tirée en boudin vers les mains, en travers, puis ramenée sur elle-même. m : la toile ; R : 0 à 1 ; de, vers : où elle était, où finit le rouleau
  const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, C = new THREE.Matrix4();
  S.ramasse = (m, R, de, vers) => { const f = lis(0, .55, R), e = lis(.32, 1, R), a = Math.atan2(vers.x - de.x, vers.z - de.z); m.matrixAutoUpdate = false; m.matrix.makeTranslation(p.lerpVectors(de, vers, e)).multiply(A.makeRotationY(a)).multiply(B.makeScale(1 - .84 * f, 1 + .5 * f - .35 * e, 1 - .84 * e)).multiply(C.makeRotationY(m.rotation.y - a)); m.matrixWorldNeedsUpdate = true; };
}
/** La toile posée épouse la neige autour d'elle : on lit le sol sur une grille lâche, et l'on monte ou descend chaque point avec lui. */
export function drape(o, sol) {
  const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y), { x, z } = o.position, h0 = sol(x, z), N = 26, L = 3.2, H = new Float32Array(N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const u = (i / (N - 1) - .5) * 2 * L, v = (j / (N - 1) - .5) * 2 * L; H[i * N + j] = sol(x + c * u + s * v, z - s * u + c * v) - h0; }
  const lu = (u, v) => { const a = Math.max(0, Math.min(N - 1.001, (u / L / 2 + .5) * (N - 1))), b = Math.max(0, Math.min(N - 1.001, (v / L / 2 + .5) * (N - 1))), i = a | 0, j = b | 0, f = a - i, g = b - j; return (H[i * N + j] * (1 - g) + H[i * N + j + 1] * g) * (1 - f) + (H[(i + 1) * N + j] * (1 - g) + H[(i + 1) * N + j + 1] * g) * f; };
  for (const m of o.children) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getZ(i), h = lu(u, v), hx = (lu(u + .1, v) - h) * 10, hz = (lu(u, v + .1) - h) * 10, ny = n.getY(i), a = n.getX(i) - ny * hx, b = n.getZ(i) - ny * hz, k = 1 / Math.hypot(a, ny, b); p.setY(i, p.getY(i) + h - .034); n.setXYZ(i, a * k, ny * k, b * k); } p.needsUpdate = n.needsUpdate = true; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
  { const p = o.children[0].geometry.attributes.position, B = o.children[0].geometry.boundingBox, cx = (B.min.x + B.max.x) / 2, cz = (B.min.z + B.max.z) / 2, K = 30, r = new Float32Array(K); for (let i = 0; i < p.count; i++) { const u = p.getX(i) - cx, v = p.getZ(i) - cz, k = Math.round((Math.atan2(v, u) / 2 / Math.PI + 1) * K) % K; r[k] = Math.max(r[k], Math.hypot(u, v)); } o.children[0].userData.contour = Array.from(r, (d, k) => { const a = k / K * 2 * Math.PI, q = Math.max(.2, d - .13); return [cx + Math.cos(a) * q, 0, cz + Math.sin(a) * q]; }); o.children[1].userData.appui = 0; } // son bord, pour l'ombre qu'elle pose sur la neige (appui.js)
  return o;
}
