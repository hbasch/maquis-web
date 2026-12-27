// Neige du sol : épaisseur, tassement par les pas, traces, bourrelets, terre à nu. Tout en vraie géométrie (maille de 6 cm au centre du camp).
import { finesses, finesse } from '../mailles.js'; import { amas } from './contact.js'; import * as THREE from 'three';
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
// Le hasard des nœuds entiers est gardé : chaque nœud sert des centaines de fois quand on calcule la neige du camp, au chargement.
const NH = 1024, HH = new Float32Array(NH * NH).fill(-1), hn = (i, j) => { const a = i + 512, b = j + 512; if (a < 0 || b < 0 || a >= NH || b >= NH) return h2(i, j); const k = b * NH + a, h = HH[k]; return h >= 0 ? h : HH[k] = h2(i, j); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hn(i, j) * (1 - u) + hn(i + 1, j) * u) * (1 - v) + (hn(i, j + 1) * (1 - u) + hn(i + 1, j + 1) * u) * v; }, fb = (x, y) => vn(x, y) * .55 + vn(x * 2.1 + 7, y * 2.1) * .3 + vn(x * 4.3, y * 4.3 + 3) * .15;
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, ecart = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), u = x - a[0] - dx * t, v = z - a[1] - dz * t; return Math.sqrt(u * u + v * v); };
let F, T = new Map(), AB, ca, sa;
/** Les pas des jours d'avant, [x, z, direction, creux] : dessinés dans l'image des traces, comme ceux d'aujourd'hui (voir traces.js). */
export const PAS = [];
const case_ = (x, z) => (Math.floor(x) + 512) * 1024 + Math.floor(z) + 512, range = (M, i, j, v) => { const q = (i + 512) * 1024 + j + 512; (M.get(q) || M.set(q, []).get(q)).push(v); };
// chemins battus (x, z) puis pistes d'un seul passage, dans la neige fraîche
const BATTU = [[[.3,.2],[3.1,-.2],1.5],[[1.6,1.3],[.4,1.6],1.2],[[-1,-.4],[-5.6,-3.2],.75],[[-.45,2.2],[-1.28,3.9],.55],[[-1.28,3.9],[-1.45,7],.5],[[-.7,4.5],[1.15,4.5],.5],[[1.5,-1.3],[-.1,-2.15],.5],[[-.1,-2.15],[-2.5,-3.05],.5],[[3.1,-.4],[4.6,-.6],.9],[[4.6,-.5],[5.85,-.15],.55]], PISTES = [[[-1.4,3.2],[-7.5,8.5],[-13,10]],[[3.8,2.2],[7.5,4.5],[13,4.8]],[[-7.5,-1.6],[-9.5,2.4],[-12,3]],[[1.6,6],[4.6,9],[6,14]],[[-.8,-2.4],[-1.6,-6.2],[-3.4,-10]],[[-3.2,2.6],[-2.2,5.4],[.6,6.6]]];
export function tassement(x, z) { if (x < -8 || x > 8 || z < -5.5 || z > 9) return 0; /* au-delà, personne n'a battu la neige */ let m = 0; const g = (fb(x * 1.1, z * 1.1) - .5) * 1.1; for (const [a, b, r] of BATTU) m = Math.max(m, 1 - ss(r * .75, r * 1.65, ecart(x, z, a, b) + g)); const d = Math.hypot(x - F[0], z - F[2]); return Math.max(m, 1 - ss(1.2, 2.5, d + (fb(x * 1.4, z * 1.4) - .5))); }
const abri = (x, z) => { const dx = x - AB[0], dy = -(z - AB[1]), u = ca * dx + sa * dy, v = -sa * dx + ca * dy; return ss(3.8, 3.0, Math.abs(u)) * ss(-1.2, -.3, v) * ss(4.1, 3.3, v); };
export function nu(x, z) { const d = Math.hypot(x - F[0], z - F[2]); if (d > 2.3 && Math.hypot(x - AB[0], z - AB[1]) > 5.7 && Math.hypot(x - 1.75, z - 1.35) > 1.8) return 0; return Math.max(1 - ss(.75, 1.75, d + (fb(x * 2, z * 2) - .5) * .9), abri(x, z), .62 * (1 - ss(.3, 1.25, Math.hypot(x - 1.75, z - 1.35) + (fb(x * 2.2, z * 2.2) - .5) * .9))); }
export function hauteurNeige(x, z) {
  const t = tassement(x, z), n = nu(x, z); let h = .23 + .10 * (fb(x * .32, z * .32) - .5) + .05 * (fb(x * 1.1 + 4, z * 1.1) - .5);
  h += .13 * ss(.02, .35, t) * ss(.85, .35, t) * ss(.35, .75, fb(x * 1.7 + 9, z * 1.7));   // bourrelet repoussé au bord du piétinement
  const fond = .035 + .055 * (vn(x * 3.4, z * 3.4) - .5) * ss(.2, .7, t) + .03 * (vn(x * 7.5 + 3, z * 7.5) - .5); h = h * (1 - t) + fond * t; h = h * (1 - n) + (-.012 + .02 * (vn(x * 8, z * 8) - .5)) * n;
  const se = creuseSente(x, z); if (se > 0) h = h * (1 - .46 * se) + .034 * ss(.02, .30, se) * ss(.75, .35, se) * ss(.30, .70, fb(x * 1.9 + 2, z * 1.9)); // le sillon du sentier, et la neige poussée sur ses bords
  const c = case_(x, z), tr = T.get(c); if (tr) for (const i of tr) { const d = Math.hypot(x - i[0], z - i[2]); if (d < 1.8) h *= .45 + .55 * ss(.25, 1.5, d); if (d < 1.1) h += .05 * Math.exp(-((d - .55) ** 2) / .03); }
  h += .080 * amas(x, z) * (1 - n) * (1 - .45 * t);   // la neige amassée contre ce qui est posé là
  return h; }
