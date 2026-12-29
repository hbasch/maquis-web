// Où l'on travaille et ce qui arrête les pas. Repère three : x à droite, z vers le premier plan, en mètres.
const A = -32 * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A);
export const abri = (x, y) => [ca * x - sa * y - 6.6, -(sa * x + ca * y + 4.2)]; // repère de l'abri : x le long de la façade, y vers le fond
export const dansAbri = (x, z) => { const u = x + 6.6, v = -z - 4.2; return [ca * u + sa * v, ca * v - sa * u]; }; // l'inverse
/** L'entrée, à gauche de la toile. Ce qui est au fond de l'abri, vu de dehors à travers un mur ou la toile : c'est elle que le repère montre. */
export const OUVERTURE = abri(.02, -.30);
export function parEntree(cx, cz, x, z) { const [u, v] = dansAbri(x, z), [a, b] = dansAbri(cx, cz); if (!(Math.abs(u) < 2.9 && v > .35 && v < 3) || Math.abs(a) < 2.9 && b > -.05 && b < 3) return false; const k = a - (u - a) * b / (v - b); return !(b < 0 && k > -.80 && k < .85); }
export const RY_ABRI = A; // un objet posé avec cette rotation suit la façade
export const N_BILLETS = 5, COUPES = N_BILLETS - 1, LONG = .42;
export const SCIE = { x:.2, z:3.5, haut:.72, r:.112, recul:1.05 };
export const avance = n => -n * LONG / 2; // après chaque coupe on pousse la bille d'un demi-rondin : ce qu'il en reste est toujours au milieu du chevalet
export const coupeX = n => SCIE.x + (n + 1 - N_BILLETS / 2) * LONG + avance(n); // où passe la lame pour la coupe n
export const BILLOT = { x:1.75, z:1.35, haut:.46, px:2.93, pz:1.55 };
export const HACHE = [BILLOT.x + .40, BILLOT.z + .16]; // la hache attend debout contre le billot
export const POSTE = [BILLOT.x + .74, BILLOT.z + .10]; // où l'on se tient pour poser un rondin dessus
// le tas de bûches : contre le mur de côté, sous l'avancée du toit, face au feu et à la table ; trois puis deux, entre deux piquets, sur deux perches qui les gardent de la terre
export const AIDE = { p:[1.36, 2.00], loin:[1.02, 2.62] }; // où Paulo pose les rondins sur le billot, et où il attend que la hache ait fini
export const SKIS = { u:3.05, v:.10 }; // en novembre, deux paires debout contre le mur, au coin de l'abri, entre le poteau et le bois de l'hiver (reel/skis.js)
export const PILE = { p:abri(3.24, 1.25), porte:abri(4.06, 1.20), attend:abri(4.85, .30), cote:[[-2.43, -3.85], [-3.23, -2.72]] /* à côté de celui qui reste devant */, r:A, x:3.24, y:1.25, pas:.235 };
export const casePile = n => { let l = 0, k = 3; while (n >= k) { n -= k; k = ++l % 2 ? 2 : 3; } const [x, z] = abri(PILE.x + ((n * 7 + l * 3) % 5 - 2) * .012, PILE.y + (n - (k - 1) / 2) * PILE.pas); return { x, z, y:.10 + l * .15 }; };
export const ROULEAU = abri(1.95, -.72), DEROULE = [abri(1.95, -1.14), abri(1.95, -.70)], TOILE = { x0:1.0, x1:2.9, haut:2.12, bas:.42, y:-.10 };
// quatre clous : deux par poteau ; on se tient à côté du poteau, pas dans les pierres
export const CLOUS = [[1.0, 1.60, .52, -.74], [2.9, 1.60, 3.22, -.76], [1.0, 1.12, .52, -.74], [2.9, 1.12, 3.22, -.76]].map(([x, y, a, b]) => ({ p:abri(x, -.115), y, pied:abri(a, b), lx:x }));
/** Les deux clous des joueurs, au fond de l'abri, entre les lits : le clou, sa hauteur, le haut du dos du sac contre les rondins, et où l'on se tient. */
export const MUSETTES = [[-1.09, -1.09], [.03, .26]].map(([u, a]) => ({ p:abri(u, 2.878), y:1.58, sac:abri(u, 2.912), pied:abri(a, 2.40) }));
/** La boîte de Paulo, au fond de l'abri, entre sa musette et le second lit (reel/boite.js). u : sa place le long du mur ; y : le dessus de la planchette ; p : où elle est ; pied : où l'on se tient pour la prendre. */
export const BOITE = { u:-.44, y:1.16, p:abri(-.47, 2.86), pied:abri(-.99, 2.42) };
export const POTEAUX = [abri(-.95, 0), abri(1.0, 0)]; // de part et d'autre de l'entrée de l'abri
export const FEU = { x:3.3, z:-1, buche:[2.98, .58], seau:[1.72, -.30] };
/** Où les joueurs s'assoient à la veillée : l'hôte sur le rondin libre, l'invité sur celui d'Émile. */
export const SIEGES = [[3.75, .30], [4.93, -.45]];
export const NOYAU = [abri(-.6, 1.0), abri(1.6, 1.2), abri(-1.9, .9)]; // au sec sous le toit
export const VEILLE = { Robert:[2.64, -.46], Marcel:[4.75, -.45], Inconnu:[4.2, -2.35], Leon:[2.35, -2.2], Susz:[1.55, -1.45], Boby:[4.5, .15] };
export const ABRITE = { Leon:abri(-1.35, 1.35), Susz:abri(-.45, .80), Inconnu:abri(-2.0, .8), Boby:abri(1.75, 1.0), Marcel:abri(.45, 1.35), Robert:abri(2.45, .75) }; // à couvert quand l'avion passe
/** L'arbre du pic noir, au bout de l'abri : un sapin mort debout, qu'on voit du feu, de la table et de la scie. face : le côté percé (angle, de x vers z) ; cote : celui où il s'accroche, de profil pour qui est au camp. trous : [angle depuis face, hauteur, demi-largeur, demi-hauteur, profondeur] ;
 *  loge : l'ancien nid, tout en haut ; tape : où il s'accroche ; bois : ce qui est tombé au pied, bien sec. [x, z] */
