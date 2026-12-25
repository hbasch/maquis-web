// Traces de pas : chaque pas est dessiné dans une image du sol vue de dessus, que la neige lit pour se creuser. Elles restent toute la journée.
import * as THREE from 'three';
export const PROF = .125; // de combien un pied s'enfonce dans la neige fraîche
const L = 26, P = 38, ZC = 6, N = 2048, M = 2994, dans = (x, z) => Math.abs(x) < L / 2 && Math.abs(z - ZC) < P / 2;   // 26 m sur 38, du camp au bas du sentier, 1,3 cm par point
const rt = new THREE.WebGLRenderTarget(N, M, { depthBuffer:false, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter, format:THREE.RGFormat }), cam = new THREE.OrthographicCamera(-L / 2, L / 2, P / 2, -P / 2, -1, 1), sc = new THREE.Scene(), file = [];
// rouge : le creux (semelle et talon) ; vert : le bourrelet de neige poussée autour
const m = new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.MaxEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, uniforms:{ f:{ value:1 }, g:{ value:0 }, l:{ value:0 } }, vertexShader:'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`varying vec2 v; uniform float f,g,l; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2))+g)*43758.5);} float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
  void main(){ vec2 p=v*vec2(.115,.215); p+=(n(v*6.)-.5)*.012; float s=length((p-vec2(0.,.045))/vec2(.052,.098)), t=length((p+vec2(0.,.095))/vec2(.040,.050)), d=min(s,t);
  if(l>.5){ p=v*vec2(.21,.43)+(n(v*9.)-.5)*.014; d=min(min(length((p-vec2(.068,.205))/vec2(.040,.082)),length((p-vec2(-.062,.235))/vec2(.040,.082))),min(length((p-vec2(.020,-.095))/vec2(.031,.045)),length((p-vec2(-.020,-.270))/vec2(.031,.045)))); } // un bond : les deux pattes avant l'une derrière l'autre, les deux longues pattes arrière devant
  gl_FragColor=vec4((1.-smoothstep(.72,1.12,d))*(.82+.18*n(v*9.))*f,smoothstep(1.02,1.22,d)*(1.-smoothstep(1.25,1.75,d))*(.4+.6*n(v*5.))*f,0.,1.); }` });
const q = new THREE.Mesh(new THREE.PlaneGeometry(.23, .43), m); q.frustumCulled = false; sc.add(q); let vide = true;
/** Un pas en (x, z), tourné de ry ; cote : -1 ou 1 ; f : de 0 (neige tassée) à 1 (neige fraîche). */
export const trace = (x, z, ry, cote, f) => { if (dans(x, z)) file.push([x + Math.cos(ry) * cote * .095, z - Math.sin(ry) * cote * .095, ry + cote * .12, f]); };
/** Un bond de lièvre : quatre pattes d'un coup, 80 cm de long. */
export const bond = (x, z, ry, f) => { if (dans(x, z)) file.push([x, z, ry, f, 1]); };
export const effaceTraces = () => { file.length = 0; vide = true; };   // on a changé de lieu
export function dessineTraces(rd) { if (!file.length && !vide) return; const a = rd.getRenderTarget(); rd.setRenderTarget(rt); if (vide) { rd.setClearColor(0, 1); rd.clear(); vide = false; }
  for (const [x, z, r, f, l = 0] of file.splice(0)) { m.uniforms.l.value = l; q.scale.set(l ? 2.3 : 1 + .16 * f, l ? 2.5 : 1 + .10 * f, 1); q.position.set(x, ZC - z, 0); q.rotation.z = r + Math.PI; m.uniforms.f.value = f; m.uniforms.g.value = (x * 7 + z * 3) % 5; rd.render(sc, cam); } rd.setRenderTarget(a); }
export const TRACES = { uTr:{ value:rt.texture } };
const f1 = v => v.toFixed(1), f5 = v => v.toFixed(5), T = (q, l = 0) => `textureLod(uTr,vec2((${q}).x/${f1(L)},(${f1(ZC)}-(${q}).y)/${f1(P)})+.5,${f1(l)})`;
/** Avant de lire la neige : on suit le regard jusqu'au fond des pas (douze centimètres dans la neige fraîche), et p va où il touche. Ce ne sont pas des taches sur une nappe : le bord cache le fond, le soleil n'y descend pas.
 *  gTr : le creux (0 à 1), la pente en x et en z, la part du soleil. Le premier regard, dans une image réduite, dit s'il y a un pas tout près ; sinon rien d'autre n'est lu. */
export const CREUSE = `gTr=vec4(0.,0.,0.,1.); { float dT=distance(vWp,cameraPosition); if(dT<20.&&abs(p.x)<${f1(L / 2 - .2)}&&abs(p.y-${f1(ZC)})<${f1(P / 2 - .2)}){ vec4 la=${T('p', 4)}; if(la.r+la.g>.002){
 vec3 V=vWp-cameraPosition; vec2 s=V.xz/max(-V.y,.32*dT)*${f1(PROF * 1000)}e-3; float a=${T('p')}.r, t=0.; for(int i=1;i<9;i++){ float k=float(i)*.125, c=${T('p+s*k')}.r; if(k>=c){ float d0=max(0.,a-k+.125), d1=k-c; float k0=k-.125,k1=k; t=k0+.125*d0/max(1e-4,d0+d1); for(int j=0;j<2;j++){ float h=${T('p+s*t')}.r; if(t>=h){ k1=t; d1=t-h; } else { k0=t; d0=h-t; } t=k0+(k1-k0)*d0/max(1e-4,d0+d1); } break; } a=c; t=k; } p+=s*t*smoothstep(20.,11.,dT);
 vec2 e=vec2(${f5(L / N)},0.), k=vec2(-${f1(PROF * 1000)}e-3,.020), o=${T('p')}.rg; gTr.x=o.r; gTr.y=dot(${T('p+e.xy')}.rg-${T('p-e.xy')}.rg,k)/${f5(2 * L / N)}; gTr.z=dot(${T('p+e.yx')}.rg-${T('p-e.yx')}.rg,k)/${f5(2 * L / N)};
 if(o.r>.03){ vec2 w=uSun.xz/max(uSun.y,.10)*o.r*${f1(PROF * 1000)}e-3; float m=0.; for(int i=1;i<5;i++){ float q=float(i)*.25-.08; m=max(m,o.r*(1.-q)-${T('p+w*q')}.r); } gTr.w=1.-smoothstep(.03,.16,m); } } } }`;
/** Après : la pente des bords et la neige tassée du fond. */
export const lire = `if(gTr.x+abs(gTr.y)+abs(gTr.z)>.002){ float pr=1.-smoothstep(.010,.030,fwidth(vWp.x)+fwidth(vWp.z)); gT.xy+=vec2(-gTr.y,gTr.z)*(.35+.65*pr); diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.78,.86),gTr.x); }`;
/** Et dans la lumière : ni soleil (gTr.w, matieres.js) ni grand ciel au fond d'un trou ; une flamme, basse, n'y touche presque que les bords. */
export const FOND = ' reflectedLight.indirectDiffuse*=1.-.42*gTr.x;', PASCREUX = '1. - .8 * smoothstep( .2, .8, gTr.x )';
