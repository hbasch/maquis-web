// La charge qui saute, l'incendie du camion et des caisses : une gerbe de terre calculée hors du jeu (blender/reel/boum.py), une seule nuée de bouffées (feu, fumée, neige) dessinée d'un coup,
// des mottes et des planches qui retombent, de la suie sur la neige. Branché sur S.boum, que jeu/convoi/decor.js appelle à la place de ses formes simples.
// Tout est créé au chargement : rien ne se fabrique quand la charge saute.
import * as THREE from 'three';
import { G, RE, FOGRE } from '../shaders.js';
import { mat, SUIE, tex } from './matieres.js'; import { motte as formeMotte, terre } from './terre.js'; import { nappe } from './feu.js'; import uGerbe from '../../assets/reel/gerbe.webp?inline';
const PI = Math.PI, NB = 280, MOTTES = 84, PLANCHES = 12, lis = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, al = (a = 0, b = 1) => a + (b - a) * Math.random();
const VENT = [.55, .22];   // la fumée part vers le bas de la route, comme celle du poêle au camp

/** Huit dessins dans une image. En bas quatre bouffées en chou-fleur, en haut quatre gerbes de flammes. Rouge, l'épaisseur ; vert et bleu, le relief ; opacité, le grain qui les déchire en vieillissant. */
function choux() {
  const n = 128, W = n * 4, d = new Uint8Array(W * n * 2 * 4); let s = 7919; const h = () => (s = s * 16807 % 2147483647) / 2147483647, g = Float32Array.from({ length:4096 }, h), q = (i, j) => g[(i & 63) + (j & 63) * 64];
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let c = 0; c < 4; c++) { let H = new Float32Array(n * n); const B = Array.from({ length:60 }, (_, i) => { const a = h() * 6.283, r = .60 * Math.sqrt(h()), k = .34 * (1 - i / 60 * .74) * (1 - r * .45); return [Math.cos(a) * r, Math.sin(a) * r, k, .40 * (1 - r)]; });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1 + .13 * (vn(i * .06 + c * 17, j * .06) - .5), y = (j + .5) / n * 2 - 1 + .13 * (vn(i * .06, j * .06 + c * 17 + 9) - .5); let m = 0; for (const [bx, by, k, z] of B) { const e = 1 - ((x - bx) ** 2 + (y - by) ** 2) / (k * k); if (e > 0) m = Math.max(m, z + k * Math.sqrt(e)); } H[j * n + i] = m && m + .06 * (vn(i * .19 + c * 5, j * .19) - .5) + .03 * (vn(i * .45, j * .45 + c * 5) - .5); }
    for (let f = 0; f < 2; f++) { const K = new Float32Array(n * n); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; K[k] = (H[k] * 4 + (H[k - 1] + H[k + 1] + H[k - n] + H[k + n]) * 2 + H[k - n - 1] + H[k - n + 1] + H[k + n - 1] + H[k + n + 1]) / 16; } H = K; }
    let F = H.slice(); for (let f = 0; f < 6; f++) for (const [pas, q] of [[1, n], [n, 1]]) { const K = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 2; i < n - 2; i++) { const k = j * q + i * pas; K[k] = (F[k] * 2 + F[k - pas] * 2 + F[k + pas] * 2 + F[k - 2 * pas] + F[k + 2 * pas]) / 8; } F = K; } // le bord fond peu à peu, au lieu de s'arrêter net
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, gx = ((H[k + 1] || 0) - (H[k - 1] || 0)) * n / 4, gy = ((H[k + n] || 0) - (H[k - n] || 0)) * n / 4, l = Math.hypot(gx, gy, 1), r = Math.hypot((i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1), o = (j * W + i + c * n) * 4;
      d[o] = 255 * Math.min(1, Math.max(0, Math.min(H[k], F[k] * 1.25 - .06)) / .70) * (1 - lis(.84, .98, r)); d[o + 1] = 127.5 - gx / l * 127; d[o + 2] = 127.5 - gy / l * 127; d[o + 3] = 255 * (.5 * vn(i * .06 + 3 + c * 9, j * .06) + .3 * vn(i * .14, j * .14 + c * 9) + .2 * vn(i * .33 + c, j * .33)); } }
  // des langues de feu qui se tordent et s'effilent, serrées à la base
  for (let c = 0; c < 4; c++) { const L = Array.from({ length:6 }, (_, i) => { const x0 = -.30 + .12 * i + (h() - .5) * .22, m = 1 - Math.abs(x0) * 1.3; return { x0, am:.16 + .26 * h(), fr:2.5 + 5 * h(), ph:h() * 6.28, w:.12 + .20 * h() * m, t:.30 + .66 * m * (.45 + .55 * h()) }; });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const y = (j + .5) / n, x = ((i + .5) / n * 2 - 1) + .34 * y * (vn(i * .035 + c * 13, j * .045) - .5) + .10 * (vn(i * .11 + 5, j * .10 + c * 13) - .5); let v = 0; for (const l of L) { if (y > l.t) continue; const k = y / l.t, cx = l.x0 * (.55 + .45 * Math.sin(Math.PI * Math.min(1, y * 1.6 + .25))) + l.am * y * Math.sin(l.fr * y + l.ph), w = l.w * Math.pow(1 - k, .70) * (.55 + .45 * lis(0, .30, y)), e = 1 - Math.abs(x - cx) / w; if (e > 0) v += (1 - v) * Math.pow(e, .9) * (.92 - .34 * k); }
      v *= lis(.0, .26, y + .10 * (vn(i * .09 + c * 5, 7) - .5) - .5 * x * x * .4) * (.55 + .75 * vn(x * 6 + c * 11, y * 3.6 + c)) * (1 - lis(.80, .98, Math.abs((i + .5) / n * 2 - 1))); const o = ((j + n) * W + i + c * n) * 4; d[o] = 255 * Math.max(0, Math.min(1, v)); d[o + 1] = d[o + 2] = 127; d[o + 3] = 255 * (.6 * vn(x * 5 + c * 7, y * 6) + .4 * vn(x * 12, y * 9 + c * 7)); } }
  const t = new THREE.DataTexture(d, W, n * 2); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.name = 'bouffees'; return t; }

