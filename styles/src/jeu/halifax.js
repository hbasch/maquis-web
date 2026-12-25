// L'avion du parachutage : un quadrimoteur Halifax, comme ceux qui venaient d'Algérie pour le Vercors le 13 novembre 1943. Il répond à la lettre
// en battant des ailes, au-dessus des sapins, puis il revient larguer. On ne voit de lui qu'une masse sombre contre le ciel de lune : feux éteints,
// ventre peint en noir, et la lueur des échappements. Cotes : envergure 30,12 m, longueur 21,8 m, ailes à mi-fuselage, deux dérives.
// Dessiné deux fois plus petit et deux fois plus près, à la moitié de sa vitesse : à l'œil, c'est pareil, et il reste dans le ciel du décor.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pousse } from './lieux.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl2 = (v, a, b) => Math.max(a, Math.min(b, v)), cl = v => cl2(v, 0, 1), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, tour = a => Math.atan2(Math.sin(a), Math.cos(a));
const K = .5, VITESSE = 62 * K, HAUT = 130 * K; // échelle ; 62 m/s, volets sortis ; 130 m au-dessus de la clairière

/** Une peau tendue entre des couples : chaque couple est une boucle de points, du nez vers la queue ou de l'emplanture vers le bout. */
function peau(l) {
  const n = l[0].length, p = [], id = []; for (const c of l) for (const q of c) p.push(...q);
  for (let i = 0; i < l.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; id.push(a, b, b + n, a, b + n, a + n); }
  for (const [i, s] of [[0, -1], [l.length - 1, 1]]) for (let j = 1; j < n - 1; j++) id.push(i * n, i * n + (s > 0 ? j : j + 1), i * n + (s > 0 ? j + 1 : j)); // les deux bouts fermés
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); return g;
}
/** Un corps allongé suivant z : [z, demi-largeur, demi-hauteur, axe en y] ; e : 2, rond ; plus, les flancs plats du Halifax. */
const corps = (l, e = 2, x = 0) => peau(l.map(([z, a, b, y = 0]) => Array.from({ length:16 }, (_, i) => { const t = i / 16 * 6.2832, c = Math.cos(t), s = Math.sin(t); return [x + a * Math.sign(c) * Math.abs(c) ** (2 / e), y + b * Math.sign(s) * Math.abs(s) ** (2 / e), z]; })));
/** Une aile : [écart au milieu, corde, bord d'attaque en z, hauteur, épaisseur]. s : le côté. */
const PROFIL = [[0, 0], [.04, .46], [.14, .85], [.34, 1], [.66, .60], [1, .04], [1, -.04], [.66, -.42], [.34, -.72], [.14, -.62], [.04, -.36]];
const aile = (l, s) => peau(l.map(([x, c, z, y, t]) => PROFIL.map(([u, v]) => [x * s, y + v * t / 2, z - u * c])));

