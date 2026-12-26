// Les oiseaux qui renseignent le camp, et l'arbre du pic noir.
// Le geai des chênes crie dès que quelqu'un monte : trente-quatre centimètres, brun rosé, la moustache noire, le croupion blanc, un éclat bleu au poignet de l'aile.
// Le pic noir, grand comme une corneille, calotte rouge et bec d'ivoire, frappe sur un sapin mort debout : de longs trous, des copeaux frais dans la neige.
// D'après les fiches de Larousse, de la LPO du Tarn et de la DREAL Grand Est. Repère d'un oiseau : le bec vers +z, le dos vers +y, l'aile gauche vers +x.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dehors } from './armee.js'; import { D as image } from './matieres.js'; import { PIC } from '../jeu/lieux.js';
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lis = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mel = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const alea = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(61357);

// ---------- de quoi coudre une peau : des rangées de points avec leur couleur
class Peau {
  constructor() { this.p = []; this.c = []; this.i = []; }
  /** n rangées de m cases ; f(u, v) rend [x, y, z, couleur]. */
  grille(n, m, f) { const o = this.p.length / 3; for (let a = 0; a <= n; a++) for (let b = 0; b <= m; b++) { const [x, y, z, c] = f(a / n, b / m); this.p.push(x, y, z); this.c.push(...c); } for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const k = o + a * (m + 1) + b, l = k + m + 1; this.i.push(k, l, k + 1, l, l + 1, k + 1); } return this; }
  /** Un corps tourné autour de z : étages [z, demi-largeur, demi-hauteur, milieu] ; teinte(z, dos) avec dos de -1 (ventre) à 1. */
  corps(et, teinte, n = 24, m = 14) {
    const c = new THREE.CatmullRomCurve3(et.map(e => V(e[1], e[2], e[3])), false, 'centripetal'), z = new THREE.CatmullRomCurve3(et.map(e => V(e[0], 0, 0)), false, 'centripetal');
    return this.grille(n, m, (u, v) => { const q = c.getPoint(u), Z = z.getPoint(u).x, a = v * 2 * PI, s = Math.sin(a); return [Math.cos(a) * q.x, q.z + s * q.y, Z, teinte(Z, s, Math.cos(a))]; });
  }
  bille(x, y, z, r, c) { return this.grille(5, 7, (u, v) => { const a = u * PI, b = v * 2 * PI; return [x + Math.sin(a) * Math.cos(b) * r, y + Math.cos(a) * r, z + Math.sin(a) * Math.sin(b) * r, c]; }); }
  finir() { const g = new THREE.BufferGeometry(), n = this.p.length / 3, a = new Float32Array(n * 3), u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a.set([1, .5, 0], i * 3); u.set([this.p[i * 3], this.p[i * 3 + 2]], i * 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aux', new THREE.BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
// les barbes des plumes, couchées vers la queue ; un duvet qui ne brille pas
const plume = r => dehors('plume' + r, { color:'#ffffff', roughness:r, side:2, vertexColors:true }, 'float b=vn(vec2(vLp.x*420.,vLp.z*90.))*.6+vn(vec2(vLp.x*150.+vLp.y*130.,vLp.z*46.)+5.)*.4; hB=.00035*b; diffuseColor.rgb*=.74+.46*b;', { force:.7 });

/** Une aile ouverte : le bras, puis la main et ses neuf rémiges écartées en doigts. s : 1 à gauche, -1 à droite ; D : ses mesures et ses couleurs. */
function aile(s, D) {
  const B = new Peau().grille(8, 6, (u, v) => { const c = D.corde * (.92 + .10 * u), bord = v > .95 ? .010 * Math.abs(Math.sin(u * 7 * PI)) : 0; return [s * u * D.bras, .012 * Math.sin(v * PI) * (1 - .3 * u) - .004 * v, .022 - v * c - bord, D.dessus(u, v)]; });
  const H = new Peau(), N = 9; for (let k = 0; k < N; k++) { // la première, au bord d'attaque, est courte ; les plus longues sont au milieu
    const f = k / (N - 1), t = .10 + 1.30 * f ** 1.05, L = D.main * (.74 + .26 * Math.sin(PI * (k + 1.2) / (N + .4))) * (1 - .16 * f), w = D.rem * (1 + .25 * f), d = [Math.cos(t), -Math.sin(t)], n = [d[1], -d[0]], b = [.012 * (1 - f), .016 - .030 * f];
    H.grille(6, 2, (u, v) => { const l = w * (v - .5) * (.62 + .50 * Math.sin(PI * cl(u * 1.05 + .08))) * (u > .86 ? 1 - .72 * ((u - .86) / .14) ** 2 : 1); return [s * (b[0] + d[0] * L * u + n[0] * l), .0011 * k + .018 * u * u * (1 - .5 * f) + .004 * Math.abs(v - .5), b[1] + d[1] * L * u + n[1] * l, D.remige(u, k, v)]; }); }
  H.grille(5, 7, (u, v) => { const t = .02 + 1.36 * v, r = D.main * (.44 - .10 * v) * u; return [s * (r * Math.cos(t)), .0125 - .006 * u, .020 - .024 * v - r * Math.sin(t), D.couvre(u, v)]; }); // les couvertures, par-dessus la racine des rémiges
  return [B.finir(), H.finir()];
}
/** Monte un oiseau : corps, tête à part, deux ailes articulées à l'épaule et au poignet. */
function monter(nom, mat, { tronc, tete, cou, epaule, D, repli }) {
  const g = new THREE.Group(), maille = (geo, p) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.layers.enable(1); m.userData.appui = 0; p.add(m); return m; }, T = new THREE.Group(); maille(tronc, g); T.position.set(...cou); maille(tete, T); g.add(T);
  const ailes = [1, -1].map(s => { const [b, h] = aile(s, D), A = new THREE.Group(), P = new THREE.Group(); A.position.set(s * epaule[0], epaule[1], epaule[2]); P.position.set(s * D.bras, 0, 0); maille(b, A); maille(h, P); A.add(P); g.add(A); return { A, P, s }; }), R = repli && maille(repli, g);
  g.name = nom; g.visible = false; const X = V(), Y = V(), Z = V();
  return { g, tete:T,
    /** En vol : où, vers où, le battement (en tours), combien il plane (0 à 1), combien il penche. */
    vole(p, d, w, plane = 0, penche = 0) {
      g.visible = true; g.position.copy(p); Z.copy(d).normalize(); X.crossVectors(HAUT, Z).normalize(); Y.crossVectors(Z, X); g.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)).multiply(Q.setFromAxisAngle(V(0, 0, 1), penche)); if (R) R.visible = false; T.rotation.set(-.05, 0, 0);
      const a = w * 2 * PI, k = 1 - plane, haut = (.18 + .92 * Math.sin(a)) * k + .16 * plane, main = (.62 * Math.sin(a - 1.1) + .10) * k + .05 * plane, monte = Math.max(0, Math.cos(a)) * k; g.position.y += .018 * Math.sin(a - 1.7) * k; // le corps descend quand l'aile monte
      for (const { A, P, s } of ailes) { A.visible = true; A.rotation.set(0, s * (.10 + .30 * monte), s * haut); P.rotation.set(0, s * (.05 + .75 * monte), s * main); } },
    /** Posé, les ailes repliées. */
    pose() { g.visible = true; for (const { A } of ailes) A.visible = false; if (R) R.visible = true; } };
}