hauteurNeige.prepare = (relief, plan, troncs, ABRI, A) => { F = plan.feu; T = new Map(); for (const i of troncs) for (let a = Math.floor(i[0] - 1.8); a <= Math.floor(i[0] + 1.8); a++) for (let b = Math.floor(i[2] - 1.8); b <= Math.floor(i[2] + 1.8); b++) range(T, a, b, i); AB = ABRI; ca = Math.cos(A); sa = Math.sin(A); let k = 0;
  for (const l of PISTES) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / L, s = (b[1] - a[1]) / L; for (let d = 0; d < L; d += .62) { const g = k++ % 2 ? 1 : -1, w = .11 * g + .12 * (h2(k, 3) - .5), o = .25 * Math.sin(d * .5 + k * .1), x = a[0] + c * d - s * (w + o * .3), z = a[1] + s * d + c * (w + o * .3), an = Math.atan2(s, c) + g * .14 + (h2(k, 9) - .5) * .3; PAS.push([x, z, Math.PI / 2 - an, .78 + .22 * h2(k, 5)]); } }
  sente(k); };
/** L'hiver, on monte et on descend toujours par le même sentier : des semaines de pas dans les pas l'ont creusé, les derniers se lisent encore, un homme derrière l'autre. */
const SENTE = [[-.45, 2.2], [-1.12, 3.3], [-1.34, 4.6], [-1.38, 5.9], [-1.52, 7.3], [-1.95, 8.9], [-2.65, 12.4], [-3.35, 16.2], [-4.2, 20.8], [-5.3, 26.5]]; let VOIE;
const voie = () => VOIE ||= (c => { const n = 72, l = c.getSpacedPoints(n).map(p => [p.x, p.z]); return { l, L:c.getLength(), n }; })(new THREE.CatmullRomCurve3(SENTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'));
/** À combien de mètres du sentier est ce point : un sapin planté tout près garde ses branches chez lui. */
export const duSentier = (x, z) => { const { l } = voie(); let d = 99; for (let i = 1; i < l.length; i++) d = Math.min(d, ecart(x, z, l[i - 1], l[i])); return d; };
const creuseSente = (x, z) => { if (x < -7.5 || x > 2.4 || z < 2 || z > 27) return 0; const { l } = voie(); let d = 9; for (let i = 1; i < l.length; i++) if (Math.abs(l[i][1] - z) < 1.6) d = Math.min(d, ecart(x, z, l[i - 1], l[i])); return d > .9 ? 0 : 1 - ss(.17, .62, d + (fb(x * 1.9 + 5, z * 1.9) - .5) * .42); };
function sente(k) { const { l, L, n } = voie(); for (const [o, sens, dep] of [[-.13, 1, .1], [.15, -1, .4], [.03, 1, .3], [-.06, -1, .55]]) for (let d = dep; d < L; d += .62 + .10 * h2(k, 7)) {
  const g = k++ % 2 ? 1 : -1, q = d / L * n, i = Math.min(n - 1, q | 0), a = l[i], b = l[i + 1], u = q - i, D = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / D, s = (b[1] - a[1]) / D, w = o + .09 * g * sens + .07 * (h2(k, 3) - .5) + .07 * Math.sin(d * .55 + o * 40), an = Math.atan2(s * sens, c * sens) + g * .13 + (h2(k, 9) - .5) * .25;
  PAS.push([a[0] + (b[0] - a[0]) * u - s * w, a[1] + (b[1] - a[1]) * u + c * w, Math.PI / 2 - an, .62 + .38 * h2(k, 5)]); } }
/** Le même sol en carrés : la carte graphique ne traite que ceux qui sont dans le champ. nx, nz : sommets par côté. */
export function carreler(g, mat, nx, nz, c = 42) { const G = new THREE.Group(), P = g.attributes.position, v = new THREE.Vector3();
  for (let j0 = 0; j0 < nz - 1; j0 += c) for (let i0 = 0; i0 < nx - 1; i0 += c) { const i1 = Math.min(nx - 1, i0 + c), j1 = Math.min(nz - 1, j0 + c), I = new Uint32Array((i1 - i0) * (j1 - j0) * 6), b = new THREE.Box3(); let o = 0;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * nx + i; I.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], o); o += 6; b.expandByPoint(v.fromBufferAttribute(P, a)).expandByPoint(v.fromBufferAttribute(P, a + nx + 1)); }
    const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(I, 1)); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius += .3; const m = new THREE.Mesh(q, mat); m.receiveShadow = true; m.name = 'sol'; m.renderOrder = 2; finesses(q, [.006, .02], { bord:true, garde:['normal', 'aux'] }); m.onBeforeRender = (_, __, cam) => { const d = b.distanceToPoint(cam.position); finesse(q, d < 7 ? 0 : d < 18 ? 1 : 2); }; G.add(m); }
  G.name = 'sol'; return G; }
