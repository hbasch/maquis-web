// Morceaux GLSL partagés. Les deux styles utilisent les mêmes matériaux three (ombres, lumières), puis on change la réponse à la lumière et la brume.
import * as THREE from 'three';
export const G = { uT:{value:0}, uLis:{value:1}, uM:{value:0}, uSun:{value:new THREE.Vector3(0,1,0)}, uVu:{value:new THREE.Vector4()} };
// uVu : le joueur (à hauteur de poitrine) et 1 quand la caméra le suit ; les branches entre les deux s'écartent (reel/matieres.js)
export const OH = { oH:{value:null}, oM:{value:new THREE.Matrix4()}, oOn:{value:0}, oK:{value:1} }; // ombre des hommes, redessinée à chaque image ; oK : la part de la carte qui revient au soleil (le reste aux feux, reel/appui.js)
export const FW = { f1:{value:new THREE.Color()}, f2:{value:new THREE.Color()}, f3:{value:new THREE.Color()}, f4:{value:new THREE.Color()}, fSun:{value:new THREE.Color()}, fd:{value:new THREE.Vector4(6,14,26,44)} };
export const RE = { rFog:{value:new THREE.Color()}, rSun:{value:new THREE.Color()}, rD:{value:new THREE.Vector2(.02,.12)}, rReb:{value:new THREE.Color(0)}, rFeu:{value:0}, rInt:{value:new THREE.Color(1,1,1)} };   // rReb : la lumière que la neige au soleil renvoie par en dessous, sur tout ce qui n'est pas la neige ; rFeu : la même chose pour les flammes (0 dans la cuisine, dont le sol est sombre) ; rInt : la teinte de la lumière ambiante. Dehors, celle du ciel ; dans une cuisine éclairée par une ampoule, celle que renvoient les murs
export const FOGFW = `uniform vec3 f1,f2,f3,f4,fSun,uSun; uniform vec4 fd;
vec3 brume(vec3 c, vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); float s=pow(max(dot(normalize(v),uSun)*.5+.5,0.),5.);
 vec3 k1=mix(f1,f2,s*.35),k2=mix(f2,f3,s*.45),k3=mix(f3,f4,s*.6);
 float a=smoothstep(fd.x*.35,fd.x,d)*.12; vec3 r=k1; float t=smoothstep(fd.x,fd.y,d); r=mix(r,k1,t); a=mix(a,.47,t); t=smoothstep(fd.y,fd.z,d); r=mix(r,k2,t); a=mix(a,.86,t); t=smoothstep(fd.z,fd.w,d); r=mix(r,k3,t); a=mix(a,1.,t);
 a=min(1.,a+.20*smoothstep(7.,20.,d)*smoothstep(2.6,-.4,wp.y-d*.05)*(.6+.4*sin(wp.x*.35+uT*.12)*sin(wp.z*.28-uT*.09))); // nappe basse entre les troncs
 return mix(c,r+fSun*s*s*.16*t,a); }`;
export const FOGRE = `uniform vec3 rFog,rSun,uSun,rReb,rInt; uniform vec2 rD; uniform float rFeu;
vec3 brume(vec3 c, vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); vec3 r=v/d; float h=max(.0,(1.-exp(-rD.y*max(wp.y+1.,.0)))/max(rD.y*max(wp.y+1.,.01),.01)); float T=exp(-pow(max(0.,d-9.)*rD.x*mix(.55,1.,h),1.25));
 float m=pow(max(dot(r,uSun),0.),6.); return c*T+(rFog+rSun*m)*(1.-T); }`;