// ---------- le geai
function geai() {
  const brun = [.335, .200, .140], dos = [.270, .165, .125], clair = [.46, .33, .26], blanc = [.74, .73, .71], noir = [.010, .010, .012], bleu = [.050, .200, .560];
  const tronc = new Peau().corps([[-.098, .0085, .0065, .006], [-.078, .019, .017, .002], [-.040, .031, .031, -.004], [0, .035, .035, -.005], [.030, .029, .029, 0], [.052, .021, .021, .006]], (z, h) => z < -.050 ? mel(h > .1 ? blanc : clair, blanc, lis(-.050, -.080, z)) : mel(clair, dos, lis(-.55, .55, h)));
  tronc.grille(6, 6, (u, v) => { const w = .015 + .024 * u, x = (v - .5) * 2 * w; return [x, .006 + .004 * (1 - Math.abs(v * 2 - 1)) - .002 * u, -.088 - .146 * u - .006 * Math.cos((v - .5) * PI) * u, noir]; }); // la queue, noire, coupée droit
  const tete = new Peau().corps([[-.006, .021, .021, 0], [.014, .0205, .021, .003], [.032, .017, .0175, .003], [.043, .0095, .0100, .000], [.058, .0050, .0060, -.0005], [.073, .0008, .0010, -.0030]], (z, h, c) => z > .043 ? [.022, .021, .021] : h < -.05 && h > -.62 && z > .020 ? noir : h < -.5 ? blanc : h > .45 && z > .004 ? mel([.42, .37, .33], noir, .55 * lis(.2, .6, Math.sin(z * 900) * .5 + .5)) : brun, 22, 14);
  for (const s of [-1, 1]) { tete.bille(s * .0162, .0075, .0290, .0036, [.52, .60, .66]); tete.bille(s * .0186, .0077, .0296, .0021, [.004, .004, .004]); }
  const D = { bras:.112, corde:.112, main:.158, rem:.027,
    dessus:(u, v) => v < .36 ? mel(brun, dos, u) : v < .44 ? noir : u > .30 && v < .90 ? mel(noir, blanc, .92 * lis(.30, .42, u) * (1 - lis(.80, .88, v))) : noir, // le miroir blanc des secondaires
    remige:(u, k) => u > .30 && k < 5 ? [.055, .053, .055] : noir,
    couvre:(u, v) => v < .60 ? mel(bleu, noir, .82 * lis(.35, .65, Math.sin(u * 52) * .5 + .5)) : noir }; // le bleu barré de noir
  return monter('geai', plume(.82), { tronc:tronc.finir(), tete:tete.finir(), cou:[0, .007, .050], epaule:[.024, .016, .026], D });
}