let GRILLE = null;
/** La neige autour d'un tronc : sa hauteur, sa pente en x, sa pente en z. h(x, z) : la hauteur du sol enneigé. */
export const autour = (h, x, z, r = .26) => { const [a, b, c, d] = [[r, 0], [-r, 0], [0, r], [0, -r]].map(([u, v]) => h(x + u, z + v)); return [(a + b + c + d) / 4, (a - b) / r / 2, (c - d) / r / 2]; };
/** Combien les sapins couvrent chaque point du sol, de 0 à 1 : en novembre, la première neige y est restée sur les branches. Et s'il est au pied d'un tronc : là tombent les aiguilles et les écailles d'écorce. troncs : [x, _, z, _, taille]. */
export function couvrir(troncs) { if (!GRILLE) return; const { ax, n, uv } = GRILLE, C = uv.array, bas = v => { let a = 0, b = n; while (a < b) { const m = a + b >> 1; if (ax[m] < v) a = m + 1; else b = m; } return a; }, B = new Float32Array(n * n).fill(NaN); GRILLE = null;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) C[(j * n + i) * 2] = .85 * ss(19, 25, Math.hypot(ax[i], ax[j] - 1));   // plus loin que les sapins comptés, la forêt est serrée
  for (const t of troncs) { const R = 2.9 * Math.min(1.25, t[4] || 1), x = t[0], z = t[2] + 1; for (let j = bas(z - R); j < n && ax[j] < z + R; j++) for (let i = bas(x - R); i < n && ax[i] < x + R; i++) { const k = (j * n + i) * 2, d = Math.hypot(ax[i] - x, ax[j] - z), c = 1 - ss(R * .35, R, d + ((Number.isNaN(B[k / 2]) ? B[k / 2] = fb(ax[i] * 1.3, ax[j] * 1.3) : B[k / 2]) - .5) * 1.1); C[k] = 1 - (1 - C[k]) * (1 - c * .9); C[k + 1] = Math.max(C[k + 1], 1 - ss(.16, 1.15 * Math.max(.6, t[4] || 1), d)); } }
  uv.needsUpdate = true; }
