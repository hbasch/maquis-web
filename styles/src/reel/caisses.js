// Ce qu'on rapporte du camion et de quoi le rapporter : les caisses de souliers, le traîneau à bois du point de repli, l'exploseur à manette.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Tas, fil } from './cuisine.js';
import { dehors, cyl, bte, bronze } from './armee.js';
// les planches des caisses : un seul pan d'arrondi, il y en a trente par caisse
const pla = (t, w, h, d, mat, x, y, z) => t.add(fil(new RoundedBoxGeometry(w, h, d, 1, .002), w, h, d), mat, x, y, z);
const PI = Math.PI; let gr = 23; const al = () => (gr = (gr * 16807) % 2147483647) / 2147483647, ec = (a, b) => a + al() * (b - a);
const sapin = () => dehors('caisseBois', { color:'#8f7552', roughness:.86 }, 'float ve=vn(vU*vec2(3.,75.)+vAux.y*30.); hB=.0007*ve; diffuseColor.rgb*=mix(.60,1.14,ve)*mix(.74,1.12,vAux.y)*(.72+.45*fb(vLp.xy*4.+vLp.z*5.)); float no=smoothstep(.80,.86,vn(vU*vec2(7.,26.)+vAux.y*50.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.10,.06),no*.55); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.15,.12),smoothstep(.62,.8,fb(vLp.xy*6.+vLp.z*8.+4.))*.45);', { neige:.10 });
const charron = () => dehors('charron', { color:'#6b5a45', roughness:.86 }, ''), corde = () => dehors('corde', { color:'#a39d8c', roughness:.9 }, ''), chanvre = () => dehors('chanvre', { color:'#6f6450', roughness:.95 }, 'float tq=sin(vU.x*170.+vU.y*6.283); hB=.0016*tq; diffuseColor.rgb*=(.74+.26*tq)*(.7+.5*fb(vLp.yz*30.));');
/** Le bois des caisses : sapin passé, sali. Le feu la gagne : l'avancement (0 à 1) passe par un rien d'échelle en x (1 - avancement / 100), ainsi une seule matière sert à toutes, brûlées ou non. */
let BOISC; export const boisCaisse = () => { if (BOISC) return BOISC; const x = dehors('caisseC', { color:'#7d6c52', roughness:.9 }, `float to=vAux.y, ve=vn(vU*vec2(2.6,70.)+to*40.), vf=vn(vU*vec2(5.,190.)+to*11.), no=smoothstep(.93,.99,vn(vU*vec2(7.,22.)+to*17.)), sa=fb(vLp.xy*4.+vLp.z*5.+2.); hB=.0010*ve+.0004*vf-.0006*no;
  diffuseColor.rgb*=mix(.58,1.14,ve)*mix(.86,1.1,vf)*mix(.60,1.16,to)*(.62+.62*fb(vU*vec2(3.,8.)+to*9.)); float gr=smoothstep(.35,.75,fb(vU*vec2(1.6,5.)+to*23.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.36)))*vec3(1.02,1.,.95),.35+.45*gr);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.080,.052,.032),no*.75); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.072,.056),smoothstep(.46,.76,sa)*.62); diffuseColor.rgb*=1.-.45*smoothstep(.045,.0,min(abs(abs(vLp.x)-.475),.2))*fb(vLp.yz*21.);
  if(vBr>.002){ float fr=vBr*1.75-(.34*vn(vLp.xz*5.+vLp.y*3.)+.26*vn(vLp.xy*13.+vLp.z*11.)+.62*saturate(.55-vLp.y*1.9)), ch=smoothstep(.0,.16,fr), ro=smoothstep(-.34,.02,fr); vec2 q=vU*vec2(17.,44.); q+=vec2(1.3*vn(vU*vec2(8.,20.)),.9*vn(vU*vec2(13.,9.)+3.)); vec2 e=abs(fract(q)-.5); float cr=smoothstep(.30,.48,max(e.x*.96,e.y*.90)), ce=smoothstep(.50,.72,fb(vLp.xz*8.+vLp.y*7.+5.))*smoothstep(.35,.9,fr);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.20,.13),ro); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.011,.010,.0095),vec3(.17,.165,.16),ce*.5)*(.55+.8*vn(vU*46.))*(1.-.55*cr),ch); hB=mix(hB,.0026*(1.-cr),ch);
    float bord=smoothstep(.0,.05,fr)*smoothstep(.17,.06,fr), br=smoothstep(.70,.92,vn(vLp.xy*7.+vLp.z*6.+1.))*ch*smoothstep(.5,1.,cr)*vn(vU*30.); totalEmissiveRadiance+=vec3(1.45,.24,.028)*(bord*(.25+.9*vn(vLp.xy*34.+vLp.z*29.))+br*.55)*(1.-ce); }`, { neige:0 }), f = x.onBeforeCompile;
  x.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vBr;\nvoid main() {\nvBr=clamp((1.-length(modelMatrix[0].xyz))*100.,0.,1.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBr;'); }; return BOISC = x; };
/** Le pochoir de l'intendance, à l'encre noire passée. */
let encre; function pochoir() { if (encre) return encre; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#17140f'; x.textAlign = 'center'; x.font = '700 46px "Arial Narrow",Arial,sans-serif'; x.fillText('SCHUHE', 128, 50); x.font = '700 24px "Arial Narrow",Arial,sans-serif'; x.fillText('20 Paar  Gr. 42/44', 128, 84); x.fillText('H.B.A.  1942', 128, 114);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { x.globalAlpha = al() * .8; x.fillRect(al() * 256, al() * 128, ec(1, 5), 1.2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return encre = new THREE.MeshStandardMaterial({ map:t, transparent:true, opacity:.82, roughness:.95, polygonOffset:true, polygonOffsetFactor:-2, depthWrite:false }); }
/** Une caisse à claire-voie serrée : planches clouées sur des tasseaux, poignées de corde aux bouts. Origine au milieu. */
export function caisse(gros) {
  gr = gros ? 23 : 31; const g = new THREE.Group(), t = new Tas(), b = boisCaisse(), f = bronze('#2e2b28', .6), [w, H, D] = gros ? [.95, .48, .55] : [.60, .34, .40], e = .017, n = gros ? 3 : 2, hp = H / n;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { pla(t, w + ec(-.006, .002), hp - .005, e, b, 0, -H / 2 + hp * (i + .5), s * (D / 2 - e / 2)); pla(t, e, hp - .005, D - e * 2, b, s * (w / 2 - e / 2 - .004), -H / 2 + hp * (i + .5), 0); }
  const m = gros ? 4 : 3, lp = D / m; for (let i = 0; i < m; i++) { pla(t, w + ec(-.004, .008), e, lp - .005, b, ec(-.003, .003), H / 2 - e / 2 + .002, -D / 2 + lp * (i + .5)); pla(t, w - .02, e, lp - .004, b, 0, -H / 2 + e / 2, -D / 2 + lp * (i + .5)); }
  for (const s of [-1, 1]) { const x = s * (w / 2 - .075); for (const q of [-1, 1]) pla(t, .062, H + .004, .016, b, x, 0, q * (D / 2 + .008)); pla(t, .062, .016, D + .03, b, x, H / 2 + .009, 0); for (const q of [-1, 1]) for (let i = 0; i < n; i++) for (const d of [-.017, .017]) cyl(t, [x + d, -H / 2 + hp * (i + .5), q * (D / 2 + .015)], [x + d, -H / 2 + hp * (i + .5), q * (D / 2 + .0185)], .0042, f, 7);
    t.tube([[s * (w / 2 - .004), H * .12, -.085], [s * (w / 2 + .022), H * .10, -.080], [s * (w / 2 + .040), -.01, -.045], [s * (w / 2 + .044), -.03, 0], [s * (w / 2 + .040), -.01, .045], [s * (w / 2 + .022), H * .10, .080], [s * (w / 2 - .004), H * .12, .085]], .0085, chanvre(), 26, 7); }
  g.add(t.finir()); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(gros ? .46 : .30, gros ? .23 : .15), pochoir()); p.position.set(.0, gros ? .02 : 0, s * (D / 2 + .0012)); p.rotation.y = s < 0 ? PI : 0; p.receiveShadow = true; p.layers.enable(1); g.add(p); }
  g.userData.h = H; return g; }

export const PONT = .365;   // hauteur du plancher du traîneau
/** Où se range chaque caisse sur le traîneau : les grosses à l'arrière, l'une sur l'autre, les petites devant. */
export const RANGS = { gros:[[-.37, PONT + .24, 0, .02], [-.34, PONT + .735, .015, -.03]], petit:[[.47, PONT + .17, -.205, -.02], [.47, PONT + .17, .205, .03], [.46, PONT + .525, .0, .05]] };
/** Le traîneau à bois : deux patins relevés devant, quatre montants, un plancher à claire-voie, une corde pour tirer. L'avant regarde les x croissants. */
export function traineau() {
  gr = 7; const t = new Tas(), b = charron(), f = bronze('#3b3733', .7);
  for (const s of [-1, 1]) { const z = s * .33, P = [[-1.02, .050, z], [-.5, .034, z], [.10, .032, z], [.62, .040, z], [.90, .105, z], [1.07, .245, z], [1.10, .40, z * .98]]; t.tube(P, .027, b, 44, 9); t.tube(P.slice(0, 6).map(([x, y]) => [x, y - .024, z]), .011, f, 34, 6); for (const x of [-.80, -.27, .26, .66]) cyl(t, [x, x > .6 ? .05 : .04, z], [x, PONT - .02, s * .30], .019, b, 9); t.tube([[-.95, PONT - .035, s * .30], [0, PONT - .030, s * .30], [.74, PONT - .035, s * .30], [1.09, .395, z * .98]], .020, b, 26, 8); }
  for (const x of [-.80, -.27, .26, .66]) bte(t, .050, .036, .80, b, x, PONT - .030, 0, [0, 0, 0], .005); cyl(t, [1.10, .40, -.36], [1.10, .40, .36], .020, b, 10); for (let i = 0; i < 7; i++) bte(t, 1.72 + ec(-.04, .04), .015, .088, b, -.09 + ec(-.02, .02), PONT - .007, -.336 + i * .112, [0, 0, 0], .003);
  t.tube([[1.10, .40, -.28], [1.20, .22, -.24], [1.40, .085, -.17], [1.72, .070, -.03], [1.86, .070, .05], [1.70, .072, .12], [1.38, .085, .17], [1.19, .22, .24], [1.10, .40, .28]], .0095, corde(), 60, 7); return t.finir(); }
/** L'exploseur : une petite caisse, deux bornes de laiton, et une poignée en T que l'on enfonce. */
export function exploseur() {
  gr = 13; const g = new THREE.Group(), t = new Tas(), u = new Tas(), b = sapin(), f = bronze('#3a3631', .5), c = bronze('#8a6a35', .4);
  bte(t, .25, .20, .17, b, 0, .10, 0, [0, 0, 0], .006); bte(t, .262, .012, .182, b, 0, .205, 0, [0, 0, 0], .003); for (const s of [-1, 1]) { bte(t, .014, .205, .176, f, s * .108, .102, 0, [0, 0, 0], .002); cyl(t, [s * .070, .210, .050], [s * .070, .232, .050], .008, c, 12); cyl(t, [s * .070, .228, .050], [s * .070, .236, .050], .0115, c, 12); } bte(t, .060, .010, .060, f, 0, .213, -.02, [0, 0, 0], .002);
  cyl(u, [0, 0, -.02], [0, .25, -.02], .0062, f, 10); cyl(u, [-.075, .25, -.02], [.075, .25, -.02], .0145, charron(), 12); const l = u.finir(); g.add(t.finir(), l); g.userData.presse = k => { l.position.y = k ? .025 : .195; }; g.userData.presse(0); return g; }
