// Où l'on travaille et ce qui arrête les pas. Repère three : x à droite, z vers le premier plan, en mètres.
const A = -32 * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A);
export const abri = (x, y) => [ca * x - sa * y - 6.6, -(sa * x + ca * y + 4.2)]; // repère de l'abri : x le long de la façade, y vers le fond
export const RY_ABRI = A; // un objet posé avec cette rotation suit la façade
export const N_BILLETS = 5, COUPES = N_BILLETS - 1, LONG = .42;
export const SCIE = { x:.2, z:3.5, haut:.72, r:.112, recul:1.05 };
export const coupeX = n => SCIE.x + (n + 1 - N_BILLETS / 2) * LONG; // où passe la lame pour la coupe n
export const BILLOT = { x:1.75, z:1.35, haut:.46, px:2.93, pz:1.55 };
export const HACHE = [BILLOT.x + .40, BILLOT.z + .16]; // la hache attend debout contre le billot
export const POSTE = [BILLOT.x + .74, BILLOT.z + .10]; // où l'on se tient pour poser un rondin dessus
export const PILE = { p:abri(.42, .62), porte:abri(.35, -.45) };
export const casePile = n => { const l = n < 5 ? 0 : 1, [x, z] = abri(.42 + ((n % 5) - 2 + l * .12) * .225, .62); return { x, z, y:.03 + l * .16 }; };
export const ROULEAU = abri(1.95, -.72), DEROULE = [abri(1.95, -1.14), abri(1.95, -.70)], TOILE = { x0:1.0, x1:2.9, haut:2.12, bas:.42, y:-.10 };
// quatre clous : deux par poteau ; on se tient à côté du poteau, pas dans les pierres
export const CLOUS = [[1.0, 1.60, .52, -.74], [2.9, 1.60, 3.22, -.76], [1.0, 1.12, .52, -.74], [2.9, 1.12, 3.22, -.76]].map(([x, y, a, b]) => ({ p:abri(x, -.115), y, pied:abri(a, b), lx:x }));
export const FEU = { x:3.3, z:-1, buche:[3.85, .38], seau:[1.72, -.30] };
export const NOYAU = [abri(-.6, 1.0), abri(1.6, 1.2), abri(-1.9, .9)]; // au sec sous le toit
export const VEILLE = { Robert:[2.64, -.46], Marcel:[4.75, -.45], Inconnu:[4.2, -2.35], Leon:[2.35, -2.2], Susz:[1.55, -1.45], Boby:[4.5, .15] };
export const ABRITE = { Leon:abri(-1.35, 1.35), Susz:abri(-.6, 1.55), Inconnu:abri(-2.0, .8), Boby:abri(1.75, 1.0), Marcel:abri(.45, 1.35), Robert:abri(2.45, .75) }; // à couvert quand l'avion passe
const seg = (a, b, r) => ({ ax:a[0], az:a[1], bx:b[0], bz:b[1], r });
export function obstacles(plan) {
  const l = [seg([0, -1.25], [0, 1.05], .62), seg([0, -1.35], [0, 1.25], .55), seg([-.88, -1.4], [-.88, 1.25], .20), seg([.88, -1.4], [.88, 1.25], .20),
    seg([FEU.x, FEU.z], [FEU.x, FEU.z], .74), seg([4.8, -1.4], [4.8, -1.4], .42), seg([5.35, -1.02], [5.35, -1.02], .18), seg([5.65, -.15], [5.95, -.15], .22), seg([BILLOT.x, BILLOT.z], [BILLOT.x, BILLOT.z], .34), seg([-2.15, 1.35], [-2.15, 1.35], .36), seg([-5, -1.5], [-5, -1.5], .34),
    seg([-3.75, -1.6], [-3.4, -1.55], .30), seg([-3.0, -2.0], [-3.0, -2.0], .36), seg([-5.72, -.35], [-5.72, -1.75], .36), seg([SCIE.x - .8, SCIE.z], [SCIE.x + .8, SCIE.z], .34),
    ...[seg(abri(-2.9, 3), abri(2.9, 3), .15), seg(abri(-2.9, .1), abri(-2.9, 3), .15), seg(abri(2.9, .1), abri(2.9, 3), .15), seg(abri(-2.8, -.12), abri(-1.15, -.12), .34)].map(o => ({ ...o, haut:1 })), seg(abri(-.95, 0), abri(-.95, 0), .12), seg(abri(1.0, 0), abri(1.0, 0), .12), seg(abri(1.45, -.25), abri(2.6, -.25), .24),
    seg(abri(-2, 1.5), abri(-2, 2.8), .36), seg(abri(1.2, 1.8), abri(1.2, 2.8), .34), seg([.6, -3.05], [6.3, -3.0], .55)];
  for (const [k, L] of Object.entries(plan.inst)) { const r = { heros:.27, grand:.24, loin:.24, fond:.24, hetre:.17, jeune:.12 }[k.replace(/\d$/, '')]; if (r) for (const i of L) if (Math.hypot(i[0], i[2]) < 26) l.push({ ...seg([i[0], i[2]], [i[0], i[2]], r * i[4]), haut:1 }); if (k.startsWith('bloc')) for (const i of L) if (i[4] > .24 && Math.hypot(i[0], i[2]) < 20) l.push(seg([i[0], i[2]], [i[0], i[2]], i[4] * .9)); }
  return l;
}
const pres = (o, x, z) => { const dx = o.bx - o.ax, dz = o.bz - o.az, q = dx * dx + dz * dz, t = q ? Math.max(0, Math.min(1, ((x - o.ax) * dx + (z - o.az) * dz) / q)) : 0; return [x - o.ax - dx * t, z - o.az - dz * t]; };
export function pousse(l, x, z, r = .26) { for (let k = 0; k < 2; k++) for (const o of l) { const [dx, dz] = pres(o, x, z), d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 1e-4) { x += dx / d * (m - d); z += dz / d * (m - d); } } const R = Math.hypot(x, z); if (l.borne) [x, z] = l.borne(x, z); else if (R > 15) { x *= 15 / R; z *= 15 / R; } return [x, z]; }
export const libre = (l, x, z, r) => l.every(o => { const [dx, dz] = pres(o, x, z); return Math.hypot(dx, dz) > o.r + r; });
/** Carte des chemins : distance au but, case par case ; chacun descend la pente en contournant les obstacles. */
const M = 88, PAS = .25, O = -11, ic = v => Math.max(0, Math.min(M - 1, Math.round((v - O) / PAS)));
export function chemin(l, but) {
  l.dur ||= Uint8Array.from({ length:M * M }, (_, i) => libre(l, O + (i % M) * PAS, O + (i / M | 0) * PAS, .24) ? 1 : 30);
  const D = new Float32Array(M * M).fill(1e9), b = ic(but[1]) * M + ic(but[0]); D[b] = 0; let f = [b]; while (f.length) { const n = new Set(); for (const i of f) for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) { const x = i % M + dx, z = (i / M | 0) + dz; if (x < 0 || z < 0 || x >= M || z >= M) continue; const j = z * M + x, c = D[i] + Math.hypot(dx, dz) * l.dur[j]; if (c < D[j] - 1e-3) { D[j] = c; n.add(j); } } f = [...n]; }
  return (x, z) => { const X = ic(x), Z = ic(z); let m = 1e9, r = [x, z]; for (let dx = -2; dx < 3; dx++) for (let dz = -2; dz < 3; dz++) { const a = X + dx, c = Z + dz; if (a < 0 || c < 0 || a >= M || c >= M) continue; const v = D[c * M + a]; if (v < m) { m = v; r = [O + a * PAS, O + c * PAS]; } } return r; };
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