/** La part de l'épaisseur de février que donne la première neige de novembre : quatre centimètres dans les trouées. */
export const MINCE = .17;
let SOL = null;
/** Novembre : neuf mois de passages, du feu jusqu'au sentier qui descend (jeu/sentier.js). Un seul chemin, sans trou, où la première neige ne tient pas. Au bout, la forêt le reprend. */
const CHEMIN = [[-.45, 2.2], [-1.12, 3.3], [-1.34, 4.6], [-1.38, 5.9], [-1.52, 7.3], [-1.95, 8.9], [-2.65, 12.4], [-3.35, 16.2], [-4.2, 20.8]];
function chemin(x, z) { if (x < -6 || x > 2.6 || z < 1 || z > 22) return 0; let d = 9; for (let i = 1; i < CHEMIN.length; i++) d = Math.min(d, ecart(x, z, CHEMIN[i - 1], CHEMIN[i])); return (1 - ss(.26, 1.05, d + (fb(x * 1.3 + 3, z * 1.3) - .5) * .8)) * (.78 - .30 * ss(9, 19, z)); }
/** Remonte la maille du sol pour une saison : hauteurs, pentes, creux. Tous les carrés partagent les mêmes points. */
export function epaissir(nov) { const { ax, n, P, N, A, R, E, H, at } = SOL, m = n * n;
  const B = SOL.battu ||= Float32Array.from({ length:m }, (_, k) => A[k * 3 + 1]), C = nov ? SOL.use ||= B.map((t, k) => Math.max(t, chemin(P[k * 3], P[k * 3 + 2]))) : B; for (let k = 0; k < m; k++) A[k * 3 + 1] = C[k];
  for (let k = 0; k < m; k++) P[k * 3 + 1] = H[k] = R[k] + (nov && E[k] > 0 ? E[k] * MINCE : E[k]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(n - 1, j + 1), k = j * n + i, gx = (H[j * n + b] - H[j * n + a]) / (ax[b] - ax[a]), gz = (H[d * n + i] - H[c * n + i]) / (ax[d] - ax[c]), l = Math.hypot(gx, gz, 1); N[k * 3] = -gx / l; N[k * 3 + 1] = 1 / l; N[k * 3 + 2] = -gz / l; }
  // creux et pieds d'obstacles un peu plus sombres : laplacien de la hauteur
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) { const k = j * n + i, q = (H[k - 2] + H[k + 2] + H[k - 2 * n] + H[k + 2 * n]) / 4 - H[k]; A[k * 3] = Math.max(.45, Math.min(1, 1 - q * 11)); }
  for (const a of at) a.needsUpdate = true; }
export function grilleSol(relief) { const n = 420, ax = Array.from({ length:n }, (_, i) => { const t = i / (n - 1) * 2 - 1; return t * 11.5 + Math.sign(t) * Math.abs(t) ** 3.4 * 46; }), P = new Float32Array(n * n * 3), A = new Float32Array(n * n * 3), N = new Float32Array(n * n * 3), I = new Uint32Array((n - 1) ** 2 * 6), R = new Float32Array(n * n), E = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ax[i], z = ax[j] - 1, k = j * n + i, near = Math.hypot(x, z) < 16; const t = Math.max(near ? tassement(x, z) : 0, .42 * creuseSente(x, z)); R[k] = relief(x, z); E[k] = hauteurNeige(x, z); P.set([x, 0, z], k * 3); A.set([1, t, near ? nu(x, z) : 0], k * 3); }
  let o = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; I.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], o); o += 6; }
  const g = new THREE.BufferGeometry(), at = [['position', P], ['normal', N], ['aux', A]].map(([k, v]) => { const a = new THREE.BufferAttribute(v, 3); g.setAttribute(k, a); return a; }); SOL = { ax, n, P, N, A, R, E, H:new Float32Array(n * n), at }; epaissir(false);
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * n * 2), 2)); GRILLE = { ax, n, uv:g.attributes.uv }; g.setIndex(new THREE.BufferAttribute(I, 1)); return g; }