function modele() {
  const l = [];
  l.push(corps([[8.95, .08, .10, -.18], [8.80, .40, .44, -.17], [8.35, .66, .80, -.13], [7.6, .80, 1.12, -.05], [6.4, .84, 1.36, .02], [4.9, .85, 1.46, .04], [-2.2, .85, 1.46, .04], [-5.2, .82, 1.32, .13], [-8.4, .68, 1.04, .30], [-11.0, .52, .78, .46], [-12.3, .46, .66, .54], [-12.85, .30, .44, .56], [-12.95, .08, .12, .56]], 2.7));
  l.push(corps([[6.0, .10, .10, 1.42], [5.5, .52, .40, 1.46], [4.4, .56, .46, 1.50], [3.3, .40, .22, 1.46], [2.9, .08, .05, 1.42]])); // la verrière du poste
  l.push(corps([[-1.35, .08, .08, 1.50], [-1.55, .50, .34, 1.55], [-2.35, .60, .52, 1.60], [-3.15, .46, .36, 1.55], [-3.45, .08, .08, 1.48]])); // la tourelle dorsale
  for (const s of [1, -1]) {
    l.push(aile([[0, 5.0, 3.15, .10, .92], [3.9, 4.85, 3.05, .10, .86], [6.6, 4.25, 2.72, .28, .68], [10.2, 3.25, 2.12, .55, .44], [13.4, 2.15, 1.45, .79, .25], [14.6, 1.45, 1.05, .88, .16], [15.0, .55, .60, .91, .07]], s));
    l.push(aile([[0, 2.75, -9.75, .98, .34], [2.6, 2.45, -9.85, .98, .28], [4.6, 1.95, -10.05, .98, .18], [4.85, 1.0, -10.3, .98, .08]], s));
    for (const [x, y, z] of [[3.55, .06, 3.05], [7.75, .36, 2.55]]) { // les Merlin : longs fuseaux qui dépassent loin devant l'aile
      l.push(corps([[z + 2.75, .04, .04, y], [z + 2.55, .20, .20, y], [z + 2.20, .34, .36, y], [z + 2.15, .52, .58, y - .06], [z + 1.2, .56, .74, y - .14], [z - .4, .58, .80, y - .14], [z - 2.4, .50, .62, y - .10], [z - 4.6, .22, .24, y], [z - 5.4, .04, .04, y + .02]], 2.3, x * s)); }
    // la dérive : un grand rectangle arrondi, de part et d'autre du plan fixe
    const D = [[-9.30, .2], [-9.42, 1.5], [-9.75, 2.45], [-10.4, 2.86], [-11.6, 2.90], [-12.25, 2.55], [-12.38, 1.6], [-12.38, -.1], [-12.15, -1.05], [-11.4, -1.38], [-10.3, -1.20], [-9.55, -.70]], c = q => D.map(([z, y]) => [s * (4.55 + q * (Math.abs(z + 10.6) < 1.3 ? .10 : .03)), y + .55, z]); l.push(peau([c(1), c(-1)]));
  }
  const g = mergeGeometries(l.map(q => { const h = q.toNonIndexed(); h.computeVertexNormals(); return h; })); g.scale(K, K, K); return g;
}

// Deux passages : il arrive vers celui qui a fait la lettre, bat des ailes et passe au-dessus de lui ; puis il revient dans l'axe des feux et largue.
const ICI = [5.6, 10], AXE = V(-.26, 0, .966); // où tombent les deux premiers containers ; l'axe du passage, celui des feux, face au vent
const PASSE = { 1:{ t0:5.3, d:7.6 }, 2:{ t0:3.6, d:9.4 } }, FILM = 5.0; // quand il est au-dessus, et quand il est trop loin pour être vu ; le premier plan
export const GRAVE = .8; // quatre gros moteurs : le même passage, plus bas et plus lent que l'avion qui cherche les fumées

