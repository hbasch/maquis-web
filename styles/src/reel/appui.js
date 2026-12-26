// Ce qui attache les hommes à la neige. Deux ombres que la carte du soleil ne donne pas, et sans elles ils ont l'air collés sur l'image :
// - sous eux, le ciel caché par la semelle, la jambe et le corps : une image du sol vue de dessus, où chaque homme pose quelques taches, refaite sans cesse ;
// - autour des feux et de la lanterne, l'ombre portée des hommes et de ce qu'ils portent, nette au pied, floue au loin parce qu'une flamme est large.
//   Elle est prise de la flamme, tout autour : en travers l'angle, en hauteur la pente, en profondeur la distance. Une bande par lampe, deux par deux, rangées sous la carte du soleil (hommes.js).
import * as THREE from 'three';
import { OH } from '../shaders.js'; import { jumelle } from '../mailles.js';
const BANDE = 512, NB = 6; export const BANDES = BANDE * NB / 2;   // hauteur d'une bande, leur nombre (le foyer, la lanterne et les quatre lampes prêtées), la place qu'elles prennent
const COTE = 18, FIN = 1024, TACHES = 320, PORTEE = 13, PAR = 10;   // le sol suivi devant la caméra (mètres, points), les taches, la portée d'une flamme, ce qui fait de l'ombre devant elle
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- sous les hommes
const rt = new THREE.WebGLRenderTarget(FIN, FIN, { depthBuffer:false, format:THREE.RedFormat });
export const APPUI = { uAp:{ value:rt.texture }, uApO:{ value:new THREE.Vector4(0, 0, 1 / COTE, 0) } };
export const LIREAPPUI = '{ vec2 u=(vWp.xz-uApO.xy)*uApO.z+.5; if(uApO.w>.5&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.) diffuseColor.rgb*=mix(vec3(1.),vec3(.27,.29,.33),textureLod(uAp,u,0.).r); }';
/** a : les deux bouts de la tache (x, z, x, z) ; b : selon la sorte, une semelle (écart au sol du talon, de la pointe, demi-largeur, 0), une boule (hauteur, rayon, 0, 1), une boîte (écart au sol, demi-largeur, force, 2 ; 3 : une touffe, sans coins, qui s'éclaircit vers ses bords). */
const a = new THREE.InstancedBufferAttribute(new Float32Array(TACHES * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(TACHES * 4), 4), carre = new THREE.InstancedBufferGeometry();
carre.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); carre.setIndex([0, 1, 2, 0, 2, 3]); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); carre.setAttribute('a', a); carre.setAttribute('b', b);
const encre = new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, side:2, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcColorFactor, uniforms:{ uC:{ value:new THREE.Vector2() } },
  vertexShader:`attribute vec4 a,b; uniform vec2 uC; varying vec2 vP; varying vec4 vA,vB; void main(){ vec2 d=a.zw-a.xy; float l=length(d); vec2 u=l>1e-4?d/l:vec2(1.,0.), v=vec2(-u.y,u.x); float m=b.w<.5?.24:b.w<1.5?min(1.1,b.y*2.4+b.x*1.3):.34;
    vP=(a.xy+a.zw)*.5+u*position.x*(l*.5+m)+v*position.y*(b.w>1.5?b.y+m:m); vA=a; vB=b; gl_Position=vec4((vP-uC)*${(2 / COTE).toFixed(6)},0.,1.); }`,
  fragmentShader:`varying vec2 vP; varying vec4 vA,vB; void main(){ vec2 e=vA.zw-vA.xy, p=vP-vA.xy; float o;
    if(vB.w<.5){ float h=clamp(dot(p,e)/max(dot(e,e),1e-5),0.,1.), d=max(0.,length(p-e*h)-vB.z*mix(.80,1.08,smoothstep(.25,.75,h))), k=1.-smoothstep(.012,.16,mix(vB.x,vB.y,h)); o=k*(.60*exp(-d*d*3000.)+.46*exp(-d*17.)); }
    else if(vB.w<1.5){ float h=max(vB.x,vB.y*.9), D=h*h+dot(p,p); o=.92*vB.y*vB.y*h/(D*sqrt(D)); }
    else { float l=length(e), c=vB.w>2.5?.92*min(l*.5,vB.y):0.; vec2 u=e/l, q=vec2(abs(dot(p,u)-l*.5)-l*.5,abs(dot(p,vec2(-u.y,u.x)))-vB.y)+c; float m=length(max(q,0.))-c, d=max(m,0.), k=1.-smoothstep(.015,.20,vB.x); o=k*vB.z*(.55*exp(-d*d*900.)+.42*exp(-d*9.)); if(c>0.) o*=smoothstep(.04,-.55*c,m); }
    vec2 r=abs(vP-(vA.xy+vA.zw)*.5); gl_FragColor=vec4(min(o,.97),0.,0.,1.); }` });
