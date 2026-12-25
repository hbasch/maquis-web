// Les sapins, montés au chargement, branche par branche. Chaque carte est la photo d'une vraie branche d'épicéa, faite aiguille par aiguille
// (blender/reel/epicea.py, rangée par atlas_epicea.py). Une branche : sa palme vue de dessus, courbée et bombée, la frange des ramilles
// qui pendent dessous, et sa tige. Tout garde la même échelle : une aiguille mesure une aiguille, sur le petit sapin comme sur le grand.
// Ce fichier ne dépend pas de three.js : il rend des tableaux, que reel.js met en mailles.
const COTE = 2048, CASE = { A:[0, 0, 2048, 960], B:[0, 960, 1448, 736], C:[1448, 960, 600, 480], F:[1448, 1440, 600, 224], Ac:[0, 1696, 1400, 352], Af:[1400, 1696, 648, 352] };   // x, y, largeur, hauteur dans l'image
const CADRE = { A:[-.02, 2.06, -.525, .475], B:[-.02, 1.428, -.368, .368], C:[-.012, .738, -.30, .30], F:[-.012, .738, -.16, .16], Ac:[-.02, 2.06, -.34, .10], Af:[-.525, .475, -.34, .10] };   // la même chose en mètres
const uv = (c, a, b) => { const [x, y, w, h] = CASE[c], [x0, x1, y0, y1] = CADRE[c]; return [(x + (a - x0) / (x1 - x0) * w) / COTE, (y + (y1 - b) / (y1 - y0) * h) / COTE]; };
/** Une case entière, pour qui veut couper une branche (recolte.js) : [u0, u1, v0, v1], la pointe du côté de u1. */
export const cellule = c => { const [x, y, w, h] = CASE[c]; return [x, x + w, y, y + h].map(v => v / COTE); };
// contour serré de chaque vue : [le long, d'un côté, de l'autre, l'axe] ; hors de lui il n'y a rien à dessiner
const PALME = {
  A:{ l:2.02, p:[[.12, -.209, .147, .003], [.35, -.302, .433, -.006], [.75, -.514, .442, -.015], [1.2, -.479, .447, -.049], [1.65, -.344, .179, -.099], [2.05, -.212, -.043, -.146]] },
  B:{ l:1.41, p:[[.13, -.186, .168, .001], [.35, -.312, .329, .012], [.65, -.367, .366, .020], [.95, -.341, .356, .056], [1.2, -.148, .251, .112], [1.425, .087, .215, .157]] },
  C:{ l:.725, p:[[.06, -.14, .122, 0], [.18, -.21, .223, -.003], [.34, -.30, .288, -.011], [.52, -.266, .261, -.031], [.735, -.129, .024, -.074]] } };
const FRANGE = [[.16, -.148, .079], [.45, -.272, .064], [.85, -.339, .077], [1.25, -.318, .10], [1.65, -.141, .074], [2.05, -.074, .002]], TRAVERS = [[-.525, -.01, .022], [-.3, -.34, .10], [0, -.283, .078], [.25, -.315, .062], [.475, -.052, .01]];
// moins de points : ceux qu'on garde s'écartent pour contenir ceux qu'on retire
const reduit = (p, garde, [, , bas, haut]) => { const q = garde.map(i => [...p[i]]); p.forEach((s, i) => { if (garde.includes(i)) return; const k = garde.findIndex(g => g > i), a = q[k - 1], b = q[k]; if (k < 1) return; const t = (s[0] - a[0]) / (b[0] - a[0]); for (const [j, g] of [[1, -1], [2, 1]]) { const e = (s[j] - (a[j] + (b[j] - a[j]) * t)) * g; if (e > 0) { a[j] += e * g; b[j] += e * g; } } }); for (const s of q) { s[1] = Math.max(s[1], bas); s[2] = Math.min(s[2], haut); } return q; };
const NIVEAU = [{ palme:{ A:PALME.A.p, B:PALME.B.p, C:PALME.C.p }, frange:FRANGE, travers:[.36, .68], tige:1, plis:1 }, { palme:{ A:reduit(PALME.A.p, [0, 2, 4, 5], CADRE.A), B:reduit(PALME.B.p, [0, 2, 4, 5], CADRE.B), C:reduit(PALME.C.p, [0, 2, 4], CADRE.C) }, frange:reduit(FRANGE, [0, 2, 4, 5], CADRE.Ac), travers:[.5], tige:0, plis:0 }];
const lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, hasard = s => () => (s = s * 48271 % 2147483647) / 2147483647, DEG = Math.PI / 180;

