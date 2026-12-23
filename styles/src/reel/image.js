// Tirage final des versions : sépia (photo d'archive), cinéma (flou d'objectif, bandes), peint (coups de pinceau). Passe après la chaîne commune.
import * as THREE from 'three'; import { Post } from '../post.js';
const V = 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const F = `varying vec2 u; uniform sampler2D t,z; uniform vec2 r; uniform float uT,mode,net; uniform vec3 tb,th; uniform float sat,con,ba,fl;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);} float fb(vec2 p){return v(p)*.55+v(p*2.1+7.)*.3+v(p*4.3+3.)*.15;}
float lum(vec3 c){return dot(c,vec3(.30,.59,.11));}
// Kuwahara en huit secteurs : chaque pixel prend la couleur du secteur le plus calme, ce qui fait des touches à bord net
vec3 peindre(vec2 q,float R){ vec4 m[8]; vec3 s[8]; for(int k=0;k<8;k++){m[k]=vec4(0.);s[k]=vec3(0.);} vec3 c0=texture2D(t,q).rgb; for(int k=0;k<8;k++){ for(int i=1;i<=4;i++) for(int j=-1;j<=1;j++){ float a=(float(k)+float(j)*.33)*.7854,d=float(i)/4.*R; vec3 c=texture2D(t,q+vec2(cos(a),sin(a))*d/r).rgb; float w=1.2-float(i)*.2; m[k]+=vec4(c*w,w); s[k]+=c*c*w; } }
 vec3 o=vec3(0.); float W=0.; for(int k=0;k<8;k++){ vec3 a=m[k].rgb/m[k].w; vec3 e=abs(s[k]/m[k].w-a*a); float g=1./(1e-5+pow(dot(e,vec3(1.))*220.,3.5)); o+=a*g; W+=g; } return o/W; }
void main(){ vec3 c; vec2 q=u; float k=r.y/900.;
 if(mode<.5){ c=texture2D(t,q).rgb; }
 else if(mode<1.5){ // photo d'archive : émulsion peu sensible au rouge, halo, tirage chaud qui pâlit, bord blanc
  vec2 m=vec2(.028*r.y/r.x,.028); vec2 b=(u-m)/(1.-2.*m); q=.5+(b-.5)*(1.+.012*dot(b-.5,b-.5)); vec3 s=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.785; s+=texture2D(t,q+vec2(cos(a),sin(a))*1.05*k/r).rgb; } s=mix(texture2D(t,q).rgb,s/8.,.75); vec3 l=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.785+.3; l+=texture2D(t,q+vec2(cos(a),sin(a))*9.*k/r).rgb; } float g=dot(s,vec3(.20,.42,.44)); g+=.22*max(0.,lum(l/8.)-.62); g=smoothstep(.06,.80,g); g=pow(g,.86); vec2 e=b-.5; g*=1.-dot(e,e)*.62; g+=(fb(b*vec2(3.,2.)+3.)-.5)*.07;
  float gr=(h(floor(gl_FragCoord.xy/(1.15*k))+floor(uT*0.))-.5)+(v(gl_FragCoord.xy/(2.1*k))-.5)*.8; g+=gr*.085*(1.-.55*g); float ra=smoothstep(.9965,.999,v(vec2(b.x*340.,b.y*1.1+5.)))*step(.62,v(vec2(b.x*30.,b.y*3.))); g=mix(g,.9,ra*.5); g=mix(g,.95,smoothstep(.93,.95,v(b*vec2(150.,90.)))*step(.8,v(b*17.))*.55);
  g=clamp(g,0.,1.); c=mix(vec3(.070,.064,.060),vec3(.925,.905,.855),g); c=mix(c,c*vec3(1.03,.97,.86),smoothstep(.3,.75,length(e))*.8); vec2 d=min(b,1.-b)*r; float bo=min(d.x,d.y)/k+2.*(v(b*90.)-.5); vec3 pa=vec3(.925,.892,.815)*(.96+.05*fb(u*r/k*.05)); c=mix(pa,c,smoothstep(-.5,1.5,bo)); }
 else if(mode<2.5){ // cinéma : flou selon la distance, ombres froides, bandes 2,39
  float d=texture2D(z,u).z; float co=clamp(abs(1./net-1./max(d,.3))*11.-(max(d,.3)<net?1.2:.25),0.,1.)*4.6*fl*k; vec3 s=vec3(0.); float W=0.; for(int i=0;i<40;i++){ float a=float(i)*2.39996,l=sqrt((float(i)+.5)/40.); vec2 p=u+vec2(cos(a),sin(a))*l*co/r; float e=texture2D(z,p).z; float ce=clamp(abs(1./net-1./max(e,.3))*11.-(max(e,.3)<net?1.2:.25),0.,1.)*4.6*fl*k; float w=e>d-.4?1.:smoothstep(l*co-1.,l*co+1.,ce); vec3 x=texture2D(t,p).rgb; w*=1.+3.*pow(lum(x),4.); s+=x*w; W+=w; } c=s/W;
  vec2 e=u-.5; c.r=mix(c.r,texture2D(t,u+e*.0022).r,.35); c.b=mix(c.b,texture2D(t,u-e*.0022).b,.35); }
 else { // peint : grandes touches, puis petites touches là où il y a du détail, puis grain de toile
  vec2 w=vec2(v(u*r/k*.045)-.5,v(u*r/k*.045+31.)-.5)*5.*k/r; vec3 g=peindre(u+w,11.*k),f=peindre(u+w*.4,4.5*k); float d=texture2D(z,u).z; vec3 o=texture2D(t,u).rgb; float dt=smoothstep(.03,.14,length(o-g)); f=mix(f,peindre(u,2.2*k),smoothstep(4.6,3.4,d)); c=mix(g,f,max(dt,smoothstep(6.8,4.2,d))*smoothstep(18.,5.,d)); vec2 p=u*r/k; float to=v(vec2(p.x*.10+p.y*.05,p.y*.55-p.x*.18))-.5; c*=1.+to*.10; float l=lum(c); c+=(floor(l*9.+.5)/9.-l)*.55; }
 if(mode>1.5||mode<.5){ float l=lum(c); c=mix(vec3(l),c,sat); c=(c-.45)*con+.45; c=mix(c*tb,c*th,smoothstep(.10,.75,l)); vec2 e=u-.5; c*=1.-dot(e,e)*(mode>1.5&&mode<2.5?.7:.25); }
 if(mode>1.5&&mode<2.5){ c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.045; float b=.5-.5*(r.x/r.y)/2.05; if(ba>.5&&b>.0) c*=step(b,u.y)*step(u.y,1.-b); }
 gl_FragColor=vec4(clamp(c,0.,1.),1.); }`;
