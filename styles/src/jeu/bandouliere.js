// L'arme portée dans le dos : en travers, le canon vers l'épaule gauche, posée contre la veste. Elle touche toujours : quelques points de ses habits sont suivis à chaque image, et le plus saillant la tient.
// Sa bretelle passe par-dessus l'épaule et la poitrine : elle est tendue d'un anneau à l'autre sur d'autres points des mêmes habits.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), COU = 3; // le cou, dans l'ordre des os de hommes.json
/** x : l'axe du canon ; p : du cou à l'arme (à gauche, en haut, vers l'avant) ; b : la même gauche quand elle passe sur l'autre épaule, sa bretelle étant alors de l'autre côté du canon ; s : le flanc de l'arme qui touche le dos ; n : les anneaux, de la crosse au canon. La Sten se porte sans son chargeur, le puits vers le dehors. */
const BANDE = { L:{ x:[.56, .825, -.075], p:[-.012, -.27, -.125], b:-.065, s:-1, n:[[-.545, -.114, 0], [.425, -.030, 0]] }, S:{ x:[.56, .825, -.075], p:[-.03, -.27, -.12], b:-.055, s:1, n:[[-.372, -.020, 0], [.285, .014, 0]] } };
const HABITS = /haut|bas|cuir|foulard|capote|veste/, TRONC = new Set([0, 1, 2, 3, 5, 11]), CUISSES = new Set([17, 21]), CARREAU = .03, LAINE = .006; // ce que le drap cède sous l'arme

/** Le repère de l'arme, posé dans celui du dos (d : vers la gauche, le long de l'échine, vers l'avant). */
function repere(d, B) { const x = d(...B.x).normalize(), y = V().crossVectors(d(0, -.06 * B.s, B.s), x).normalize(); return { x, y, z:V().crossVectors(x, y) }; }
const ecart = (B, f) => B.b + (B.p[0] - B.b) * (f + 1) / 2;