// y0 : la plus basse branche ; y1 : la cime ; L : la plus longue branche ; pas : écart entre deux étages, en bas puis en haut ; n : branches par étage ; r : rayon du tronc au pied (0 : le tronc est une maille scannée)
export const ESPECES = {
  grand:{ graine:1187, y0:5.9, y1:18.7, L:2.5, pas:[.56, .36], n:5.1, r:0, bas:.62 },
  lisiere:{ graine:2311, y0:.30, y1:9.5, L:2.1, pas:[.44, .29], n:5.2, r:.115, bas:.86 },
  moyen:{ graine:3709, y0:.20, y1:5.25, L:1.28, pas:[.35, .25], n:4.9, r:.062, bas:.90 },
  jeune:{ graine:4139, y0:.09, y1:1.95, L:.68, pas:[.22, .17], n:4.6, r:.024, bas:.95 } };

/** Où sont les branches d'un sapin, et comment elles tombent. axe(y) : le centre du tronc à cette hauteur. */
function branches({ graine, y0, y1, L, pas, n, bas }, axe) {
  const al = hasard(graine), l = [], H = y1 - y0, trous = Array.from({ length:3 }, () => [al() * 6.283, .08 + .7 * al(), .35 + .5 * al()]);
  // les branches du bas ont manqué de lumière ; en haut, la cime s'effile. Trois trous : là où un voisin faisait de l'ombre, où la neige a cassé une branche
  const long = h => L * (bas + (1 - bas) * lis(0, .16, h)) * (1 - h) ** .74 + .10 * Math.min(1, L), trou = (p, h) => trous.reduce((k, [a, b, f]) => { let d = Math.abs(p - a) % 6.283; if (d > Math.PI) d = 6.283 - d; return k * (1 - f * Math.exp(-((d / .62) ** 2) - (((h - b) / .10) ** 2))); }, 1);
  const pose = (y, p, k) => { const h = Math.max(0, Math.min(.985, (y - y0) / H)), lg = long(h) * k * trou(p, h); if (lg < .16 * Math.min(1, L)) return; const g = () => (al() + al() - 1) * 8;
    l.push({ o:axe(y), h, phi:p, L:lg, R:long(h), a0:(mix(-3, 50, h ** 1.25) + g()) * DEG, a1:(mix(-29, 40, h ** 1.05) + g()) * DEG, a2:(mix(5, 48, h) + g()) * DEG, roulis:g() * 1.6 * DEG, bende:(al() - .5) * .26, miroir:al() < .5 ? -1 : 1, al:.02 + .98 * al() }); };
  let tour = al() * 6; for (let y = y0; y < y1 - .30 * Math.min(1, L); ) { const h = (y - y0) / H, m = Math.max(3, Math.round(n + (al() - .5) * 2.4)), e = mix(...pas, h) * (.70 + .62 * al()); tour += 2.4 + al();
    for (let i = 0; i < m; i++) if (al() > .10) pose(y + (al() - .5) * .10 * Math.min(1, L), tour + (i + (al() - .5) * .5) / m * 6.283, .72 + .48 * al());
    for (let i = 0; i < 2; i++) if (al() < .62) pose(y + e * (.35 + .35 * al()), al() * 6.283, .30 + .34 * al());   // entre deux étages, des branches plus courtes
    y += e; }
  return l; }

