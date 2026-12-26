// Les gestes : lus en douceur entre deux images, passages amortis de l'un à l'autre, et des pieds qui restent là où ils se posent.
import * as THREE from 'three';
const borne = (v, a, b) => v < a ? a : v > b ? b : v, lis = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), HAUT = V(0, 1, 0), DEVANT = V(0, 0, 1);
const TETE = 4, PIEDS = [[17, 18, 19, 20], [21, 22, 23, 24]], TALON = -.055;   // le talon : sous la cheville, cinq centimètres en arrière
const COUCHE = /_assis$|^(lever|couche|genou|tomber)$/;   // gestes où les pieds ne portent pas le corps
// où va le regard, en moyenne, dans chaque geste debout (radians vers le bas) : capturées telles quelles, les têtes regardaient en l'air
const REGARD = { attendre:.05, parler:.02, marcher:.10, porter:.10, courir:.07, avancer:.10 };

// les mains n'ont pas été filmées : dans les gestes debout, les doigts étaient pliés de 80 degrés, comme sur un verre. La part du pli qu'on garde : à la racine, au milieu, au pouce
const DOIGTS = { attendre:[.50, .70, .80], parler:[.50, .70, .80], marcher:[.55, .72, .80] }, MAINS = [[9, 0], [15, 0], [10, 1], [16, 1], [25, 2], [26, 2], [27, 2], [28, 2]];
// et de face, un bras qui pend tendait une pince : le pouce en face des doigts. Bras baissé, on garde encore moins du pli (racine, milieu), et le coude se tend un peu (part)
const REPOS = { attendre:[.28, .46, .28], parler:[.30, .48, .20], marcher:[.36, .54, 0] }, BRAS = [['L', [0, 1, 2, 5, 6], 7, 8, 9, 25, 1], ['R', [0, 1, 2, 11, 12], 13, 14, 15, 27, -1]];

/** Comment chacun se tient debout. m : le geste filmé, la gauche à droite ; e : la part de l'écart des pieds qu'on garde ; a : le pied libre un peu en avant (m) ; o : les pieds tournés vers dehors (radians). */
export const POSE = { Weygand:{ e:.80, a:.05, o:.12 }, Robert:{ e:.88, a:.02, o:.18 }, Leon:{ m:1, e:.72, a:.03, o:.22 }, Inconnu:{ m:1, e:.70, a:.08, o:.08 }, Marcel:{ e:.85, a:.03, o:.12 }, Susz:{ m:1, e:.80, a:.05, o:.14 }, Boby:{ e:.82, a:.04, o:.10 }, Jeanne:{ e:.62, a:.02, o:.08 }, Odette:{ e:.60, a:.04, o:.10 }, Soldat1:{ e:.82, a:.05, o:.10 }, Soldat2:{ e:.90, a:.02, o:.16 }, Soldat3:{ e:.70, a:.00, o:.20 }, Soldat4:{ e:.85, a:.06, o:.08 }, Chauffeur:{ e:.75, a:.04, o:.14 } };

// les gestes où les mains sont libres : elles descendent avec l'épaule. Dans les autres elles tiennent quelque chose ou s'appuient, et restent où elles étaient
const LIBRE = /^(attendre|parler|marcher|courir)$/, CHUTE = .155;