export class Halifax {
  constructor(h) { this.h = h; this.j = h.j; this.t = -1; this.vus = []; }
  faire() {
    if (this.g) return this.g; const g = this.g = new THREE.Group(), S = this.j.S, u = this.u = { l:{ value:V(0, 1, 0) }, k:{ value:.2 } };
    const m = new THREE.Mesh(modele(), new THREE.ShaderMaterial({ side:2, uniforms:u, vertexShader:'varying vec3 n, w; void main(){ n=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      // la lune prend le dessus des ailes et le flanc ; le ventre reste noir ; l'air de la nuit l'éclaircit un peu avec la distance
      fragmentShader:'uniform vec3 l; uniform float k; varying vec3 n, w; void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; vec3 v=normalize(cameraPosition-w); float d=max(dot(N,l),0.), r=pow(1.-abs(dot(N,v)),3.)*max(dot(N,l)+.25,0.); vec3 c=vec3(.0018,.0024,.0034)+vec3(.030,.041,.060)*(d*.55+r*.8)*smoothstep(-.35,.25,N.y); gl_FragColor=vec4(mix(c,vec3(.0009,.0016,.0032),k),1.); }' })); m.frustumCulled = false; g.add(m);
    const d = new THREE.CircleGeometry(1.98 * K, 26), h = new THREE.MeshBasicMaterial({ color:'#5a6a84', transparent:true, opacity:.010, side:2, depthWrite:false, fog:false }), f = new THREE.MeshBasicMaterial({ color:new THREE.Color('#ff7a2a').multiplyScalar(.55), fog:false }), e = new THREE.SphereGeometry(.075 * K, 6, 4).scale(1, 1, 3.2);
    for (const s of [1, -1]) for (const [x, y, z] of [[3.55, .06, 5.35], [7.75, .36, 4.85]]) { const q = new THREE.Mesh(d, h); q.position.set(x * s * K, y * K, z * K); g.add(q); for (const c of [1, -1]) { const p = new THREE.Mesh(e, f); p.position.set((x * s + c * .58) * K, (y + .16) * K, (z - 1.35) * K); g.add(p); } } // les hélices, un voile ; les échappements, deux braises par moteur
    g.traverse(o => { o.renderOrder = 4; }); g.visible = false; S.sc.add(g); return g;
  }
  /** Dessiné un instant, minuscule, sur le noir : la carte graphique l'a prêt. */
  prete() { this.faire(); this.tp = .9; this.cimes(); }
  /** Les arbres autour de la clairière : où, haut comment, larges comment. */
  cimes() { return this.ar ||= (this.j.S.FORETS || []).filter(f => /^(grand|lisiere|moyen)$/.test(f.k)).flatMap(f => { const b = [0, 0]; for (const m of f.ms || []) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); b[0] = Math.max(b[0], g.boundingBox.max.y); b[1] = Math.max(b[1], g.boundingBox.max.x); } return f.l.filter(t => Math.hypot(t.x - ICI[0], t.z - ICI[1]) < 36).map(t => [t.x, t.z, b[0] * t.s, b[1] * t.s]); }); }
  /** La direction de la lune. */
  lune() { const s = this.j.S.sun; return s ? s.position.clone().sub(s.target.position).normalize() : V(-.31, .53, -.79); }
  /** De quel côté il arrive, vu d'ici : à gauche de la lune, dans la trouée où les cimes sont les plus basses. */
  trouee(x, z) {
    const L = this.lune(), a0 = Math.atan2(L.x, L.z), A = this.cimes().map(([X, Z, H, R]) => [Math.atan2(X - x, Z - z), Math.hypot(X - x, Z - z), H, R]);
    const cime = a => { let h = 0; for (const [b, d, H, R] of A) { const e = Math.abs(tour(b - a)); if (e > 1.2) continue; const w = d * Math.sin(e); if (w < R) h = Math.max(h, Math.atan2(H * (1 - w / R * .8) - 1.3, d)); } return h; };
    let m = 1e9, b = a0 + .5; for (let i = -1; i <= 14; i++) { const a = a0 + i * .055; let s = 0, h = 0; for (const q of [-.1, -.066, -.033, 0, .033, .066, .1]) { const c = cime(a + q); s += c / 7; h = Math.max(h, c); } const n = s + .5 * h + Math.abs(i) * .0066; if (n < m) { m = n; b = a; } } return b;
  }
  /** n : 1, il a vu la lettre de c et vient vers lui ; 2, il revient et largue. */
  passe(n, c) {
    const j = this.j, a = n === 1 ? this.a = this.trouee(c.x, c.z) : 0; this.faire(); this.n = n; this.t = 0; this.c = c; this.d = n === 1 ? V(-Math.sin(a), 0, -Math.cos(a)) : AXE; this.p0 = n === 1 ? [c.x, c.z] : ICI; this.u.l.value.copy(this.lune()); this.filme_ = n === 1;
    this.place(); j.son.avion?.(this.ou, Math.max(0, 15 - PASSE[n].t0 * GRAVE), GRAVE);
  }
  get la() { return this.t >= 0 && this.t < PASSE[this.n].d; }
  /** Il fait encore la lettre, la lampe levée, tant que l'avion arrive. */
  get salue() { return this.la && this.n === 1 && this.t < 3.5; }
  /** Pour le son : où il est, et combien il couvre le reste. */
  get ou() { return this.la ? this.g.position.toArray() : null; }
  get fort() { return this.la ? .55 * Math.exp(-(((this.t - PASSE[this.n].t0) / 2) ** 2)) : 0; }
  place() {
    const t = this.t, s = (t - PASSE[this.n].t0) * VITESSE, d = this.d, [x, z] = this.p0, b = this.n === 1 ? .27 * Math.sin((t - .5) * 2.7) * lis(.4, 1.1, t) * (1 - lis(4.2, 5.2, t)) : .04 * Math.sin(t * 1.7); // il bat des ailes : francs, mais lourds, il pèse vingt-cinq tonnes
    this.g.position.set(x + d.x * s - d.z * 5 * K, this.j.haut(x, z) + HAUT + .25 * Math.sin(t * 1.3), z + d.z * s + d.x * 5 * K); this.g.rotation.set(.015, Math.atan2(d.x, d.z), b, 'YXZ'); this.u.k.value = .10 + .35 * cl(Math.abs(s) / 150);
  }
  /** À chaque image, avant les corps. */
  pas(dt) {
    const g = this.g, j = this.j; if (!g) return; if (this.tp > 0) { this.tp -= dt; g.visible = true; g.scale.setScalar(.001); g.position.set(j.c.x, j.haut(j.c.x, j.c.z) + 1, j.c.z); return; }
    if (this.t >= 0) { this.t += dt; if (!this.la || this.h.G.ph !== 'para') this.t = -1; } g.visible = this.t >= 0; g.scale.setScalar(1); if (g.visible) this.place();
    if (this.filme_ && this.la && !j.c.geste) { this.filme_ = false; if (this.t < 1.6) this.film(FILM - this.t); } // on finit d'abord son geste
    if (this.n === 1 && this.c) { const t = this.t, on = t > .75 && t < 1.38 || t > 1.62 && t < 1.80 || t > 2.05 && t < 2.70; if (on !== !!this.on) { this.on = on; this.h.tor.allume(on, this.c); } } // K, encore une fois
    // tous le suivent des yeux
    const k = this.t > .5 && (this.n === 1 || this.h.G.h.etape === 'moteur') ? .9 : 0; if (k) for (const n in j.C) { const c = j.C[n]; if (!c.guette && c.h.g.visible && !c.terre) { c.guette = { p:g.position, k:0 }; this.vus.push(c); } }
    if (this.vus.length) { let r = 0; for (const c of this.vus) if (c.guette?.p === g.position) { c.guette.k += (k - c.guette.k) * Math.min(1, dt * 2.6); r = Math.max(r, c.guette.k); } if (!k && r < .02) { for (const c of this.vus) if (c.guette?.p === g.position) c.guette = null; this.vus = []; } }
  }
  /** Derrière celui qui a fait la lettre, bas, la lampe contre le ciel : on lève les yeux avec lui. */
  film(d) {
    const j = this.j, c = this.c, a = this.a, D = [Math.sin(a), Math.cos(a)], G = [Math.cos(a), -Math.sin(a)], q = V(), autres = Object.values(j.C).filter(o => o !== c && o.h.g.visible); let e = .19, t0 = 0, P = null;
    for (const [r, g] of [[2.3, .9], [2.3, -.9], [2.0, .7], [2.9, 1.3], [2.9, -1.3], [2.0, -.7]]) { const x = c.x - D[0] * r + G[0] * g, z = c.z - D[1] * r + G[1] * g, [X, Z] = pousse(j.obs, x, z, .35); if (Math.hypot(X - x, Z - z) < .3 && !autres.some(o => Math.hypot(o.x - X, o.z - Z) < 1)) { P = [X, Z]; break; } } P ||= [c.x - D[0] * 2.3, c.z - D[1] * 2.3];
    j.filme(d, () => { const t = j.film.t, dt = t - t0; t0 = t; q.copy(this.g.position); const y = j.haut(...P) + 1.12, s = Math.atan2(q.y - y, Math.max(1, (q.x - P[0]) * D[0] + (q.z - P[1]) * D[1])); e += (cl2(s - .20 + .17 * lis(.9, 3.2, t), .19, 1.06) - e) * (1 - Math.exp(-dt * 5)); const b = a - .07;
      if (c === j.c) { c.tourne(a, dt, 5); j.cy = a; j.cp = -.10; } const o = [P[0], 1.12, P[1], P[0] + Math.sin(b) * Math.cos(e) * 9, y + Math.sin(e) * 9, P[1] + Math.cos(b) * Math.cos(e) * 9]; return [o, o, 0, 39]; });
  }
}