/** Un sapin en tableaux. fin : 0 de près, 1 à quelques mètres. axe : le centre du tronc scanné, sinon on fait aussi le tronc. */
export function monter(espece, fin, axeScan) {
  const E = ESPECES[espece], D = NIVEAU[fin], feuille = lot(), bois = lot(), al = hasard(E.graine + 5), pli = [al() * 6, al() * 6], axe = axeScan || (y => [.022 * y / E.y1 * E.L * Math.sin(y * 1.1 + pli[0]), y, .022 * y / E.y1 * E.L * Math.sin(y * .9 + pli[1])]);
  for (const b of branches(E, axe)) rameau(feuille, b, D);
  { // la flèche : la pousse de l'année, droite, avec sa couronne
    const s = mix(.62, 1.15, lis(1, 14, E.y1)), y = E.y1 - .62 * s, o = axe(y), k = [[0, -.05, .05], [.30, -.15, .15], [.738, -.05, .05]]; for (const a of [.4, .4 + Math.PI / 2]) { const c = [Math.cos(a), 0, Math.sin(a)], i0 = feuille.n; for (const [x, w0, w1] of k) for (const w of [w0, w1]) feuille.point([o[0] + c[0] * w * s, o[1] + x * s, o[2] + c[2] * w * s], unit([c[0] * w * 4, .7, c[2] * w * 4]), uv('F', x, w), [.95, .5, .5], [1e4, 0, 0]); for (let i = 0; i < 2; i++) feuille.carre(i0 + i * 2, i0 + i * 2 + 1, i0 + i * 2 + 2, i0 + i * 2 + 3); } }
  if (E.r) { const N = fin ? 6 : 9, K = Math.max(4, Math.round(E.y1 / (fin ? 1.6 : .8))), Y = [-.3, 0, .12, ...Array.from({ length:K }, (_, i) => .12 + (E.y1 - .5 * Math.min(1, E.L) - .12) * (i + 1) / K)];
    Y.forEach((y, j) => { const c = axe(Math.max(0, y)), r = Math.max(.007, E.r * (1 - Math.max(0, y) / E.y1) ** .82 * (1 + .55 * Math.exp(-Math.max(0, y) / (E.r * 1.6)))); for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, k = 1 + .05 * Math.sin(a * 3 + y * 2) + .03 * Math.sin(a * 5 - y * 3); bois.point([c[0] + Math.cos(a) * r * k, y, c[2] + Math.sin(a) * r * k], [Math.cos(a), .02, Math.sin(a)], [i / N * Math.max(1, Math.round(E.r * 9)), y * 1.1], [mix(.9, .42, lis(0, E.y0 + .5, y)), .5, 0], [1e4, 0, 0]); if (i && j) bois.carre((j - 1) * (N + 1) + i - 1, (j - 1) * (N + 1) + i, j * (N + 1) + i - 1, j * (N + 1) + i); } }); }
  return { rameaux:feuille.rend(), bois:E.r ? bois.rend() : null }; }

const lot = () => { const P = [], N = [], U = [], A = [], V = [], I = []; return { n:0, point(p, n, u, a, v) { P.push(...p); N.push(...n); U.push(...u); A.push(...a); V.push(...v); return this.n++; }, tri(a, b, c) { I.push(a, b, c); }, carre(a, b, c, d) { I.push(a, c, b, b, c, d); },   // a b en bas, c d au-dessus
  rend:() => ({ position:new Float32Array(P), normal:new Float32Array(N), uv:new Float32Array(U), aux:new Float32Array(A), piv:new Float32Array(V), index:P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I) }) }; };

