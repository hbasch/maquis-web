// Banc d'essai : le même camp, construit dans Blender, rendu dans deux styles.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { G, FW, RE, patch, DIRFW, DIRFEU } from './shaders.js';
import { HEURES } from './heures.js';
import { Post } from './post.js';
import { ambiance, AIR } from './ambiance.js';
import { uAtlas, uAtlasN, TX, RE_ON, campB64, arbresB64 } from '#re'; import { Hommes } from '#hommes'; import { Jeu } from '#jeu'; import uModele from '../assets/photo_inconnu.jpg?inline'; import plan from '../assets/plan.json';
import uCarte from '../assets/tex/carte.webp?inline'; import uPhoto from '../assets/tex/photo.webp?inline';
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), STILL = Q.has('still');
const canvas = $('c'); $('photo').firstElementChild.src = uPhoto;
const rd = new THREE.WebGLRenderer({ canvas, antialias:false, powerPreference:'high-performance', preserveDrawingBuffer:STILL });
rd.shadowMap.enabled = true; rd.shadowMap.autoUpdate = false; rd.toneMapping = THREE.NoToneMapping; rd.outputColorSpace = THREE.LinearSRGBColorSpace; rd.info.autoReset = false; rd.autoClear = false;
const cam = new THREE.PerspectiveCamera(55, 1, .1, 220);
const imgs = []; const tl = new THREE.TextureLoader();
const tex = (u, srgb, rep = true) => { let t; imgs.push(new Promise(r => { t = tl.load(u, r, undefined, r); })); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const T = (n, k = 'diff') => TX[`../assets/tex/${n}_${k}.webp`]; const D = n => tex(T(n), true), N = n => tex(T(n, 'nor_gl'), false);
const buf = u => { const b = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
const C = h => new THREE.Color(h);

// ---------- matériaux
const atlas = RE_ON && tex(uAtlas, true, false), atlasN = RE_ON && tex(uAtlasN, false, false), carte = tex(uCarte, true, false); carte.flipY = false; if (RE_ON) atlas.flipY = atlasN.flipY = false; // convention glTF : v vers le bas, donc normalScale.y négatif
// Firewatch : un aplat par matière, deux teintes mélangées par la variation, l'ombre portée fait le reste
const PAL = { feuilles:['#1f4a43','#3c6f4c','#7f9a4e'], feuilles_hetre:['#c8472a','#f09a35','#ffc552'], ecorce:['#5b3a34','#7d5040'], ecorce_hetre:['#8c7a70','#a89488'], herbe:['#8a7a35','#c99a3f','#f0c763'], fougere:['#7d6a2c','#b8772f','#e0a043'],
  planche:['#9b7657','#c39a70'], rondin:['#6f4a3a','#946a4c'], bout:['#d2a672','#e3bd88'], bois_tonneau:['#8a5a3c','#a8714a'], pierre:['#a99a90','#d3c5b2'], fer:['#38383f','#46454c'], rouille:['#8b5a48','#9c6450'], manche:['#b98d5c','#caa06c'], tole:['#8797a0','#a9b4b3'],
  braise:['#33231f','#4a2f26'], brun:['#8f5a30','#b2773e'], verre:['#2f4f3c','#3d6249'], papier:['#fff','#fff'], couverture:['#6d5a4e','#c09b6c'], terre_cuite:['#c9b397','#ddc9ac'], lampe:['#fff','#fff'],
  toile:['#a89a72','#c2b287'], acier:['#8f9aa0','#c3cbca'], ardoise:['#3b4654','#4a5664'], linge:['#8d8464','#e8dcc0'], patate:['#b98a55','#d2a970'], paille:['#c79a48','#e8c676'], rondin_m:['#3d2a25','#503830'], bout_m:['#7d5b42','#8f6a4c'],
  peau:['#d99a78','#d99a78'], cuir:['#4a2f26','#4a2f26'], cheveux:['#33221c','#33221c'], oeil:['#e8dccb','#e8dccb'],
  tricot1:['#e6d8bd','#e6d8bd'], pantalon1:['#4c4a5e','#4c4a5e'], beret1:['#2a2a38','#2a2a38'], tricot2:['#a8392f','#a8392f'], pantalon2:['#7a5f48','#7a5f48'], beret2:['#2a2a38','#2a2a38'], tricot3:['#3f6670','#3f6670'], pantalon3:['#57483f','#57483f'], beret3:['#5b3a30','#5b3a30'], tricot4:['#c68a3a','#c68a3a'], pantalon4:['#3d4750','#3d4750'], beret4:['#2a2a38','#2a2a38'] };
const VENT = { linge:.045, feuilles:.035, feuilles_hetre:.05, herbe:.05, fougere:.03 };
function matFW(n) {
  if (n === 'ombre') return new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:false, side:2 });
  const p = (PAL[n] || ['#f0f', '#f0f']).map(C), u = { a0:{value:p[0]}, a1:{value:p[1]}, a2:{value:p[2] || p[1]} };
  const m = new THREE.MeshLambertMaterial({ side: ['feuilles','feuilles_hetre','herbe','fougere','couverture','tole','papier','toile','acier','linge','paille'].includes(n) ? THREE.DoubleSide : THREE.FrontSide });
  let color = 'diffuseColor.rgb=mix(a0,a1,clamp(vAux.y,0.,1.));', head = 'uniform vec3 a0,a1,a2;', normal = '';
  if (p[2]) { color += 'diffuseColor.rgb=mix(diffuseColor.rgb,a2,vAux.z*vAux.z*.45)*mix(.62,1.,vAux.x);'; normal = 'normal=normalize((viewMatrix*vec4(normalize(vWn),0.)).xyz);'; }
  if (n === 'sol') { Object.assign(u, { a0:{value:C('#a4553a')}, a1:{value:C('#c98f5c')}, a2:{value:C('#6f6b38')} });
    color = `float q=fb(vWp.xz*.9); float li=fb(vWp.xz*.33+9.); vec3 c=mix(a0,a2,smoothstep(.5,.56,li+.12*(q-.5))); c=mix(c,a0*1.25,step(.70,vn(vWp.xz*5.))*.35); float dr=smoothstep(.42,.5,vAux.y+.35*(q-.5)); c=mix(c,a1,dr); c=mix(c,c*.88,step(.62,fb(vWp.xz*2.3+3.))); vec2 an=vWp.xz*9.; float dn=vn(an*.35)*6.283; vec2 ax=vec2(cos(floor(dn*2.)),sin(floor(dn*2.))); float ai=step(.80,vn(vec2(dot(an,ax)*.7,dot(an,vec2(-ax.y,ax.x))*7.)))*step(.45,li+.3*(1.-dr)); c=mix(c,c*vec3(.66,.60,.62),ai*.55); c=mix(c,c*1.16,step(.80,vn(vWp.xz*17.))*dr*.6);
 float sc_=min(length(vWp.xz-vec2(1.75,1.35))/1.15,length((vWp.xz-vec2(.2,3.5))*vec2(.8,1.))/.75)+.55*(q-.5)+.3*(vn(vWp.xz*14.)-.5); c=mix(c,vec3(.80,.56,.32),(1.-smoothstep(.62,.70,sc_))*.55); float ce=length(vWp.xz-vec2(3.3,-1.))+.5*(q-.5); c=mix(c,vec3(.16,.10,.10),(1.-smoothstep(.75,1.25,ce))*.75);
 c*=mix(1.,.70,uM); float fl=smoothstep(.605,.62,fb(vWp.xz*.95+31.))*dr*smoothstep(.25,.8,uM)*smoothstep(.978,.988,normalize(vWn).y); { vec2 ab=vWp.xz*vec2(1.,-1.)+vec2(6.6,-4.2); ab=vec2(.848*ab.x-.530*ab.y,.530*ab.x+.848*ab.y); fl*=1.-step(abs(ab.x),3.1)*step(-.15,ab.y)*step(ab.y,3.3); } vec3 vv=normalize(cameraPosition-vWp); gFl=fl; gCi=mix(f2,f4,pow(1.-max(vv.y,0.),2.))*mix(.92,1.08,vn(vWp.xz*7.+uT*.6)); c=mix(c,c*.35,fl); diffuseColor.rgb=c;`; head += 'uniform float uM; float gFl; vec3 gCi;'; }
  if (n === 'papier') { m.map = carte; color = ''; }
  if (n === 'pierre') color += 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.26,.10),smoothstep(.62,.7,fb(vWp.xz*1.7+vWp.y))*smoothstep(.2,.7,vWn.y)*.8);';
  if (n === 'ecorce') color += 'diffuseColor.rgb*=mix(1.,.8,step(.6,vn(vec2(vMapUv2.x*9.,vMapUv2.y*1.3))));';
  if (n === 'planche'||n==='bois_tonneau') color += 'diffuseColor.rgb*=mix(1.,.86,step(.62,vn(vec2(vMapUv2.x*2.5,vMapUv2.y*46.))));';
  if (n === 'oeil') color += 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.02,.015),smoothstep(.3,.6,vAux.z));';
  if (n === 'lampe') { m.emissive = C('#ffb75a'); m.emissiveIntensity = .4; }
  if (n === 'braise') color += '';
  patch(m, { fw:true, head: head + (n === 'papier' ? '' : 'varying vec2 vMapUv2;'), color, normal, direct:DIRFW, vent:VENT[n] || 0, uniforms:u, end: n === 'sol' ? 'reflectedLight.indirectDiffuse+=gCi*gFl*.62;' : n === 'ecorce' || n === 'ecorce_hetre' ? '{ vec3 vv=normalize(vWp-cameraPosition); float ri=pow(1.-abs(dot(vv,normalize(vWn))),2.5)*smoothstep(-.1,.7,dot(normalize(vWn),uSun))*smoothstep(-.3,.8,dot(vv,uSun)); reflectedLight.indirectDiffuse+=fSun*ri*.45; }' : n === 'braise' ? 'totalEmissiveRadiance+=vec3(2.2,.5,.08)*smoothstep(.45,.8,vn(vWp.xz*22.+uT*.3))*step(.5,vAux.z);' : '' });
  if (n !== 'papier') { const o = m.onBeforeCompile; m.onBeforeCompile = s => { o(s); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vMapUv2;\nvoid main() {\nvMapUv2=uv;'); }; }
  return m;
}
const bark = RE_ON && { d:D('bark_brown_02'), n:N('bark_brown_02') }, bois = RE_ON && { d:D('brown_planks_09'), n:N('brown_planks_09') }, roc = RE_ON && { d:D('rock_boulder_dry'), n:N('rock_boulder_dry') }, laine = RE_ON && N('denim_fabric_04'), rouil = RE_ON && D('rusty_metal_sheet');
const sol = RE_ON && { t0:{value:D('forest_leaves_02')}, t0n:{value:N('forest_leaves_02')}, t1:{value:D('forest_ground_04')}, t1n:{value:N('forest_ground_04')}, t2:{value:D('leaves_forest_ground')}, t2n:{value:N('leaves_forest_ground')}, t3:{value:D('mud_forest')} };
const TEINTE = { planche:['#a3907c','#7d6a58'], bois_tonneau:['#6b5341','#54402f'], bout:['#b08a5e','#8d6c48'], manche:['#94714a','#7d5e3c'], fer:['#2b2a29','#232221'], rouille:['#7a5442','#5d4335'], tole:['#9aa0a0','#8a8a86'], braise:['#17120f','#0d0a08'], brun:['#5b3417','#6e4420'], verre:['#0f1c12','#0f1c12'], couverture:['#4a4036','#5f5344'], terre_cuite:['#a39782','#8d8271'], lampe:['#ffdca8','#ffdca8'],
  peau:['#b07f63','#b07f63'], cuir:['#2a1c14','#2a1c14'], cheveux:['#1c140f','#1c140f'], oeil:['#cfc8be','#cfc8be'], tricot1:['#a89d86','#a89d86'], pantalon1:['#2c2d33','#2c2d33'], tricot2:['#5c241d','#5c241d'], pantalon2:['#4c3f32','#4c3f32'], tricot3:['#26363d','#26363d'], pantalon3:['#3a3029','#3a3029'], tricot4:['#5e482b','#5e482b'], pantalon4:['#282c30','#282c30'], beret1:['#14141a','#14141a'], beret2:['#14141a','#14141a'], beret3:['#2a1d17','#2a1d17'], beret4:['#14141a','#14141a'] };
function matRE(n) {
  if (n === 'ombre') return new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:false, side:2 });
  const S = o => new THREE.MeshStandardMaterial(o), P = (m, o = {}) => { patch(m, { fw:false, ...o }); if (n === 'bout') { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vU;\nvoid main() {\nvU=uv;'); }; } return m; };
  const base = n.replace(/\d$/, ''), t = (TEINTE[n] || ['#888', '#888']).map(C), u = { a0:{value:t[0]}, a1:{value:t[1]} }, head = 'uniform vec3 a0,a1;', ton = 'diffuseColor.rgb*=mix(a0,a1,vAux.y);';
  if (n === 'sol') return P(S({ map:sol.t0.value, normalMap:sol.t0n.value, roughness:.95 }), { uniforms:sol, head:'uniform sampler2D t0,t0n,t1,t1n,t2,t2n,t3; vec3 gN; float gW;',
    color:`vec2 p=vWp.xz; mat2 R=mat2(.8,.6,-.6,.8); vec3 A=texture2D(t0,p*.42).rgb; vec3 A2=texture2D(t0,R*p*.17+.3).rgb; float q=fb(p*.8); A=mix(A,A2,smoothstep(.4,.6,vn(p*.5+4.))); A=pow(A,vec3(1.15))*vec3(.62,.60,.56);
 vec3 L=texture2D(t2,R*p*.55).rgb*vec3(.78,.7,.6); float wl=smoothstep(.45,.62,fb(p*.27+20.)+.25*(dot(L,vec3(.6))-.2)); vec3 M=texture2D(t3,p*.5).rgb*1.35;
 vec3 K=texture2D(t1,p*.5).rgb*.62; K=mix(K,M,smoothstep(.45,.75,vn(p*.7+2.))*.55); float wd=smoothstep(.34,.6,vAux.y+.38*(q-.5)+.5*(.2-dot(A,vec3(.33))));
 A=mix(A,M*1.1,smoothstep(.5,.8,vn(p*.37+11.))*.6); vec3 c=mix(mix(A,L,wl),K,wd); gN=mix(mix(texture2D(t0n,p*.42).xyz,texture2D(t2n,R*p*.55).xyz,wl),texture2D(t1n,p*.5).xyz,wd)*2.-1.; gW=wd; diffuseColor.rgb=c*mix(.72,1.12,fb(p*.21+1.));`,
    normal:'{ vec3 n=normalize(vWn); vec3 tw=normalize(vec3(1.,0.,0.)-n*n.x), bw=cross(n,tw); normal=normalize((viewMatrix*vec4(normalize(tw*gN.x*1.3+bw*-gN.y*-1.3+n*gN.z),0.)).xyz); }' });
  if (n === 'pierre') return P(S({ map:roc.d, normalMap:roc.n, roughness:.9 }), { head:'vec3 gB;', color:`{ vec3 b=pow(abs(normalize(vWn)),vec3(4.)); b/=b.x+b.y+b.z; gB=b; vec3 q=vWp*.85; diffuseColor.rgb=(texture2D(map,q.zy).rgb*b.x+texture2D(map,q.xz).rgb*b.y+texture2D(map,q.xy).rgb*b.z)*mix(.62,.95,vAux.y); float mo=smoothstep(.5,.68,fb(vWp.xz*2.4+vWp.y*1.3))*smoothstep(-.1,.7,vWn.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.085,.025)*(.6+fb(vWp.xz*40.)*1.3),mo*.8); diffuseColor.rgb*=mix(vec3(.55,.5,.42),vec3(1.),smoothstep(.1,.6,vAux.x)); }`,
    normal:`{ vec3 q=vWp*.85; vec3 n=normalize(vWn); vec3 a=texture2D(normalMap,q.zy).xyz*2.-1., b=texture2D(normalMap,q.xz).xyz*2.-1., c=texture2D(normalMap,q.xy).xyz*2.-1.; vec3 w=normalize(n*1.0+(vec3(0.,a.y,a.x)*gB.x+vec3(b.x,0.,b.y)*gB.y+vec3(c.x,c.y,0.)*gB.z)*.9); normal=normalize((viewMatrix*vec4(w,0.)).xyz); }` });
  if (['feuilles','feuilles_hetre','herbe','fougere'].includes(n)) return P(S({ map:atlas, normalMap:atlasN, normalScale:new THREE.Vector2(.7,-.7), roughness: n === 'feuilles' ? .72 : .8, side:THREE.DoubleSide, alphaTest:.42 }), { vent:VENT[n], direct:DIRFEU, color:`diffuseColor.a*=1.+max(0.,length(fwidth(vMapUv*2048.))*.12); diffuseColor.rgb*=mix(vec3(.8,.85,.75),vec3(1.2,1.1,.9),vAux.y)*mix(.35,1.,vAux.x)*${n === 'feuilles' ? '1.25' : n === 'fougere' ? '.8' : '.9'};`, normal:'normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(vWn),0.)).xyz),.65));' });
  if (n === 'ecorce' || n === 'ecorce_hetre' || n === 'rondin') return P(S({ map:bark.d, normalMap:bark.n, normalScale:new THREE.Vector2(1.5,-1.5), roughness:.92 }), { color:`{ float g=dot(diffuseColor.rgb,vec3(.35,.5,.15)); diffuseColor.rgb=mix(vec3(g),diffuseColor.rgb,.45)*${n === 'ecorce_hetre' ? 'vec3(1.25,1.22,1.15)' : 'vec3(1.02,.94,.86)'}*mix(.75,1.2,vAux.y); float mo=smoothstep(.45,.75,fb(vWp.xz*3.+vWp.y))*smoothstep(1.1,.1,vAux.x<.0?1.:(vWp.y-vPied))*step(.5,${n === 'ecorce' ? '1.' : '0.'}); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.075,.02),mo*.7); }`.replace('(vWp.y-vPied)', 'vMapUv.y*1.0') });
  if (n === 'planche' || n === 'bois_tonneau' || n === 'bout' || n === 'manche') return P(S({ map:n === 'bout' || n === 'manche' ? null : bois.d, normalMap:n === 'bout' || n === 'manche' ? null : bois.n, normalScale:new THREE.Vector2(1,-1), roughness:.82 }), { uniforms:u, head:head + (n === 'bout' ? 'varying vec2 vU;' : ''), color: ton.replace('mix(a0,a1,vAux.y)', 'mix(a0,a1,vAux.y)*1.25') + (n === 'bout' ? '{ float r=length(vU-.5); diffuseColor.rgb*=.75+.25*sin(r*120.+vn(vU*9.)*4.); diffuseColor.rgb*=smoothstep(.47,.40,r)*.6+.4; }' : '') });
  if (base === 'tricot' || base === 'pantalon' || base === 'beret' || n === 'couverture') return P(S({ normalMap:laine, normalScale:new THREE.Vector2(1.6,-1.6), roughness:1, side:n === 'couverture' ? 2 : 0 }), { uniforms:u, head, color:ton + 'diffuseColor.rgb*=.75+.5*fb(vWp.xy*9.+vWp.z*7.);' });
  if (n === 'tole') return P(S({ map:rouil, metalness:.55, roughness:.55, side:2 }), { uniforms:u, head, color:'{ float g=dot(diffuseColor.rgb,vec3(.33)); vec3 zn=mix(a0,a1,vAux.y)*(.75+.5*fb(vWp.xz*3.)); diffuseColor.rgb=mix(zn,vec3(.21,.095,.045)*(.5+g*2.),smoothstep(.48,.66,fb(vWp.xz*vec2(1.3,.8)+4.)+.12*vAux.y)*.85); }' });
  if (n === 'papier') return P(S({ map:carte, roughness:.9, side:2 }));
  const o = { fer:{ metalness:.7, roughness:.55 }, rouille:{ metalness:.3, roughness:.8 }, verre:{ roughness:.08, metalness:0 }, terre_cuite:{ roughness:.35 }, cuir:{ roughness:.55 }, peau:{ roughness:.55 }, oeil:{ roughness:.2 }, lampe:{ emissive:C('#ffab4a'), emissiveIntensity:.5, roughness:.2 } }[n] || { roughness:.9 };
  return P(S(o), { uniforms:u, head, color: ton + (n === 'oeil' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.02,.015),smoothstep(.3,.6,vAux.z));' : n === 'peau' ? 'diffuseColor.rgb*=mix(vec3(.7,.5,.42),vec3(1.05),.3+.7*fb(vWp.xy*14.+vWp.z*11.));' : n === 'fer' || n === 'rouille' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.08,.04),smoothstep(.5,.75,fb(vWp.xy*7.+vWp.z*5.))*.6);' : ''), end: n === 'braise' ? 'totalEmissiveRadiance+=vec3(6.,1.2,.12)*smoothstep(.5,.85,vn(vWp.xz*22.+uT*.3)*.7+fb(vWp.xz*60.)*.4)*step(.5,vAux.z);' : '' });
}
// ---------- scènes
const S = { fw:mk(true) }; if (RE_ON) S.re = mk(false); let P0;
function mk(fw) {
  const sc = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(), feu = new THREE.PointLight('#ff8a35', 1, 16, 1.8), lampe = new THREE.PointLight('#ffb050', 1, 7, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left:-27, right:27, top:27, bottom:-27, near:5, far:130 }); sun.shadow.bias = fw ? -.00035 : -.0004; sun.shadow.normalBias = fw ? .012 : .03; sun.shadow.radius = fw ? 1 : 2.2;
  feu.position.set(...plan.feu).y += .42; feu.position.z += .28; lampe.position.set(...plan.lampe).y += .08; if (!fw) { feu.castShadow = true; feu.shadow.mapSize.set(512, 512); feu.shadow.bias = -.004; feu.shadow.camera.near = .25; feu.shadow.radius = 3; }
  sc.add(sun, sun.target, hemi, feu, lampe); const mats = {}; const get = n => mats[n] ||= fw ? matFW(n) : matRE(n);
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(190, 48, 24), new THREE.ShaderMaterial({ side:1, depthWrite:false, uniforms:{ ...G, cz:{value:C('#fff')}, ho:{value:C('#fff')}, so:{value:C('#fff')}, nu:{value:0} },
    vertexShader:'varying vec3 d; void main(){d=normalize(position);vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 d; uniform vec3 cz,ho,so,uSun; uniform float nu,uT; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){ vec3 r=normalize(d); float y=max(r.y,0.); vec3 c=mix(ho,cz,pow(y,${fw ? '.62' : '.5'})); float m=dot(r,uSun); vec2 q=r.xz/(r.y+.18); float n=v(q*1.5+uT*.004)*.5+v(q*3.1)*.3+v(q*6.5)*.2;
 ${fw ? 'c=mix(c,mix(ho,so,.4),smoothstep(.56,.58,n)*.5*smoothstep(.02,.25,y)); c+=so*(smoothstep(.9965,.9972,m)*mix(1.1,.9,nu)+pow(max(m,0.),24.)*.28);' : 'c=mix(c,mix(ho,so,.25),smoothstep(.45,.8,n)*.6*(1.-nu*.6)); c+=so*(smoothstep(.9994,.9998,m)*mix(18.,1.6,nu)+pow(max(m,0.),60.)*.25*(1.-nu*.8));'}
 vec2 s=floor(r.xz/(r.y+.4)*170.); c+=nu*step(.9965,h(s))*(1.-smoothstep(.45,.62,n))*vec3(.8,.9,1.)*${fw ? '.7' : '.35'}; gl_FragColor=vec4(c,1.); }` })); ciel.frustumCulled = false; ciel.renderOrder = -1; sc.add(ciel);
  return { fw, sc, sun, hemi, feu, lampe, get, ciel, mats };
}
const deq = g => { for (const k in g.attributes) { const a = g.attributes[k]; const o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) o[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(o, a.itemSize)); } return g; };
function prep(mesh) { const g = deq(mesh.geometry); mesh.updateWorldMatrix(true, false); g.applyMatrix4(mesh.matrixWorld); const c = g.attributes.color; const a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); } g.setAttribute('aux', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('color'); return g; }
const OMB = new Set(['herbe','brindille']);
async function charger() {
  const L = new GLTFLoader(), parse = u => new Promise((r, j) => L.parse(buf(u), '', r, j)); const [camp, arb] = await Promise.all([parse(campB64), parse(arbresB64)]);
  const cl = []; camp.scene.traverse(o => o.isMesh && cl.push(o)); for (const o of cl) { const g = prep(o), n = o.material.name; if (/peau|oeil|cheveux/.test(n)) { const a = g.attributes.aux; for (let i = 0; i < a.count; i++) a.setX(i, .7 + .3 * a.getX(i)); } for (const s of Object.values(S)) { const m = new THREE.Mesh(g, s.get(n)); m.name = o.name; m.castShadow = !['papier','lampe','tole'].includes(n); m.receiveShadow = true; s.sc.add(m); } }
  const al = {}; arb.scene.traverse(o => { if (o.isMesh) al[o.name] = [prep(o), o.material.name]; });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  // l'herbe et les fougères poussent en touffes
  if (!RE_ON) for (const [k, n, lo, hi] of [['herbe1', 2, 0, 14], ['fougere1', 2, 5, 20], ['fougere2', 1, 5, 18]]) { const L = plan.inst[k]; for (const i of [...L]) { const R = Math.hypot(i[0], i[2]); if (R > lo && R < hi) for (let j = 1; j <= n; j++) { const a = i[3] * 5 + j * 2.4, d = (k[0] === 'h' ? .16 : .38) * j, x = i[0] + Math.cos(a) * d, z = i[2] + Math.sin(a) * d; L.push([x, haut(x, z), z, i[3] + j * 2, i[4] * (.9 - .22 * j), i[5]]); } } }
  for (const [k, list] of Object.entries(plan.inst)) {
    const petit = /herbe|brindille|bloc|fougere/.test(k), loin = /^(loin|fond)/.test(k), ns = 6, sect = Array.from({ length:ns }, () => []); for (const i of list) sect[Math.floor((Math.atan2(i[2], i[0]) / 6.2832 + .5) * ns) % ns].push(i);
    for (const s of Object.values(S)) { const suf = s.fw ? '_fw' : '_re'; for (const nm of [k + suf + '_tronc', k + suf + '_feuilles', k + suf, k]) { const a = al[nm]; if (!a) continue;
      for (const l of sect) { if (!l.length) continue; const im = new THREE.InstancedMesh(a[0], s.get(k === 'brindille' ? 'ecorce' : a[1]), l.length); l.forEach((i, j) => { e.set(i[5], i[3], i[5] * .7); q.setFromEuler(e); M.compose(new THREE.Vector3(i[0], i[1], i[2]), q, new THREE.Vector3(i[4], i[4] * (k.startsWith('bloc') ? .8 : 1), i[4])); im.setMatrixAt(j, M); }); im.computeBoundingSphere(); im.castShadow = !OMB.has(k.replace(/\d/, '')) ; im.receiveShadow = !loin || s.fw; im.name = nm; s.sc.add(im); } } }
  }
  feux(); fumees(); if (!RE_ON) ambiance(S.fw, haut, plan, (x, z) => { const A = -32 * Math.PI / 180, c = Math.cos(A), s = Math.sin(A), u = x + 6.6, v = -z - 4.2; return [c * u + s * v, -s * u + c * v]; }); if (!RE_ON) hommes = new Hommes(S.fw, haut, matFW, plan, !!Jeu);
}
let hommes = null;
// ---------- feu et fumée
function feux() { const g = new THREE.PlaneGeometry(1.0, 1.05); g.translate(0, .5, 0);
  for (const s of Object.values(S)) { const m = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:2, blending:s.fw ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms:G, vertexShader:'varying vec2 u; void main(){u=uv; vec4 w=modelMatrix*vec4(0.,0.,0.,1.); vec3 r=normalize(cross(vec3(0,1,0),cameraPosition-w.xyz)); gl_Position=projectionMatrix*viewMatrix*vec4(w.xyz+r*position.x*length(modelMatrix[0].xyz)+vec3(0,1,0)*position.y*length(modelMatrix[1].xyz),1.);}',
    fragmentShader:`varying vec2 u; uniform float uT; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){ float x=(u.x-.5)*2., y=u.y; float n=v(vec2(x*2.6,y*2.4-uT*2.1))*.6+v(vec2(x*6.,y*5.-uT*3.6))*.4; x+=(n-.5)*.7*y; float f=(1.-abs(x)*1.35)-y*1.05+(n-.5)*.9*smoothstep(0.,.5,y); f*=smoothstep(0.,.07,y);
 ${s.fw ? 'float a=step(.12,f); vec3 c=mix(vec3(.95,.23,.06),vec3(1.,.55,.12),step(.32,f)); c=mix(c,vec3(1.,.9,.5),step(.56,f)); gl_FragColor=vec4(c*1.25,a);' : 'float a=smoothstep(.05,.75,f); vec3 c=mix(vec3(1.1,.13,.01),vec3(3.6,1.35,.22),a)*a*1.5; gl_FragColor=vec4(c,1.);'} }` });
    for (const [x, z, k] of [[-.12, .22, .75], [.18, .28, .6], [.02, -.2, .8], [-.3, -.05, .55], [.3, 0, .6]]) { const f = new THREE.Mesh(g, m); f.position.set(plan.feu[0] + x, plan.feu[1] - .14, plan.feu[2] + z); f.scale.set(k, k * .72, 1); f.y0 = k * .72; (s.flammes ||= []).push(f); s.sc.add(f); } } }
const AMP = { value:1 }; // ampleur de la fumée du feu, réglée par la journée jouable
function fumees() { for (const s of Object.values(S)) for (const [o, n, l, r] of [[plan.tuyau, 34, 6.5, .75], [[plan.feu[0], plan.feu[1] + .35, plan.feu[2]], 9, 1.7, .34]]) {
  const g = new THREE.InstancedBufferGeometry(); g.index = new THREE.PlaneGeometry(1, 1).index; g.attributes.position = new THREE.PlaneGeometry(1, 1).attributes.position; g.instanceCount = n; g.setAttribute('k', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length:n }, (_, i) => i / n)), 1));
  const m = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ ...G, o:{value:new THREE.Vector3(...o)}, c:s.fum ||= {value:C('#fff')}, am:n === 9 ? AMP : { value:1 } }, vertexShader:`attribute float k; uniform float uT,am; uniform vec3 o; varying vec2 q; varying float a,kk; void main(){ q=position.xy*2.; float f=fract(k+uT*.045*${(6.5 / l).toFixed(2)}); kk=k; vec3 w=o+am*vec3(.55*f*f*${l.toFixed(1)}*.5+sin(uT*.6+k*40.)*.12*f, f*${l.toFixed(1)}, .1*sin(uT*.5+k*20.)*f); float s=${r.toFixed(2)}*(.35+f*2.)*mix(1.,am,.62); a=smoothstep(0.,.12,f)*pow(1.-f,1.4); gl_Position=projectionMatrix*(viewMatrix*vec4(w,1.)+vec4(position.xy*s,0.,0.)); }`,
    fragmentShader:`varying vec2 q; varying float a,kk; uniform vec3 c; uniform float uT; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);} void main(){ float d=length(q); float n=v(q*1.8+kk*31.+uT*.2)*.6+v(q*4.+kk*17.)*.4; float m=${s.fw ? 'smoothstep(.02,.07,1.-d-n*.45)*.34' : 'smoothstep(0.,1.,1.-d)*smoothstep(.15,.8,n)*.42'}; gl_FragColor=vec4(c,m*a); }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 5; s.sc.add(me); } }
