// Traces de pas : chaque pas est dessiné dans une image du sol vue de dessus, que la neige lit pour se creuser. Elles restent toute la journée.
import * as THREE from 'three';
export const PROF = .125; // de combien un pied s'enfonce dans la neige fraîche
const L = 26, P = 38, N = 2048, M = 2994, ICI = new THREE.Vector2(0, 6), dans = (x, z) => Math.abs(x - ICI.x) < L / 2 && Math.abs(z - ICI.y) < P / 2;   // 26 m sur 38, 1,3 cm par point ; ICI, le milieu : du camp au bas du sentier, ou de la route à la côte
const rt = new THREE.WebGLRenderTarget(N, M, { depthBuffer:false, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter, format:THREE.RGFormat }), cam = new THREE.OrthographicCamera(-L / 2, L / 2, P / 2, -P / 2, -1, 1), sc = new THREE.Scene(), file = [];
// rouge : la distance au bord du pas (semelle et talon), dont le sol tire la profondeur ; vert : le bourrelet de neige poussée autour.
// Une distance se lit juste entre deux points de l'image, une pente raide non : le bord d'un pas y prenait des dents de scie. Là où deux pas se touchent, le plus profond l'emporte.
const BORD = [1.45, 1.14, .68], BAS = (BORD[0] - BORD[1]) / (BORD[0] - BORD[2]);   // là où l'image commence, le haut du bord, le bas du bord
const m = new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.MaxEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, uniforms:{ f:{ value:1 }, g:{ value:0 }, l:{ value:0 }, w:{ value:0 } }, vertexShader:'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`varying vec2 v; uniform float f,g,l,w; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2))+g)*43758.5);} float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y);}
  void main(){ vec2 p=v*vec2(.115,.215); p+=(n(v*6.)-.5)*.012; float s=length((p-vec2(0.,.045))/vec2(.052,.098)), t=length((p+vec2(0.,.095))/vec2(.040,.050)), d=min(s,t);
  if(l>1.5){ p=v*vec2(.085,w); p.x+=(n(vec2(3.,p.y*7.))-.5)*.010; d=.42+length(vec2(p.x,max(0.,abs(p.y)-w+.08)))*16.; } // un patin du traîneau : trois centimètres de fond tassé, des bords qui s'éboulent sur trois de chaque côté
  else if(l>.5){ p=v*vec2(.21,.43)+(n(v*9.)-.5)*.014; d=min(min(length((p-vec2(.068,.205))/vec2(.040,.082)),length((p-vec2(-.062,.235))/vec2(.040,.082))),min(length((p-vec2(.020,-.095))/vec2(.031,.045)),length((p-vec2(-.020,-.270))/vec2(.031,.045)))); } // un bond : les deux pattes avant l'une derrière l'autre, les deux longues pattes arrière devant
  float y=(.82+.18*n(v*9.))*f; gl_FragColor=vec4(min((${BORD[0]}-d)/${(BORD[0] - BORD[2]).toFixed(3)},mix(${BAS.toFixed(4)},1.,.5-sin(asin(1.-2.*y)/3.))),smoothstep(1.02,1.22,d)*(1.-smoothstep(1.25,1.75,d))*(.4+.6*n(v*5.))*f,0.,1.); }` });
// Une branche de sapin qu'on traîne : elle comble les pas et les sillons (la distance au bord baisse : le creux rétrécit, puis disparaît), et laisse des stries fines dans le sens de la marche.
const mb = new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.ReverseSubtractEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, uniforms:{ f:{ value:1 } }, vertexShader:m.vertexShader, fragmentShader:'varying vec2 v; uniform float f; void main(){ gl_FragColor=vec4(vec2(.34*f*smoothstep(1.,.62,abs(v.x))*smoothstep(1.,.30,abs(v.y))),0.,1.); }' });
const ms = new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.MaxEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, uniforms:{ f:{ value:1 }, g:{ value:0 } }, vertexShader:m.vertexShader, fragmentShader:`varying vec2 v; uniform float f,g; float h(float p){return fract(sin(p*12.9)*43758.5);} float n(float p){float i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(h(i),h(i+1.),q);}
  void main(){ float x=v.x+.03*sin(v.y*3.+g), s=smoothstep(.52,.86,n(x*11.+4.))*.65+smoothstep(.60,.90,n(x*23.+9.))*.35; gl_FragColor=vec4(0.,.34*f*s*smoothstep(1.,.72,abs(v.x))*smoothstep(1.,.55,abs(v.y)),0.,1.); }` });
const q = new THREE.Mesh(new THREE.PlaneGeometry(.23, .43), m); q.frustumCulled = false; sc.add(q); let vide = true;
/** Un pas en (x, z), tourné de ry ; cote : -1 ou 1 ; f : de 0 (neige tassée) à 1 (neige fraîche). */
export const trace = (x, z, ry, cote, f) => { if (dans(x, z)) file.push([x + Math.cos(ry) * cote * .095, z - Math.sin(ry) * cote * .095, ry + cote * .12, f]); };
/** Un bond de lièvre : quatre pattes d'un coup, 80 cm de long. */
export const bond = (x, z, ry, f) => { if (dans(x, z)) file.push([x, z, ry, f, 1]); };
/** Un patin de longueur 2w posé en (x, z), tourné de ry. */
export const patin = (x, z, ry, f, w) => { if (dans(x, z)) file.push([x, z, ry, f, 2, w]); };
/** Un coup de balai, la branche passant en (x, z) dans la direction ry ; f : à quel point elle appuie. */
export const balai = (x, z, ry, f = 1) => { if (dans(x, z)) file.push([x, z, ry, f, 3]); };
export const effaceTraces = (x = 0, z = 6) => { file.length = 0; vide = true; ICI.set(x, z); };   // on a changé de lieu
export function dessineTraces(rd) { if (!file.length && !vide) return; const a = rd.getRenderTarget(), t = rt.texture; rd.setRenderTarget(rt); if (vide) { rd.setClearColor(0, 1); rd.clear(); vide = false; }
  const l0 = file.splice(0); l0.forEach(([x, z, r, f, l = 0, w = 0], i) => { t.generateMipmaps = i === l0.length - 1; /* les images réduites, une seule fois, après le dernier pas */ if (l === 3) { q.position.set(x - ICI.x, ICI.y - z, 0); q.rotation.z = r + Math.PI; mb.uniforms.f.value = ms.uniforms.f.value = f; ms.uniforms.g.value = (x + z) * 4; q.scale.set(1.30 / .23, .56 / .43, 1); const g = t.generateMipmaps; t.generateMipmaps = false; q.material = mb; rd.render(sc, cam); t.generateMipmaps = g; q.material = ms; rd.render(sc, cam); q.material = m; return; }
    m.uniforms.l.value = l; m.uniforms.w.value = w; q.scale.set(l > 1 ? .17 / .23 : l ? 2.3 : 1 + .16 * f, l > 1 ? 2 * w / .43 : l ? 2.5 : 1 + .10 * f, 1); q.position.set(x - ICI.x, ICI.y - z, 0); q.rotation.z = r + Math.PI; m.uniforms.f.value = f; m.uniforms.g.value = (x * 7 + z * 3) % 5; rd.render(sc, cam); }); t.generateMipmaps = true; rd.setRenderTarget(a); }
export const TRACES = { uTr:{ value:rt.texture }, uIci:{ value:ICI } };
const f1 = v => v.toFixed(1), f5 = v => v.toFixed(5), T = (q, l = 'lv') => `textureLod(uTr,vec2(((${q}).x-uIci.x)/${f1(L)},(uIci.y-(${q}).y)/${f1(P)})+.5,${typeof l === 'number' ? f1(l) : l})`, H = q => `smoothstep(${f5(BAS)},1.,${T(q)}.r)`, CM = f5(PROF);
/** Avant de lire la neige : on suit le regard jusqu'au fond des pas (douze centimètres dans la neige fraîche), et p va où il touche. Ce ne sont pas des taches sur une nappe : le bord cache le fond, le soleil n'y descend pas.
 *  gTr : le creux (0 à 1), la pente en x et en z, la part du soleil. Le premier regard, dans une image réduite, dit s'il y a un pas tout près ; sinon rien d'autre n'est lu.
 *  Là où l'on a piétiné, les crêtes trop minces entre deux pas s'écroulent : l'image y est lue plus douce (lv). */
export const CREUSE = `gTr=vec4(0.,0.,0.,1.); { float dT=distance(vWp,cameraPosition); if(dT<20.&&abs(p.x-uIci.x)<${f1(L / 2 - .2)}&&abs(p.y-uIci.y)<${f1(P / 2 - .2)}){ vec4 la=${T('p', 4)}; if(la.r+la.g>.002){
 float lv=1.7*smoothstep(.16,.42,${T('p', 5.5)}.r), u=dT<7.?1./14.:.125; vec3 V=vWp-cameraPosition; vec2 s=V.xz/max(-V.y,.32*dT)*${CM}; float a=${H('p')}, t=0.;
 for(int i=1;i<15;i++){ float k=float(i)*u, c=${H('p+s*k')}; if(k>=c){ float k0=k-u, k1=k, d0=max(0.,a-k0), d1=k-c; t=k0+u*d0/max(1e-4,d0+d1); for(int j=0;j<2;j++){ float h=${H('p+s*t')}; if(t>=h){ k1=t; d1=t-h; } else { k0=t; d0=h-t; } t=k0+(k1-k0)*d0/max(1e-4,d0+d1); } break; } a=c; t=k; if(k>.99) break; }
 p+=s*t*smoothstep(20.,11.,dT);
 vec2 e=vec2(${f5(L / N)}*exp2(lv),0.), k=vec2(-${CM},.020)*.5/e.x, x1=${T('p+e.xy')}.rg, x0=${T('p-e.xy')}.rg, z1=${T('p+e.yx')}.rg, z0=${T('p-e.yx')}.rg; vec4 q4=smoothstep(${f5(BAS)},1.,vec4(x1.r,x0.r,z1.r,z0.r)); gTr=vec4(${H('p')},(q4.x-q4.y)*k.x+(x1.g-x0.g)*k.y,(q4.z-q4.w)*k.x+(z1.g-z0.g)*k.y,1.);
 if(gTr.x>.03){ vec2 w=uSun.xz/max(uSun.y,.10)*gTr.x*${CM}; float m=0.; for(int i=0;i<7;i++){ float q=(float(i)+.6)/7.; m=max(m,gTr.x*(1.-q)-${H('p+w*q')}); } gTr.w=1.-smoothstep(.03,.16,m); } } } }`;
/** Après : la pente des bords et la neige tassée du fond. Le long d'un bord, la neige lue d'en haut s'étirerait en traits verticaux : là, on la lit de face. */
export const lire = `if(gTr.x+abs(gTr.y)+abs(gTr.z)>.002){ float pr=1.-smoothstep(.010,.030,fwidth(vWp.x)+fwidth(vWp.z)), mur=smoothstep(.45,1.8,length(gTr.yz)); gT.xy*=1.-.9*mur; gT.xy+=vec2(-gTr.y,gTr.z)*(.35+.65*pr);
 if(mur*pr>.01){ vec3 g=textureLod(t2,vec2(abs(gTr.y)>abs(gTr.z)?p.y:p.x,gTr.x*${CM})*.55,1.).rgb*2.-1.; gT+=length(gT)*1.3*mur*pr*vec3(normalize(vec2(-gT.y,gT.x)+1e-4)*g.y,g.z); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.815,.835),.85*mur*(1.-gK)); }
 diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.78,.86),gTr.x); }`;
/** Et dans la lumière : ni soleil (gTr.w, matieres.js) ni grand ciel au fond d'un trou. Une flamme, basse, n'éclaire que le haut du bord d'en face : un pas fait quatorze centimètres de large. */
export const FOND = ' reflectedLight.indirectDiffuse*=1.-.42*gTr.x;', PASCREUX = `1. - .92 * smoothstep( .5, 1.5, gTr.x * ${CM} / ( .14 * max( .06, dot( viewMatrix[ 1 ].xyz, directLight.direction ) ) ) )`;
