// Chaîne d'image commune : rendu HDR anticrénelé, rayons du soleil lus dans la carte d'ombre, occlusion fine (réaliste), halo, étalonnage.
import * as THREE from 'three';
const V = 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(rd) { this.rd = rd; this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); this.rt = null;
    const M = (f, un, d = {}) => new THREE.ShaderMaterial({ vertexShader:V, fragmentShader:'varying vec2 u;\n' + f, uniforms:un, depthTest:false, depthWrite:false, defines:d }), v = x => ({ value:x });
    this.fx = M(`uniform highp sampler2D dep; uniform highp sampler2DShadow sm; uniform mat4 iv,ip,sM,pr; uniform vec3 cp,sun; uniform float ao;
 float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 vp(vec2 q){ float z=texture2D(dep,q).x; vec4 p=ip*vec4(vec3(q,z)*2.-1.,1.); return p.xyz/p.w; }
 void main(){ vec3 p=vp(u); vec3 w=(iv*vec4(p,1.)).xyz; vec3 v=w-cp; float L=min(length(v),38.); vec3 r=normalize(v); float j=ign(gl_FragCoord.xy), a=0.; const int N=28;
 for(int i=0;i<N;i++){ float t=(float(i)+j)/float(N); t=t*t*.6+t*.4; vec3 q=cp+r*L*t; vec4 s=sM*vec4(q,1.); s.xyz/=s.w; if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.) a+=texture(sm,vec3(s.xy,s.z-.0005))*(.4+1.2*t)*exp(-max(q.y-1.,0.)*.09); }
 a*=L/float(N)/12.; a*=.22+.78*pow(max(dot(r,sun)*.5+.5,0.),3.);
 float o=0.; if(ao>0.){ vec3 dx=dFdx(p),dy=dFdy(p); vec3 n=normalize(cross(dx,dy)); float R=.42; for(int i=0;i<12;i++){ float k=(float(i)+.5)/12.; float an=float(i)*2.39996+j*6.283; vec2 of=vec2(cos(an),sin(an))*sqrt(k)*R*pr[1][1]*.5/max(-p.z,.4); of.x*=pr[0][0]/pr[1][1]; vec3 s=vp(u+of)-p; float d=length(s); o+=max(0.,dot(s,n)/max(d,.001)-.12)*smoothstep(R*1.8,R*.3,d); } o=min(1.,o/12.*2.1)*smoothstep(40.,18.,-p.z); }
 gl_FragColor=vec4(a,1.-o,-p.z,1.); }`, { dep:v(null), sm:v(null), iv:v(new THREE.Matrix4()), ip:v(new THREE.Matrix4()), pr:v(new THREE.Matrix4()), sM:v(new THREE.Matrix4()), cp:v(new THREE.Vector3()), sun:v(null), ao:v(1) });
    this.fl = M(`uniform sampler2D t; uniform vec2 d; void main(){ vec4 c=texture2D(t,u); vec2 a=c.xy; float w=1.; for(int i=-3;i<=3;i++){ if(i==0)continue; vec4 s=texture2D(t,u+d*float(i)); float k=exp(-abs(s.z-c.z)*2.5/(1.+c.z*.12))*(1.-abs(float(i))*.2); a+=s.xy*k; w+=k; } gl_FragColor=vec4(a/w,c.z,1.); }`, { t:v(null), d:v(new THREE.Vector2()) });
    this.dn = M(`uniform sampler2D t; uniform vec2 d; uniform float s; void main(){ vec3 c=(texture2D(t,u+d*vec2(-1,-1)).rgb+texture2D(t,u+d*vec2(1,-1)).rgb+texture2D(t,u+d*vec2(-1,1)).rgb+texture2D(t,u+d*vec2(1,1)).rgb)*.25; c=min(c,vec3(12.)); float l=max(c.r,max(c.g,c.b)); if(s>0.) c*=smoothstep(s,s*2.2,l); gl_FragColor=vec4(c,1.); }`, { t:v(null), d:v(new THREE.Vector2()), s:v(0) });
    this.up = M(`uniform sampler2D t,b; uniform vec2 d; void main(){ vec3 c=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.7854; c+=texture2D(t,u+vec2(cos(a),sin(a))*d*1.4).rgb; } gl_FragColor=vec4(c/8.*.75+texture2D(b,u).rgb,1.); }`, { t:v(null), b:v(null), d:v(new THREE.Vector2()) });
    this.fin = M(`uniform sampler2D t,f,b; uniform vec3 rc; uniform float ray,exp0,re,nuit; uniform vec2 r;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec3 agx(vec3 c){ const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859); const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
  c=A*(mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956)*c); c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.); vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
  float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(c,vec3(1.22)); c=l+(c-l)*1.22; c=B*c; c=pow(max(c,0.),vec3(2.2)); return clamp(mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187)*c,0.,1.); }
 void main(){ vec3 c=texture2D(t,u).rgb; vec4 e=texture2D(f,u); vec3 bl=texture2D(b,u).rgb; 
 if(re>.5){ c*=mix(1.,e.y,.85); c+=rc*e.x*ray; c+=bl*.05; c=agx(c*exp0); c=mix(c,c*vec3(.94,.99,1.08),nuit*.5); vec2 q=u-.5; c*=1.-dot(q,q)*.55; }
 else { c+=rc*e.x*ray*(.35+.65*(1.-c)); c+=bl*.09; c=c/(1.+max(vec3(0.),c-.8)*.55); }
 c=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(u*r+.37)-.5)*(re>.5?.028:.014); gl_FragColor=vec4(c,1.); }`, { t:v(null), f:v(null), b:v(null), rc:v(new THREE.Color()), ray:v(0), exp0:v(1), re:v(0), nuit:v(0), r:v(new THREE.Vector2()) }); }
  taille(w, h) { for (const r of this.all || []) r.dispose(); const o = { type:THREE.HalfFloatType, depthBuffer:false }, R = (a, b, x) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { ...o, ...x }); this.w = w; this.h = h;
    this.rt = R(w, h, { depthBuffer:true, samples:4 }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.a = R(w / 2, h / 2); this.b = R(w / 2, h / 2); this.a.texture.minFilter = this.a.texture.magFilter = THREE.LinearFilter; this.m = []; this.n = []; for (let i = 1; i < 6; i++) { this.m.push(R(w >> i, h >> i)); this.n.push(R(w >> i, h >> i)); } this.all = [this.rt, this.a, this.b, ...this.m, ...this.n]; this.fin.uniforms.r.value.set(w, h); }
  p(m, t) { this.q.material = m; this.rd.setRenderTarget(t); this.rd.render(this.s, this.c); }
  rendre(s, cam, a, b, o) { const { rd, w, h } = this, x = Math.round(a * w), l = Math.max(1, Math.round(b * w) - x), mg = 40; const sc = (t, e) => { t.scissorTest = true; const x0 = Math.max(0, x - mg); t.scissor.set(x0 / e | 0, 0, Math.ceil((l + mg * 2) / e), t.height); };
    sc(this.rt, 1); rd.setRenderTarget(this.rt); rd.clear(); rd.render(s.sc, cam);
    const f = this.fx.uniforms, sh = s.sun.shadow; f.dep.value = this.rt.depthTexture; f.sm.value = sh.map.depthTexture; f.iv.value.copy(cam.matrixWorld); f.ip.value.copy(cam.projectionMatrixInverse); f.pr.value.copy(cam.projectionMatrix); f.sM.value.copy(sh.matrix); f.cp.value.copy(cam.position); f.sun.value = o.sun; f.ao.value = s.fw ? 0 : 1;
    this.p(this.fx, this.a); this.fl.uniforms.t.value = this.a.texture; this.fl.uniforms.d.value.set(2 / w, 0); this.p(this.fl, this.b); this.fl.uniforms.t.value = this.b.texture; this.fl.uniforms.d.value.set(0, 2 / h); this.p(this.fl, this.a);
    let src = this.rt; this.m.forEach((m, i) => { this.dn.uniforms.t.value = src.texture; this.dn.uniforms.d.value.set(.5 / src.width, .5 / src.height); this.dn.uniforms.s.value = i ? 0 : .9; this.p(this.dn, m); src = m; });
    for (let i = this.m.length - 2; i >= 0; i--) { this.up.uniforms.t.value = src.texture; this.up.uniforms.b.value = this.m[i].texture; this.up.uniforms.d.value.set(1 / src.width, 1 / src.height); this.p(this.up, this.n[i]); src = this.n[i]; }
    const g = this.fin.uniforms; g.t.value = this.rt.texture; g.f.value = this.a.texture; g.b.value = src.texture; g.rc.value.copy(s.sun.color); g.ray.value = o.ray; g.exp0.value = o.exp; g.re.value = s.fw ? 0 : 1; g.nuit.value = o.nuit;
    rd.setRenderTarget(null); const pr = rd.getPixelRatio(); rd.setScissorTest(true); rd.setScissor(x / pr, 0, l / pr, h / pr); rd.setViewport(0, 0, w / pr, h / pr); this.q.material = this.fin; rd.render(this.s, this.c); rd.setScissorTest(false); }
}
