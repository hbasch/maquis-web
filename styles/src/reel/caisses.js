// Ce qu'on rapporte du camion et de quoi le rapporter : les caisses de souliers, le traîneau à bois du point de repli, l'exploseur à manette.
import * as THREE from 'three';
import { Tas } from './cuisine.js';
import { dehors, cyl, bte, bronze } from './armee.js';
const PI = Math.PI; let gr = 23; const al = () => (gr = (gr * 16807) % 2147483647) / 2147483647, ec = (a, b) => a + al() * (b - a);
const sapin = () => dehors('caisseBois', { color:'#8f7552', roughness:.86 }, 'float ve=vn(vU*vec2(3.,75.)+vAux.y*30.); hB=.0007*ve; diffuseColor.rgb*=mix(.60,1.14,ve)*mix(.74,1.12,vAux.y)*(.72+.45*fb(vLp.xy*4.+vLp.z*5.)); float no=smoothstep(.80,.86,vn(vU*vec2(7.,26.)+vAux.y*50.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.10,.06),no*.55); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.15,.12),smoothstep(.62,.8,fb(vLp.xy*6.+vLp.z*8.+4.))*.45);', { neige:.10 });
const charron = () => dehors('charron', { color:'#6b5a45', roughness:.86 }, ''), corde = () => dehors('corde', { color:'#a39d8c', roughness:.9 }, '');
/** Le pochoir de l'intendance, à l'encre noire passée. */
let encre; function pochoir() { if (encre) return encre; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#17140f'; x.textAlign = 'center'; x.font = '700 46px "Arial Narrow",Arial,sans-serif'; x.fillText('SCHUHE', 128, 50); x.font = '700 24px "Arial Narrow",Arial,sans-serif'; x.fillText('20 Paar  Gr. 42/44', 128, 84); x.fillText('H.B.A.  1942', 128, 114);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { x.globalAlpha = al() * .8; x.fillRect(al() * 256, al() * 128, ec(1, 5), 1.2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return encre = new THREE.MeshStandardMaterial({ map:t, transparent:true, opacity:.82, roughness:.95, polygonOffset:true, polygonOffsetFactor:-2, depthWrite:false }); }
/** Une caisse à claire-voie serrée : planches clouées sur des tasseaux, poignées de corde aux bouts. Origine au milieu. */
export function caisse(gros) {
  gr = gros ? 23 : 31; const g = new THREE.Group(), t = new Tas(), b = sapin(), f = bronze('#2e2b28', .6), [w, H, D] = gros ? [.95, .48, .55] : [.60, .34, .40], e = .017, n = gros ? 3 : 2, hp = H / n;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { bte(t, w + ec(-.006, .002), hp - .005, e, b, 0, -H / 2 + hp * (i + .5), s * (D / 2 - e / 2), [0, 0, 0], .002); bte(t, e, hp - .005, D - e * 2, b, s * (w / 2 - e / 2 - .004), -H / 2 + hp * (i + .5), 0, [0, 0, 0], .002); }
  const m = gros ? 4 : 3, lp = D / m; for (let i = 0; i < m; i++) { bte(t, w + ec(-.004, .008), e, lp - .005, b, ec(-.003, .003), H / 2 - e / 2 + .002, -D / 2 + lp * (i + .5), [0, 0, 0], .002); bte(t, w - .02, e, lp - .004, b, 0, -H / 2 + e / 2, -D / 2 + lp * (i + .5), [0, 0, 0], .002); }
  for (const s of [-1, 1]) { const x = s * (w / 2 - .075); for (const q of [-1, 1]) bte(t, .062, H + .004, .016, b, x, 0, q * (D / 2 + .008), [0, 0, 0], .002); bte(t, .062, .016, D + .03, b, x, H / 2 + .009, 0, [0, 0, 0], .002); for (const q of [-1, 1]) for (let i = 0; i < n; i++) for (const d of [-.017, .017]) cyl(t, [x + d, -H / 2 + hp * (i + .5), q * (D / 2 + .015)], [x + d, -H / 2 + hp * (i + .5), q * (D / 2 + .0185)], .0042, f, 7);
    const an = [[-.004, 0, -.085], [.022, -.010, -.080], [.040, -.068, -.045], [.044, -.088, 0], [.040, -.068, .045], [.022, -.010, .080], [-.004, 0, .085]].map(([x, y, z]) => [s * x, y, z]);
    if (gros) { const u = new Tas(); u.tube(an, .0085, corde(), 26, 7); const q = u.finir(); q.position.set(s * w / 2, H * .12, 0); q.userData.anse = s; g.add(q); } else t.tube(an.map(([x, y, z]) => [s * w / 2 + x, y + H * .12, z]), .0085, corde(), 26, 7); }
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
  cyl(u, [0, 0, -.02], [0, .25, -.02], .0062, f, 10); cyl(u, [-.075, .25, -.02], [.075, .25, -.02], .0145, charron(), 12); const l = u.finir(); g.add(t.finir(), l); g.userData.presse = k => { l.position.y = .195 - .17 * k; }; g.userData.presse(0); g.userData.barre = () => l.localToWorld(new THREE.Vector3(0, .25, -.02)); return g; }
