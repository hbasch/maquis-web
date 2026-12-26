// Rentrer un container à deux sous la toile : le premier entre et part vers le fond, le second fait le tour du poteau par la neige, et ils le glissent derrière la toile.
// Les deux hommes et lui font un tout. On tend ce mouvement comme un élastique entre l'endroit où ils arrivent et la place du container : il s'écarte des poteaux, des lits et des containers déjà là.
// Tout est dans le repère de l'abri (lieux.js, dansAbri) : x le long de la façade, y vers le fond.
import * as L from './lieux.js';
const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mi = (a, b, k) => a + (b - a) * k;
const BOUT = 1.14, MOITIE = .875; // du milieu à celui qui le porte par le bout, et au bout du container
const N = 24, TOURS = 120, VITE = 1.4, HOMME = .20, CHARGE = .20, GLISSE = .60; // les images du mouvement, les tours pour le tendre ; ce que l'on garde libre autour d'un homme et de la charge ; à partir de quand l'homme du fond laisse glisser le container le long de lui
export const ENTREE = [.02, .5]; // juste derrière les poteaux : le plus près de là entre le premier
const PORTE = [.02, .22, .87]; // au milieu de l'entrée, déjà tourné vers la toile
/** De l'axe d'un obstacle à un point : l'écart et la distance. */
const ecart = (o, x, y) => { const X = o[2] - o[0], Y = o[3] - o[1], q = X * X + Y * Y, t = q ? Math.max(0, Math.min(1, ((x - o[0]) * X + (y - o[1]) * Y) / q)) : 0, a = x - o[0] - X * t, b = y - o[1] - Y * t; return [a, b, Math.hypot(a, b)]; };
/** L'homme du fond, vu du milieu : au bout, puis il en fait le coin et se retrouve le long, derrière. k : de 0 à 1. */
const fond = (k, dy) => [mi(BOUT, .40, lis(.12, 1, k)), dy * lis(0, .55, k)];
/** Ce qui gêne : pour les hommes [ax, ay, bx, by, rayon, marge], pour la charge, qui passe au-dessus des lits, les poteaux et la toile [x, y, rayon]. ranges : le milieu de chaque container déjà là. */
export function gene(obs, ranges, toile) {
  const a = ([x, z]) => L.dansAbri(x, z), hommes = obs.map(o => [...a([o.ax, o.az]), ...a([o.bx, o.bz]), o.r, HOMME]).filter(o => Math.min(Math.hypot(o[0], o[1]), Math.hypot(o[2], o[3]), Math.hypot((o[0] + o[2]) / 2, (o[1] + o[3]) / 2)) < 4.2);
  for (const [x, y] of ranges) hommes.push([x - .70, y, x + .70, y, .17, .04]); // on passe au ras de ceux-là : la jambe, pas l'épaule
  return { hommes, charge:[...L.POTEAUX.map(p => [...a(p), .12]), ...toile ? [1.4, 1.8, 2.2, 2.6].map(x => [x, -.12, .06]) : []] };
}
/** F : qui entre le premier ; P : l'autre ; but : le milieu du container à sa place ; dy : l'homme du fond s'en écarte d'autant. Rend la durée, et a(t) : le milieu, l'angle, la place des deux hommes, et k, où en est celui du fond le long du container. */
export function passage(g, F, P, but, dy) {
  const r0 = Math.hypot(F[0] - P[0], F[1] - P[1]) / 2, d = [(F[0] + P[0]) / 2, (F[1] + P[1]) / 2, Math.atan2(F[1] - P[1], F[0] - P[0])]; if (d[2] < -Math.PI / 2) d[2] += 2 * Math.PI; // il tourne toujours par le fond de l'abri
  const q = Array.from({ length:N + 1 }, (_, i) => { const k = i / N * 2, fin = [...but, 0]; return d.map((v, j) => k < 1 ? mi(v, PORTE[j], k) : mi(PORTE[j], fin[j], k - 1)); });
  const deux = i => { const [, , a] = q[i], c = Math.cos(a), s = Math.sin(a), l = mi(r0, BOUT, lis(0, .2, i / N)), [u, v] = fond(lis(GLISSE, 1, i / N), dy), U = u * l / BOUT; return [U * c - v * s, U * s + v * c, -l * c, -l * s]; };
  for (let n = 0; n < TOURS; n++) for (let j = 1; j < N; j++) {
    const i = n % 2 ? j : N - j, p = q[i], A = q[i - 1], B = q[i + 1], r = deux(i), ra = deux(i - 1), rb = deux(i + 1), f = [0, 0, 0], tire = (x, y, X, Y, w) => { f[0] += X * w / 2; f[1] += Y * w / 2; f[2] += (x * Y - y * X) * w / (2 * BOUT * BOUT); };
    for (const e of [0, 2]) { const x = r[e], y = r[e + 1]; tire(x, y, (A[0] + ra[e] + B[0] + rb[e]) / 2 - p[0] - x, (A[1] + ra[e + 1] + B[1] + rb[e + 1]) / 2 - p[1] - y, .9); for (const o of g.hommes) { const [X, Y, l] = ecart(o, p[0] + x, p[1] + y), m = o[4] + o[5] - l; if (m > 0 && l > 1e-4) tire(x, y, X / l * m, Y / l * m, 1); } }
    const c = Math.cos(p[2]), s = Math.sin(p[2]); for (const o of g.charge) { const t = Math.max(-MOITIE, Math.min(MOITIE, (o[0] - p[0]) * c + (o[1] - p[1]) * s)), X = p[0] + c * t - o[0], Y = p[1] + s * t - o[1], l = Math.hypot(X, Y), m = o[2] + CHARGE - l; if (m > 0 && l > 1e-4) tire(c * t, s * t, X / l * m, Y / l * m, 1.2); }
    f.forEach((v, j) => { p[j] += v; });
  }
  const h = q.map((p, i) => { const r = deux(i); return [[p[0] + r[0], p[1] + r[1]], [p[0] + r[2], p[1] + r[3]]]; }), T = [0]; for (let i = 1; i <= N; i++) T.push(T[i - 1] + Math.max(.02, ...h[i].map((p, e) => Math.hypot(p[0] - h[i - 1][e][0], p[1] - h[i - 1][e][1]))) / VITE / mi(1, .55, lis(.80, 1, i / N))); // le plus pressé des deux règle l'allure ; ils ralentissent à la fin
  return { T:T[N], a(t) { let i = 1; while (i < N && T[i] < t) i++; const k = Math.max(0, Math.min(1, (t - T[i - 1]) / (T[i] - T[i - 1]))), m = l => l[i - 1].map((v, j) => mi(v, l[i][j], k)), [x, y, a] = m(q); return { m:[x, y], a, F:m(h.map(l => l[0])), P:m(h.map(l => l[1])), k:lis(.12, 1, lis(GLISSE, 1, (i - 1 + k) / N)) }; } };
}