const nappe = new THREE.Mesh(carre, encre), feuille = new THREE.Scene(), oeil = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1); nappe.frustumCulled = false; feuille.add(nappe);

// ---------- devant les feux
/** oF : la flamme de chaque lampe (place, demi-largeur) ; oI : sa bande, -1 si elle ne fait pas d'ombre ; oG : ce qui fait de l'ombre (direction depuis la flamme, distance, demi-largeur). */
export const FLAMMES = { oF:{ value:Array.from({ length:NB }, () => new THREE.Vector4()) }, oI:{ value:new Array(8).fill(-1) }, oG:{ value:Array.from({ length:PAR * NB }, () => new THREE.Vector4()) } };
// gradient nul : lue dans une branche ou une boucle, une image ne doit pas demander de dérivées à Windows
const LIT = (u, v, r) => `textureGrad(oH,vec3((clamp(fract(${u}),.002,.998)+float(b&1))*.5,oK+(1.-oK)*(clamp(${v},.004,.996)+float(b>>1))*${2 / NB},${r}),vec2(0.),vec2(0.))`;
/** La part de la flamme qu'on voit de ce point. Au sol, on cherche d'abord qui est devant : la largeur du flou en dépend, et loin de tout le monde rien n'est lu. Ailleurs, un flou moyen suffit. */
export const ombreFlamme = sol => `uniform vec4 oF[${NB}]; uniform float oI[8];${sol ? ` uniform vec4 oG[${PAR * NB}];` : ''}
float ombreF(vec3 w,int b){ vec3 d=w-oF[b].xyz; float r=length(d.xz), g=oF[b].w; if(r>${PORTEE.toFixed(1)}||r<.3) return 1.;
 ${sol ? `float rb=99.; for(int k=0;k<${PAR};k++){ vec4 q=oG[b*${PAR}+k]; if(q.w<=0.) break; float l=dot(d.xz,q.xy), e=abs(d.x*q.y-d.z*q.x); if(l>q.z&&e*q.z<q.w*l+g*(l-q.z)*1.2) rb=min(rb,q.z+.12); } if(rb>98.) return 1.; float p=g*clamp(1./rb-1./r,.012,.9);` : 'float p=g*clamp(.72-1./r,.03,.6);'}
 float s=d.y/r, m=abs(s)+.35, v=.5+.5*s/m, dv=p*.175/(m*m), u=atan(d.x,d.z)*.15915494+.5, z=(r-.055)/${PORTEE.toFixed(1)}, j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5, o=0.; p*=.15915494;
 for(int k=0;k<${sol ? 8 : 5};k++){ float t=(float(k)+.5+j*.8)*${sol ? '.25' : '.4'}-1.; o+=${LIT('u+t*p', `v+dv*(k%2==0?.6:-.6)*(1.-abs(t)*.5)`, 'z')}; } return o*${sol ? '.125' : '.2'}; }\n`;
