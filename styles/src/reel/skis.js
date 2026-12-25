// Les premiers skis du camp, à l'automne 1943 : deux paires et leurs bâtons, plantés dans la neige contre le mur de l'abri.
// D'après les photos et le dessin du camp C3 à Gève (vercors-resistance.fr) : des planches de frêne à la spatule noircie, une attache à câble, des bâtons à grande rondelle.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dehors } from './armee.js'; import { abri, RY_ABRI, SKIS } from '../jeu/lieux.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LONG = 2.05, DROIT = 1.74, RAYON = .27; // la planche est droite, puis la spatule se relève en arc
const BOIS = 0, METAL = .5, CUIR = 1, BAMBOU = .25; // vAux.y : la matière ; vAux.z : le hasard de chaque pièce
const matiere = () => dehors('skis', { color:'#ffffff', roughness:.60, side:2 }, `float d=vAux.z, ve=vn(vec2(vU.x*95.,vU.y*3.1)+d*17.)*.6+vn(vec2(vU.x*270.,vU.y*8.)+d*31.)*.4, us=fb(vec2(vU.x*12.,vU.y*2.3)+d*5.), b=step(vAux.y,.1), ca=step(.1,vAux.y)*step(vAux.y,.4), me=step(.4,vAux.y)*step(vAux.y,.7);
  hB=.00022*ve*(b+ca); vec3 bo=mix(vec3(.235,.130,.062),vec3(.29,.185,.098),d)*mix(.68,1.18,ve)*(.70+.52*us); bo=mix(bo,vec3(.215,.190,.155)*(.60+.55*ve),smoothstep(.44,.70,us)*.62)*.88; bo=mix(bo,vec3(.020,.018,.017)*(.7+.9*us),smoothstep(${(DROIT - .10).toFixed(2)},${(DROIT - .06).toFixed(2)},vU.y+.02*us));
  float no=smoothstep(.009,.003,abs(fract(vU.y/.155+d)-.5)*.155); vec3 bam=vec3(.325,.225,.112)*(.72+.42*us)*mix(1.,.45,no); vec3 fe=mix(vec3(.060,.057,.054),vec3(.115,.058,.034),smoothstep(.55,.75,fb(vLp.xy*46.+vLp.z*40.)))*(.7+.6*us), cu=vec3(.070,.038,.021)*(.62+.8*fb(vLp.xy*60.+vLp.z*52.));
  diffuseColor.rgb=bo*b+bam*ca+fe*me+cu*(1.-b-ca-me);`, { neige:.55 });