// ---------- le pic noir
function picNoir() {
  const noir = [.0050, .0050, .0058], lustre = [.0075, .0080, .0112], rouge = [.40, .016, .010], ivoire = [.56, .52, .43];
  const tronc = new Peau().corps([[-.115, .013, .010, .004], [-.090, .028, .025, .002], [-.040, .044, .042, -.004], [.010, .050, .048, -.005], [.050, .042, .041, -.002], [.085, .028, .028, .004], [.100, .024, .024, .006]], (z, h) => h > .2 ? lustre : noir);
  tronc.grille(8, 4, (u, v) => { const w = .016 + .020 * Math.sin(PI * (.18 + .72 * u)) * (1 - .55 * u * u), x = (v - .5) * 2 * w; return [x, .004 - .007 * Math.abs(v * 2 - 1) - .020 * u * u, -.105 - .175 * u - .018 * (1 - Math.abs(v * 2 - 1)) * u, noir]; }); // une queue raide, en coin, qui sert d'appui
  for (const s of [-1, 1]) tronc.grille(5, 4, (u, v) => { const a = v * 2 * PI, l = u; return [s * (.022 + .010 * l) + Math.cos(a) * .0045, -.038 - .034 * l, .020 + .022 * l + Math.sin(a) * .0045, [.07, .075, .085]]; }); // les pattes, agrippées
  const tete = new Peau().corps([[-.012, .025, .025, 0], [.030, .0215, .0225, .001], [.062, .0235, .0245, .004], [.084, .0215, .0225, .005], [.100, .0130, .0140, .003], [.107, .0090, .0085, .002], [.140, .0060, .0052, .000], [.166, .0016, .0016, -.001]], (z, h) => z > .103 ? mel(ivoire, [.10, .11, .13], lis(.138, .166, z)) : h > .30 && z > .036 ? rouge : noir, 26, 14);
  for (const s of [-1, 1]) { tete.bille(s * .0180, .0085, .0820, .0054, [.70, .66, .46]); tete.bille(s * .0215, .0086, .0828, .0028, [.004, .004, .004]); }
  const repli = new Peau(); for (const s of [-1, 1]) repli.grille(12, 6, (u, v) => { const a = -.25 + 2.0 * v, w = .050 * Math.sin(PI * cl(.20 + .74 * u)) ** .7; return [s * (w * Math.sin(a) + .004), -.002 + .050 * Math.cos(a) * (1 - .45 * u) * Math.sin(PI * cl(.24 + .68 * u)) ** .5, .082 - .252 * u, u > .55 ? noir : lustre]; });
  const D = { bras:.150, corde:.145, main:.205, rem:.034, dessus:(u, v) => v < .5 ? lustre : noir, remige:u => u > .35 ? [.0085, .0085, .0092] : noir, couvre:() => lustre };
  const o = monter('pic_noir', plume(.74), { tronc:tronc.finir(), tete:tete.finir(), cou:[0, .006, .094], epaule:[.034, .020, .045], D, repli:repli.finir() });
  const { cote:t, tape } = PIC, [x, z] = PIC.axe(tape).map((v, i) => v + PIC.p[i]), n = V(Math.cos(t), 0, Math.sin(t)), X = V(), Y = V(), Z = V(); // le côté du tronc où il est accroché
  /** Accroché au tronc, appuyé sur sa queue ; frappe : où en est un coup (0 à 1, le bec sur le bois à 1), null quand il écoute. y : la hauteur de la neige au pied. */
  o.accroche = (y, frappe, t0 = 0) => { o.pose(); const r = PIC.rayon(tape), rec = frappe == null ? 0 : (1 - frappe) * .040; Z.set(0, 1, 0).addScaledVector(n, .24 + rec * 2.2).normalize(); Y.copy(n).addScaledVector(Z, -n.dot(Z)).normalize(); X.crossVectors(Y, Z); o.g.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); o.g.position.set(x, y + tape, z).addScaledVector(n, r + .078);
    o.tete.rotation.set(frappe == null ? .55 + .30 * Math.sin(t0 * .9) * lis(-.2, .5, Math.sin(t0 * .37)) : .78 + .42 * frappe, frappe == null ? .7 * Math.sin(t0 * .61) * lis(.0, .4, Math.sin(t0 * .23)) : 0, 0); };
  o.part = y => V(x, y + tape, z).addScaledVector(n, .30); o.cote = n; return o;
}

