// Les églantiers de la lisière : de longues cannes arquées, sans feuilles en février, et des baies rouges qui tiennent tout l'hiver.
// On les trouve en s'éloignant du feu. Rend, pour jeu/recolte_vue.js : prend(i) quand une poignée est cueillie, pas(dt) pour les branches qui se balancent.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dehors } from './armee.js'; import * as L from '../jeu/lieux.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0);
// la caméra passe parfois au milieu d'un buisson : à moins d'un mètre, une canne après l'autre s'amincit jusqu'à rien, avec sa neige et ses fruits, sinon trois baies couvrent l'écran
const DOUX = d => `smoothstep(se,se+.30,length((modelViewMatrix*vec4(${d},1.)).xyz))`, MINCIT = `#include <begin_vertex>
#ifdef USE_INSTANCING
{ float se=mix(.30,.75,aux.y); transformed*=${DOUX('instanceMatrix[3].xyz')}; }
#else
{ float se=mix(.30,.75,aux.y); transformed-=normal*aux.z*(1.-${DOUX('position')}); }
#endif`;
const mincit = m => { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = (/attribute vec3 aux/.test(s.vertexShader) ? '' : 'attribute vec3 aux;\n') + s.vertexShader.replace('#include <begin_vertex>', MINCIT); }; return m; };

