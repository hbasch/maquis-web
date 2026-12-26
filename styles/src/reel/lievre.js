// Le lièvre pris au collet de Gaspard, et le collet : un volume lisse sculpté par des formules, un pelage fauve au ventre blanc, le bout des oreilles noir.
// Repère : les jarrets à l'origine, le corps vers le bas (-y), le ventre et les longs pieds vers +z ; on le tient par les pieds, en PRISE.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dehors } from './armee.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- le volume : des fuseaux et des œufs fondus les uns dans les autres
const fuseau = (x, y, z, a, b, r0, r1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = cl(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - r0 - (r1 - r0) * t; };
const oeuf = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d), g = Math.hypot(a / r[0], b / r[1], d / r[2]); return k < 1e-6 ? -Math.min(...r) : k * (k - 1) / g; };
const fond = (a, b, k) => { const h = cl(.5 + .5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h); };
function corps(x, y, z) {
  const u = Math.abs(x); let d = oeuf(x, y, z, [0, -.275, -.012], [.064, .092, .074]);
  d = fond(d, fuseau(x, y, z, [0, -.30, -.010], [0, -.43, -.002], .062, .055), .05); d = fond(d, oeuf(x, y, z, [0, -.535, .006], [.055, .095, .068]), .05); // la croupe, les reins creusés, le poitrail
  d = fond(d, fuseau(x, y, z, [0, -.60, .004], [0, -.672, -.004], .044, .032), .035);
  d = fond(d, oeuf(x, y, z, [0, -.712, .004], [.0305, .050, .036]), .018); d = fond(d, oeuf(x, y, z, [0, -.752, .012], [.0205, .032, .0215]), .016); // la tête, le museau
  d = fond(d, oeuf(u, y, z, [.034, -.255, -.002], [.034, .080, .056]), .03); // la cuisse, plate et haute
  d = fond(d, fuseau(u, y, z, [.044, -.205, .034], [.036, -.125, .046], .031, .017), .025); d = fond(d, fuseau(u, y, z, [.036, -.125, .046], [.024, 0, .004], .0165, .0095), .014);
  d = fond(d, fuseau(u, y, z, [.024, 0, .004], [.020, .030, .118], .0110, .0085), .010); d = fond(d, oeuf(u, y, z, [.020, .029, .116], [.0125, .0100, .026]), .008); // le long pied
  d = fond(d, fuseau(u, y, z, [.036, -.555, .030], [.032, -.645, .058], .026, .0125), .022); d = fond(d, fuseau(u, y, z, [.032, -.645, .058], [.027, -.755, .056], .0115, .0075), .010); d = fond(d, oeuf(u, y, z, [.027, -.762, .057], [.0095, .018, .009]), .007);
  return fond(d, oeuf(x, y, z, [0, -.200, -.074], [.017, .036, .016]), .012); // la queue
}
/** Une surface lisse autour du volume : un point par case traversée, tiré vers la surface, et des quadrilatères entre voisins. */
function peau(f, [x0, y0, z0], [x1, y1, z1], h) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, F = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k), id = new Int32Array(nx * ny * nz).fill(-1), p = [], ix = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[I(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let n = 0, X = 0, Y = 0, Z = 0; const v = q => F[I(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const s = v(a), t = v(a | b); if (s < 0 === t < 0) continue; const w = s / (s - t); X += (a & 1) + (b === 1 ? w : 0); Y += (a >> 1 & 1) + (b === 2 ? w : 0); Z += (a >> 2) + (b === 4 ? w : 0); n++; } if (n) { id[I(i, j, k)] = p.length / 3; p.push(x0 + (i + X / n) * h, y0 + (j + Y / n) * h, z0 + (k + Z / n) * h); } }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = F[I(i, j, k)] < 0; if (s !== F[I(i + 1, j, k)] < 0) quad(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], s); if (s !== F[I(i, j + 1, k)] < 0) quad(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], s); if (s !== F[I(i, j, k + 1)] < 0) quad(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], s); }
  const N = [], e = .002; for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [p[i], p[i + 1], p[i + 2]], g = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); N.push(g.x, g.y, g.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return g;
}
/** Une oreille : un long cornet couché vers la nuque, qui pend quand on le tient par les pattes. */
function oreille(s) {
  const n = 12, m = 8, p = [], a = [], ix = [], base = V(.017 * s, -.690, -.030), bout = V(.040 * s, -.818, -.046), t = bout.clone().sub(base), L = t.length(); t.normalize(); const w = V().crossVectors(t, V(0, 0, 1)).normalize(), v = V().crossVectors(w, t);
  for (let i = 0; i <= n; i++) { const k = i / n, l = .0185 * Math.sin(Math.PI * (.16 + .80 * k)) ** .75, c = base.clone().addScaledVector(t, L * k).addScaledVector(v, -.010 * Math.sin(k * 2.6)); for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1, q = c.clone().addScaledVector(w, l * u).addScaledVector(v, .013 * (1 - k * .5) * u * u); p.push(q.x, q.y, q.z); a.push(.75 + .25 * k, .55, lis(.70, .84, k)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = i * (m + 1) + j, b = o + m + 1; ix.push(o, b, o + 1, b, b + 1, o + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setAttribute('aux', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const PRISE = [0, .016, .062];
/** Le lièvre, et le collet resté sur son piquet. Rend deux objets prêts à poser. */
export function lievre() {
  const g = peau(corps, [-.105, -.80, -.115], [.105, .060, .160], .0085), q = g.attributes.position, n = g.attributes.normal, a = new Float32Array(q.count * 3);
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), queue = y > -.245 && z < -.055 && Math.abs(x) < .022 ? 1 : 0, dos = lis(.45, -.55, n.getZ(i) + (y > -.16 ? .15 : 0) + (y < -.68 ? -.35 : 0)), ao = cl((corps(x + n.getX(i) * .03, y + n.getY(i) * .03, z + n.getZ(i) * .03)) / .03); a.set([.45 + .55 * ao, queue ? 0 : Math.abs(x) < .020 && z > .02 && y > -.60 && y < -.20 ? dos * .2 : .10 + .90 * dos, queue && n.getZ(i) < -.2 ? .9 : 0], i * 3); }
  g.setAttribute('aux', new THREE.BufferAttribute(a, 3));
  // des poils couchés de la tête vers la queue : de fines mèches, plus sombres au dos, la bourre claire dessous
  const poil = dehors('lievre', { color:'#ffffff', roughness:.95, side:2 }, 'float m=vn(vec2(atan(vLp.z,vLp.x)*26.+sin(vLp.y*40.)*.6,vLp.y*52.)), f=vn(vec2(atan(vLp.z,vLp.x)*70.+vLp.y*22.,vLp.y*150.)), g=fb(vLp.xy*24.+vLp.z*18.); hB=.0010*f+.0014*m; vec3 dos=mix(vec3(.105,.072,.045),vec3(.300,.215,.135),smoothstep(.25,.80,m*.55+f*.45)), fl=mix(vec3(.300,.190,.105),vec3(.430,.305,.190),m*.5+f*.5), ve=vec3(.66,.62,.55)*(.78+.30*f); float k=vAux.y+(g-.5)*.22; diffuseColor.rgb=mix(ve,mix(fl,dos,smoothstep(.52,.86,k)),smoothstep(.16,.42,k)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.018,.016),vAux.z); diffuseColor.rgb*=.35+.65*vAux.x;', { force:.8 });
  const noir = new THREE.MeshStandardMaterial({ color:'#0d0a08', roughness:.18 }), oeil = s => new THREE.SphereGeometry(.0062, 10, 8).translate(.0262 * s, -.722, .010), nez = new THREE.SphereGeometry(.0058, 8, 6).scale(1.1, .7, .8).translate(0, -.7825, .016);
  const L = new THREE.Group(), peaux = new THREE.Mesh(mergeGeometries([g, oreille(1), oreille(-1)]), poil), yeux = new THREE.Mesh(mergeGeometries([oeil(1), oeil(-1), nez]), noir); for (const m of [peaux, yeux]) { m.castShadow = m.receiveShadow = true; m.layers.enable(1); m.userData.appui = 0; /* sa boîte posait un grand rectangle sombre sur la neige ; couché, c'est la ligne de son ventre (recolte_vue.js) */ L.add(m); } L.name = 'lievre';
  // le collet : une boucle de laiton au ras des herbes, un fil jusqu'au piquet de noisetier penché
  const C = new THREE.Group(), fil = new THREE.MeshStandardMaterial({ color:'#b98a3c', metalness:.85, roughness:.38 }), tube = (l, r, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), n, r, 5), clair = g => g.setAttribute('aux', new THREE.Float32BufferAttribute(Float32Array.from({ length:g.attributes.position.count * 3 }, (_, i) => [1, .5, 0][i % 3]), 3)) /* sans elle, le bois est noir : son ombre se lit là */, bois = dehors('collet', { color:'#94765a', roughness:.9 }, 'float v=vn(vU*vec2(5.,50.)); hB=.0005*v; diffuseColor.rgb*=.65+.55*v;', { neige:.5 });
  const P = new THREE.Mesh(clair(tube([V(0, -.12, 0), V(.015, .16, .01), V(-.01, .40, .03), V(.05, .62, .02)], .0115, 12)), bois), F = new THREE.Mesh(mergeGeometries([tube([V(.02, .30, .02), V(.10, .20, .05), V(.20, .10, .04), V(.27, .045, .02)], .0017, 14), new THREE.TorusGeometry(.058, .0017, 5, 26).rotateX(1.25).translate(.325, .035, .01), new THREE.TorusGeometry(.0135, .0017, 5, 14).rotateX(1.5).translate(0, .30, .02), new THREE.TorusGeometry(.0135, .0017, 5, 14).rotateX(1.5).translate(0, .305, .02)]), fil); for (const m of [P, F]) { m.castShadow = m.receiveShadow = true; m.layers.enable(1); m.userData.appui = 0; C.add(m); } C.name = 'collet';
  return { L, C };
}