export class Image5 extends Post {
  constructor(rd) { super(rd); const v = x => ({ value:x }); this.tir = new THREE.ShaderMaterial({ vertexShader:V, fragmentShader:F, depthTest:false, depthWrite:false, uniforms:{ t:v(null), z:v(null), r:v(new THREE.Vector2()), uT:v(0), mode:v(0), net:v(3), sat:v(1), con:v(1), ba:v(1), fl:v(1), tb:v(new THREE.Vector3(1, 1, 1)), th:v(new THREE.Vector3(1, 1, 1)) } }); }
  taille(w, h) { super.taille(w, h); this.ld = new THREE.WebGLRenderTarget(w, h, { depthBuffer:false }); this.all.push(this.ld); }
  // la chaîne commune finit à l'écran : on détourne sa dernière image, puis on tire l'épreuve
  rendre(s, cam, a, b, o) { const { rd } = this, vrai = rd.setRenderTarget; rd.setRenderTarget = (c, ...x) => vrai.call(rd, c || this.ld, ...x); try { super.rendre(s, cam, a, b, o); } finally { rd.setRenderTarget = vrai; } const u = this.tir.uniforms, g = o.tir; u.t.value = this.ld.texture; u.z.value = this.a.texture; u.r.value.set(this.w, this.h); u.uT.value = o.t; u.mode.value = g.mode; u.net.value = g.net || 3; u.sat.value = g.sat ?? 1; u.con.value = g.con ?? 1; u.ba.value = g.bandes ?? 1; u.fl.value = g.flou ?? 1; u.tb.value.fromArray(g.tb || [1, 1, 1]); u.th.value.fromArray(g.th || [1, 1, 1]); this.p(this.tir, null); }
}