/** Un geste capturé : n images par os. En boucle, il passe de la dernière image à la première sans marquer d'arrêt. */
export class Acte {
  constructor(nom, c, brut, os, arme, mains, facon) {   // arme : il en tient une, ses doigts restent fermés ; mains : l'axe de pliure de ses doigts, s'il a les mains libres ; facon : sa façon de se tenir debout
    const N = os.length, n = c.n, q = this.q = Float32Array.from(brut, v => v / 32767); this.nom = nom; this.n = n; this.N = N; this.fps = c.fps; this.v = c.v || 0; this.time = 0; this.timeScale = 1; this.paused = false; this.t = Float32Array.from(c.t.flat()); this.debout = !COUCHE.test(nom); const calme = !this.v && /^(attendre|parler)$/.test(nom); if (calme && facon?.m && N > 28) this.miroir();
    if (N > 28) this.epaules(os, !!arme || !LIBRE.test(nom));
    if (N > 28 && DOIGTS[nom] && !arme) { this.serre(os); const brutes = mains && q.slice(); this.detend(DOIGTS[nom]); if (mains) this.repose(REPOS[nom], brutes, os, mains); }
    if (N > TETE) this.nivelle(REGARD[nom]); if (calme) { if (N > 24) this.aplomb(os, facon); this.surPlace(); }
    // toujours le plus court chemin d'une image à la suivante, et de la dernière à la première
    const oppose = (a, b) => q[a] * q[b] + q[a + 1] * q[b + 1] + q[a + 2] * q[b + 2] + q[a + 3] * q[b + 3] < 0; for (let i = 1; i < n; i++) for (let j = 0; j < N; j++) { const a = (i * N + j) * 4; if (oppose(a, a - N * 4)) for (let k = 0; k < 4; k++) q[a + k] *= -1; }
    this.tour = Int8Array.from({ length:N }, (_, j) => oppose(j * 4, ((n - 1) * N + j) * 4) ? -1 : 1); this.appuis(os); }
  /** Qui attend reste à sa place. Filmés en train de piétiner, certains en faisaient le tour, un demi-mètre à la ronde : le bassin ne balance plus que de quelques centimètres, et les pieds suivent à petits pas. */
  surPlace() { const { n, t } = this; for (const c of [0, 2]) { let a = Infinity, b = -Infinity; for (let i = 0; i < n; i++) { const v = t[i * 3 + c]; a = Math.min(a, v); b = Math.max(b, v); } const m = (a + b) / 2, k = Math.min(1, .14 / (b - a)); for (let i = 0; i < n; i++) t[i * 3 + c] = (t[i * 3 + c] - m) * k; } }
  /** Le même geste, la gauche à droite : deux hommes filmés sur le même acteur ne se tiennent plus pareil. */
  miroir() { const { n, N, q, t } = this, pair = j => j < 5 ? j : j < 11 ? j + 6 : j < 17 ? j - 6 : j < 21 ? j + 4 : j < 25 ? j - 4 : j < 27 ? j + 2 : j - 2, o = q.slice(); for (let i = 0; i < n; i++) { t[i * 3] *= -1; for (let j = 0; j < N; j++) { const a = (i * N + j) * 4, b = (i * N + pair(j)) * 4; q[a] = o[b]; q[a + 1] = -o[b + 1]; q[a + 2] = -o[b + 2]; q[a + 3] = o[b + 3]; } } }
  /** Debout sans rien faire, on se tient sur ses os, comme sur la photo des quatre hommes à la porte de la ferme : la jambe qui porte est droite et la hanche monte de ce côté, l'autre genou plie, les épaules penchent à l'inverse. La capture pliait les deux genoux de quinze à vingt degrés et portait le bassin onze centimètres en avant : tout le monde avait l'air en chaussures de ski. e, a, o : la façon de chacun (POSE). */
  aplomb(os, { e = 1, a: avance = 0, o: dehors = 0 } = {}) {
    const { n, N, q, t, fps } = this, lu = (i, j) => Q().fromArray(q, (i * N + j) * 4), met = (r, i, j) => r.normalize().toArray(q, (i * N + j) * 4), de = (a, b) => os[b].clone().sub(os[a]), F = [], hw = de(PIEDS[1][0], PIEDS[0][0]).x / 2, K = Math.round(fps * .4); let recul = 0, cote = 0;
    const lisse = l => l.map((_, i) => { let v = 0, w = 0; for (let k = -K; k <= K; k++) { const p = K + 1 - Math.abs(k); v += l[(i + k + n) % n] * p; w += p; } return v / w; });
    for (let i = 0; i < n; i++) {
      const T = V().fromArray(t, i * 3), B = lu(i, 0), av = V(0, 0, 1).applyQuaternion(B); av.y = 0; av.normalize(); const ga = V(av.z, 0, -av.x), J = PIEDS.map(([a, b, c]) => { const h = de(0, a).applyQuaternion(B).add(T), qa = B.clone().multiply(lu(i, a)), g = de(a, b).applyQuaternion(qa).add(h), qb = qa.clone().multiply(lu(i, b)); return { h, qa, g, qb, c:de(b, c).applyQuaternion(qb).add(g), qc:qb.clone().multiply(lu(i, c)), l1:de(a, b).length(), l2:de(b, c).length() }; });
      const [g, d] = J, m = g.c.clone().add(d.c).multiplyScalar(.5), x = g.c.clone().sub(d.c).dot(ga) / 2, c = T.clone().sub(m).dot(ga); F.push({ T, B, av, ga, J, x, c }); recul += g.h.clone().add(d.h).multiplyScalar(.5).sub(m).dot(av) / n; cote += c / n; }
    recul = borne(recul - .052, 0, .08); const libre = cote > 0 ? 1 : 0;   // le pied qui ne porte pas, le plus souvent
    for (const f of F) { f.J.forEach((j, k) => { const s = k ? -1 : 1; j.b0 = j.c.clone(); j.b1 = j.c.clone().addScaledVector(f.ga, -s * f.x * (1 - e)).addScaledVector(f.av, k === libre ? avance : 0); j.qc.premultiply(Q().setFromAxisAngle(HAUT, s * dehors * (k === libre ? 1 : .35))); });
      f.p = lis(-.45, .45, borne(f.c / Math.max(.04, Math.abs(f.x) * e), -1, 1)); }   // la part du poids sur la jambe gauche
    const poids = lisse(F.map(f => f.p)), monte = F.map(({ av, J }, i) => J.map((j, k) => { const M = (j.l1 + j.l2) * (.9845 + .0145 * (k ? 1 - poids[i] : poids[i])), dh = (j.b1.x - j.h.x + av.x * recul) ** 2 + (j.b1.z - j.h.z + av.z * recul) ** 2; return j.b1.y + Math.sqrt(Math.max(0, M * M - dh)) - j.h.y; }));
    const roule = lisse(monte.map(([g, d]) => borne((g - d) / (2 * hw), -.09, .09))), haut = lisse(monte.map(([g, d], i) => borne(Math.min(g - hw * roule[i], d + hw * roule[i]), -.02, .04)));
    F.forEach(({ T, B, av, J }, i) => {
      const r = Q().setFromAxisAngle(av, roule[i]), B1 = B.clone().premultiply(r), dos = B.clone().multiply(lu(i, 1)).premultiply(Q().setFromAxisAngle(av, -.35 * roule[i])); T.addScaledVector(av, -recul); T.y += haut[i]; T.toArray(t, i * 3); met(B1.clone(), i, 0); met(dos.premultiply(B1.clone().invert()), i, 1);
      J.forEach((j, k) => { const [a, b, c] = PIEDS[k], h = de(0, a).applyQuaternion(B1).add(T), u = j.b1.clone().sub(h), d = Math.min(u.length(), (j.l1 + j.l2) * .9995), v0 = j.g.clone().sub(j.h).normalize(), v1 = j.b0.clone().sub(j.g).normalize(), pli = v0.clone().sub(v1); u.normalize(); pli.addScaledVector(u, -pli.dot(u)).normalize();   // le genou reste dans son plan
        const x = (j.l1 * j.l1 - j.l2 * j.l2 + d * d) / (2 * d), g = h.clone().addScaledVector(u, x).addScaledVector(pli, Math.sqrt(Math.max(0, j.l1 * j.l1 - x * x))); j.qa.premultiply(Q().setFromUnitVectors(v0, g.clone().sub(h).normalize())); j.qb.premultiply(Q().setFromUnitVectors(v1, h.addScaledVector(u, d).sub(g).normalize()));
        met(j.qc.premultiply(j.qb.clone().invert()), i, c); met(j.qb.premultiply(j.qa.clone().invert()), i, b); met(j.qa.premultiply(B1.clone().invert()), i, a); }); }); }
  /** Le même geste pour un autre homme. k : la hauteur de son bassin rapportée à celle de l'homme capturé. */
  pour(k) { return Object.assign(Object.create(Acte.prototype), this, { t:this.t.map(v => v * k), time:0, timeScale:1, paused:false }); }
  get duration() { return this.n / this.fps; }
  getClip() { return this; }
  /** Écrit dans q et p la pose à l'instant T : une courbe douce entre quatre images, au lieu de droites bout à bout. */
  lit(T, q, p, boucle = true) {
    const { n, N, q:K, t:D, tour } = this; let u = T * this.fps; if (!boucle) u = borne(u, 0, n - 1); const i = Math.floor(u), f = u - i, g = f * f, h = g * f, w = [(-f + 2 * g - h) / 2, 1 - 2.5 * g + 1.5 * h, (f + 4 * g - 3 * h) / 2, (h - g) / 2], im = [0, 0, 0, 0], de = [1, 1, 1, 1];
    for (let k = 0; k < 4; k++) { const v = i + k - 1; if (boucle) { im[k] = (v % n + n) % n; de[k] = v < 0 || v >= n ? 0 : 1; } else im[k] = borne(v, 0, n - 1); }
    for (let j = 0; j < N; j++) { const o = j * 4; let a = 0, b = 0, c = 0, d = 0; for (let k = 0; k < 4; k++) { const s = de[k] ? w[k] : w[k] * tour[j], r = (im[k] * N + j) * 4; a += K[r] * s; b += K[r + 1] * s; c += K[r + 2] * s; d += K[r + 3] * s; } const l = 1 / Math.sqrt(a * a + b * b + c * c + d * d); q[o] = a * l; q[o + 1] = b * l; q[o + 2] = c * l; q[o + 3] = d * l; }
    for (let c = 0; c < 3; c++) p[c] = D[im[0] * 3 + c] * w[0] + D[im[1] * 3 + c] * w[1] + D[im[2] * 3 + c] * w[2] + D[im[3] * 3 + c] * w[3]; }
  /** Des doigts au repos, à demi ouverts. */
  detend(part) { const { n, N, q } = this, a = Q(), b = Q(); for (let i = 0; i < n; i++) for (const [os, k] of MAINS) { const o = (i * N + os) * 4; a.fromArray(q, o); if (a.w < 0) a.set(-a.x, -a.y, -a.z, -a.w); b.identity().slerp(a, part[k]).toArray(q, o); } }
  /** Les épaules tombent quand les bras pendent. Le squelette a été dessiné les bras écartés de quarante-cinq degrés, donc les épaules levées, et personne ne les baissait ensuite : des carrures de déménageur, là où les photos montrent des épaules en pente. tient : les mains ne bougent pas, le coude se plie d'autant. */
  epaules(os, tient) {
    const { n, N, q } = this, lu = (i, j) => Q().fromArray(q, (i * N + j) * 4), met = (r, i, j) => r.normalize().toArray(q, (i * N + j) * 4), de = (a, b) => os[b].clone().sub(os[a]);
    for (const [c, e, b, m, s] of [[5, 6, 7, 8, 1], [11, 12, 13, 14, -1]]) { const l0 = de(c, e), l1 = de(e, b), l2 = de(b, m), A = l1.length(), B = l2.length();
      for (let i = 0; i < n; i++) {
        const T = lu(i, 0).multiply(lu(i, 1)).multiply(lu(i, 2)), C = T.clone().multiply(lu(i, c)), U = C.clone().multiply(lu(i, e)), u = l1.clone().applyQuaternion(U), w = lis(.45, .85, -u.clone().applyQuaternion(T.clone().invert()).y / A); if (w < .01) continue;
        const D = C.clone().premultiply(Q().setFromAxisAngle(V(0, 0, 1).applyQuaternion(T), -s * CHUTE * w)); met(T.invert().multiply(D), i, c);
        if (tient) { const F = U.clone().multiply(lu(i, b)), H = F.clone().multiply(lu(i, m)), v = l2.clone().applyQuaternion(F), S = l0.clone().applyQuaternion(D).sub(l0.clone().applyQuaternion(C)), M = u.clone().add(v).sub(S), d = Math.min(M.length(), (A + B) * .999), x = (A * A - B * B + d * d) / (2 * d); M.normalize(); const E = u.clone().sub(S), P = E.addScaledVector(M, -E.dot(M)).normalize(), k = M.clone().multiplyScalar(x).addScaledVector(P, Math.sqrt(Math.max(0, A * A - x * x)));   // l'épaule a bougé de S : le coude cherche sa place pour que la main garde la sienne
          U.premultiply(Q().setFromUnitVectors(u.clone().normalize(), k.clone().normalize())); F.premultiply(Q().setFromUnitVectors(v.clone().normalize(), M.multiplyScalar(d).sub(k).normalize())); met(F.clone().invert().multiply(H), i, m); met(U.clone().invert().multiply(F), i, b); }
        met(D.invert().multiply(U), i, e); } } }
  /** Les bras le long du corps. Filmés les pouces dans la ceinture ou les poings sur les hanches, certains attendaient les coudes à trente degrés du buste et les mains dans le vide, comme des lutteurs : au-delà de six degrés, on ne garde qu'un quart de l'écart, et l'avant-bras rentre d'autant moins. */
  serre(os) {
    const { n, N, q } = this, lu = (i, j) => Q().fromArray(q, (i * N + j) * 4), met = (r, i, j) => r.normalize().toArray(q, (i * N + j) * 4), vers = (a, b) => os[b].clone().sub(os[a]).normalize();
    for (const [c, e, b, m, s] of [[5, 6, 7, 8, 1], [11, 12, 13, 14, -1]]) { const du = vers(e, b), df = vers(b, m);
      for (let i = 0; i < n; i++) {
        const T = lu(i, 0).multiply(lu(i, 1)).multiply(lu(i, 2)), I = T.clone().invert(), C = T.clone().multiply(lu(i, c)), U = C.clone().multiply(lu(i, e)), F = U.clone().multiply(lu(i, b)), u = du.clone().applyQuaternion(U).applyQuaternion(I), f = df.clone().applyQuaternion(F).applyQuaternion(I), w = lis(.35, .75, -u.y), a = Math.atan2(u.x * s, -u.y), g = Math.atan2(f.x * s, -f.y);
        const da = Math.min(0, (.105 - a) * .75) * w, dg = Math.max(0, (-.05 - g) * .75) * w * lis(.15, .45, -f.y); if (da > -.01 && dg < .01) continue; const Z = V(0, 0, 1).applyQuaternion(T); U.premultiply(Q().setFromAxisAngle(Z, da * s)); F.premultiply(Q().setFromAxisAngle(Z, dg * s)); met(C.invert().multiply(U), i, e); met(U.clone().invert().multiply(F), i, b); } } }
  /** Un bras qui pend : les doigts dans le prolongement, le pouce contre l'index, la paume vers la cuisse et un peu vers l'arrière. Dès que l'avant-bras se lève (on parle avec les mains), le geste filmé revient. */
  repose([racine, milieu, coude], brut, os, mains) {
    const { n, N, q } = this, lu = (i, j, t = q) => Q().fromArray(t, (i * N + j) * 4), met = (r, i, j) => r.normalize().toArray(q, (i * N + j) * 4), vers = (a, b) => os[b].clone().sub(os[a]).normalize(), plie = (r, k) => Q().slerp(r.w < 0 ? r.set(-r.x, -r.y, -r.z, -r.w) : r, k), A = V(), B = V();
    for (const [cote, epaule, ab, ma, dg, po, s] of BRAS) {
      const av = vers(ab, ma), d0 = vers(ma, dg), n0 = V(...mains[cote].slice(0, 3)).cross(d0).normalize(), r0 = vers(ma, po).addScaledVector(d0, -vers(ma, po).dot(d0)); r0.addScaledVector(n0, -r0.dot(n0)).normalize(); const pouce = Q().setFromUnitVectors(vers(po, po + 1), d0.clone().multiplyScalar(.86).addScaledVector(r0, .30).addScaledVector(n0, .40).normalize());
      for (let i = 0; i < n; i++) {
        const P = Q(); let T; for (const b of epaule) { P.multiply(lu(i, b)); if (b === 2) T = P.clone(); } const F = P.clone().multiply(lu(i, ab)), H = F.clone().multiply(lu(i, ma)), f = av.clone().applyQuaternion(F), w = lis(.40, .78, -f.y); if (w <= 0) continue;
        const u = vers(epaule[4], ab).applyQuaternion(P), S = Q().slerp(Q().setFromUnitVectors(f, u), coude * w); F.premultiply(S); H.premultiply(S); f.applyQuaternion(S);   // le coude
        const cap = Math.atan2(...(e => [e.x, e.z])(V(0, 0, 1).applyQuaternion(T))), but = V(-.80 * s, 0, -.60).applyAxisAngle(HAUT, cap), p = n0.clone().applyQuaternion(H); A.copy(p).addScaledVector(f, -p.dot(f)).normalize(); B.copy(but).addScaledVector(f, -but.dot(f)).normalize(); const tour = borne(Math.atan2(A.clone().cross(B).dot(f), A.dot(B)), -1.2, 1.2) * w; F.premultiply(Q().setFromAxisAngle(f, tour * .55)); H.premultiply(Q().setFromAxisAngle(f, tour));   // la paume : l'avant-bras tourne pour moitié, le poignet pour le reste
        H.premultiply(Q().slerp(Q().setFromUnitVectors(d0.clone().applyQuaternion(H), f), .7 * w)); met(P.invert().multiply(F), i, ab); met(F.invert().multiply(H), i, ma);   // le poignet droit
        met(lu(i, dg).slerp(plie(lu(i, dg, brut), racine), w), i, dg); met(lu(i, dg + 1).slerp(plie(lu(i, dg + 1, brut), milieu), w), i, dg + 1); met(lu(i, po).slerp(pouce, w * .85), i, po); met(lu(i, po + 1).slerp(plie(lu(i, po + 1, brut), .45), w), i, po + 1); } } }
  /** Remet la tête droite : la moyenne du regard à sa place, les coups d'œil un peu moins larges. Le cou prend sa part. */
  nivelle(but) {
    const { n, N, q } = this, lu = (i, j) => Q().fromArray(q, (i * N + j) * 4), E = [], e = () => new THREE.Euler(0, 0, 0, 'YXZ'); let mx = 0;
    for (let i = 0; i < n; i++) { const T = lu(i, 0).multiply(lu(i, 1)).multiply(lu(i, 2)), C = T.clone().multiply(lu(i, 3)), H = C.clone().multiply(lu(i, 4)), a = e().setFromQuaternion(H), b = e().setFromQuaternion(T); E.push([T, C, H, a, b.y]); mx += a.x / n; }
    if (but === undefined) { if (mx > -.12 || !this.debout) return; but = -.02; }
    for (let i = 0; i < n; i++) { const [T, C, H, a, yb] = E[i], dy = Math.atan2(Math.sin(a.y - yb), Math.cos(a.y - yb)), S = Q().setFromEuler(new THREE.Euler(but + (a.x - mx) * .6, yb + .85 * Math.tanh(dy * .8 / .85), a.z * .7, 'YXZ')), D = Q().slerp(S.clone().multiply(H.clone().invert()), .45), C2 = D.multiply(C); T.invert().multiply(C2).toArray(q, (i * N + 3) * 4); C2.invert().multiply(S).toArray(q, (i * N + 4) * 4); } }
  /** Quand chaque pied porte : 0 en l'air, 1 sur le talon, 2 sur la plante. Lu une fois dans la capture. */
  appuis(os) {
    const { n, N, q, v, fps } = this, lu = (i, j) => Q().fromArray(q, (i * N + j) * 4), P = (j, f) => os[f].clone().sub(os[j]); this.sol = PIEDS.map(([a, b, c, d]) => {
      const L = []; for (let i = 0; i < n; i++) { const o = V().fromArray(this.t, i * 3), r = lu(i, 0); o.add(P(0, a).applyQuaternion(r)); r.multiply(lu(i, a)); o.add(P(a, b).applyQuaternion(r)); r.multiply(lu(i, b)); o.add(P(b, c).applyQuaternion(r)); r.multiply(lu(i, c)); L.push([V(0, -os[c].y, TALON).applyQuaternion(r).add(o), P(c, d).applyQuaternion(r).add(o)]); }
      return Uint8Array.from(L, ([t, p], i) => { const A = L[(i + n - 1) % n], B = L[(i + 1) % n], vt = Math.abs((B[0].z - A[0].z) * fps / 2 + v), vp = Math.abs((B[1].z - A[1].z) * fps / 2 + v), ht = t.y, hp = p.y - os[d].y; if (!v) return hp < .04 || ht < .04 ? 2 : 0; return hp < .03 && vp < .45 ? (hp > .015 && ht < hp ? 1 : 2) : ht < .045 && vt < .6 ? 1 : 0; }); }); this.croise = [0, 1].map(k => { for (let i = 0; i < n; i++) if (this.sol[k][i] && !this.sol[1 - k][i] && this.sol[1 - k][(i + n - 1) % n]) return (i + Math.round(n * .09)) % n; return 0; }); }
  /** L'instant où le pied k se met à porter seul et où l'autre quitte le sol : c'est là que commence une marche quand on part de l'arrêt. */
  depart(k) { return this.croise[k] / this.fps; }
  /** L'appui du pied k (0 gauche, 1 droit) à cet instant. */
  appui(k) { return this.sol[k][((Math.round(this.time * this.fps) % this.n) + this.n) % this.n]; }
}