/** Une tige qui s'affine le long de points donnés. enfle : de combien elle est plus grosse ici ou là. tour : quand elle s'efface devant la caméra, de 0 à 1. */
function tige(pts, r0, r1, n, m, tour, enfle = () => 1) {
  const c = new THREE.CatmullRomCurve3(pts), p = [], N = [], uv = [], ix = [], t = V(), u = V(), w = V(), q = V(), ax = []; // aux : le jour, son tour, son rayon
  for (let i = 0; i <= n; i++) {
    const k = i / n; c.getPoint(k, q); c.getTangent(k, t); u.crossVectors(t, Math.abs(t.y) > .95 ? V(1, 0, 0) : HAUT).normalize(); w.crossVectors(u, t); const r = (r0 + (r1 - r0) * k) * enfle(k);
    for (let j = 0; j <= m; j++) { const a = j / m * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a); N.push(u.x * x + w.x * y, u.y * x + w.y * y, u.z * x + w.z * y); p.push(q.x + (u.x * x + w.x * y) * r, q.y + (u.y * x + w.y * y) * r, q.z + (u.z * x + w.z * y) * r); uv.push(j / m, k); ax.push(1, tour, r); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aux', new THREE.Float32BufferAttribute(ax, 3)); /* sans elle, l'écorce est noire */ g.setIndex(ix); g.userData.courbe = c; return g;
}

export function eglantiers({ S, haut }) {
  const alea = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(1943), h = () => alea() - .5, groupe = new THREE.Group(); groupe.name = 'eglantiers';
  const ecorce = mincit(dehors('eglantier', { color:'#8a6449', roughness:.80 }, 'float ve=vn(vU*vec2(4.,60.)); hB=.0004*ve; diffuseColor.rgb*=.72+.50*ve; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.25,.11),smoothstep(.40,.75,fb(vLp.xz*2.+vLp.y*1.5))*.65);', { neige:.6 }));
  const neige = mincit(new THREE.MeshStandardMaterial({ color:'#e4ebf4', roughness:.95 })), rouge = mincit(new THREE.MeshStandardMaterial({ color:'#ffffff', roughness:.30, emissive:'#3a0402', emissiveIntensity:.12, vertexColors:true })), baie = (a, b) => { const f = new THREE.SphereGeometry(1, a, b), P = f.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y < -.98 ? .12 : 1; c.push(k, k, k); if (y < -.98) P.setY(i, -.90); } f.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return f.scale(.0072, .0104, .0072); } /* le bout sombre, là où étaient les sépales */, teinte = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const l = L.EGLANTIERS.map(([x, z], n) => {
    const g = new THREE.Group(), bois = [], fins = [], blanc = [], baies = [], y = haut(x, z); g.position.set(x, y - .04, z);
    // de grands arceaux qui retombent, des pousses plus droites au milieu, quelques jeunes tiges basses : un fouillis, pas une étoile
    for (let i = 0; i < 17; i++) {
      const arc = i < 9, bas = i > 13, a = i * 2.39996 + 1.5 * h() + n, H = bas ? .45 + .3 * alea() : arc ? .95 + .75 * alea() : 1.25 + .65 * alea(), R = bas ? .30 + .25 * alea() : arc ? .52 + .46 * alea() : .16 + .26 * alea(), c = Math.cos(a), s = Math.sin(a), d = .03 + .15 * alea(), da = a + 2.2 * h(), bx = Math.cos(da) * d, bz = Math.sin(da) * d, v = .9 * h(), X = (k, e) => bx + (c * k - s * v * k * k * .5) * R + h() * e, Z = (k, e) => bz + (s * k + c * v * k * k * .5) * R + h() * e, fin = arc ? H * (.25 + .45 * alea()) : H * (.90 + .1 * alea()), tour = (i * .618 + n * .37) % 1;
      const T = tige([V(bx, 0, bz), V(X(.14, .03), H * .55, Z(.14, .03)), V(X(.42, .08), H * .95, Z(.42, .08)), V(X(.76, .10), arc ? H * .92 : H * .99, Z(.76, .10)), V(X(1.12, .12), fin, Z(1.12, .12))], .0060 + .0040 * alea(), .0020, 11, 5, tour), C = T.userData.courbe; bois.push(T);
      // la neige tenue sur le dessus des arceaux
      for (let k = 0; k < 5; k++) { const u = .30 + .12 * (k + alea()), e = .05 + .08 * alea(), pt = [0, .35, .7, 1].map((q, j) => C.getPoint(Math.min(.99, u + e * q)).add(V(0, j % 3 ? .011 : .002, 0))); if (Math.abs(C.getTangent(u).y) < .70) blanc.push(tige(pt, .0125, .0095, 8, 6, tour, k => Math.sqrt(Math.max(.004, 1 - (2 * k - 1) ** 4)) * (.86 + .16 * Math.sin(k * 11 + u * 90)))); }
      const nb = bas ? 4 : arc ? 11 : 8;
      for (let k = 0; k < nb; k++) {
        const u = .26 + .72 * (k + alea()) / nb, p = C.getPoint(u), t = C.getTangent(u), cote = V().crossVectors(t, HAUT).normalize().multiplyScalar(k % 2 ? 1 : -1), D = V().addScaledVector(t, .75).addScaledVector(cote, .55 + .6 * alea()).addScaledVector(HAUT, .25 + .8 * alea()).normalize(), lon = .10 + .26 * alea() * (1.15 - .5 * u);
        const f = V().copy(p).addScaledVector(D, lon).add(V(h() * .05, -.05 * lon, h() * .05)), mi = V().copy(p).addScaledVector(D, lon * .5).addScaledVector(HAUT, .02), r = tige([p, mi, f], .0026, .0013, 3, 3, tour), q = r.userData.courbe; fins.push(r);
        // au bout du rameau et de ses éperons, les fruits pendent par un, deux ou trois
        for (const w of [.42 + .2 * alea(), .74 + .1 * alea(), 1]) {
          if (alea() < .34) continue; const o = q.getPoint(w), e = w === 1 ? o : V().copy(o).add(V(h() * .09, .015 + .03 * alea(), h() * .09)); if (w < 1) fins.push(tige([o, e], .0014, .0011, 1, 3, tour));
          for (let b = 1 + Math.floor(alea() * 2.6); b--;) { const j = V().copy(e).add(V(h() * .05, -.014 - .022 * alea(), h() * .05)); fins.push(tige([e, V().copy(j).addScaledVector(HAUT, .009)], .0009, .0008, 1, 3, tour)); if (j.y > .06) baies.push(Object.assign(j, { tour })); }
        }
      }
    }
    // tombés dans la neige, sous le buisson
    const terre = []; for (let i = 0; i < 9; i++) { const a = alea() * 6.283, r = .30 + .75 * alea(), px = Math.cos(a) * r, pz = Math.sin(a) * r; terre.push(V(px, haut(x + px, z + pz) - y + .045, pz)); }
    const lie = (G, m) => { const o = new THREE.Mesh(mergeGeometries(G.map(b => { b.userData = {}; return b; })), m); o.receiveShadow = true; g.add(o); return o; }; lie(bois, ecorce).castShadow = true; /* l'ombre des cannes suffit, celle des rameaux ne se voit pas */ lie(fins, ecorce); if (blanc.length) lie(blanc, neige); for (let i = baies.length; i-- > 1;) { const k = Math.floor(alea() * (i + 1)); [baies[i], baies[k]] = [baies[k], baies[i]]; } // mêlées : de loin, on en dessine moins, prises partout dans le buisson
    const grappe = (P, gros = 1, f = baie(8, 6)) => { f.setAttribute('aux', new THREE.InstancedBufferAttribute(new Float32Array(P.flatMap(p => [1, p.tour ?? .5, 0])), 3)); const o = new THREE.InstancedMesh(f, rouge, P.length); P.forEach((p, i) => { const s = (.92 + .5 * alea()) * gros; o.setMatrixAt(i, M.compose(p, Q.setFromEuler(E.set(h() * .8, h() * 3, h() * .8)), V(s, s * (.95 + .25 * alea()), s))); o.setColorAt(i, teinte.setHSL((.995 + .022 * alea()) % 1, .90, .10 + .085 * alea())); }); o.computeBoundingSphere(); o.receiveShadow = true; g.add(o); return o; };
    // une fois cueilli, il garde ce qui est tombé et quelques fruits trop hauts ou trop loin
    const im = grappe(baies.filter((_, i) => i % 9)), reste = grappe([...baies.filter((_, i) => i % 9 === 0), ...terre]), loin = grappe(baies.filter((_, i) => i % 9).slice(0, baies.length * .34 | 0), 1.6, baie(5, 4)); // vues de loin : trois fois moins, plus grosses, autant de rouge
    groupe.add(g); return { x, z, y, g, im, reste, loin, t:9, n:baies.length };
  });
  S.sc.add(groupe);
  return {
    l,
    /** Une poignée de plus dans une poche : le buisson n'en garde que quelques-unes. */
    prend(i, vide) { const b = l[i]; if (!b || b.vide === vide) return; b.vide = vide; if (vide) b.t = 0; },
    pas(dt, c) { for (const b of l) { const pres = !c || Math.hypot(c.x - b.x, c.z - b.z) < 6.5; b.im.visible = !b.vide && pres; b.loin.visible = !b.vide && !pres; if (b.t < 3) { b.t += dt; const k = Math.exp(-b.t * 2.6); b.g.rotation.x = .045 * k * Math.sin(b.t * 17); b.g.rotation.z = .038 * k * Math.sin(b.t * 14 + 1); } } },
  };
}