/** Des rangées de points cousues entre elles ; k va vers les x croissants et les rangées vers le haut quand la face regarde les z croissants. */
function grille(R, m, d, u = (i, k) => [k * .02, R[i][k].y], ombre = 1) {
  const p = [], t = [], a = [], I = [], n = R[0].length; R.forEach((r, i) => r.forEach((q, k) => { p.push(q.x, q.y, q.z); t.push(...u(i, k)); a.push(ombre, m, d); if (i && k) { const c = i * n + k; I.push(c - n - 1, c - n, c, c - n - 1, c, c - 1); } }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('aux', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Un tuyau le long de quelques points. */
function tuyau(P, r, m, d, n = 24, c = 6, ferme = false) { const q = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, ferme, 'centripetal'), n, r, c, ferme), N = q.attributes.position.count, a = new Float32Array(N * 3), u = q.attributes.uv, l = P.reduce((s, p, i) => s + (i ? p.distanceTo(P[i - 1]) : 0), 0); for (let i = 0; i < N; i++) { a.set([1, m, d], i * 3); u.setXY(i, u.getY(i) * r * 6.28, u.getX(i) * l); } q.setAttribute('aux', new THREE.BufferAttribute(a, 3)); return q; }
const boite = (w, h, p, x, y, z, m, d) => { const g = new THREE.BoxGeometry(w, h, p).translate(x, y, z), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([1, m, d], i * 3); g.setAttribute('aux', new THREE.BufferAttribute(a, 3)); return g; };

/** Une planche : le talon en bas, la spatule en haut, le dessus vers les z croissants. */
function planche(d) {
  const S = [0, .02, .30, .62, .86, 1.04, 1.30, 1.55, DROIT]; for (let i = 1; i <= 11; i++) S.push(DROIT + (LONG - DROIT) * i / 11);
  const l = s => { const t = Math.max(0, (s - DROIT) / (LONG - DROIT)); return s < 1 ? .082 - .012 * lis(0, 1, s) : (.070 + .018 * lis(1, DROIT, s)) * Math.max(0, 1 - t ** 2.6) ** .62 + .010 * t; }, e = s => .008 + .015 * lis(.05, .85, s) * (1 - lis(1.05, 1.75, s)); // étroite sous le pied, large à l'épaule ; épaisse au milieu
  const o = s => { if (s < DROIT) return [V(0, s, -.010 * Math.sin(Math.PI * s / DROIT)), V(0, 0, 1)]; const a = (s - DROIT) / RAYON; return [V(0, DROIT + RAYON * Math.sin(a), RAYON * (1 - Math.cos(a))), V(0, -Math.sin(a), Math.cos(a))]; }; // cambrée, puis relevée
  const au = (s, x, h) => { const [c, n] = o(s); return c.addScaledVector(n, h).setX(x); }, uv = (i, k) => [k * .035 + d, S[i]], c = o(.97)[0].z + e(.97), G = [];
  G.push(grille(S.map(s => [-1, 0, 1].map(k => au(s, k * l(s) / 2, e(s) + (k ? 0 : .0025)))), BOIS, d, uv), grille(S.map(s => [1, -1].map(k => au(s, k * l(s) / 2, 0))), BOIS, d, uv), grille(S.map(s => [1, 0].map(k => au(s, l(s) / 2, e(s) * k))), BOIS, d, uv), grille(S.map(s => [0, 1].map(k => au(s, -l(s) / 2, e(s) * k))), BOIS, d, uv));
  // l'attache : deux joues de fer, une lanière par-dessus le bout du pied, un câble qui fait le tour du talon, son levier devant
  for (const s of [-1, 1]) G.push(boite(.004, .062, .040, s * .039, .985, c + .018, METAL, d)); G.push(boite(.076, .075, .003, 0, .985, c + .003, METAL, d), boite(.052, .070, .003, 0, .735, c + .001, METAL, d), boite(.014, .074, .010, .004, 1.185, c + .010, METAL, d));
  const arc = Array.from({ length:9 }, (_, i) => { const a = Math.PI * i / 8; return [-.038 * Math.cos(a), c + .020 + .050 * Math.sin(a) ** .8]; }); G.push(grille([.972, 1.000].map(y => arc.map(([x, z]) => V(x, y, z))), CUIR, d));
  G.push(tuyau([V(.004, 1.160, c + .012), V(.036, 1.08, c + .008), V(.043, .985, c + .008), V(.043, .84, c + .006), V(.038, .72, c + .006), V(.020, .655, c + .010), V(0, .640, c + .012), V(-.020, .655, c + .010), V(-.038, .72, c + .006), V(-.043, .84, c + .006), V(-.043, .985, c + .008), V(-.036, 1.08, c + .008), V(.004, 1.160, c + .012)], .0024, METAL, d, 40, 5));
  return mergeGeometries(G);
}
/** Un bâton : la pointe en bas ; la rondelle tient à la canne par une croix de cuir ; une dragonne pend en haut. */
function baton(d) {
  const H = 1.30, y = .115, G = [tuyau([V(0, 0, 0), V(0, .05, 0)], .0038, METAL, d, 1, 6), tuyau([V(0, .045, 0), V(.002, .5, .001), V(-.001, .9, 0), V(0, H, 0)], .0092, BAMBOU, d, 14, 7), tuyau([V(0, H - .17, 0), V(0, H + .004, 0)], .0118, CUIR, d, 2, 7)];
  G.push(tuyau(Array.from({ length:12 }, (_, i) => V(Math.cos(i * Math.PI / 6) * .074, y + .003 * Math.sin(i * 2.1 + d * 9), Math.sin(i * Math.PI / 6) * .074)), .0048, BAMBOU, d, 26, 5, true));
  for (const a of [.4, .4 + Math.PI / 2]) { const c = V(Math.cos(a), 0, Math.sin(a)), n = V(-c.z, 0, c.x).multiplyScalar(.006); G.push(grille([-1, 1].map(k => [-.074, 0, .074].map(r => c.clone().multiplyScalar(r).addScaledVector(n, k).setY(y + (r ? 0 : .012)))), CUIR, d)); }
  const L = [[.010, H - .02, .010], [.030, H - .07, .022], [.026, H - .15, .026], [.006, H - .20, .020], [-.012, H - .14, .020], [-.004, H - .05, .014], [.004, H - .015, .010]].map(p => V(...p)); G.push(grille([-.006, .006].map(k => L.map(p => p.clone().add(V(0, 0, k)))), CUIR, d));
  return mergeGeometries(G);
}

/** haut(x, z) : le dessus de la neige. Rend le groupe, caché : l'histoire le montre à partir de novembre, avec le bois de l'hiver (jeu/bucher.js). */
export function skis(sc, haut) {
  const { u:U, v:C } = SKIS, g = new THREE.Group(), l = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), y0 = haut(...abri(U + .35, C));
  // au coin de l'abri, avant la pile de bois : [quoi, place, pied (depuis le mur), enfoncé, à quelle longueur il s'appuie, contre quoi, penché de côté, tourné, hasard] ; x va vers le fond de l'abri, z vers dehors
  for (const [k, x, z, bas, t, mur, roule, tourne, d] of [['s', -.122, .33, .17, 1.72, .012, -.007, .08, .13], ['s', -.026, .36, .11, 1.70, .012, -.004, -.05, .71], ['s', .098, .31, .20, 1.73, .012, .010, .04, .40], ['s', .192, .35, .15, 1.71, .012, .005, -.09, .95], ['b', -.210, .53, .11, 1.22, .15, -.070, .4, .22], ['b', -.055, .50, .10, 1.24, .15, .035, 1.1, .57], ['b', .095, .51, .12, 1.20, .15, -.045, 2.0, .83], ['b', .245, .54, .10, 1.23, .15, .050, .2, .35]]) {
    const G = k === 's' ? planche(d) : baton(d), y = haut(...abri(U + z, C + x)) - y0 - bas; Q.setFromEuler(new THREE.Euler(-Math.asin((z - mur) / t), 0, roule, 'ZXY')).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), tourne));
    G.applyMatrix4(M.compose(V(x, y, z), Q, V(1, 1, 1))); l.push(G); }
  const o = new THREE.Mesh(mergeGeometries(l), matiere()); o.name = 'skis'; o.castShadow = o.receiveShadow = true; o.layers.enable(1); g.add(o);
  const [X, Z] = abri(U, C); g.position.set(X, y0, Z); g.rotation.y = RY_ABRI + Math.PI / 2; g.visible = false; sc.add(g); return g;
}