// Une branche, dans son repère : x le long, y de côté (comme dans Blender), h au-dessus. Elle part du tronc, plie sous son poids, et sa pointe se relève.
function rameau(M, { o, h, phi, L, R, a0, a1, a2, roulis, bende, miroir, al }, D) {
  const c = L > 1.55 ? 'A' : L > .88 ? 'B' : 'C', Q = PALME[c], s = L / Q.l, f = [Math.cos(phi), 0, Math.sin(phi)], r = [-f[2], 0, f[0]], ang = t => a0 + (a1 - a0) * lis(0, .5, t) + (a2 - a1) * lis(.45, 1, t), N = 10, C = [[0, 0]], W = .45 * s, ARC = .40;
  for (let i = 0; i < N; i++) { const a = ang((i + .5) / N); C.push([C[i][0] + Math.cos(a) * L / N, C[i][1] + Math.sin(a) * L / N]); }
  const axeY = x => { const p = Q.p; if (x <= p[0][0]) return p[0][3] * x / p[0][0]; for (let i = 1; i < p.length; i++) if (x <= p[i][0] || i === p.length - 1) return mix(p[i - 1][3], p[i][3], (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); };
  // point (x, y, h) de la photo, en mètres, posé dans l'arbre ; droit : 1 pour la frange, qui pend à la verticale
  const lieu = (x, y, haut, droit = 0) => { const t = x / Q.l, k = Math.max(0, Math.min(N - 1e-6, t * N)), i = k | 0, u = C[i][0] + (C[i + 1][0] - C[i][0]) * (t * N - i), v = C[i][1] + (C[i + 1][1] - C[i][1]) * (t * N - i), a = ang(Math.max(0, Math.min(1, t))), ya = axeY(x), z = -(y - ya) * s * miroir, z0 = -ya * s * miroir + bende * t * t * L, n = [-Math.sin(a) * f[0], Math.cos(a), -Math.sin(a) * f[2]], cr = Math.cos(roulis), sr = Math.sin(roulis);
    const g = [0, 1, 2].map(j => r[j] * cr + n[j] * sr), n2 = [0, 1, 2].map(j => n[j] * cr - r[j] * sr), e = droit ? unit([0, 1, 2].map(j => n2[j] * .3 + (j === 1 ? .7 : 0))) : n2, d = haut * s, b = ARC * z * z / W;
    return { p:[0, 1, 2].map(j => o[j] + f[j] * u + (j === 1 ? v : 0) + r[j] * z0 + g[j] * z + e[j] * d - n2[j] * b), n:unit([0, 1, 2].map(j => n2[j] + g[j] * 2 * ARC * z / W)) }; };
  // l'intérieur de l'arbre est sombre, et le bas l'est plus que la cime
  const ombre = p => { const q = Math.hypot(p[0] - o[0], p[2] - o[2]) / Math.max(.2, R * .92); return Math.min(1, .40 + .60 * lis(.05, .9, q)) * mix(.84, 1, lis(0, .7, h)); }, vent = p => Math.min(1, Math.hypot(p[0] - o[0], p[2] - o[2]) / 2) * mix(.4, 1, h);
  const dehors = n => unit([0, 1, 2].map(j => n[j] * .8 + f[j] * .28 + (j === 1 ? .12 : 0))), met = (q, n, u, k = 1) => M.point(q.p, n, u, [ombre(q.p) * k, al, vent(q.p)], o);
  // la palme : deux pans de chaque côté de la tige, quatre de près
  const st = D.palme[c], col = D.plis ? [0, .5, 1, 1.5, 2] : [0, 1, 2], nc = col.length, i0 = M.n;
  st.forEach(([x, y1, y2], i) => { const ya = Math.max(y1 + .01, Math.min(y2 - .01, axeY(x))); for (const k of col) { const y = k < 1 ? mix(y1, ya, k) : mix(ya, y2, k - 1), q = lieu(x, y, 0); met(q, dehors(q.n), uv(c, x, y)); }
    if (i) for (let j = 0; j < nc - 1; j++) { const a = i0 + (i - 1) * nc + j, b = a + 1, d = a + nc, e = d + 1; miroir > 0 ? (M.tri(a, d, b), M.tri(b, d, e)) : (M.tri(a, b, d), M.tri(b, e, d)); } });
  // la frange, sous la tige : le bout de la photo, à la longueur de la branche
  const dx = 2.04 - Q.l, nf = unit([f[0] * .55, .62, f[2] * .55]), ech = c === 'C' ? .8 : 1; let prec = -1; const fr = D.frange.map(p => [...p]); { const k = fr.findIndex(p => p[0] > dx + .10); if (k > 0) { const a = fr[k - 1], b = fr[k], t = (dx + .10 - a[0]) / (b[0] - a[0]); if (t > 0) { a[1] = mix(a[1], b[1], t); a[2] = mix(a[2], b[2], t); a[0] = dx + .10; } fr.splice(0, k - 1); } }
  for (const [x, z0, z1] of fr) { const X = x - dx, y = axeY(X), a = met(lieu(X, y, z0 * ech, 1), nf, uv('Ac', x, z0), .72); met(lieu(X, y, z1 * ech, 1), nf, uv('Ac', x, z1)); if (prec >= 0) M.carre(prec, a, prec + 1, a + 1); prec = a; }
  // en travers : la même frange vue de face, plus étroite vers la pointe
  for (const t of D.travers) { const X = t * Q.l, k = st.findIndex(p => p[0] > X), a = st[Math.max(1, k) - 1], b = st[Math.max(1, k)], q = (X - a[0]) / (b[0] - a[0]), l1 = mix(a[1], b[1], q), l2 = mix(a[2], b[2], q), w = Math.min(1, (l2 - l1) * 1.04), m = (l1 + l2) / 2; prec = -1;
    for (const [y, z0, z1] of D.plis ? TRAVERS : [TRAVERS[0], TRAVERS[1], TRAVERS[3], TRAVERS[4]]) { const Y = m + (y + .025) * w, e = Math.min(1, w * 1.25), i = met(lieu(X, Y, z0 * e, 1), nf, uv('Af', y, z0), .70); met(lieu(X, Y, z1 * e, 1), nf, uv('Af', y, z1)); if (prec >= 0) M.carre(prec, i, prec + 1, i + 1); prec = i; } }
  // la tige, en volume, dans la bande d'écorce de l'image
  if (D.tige) { const K = c === 'C' ? 2 : 4, r0 = .005 + .006 * L; let p = -1; for (let i = 0; i <= K; i++) { const X = i / K * Q.l * .72, q = lieu(X, axeY(X), 0), e = r0 * (1 - .72 * i / K), a = M.n; for (let j = 0; j <= 3; j++) { const b = j / 3 * 6.2832, n = [0, 1, 2].map(m => q.n[m] * Math.sin(b) + r[m] * Math.cos(b)); M.point(q.p.map((v, m) => v + n[m] * e), n, [(1460 + 570 * i / K) / COTE, (1672 + 16 * j / 3) / COTE], [ombre(q.p) * .9, al, vent(q.p)], o); if (i && j) M.carre(p + j - 1, p + j, a + j - 1, a + j); } p = a; } } }