/** De quoi l'arme est épaisse du côté du dos, par carreau de trois centimètres le long du canon et en travers. */
function empreinte(v, s) {
  if (v.userData.empreinte) return v.userData.empreinte; const E = new Map(), p = V(), m = new THREE.Matrix4(); v.updateWorldMatrix(true, true); const inv = v.matrixWorld.clone().invert();
  const lis = o => { if (o !== v && !o.visible || o.userData.mou) return; o.children.forEach(lis); if (!o.isMesh) return; m.multiplyMatrices(inv, o.matrixWorld); const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); const k = Math.round(p.x / CARREAU) + ',' + Math.round(p.y / CARREAU); if (!(E.get(k) >= p.z * s)) E.set(k, p.z * s); } }; lis(v);
  if (E.size) v.userData.empreinte = E; return E;
}
/** Ce que ses habits touchent, choisi une fois sur le corps au repos : sous l'arme, le point le plus saillant de chaque carreau (l), car celui qui dépasse n'est plus le même quand il se penche ; autour de lui, ceux qui tiennent la bretelle (t). */
function appuis(c, v, B, k) {
  const H = (c.h.pieces || []).filter(m => m.visible && HABITS.test(m.userData.morceau || '')), cote = (c.bf ?? 1) < 0 ? -1 : 1, cle = k + cote + H.map(m => m.userData.morceau).join(), A = c.appuis ||= {}; if (A[cle]) return A[cle];
  const E = empreinte(v, B.s), j = c.h.j, cou = V(...j[COU]), g = V(1, 0, 0), u = cou.clone().sub(V(...j[0])).normalize(), a = V().crossVectors(g, u).normalize(), d = (x, y, z) => V().addScaledVector(g, x * cote).addScaledVector(u, y).addScaledVector(a, z), R = repere(d, B), O = cou.add(d(ecart(B, cote), B.p[1], 0)), M = new THREE.Matrix4().makeBasis(R.x, R.y, R.z).setPosition(O).invert(), T = new Map(), p = V();
  for (const m of H) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { if (!TRONC.has(maitre(m, i))) continue; p.fromBufferAttribute(P, i).applyMatrix4(M); const t = Math.round(p.x / CARREAU) + ',' + Math.round(p.y / CARREAU), e = E.get(t); if (e === undefined || p.z * B.s > 0) continue; const z = p.z * B.s - e; if (!(T.get(t)?.z <= z)) T.set(t, { m, i, e, z }); } }
  const r = { H, l:[...T.values()], pli:pli(H, c.h.j, cote), t:autour(H, c.h.j, plan(...anneaux(B), a.transformDirection(M)), (m, i, p, e) => { const { position:P, normal:N } = m.geometry.attributes; return p.fromBufferAttribute(P, i).addScaledVector(TMP.fromBufferAttribute(N, i), e).applyMatrix4(M); }), vus:{} }; if (E.size) A[cle] = r; return r;
}
/** Le pli de la taille, du côté de la crosse : là où la bretelle se prend entre le ventre et la cuisse de qui s'accroupit. */
function pli(H, j, cote) { let q = null, r = 9; for (const m of H) { if (m.userData.morceau !== 'haut') continue; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const e = Math.hypot(P.getX(i) + cote * .13, P.getY(i) - j[0][1] - .08, P.getZ(i) - .10); if (e < r && TRONC.has(maitre(m, i))) { r = e; q = { m, i }; } } } return q; }
const maitre = (m, i) => { const { skinIndex:I, skinWeight:W } = m.geometry.attributes; let f = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, f)) f = q; return I.getComponent(i, f); }; // l'os qui mène ce point
/** Le tour du corps sous la bretelle : le point le plus en dehors de chaque secteur de huit degrés (quatre s'il est plié). ou : le met dans le repère de l'arme, au repos ou dans la pose du moment. Le haut de l'épaule compte, même s'il suit déjà le bras ; plie : accroupi, le pan de la veste qui tombe sur la hanche compte aussi. */
function autour(H, j, S, ou, plie) {
  const l = [], p = V(), n = V(); for (const m of H) { const P = m.geometry.attributes.position, pan = plie && m.userData.morceau === 'haut'; for (let i = 0; i < P.count; i++) {
    const x = Math.abs(P.getX(i)), y = P.getY(i); if (y < j[0][1] - (pan ? .36 : .12) || x > (pan ? .34 : .30) || !(x < .175 && y > j[5][1] - .06) && !TRONC.has(maitre(m, i)) && !(pan && CUISSES.has(maitre(m, i)))) continue; ou(m, i, p, 0); const h = (p.x - S.r.x) * S.n.x + (p.y - S.r.y) * S.n.y + (p.z - S.r.z) * S.n.z; if (Math.abs(h) > LARGE) continue;
    l.push(Object.assign(coupe(S, p, ou(m, i, n, .02).sub(p).normalize()), { m, i })); } }
  const mt = l.reduce((s, q) => s + q.t, 0) / l.length, mf = l.reduce((s, q) => s + q.f, 0) / l.length, C = []; for (const q of l) { const r = Math.hypot(q.t - mt, q.f - mf), w = Math.round(Math.atan2(q.f - mf, q.t - mt) / (plie ? .07 : .14)) + 60; if (!(C[w]?.r >= r)) C[w] = { m:q.m, i:q.i, r }; } return C.filter(Boolean);
}
/** Pose l'arme dans son dos, contre ce qui en dépasse le plus : une omoplate debout, le milieu du dos quand il se penche, les reins quand il se baisse. Elle y repose en deux endroits, un de chaque côté de son milieu : la crosse ne reste pas en l'air. */
export function bandouliere(v, c, k) {
  const U = v.userData; if (U.chargeur) U.chargeur.visible = false; c.h.tombe?.();
  const B = BANDE[k] || BANDE.L, d = c.dos(), R = repere(d, B), a = d(0, 0, 1), O = c.h.os[COU].getWorldPosition(V()).add(d(ecart(B, c.bf ?? 1), B.p[1], 0)), n = R.z.dot(a) * B.s, p = V(), A = appuis(c, v, B, k), l = A.l.map(q => (vif(q, p).sub(O), { t:p.dot(R.x), h:p.dot(R.z) * B.s - q.e })); let z = 9, m = 0;
  for (const q of l) if (q.t <= 0) for (const r of l) if (r.t > 0) { const w = (q.h * r.t - r.h * q.t) / (r.t - q.t); if (w < z) { z = w; m = (r.h - q.h) / (r.t - q.t); } }
  m = Math.max(-.20, Math.min(.10, m)); m = U.penche = (U.penche ?? m) + (m - (U.penche ?? m)) * (1 - Math.exp(-9.75 * Math.max(0, (c.vecu ?? 1) - (U.vu ?? 0)))); U.vu = c.vecu; z = l.reduce((z, q) => Math.min(z, q.h - m * q.t), 9) / n;
  R.x.addScaledVector(R.z, m * B.s).normalize(); R.z.crossVectors(R.x, R.y);
  const M = new THREE.Matrix4().makeBasis(R.x, R.y, R.z); v.quaternion.setFromRotationMatrix(M); v.position.copy(O).addScaledVector(a, l.length ? Math.max(-.32, Math.min(-.03, z + LAINE)) : B.p[2]);
  if (!U.sangle) return; const la = U.ou !== 0 && !(U.pa < .6); U.sangle.visible = la; if (U.bretelle) U.bretelle.visible = !la; if (!la || !v.visible) return;
  // les bras baissés, puis en avant, le drap de l'épaule n'est plus celui du repos ; penché ou accroupi, la crosse dépasse des reins et la bretelle se prend au pli de la taille : on refait le choix une fois dans chacune de ces poses. Debout, seulement une fois redressé : choisi pendant qu'il se relève, il la faisait entrer dans la veste
  M.setPosition(v.position).invert(); const w = c.bw || 0, penche = Math.asin(Math.max(-1, Math.min(1, -a.y))), plie = A.pli && penche > .5, chute = plie && A.H.reduce((s, m) => (m.morphTargetInfluences || []).reduce((s, v) => s + v, s), 0);
  const pose = plie ? `plié ${Math.round(penche / .3)} ${Math.round(chute)}` : Math.abs(penche) > .2 ? null : w > .95 ? 'mains' : w < .05 && !c.geste ? 'bas' : null; if (pose) A.pose = pose; else if (/plié/.test(A.pose)) A.pose = 'bas';
  const [bas0, haut0] = anneaux(B), devant = a.clone().transformDirection(M), taille = plie && vif(A.pli, V(), .008).applyMatrix4(M), brins = plie ? [plan(bas0, taille, d(-1, 0, 0).transformDirection(M)), plan(taille, haut0, devant)] : [plan(bas0, haut0, devant)];
  if (pose && !A.vus[pose] && A.H.length) A.vus[pose] = brins.map(S => autour(A.H, c.h.j, S, (m, i, p, e) => vif({ m, i }, p, e).applyMatrix4(M), plie));
  const vus = A.vus[A.pose]; tend(U.sangle, brins, vus?.length === brins.length ? vus : brins.map(() => plie ? [] : A.t), M);
}
/** Un point de l'habit dans la pose du moment, écarté de e le long de sa normale. Accroupi, le bas de la veste tombe (tombe.js) : sans cette chute, la bretelle plongeait dans le drap. */
function vif({ m, i }, p, e = 0) { const g = m.geometry, I = m.morphTargetInfluences, plus = (l, f) => l?.forEach((a, k) => { if (I[k]) p.addScaledVector(TMP.fromBufferAttribute(a, i), I[k] * f); }); p.fromBufferAttribute(g.attributes.position, i); if (I) plus(g.morphAttributes.position, 1); if (e) { p.addScaledVector(TMP.fromBufferAttribute(g.attributes.normal, i), e); if (I) plus(g.morphAttributes.normal, e); } pousse(m, i, p); return m.applyBoneTransform(i, p).applyMatrix4(m.matrixWorld); }
const TMP = V(), doux = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Le dessin pousse le bord de la veste devant la cuisse levée (BORD, reel/peau.js) : la bretelle posée dessus le suit. */
function pousse(m, i, p) { const c = m.userData.cuisses; if (!c?.libre || !(c.value.x + c.value.y)) return; const P = m.geometry.attributes.position, x = P.getX(i), z = P.getZ(i) * 1.3, l = Math.hypot(x, z) || 1, k = Math.abs(x) > .27 ? 0 : .034 * (c.value.y + (c.value.x - c.value.y) * doux(-.06, .06, x)) * doux(1.14, .98, P.getY(i)) * doux(-.12, 0, z / 1.3); p.x += x / l * k; p.z += z / l * k; }