// ---------- passer d'un geste à l'autre
// Un seul geste est lu à la fois. L'écart entre ce qu'on montrait et ce qu'on va montrer, avec sa vitesse, s'éteint comme un ressort amorti : pas d'arrêt, pas de saut,
// même si un autre geste arrive au milieu du passage.
const LENTEUR = i => i === TETE || i === 3 ? 1.35 : i >= 5 && i <= 16 || i > 24 ? 1.15 : i >= 17 ? .85 : 1;   // les jambes répondent d'abord, puis le buste, les bras, la tête
const q0 = Q(), q1 = Q(), v0 = V();
/** Vecteur rotation qui mène du quaternion b au quaternion a (les deux rangés à plat). */
function ecart(a, i, b, j, o) { q0.fromArray(a, i); q1.fromArray(b, j).invert(); q0.multiply(q1); if (q0.w < 0) q0.set(-q0.x, -q0.y, -q0.z, -q0.w); const s = Math.hypot(q0.x, q0.y, q0.z), k = s < 1e-6 ? 2 : 2 * Math.atan2(s, q0.w) / s; return o.set(q0.x * k, q0.y * k, q0.z * k); }
export class Passage {
  constructor(N) { this.N = N; this.lu = new Float32Array(N * 4); this.p = new Float32Array(3); this.vu = new Float32Array(N * 4); this.vuP = new Float32Array(3); this.av = new Float32Array(N * 4); this.avP = new Float32Array(3); this.tmp = new Float32Array(N * 4); this.tmpP = new Float32Array(3);
    this.x = new Float32Array(N * 3 + 3); this.v = new Float32Array(N * 3 + 3); this.len = Float32Array.from({ length:N + 1 }, (_, i) => i < N ? LENTEUR(i) : 1); this.reste = 0; this.dt = 0; this.dq = 0; this.neuf = null; }
  /** Oublie tout : la prochaine pose est prise telle quelle. */
  coupe() { this.reste = 0; this.dt = 0; this.neuf = null; }
  avance(a, dt) {
    if (dt <= 0 && this.dt > 0) return;   // rien n'a bougé depuis la dernière image
    const { N, lu, p, vu, vuP, av, avP, x, v } = this, boucle = a.timeScale !== 0, d = a.paused ? 0 : dt * a.timeScale, T0 = a.time; if (boucle) { a.time = (a.time + d) % a.duration; if (a.time < 0) a.time += a.duration; } a.lit(a.time, lu, p, boucle);
    if (this.neuf !== null && this.dt > 0 && dt > 0) { // un geste commence : d'où l'on vient, à quelle vitesse, et vers quoi
      const { tmp, tmpP } = this; if (d) a.lit(T0, tmp, tmpP, boucle); else { tmp.set(lu); tmpP.set(p); } const VM = 9; this.reste = 1; this.dq = this.neuf * .29;
      for (let i = 0; i < N; i++) { ecart(vu, i * 4, av, i * 4, v0).divideScalar(this.dt); const l = v0.length(); if (l > VM) v0.multiplyScalar(VM / l); const vx = v0.x, vy = v0.y, vz = v0.z; ecart(lu, i * 4, tmp, i * 4, v0).divideScalar(dt); const m = Math.min(1, VM / (v0.length() + 1e-6)); v[i * 3] = vx - v0.x * m; v[i * 3 + 1] = vy - v0.y * m; v[i * 3 + 2] = vz - v0.z * m;
        ecart(vu, i * 4, lu, i * 4, v0); x[i * 3] = v0.x + vx * dt; x[i * 3 + 1] = v0.y + vy * dt; x[i * 3 + 2] = v0.z + vz * dt; }
      for (let c = 0; c < 3; c++) { const w = borne((vuP[c] - avP[c]) / this.dt, -1.5, 1.5); v[N * 3 + c] = w - (p[c] - tmpP[c]) / dt; x[N * 3 + c] = vuP[c] + w * dt - p[c]; } }
    else if (this.reste > 0 && dt > 0) { let m = 0; for (let i = 0; i <= N; i++) { const y = 1.386 / (this.dq * this.len[i]), e = Math.exp(-y * dt); for (let k = i * 3; k < i * 3 + 3; k++) { const j = v[k] + x[k] * y; x[k] = e * (x[k] + j * dt); v[k] = e * (v[k] - j * y * dt); m = Math.max(m, Math.abs(x[k]) + Math.abs(v[k]) * .05); } } if (m < 4e-4) this.reste = 0; }
    this.neuf = null; av.set(vu); avP.set(vuP); this.dt = dt || this.dt;
    if (this.reste) { for (let i = 0; i < N; i++) { v0.fromArray(x, i * 3); const l = v0.length(); q0.fromArray(lu, i * 4); if (l > 1e-5) q0.premultiply(q1.setFromAxisAngle(v0.divideScalar(l), l)); q0.toArray(vu, i * 4); } for (let c = 0; c < 3; c++) vuP[c] = p[c] + x[N * 3 + c]; }
    else { vu.set(lu); vuP.set(p); } }
}