// ---------- heure
const pm = new THREE.PMREMGenerator(rd); let heure = 'soir', FEU = {}, ray = {}, exp = 1;
const mel = (p, q, k) => { const o = {}; for (const n in p) o[n] = Array.isArray(p[n]) ? p[n].map((c, i) => C(c).lerp(C(q[n][i]), k)) : typeof p[n] === 'number' ? p[n] + (q[n] - p[n]) * k : C(p[n]).lerp(C(q[n]), k); return o; };
// vers, k : glisse la palette vers une autre heure sans bouger le soleil (la grande carte d'ombre reste valable)
function regler(h, vers, k = 0) {
  heure = h; const H = vers ? { ...HEURES[h], fw:mel(HEURES[h].fw, HEURES[vers].fw, k) } : HEURES[h], e = H.el * Math.PI / 180, a = plan.soleil; G.uSun.value.set(a[0] * Math.cos(e), Math.sin(e), a[1] * Math.cos(e)).normalize(); const nu = h === 'nuit' ? 1 : 0;
  for (const [k, s] of Object.entries(S)) { const p = H[k]; s.sun.color.set(p.sun); s.sun.intensity = p.sunI * (s.fw ? 1 : 1); s.sun.position.copy(G.uSun.value).multiplyScalar(70); s.hemi.color.set(p.sky); s.hemi.groundColor.set(p.gnd); s.hemi.intensity = p.amb * (s.fw ? 1.35 : 1.2); FEU[k] = [p.feu, p.lampe]; ray[k] = p.ray; s.ciel.material.uniforms.nu.value = nu; s.ciel.material.uniforms.cz.value.set(p.cz); s.ciel.material.uniforms.ho.value.set(s.fw ? p.f[3] : p.ho); s.ciel.material.uniforms.so.value.set(s.fw ? p.fs : p.sun); s.fum.value.set(s.fw ? p.f[2] : p.sky).multiplyScalar(s.fw ? 1.05 : nu ? .12 : .75); if (s.mats.lampe) s.mats.lampe.emissiveIntensity = p.lampe ? (s.fw ? 1.2 : 5) : .15; }
  const f = H.fw; ['f1','f2','f3','f4'].forEach((k, i) => FW[k].value.set(f.f[i])); FW.fSun.value.set(f.fs); const r = H.re; RE.rFog.value.set(r.fog); RE.rSun.value.set(r.fsun); RE.rD.value.set(r.d, .10); exp = r.exp;
  if (RE_ON) {
  // éclairage d'ambiance réaliste : un petit ciel de sous-bois passé en PMREM
  const es = new THREE.Scene(); const em = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side:1, uniforms:{ z:{value:C(r.cz)}, o:{value:C(r.ho)}, g:{value:C(r.gnd)}, s:G.uSun, c:{value:C(r.sun)} }, vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:'varying vec3 d;uniform vec3 z,o,g,s,c;void main(){vec3 r=normalize(d);float t=smoothstep(.25,.75,r.y);vec3 k=mix(g*.35+o*.05,mix(o,z,.5),t);k+=c*pow(max(dot(r,s),0.),12.)*.8;gl_FragColor=vec4(k,1.);}' })); es.add(em); S.re.sc.environment?.dispose(); S.re.sc.environment = pm.fromScene(es, .02).texture; S.re.sc.environmentIntensity = r.amb * .85; }
  if (!vers) { rd.shadowMap.needsUpdate = true; sale = { fw:1, re:1 }; } btn('gh', h);
}
let sale = { fw:1, re:1 };
// ---------- vues et déplacement
const VUES = { 'La table':[[.55,1.55,4.55],[-.05,1.35,-4]], 'La cuisine':[[.9,1.6,1.7],[4.2,1.0,-1.6]], "L'abri":[[-3.0,1.6,.2],[-7.2,1.35,-4.6]], 'La forêt':[[-2.2,1.6,8.6],[-9,2.6,-1]] };
const haut = (x, z) => { const { n, ext } = plan.h, g = v => Math.max(0, Math.min(n - 1.001, (v + ext) / (2 * ext) * (n - 1))), i = g(x), j = g(-z), a = i | 0, b = j | 0, u = i - a, v = j - b, H = plan.hg; return (H[b * n + a] * (1 - u) + H[b * n + a + 1] * u) * (1 - v) + (H[b * n + n + a] * (1 - u) + H[b * n + n + a + 1] * u) * v; };
plan.hg = Float32Array.from(new Int16Array(buf(',' + plan.h.mm)), v => v / 1000);
let yaw = 0, pit = 0; const pos = new THREE.Vector3(), key = {}, vel = new THREE.Vector3();
// portrait : la caméra se tient devant un homme et le suit ; glisser tourne autour, avancer en sort
let suivi = null, rang = -1; const NOMS = ['Inconnu', 'Marcel', 'Boby', 'Robert', 'Leon', 'Susz', 'Weygand'], TETE = new THREE.Vector3(), CP = new THREE.Vector3();
function portrait(n) { rang = n ? NOMS.indexOf(n) : (rang + 1) % NOMS.length; suivi = { h:hommes.h[NOMS[rang]], a:rang ? (rang % 2 ? -.5 : .5) : .34, neuf:true }; suivi.h.fixe = !rang; $('modele').hidden = !!rang; cam.fov = W < H ? 40 : 30; cam.updateProjectionMatrix(); btn('gv', 'visages'); $('gv').lastChild.textContent = 'Visage suivant'; }
function libre() { if (!suivi) return; pos.set(CP.x, 0, CP.z); suivi.h.fixe = false; $('modele').hidden = true; suivi = null; cam.fov = suivi ? (W < H ? 40 : 30) : W < H ? 75 : 55; cam.updateProjectionMatrix(); $('gv').lastChild.textContent = 'Les visages'; btn('gv', ''); }
function cadre(dt) { const h = suivi.h; h.os[4].getWorldPosition(TETE); TETE.y += .085; const a = h.g.rotation.y + suivi.a, v = new THREE.Vector3(TETE.x + Math.sin(a) * 1.5, TETE.y + .04, TETE.z + Math.cos(a) * 1.5); if (suivi.neuf) { CP.copy(v); suivi.neuf = false; } else CP.lerp(v, 1 - Math.exp(-dt * 8)); cam.position.copy(CP); const d = TETE.clone().sub(CP).normalize(); yaw = Math.atan2(-d.x, -d.z); pit = Math.asin(d.y); }
function vue(n) { if (jeu) return; libre();  const [p, t] = VUES[n]; pos.set(p[0], 0, p[2]); const h = haut(p[0], p[2]) + p[1], d = new THREE.Vector3(t[0] - p[0], t[1] - h , t[2] - p[2]).normalize(); yaw = Math.atan2(-d.x, -d.z); pit = Math.asin(d.y); vel.set(0, 0, 0); btn('gv', n); oeil = p[1]; }
let oeil = 1.6;
const btn = (g, v) => { for (const b of $(g).children) b.setAttribute('aria-pressed', b.dataset.v === v); };
const add = (g, v, t, f) => { const b = document.createElement('button'); b.textContent = t; b.dataset.v = v; b.onclick = f; $(g).append(b); };
let style = RE_ON ? 'comp' : 'fw', cut = .5;
function mode(s) { style = s; btn('gs', s); const c = s === 'comp'; $('coupe').style.display = $('etg').style.display = $('etd').style.display = c ? 'block' : 'none'; $('info').style.top = c ? '56px' : '16px'; }
[['fw','Façon Firewatch'],['comp','Comparer'],['re','Réaliste']].forEach(([v, t]) => add('gs', v, t, () => mode(v)));
[['matin','Matin'],['soir','Soir'],['nuit','Nuit']].forEach(([v, t]) => add('gh', v, t, () => regler(v))); Object.keys(VUES).forEach(v => add('gv', v, v, () => vue(v))); if (!RE_ON) $('modele').firstChild.src = uModele; if (!RE_ON) add('gv', 'visages', 'Les visages', () => portrait());
$('bp').onclick = () => { const o = $('photo').style.display !== 'block'; $('photo').style.display = o ? 'block' : 'none'; $('bp').setAttribute('aria-pressed', o); };
const place = () => { $('coupe').style.left = cut * 100 + '%'; }; place();
$('coupe').onpointerdown = e => $('coupe').setPointerCapture(e.pointerId); $('coupe').onpointermove = e => { if (e.buttons) { cut = Math.min(.98, Math.max(.02, e.clientX / innerWidth)); place(); } };
canvas.onpointerdown = e => canvas.setPointerCapture(e.pointerId); canvas.onpointermove = e => { if (e.buttons && suivi) suivi.a -= e.movementX * .006; else if (e.buttons) { yaw += e.movementX * .0032; pit = Math.max(-1.2, Math.min(1.2, pit + e.movementY * .0032)); } };
onkeydown = e => { key[e.code] = 1; if (/Arrow/.test(e.code)) e.preventDefault(); }; onkeyup = e => { key[e.code] = 0; }; onblur = () => { for (const k in key) key[k] = 0; };
// ---------- rendu
const post = new Post(rd); let W = 0, H = 0, fin = 1.5, auto = true;
function taille() { const r = Math.min(devicePixelRatio, fin) * (+Q.get('q') || 1); W = innerWidth; H = innerHeight; rd.setPixelRatio(r); rd.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 75 : jeu ? 50 : 55; cam.updateProjectionMatrix(); post.taille(rd.domElement.width, rd.domElement.height); } addEventListener('resize', taille);
const tri = {};
function dessine(t) {
  G.uT.value = t; if (jeu) jeu.camera(cam); else { if (suivi) cadre(t - (suivi.t ?? t)), suivi.t = t; else cam.position.set(pos.x, haut(pos.x, pos.z) + oeil, pos.z); cam.rotation.set(pit, yaw, 0, 'YXZ'); } cam.updateMatrixWorld();
  if (hommes) hommes.maj(rd, t, jeu ? jeu.moi : suivi ? CP : pos, G.uSun.value, cam); const l = style === 'comp' ? [['fw', 0, cut], ['re', cut, 1]] : [[style, 0, 1]];
  for (const [k, a, b] of l) { const s = S[k], fl = .86 + .1 * Math.sin(t * 9.1) + .06 * Math.sin(t * 23.7); s.feu.intensity = FEU[k][0] * fl * (s.feuK ?? 1); s.lampe.intensity = FEU[k][1]; if (s.etincelles) s.etincelles.material.uniforms.k.value = s.feuK ?? 1; rd.shadowMap.needsUpdate = !!sale[k]; sale[k] = 0; rd.info.reset(); post.rendre(s, cam, a, b, { ray:ray[k], exp, nuit:heure === 'nuit' ? 1 : 0, sun:G.uSun.value }); tri[k] = [rd.info.render.triangles, rd.info.render.calls]; }
}
let lent = 0, moy = [];
function compteur() { if (document.hidden) return; moy.push(fps); if (moy.length > 20) moy.shift(); const m = [...moy].sort((a, b) => a - b)[moy.length >> 1];
  $('ips').textContent = Math.round(m); $('def').textContent = `images par seconde, en ${rd.domElement.width} × ${rd.domElement.height}${fin < 1.5 && devicePixelRatio > fin ? ' (définition baissée pour rester fluide)' : ''}`;
  lent = auto && m < 45 && moy.length > 5 ? lent + 1 : 0; if (lent > 4 && fin > .75) { fin = fin > 1 ? 1 : .75; lent = 0; moy = []; taille(); } }