/** La nuée : au plus NB bouffées, triées de la plus loin à la plus proche, un seul dessin. */
class Nuee {
  constructor(S) {
    this.l = []; this.t = -1; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = Object.fromEntries([['aP', 4], ['aC', 4], ['aD', 4], ['aE', 2]].map(([k, n]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NB * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return [k, a]; })); g.instanceCount = 1;
    this.u = { ...G, ...RE, map:{ value:choux() }, uS:{ value:new THREE.Vector3() }, uSc:{ value:new THREE.Color() }, uAm:{ value:new THREE.Color() } };
    const m = new THREE.ShaderMaterial({ uniforms:this.u, transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.AddEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec4 aP,aC,aD; attribute vec2 aE; varying vec4 vC; varying vec2 vU,vR; varying vec3 vD,vW; varying float vH,vE; varying vec2 vQ;
void main(){ vec2 q=position.xy; vQ=q; vE=step(7.5,aD.y); float feu=step(3.5,aD.y)*(1.-vE); vR=vec2(cos(aD.x),sin(aD.x)); vec2 k=vec2(q.x,(q.y+feu)*aE.x)*aP.w, r=vec2(vR.x*k.x-vR.y*k.y,vR.y*k.x+vR.x*k.y); // les flammes tiennent par le pied, les gerbes filent dans leur sens
 vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); Y=mix(Y,vec3(0.,1.,0.),.8*feu);
 vW=aP.xyz+X*r.x+Y*r.y; vH=(vW.y-aE.y)/(aP.w+.15); vC=aC; vD=vec3(aD.zw,feu*(1.+q.y)); vU=(vec2(mod(aD.y,4.),feu)+q*.49+.5)*vec2(.25,.5);
 gl_Position=projectionMatrix*viewMatrix*vec4(vW+normalize(cameraPosition-aP.xyz)*aP.w*.30,1.); }`,
      fragmentShader:`uniform sampler2D map; uniform vec3 uS,uSc,uAm; varying vec4 vC; varying vec2 vU,vR; varying vec3 vD,vW; varying float vH,vE; varying vec2 vQ; ${FOGRE}
void main(){ vec4 t=texture2D(map,vU); float e=vD.x, d=t.r;
 if(vE>.5){ float r=length(vQ), g=exp(-r*r*6.5)*smoothstep(1.,.55,r), c=exp(-r*r*38.); gl_FragColor=vec4((vec3(1.,.42,.12)*g*1.5+vec3(1.,.80,.50)*c*7.)*vC.a*vD.y,0.); return; }
 if(vD.z>0.){ float a=smoothstep(e*.55,e*.55+.42,d+(t.a-.5)*.45*e)*vC.a; if(a<.004) discard; float h=max(0.,vD.y*(.30+.95*d)*(1.12-.30*vD.z)); gl_FragColor=vec4((vec3(1.,.17,.012)*pow(h,1.2)*1.25+vec3(1.,.50,.05)*pow(h,2.6)*1.15+vec3(.3,.42,.22)*pow(h,6.)*.55)*a,a*.34); return; }
 float a=smoothstep(e*.92,e*.92+.16+.30*(1.-e),d+(t.a-.5)*(.18+.62*e))*step(.004,d)*vC.a*smoothstep(-.04,.42,vH); if(a<.004) discard;
 vec2 n=t.gb*2.-1.; n=vec2(vR.x*n.x-vR.y*n.y,vR.y*n.x+vR.x*n.y); vec3 N=vec3(n,sqrt(max(.02,1.-dot(n,n))));
 float l=max(0.,dot(N,uS)*.72+.28), creux=mix(.42,1.,smoothstep(.05,.75,d)); vec3 c=vC.rgb*(uSc*l*creux+uAm*(.62+.38*N.y)*creux);
 float h=max(0.,vD.y*(.22+.98*d+(t.a-.5)*1.2)); vec3 f=vec3(1.,.27,.035)*pow(h,1.5)*4.2+vec3(.70,.62,.10)*pow(h,3.)*3.4+vec3(.10,.35,.45)*pow(h,5.)*1.1;
 gl_FragColor=vec4((brume(c,vW)*(1.-.7*min(h,1.))+f)*a,a*(1.-.55*min(h,1.))); }` });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 7; this.m.visible = false; this.m.userData.garde = true; this.m.name = 'bouffees'; S.sc.add(this.m); }
  /** Une bouffée. p : départ ; v : élan (m/s) ; s : rayon, du début à la fin ; vie : secondes ; c : couleur ; a : opacité ; u : usure, du début à la fin ; h : chaleur ; f : frein de l'air ; g : chute ; r : retard ; et : étirée en flamme ; sol : hauteur du sol */
  lance({ p, v = [0, 0, 0], s = [.5, 1.5], vie = 1, c = [.1, .1, .1], a = 1, u = [0, .7], h = [0, 0], f = 1, g = 0, r = 0, et = 1, sol = p[1], tr = 1, m = .06, hk = 4.5 / vie, feu = 0, jet = 0, eclair = 0 }) { if (this.l.length >= NB) return; const plat = !!feu;
    this.l.push({ x:p[0], y:p[1], z:p[2], vx:v[0], vy:v[1], vz:v[2], s, vie, c, a, u, h, f, g, et, sol, m, t:-r, ro:plat ? al(-.30, .30) : al(0, 6.28), vr:plat ? 0 : al(-.5, .5) * tr, k:eclair ? 8 : (Math.random() * 4 | 0) + (plat ? 4 : 0), hk, jet }); }
  pas(dt, t) { if (t === this.t) return; this.t = t; const l = this.l; for (let i = l.length - 1; i >= 0; i--) { const b = l[i]; b.t += dt; if (b.t < 0) continue; if (b.t > b.vie) { l[i] = l[l.length - 1]; l.pop(); continue; }
      const k = 1 - Math.exp(-b.f * dt), w = Math.min(2.2, .35 + Math.max(0, b.y - b.sol) * .22); b.vx += (VENT[0] * w - b.vx) * k; b.vz += (VENT[1] * w - b.vz) * k; b.vy += -b.vy * k - b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < b.sol + .05) { b.y = b.sol + .05; b.vy = Math.max(0, b.vy); } b.ro += b.vr * dt; } }
  /** Juste avant le dessin : le tri, et ce que le soleil en montre. */
  envoie(cam, soleil, amb) {
    this.u.uS.value.copy(G.uSun.value).transformDirection(cam.matrixWorldInverse); this.u.uSc.value.copy(soleil.color).multiplyScalar(soleil.intensity * .26); this.u.uAm.value.copy(amb);
    const l = this.l; this.m.visible = l.length > 0; if (!l.length) return; const e = cam.matrixWorldInverse.elements; for (const b of l) b.d = e[2] * b.x + e[6] * b.y + e[10] * b.z; l.sort((a, b) => a.d - b.d); const { aP, aC, aD, aE } = this.a; let n = 0;
    for (const b of l) { if (b.t < 0) continue; let ro = b.ro, et = b.et; if (b.jet) { const x = e[0] * b.vx + e[4] * b.vy + e[8] * b.vz, y = e[1] * b.vx + e[5] * b.vy + e[9] * b.vz, w = Math.hypot(x, y); if (w > .3) ro = Math.atan2(-x, y); et = 1 + Math.min(b.jet, w * .17); } const u = b.t / b.vie, q = (1 - Math.exp(-3.4 * u)) / .9666, i = n++ * 4, o = Math.min(1, b.t / b.m) * (1 - lis(.60, 1, u)); aP.array[i] = b.x; aP.array[i + 1] = b.y; aP.array[i + 2] = b.z; aP.array[i + 3] = b.s[0] + (b.s[1] - b.s[0]) * q; aC.array[i] = b.c[0]; aC.array[i + 1] = b.c[1]; aC.array[i + 2] = b.c[2]; aC.array[i + 3] = b.a * o; aD.array[i] = ro; aD.array[i + 1] = b.k; aD.array[i + 2] = b.u[0] + (b.u[1] - b.u[0]) * u; aD.array[i + 3] = b.h[1] + (b.h[0] - b.h[1]) * Math.exp(-b.hk * b.t); aE.array[n * 2 - 2] = et; aE.array[n * 2 - 1] = b.sol; }
    this.g.instanceCount = n; for (const a of Object.values(this.a)) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
}

// Les seize images de la gerbe et leurs instants, la part de l'image sous le pied, sa largeur en mètres : les mêmes que dans blender/reel/boum.py.
const TEMPS = [.017, .05, .09, .14, .20, .28, .38, .50, .66, .88, 1.16, 1.52, 2.0, 2.7, 3.6, 4.8], BAS = .13, large = t => .8 + 15.2 * (1 - Math.exp(-((t / .22) ** .72)));
/** La gerbe de terre et de neige, du premier jet à la poussière qui s'en va. Chaque image est cadrée sur sa propre taille : ce qui s'écarte du trou reste au même endroit de la feuille, et passe d'une image à l'autre sans se dédoubler. */
function gerbe(u) {
  const m = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor, uniforms:{ ...G, ...RE, uSc:u.uSc, uAm:u.uAm, map:{ value:tex(uGerbe, false, false) }, uP:{ value:new THREE.Vector4() }, uI:{ value:0 }, uF:{ value:0 }, uA:{ value:1 } },
    // face à l'œil, et un peu avancée vers lui : l'avant du camion est dans la terre, l'arrière en sort
    vertexShader:`uniform vec4 uP; varying vec2 vU; varying vec3 vW; void main(){ vec3 e=cameraPosition-uP.xyz; float L=length(e.xz); vec3 r=vec3(e.z,0.,-e.x)/L, p=uP.xyz+(r*position.x+vec3(0.,position.y,0.))*uP.w; vU=vec2(position.x+.5,position.y+${BAS}); vW=mix(p,cameraPosition,min(.35,1.7/L)); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader:`uniform sampler2D map; uniform vec4 uP; uniform vec3 uSc,uAm; uniform float uI,uF,uA; varying vec2 vU; varying vec3 vW; ${FOGRE}
vec4 une(float i){ i=min(i,15.); return texture2D(map,(vec2(mod(i,4.),3.-floor(i/4.))+clamp(vU,.003,.997))*.25); }
void main(){ float i=floor(uI), k=uI-i; vec4 a=une(i), b=une(i+1.); float o=mix(a.a,b.a,k); vec3 q=mix(a.rgb*a.a,b.rgb*b.a,k)/max(o,.002); o*=uA*smoothstep(-.05,.30,vW.y-uP.y); if(o<.004) discard;
 vec3 c=mix(vec3(.080,.062,.047),vec3(.52,.56,.62),q.b); vec2 d=(vU-vec2(.5,${(BAS + .04).toFixed(2)}))*uP.w; c=c*(uSc*q.r+uAm*(.16+.84*q.g))+(c*.7+.012)*vec3(1.,.46,.15)*uF*exp(-dot(d,d)*.42);
 gl_FragColor=vec4(brume(c,vW)*o,o); }` });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5 - BAS, 0), m); g.frustumCulled = false; g.renderOrder = 8; g.visible = false; g.userData.garde = true; g.name = 'gerbe';
  g.regle = t => { let i = 0; while (i < 14 && t >= TEMPS[i + 1]) i++; const q = m.uniforms; q.uI.value = i + Math.max(0, Math.min(1, (t - TEMPS[i]) / (TEMPS[i + 1] - TEMPS[i]))); q.uP.value.w = large(Math.max(.012, t)); q.uF.value = 60 * Math.exp(-t * 11); q.uA.value = 1 - lis(3.6, 5.6, t); g.visible = t < 5.6; }; return g; }