export const OMB = `uniform highp sampler2DShadow oH; uniform mat4 oM; uniform float oOn,oK; float ombreH(vec3 w){ if(oOn<.5) return 1.; vec3 s=(oM*vec4(w,1.)).xyz*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>.998) return 1.; float a=0.; for(int i=0;i<4;i++) a+=textureGrad(oH,vec3((s.xy+(vec2(i&1,i>>1)-.5)*.0009)*vec2(1.,oK),s.z-.0008),vec2(0.),vec2(0.)); return a*.25; }\n`;
// liseré : le contour des formes accroche la couleur du lointain, comme une découpe posée devant la brume
const LISERE = '{ vec3 vv=normalize(vWp-cameraPosition), nn=normalize(vWn); float fr=pow(1.-abs(dot(vv,nn)),3.); reflectedLight.indirectDiffuse+=(f3*.30*fr+fSun*.55*fr*smoothstep(-.2,.8,dot(vv,uSun)))*smoothstep(-.35,.5,nn.y+.35)*vAux.x*uLis; }';
const VP = `attribute vec3 aux; varying vec3 vAux; varying vec3 vWp; varying vec3 vWn; uniform float uT;\n`;
const vent = `#ifdef VENT
 { vec4 w0=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 w0=instanceMatrix*w0;
 #endif
 w0=modelMatrix*w0; float a=aux.z*VENT; float g=sin(uT*.7+w0.x*.12+w0.z*.09)*.5+.5; transformed+=a*(.35+g)*vec3(sin(uT*1.9+w0.x*1.3+w0.y),.35*sin(uT*2.6+w0.z*1.7),cos(uT*1.6+w0.z*1.1+w0.y*.7)); }
#endif\n`;
const VW = `{ vec4 w=vec4(transformed,1.); vec3 n0=objectNormal;
#ifdef USE_INSTANCING
 w=instanceMatrix*w; n0=mat3(instanceMatrix)*n0;
#endif
 vWp=(modelMatrix*w).xyz; vWn=normalize(mat3(modelMatrix)*n0); vAux=aux; }`;
// bruit : les fonctions vn et fb à lire dans une image (reel/bruit.js) au lieu de les calculer ; vnc reste le bruit calculé
const H21 = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} ', VN = n => `float ${n}(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);} `;
export function patch(mat, {fw, head='', color='', normal='', rough='', direct='', end='', vent:vt=0, uniforms={}, bruit='', creux=.08}){
  mat.defines = {...(mat.defines||{}), ...(vt?{VENT:vt.toFixed(4)}:{})};
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, fw?{...FW,...OH}:RE, uniforms);
    s.vertexShader = VP + s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vent).replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n'+VW);
    let f = s.fragmentShader;
    f = f.replace('#include <common>', '#include <common>\nvarying vec3 vAux; varying vec3 vWp; varying vec3 vWn; uniform float uT,uLis;\n'+(fw?OMB+FOGFW:FOGRE)+'\n'+H21+(bruit?VN('vnc')+bruit:VN('vn')+'float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}\n')+head);
    f = f.replace('#include <map_fragment>','#include <map_fragment>\n'+color);
    f = f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normal);
    f = f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough);
    f = f.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+(fw?'reflectedLight.indirectDiffuse*=mix(.45,1.,vAux.x);'+(mat.plat?'':LISERE):'{float ao=mix('+creux.toFixed(2)+',1.,clamp(vAux.x*1.05,0.,1.));reflectedLight.indirectDiffuse*=ao*rInt;reflectedLight.indirectSpecular*=ao*ao*rInt;reflectedLight.directDiffuse*=mix(.6,1.,ao); reflectedLight.indirectDiffuse+=rReb*diffuseColor.rgb*(1.-metalness)*ao*'+(/gNei/.test(color+head+direct)?'(1.-gNei)*':'')+'(.62-.38*inverseTransformDirection(normal,viewMatrix).y);}')+end);
    if (fw) f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=ombreH(vWp);'));
    if (direct) f = f.replace('#include <shadowmap_pars_fragment>', direct+'\n#include <shadowmap_pars_fragment>');
    f = f.replace('#include <fog_fragment>','gl_FragColor.rgb=brume(gl_FragColor.rgb,vWp);');
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => [fw,mat.plat,head,color,normal,rough,direct,end].join('|');
  return mat;
}
// Firewatch : la lumière tombe en deux aplats, bord net
export const DIRFW = `void RE_FW(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in LambertMaterial m,inout ReflectedLight r){ float k=dot(n,l.direction); k=smoothstep(.02,.14,k)*.62+smoothstep(.42,.56,k)*.38; r.directDiffuse+=k*l.color*BRDF_Lambert(m.diffuseColor); }
#undef RE_Direct
#define RE_Direct RE_FW`;
// Réaliste : les feuilles laissent passer la lumière
export const DIRFEU = `void RE_FEU(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){ RE_Direct_Physical(l,p,n,v,cn,m,r); float b=saturate(-dot(n,l.direction)*.6+.4); float s=pow(saturate(dot(v,-l.direction)),5.); r.directDiffuse+=(b*.45+s*.6)*l.color*BRDF_Lambert(m.diffuseColor*vec3(1.15,1.2,.55)); }
#undef RE_Direct
#define RE_Direct RE_FEU`;