export const PIC = { p:[-12.4, -6.4], haut:6.1, face:1.1, cote:1.6, tape:3.42, rayon:y => .108 + .082 * Math.max(0, 1 - y / 6.1) ** 1.15, axe:y => [.055 * Math.sin(y * .62) + .016 * y, .045 * Math.sin(y * .75 + 1) - .038 - .020 * y], trous:[[.06, .66, .052, .135, .080], [-.42, 1.04, .046, .105, .070], [.34, 1.22, .050, .150, .085], [-.10, 1.66, .044, .090, .065], [.22, 2.06, .050, .170, .085], [-.34, 2.40, .040, .085, .060], [.02, 2.78, .046, .120, .075]], loge:[-.62, 4.62, .046, .062, .095], bois:[[-11.85, -5.35], [-13.15, -5.55], [-12.85, -7.40]] };
const seg = (a, b, r) => ({ ax:a[0], az:a[1], bx:b[0], bz:b[1], r });
/** Autour du four : la cuve, la virole posée par terre, le couvercle debout, le sac renversé. */
const four = () => { const { p:[x, z], r, vers:[a, b], vide:[p, q], rv } = CHARBON, at = (u, v) => [x + a * u - b * v, z + b * u + a * v]; return [{ ...seg([x, z], [x, z], r), y:1 }, seg(at(CHARBON.virole, 0), at(CHARBON.virole, 0), 1.10), seg(at(-.50, -1.40), at(.50, -1.40), .20), seg([p, q], [p + Math.sin(rv) * .5, q + Math.cos(rv) * .5], .18)]; };
/** La lessive sur sa corde : on en fait le tour, on ne passe pas à travers une couverture. En novembre elle est rentrée (histoire_vue.js). */
export const LINGE = seg([-1.95, -4.67], [1.44, -5.20], .10), pose = (l, o, on) => { const i = l.indexOf(o); if (on && i < 0) l.push(o); else if (!on && i >= 0) l.splice(i, 1); };
export function obstacles(plan) {
  const l = [LINGE, seg([0, -1.25], [0, 1.05], .62), seg([0, -1.35], [0, 1.25], .55), seg([-.88, -1.4], [-.88, 1.25], .20), seg([.88, -1.4], [.88, 1.25], .20),
    seg([FEU.x, FEU.z], [FEU.x, FEU.z], .74), seg([4.8, -1.4], [4.8, -1.4], .42), seg([5.35, -1.02], [5.35, -1.02], .18), seg([5.65, -.15], [5.95, -.15], .22), seg([BILLOT.x, BILLOT.z], [BILLOT.x, BILLOT.z], .34), seg([-2.15, 1.35], [-2.15, 1.35], .36), seg([-4.28, -1.92], [-4.28, -1.92], .34) /* contre les caisses : devant l'entrée, il fermait le passage avec le vieux tas */,
    seg([-3.75, -1.6], [-3.4, -1.55], .30), seg([-3.0, -2.0], [-3.0, -2.0], .36), seg([-5.72, -.35], [-5.72, -1.75], .36), seg([SCIE.x - .8, SCIE.z], [SCIE.x + .8, SCIE.z], .34),
    ...[seg(abri(-2.9, 3), abri(2.9, 3), .15), seg(abri(-2.9, .1), abri(-2.9, 3), .15), seg(abri(2.9, .1), abri(2.9, 3), .15), seg(abri(-2.8, -.12), abri(-1.15, -.12), .34)].map(o => ({ ...o, haut:1, abri:1 })), seg(abri(-.95, 0), abri(-.95, 0), .12), seg(abri(1.0, 0), abri(1.0, 0), .12), seg(abri(1.45, -.25), abri(2.6, -.25), .24), seg(abri(PILE.x, PILE.y - .32), abri(PILE.x, PILE.y + .32), .22),
    seg(abri(-3.15, 3.32), abri(3.15, 3.32), .15), ...[-3.2, 3.2].map(u => seg(abri(u, 1.75), abri(u, 3.32), .13)), // derrière et sur les côtés, la tôle descend sous la tête : on passe au large
    ...[-2, -.4, 1.2].map(u => seg(abri(u, 1.44), abri(u, 2.8), .38)), seg([.6, -3.05], [6.3, -3.0], .55), ...EGLANTIERS.map(q => seg(q, q, .48)), ...four(), seg(PIC.p, PIC.p, .21)];
  for (const [k, L] of Object.entries(plan.inst)) { const r = { heros:.27, grand:.24, loin:.24, fond:.24, hetre:.17, jeune:.12 }[k.replace(/\d$/, '')]; if (r) for (const i of L) if (Math.hypot(i[0], i[2]) < 26) l.push({ ...seg([i[0], i[2]], [i[0], i[2]], r * i[4]), haut:1 }); if (k.startsWith('bloc') && !plan.enfouis) /* sous la neige, aucun rocher ne dépasse : rien à contourner */ for (const i of L) if (i[4] > .24 && Math.hypot(i[0], i[2]) < 20) l.push(seg([i[0], i[2]], [i[0], i[2]], i[4] * .9)); }
  return l;
}
/** La toile une fois clouée : elle n'arrête pas les pas (le bas reste ouvert par endroits), elle arrête la caméra. */
/** Le blessé de la dernière nuit, sur son brancard le long de la table : la tête vers le bas du camp, les pieds vers le haut du bois, par où l'on part. */
export const BRANCARD = { x:-1.95, z:-.58, r:-Math.PI / 2 }, DEMI = { B:1.36, C:1.125, c:.96 }, ECART = { B:2.72, C:2.25, c:2.25 }; // DEMI : du milieu à l'homme qui le prend à terre. ECART : d'un porteur à l'autre ; au brancard, la tête du blessé ne touche pas celui qui suit
/** Où se mettre aux deux bouts d'une charge longue, posée ou tenue : d'abord le bout de la tête. Une grosse caisse est plus courte. */
export const bouts = o => [1, -1].map(k => [o.x + Math.cos(o.r || 0) * (DEMI[o.k] || 1.125) * k, o.z - Math.sin(o.r || 0) * (DEMI[o.k] || 1.125) * k]);
/** Le tronc posé se prend de côté, à PRISE du milieu : l'un devant, l'autre derrière, du même bord. Il ira sur l'épaule droite, et l'on aura le chevalet devant soi. d : vers où l'on ira ; w : du tronc vers les hommes ; vers, face : où l'on regarde en se baissant, puis debout. */
export const PRISE = .80;
export function aCote(o) {
  const u = [Math.cos(o.r || 0), -Math.sin(o.r || 0)], s = u[0] * (SCIE.x - o.x) + u[1] * (SCIE.z - o.z) < 0 ? -1 : 1, d = [u[0] * s, u[1] * s], w = [d[1], -d[0]];
  return { d, w, vers:Math.atan2(-w[0], -w[1]), face:Math.atan2(d[0], d[1]), p:[1, -1].map(k => [o.x + d[0] * PRISE * k + w[0] * .44, o.z + d[1] * PRISE * k + w[1] * .44]) };
}
/** Les deux places autour d'une lourde charge et vers où l'on regarde en se baissant : [x, z, angle]. */
export const postes = o => { if (o.k === 'T') { const A = aCote(o); return A.p.map(p => [...p, A.vers]); } return bouts(o).map(([x, z]) => [x, z, Math.atan2(o.x - x, o.z - z)]); };
/** La place qui reste quand quelqu'un, en q, tient déjà l'autre bout. */
export const enFace = (o, q) => postes(o).sort((a, b) => Math.hypot(b[0] - q[0], b[1] - q[1]) - Math.hypot(a[0] - q[0], a[1] - q[1]))[0];
/** De (x, z) jusqu'au bout [X, Z] d'une lourde charge à terre (brancard, container, grosse caisse) en passant à côté d'elle, jamais par-dessus : les points à prendre, le dernier étant ce bout. cote : le bord où passer quand on est dans son axe. Un tronc se prend de côté, on y va tout droit. */
export function tour(o, x, z, [X, Z], cote = 1) {
  const D = Math.hypot(X - o.x, Z - o.z) || 1, u = [(X - o.x) / D, (Z - o.z) / D], a = (x - o.x) * u[0] + (z - o.z) * u[1], b = (x - o.x) * u[1] - (z - o.z) * u[0], s = .88 * (Math.abs(b) < .2 ? cote : Math.sign(b)) /* assez loin pour ne pas buter sur celui qui tient déjà l'autre bout */, P = (a, b) => [o.x + u[0] * a + u[1] * b, o.z + u[1] * a - u[0] * b];
  if (o.k === 'T' || a > D - .35) return [[X, Z]]; return [...Math.abs(b) < .74 ? [P(Math.max(Math.round(a * 2) / 2, -D), s)] : [], P(D * .95, s), [X, Z]];
}
/** Les lourdes charges posées à terre, qu'on n'enjambe pas (brancard, container, grosse caisse) : demi-longueur, demi-largeur. Rangées sous la toile, il faut pouvoir en ressortir : elles n'arrêtent personne. */
const MASSE = { B:[.95, .26], C:[.875, .17], c:[.475, .20], S:[.64, .05] /* la scie laissée dans le bois */ }, A_TERRE = { sol:1, attend:1, camion:1 };
export const masses = lo => lo.filter(o => MASSE[o.k] && (o.gros || o.k !== 'c') && A_TERRE[o.e]);
/** Un point dans le repère d'une charge : le long d'elle, et de côté. */
export const dans = (o, x, z) => { const u = Math.cos(o.r || 0), w = -Math.sin(o.r || 0), X = x - o.x, Z = z - o.z; return [X * u + Z * w, X * w - Z * u]; };
const hors = (o, a, b) => { const u = Math.cos(o.r || 0), w = -Math.sin(o.r || 0); return [o.x + u * a + w * b, o.z + w * a - u * b]; };
/** On bute contre elles : (x, z) ramené au bord, sauf pour celui qui en tient un bout. */
export function bute(l, x, z, qui, r = .22) {
  for (const o of l) { if (o.p === qui) continue; const [t, w] = MASSE[o.k], [a, b] = dans(o, x, z), q = Math.max(w - t, Math.min(t - w, a)), d = Math.hypot(a - q, b), m = w + r; if (d < m && d > 1e-4) [x, z] = hors(o, q + (a - q) / d * m, b / d * m); } return [x, z];
}
/** Le segment de A à B entre-t-il dans le rectangle |a| < T, |b| < W ? */
const traverse = (A, B, T, W) => { let t0 = 0, t1 = 1; for (const [p, q, m] of [[A[0], B[0], T], [A[1], B[1], W]]) { const d = q - p; if (Math.abs(d) < 1e-6) { if (Math.abs(p) >= m) return false; continue; } const u = (-m - p) / d, v = (m - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 < t1 - 1e-4; };
/** Pour aller de (x, z) vers but sans marcher sur l'une d'elles : but, ou le coin à contourner d'abord, celui qui rallonge le moins. */
export function evite(l, x, z, but) {
  for (const o of l) {
    const [t, w] = MASSE[o.k], T = t + .16, W = w + .16, A = dans(o, x, z), B = dans(o, but[0], but[1]); if (Math.abs(B[0]) < T && Math.abs(B[1]) < W || !traverse(A, B, T, W)) continue;
    if (Math.abs(A[0]) < T && Math.abs(A[1]) < W) return hors(o, A[0], (A[1] < 0 ? -1 : 1) * (w + .40)); // déjà contre elle : on s'en écarte d'abord
    let m = 1e9, r = null; for (const a of [-1, 1]) for (const b of [-1, 1]) { const C = [a * (t + .34), b * (w + .34)]; if (traverse(A, C, T, W)) continue; const d = Math.hypot(C[0] - A[0], C[1] - A[1]) + Math.hypot(B[0] - C[0], B[1] - C[1]) + (traverse(C, B, T, W) ? .8 : 0); if (d < m) { m = d; r = C; } }
    if (r) return hors(o, r[0], r[1]);
  } return but;
}
/** L'homme du camp a-t-il l'autre bout en main ? On lève quand il est au plus bas. A : celui qui tient déjà ; M : lui, sa place et où il en est quand il se baisse (sans quoi on compte le temps). */
export function tientAussi(o, A, M, dt) {
  o.ta = (o.ta || 0) + dt; const [x, z] = o.k === 'B' ? bouts(o)[1] : enFace(o, A); o.tb = M && Math.hypot(M[0] - x, M[1] - z) < .45 ? (o.tb || 0) + dt : 0;
  return (M?.[3] == null ? o.tb > .62 : o.tb && M[3] >= .44) || o.ta > 11;
}
export const obstacleToile = () => ({ ...seg(abri(1.02, -.16), abri(2.88, -.16), .06), abri:1 });
const pres = (o, x, z) => { const dx = o.bx - o.ax, dz = o.bz - o.az, q = dx * dx + dz * dz, t = q ? Math.max(0, Math.min(1, ((x - o.ax) * dx + (z - o.az) * dz) / q)) : 0; return [x - o.ax - dx * t, z - o.az - dz * t]; };
export function pousse(l, x, z, r = .26) { for (let k = 0; k < 2; k++) for (const o of l) { const [dx, dz] = pres(o, x, z), d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 1e-4) { x += dx / d * (m - d); z += dz / d * (m - d); } } const R = Math.hypot(x, z); if (l.borne) [x, z] = l.borne(x, z); else if (R > 15) { x *= 15 / R; z *= 15 / R; } return [x, z]; }
export const libre = (l, x, z, r) => l.every(o => { const [dx, dz] = pres(o, x, z); return Math.hypot(dx, dz) > o.r + r; });
/** Les mêmes obstacles sans la limite du camp : passé le haut du chemin, elle ramenait d'un coup ceux qui s'en vont. */
export const horsBord = l => { if (l.hors?.n !== l.length) { const q = [...l]; q.borne = (x, z) => [x, z]; l.hors = { n:l.length, q }; } return l.hors.q; };
/** Ce qui est petit (une souche, un poteau, un jeune tronc), la carte des pas le saute : on le frôle au lieu de passer au travers. */
export function frole(l, x, z, r = .13) { for (const o of l) { if (o.r > .35 || Math.hypot(o.bx - o.ax, o.bz - o.az) > .3) continue; const [dx, dz] = pres(o, x, z), d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 1e-4) { x += dx / d * (m - d); z += dz / d * (m - d); } } return [x, z]; }
/** Peut-on aller tout droit d'un point à l'autre, sans toucher un arbre ni un rocher ? */
export const voie = (l, x0, z0, x1, z1, r = .18) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .15)); for (let i = 1; i <= n; i++) if (!libre(l, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, r)) return false; return true; };
/** Les derniers pas du premier porteur, un tous les vingt centimètres. */
const trace = (P, A) => { const T = P.t ||= [], n = T.at(-1); if (!n || Math.hypot(n[0] - A.x, n[1] - A.z) > .2) { T.push([A.x, A.z]); if (T.length > 90) T.shift(); } return T; };
/** Un rocher les sépare : celui qui suit va au plus récent de ces pas qu'il peut rejoindre tout droit. */
const repasse = (l, T, x, z) => { let i = T.length - 1; while (i > 0 && !voie(l, x, z, ...T[i])) i--; return T[i]; };
/** Un brancard, un container, un tronc : celui qui a pris l'autre bout (B) suit le premier (A) à la longueur de la charge (D), comme une remorque ; autour : le tour des poteaux de l'entrée. Une pile de bois, un arbre les sépare ? Il repasse où le premier est passé, sans tirer la charge à travers, et ses propres pas ne comptent plus : sinon chacun tire de son côté, et rien ne bouge. */
export function remorque(l, P, A, B, dt, D, vif, autour) {
  const T = trace(P, A), dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1; let R;
  if (d > D + .25 && !voie(l, B.x, B.z, A.x, A.z)) { const [x, z] = Math.hypot(B.x - P.x, B.z - P.z) < .5 ? [P.x, P.z] : [B.x, B.z], [X, Z] = repasse(l, T, x, z), m = Math.hypot(X - x, Z - z) || 1, k = Math.min(1, 1.9 * dt / m); R = [x + (X - x) * k, z + (Z - z) * k]; }
  else { const m = (d - D) * (1 - Math.exp(-dt * vif)); R = [B.x - dx / d * m, B.z - dz / d * m]; if (autour) R = autour(...R); }
  R = pousse(l, ...R, .2); P.x = R[0]; P.z = R[1]; return R;
}
/** Une caisse à cordes se porte côte à côte, une poignée chacun. Où se met le second (B) : à la hauteur du premier (A), du côté où il est venu (P.s) ; si un arbre s'y trouve, un peu en arrière. Un rocher les sépare ? Il repasse où le premier est passé (P.t, ses derniers pas), au lieu de tirer la caisse à travers. Il peut marcher aussi, mais c'est le premier qui mène : ses pas à lui comptent pour un tiers, sinon chacun tire de son côté du rocher. */
export const CORDES = 1.66;
export function cotea(tous, P, A, B, dt, vif = 6) {
  const D = CORDES, T = trace(P, A), tour = a => Math.atan2(Math.sin(a), Math.cos(a)), l = tous.filter(o => { const [x, z] = pres(o, A.x, A.z); return Math.hypot(x, z) < o.r + 4; }); l.borne = tous.borne;
  let { x:bx, z:bz } = B; const gx = bx - P.x, gz = bz - P.z; if (Math.hypot(gx, gz) < .5) { const k = P.bloc ? 0 : .35; bx = P.x + gx * k; bz = P.z + gz * k; } // le premier tour, P.x n'est pas un nombre : rien à retenir
  const dx = bx - A.x, dz = bz - A.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz), en = (q, e = D) => [A.x + Math.sin(q) * e, A.z + Math.cos(q) * e]; P.s ??= tour(a - A.ry) >= 0 ? 1 : -1; if (Math.abs(tour(A.ry + P.s * Math.PI / 2 - a)) > 2.5) P.s = -P.s;
  const q = [0, .35, .7, 1.05, 1.4].map(k => A.ry + P.s * (Math.PI / 2 + k)).find(q => voie(l, A.x, A.z, ...en(q))); let Q = q == null ? null : en(q); for (let i = T.length - 1, s = 0; !Q && i > 0; i--) if ((s += Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1])) >= D) Q = T[i - 1];
  const vers = (x, z, v) => { const X = x - bx, Z = z - bz, m = Math.hypot(X, Z), k = m > v * dt ? v * dt / m : 1; return [bx + X * k, bz + Z * k]; }; let R; P.bloc = !(Q && voie(l, bx, bz, ...Q));
  if (!P.bloc) { const w = q == null ? 0 : tour(q - a), m = 2 * dt; R = q == null ? Q : en(a + Math.max(-m, Math.min(m, w)), d + (D - d) * (1 - Math.exp(-dt * vif))); if (!libre(l, ...R, .19)) R = Q; R = vers(...R, 2.4); }
  else R = vers(...repasse(l, T, bx, bz), 1.9);
  R = pousse(l, ...R, .2); P.x = R[0]; P.z = R[1]; return R;
}
/** Carte des chemins : distance au but, case par case ; chacun descend la pente en contournant les obstacles. Elle couvre toute la clairière (jusqu'à z = 14) : quand elle s'arrêtait à 10,75 m, celui qui allait d'un feu à l'autre remontait d'abord jusqu'à son bord, et restait coincé contre un container. */
const M = 124, PAS = .25, O = -14, ic = v => Math.max(0, Math.min(M - 1, Math.round((v - O) / PAS)));
/** Ses bords ; surCarte : ce point y est-il, à m près ? caseDe : tant qu'un but reste dans la même case, la carte est bonne. */
export const CARTE = [O, O + (M - 1) * PAS], surCarte = (x, z, m = 0) => Math.min(x, z) > CARTE[0] - m && Math.max(x, z) < CARTE[1] + m, caseDe = ([x, z]) => ic(z) * M + ic(x);
/** Ce que coûte chaque case : 1 libre, 30 dans un obstacle. On ne regarde que les cases autour de chacun. */
function durete(l) { const g = new Uint8Array(M * M).fill(1); for (const o of l) { const m = o.r + .24, i0 = ic(Math.min(o.ax, o.bx) - m), i1 = ic(Math.max(o.ax, o.bx) + m), j0 = ic(Math.min(o.az, o.bz) - m), j1 = ic(Math.max(o.az, o.bz) + m); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const [dx, dz] = pres(o, O + i * PAS, O + j * PAS); if (dx * dx + dz * dz <= m * m) g[j * M + i] = 30; } } return g; }
/** Ce que coûte la marche depuis chaque case jusqu'à un point, en cases. */
function champ(l, but) {
  const dur = l.dur ||= durete(l), N = M * M, D = new Float32Array(N).fill(1e9), file = new Int32Array(N), dedans = new Uint8Array(N), b = ic(but[1]) * M + ic(but[0]); let a = 0, n = 1; D[b] = 0; file[0] = b; dedans[b] = 1;
  while (n) { const i = file[a], x0 = i % M, z0 = i / M | 0, d = D[i]; a = (a + 1) % N; n--; dedans[i] = 0; for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { const x = x0 + dx, z = z0 + dz; if (x < 0 || z < 0 || x >= M || z >= M) continue; const j = z * M + x, c = d + (dx && dz ? Math.SQRT2 : 1) * dur[j]; if (c < D[j] - 1e-3) { D[j] = c; if (!dedans[j]) { dedans[j] = 1; file[(a + n++) % N] = j; } } } }
  return D;
}
export function chemin(l, but) {
  const D = champ(l, but), droit = (x, z, u, v) => { for (let k = 1; k < 4; k++) if (!libre(l, x + (u - x) * k / 3, z + (v - z) * k / 3, .2)) return false; return true; };
  return (x, z) => {
    if (!surCarte(x, z) && !surCarte(...but)) return but; // plus haut dans le bois, sans carte : tout droit
    const X = ic(x), Z = ic(z), C = []; for (let dx = -2; dx < 3; dx++) for (let dz = -2; dz < 3; dz++) { const a = X + dx, c = Z + dz; if (a >= 0 && c >= 0 && a < M && c < M) C.push([D[c * M + a], O + a * PAS, O + c * PAS]); }
    if (!C.length) return [x, z]; C.sort((a, b) => a[0] - b[0]); if (!C[0][0]) return but; // arrivé à sa case, droit au but : il peut être hors de la carte des pas, comme le bout du dernier container
    const q = C.find(([, u, v]) => droit(x, z, u, v)) || C[0]; return [q[1], q[2]]; // jamais la case d'en face, de l'autre côté d'un rondin ou d'une rangée de pierres : on resterait contre
  };
}
/** La distance à pied depuis un point, obstacles contournés, en mètres ; ce qui est hors d'atteinte paraît très loin. */
export function apied(l, de) {
  const D = champ(l, de); return (x, z) => { if (Math.abs(x) > 11 || Math.abs(z) > 11) return 1e3; const X = ic(x), Z = ic(z); let m = 1e9; for (let dx = -3; dx < 4; dx++) for (let dz = -3; dz < 4; dz++) { const a = X + dx, c = Z + dz; if (a >= 0 && c >= 0 && a < M && c < M) m = Math.min(m, D[c * M + a]); } return m * PAS; };
}
// ---------- journées 2 et 3 : la ferme, la source, la fougère, les lits
export const SENTIER = [-2.5, 12.2]; // le sentier qui descend vers la route forestière et la ferme d'Henry
export const SOURCE = { x:9.0, z:5.4, p:[8.35, 4.85] }; // l'eau, et où l'on se tient pour puiser
export const FOUGERE = { x:-9.2, z:5.0, p:[-8.4, 4.5] };
export const MARMITE = { x:3.3, z:-1.0, p:[2.42, -.62] }; // la marmite pend au-dessus du feu
export const LITS = [{ p:abri(-1.05, .95), b:n => abri(-2.0, 1.35 + n * .32) }, { p:abri(.35, .95), b:n => abri(1.2, 1.55 + n * .32) }];
export const CAISSES = [[4.55, 1.25], [5.15, .55], [3.95, 1.75]];
export const COUTEAU = [8.15, 4.35];
export const BILLETS3 = [[2.75, 2.55], [3.15, 2.95]];
export const PLACES = { matin:[[2.25, .85], [3.25, 1.0]] }; // où chacun se réveille
// ---------- la récolte de l'arrivée : le sapin mort au bord de la clairière, la litière au fond de l'abri, le tas de bois derrière le feu
const FX = .28, FZ = .96; // par où tombe l'arbre : en s'éloignant du camp et de celui qui frappe
export const GLISSE = .60; // en se brisant, la bille saute de la souche et s'arrête là : de quoi se baisser entre les deux sans avoir le nez dans le bois
export const SAPIN = { x:3.3, z:8.4, f:[FX, FZ], a:Math.atan2(FX, FZ), ry:Math.atan2(-FZ, FX), haut:8.1, entaille:.45, r:.125, pied:[3.3 - FX * 1.0, 8.4 - FZ * 1.0], bille:[3.3 + FX * (GLISSE + 1.05), 8.4 + FZ * (GLISSE + 1.05)], tete:[2.55, 7.6] };
// le lièvre : sa piste traverse le bord du camp, passe entre les troncs et finit au collet de Gaspard ; on le pose sur la table, Marcel s'en charge
export const LIEVRE = { p:[-9.62, 9.86], ry:2.2, piquet:[-9.98, 9.60], piste:[[-1.7, 5.75], [-2.9, 6.05], [-4.0, 6.75], [-4.75, 7.9], [-5.9, 8.75], [-7.1, 8.95], [-8.2, 9.5], [-9.35, 9.78]], table:[-1.38, .42], pose:[-.12, .42] };
export const creuse = n => 1 - (1 - n) ** 1.6; // la profondeur de l'entaille : les premiers coups mordent bien plus que les derniers
export const auSol = d => [SAPIN.x + FX * d, SAPIN.z + FZ * d]; // un point de l'arbre couché, à d mètres de la souche
export const CASSEES = [[2.7, .75], [3.5, -.7], [4.3, .8], [5.1, -.75], [5.9, .6], [6.6, -.55]].map(([d, l]) => { const [x, z] = auSol(d); return [x + FZ * l, z - FX * l]; }); // ce qui casse en tombant
export const LITIERE = { p:abri(-.4, .75), x0:-2.55, x1:2.45, y0:1.35, y1:2.75 };
export const TAS = [3.1, -2.12];
export const EGLANTIERS = [[-11.5, -3.5], [9.5, -8.5], [9.5, 7.5], [-12, 2], [6.5, -11]]; // des buissons à baies rouges, loin du feu : on les trouve en s'éloignant
// le four des charbonniers, derrière les petits sapins du côté du poêle : la cuve, le côté où s'appuie la virole haute, le sac renversé et vers où il a versé, le sac plein, et où on le pose, près du feu
export const CHARBON = { p:[10, -3.9], r:1.12, vers:[.615, -.788], virole:2.42, vide:[10.62, -2.32], rv:-.62, sac:[9.02, -2.62], pose:[5.05, -2.02] };
/** La halte de la fin, dans le bois, au-dessus du ruisseau : son milieu, le cap de l'objectif. enHalte(u, v) : u mètres vers la droite de l'image, v vers le fond. */
export const HALTE = { o:[-16.7, -16.4], cap:-.4 };
export const enHalte = (u, v) => { const s = Math.sin(HALTE.cap), c = Math.cos(HALTE.cap); return [HALTE.o[0] - c * u + s * v, HALTE.o[1] + s * u + c * v]; };
