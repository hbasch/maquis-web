// Traces de pas : chaque pas est dessiné dans une image du sol vue de dessus, que la neige lit pour se creuser. Elles restent toute la journée.
import * as THREE from 'three';
const L = 26, P = 38, ZC = 6, N = 2048, M = 2994, dans = (x, z) => Math.abs(x) < L / 2 && Math.abs(z - ZC) < P / 2;   // 26 m sur 38, du camp au bas du sentier, 1,3 cm par point
const rt = new THREE.WebGLRenderTarget(N, M, { depthBuffer:false, generateMipmaps:false, format:THREE.RGFormat }), cam = new THREE.OrthographicCamera(-L / 2, L / 2, P / 2, -P / 2, -1, 1), sc = new THREE.Scene(), file = [];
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
  for (const [x, z, r, f, l = 0] of file.splice(0)) { m.uniforms.l.value = l; q.scale.set(l ? 2.3 : 1, l ? 2.5 : 1, 1); q.position.set(x, ZC - z, 0); q.rotation.z = r + Math.PI; m.uniforms.f.value = f; m.uniforms.g.value = (x * 7 + z * 3) % 5; rd.render(sc, cam); } rd.setRenderTarget(a); }
export const TRACES = { uTr:{ value:rt.texture } };
export const lire = `{ vec2 u=vec2(vWp.x/${L.toFixed(1)},(${ZC.toFixed(1)}-vWp.z)/${P.toFixed(1)})+.5, e=vec2(1./${N.toFixed(1)},1./${M.toFixed(1)}); float pr=1.-smoothstep(.010,.030,fwidth(vWp.x)+fwidth(vWp.z)); vec2 o=textureLod(uTr,u,0.).rg*step(abs(u.x-.5),.499)*step(abs(u.y-.5),.499);
 if(o.r+o.g>.004){ vec2 k=vec2(-.055,.020); float gx=dot(textureLod(uTr,u+vec2(e.x,0.),0.).rg-textureLod(uTr,u-vec2(e.x,0.),0.).rg,k)/${(2 * L / N).toFixed(5)}, gz=-dot(textureLod(uTr,u+vec2(0.,e.y),0.).rg-textureLod(uTr,u-vec2(0.,e.y),0.).rg,k)/${(2 * L / N).toFixed(5)}; gT.xy+=vec2(-gx,gz)*(.35+.65*pr); diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.66,.76),o.r); } }`;