let jeu = null, t0 = 0, fps = 0, ac = 0, nf = 0;
function pas(ms) { const t = ms / 1000, dt = Math.min(.05, t - t0); ac += t - t0; t0 = t; if (++nf >= 30) { fps = nf / ac; ac = nf = 0; if (RE_ON) $('info').textContent = `${fps.toFixed(0)} images/s. Glisser pour regarder, ZQSD ou flèches pour marcher.`; else compteur(); }
  if (jeu) { jeu.pas(dt, t); dessine(t); requestAnimationFrame(pas); return; }
  const f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0), d = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0), v = key.ShiftLeft ? 4.5 : 2.2; if (f || d) libre(); const s = Math.sin(yaw), c = Math.cos(yaw); vel.lerp(new THREE.Vector3((-s * f + c * d) * v, 0, (-c * f - s * d) * v), 1 - Math.exp(-dt * 9)); const p = pos.clone().addScaledVector(vel, dt); if (Math.hypot(p.x, p.z) < 24) pos.copy(p); dessine(t); requestAnimationFrame(pas); }
(async () => { try { await charger(); await Promise.all(imgs); if (hommes) await hommes.pret; if (Jeu) { jeu = new Jeu({ S:S.fw, cam, hommes, plan, haut, regler, canvas, AMP, Gsh:G, prep, buf, Q, rd, AIR }); await jeu.pret; } taille(); vue(Q.get('vue') || 'La table'); mode(Q.get('style') || (RE_ON ? 'comp' : 'fw')); regler(Q.get('heure') || (jeu ? 'matin' : RE_ON ? 'soir' : 'matin')); $('info').textContent = 'Glisser pour regarder, ZQSD ou flèches pour marcher.'; dessine(1); $('att').remove(); if (!STILL) requestAnimationFrame(t => { t0 = t / 1000; pas(t); }); window.__b = { vue, regler, mode, dessine, tri, S, pos, taille, hommes, cam, portrait, jeu, set:(y, p) => { yaw = y; pit = p; }, pret:true }; } catch (e) { $('att').textContent = 'Le navigateur n’a pas pu lancer la 3D : ' + e.message; console.error(e); } })();
