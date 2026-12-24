// Le bruit des matières, fait une fois au chargement et gardé dans une image : le lire coûte une lecture,
// le recalculer en chaque point de l'écran coûtait de quatre à douze hachages par appel, dix à vingt fois par point.
// Rouge : trois octaves (fb) ; vert : une seule (vn). Une unité de bruit fait 16 points, l'image se répète toutes les 64 unités.
import * as THREE from 'three';
export const PERIODE = 64; const N = 1024;
let T = null;
export function bruit() {
  if (T) return T;
  let s = 20441; const al = () => (s = s * 48271 % 2147483647) / 2147483647;
  // une octave : n cases par côté, de valeur tirée au sort, reliées en douceur, ajoutées à o avec le poids k
  const octave = (o, n, k) => {
    const g = Float32Array.from({ length:n * n }, al), I = new Uint16Array(N), J = new Uint16Array(N), F = new Float32Array(N);
    for (let x = 0; x < N; x++) { const p = x / N * n, i = p | 0, f = p - i; I[x] = i; J[x] = (i + 1) % n; F[x] = f * f * (3 - 2 * f); }
    for (let y = 0; y < N; y++) { const a = I[y] * n, b = J[y] * n, v = F[y], l = y * N;
      for (let x = 0; x < N; x++) { const i = I[x], j = J[x], u = F[x], h = g[a + i] + (g[a + j] - g[a + i]) * u, q = g[b + i] + (g[b + j] - g[b + i]) * u; o[l + x] += k * (h + (q - h) * v); } } };
  let A = [new Float32Array(N * N), new Float32Array(N * N)]; octave(A[0], 64, .55); octave(A[0], 135, .3); octave(A[0], 275, .15); octave(A[1], 64, 1);
  // niveaux réduits : la moyenne aplatit le bruit, on lui rend à chaque fois son contraste ; de loin, une tache reste une tache au lieu de fondre en gris
  const ecart = a => { let m = 0, q = 0; for (let i = 0; i < a.length; i++) m += a[i]; m /= a.length; for (let i = 0; i < a.length; i++) q += (a[i] - m) ** 2; return [m, Math.sqrt(q / a.length)]; };
  const moitie = (a, n) => { const h = n >> 1, o = new Float32Array(h * h); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { const i = 2 * y * n + 2 * x; o[y * h + x] = (a[i] + a[i + 1] + a[i + n] + a[i + n + 1]) / 4; } return o; };
  const plein = A.map(a => ecart(a)[1]), niveaux = [];
  for (let n = N; ; n >>= 1) { const d = new Uint8Array(n * n * 2);
    A.forEach((a, c) => { const [m, e] = ecart(a), k = 255 * (n > 1 ? plein[c] / Math.max(e, 1e-4) : 1); for (let i = 0; i < a.length; i++) d[i * 2 + c] = Math.max(0, Math.min(255, 128 + (a[i] - m) * k)); });
    niveaux.push({ data:d, width:n, height:n }); if (n === 1) break; A = A.map(a => moitie(a, n)); }
  T = new THREE.DataTexture(niveaux[0].data, N, N, THREE.RGFormat); T.mipmaps = niveaux; T.wrapS = T.wrapT = THREE.RepeatWrapping; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.anisotropy = 4; T.unpackAlignment = 1; T.name = 'bruit'; T.needsUpdate = true; return T;
}
/** fb, vn : le bruit de toutes les matières ; fv : les deux d'une seule lecture (x : fb, y : vn) ; fbl, vnl : lissés, pour les reliefs vus de près, où la grille de l'image se verrait. */
export const LIRE = `uniform sampler2D uBr; vec2 fv(vec2 p){ return texture2D(uBr,p*${1 / PERIODE}).rg; } float fb(vec2 p){ return texture2D(uBr,p*${1 / PERIODE}).r; } float vn(vec2 p){ return texture2D(uBr,p*${1 / PERIODE}).g; }
vec2 fvl(vec2 p){ p*=${N / PERIODE}.; vec2 i=floor(p-.5)+.5, f=p-i, g=1.-f, a=g*g*g*.16667, d=f*f*f*.16667, b=.66667-.5*f*f*(2.-f), c=1.-a-b-d, u=a+b, v=c+d, x=(i-1.+b/u)*${1 / N}, y=(i+1.+d/v)*${1 / N}; return (texture2D(uBr,x).rg*u.x+texture2D(uBr,vec2(y.x,x.y)).rg*v.x)*u.y+(texture2D(uBr,vec2(x.x,y.y)).rg*u.x+texture2D(uBr,y).rg*v.x)*v.y; } float fbl(vec2 p){ return fvl(p).r; } float vnl(vec2 p){ return fvl(p).g; }
`;
export const BRUIT = { uBr:{ value:bruit() } };
/** Dans une matière, le relief (hB) lit le bruit lissé, le reste le bruit ordinaire. */
export const lisse = c => c.replace(/hB(=|\+=|-=)[^;]+;/g, x => x.replace(/\bfb\(/g, 'fbl('));