// ---------- la bretelle : un ruban de trois centimètres, celui des fusils français
const LARGE = .016, JEU = .0025, N = 110, PROFIL = [[-.0135, .003, -.35, .94], [.0135, .003, .35, .94], [-.015, .0018, -.92, .39], [.015, .0018, .92, .39], [-.015, 0, -1, 0], [.015, 0, 1, 0]]; // en travers, en hauteur, puis la normale
/** Le plan d'un brin, dans le repère de l'arme : d'un bout r à l'autre R, et le côté par où il passe. Debout, un seul : d'un anneau à l'autre, par l'avant de celui qui la porte. */
function plan(r, R, par) { const E = V().subVectors(R, r), L = E.length(); E.divideScalar(L); const F = par.clone().addScaledVector(E, -par.dot(E)).normalize(); return { r, E, L, F, n:V().crossVectors(E, F) }; }
const anneaux = B => B.n.map(q => V(...q));
/** Un point du corps dans ce plan : t le long des anneaux, f vers l'avant. Un peu à côté, il y est ramené en suivant le tissu (m : sa normale). */
function coupe(A, p, m) { const x = p.x - A.r.x, y = p.y - A.r.y, z = p.z - A.r.z, de = q => x * q.x + y * q.y + z * q.z, e = m.dot(A.E), f = m.dot(A.F), l = Math.hypot(e, f) || 1e-6, h = de(A.n), s = Math.max(-.02, Math.min(.02, h * m.dot(A.n) / l)); return { y:h, t:de(A.E) + s * e / l, f:de(A.F) + s * f / l, e:e / l, a:f / l, n:m }; }
/** Le ruban, fait d'avance : ses points sont reposés à chaque image. La boucle le suit. */
export function ruban(mat, boucle) {
  const g = new THREE.BufferGeometry(), n = PROFIL.length, ix = []; for (const [k, d] of [['position', 3], ['normal', 3], ['aux', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * n * d), d)); for (let i = 0; i < N * n; i++) g.attributes.aux.setXYZ(i, 1, .5, 0);
  for (let i = 0; i < N - 1; i++) for (const [a, b] of [[0, 1], [2, 0], [1, 3], [4, 2], [3, 5]]) { const p = i * n + a, q = i * n + b; ix.push(p, q, p + n, q, q + n, p + n); } g.setIndex(ix); g.boundingSphere = new THREE.Sphere(V(), 1.1);
  const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.layers.enable(1); o.visible = false; if (boucle) { boucle.matrixAutoUpdate = false; o.add(o.userData.boucle = boucle); } return o;
}
/** Un brin, tendu comme un fil : d'un bout à l'autre, il ne touche que ce qui dépasse. Rend ses points, coupés tous les trois centimètres, et son travers : à plat sur le tissu où il s'appuie, vrillé entre deux appuis. */
function fil(A, pts, inv, jeu) {
  const l = [], p = V(); for (const q of pts) { vif(q, p).applyMatrix4(inv); const w = vif(q, V(), .02).applyMatrix4(inv).sub(p).normalize(), r = coupe(A, p, w); r.t += r.e * jeu; r.f += r.a * jeu; if (r.f > .004 && Math.abs(r.y) < .04) l.push(r); }
  // l'enveloppe, ce qu'un fil tendu contourne : du premier bout au second, par l'avant ; elle peut dépasser l'anneau du haut et redescendre derrière l'épaule
  const a0 = { t:0, f:0 }, a1 = { t:A.L, f:0 }, demi = l => { const H = []; for (const q of l) { while (H.length > 1 && (H.at(-1).t - H.at(-2).t) * (q.f - H.at(-2).f) <= (H.at(-1).f - H.at(-2).f) * (q.t - H.at(-2).t)) H.pop(); H.push(q); } H.pop(); return H; };
  l.push(a0, a1); l.sort((q, r) => q.t - r.t || q.f - r.f); const E = demi(l).concat(demi(l.reverse())), H = []; for (let i = E.indexOf(a1), n = E.length; n--; i++) { H.unshift(E[i % E.length]); if (H[0] === a0) break; }
  // les coins arrondis, les longueurs droites coupées en morceaux
  const S = [], pose = (t, f, w) => { const c = V().copy(A.r).addScaledVector(A.E, t).addScaledVector(A.F, f), d = S.at(-1), n = d ? Math.ceil(c.distanceTo(d.c) / .03) : 1; for (let i = 1; i <= n; i++) S.push(d ? { c:d.c.clone().lerp(c, i / n), w:d.w.clone().lerp(w, i / n) } : { c, w:w.clone() }); };
  H.forEach((q, i) => { const b = H[i - 1], s = H[i + 1]; if (!b || !s) return pose(q.t, q.f, A.n); const l1 = Math.hypot(q.t - b.t, q.f - b.f), l2 = Math.hypot(s.t - q.t, s.f - q.f), T = V().addScaledVector(A.E, s.t - b.t).addScaledVector(A.F, s.f - b.f).normalize(), w = V().crossVectors(T, q.n).normalize(); if (w.dot(A.n) < 0) w.negate(); w.lerp(A.n, .2).normalize(); const d = Math.min(.008, l1 / 3, l2 / 3); pose(q.t - (q.t - b.t) / l1 * d, q.f - (q.f - b.f) / l1 * d, w); pose(q.t + (s.t - q.t) / l2 * d, q.f + (s.f - q.f) / l2 * d, w); });
  return S;
}
/** Le ruban posé le long de ses brins, bout à bout. */
function tend(o, brins, pts, inv) {
  const S = []; brins.forEach((A, k) => { const l = fil(A, pts[k], inv, brins.length > 1 ? JEU * 2 : JEU); if (k) { if (l[0].w.dot(S.at(-1).w) < 0) for (const q of l) q.w.negate(); l.shift(); } S.push(...l); }); if (S.length > N) S.length = N;
  for (let k = 0; k < 4; k++) { const W = S.map(q => q.w.clone()); for (let i = 1; i < S.length - 1; i++) S[i].w.multiplyScalar(2).add(W[i - 1]).add(W[i + 1]).multiplyScalar(.25); }
  const { position:P, normal:Q, uv:X } = o.geometry.attributes, n = PROFIL.length, T = V(), W = V(), Z = V(), C = V(), bo = o.userData.boucle; let s = 0; const lg = S.reduce((q, r, i) => i ? q + r.c.distanceTo(S[i - 1].c) : 0, 0);
  S.forEach((q, i) => { const b = S[Math.max(0, i - 1)], e = S[Math.min(S.length - 1, i + 1)], s0 = s; if (i) s += q.c.distanceTo(b.c); T.subVectors(e.c, b.c).normalize(); W.copy(q.w).addScaledVector(T, -q.w.dot(T)).normalize(); Z.crossVectors(W, T); C.copy(q.c);
    PROFIL.forEach(([x, y, u, w], j) => { const k = i * n + j; P.setXYZ(k, C.x + W.x * x + Z.x * y, C.y + W.y * x + Z.y * y, C.z + W.z * x + Z.z * y); Q.setXYZ(k, W.x * u + Z.x * w, W.y * u + Z.y * w, W.z * u + Z.z * w); X.setXY(k, s, .5 + x / .03); });
    if (bo && s0 < lg - .37 && s >= lg - .37) { bo.matrix.makeBasis(T, Z, V().crossVectors(T, Z)).setPosition(C.addScaledVector(Z, .003)); bo.matrixWorldNeedsUpdate = true; } });
  o.geometry.setDrawRange(0, (S.length - 1) * 30); P.needsUpdate = Q.needsUpdate = X.needsUpdate = true;
}