/** S.boum : explosion(p) et brasier(p, k, base), à la manière des effets de jeu/convoi/decor.js : { pas(dt, t), fin() }. */
export function boum({ S, hemi }) {
  const N = new Nuee(S), Ge = gerbe(N.u), D = new THREE.Object3D(), amb = new THREE.Color(), vif = new Set(), sc = S.sc, cache = im => { im.userData.garde = true; im.visible = false; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; sc.add(im); return im; };
  sc.add(Ge);
  // les mottes de terre gelée et les bouts de planche : une forme chacun, répétée
  const motte = formeMotte(0, -.32, 0, 2, true, Math.random); { const u = motte.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .07, u.getY(i) * .07); }
  const clair = g => g.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => [1, .5, 0][i % 3]), 3)), Bo = new THREE.BoxGeometry(1, 1, 1); clair(Bo);
  const M = cache(new THREE.InstancedMesh(motte, terre(), MOTTES)), Pl = cache(new THREE.InstancedMesh(Bo, mat('planche'), PLANCHES)), E = [];
  const ecl = (dt, haut) => { for (const e of E) { if (e.fixe) continue; e.vy -= 9.8 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.rx += e.wx * dt; e.rz += e.wz * dt; const h = haut(e.x, e.z) + e.s * .35; if (e.vy < 0 && e.y < h) { e.y = h; if (e.vy < -5 && N.l.length < NB - 60) N.lance({ p:[e.x, h, e.z], v:[0, .9, 0], s:[.08, .22 + e.s * 2.4], vie:.7, c:[.62, .64, .68], a:.55, u:[.1, .9], f:3, g:1.5 }); if (Math.abs(e.vy) < 2.2 || e.bond) e.fixe = 1; else { e.bond = 1; e.vy *= -.22; e.vx *= .35; e.vz *= .35; } } D.position.set(e.x, e.y, e.z); D.rotation.set(e.rx, e.ry, e.rz); if (e.pl) D.scale.set(...e.pl); else D.scale.setScalar(e.s); D.updateMatrix(); (e.pl ? Pl : M).setMatrixAt(e.i, D.matrix); } M.instanceMatrix.needsUpdate = Pl.instanceMatrix.needsUpdate = true; };
  // la suie et la terre projetées : une nappe qui épouse la neige
  const suie = (() => { const n = 128, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, r = Math.hypot(x, y), a = Math.atan2(y, x), ray = .5 + .5 * Math.sin(a * 5 + 1.3 + Math.sin(a * 3) * 1.4), fin = .5 + .5 * Math.sin(a * 23 + Math.sin(a * 7) * 3 + r * 6), g = Math.sin(x * 41 + Math.sin(y * 37) * 2) * Math.sin(y * 47 + x * 9); let o = (1 - lis(.16, .42 + .34 * ray, r)) * .92 + (1 - lis(.3, .98, r)) * .55 * fin * ray + (g > .72 && r < .92 ? .55 * (1 - r) : 0); o *= (1 - lis(.86, 1, r)) * lis(.22, .36, r); /* au milieu, le cratère a sa propre terre */ d.set([25, 19, 15, 255 * Math.min(.94, o)], (j * n + i) * 4); }
    const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })();
  const nappes = [0, 1].map(i => { const g = new THREE.PlaneGeometry(2, 2, 40, 40).rotateX(-PI / 2), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map:suie, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3 })); m.renderOrder = 3; m.frustumCulled = false; m.receiveShadow = true; m.visible = false; m.userData.garde = true; sc.add(m); return m; });
  const etale = (i, x, z, rx, rz, haut, a = 1) => { const m = nappes[i], q = m.geometry.attributes.position; for (let k = 0, n = 0; k <= 40; k++) for (let l = 0; l <= 40; l++, n++) { const X = (l / 20 - 1) * rx, Z = (k / 20 - 1) * rz; q.setXYZ(n, X, haut(x + X, z + Z) + .012, Z); } q.needsUpdate = true; m.geometry.computeVertexNormals(); m.position.set(x, 0, z); m.material.opacity = a; m.visible = true; };
  const neige = (x, z) => S.solRoute ? S.solRoute(x, z) : 0;   // la hauteur de la route, neige comprise
  const e0 = S.eclaire; S.eclaire = cam => { if (N.l.length || Ge.visible) { amb.copy(hemi.color).multiplyScalar((sc.environmentIntensity || 0) * .62 + hemi.intensity * .12); N.envoie(cam, S.sun, amb); } else N.m.visible = false; e0?.(cam); };
  const suit = o => { vif.add(o); const f = o.fin; o.fin = function () { if (this.mort) return; this.mort = true; f?.call(this); vif.delete(this); if (!vif.size) { N.l.length = 0; N.m.visible = false; } }; return o; };

  /** La charge sous la route : un éclair, la gerbe de terre et de neige qui jaillit d'un coup, les mottes et les planches qui retombent ; dessous, le cratère s'ouvre, et la terre s'étale à mesure qu'elle retombe. La neige des sapins tombe autour. */
  function explosion(p) {
    const [x, , z] = p, y = neige(x, z) || p[1], F = S.lueur('#ffb468', 0, 46, 1.5), q = (dx, dy, dz) => [x + dx, y + dy, z + dz], noir = [.035, .032, .030]; F.position.set(x, y + 1.6, z); sc.add(F); Ge.material.uniforms.uP.value.set(x, y, z, 1); Ge.regle(0);
    N.lance({ p:q(0, .5, 0), v:[0, 4, 0], s:[3.2, 4.6], vie:.10, c:noir, h:[1, .8], m:.001, sol:y - 9, eclair:1 });
    // le feu de l'explosif : un quart de seconde, au pied, derrière la terre
    for (let i = 0; i < 10; i++) { const a = al(0, 6.28), e = al(.35, 1.45), k = al(7, 15); N.lance({ p:q(Math.cos(a) * .3, .3, Math.sin(a) * .3), v:[Math.cos(a) * Math.cos(e) * k, Math.sin(e) * k + 3, Math.sin(a) * Math.cos(e) * k], s:[.30, al(.75, 1.35)], vie:al(.22, .48), c:noir, a:.95, h:[al(.92, 1.30), 0], hk:al(6, 9), u:[.06, .80], f:6.5, g:-3, r:al(0, .03), m:.02, sol:y - .4 }); }
    // ce qui reste au ras du sol quand la gerbe est retombée
    for (let i = 0; i < 9; i++) { const a = al(0, 6.28), k = al(.4, 2.4), g = al(.8, 1.15); N.lance({ p:q(Math.cos(a) * k, .25, Math.sin(a) * k), v:[al(-.4, .4), al(.3, 1), al(-.4, .4)], s:[.7, al(1.7, 2.7)], vie:al(3.5, 6), c:[.20 * g, .18 * g, .165 * g], a:.34, u:[.22, .96], f:1.2, g:.05, r:al(1.0, 2.4), m:1.1, sol:y }); }
    // les branches se secouent : la neige des sapins les plus proches descend en rideaux
    { const A = (S.FORETS || []).filter(f => /^route_/.test(f.k)).flatMap(f => f.l).map(t => [Math.hypot(t.x - x, t.z - z), t]).filter(t => t[0] < 13).sort((a, b) => a[0] - b[0]).slice(0, 11); for (const [d, t] of A) for (let i = 0; i < 3; i++) { const a = al(0, 6.28), k = al(.5, 1.7); N.lance({ p:[t.x + Math.cos(a) * k, t.y + al(2.4, 6.5), t.z + Math.sin(a) * k], v:[al(-.3, .3), -.6, al(-.3, .3)], s:[.34, al(.9, 1.6)], vie:al(1.8, 3.4), c:[.56, .59, .64], a:.26, u:[.62, 1.04], f:.8, g:2.4, et:2.3, r:.10 + d / 60 + al(0, .5), m:.25, sol:t.y }); } }
    // mottes et planches
    E.length = 0; for (let i = 0; i < MOTTES; i++) { const a = al(0, 6.28), e = al(.55, 1.48), k = al(6, 18), s = .022 + .085 * Math.random() ** 2.2; E.push({ i, x:x + Math.cos(a) * .3, y:y + .1, z:z + Math.sin(a) * .3, vx:Math.cos(a) * Math.cos(e) * k, vy:Math.sin(e) * k, vz:Math.sin(a) * Math.cos(e) * k, s, rx:al(0, 6), ry:al(0, 6), rz:al(0, 6), wx:al(-14, 14), wz:al(-14, 14) }); }
    for (let i = 0; i < PLANCHES; i++) { const a = al(-.3, 3.4), e = al(.6, 1.35), k = al(5, 11); E.push({ i, pl:[al(.22, .85), .022, al(.07, .13)], x:x + Math.cos(a) * .6, y:y + .7, z:z + .7 + Math.sin(a) * .4, vx:Math.cos(a) * Math.cos(e) * k, vy:Math.sin(e) * k, vz:Math.sin(a) * Math.cos(e) * k, s:.02, rx:al(0, 6), ry:al(0, 6), rz:al(0, 6), wx:al(-9, 9), wz:al(-9, 9) }); }
    M.visible = Pl.visible = true; ecl(0, neige); const tache = nappes[0]; let t = 0, ouvert = false;
    return suit({ pas(dt, T) { t += dt; F.intensity = t > 2 ? 0 : 900 * Math.exp(-t * 24) + 40 * Math.exp(-t * 5); Ge.regle(t); if (t < 7) ecl(dt, neige); N.pas(dt, T);
      if (!ouvert && t > .10) { ouvert = true; S.cratere?.(true); etale(0, x, z, 4.4, 4.0, neige); } if (ouvert && t < 2) { S.retombe?.(.16 + .84 * lis(.10, 1.2, t)); tache.material.opacity = lis(.12, 1.4, t); } }, fin() { F.removeFromParent(); M.visible = Pl.visible = Ge.visible = tache.visible = false; S.cratere?.(false); } });
  }

  /** Un incendie qui dure. k : 1, le camion ; .5, une caisse. base : d'où partent les flammes, [x, y, z, poids] autour de p. */
  function brasier(p, k, base) {
    const gros = k > .8, F = S.lueur('#ffa050', 0, gros ? 13 : 7, 1.8), som = base.reduce((s, b) => s + b[3], 0), sol = neige(p[0], p[2]) || p[1] - .3, tire = () => { let r = Math.random() * som; for (const b of base) if ((r -= b[3]) <= 0) return b; return base[0]; }, au = (b, e) => [p[0] + b[0] + al(-e, e), p[1] + b[1], p[2] + b[2] + al(-e, e) * .6]; F.position.set(p[0] + (gros ? 1.9 : 0), p[1] + 1.1 * k + .3, p[2] - (gros ? .75 : .9 * k)); sc.add(F); let t = 0, rs = 0, re = 0;
    // place par rapport à p, taille, retard : le moteur d'abord, puis la cabine et la bâche
    const NAP = (gros ? [[2.45, .0, .80, .84, 0], [1.25, 1.0, 1.55, .66, .9], [1.45, -.62, .22, .50, .4], [3.15, -.10, .85, .44, .3], [.15, 1.35, 1.95, .40, 3.2]] : [[0, -.28, 0, 1.05, 0], [.16, -.26, -.20, .78, .3], [-.20, -.26, .18, .70, .5]]).map(([x, y, z, e, r], i) => { const f = nappe(gros ? 'nappe' : 'libre', { phase:i * 19.7 + 7, vite:gros ? 23 - i : 24 - i, miroir:i % 2 ? -1 : 1, ordre:6 }); f.position.set(p[0] + x, p[1] + y, p[2] + z); f.scale.set(e, .001, 1); f.retard = r; f.haut = gros ? Math.max(.62, Math.min(1.15, e * 1.45)) : 1.15; sc.add(f); return f; });
    if (gros) { etale(1, p[0] + 1.3, p[2] + .5, 4.0, 2.9, neige, .86); SUIE.uSui.value.set(p[0] + 1.85, p[1] + .75, p[2] + 1.15, 0); }
    return suit({ pas(dt, T) { t += dt; const d = lis(gros ? .3 : 0, gros ? 2.2 : 2.5, t), j = .35 + .65 * d, e = gros ? 1 : .42; if (gros) SUIE.uSui.value.w = lis(.6, 9, t) + .9 * lis(8, 70, t); /* la cabine d'abord, puis la bâche et le plateau */ F.intensity = (gros ? 15 : 5) * d * (.78 + .14 * Math.sin(t * 11) + .10 * Math.sin(t * 27.3) + .08 * Math.sin(t * 5.1)); for (const f of NAP) f.scale.y = f.haut * lis(f.retard, f.retard + (gros ? 1.6 : 2.2), t); rs += dt * (gros ? 8 : 2.6) * d; re += dt * (gros ? 7 : 2) * d; if (N.l.length < NB - 24) {
        for (; re > 0; re--) N.lance({ p:au(tire(), .3 * e), v:[al(-.7, .9), al(2, 5) * (.5 + .5 * e), al(-.6, .6)], s:[.016, .008], vie:al(.6, 1.6), c:[.1, .03, .01], h:[2.2, 1.0], u:[0, 0], f:.6, g:-.8, m:.02, sol:sol - 2 });
        for (; rs > 0; rs--) { const b = tire(), g = gros ? al(.014, .034) : al(.05, .10), q = au(b, .1); q[1] += (gros ? .55 : .40) * j; q[2] += .5 * e; // derrière les flammes, encore claire : elle s'épaissit en montant, sans jour entre le feu et elle
          N.lance({ p:q, v:[al(-.25, .25), al(1.6, 2.6) * (.55 + .45 * e), al(-.25, .25)], s:[.26 * e, gros ? al(1.5, 2.5) : al(.6, 1.0)], vie:gros ? al(4.5, 7) : al(2.2, 3.4), c:[g * .94, g * .98, g * 1.05], a:gros ? .86 : .5, u:[.16, .96], h:[.55, 0], hk:3.4, f:.55, g:gros ? -.85 : -.6, m:gros ? .85 : .6, sol:sol - 2 }); } } N.pas(dt, T); },
      fin() { F.removeFromParent(); for (const f of NAP) { f.removeFromParent(); f.material.dispose(); } if (gros) { nappes[1].visible = false; SUIE.uSui.value.w = 0; } } });
  }
  /** Le camion retombe sur le flanc : la neige gicle tout le long, le fossé en garde la trace. l : demi-longueur. */
  function chute(x, z, l) { S.cratere?.(true, x); if (nappes[0].visible) etale(0, nappes[0].position.x, nappes[0].position.z, 4.4, 4.0, neige);
    for (let i = 0; i < 22; i++) { const u = al(-1, 1), k = al(.6, 3.6), d = Math.random() < .6 ? -1 : 1; N.lance({ p:[x + u * l, (neige(x, z) || 0) + .15, z + d * al(.2, .7)], v:[u * 1.6 + al(-.6, .6), al(1.0, 3.2), d * k], s:[.22, al(.8, 1.6)], vie:al(.9, 1.7), c:[.64, .67, .72], a:.72, u:[.10, .94], f:1.7, g:4.2, m:.04, sol:neige(x, z) - .1 }); } }
  /** Une caisse retombe : une bouffée de neige. */
  function pouf(x, z, k = 1) { const y = neige(x, z) || 0; for (let i = 0; i < 7; i++) { const a = al(0, 6.28), v = al(.8, 2.2) * k; N.lance({ p:[x + Math.cos(a) * .3 * k, y + .08, z + Math.sin(a) * .25 * k], v:[Math.cos(a) * v, al(.5, 1.5), Math.sin(a) * v], s:[.12 * k, al(.45, .8) * k], vie:al(.7, 1.3), c:[.64, .67, .72], a:.60, u:[.10, .94], f:2, g:3.5, m:.03, sol:y - .1 }); } }
  /** Une partie rouverte après le coup : le trou, la suie, la terre et les planches déjà retombées ; ni éclair ni fumée. cx : où le camion s'est couché au fossé, s'il l'a fait. */
  function reste(p, cx) { const o = explosion(p); if (cx != null) chute(cx, p[2] + 2.4, 2.9); for (let i = 0; i < 100; i++) ecl(.05, neige); N.l.length = 0; o.pas(8, 0); return o; }
  S.boum = { explosion, brasier, chute, pouf, reste, nuee:N };
}