export const OMBRE_FLAMME = 'if ( directLight.visible && oI[ UNROLLED_LOOP_INDEX ] > -.5 ) directLight.color *= ombreF( vWp, int( oI[ UNROLLED_LOOP_INDEX ] + .5 ) );';
const tour = new THREE.ShaderMaterial({ side:2, colorWrite:false, uniforms:{ uL:{ value:V() }, uX:{ value:new THREE.Vector2() } },
  vertexShader:`#include <common>\n#include <skinning_pars_vertex>\nuniform vec3 uL; varying vec2 vD; void main(){ #include <skinbase_vertex>
    vec3 transformed=position; #include <skinning_vertex>
    vec4 w=vec4(transformed,1.);
    #ifdef USE_INSTANCING
    w=instanceMatrix*w;
    #endif
    vec3 d=(modelMatrix*w).xyz-uL; float r=max(length(d.xz),1e-3), s=d.y/r; vD=d.xz; gl_Position=vec4(atan(d.x,d.z)*.31830989,s/(abs(s)+.35),2.*r/${PORTEE.toFixed(1)}-1.,1.); }`.replace(/ #include/g, '\n#include'),
  // un triangle à cheval sur la couture s'étalerait sur toute la largeur : on ne garde que ce qui tombe à son vrai angle
  fragmentShader:'varying vec2 vD; uniform vec2 uX; void main(){ if(dot(vD,vD)<.06||abs(atan(vD.x,vD.y)*.15915494+.5-(gl_FragCoord.x-uX.x)/uX.y)>.015) discard; gl_FragColor=vec4(1.); }' }), partout = new THREE.OrthographicCamera(-200, 200, 200, -200, -200, 200); partout.layers.set(1);

/** À appeler une fois les hommes en place. haut(x, z) : la surface de la neige. */
export function appui(S, haut) {
  const p = V(), q = V(), lampes = () => [S.feu, S.lampe, ...(S.vraies || [])]; let n = 0;
  const tache = (x0, z0, x1, z1, u, v, w, k) => { if (n >= TACHES) return; a.array.set([x0, z0, x1, z1], n * 4); b.array.set([u, v, w, k], n * 4); n++; };
  const os = (h, i, y = 0, z = 0) => p.set(0, y, z).applyMatrix4(h.os[i].matrixWorld), boule = (h, i, r, max) => { os(h, i); const e = p.y - haut(p.x, p.z); if (e < max) tache(p.x, p.z, p.x, p.z, e, r, 0, 1); };
  function homme(h) {
    for (const [c, d] of [[19, 20], [23, 24]]) { os(h, c, -h.j[c][1], -.052); const x = p.x, z = p.z, e = p.y - haut(x, z); os(h, d, -h.j[d][1], .055); const f = p.y - haut(p.x, p.z); if (Math.min(e, f) < .16) tache(x, z, p.x, p.z, e, f, .043, 0); }
    for (const i of [18, 22]) { boule(h, i, .072, .8); os(h, i); const X = p.x, Y = p.y, Z = p.z; os(h, i + 1); const x = (X + p.x) / 2, z = (Z + p.z) / 2, e = (Y + p.y) / 2 - haut(x, z); if (e < .8) tache(x, z, x, z, e, .062, 0, 1); }
    boule(h, 0, .175, 1.3); boule(h, 2, .195, 1.6); boule(h, 4, .11, .9); boule(h, 8, .05, .35); boule(h, 14, .05, .35); }
  // ce qui se porte et se pose : la boîte de l'objet, couchée sur la neige. Ce qui n'a pas bougé du camp a déjà son ombre (contact.js).
  const M = new THREE.Matrix4(); function objet(o, x, z) { if (o.isInstancedMesh) { if (o.userData.unParUn) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); const e = M.elements; if (Math.abs(e[12] - x) < COTE / 2 && Math.abs(e[14] - z) < COTE / 2) boite(o.geometry, M, o.userData); } return; } const e = o.matrixWorld.elements; if (Math.abs(e[12] - x) > COTE / 2 || Math.abs(e[14] - z) > COTE / 2) return; const u = o.userData; if (u.contour) { const c = u.contour, W = o.matrixWorld; for (let i = 0; i < c.length; i++) { p.fromArray(c[i]).applyMatrix4(W); q.fromArray(c[(i + 1) % c.length]).applyMatrix4(W); tache(p.x, p.z, q.x, q.z, 0, 0, .10, 0); } return; } /* une toile affalée : son bord, pas sa boîte */ const ici = u.poseA ||= [e[12], e[13], e[14], S.auCamp() && Math.abs(e[12]) < 11 && e[14] > -10 && e[14] < 12]; if (ici[3]) { if (Math.abs(e[12] - ici[0]) + Math.abs(e[13] - ici[1]) + Math.abs(e[14] - ici[2]) < .02) return; ici[3] = false; } boite(o.geometry, o.matrixWorld, u); }
  function boite(g, W, u) { if (u.appui === 0) return; const e = W.elements; if (!g.boundingBox) g.computeBoundingBox(); const m = g.boundingBox.min, k = g.boundingBox.max; let L = 0, i = 0; for (let c = 0; c < 3; c++) { const l = (k.getComponent(c) - m.getComponent(c)) * Math.hypot(e[c * 4], e[c * 4 + 2]); if (l > L) { L = l; i = c; } } if (L < .12) return;
    const ux = e[i * 4], uz = e[i * 4 + 2], l = Math.hypot(ux, uz), cx = ux / l, cz = uz / l; let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9, y = 1e9; for (let c = 0; c < 8; c++) { p.set(c & 1 ? k.x : m.x, c & 2 ? k.y : m.y, c & 4 ? k.z : m.z).applyMatrix4(W); const s = p.x * cx + p.z * cz, t = p.z * cx - p.x * cz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); y = Math.min(y, p.y); }
    const t = (t0 + t1) / 2, X = (s0 + s1) / 2 * cx - t * cz, Z = (s0 + s1) / 2 * cz + t * cx, ec = y - haut(X, Z); if (ec > .2 || s1 - s0 > 6) return; const r = Math.max(.004, (t1 - t0) / 2), a0 = s0 * cx - t * cz, b0 = s0 * cz + t * cx; tache(a0, b0, a0 + (s1 - s0) * cx, b0 + (s1 - s0) * cz, ec, r, u.appui ?? 1, u.touffe ? 3 : 2); }
  // les flammes allumées près de ce qu'on regarde
  const flammes = vise => lampes().map((l, i) => { if (!l || !(l.intensity > .04) || !l.visible || l.userData.somme) return null; l.getWorldPosition(p); return Math.hypot(p.x - vise.x, p.z - vise.z) > 17 ? null : { i, l, p:p.clone() }; }).filter(Boolean);
  const PTS = [0, 2, 4, 8, 14, 19, 20, 23, 24];
  function devant(k, L, hommes, objets) { const l = [], m = []; for (const h of hommes) { os(h, 0); const dx = p.x - L.x, dz = p.z - L.z, d = Math.hypot(dx, dz); if (d < .45 || d > PORTEE) continue; const x = dx / d, z = dz / d; let lo = 1e9, la = 0; for (const i of PTS) { os(h, i); const X = p.x - L.x, Z = p.z - L.z; lo = Math.min(lo, X * x + Z * z); la = Math.max(la, Math.abs(X * z - Z * x)); } l.push([x, z, Math.max(.2, lo - .14), la + .13]); m.push(h.mO); }
    for (const o of objets) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); q.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(), dx = q.x - L.x, dz = q.z - L.z, d = Math.hypot(dx, dz); if (r < .07 || d < r + .25 || d > PORTEE || r > 4) continue; l.push([dx / d, dz / d, d - r, r]); m.push(jumelle(o, false)); }
    l.sort((x, y) => x[2] - y[2]); for (let i = 0; i < PAR; i++) FLAMMES.oG.value[k * PAR + i].set(...(l[i] || [0, 0, 0, 0])); return m; }
  /** maille : [homme, sa maille simple] ; objets : ce qui bouge ; carte, cote : la carte des ombres et le côté de sa partie « soleil » ; t : l'heure, pour la flamme qui danse. */
  return (rd, scene, carte, cote, hommes, objets, vise, t) => {
    const I = FLAMMES.oI.value.fill(-1); if (!hommes) { APPUI.uApO.value.w = 0; return; }
    n = 0; const pas = COTE / FIN * 8, x = Math.round(vise.x / pas) * pas, z = Math.round(vise.z / pas) * pas; for (const h of hommes) homme(h); for (const o of objets) objet(o, x, z);
    encre.uniforms.uC.value.set(x, z); APPUI.uApO.value.set(x, z, 1 / COTE, 1); carre.instanceCount = n; a.needsUpdate = b.needsUpdate = true; rd.setRenderTarget(rt); rd.setClearColor(0, 1); rd.clear(); if (n) rd.render(feuille, oeil);
    const avant = scene.overrideMaterial, W = cote / 2; scene.overrideMaterial = tour; flammes(vise).forEach(f => { const k = f.i; const d = f.l.userData.large ?? (k === 1 ? .025 : .15), v = f.p, da = d > .05 ? .016 : 0; v.x += da * Math.sin(t * 7.3 + k); v.y += da * Math.sin(t * 9.1); v.z += da * Math.cos(t * 6.1 + k); I[k] = k; FLAMMES.oF.value[k].set(v.x, v.y, v.z, d); scene.children = devant(k, v, hommes, objets);
      tour.uniforms.uL.value.copy(v); tour.uniforms.uX.value.set((k & 1) * W, W); carte.viewport.set((k & 1) * W, cote + (k >> 1) * BANDE, W, BANDE); carte.scissor.copy(carte.viewport); carte.scissorTest = true; rd.setRenderTarget(carte); rd.clear(); rd.render(scene, partout); });
    scene.overrideMaterial = avant; carte.viewport.set(0, 0, carte.width, carte.height); carte.scissorTest = false; rd.setRenderTarget(null); };
}