// ---------- la chandelle : un sapin mort debout, la cime cassée, gris là où l'écorce est tombée
function chandelle() {
  const { haut:H, face:F, trous } = PIC, A = [], Y = [-.30, -.12, 0, .06, .12, .19, .27, .36]; for (let i = 0; i < 36; i++) A.push(F - .98 + 1.96 * i / 35); for (let i = 1; i < 17; i++) A.push(F + .98 + (2 * PI - 1.96) * i / 17); A.push(F - .98 + 2 * PI);
  for (let y = .43; y < 3.0; y += .036) Y.push(y); for (let y = 3.05; y < H - .55; y += Math.abs(y - PIC.loge[1]) < .22 ? .045 : .17) Y.push(y); const nb = Y.length, W = A.length, P = [], U = [], X = [], I = [];
  const cime = t => H + .42 * Math.max(0, Math.cos(t - 2.4)) ** 2 + .11 * Math.sin(5 * t + 1) + .07 * Math.sin(11 * t + 2) + .10 * (Math.round(t * 8) * 7919 % 13 / 13 - .5), axe = PIC.axe;
  const RAC = [[.5, .26, .55], [1.75, .22, .36], [2.9, .30, .62], [4.1, .24, .40], [5.3, .28, .52]], pied = (t, y) => { const k = cl(1 - y / .42, 0, 1.15); let l = 0; for (const [a, w, f] of RAC) { const d = Math.atan2(Math.sin(t - a), Math.cos(t - a)) / w; l += f * Math.exp(-d * d); } return 1 + k * k * (.12 + l * .7); };
  const trou = (t, y, r) => { let m = 0, p = 0; for (const [a, b, w, h, d] of [...trous, PIC.loge]) { const u = Math.atan2(Math.sin(t - F - a), Math.cos(t - F - a)) * r / w, v = (y - b) / h, q = (Math.abs(u) ** 3 + Math.abs(v) ** 3) ** (1 / 3), k = 1 - lis(.74, 1.04, q); if (k * d > p) { p = k * d; m = k; } } return [m, p]; };
  const pt = (t, y, r, ao, frais, u, v) => { const [cx, cz] = axe(y); P.push(cx + Math.cos(t) * r, y, cz + Math.sin(t) * r); U.push(u, v); X.push(ao, .5, frais); };
  const rangs = [...Y, ...[1, 2, 3, 4].map(k => ({ k:k / 4 }))]; for (const q of rangs) for (const t of A) { const b = Y[nb - 1], y = typeof q === 'number' ? q : b + (cime(t) - b) * q.k, r0 = PIC.rayon(y) * (1 + .030 * Math.sin(t * 3 + y * 1.9) + .018 * Math.sin(t * 7 - y * 4.3)) * pied(t, y), [m, p] = trou(t, y, r0); pt(t, y, r0 - p, (1 - .80 * m * cl(p / .06)) * (.46 + .54 * lis(-.28, .06, y)), m, t * PIC.rayon(1), y); }
  for (const t of A) { const [cx, cz] = axe(H - .22); P.push(cx + Math.cos(t) * .055, cime(t) - .20, cz + Math.sin(t) * .055); U.push(t * .1, .3); X.push(.35, .5, .25); } for (const t of A) { const [cx, cz] = axe(H - .3); P.push(cx, H - .34, cz); U.push(t * .02, 0); X.push(.12, .5, 0); }
  const n = rangs.length + 2; for (let j = 0; j < n - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + W; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aux', new THREE.Float32BufferAttribute(X, 3)); g.setIndex(I); g.computeVertexNormals(); { const N = g.attributes.normal; for (let j = 0; j < n; j++) { const a = j * W, b = a + W - 1, m = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, m.x, m.y, m.z); N.setXYZ(b, m.x, m.y, m.z); } }
  // les chicots : ce qui reste des branches, cassées court
  const l = [g]; for (const [t, y, L, r, e] of [[F + 2.1, 1.72, .16, .017, .1], [F - 1.5, 2.08, .34, .020, -.12], [F + 1.35, 2.52, .52, .021, -.16], [F + 3.0, 2.95, .20, .018, .05], [F - .9, 3.62, .62, .020, -.20], [F + 1.0, 3.95, .28, .017, -.05], [F + 2.4, 4.30, .74, .019, -.22], [F - 1.9, 4.62, .40, .016, -.10], [F + .3, 5.10, .22, .015, .04], [F + 3.4, 5.35, .55, .015, -.15]]) {
    const c = new THREE.CylinderGeometry(r * .55, r * 1.15, L + .06, 7, 4), q = c.attributes.position, [cx, cz] = axe(y), R = PIC.rayon(y) - .05; for (let i = 0; i < q.count; i++) { const k = (q.getY(i) + (L + .06) / 2) / (L + .06); q.setXYZ(i, q.getX(i) + .05 * L * Math.sin(k * 4 + y), q.getY(i) + (k > .99 ? r * 1.4 * Math.sin(i * 2.7 + y) : 0), q.getZ(i) + .06 * L * Math.sin(k * 3 + t)); } c.translate(0, (L + .06) / 2, 0); c.computeVertexNormals();
    c.applyMatrix4(new THREE.Matrix4().compose(V(cx + Math.cos(t) * R, y, cz + Math.sin(t) * R), Q.setFromUnitVectors(HAUT, V(Math.cos(t) * Math.cos(e), Math.sin(e), Math.sin(t) * Math.cos(e))), V(1, 1, 1))); const N = q.count, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([.95, .5, 0], i * 3); c.setAttribute('aux', new THREE.BufferAttribute(a, 3)); l.push(c); }
  // l'écorce photographiée, rendue grise comme celle d'un arbre mort, et le bois nu, fendu en long
  const bois = dehors('chandelle', { color:'#ffffff', roughness:.92, map:image('bark_brown_02') }, `float ve=vn(vec2(vU.x*75.,vU.y*2.6))*.45+vn(vec2(vU.x*190.,vU.y*6.)+9.)*.30+vn(vec2(vU.x*430.,vU.y*14.)+3.)*.25, fi=1.-smoothstep(.0,.05,abs(vn(vec2(vU.x*31.,vU.y*1.1)+17.)-.52)), fe=max(smoothstep(.68,.82,vn(vec2(vU.x*27.,vU.y*.85)+3.)),.85*fi*vn(vec2(vU.x*5.,vU.y*3.)+21.)), la=fb(vec2(vU.x*3.4,vU.y*1.15)+11.)+.20*smoothstep(1.7,.1,vU.y)-.14*smoothstep(1.9,4.6,vU.y), ec=smoothstep(.50,.55,la)*(1.-vAux.z), fr=smoothstep(.30,.62,vAux.z); vec3 sc=texture2D(map,vec2(vU.x*1.35,vU.y*1.05)).rgb; float ca=smoothstep(.02,.34,dot(sc,vec3(.333)));
    hB=(1.-ec)*(.0014*ve-.0075*fe)+ec*(.0070+.0045*ca); hB=mix(hB,.0042*vn(vec2(vU.x*48.,vU.y*64.)),fr);
    vec3 gris=mix(vec3(.118,.106,.092),vec3(.318,.294,.258),ve)*(.70+.52*fb(vU*vec2(4.,.8))); gris=mix(gris,vec3(.040,.034,.029),fe*.82); vec3 eco=mix(vec3(dot(sc,vec3(.333))),sc,.38)*vec3(.92,.80,.71)*(.62+.50*ca), frais=mix(vec3(.300,.160,.070),vec3(.600,.395,.200),vn(vec2(vU.x*64.,vU.y*8.))*.6+.4*vn(vec2(vU.x*30.,vU.y*46.)));
    diffuseColor.rgb=mix(mix(gris,eco,ec),frais,fr)*mix(.16,1.,vAux.x);`, { neige:.45 });
  const m = new THREE.Mesh(mergeGeometries(l), bois); m.castShadow = m.receiveShadow = true; m.layers.enable(1); m.name = 'chandelle'; m.userData.contour = Array.from({ length:7 }, (_, i) => [Math.cos(i * .8976) * .15, .06, Math.sin(i * .8976) * .15]); /* au pied, une ombre ronde (appui.js), pas la boîte de ses branches */ return m;
}
/** Les copeaux du pic, longs comme le doigt, jetés du côté des trous ; certains à demi pris dans la neige. */
function copeaux(haut) {
  const N = 150, g = new THREE.BoxGeometry(1, 1, 1, 3, 1, 1), q = g.attributes.position, n = q.count, a = new Float32Array(n * 3).fill(1); for (let i = 0; i < n; i++) { const x = q.getX(i); q.setY(i, q.getY(i) * (1 - 1.1 * Math.abs(x)) + 1.6 * x * x); q.setZ(i, q.getZ(i) * (1 - .7 * Math.abs(x)) + .16 * Math.sin(x * 5)); } g.computeVertexNormals(); g.setAttribute('aux', new THREE.BufferAttribute(a, 3));
  const im = new THREE.InstancedMesh(g, dehors('copeaux', { color:'#ffffff', roughness:.86 }, 'float f=vn(vec2(vLp.x*3.,vLp.z*15.)); hB=.0006*f; diffuseColor.rgb*=mix(vec3(.400,.230,.110),vec3(.700,.490,.270),f);', { neige:.10, force:.6 }), N), c = new THREE.Color(), [x0, z0] = PIC.p;
  for (let i = 0; i < N; i++) { const loin = alea() ** 1.7, t = PIC.face + (alea() - .5) * (i % 5 ? 2.5 : 6.2) * (.7 + .6 * alea()), r = .20 + 1.05 * loin, x = x0 + Math.cos(t) * r, z = z0 + Math.sin(t) * r, L = .026 + .070 * alea() ** 1.5; im.setMatrixAt(i, M.compose(V(x, haut(x, z) + .003 + .010 * alea() - (i % 4 ? 0 : .006), z), new THREE.Quaternion().setFromEuler(new THREE.Euler((alea() - .5) * .9, alea() * 6.283, (alea() - .5) * .8)), V(L, .003 + .004 * alea(), .008 + .013 * alea()))); const k = .62 + .50 * alea(); im.setColorAt(i, c.setRGB(k, k * (.96 + .05 * alea()), k * (.90 + .12 * alea()))); }
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.layers.enable(1); im.name = 'copeaux'; return im;
}

/** Tout ce qu'il faut à jeu/foret_vue.js : les deux oiseaux, cachés, et l'arbre à sa place. */
export function oiseaux(sc, haut) {
  const [x, z] = PIC.p, A = chandelle(); A.position.set(x, haut(x, z) - .05, z); const o = { geai:geai(), pic:picNoir(), arbre:A, sol:haut(x, z) - .05 }; sc.add(A, copeaux(haut), o.geai.g, o.pic.g); return o;
}