// ---------- les pieds
const mB = new THREE.Matrix4(), mC = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V(), qa = Q(), qb = Q(), qc = Q();
const base = (m, u, n) => m.makeBasis(u, n, t3.crossVectors(u, n));   // u et n perpendiculaires, longueur 1
const jambe = () => ({ a:V(), b:V(), c:V(), d:V(), t:V(), qa:Q(), qb:Q(), qc:Q(), but:V(), ox:0, oz:0, vx:0, vz:0, tw:0, tv:0, tx:0, tz:0, px:0, pz:0, sol:0, u:1, sx:0, sz:0, st:0, du:.28, lache:false, leve:0, air:0, qx:1e9, qz:1e9, bas:0, inc:0, ps:0, ht:0, mx:0, mz:0, y:0, vy:0 });
const ressort = (x, v, dem, dt) => { const y = 1.386 / dem, e = Math.exp(-y * dt), j = v + x * y; return [e * (x + j * dt), e * (v - j * y * dt)]; };
/** L'état des deux pieds d'un homme. poser(h, dt) se fait une fois le corps en place, avant les mains ; h.marque(x, z, angle) : un pied vient de se poser. */
export class Pieds {
  constructor() { this.j = [jambe(), jambe()]; this.neuf = true; this.x = this.z = this.a = 0; this.vx = this.vz = this.om = 0; this.fx = this.fz = 0; this.bas = this.y = 0; this.bv = 0; this.pen = 0; this.rou = 0; this.cote = 0; this.calme = 0; this.mene = 0; this.w = 1; this.mq = this.mv = 0; }
  /** Le pied qui reste quand il se met en marche : le plus avancé des deux ; l'autre part. */
  porteur() { const [g, d] = this.j; return this.neuf || g.c.z + this.avant(g) >= d.c.z + this.avant(d) ? 0 : 1; }
  avant(j) { return Math.sin(this.a) * j.ox + Math.cos(this.a) * j.oz; }
  poser(h, dt) {
    const g = h.act, o = h.os, sol = h.sol; if (!g?.debout || !sol || h.niv > 1) { this.neuf = true; this.w = 0; return; }
    const e = h.g.matrixWorld.elements, X = e[12], Z = e[14], si = e[8], co = e[10], an = Math.atan2(si, co), J = this.j; let da = an - this.a; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.hypot(X - this.x, Z - this.z) > .6 || Math.abs(da) > 1.3) this.neuf = true; const debut = this.neuf, iv = dt > 0 ? 1 / dt : 0; this.w = Math.min(1, this.w + dt / .3); const w = lis(0, 1, this.w);
    if (debut) { this.neuf = false; this.x = X; this.z = Z; this.a = an; da = 0; this.vx = this.vz = this.om = this.fx = this.fz = this.bv = this.pen = this.rou = this.cote = this.mene = 0; for (const j of J) { j.ox = j.oz = j.vx = j.vz = j.tw = j.tv = j.sol = 0; j.u = 1; j.lache = false; } }
    // vitesse vraie du corps, dans son propre repère, puis ce qu'elle change
    const wx = (X - this.x) * iv, wz = (Z - this.z) * iv, K = 1 - Math.exp(-dt * 16), lx = co * wx - si * wz, lz = si * wx + co * wz, ax = this.vx, az = this.vz; this.vx += (lx - this.vx) * K; this.vz += (lz - this.vz) * K; this.om += (da * iv - this.om) * K; this.x = X; this.z = Z; this.a = an;
    const K2 = 1 - Math.exp(-dt * 7); this.fx += ((this.vx - ax) * iv - this.fx) * K2; this.fz += ((this.vz - az) * iv - this.fz) * K2; const va = Math.hypot(this.vx, this.vz); this.calme = va < .05 && Math.abs(this.om) < .25 ? this.calme + dt : 0;
    const marche = g.v > 0, cs = marche ? g.v * Math.max(.05, g.timeScale) : 1, kz = marche ? borne(this.vz / cs, -.3, 1.4) : 1, kx = marche ? borne(this.vx / cs, -.5, .5) : 0;
    const Ph = o[0].position, Qh = o[0].quaternion, y0 = sol(X, Z), fond = h.fond?.(X, Z) || 0, /* de combien les pieds s'enfoncent ici */ monde = (x, z) => [X + co * x + si * z, Z - si * x + co * z];
    for (let k = 0; k < 2; k++) {
      const j = J[k], [A, B, C, D] = PIEDS[k]; // la jambe telle que le geste la montre
      j.a.copy(o[A].position).applyQuaternion(Qh).add(Ph); j.qa.copy(Qh).multiply(o[A].quaternion); j.b.copy(o[B].position).applyQuaternion(j.qa).add(j.a); j.qb.copy(j.qa).multiply(o[B].quaternion); j.c.copy(o[C].position).applyQuaternion(j.qb).add(j.b); j.qc.copy(j.qb).multiply(o[C].quaternion); j.d.copy(o[D].position).applyQuaternion(j.qc).add(j.c); j.t.set(0, -h.j[C][1], TALON).applyQuaternion(j.qc).add(j.c);
      const hp = j.d.y - h.j[D][1], ht = j.t.y; j.ht = Math.min(hp, ht);
      // la foulée s'allonge ou raccourcit avec la vitesse vraie : le pied au sol recule exactement comme le corps avance
      const zr = j.c.z - Ph.z, Km = debut ? 1 : 1 - Math.exp(-dt * 15), mx = j.mx += ((marche ? zr * kx : 0) - j.mx) * Km, mz = j.mz += ((marche ? zr * (kz - 1) : 0) - j.mz) * Km; j.leve += ((marche ? -Math.max(0, j.ht) * .35 * (1 - borne(kz, 0, 1)) : 0) - j.leve) * Km;
      const [tx, tz] = monde(j.t.x + mx, j.t.z + mz), [px, pz] = monde(j.d.x + mx, j.d.z + mz);
      let ap = marche ? g.appui(k) : j.ht < .045 ? 2 : 0; if (marche && j.ht > .075) ap = 0; if (!ap) j.lache = false; else if (j.lache && marche) ap = 0;
      const dx = ap === 1 ? tx - j.tx : px - j.px, dz = ap === 1 ? tz - j.tz : pz - j.pz; if (!marche && ap && !j.sol && Math.hypot(dx, dz) * iv > .45) ap = 0; /* il descend encore vers sa place */
      if (debut) { /* rien à tenir encore */ } else if (j.u < 1) { // un petit pas pour se replacer
        j.u = Math.min(1, j.u + dt / j.du); const r = 1 - lis(0, 1, j.u); j.ox = j.sx * r; j.oz = j.sz * r; j.tw = j.st * r; j.vx = j.vz = j.tv = 0; ap = j.u < 1 ? 0 : 2; }
      else if (ap && j.sol) { j.ox -= dx; j.oz -= dz; j.tw -= da; const l = Math.hypot(j.ox, j.oz), M = marche ? .32 : .42; j.vx = j.vz = j.tv = 0; if (l > M) { if (marche) { j.lache = true; ap = 0; } else { j.ox *= M / l; j.oz *= M / l; } } j.tw = borne(j.tw, -.85, .85); }
      else if (!ap) { [j.ox, j.vx] = ressort(j.ox, j.vx, .065, dt); [j.oz, j.vz] = ressort(j.oz, j.vz, .065, dt); [j.tw, j.tv] = ressort(j.tw, j.tv, .065, dt); }
      // la trace : quand le pied se pose, et aussi sous celui qui se tient là sans y être venu à pied (début de scène, autre lieu)
      if (ap === 2 && !debut && (j.sol !== 2 || !marche && this.calme > .35 && j.u >= 1)) { const a = Math.atan2(px - tx, pz - tz) + j.tw, x = (tx + px) / 2 + j.ox + Math.sin(a) * .03, z = (tz + pz) / 2 + j.oz + Math.cos(a) * .03; if (j.sol !== 2 || Math.hypot(x - j.qx, z - j.qz) > .05) { h.marque?.(x, z, a); j.qx = x; j.qz = z; } }
      j.air += ((marche && !ap ? 1 : 0) - j.air) * (1 - Math.exp(-dt * 13));
      j.sol = ap; j.tx = tx; j.tz = tz; j.px = px; j.pz = pz; }
    // en marche : la lecture du geste accélère ou ralentit un peu pour que son pied d'appui soit là où est le vrai (premiers pas courts, allure lente, reprise)
    if (marche && !debut && !g.paused) { let r = 0, m = 0; for (const j of J) if (j.sol) { r += si * j.ox + co * j.oz; m++; } if (m) { const a = Math.abs(g.timeScale) * dt; g.time += borne(-r / m / g.v * dt * 9, -.45 * a, 1.1 * a); if (g.time >= g.duration) g.time -= g.duration; if (g.time < 0) g.time += g.duration; } }
    // debout : un pied resté trop loin de sa place, ou trop tourné, y revient d'un pas ; l'autre attend
    if (!marche && !debut) { const c = lis(.35, 1.5, this.calme), T = .15 - .09 * c, W = .55 - .3 * c, er = J.map(j => Math.max(Math.hypot(j.ox, j.oz) / T, Math.abs(j.tw) / W)), k = er[0] >= er[1] ? 0 : 1, j = J[k], q = J[1 - k]; if (er[k] > 1 && j.u >= 1 && j.sol && (q.u >= 1 || q.u > .7 && er[k] > 2)) { j.u = 0; j.sx = j.ox; j.sz = j.oz; j.st = j.tw; j.du = er[k] > 2.2 ? .20 : .27; } }
    // le terrain sous chaque pied, puis le bassin, qui descend avec le pied le plus bas
    for (const j of J) { const ex = tx => tx + j.ox, ez = tz => tz + j.oz, a = sol(ex(j.tx), ez(j.tz)) - y0, b = sol(ex(j.px), ez(j.pz)) - y0, p = 1 - lis(.05, .20, j.ht); const e = y0 + (a + (b - a) * .28) * w, q = borne(Math.atan2(b - a, .2), -.38, .38) * p * w; if (debut) { j.y = e; j.vy = 0; j.inc = q; } else { let d; [d, j.vy] = ressort(j.y - e, j.vy, .028, dt); j.y = e + d; j.inc += (q - j.inc) * (1 - Math.exp(-dt * 25)); } j.bas = j.y - y0; }
    const but = y0 + borne(Math.min(J[0].bas, J[1].bas), -.30, .08); if (debut) { this.y = but; this.bv = 0; } else { let d; [d, this.bv] = ressort(this.y - but, this.bv, .075, dt); this.y = but + d; } this.bas = borne(this.y - y0, -.35, .22);
    // le corps penche dans l'élan, au départ, à l'arrêt et dans les virages ; le poids passe sur le pied qui porte
    const K3 = 1 - Math.exp(-dt * 9), enl = J[0].u < 1 ? -1 : J[1].u < 1 ? 1 : 0, u = enl < 0 ? J[0].u : J[1].u; this.pen += (borne(this.fz * .016, -.085, .10) + (h.effort || 0) - this.pen) * K3; /* effort : tout le corps penché, pour pousser ou tirer */ this.rou += (borne(this.vz * this.om * .020, -.085, .085) - this.rou) * K3; this.cote += ((enl ? enl * .028 * Math.sin(Math.PI * u) : 0) - this.cote) * K3;
    const H = t1.copy(Ph); qa.setFromAxisAngle(t2.set(1, 0, 0), this.pen).multiply(qb.setFromAxisAngle(t2.set(0, 0, 1), -this.rou)); H.applyQuaternion(qa); H.x += this.cote; H.y += this.bas; qc.copy(qa).multiply(Qh);
    // les buts des chevilles, et ce que les jambes peuvent atteindre
    let manque = 0; for (let k = 0; k < 2; k++) { const j = J[k], pi = j.sol === 1 ? j.t : j.d, l = Math.hypot(j.sx, j.sz), b = j.u < 1 ? Math.sin(Math.PI * j.u) : 0; j.inv = b ? .35 * Math.sin(2 * Math.PI * j.u) : 0; j.but.copy(j.c).sub(pi).applyAxisAngle(HAUT, j.tw).add(pi); j.but.x += j.mx + co * j.ox - si * j.oz; j.but.z += j.mz + si * j.ox + co * j.oz; j.but.y += j.bas + j.leve + fond * (.85 * j.air + .8 * b) + b * (.045 + .10 * Math.min(.3, l));
      const [A, B, C] = PIEDS[k]; j.l1 = o[B].position.length(); j.l2 = o[C].position.length(); j.h = (j.h ||= V()).copy(o[A].position).applyQuaternion(qc).add(H); if (j.sol) { const M = (j.l1 + j.l2) * .997, dh = (j.but.x - j.h.x) ** 2 + (j.but.z - j.h.z) ** 2; const q = dh < M * M ? j.but.y + Math.sqrt(M * M - dh) - j.h.y : -.2; if (marche && q < -.11) j.lache = true; manque = Math.min(manque, q); } } /* trop loin derrière : ce pied quitte le sol */
    manque = Math.max(-.11, manque); if (debut) { this.mq = manque; this.mv = 0; } else { let d; [d, this.mv] = ressort(this.mq - manque, this.mv, manque < this.mq ? .022 : .06, dt); this.mq = manque + d; } manque = this.mq; H.y += manque; o[0].position.copy(H); o[0].quaternion.copy(qc);
    // chaque jambe : la hanche et la cheville sont données, le genou reste dans son plan
    for (let k = 0; k < 2; k++) { const j = J[k], [A, B, C] = PIEDS[k]; j.h.y += manque; const T0 = (j.w0 ||= V()).copy(j.c).sub(j.a).normalize(), U0 = (j.u0 ||= V()).copy(j.b).sub(j.a).normalize(), W0 = (j.v0 ||= V()).copy(j.c).sub(j.b).normalize(), av = (j.f ||= V()).copy(DEVANT).applyQuaternion(Qh); av.y = 0; av.normalize();
      const p0 = (j.p0 ||= V()).copy(j.b).sub(j.a); p0.addScaledVector(T0, -p0.dot(T0)); const s = p0.dot(av); if (s < 0) p0.addScaledVector(av, -s); p0.addScaledVector(av, .03); p0.addScaledVector(T0, -p0.dot(T0)).normalize();
      const T1 = (j.w1 ||= V()).copy(j.but).sub(j.h), L = j.l1 + j.l2; let d = T1.length(); T1.divideScalar(d); { const m = L * .985; if (d > m) d = m + (L * .9995 - m) * (1 - Math.exp(-(d - m) / (L * .0145))); } /* une jambe tendue arrive en douceur à sa longueur */ d = Math.max(d, Math.abs(j.l1 - j.l2) + .02);
      const p1 = (j.p1 ||= V()).copy(p0).applyQuaternion(qa).applyAxisAngle(HAUT, j.tw * .5); p1.addScaledVector(T1, -p1.dot(T1)).normalize(); const ca = borne((j.l1 * j.l1 + d * d - j.l2 * j.l2) / (2 * j.l1 * d), -1, 1), ge = (j.g ||= V()).copy(j.h).addScaledVector(T1, j.l1 * ca).addScaledVector(p1, j.l1 * Math.sqrt(1 - ca * ca)), ch = (j.k ||= V()).copy(j.h).addScaledVector(T1, d);
      const tourne = (d0, d1, q) => { const n0 = (j.n0 ||= V()).crossVectors(T0, p0), n1 = (j.n1 ||= V()).crossVectors(T1, p1); n0.addScaledVector(d0, -n0.dot(d0)).normalize(); n1.addScaledVector(d1, -n1.dot(d1)).normalize(); return q.premultiply(qb.setFromRotationMatrix(base(mB, d1, n1).multiply(base(mC, d0, n0).transpose()))); };
      tourne(U0, t2.copy(ge).sub(j.h).normalize(), j.qa); tourne(W0, t2.copy(ch).sub(ge).normalize(), j.qb);
      const f = t2.copy(DEVANT).applyQuaternion(j.qc.premultiply(qb.setFromAxisAngle(HAUT, j.tw))); f.y = 0; f.normalize(); if (j.inc || j.inv) j.qc.premultiply(qb.setFromAxisAngle(t3.set(f.z, 0, -f.x), j.inv - j.inc));
      o[C].quaternion.copy(j.qb).invert().multiply(j.qc); o[B].quaternion.copy(j.qa).invert().multiply(j.qb); o[A].quaternion.copy(qc).invert().multiply(j.qa); }
    // la tête et les épaules partent un peu avant le corps dans un virage
    this.mene += (borne(this.om * .13, -.38, .38) * lis(.15, .8, va) - this.mene) * K3; if (Math.abs(this.mene) > .004) { o[2].quaternion.multiply(qb.setFromAxisAngle(HAUT, this.mene * .3)); o[TETE].quaternion.multiply(qb.setFromAxisAngle(HAUT, this.mene * .7)); }
    o[0].updateMatrixWorld(true); }
  /** Un genou en terre : le genou et la pointe du pied arrière touchent la neige, le talon levé ; l'autre pied est à plat devant. w : de 0 (debout) à 1. */
  agenou(h, w) { h.agenouille = w;
    const o = h.os, sol = h.sol, P = i => o[i].getWorldPosition(V()), tourne = (i, q) => { o[i].parent.getWorldQuaternion(qa); o[i].getWorldQuaternion(qb); o[i].quaternion.copy(qa.invert().multiply(q).multiply(qb)); o[i].updateMatrixWorld(true); }, vers = (i, u, v) => tourne(i, Q().slerp(qc.setFromUnitVectors(u.normalize(), v.normalize()), w));
    const garde = (i, q) => { o[i].parent.getWorldQuaternion(qa); o[i].quaternion.copy(qa.invert().multiply(q)); o[i].updateMatrixWorld(true); }, pointe = (C, D, haut) => { const c = P(C), d = P(D), f = V(d.x - c.x, 0, d.z - c.z).normalize(), l = c.distanceTo(d), a = Math.asin(borne((sol(d.x, d.z) + haut - c.y) / l, -.95, .5)) - Math.asin(borne((d.y - c.y) / l, -1, 1)); tourne(C, Q().setFromAxisAngle(f.cross(HAUT), a * w)); };
    if (!sol || w < .01) return; const k = P(18).y < P(22).y ? 0 : 1, [, B, C, D] = PIEDS[k], [E, F, G, H] = PIEDS[1 - k];
    let g = P(B); o[0].position.y += borne(sol(g.x, g.z) + .07 - g.y, -.25, .25) * w; o[0].updateMatrixWorld(true);
    { g = P(B); const u = P(C).sub(g), l = u.length(), q = o[C].getWorldQuaternion(Q()), n = V(u.x, 0, u.z).normalize(), s = borne((sol(g.x + n.x * l, g.z + n.z * l) + .190 - g.y) / l, -.4, .7), av = n.clone().negate(); vers(B, u, n.multiplyScalar(Math.sqrt(1 - s * s)).setY(s)); garde(C, q); pointe(C, D, .038);
      tourne(D, Q().slerp(qc.setFromUnitVectors(V(0, 0, 1).applyQuaternion(o[D].getWorldQuaternion(qb)).normalize(), av), w)); /* le pied debout sur ses orteils, eux à plat */ }
    { const a = P(E), b = P(F), c = P(G), q = o[G].getWorldQuaternion(Q()), l1 = a.distanceTo(b), l2 = b.distanceTo(c), t = V(c.x, sol(c.x, c.z) + h.j[G][1], c.z).sub(a), d = Math.min(t.length(), (l1 + l2) * .99), p = b.clone().sub(a); t.normalize(); p.addScaledVector(t, -p.dot(t)).normalize(); const ca = borne((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
      const ge = a.clone().addScaledVector(t, l1 * ca).addScaledVector(p, l1 * Math.sqrt(1 - ca * ca)); vers(E, b.sub(a), ge.sub(a)); const b1 = P(F); vers(F, P(G).sub(b1), a.addScaledVector(t, d).sub(b1)); garde(G, q); pointe(G, H, h.j[H][1]); } }
}
