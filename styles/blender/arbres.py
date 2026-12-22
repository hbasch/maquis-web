"""Arbres et sous-bois, deux familles :
 _re : cartes de feuillage (atlas photographié dans Cycles) ; _fw : rameaux découpés en vraie géométrie, sans texture."""
import math, numpy as np, kit
from kit import Mesh,tube,nrm,rot,nz,mat
CELL={n:((i%4)/4,1-(i//4+1)/2) for i,n in enumerate('spruceA spruceB beech fern grass1 grass2 dead beech2'.split())}
def card(m,p,d,up,L,W,cell,droop=.25,A0=(.5,.5,0),A1=(1,.5,1),seg=3,fold=.22,cen=None):
    """Rameau : bande pliée en V et retombante. cen = centre de couronne pour des normales gonflées."""
    r=kit.rng; d=nrm(d); s=nrm(np.cross(d,up)); u=np.cross(s,d); u0,v0=CELL[cell]; V=[];U=[];A=[];N=[]
    for i in range(seg+1):
        f=i/seg; c=np.asarray(p)+d*L*f-np.array([0,0,1.])*droop*L*f*f
        for k in(-1,0,1):
            V.append(c+s*k*W/2-u*abs(k)*fold*W/2); U.append((u0+(.5+k*.495)*.25,v0+(.005+f*.99)*.5)); a=np.array(A0)*(1-f)+np.array(A1)*f; A.append(a)
            N.append(nrm(nrm(V[-1]-cen)*.75+u*.55) if cen is not None else nrm(u+s*k*.4))
    F=[(i*3+k,i*3+k+1,i*3+k+4,i*3+k+3) for i in range(seg) for k in(0,1)]; m.add(V,F,U,A,N)
def bough(m,p,d,L,W,droop,var,cen,teeth=5,shade=(.35,1.)):
    """Rameau Firewatch : feuille dentelée, arête centrale, dents qui retombent."""
    r=kit.rng; d=nrm(d); s=nrm(np.cross(d,[0,0,1.])); V=[];A=[];N=[]; F=[]
    def pt(f,k,back=0,dz=0): return np.asarray(p)+d*L*(f-back)+s*k*W/2-np.array([0,0,1.])*(droop*L*f*f+abs(k)*W*.16+dz)
    prof=lambda f: math.sin(math.pi*min(1,(.12+f*.88))**.75)**.8
    C=[pt(i/teeth,0) for i in range(teeth+1)]; V+=C; sh=lambda f:shade[0]+(shade[1]-shade[0])*f
    A+=[(sh(i/teeth),var,i/teeth) for i in range(teeth+1)]
    for sd in(-1,1):
        for i in range(teeth):
            f=(i+.55)/teeth; w=max(.16,prof(f))*r.uniform(.8,1.15); a=len(V)
            V+=[pt((i+1.15)/teeth,sd*w,0,r.uniform(0,.05)*W),pt((i+.35)/teeth,sd*w*.45)]
            A+=[(sh(min(1,f+.3)),var,min(1,f+.35)),(sh(f)*.9,var,f)]
            F+=[(i,i+1,a) if sd>0 else (i+1,i,a),(i,a,a+1) if sd>0 else (a,i,a+1)]
    V=np.array(V); N=[nrm(nrm(v-cen)*np.array([1,1,.6])+np.array([0,0,.35])) for v in V]; m.add(V,F,np.zeros((len(V),2)),A,N)
def fronde(m,p,d,L,W,droop,var,cen,n=6,shade=(.42,1.)):
    """Branche d'épicéa façon Firewatch : rameaux étroits en arête de poisson, serrés, qui retombent ; bord dentelé et jours entre les rameaux."""
    r=kit.rng; d=nrm(d); s=nrm(np.cross(d,[0,0,1.])); p=np.asarray(p,float); ax=lambda f:p+d*L*f-np.array([0,0,1.])*droop*L*f*f; V=[];A=[];F=[]
    for i in range(n):
        f=(i+.35)/n; o=ax(f*.92); t=nrm(ax(min(1,f+.05))-ax(f)); g=math.sin(math.pi*min(1,.16+f*.80))**.7
        for sd in(-1,1):
            l=W*.62*g*r.uniform(.82,1.18); e=nrm(t*(.62+.5*f)+s*sd-np.array([0,0,1.])*r.uniform(.16,.50)); c=nrm(np.cross(e,[0,0,1.])); w=max(.035,l*.20+L/n*.24); a=len(V); k=shade[0]+(shade[1]-shade[0])*f
            V+=[o-t*.02,o+e*l*.42+c*w,o+e*l-np.array([0,0,l*.10]),o+e*l*.42-c*w]; A+=[(k*.72,var,f*.4),(k*.95,var,f*.7),(min(1,k+.2),min(1,var+.15),1),(k*.88,var,f*.7)]; F+=[(a,a+1,a+2),(a,a+2,a+3)]
    a=len(V); o=ax(.74); q=ax(1.10); w=W*.13+.02; V+=[o,(o+q)/2+s*w,q,(o+q)/2-s*w]; A+=[(shade[1]*.8,var,.5),(shade[1],var,.9),(1,min(1,var+.2),1),(shade[1],var,.9)]; F+=[(a,a+1,a+2),(a,a+2,a+3)]
    V=np.array(V); N=[nrm(nrm(v-cen)*np.array([1,1,.6])+np.array([0,0,.35])) for v in V]; m.add(V,F,np.zeros((len(V),2)),A,N)
def trunk(m,H,r0,k,lean,sd,re,flare=True,seg=14):
    z=np.r_[-.35,0,.12,.3,.6,np.linspace(1.2,H,seg)]; P=np.array([(lean[0]*(max(q,0)/H)**1.4*H+.05*nz((0,0,q*.35),1,sd),lean[1]*(max(q,0)/H)**1.4*H+.05*nz((3,0,q*.35),1,sd),q) for q in z])
    R=r0*np.clip(1-np.maximum(z,0)/H,.02,1)**.8+.004
    tube(m,P,R,k,(1,(sd*.37)%1,0),us=max(1,round(r0*2*math.pi/.55)),vs=1/1.1,rough=.10 if re else .05,flare=r0*.75 if flare else 0,seedo=sd)
    return lambda q:np.array([np.interp(q,z,P[:,i]) for i in range(3)])
def spruce(name,H,r0,cb,Lmax,re,sd,whorl=.42,per=6,far=False,deadz=None):
    """cb : hauteur de la première branche vivante. deadz : (bas, haut) des branches mortes, comme sur la photo de la table des Feuilles."""
    kit.seed(sd); r=kit.rng; t=Mesh();b=Mesh(); lean=r.normal(0,.012,2); at=trunk(t,H,r0,6 if far else (12 if re else 8),lean,sd,re,seg=6 if far else 14)
    z=cb
    while z<H-.15:
        f=(z-cb)/(H-cb); L=(Lmax*(1-f)**.8+.16)*(.72+.28*min(1,f*7)); n=max(3,per-(1 if f>.7 else 0)); a0=r.uniform(0,360)
        for i in range(n):
            a=math.radians(a0+360*i/n+r.uniform(-20,20)); up=.42*f**1.5+.02+r.uniform(-.1,.1)-(.16 if f<.35 else 0); d=nrm((math.cos(a),math.sin(a),up)); zz=z+r.uniform(-.5,.5)*whorl; p=at(min(zz,H)); l=L*r.uniform(.75,1.15); cen=np.array([p[0],p[1],p[2]-l*.55]); v=r.random()
            if re: card(b,p,d,(0,0,1),l*1.05,l*.62+.12,'spruceA' if r.random()<.5 else 'spruceB',.26 if f<.6 else .1,(.32,v,0),(1,v,1),1 if far else 3,cen=cen)
            elif far: bough(b,p,d,l,l*.62+.1,.30 if f<.6 else .12,v,cen,3)
            else: fronde(b,p,d,l*1.05,l*.80+.12,.34 if f<.6 else .16,v,cen,max(4,min(9,round(l*2.6)+3)))
        z+=whorl*(1.25-.65*f)*(1.6 if far else 1)
    p=at(H-.25)
    if re: card(b,p,(0.02,0,1),(0,1,0),.6,.3,'spruceB',0,cen=p-np.array([0,0,1.])); card(b,p,(0,0.02,1),(1,0,0),.6,.3,'spruceA',0,cen=p-np.array([0,0,1.]))
    if deadz:
        z=deadz[0]
        while z<deadz[1]:
            a=r.uniform(0,2*math.pi); d=nrm((math.cos(a),math.sin(a),r.uniform(-.25,.05))); p=at(z); L=r.uniform(.5,1.9)*(1 if z>2 else .5)
            pts=[p+d*L*q-np.array([0,0,1.])*.22*L*q*q+r.normal(0,.015,3)*(q>0) for q in np.linspace(0,1,6)]
            tube(t,pts,np.linspace(.017,.004,6),4 if re else 3,(.9,r.random(),0),us=.3)
            if re: card(b,p+d*.05*L,d,(0,0,1),L*1.05,L*.62,'dead',.22,(.8,.5,0),(.9,.5,0),3,fold=.05); 
            else:
                for q in (.35,.55,.75): 
                    for sg in(-1,1):
                        if r.random()<.7:
                            e=nrm(d*.8+np.cross(d,[0,0,1.])*sg*.8); o=pts[0]+(pts[-1]-pts[0])*q; o[2]=pts[int(q*5)][2]; l=L*.35*(1.1-q); tube(t,[o,o+e*l*.6+[0,0,-.03*l],o+e*l+[0,0,-.12*l]],[.006,.004,.002],3,(.9,.5,0))
            z+=r.uniform(.10,.34)
    o=t.build(name+'_tronc',mat('ecorce')); l=b.build(name+'_feuilles',mat('feuilles')); return o,l
def beech(name,H,re,sd):
    kit.seed(sd); r=kit.rng; t=Mesh();b=Mesh(); at=trunk(t,H,H*.011+.012,7,r.normal(0,.05,2),sd,re,flare=False,seg=9); z=H*.22
    while z<H:
        f=z/H; a=z*7.9+r.uniform(-.5,.5); d=nrm((math.cos(a),math.sin(a),.35)); p=at(z); L=(1.15-f)*H*.34+.35; pts=[p+d*L*q+np.array([0,0,.1*L*q*(1-q)*2]) for q in np.linspace(0,1,4)]
        tube(t,pts,np.linspace(.013,.004,4),4,(.9,.5,0),us=.3); cen=p-np.array([0,0,.4])
        for q in (.25,.55,.85):
            o=pts[0]+(pts[-1]-pts[0])*q; v=r.random()
            for sg in (-1,0,1):
                e=nrm(d+np.cross(d,[0,0,1.])*sg*.9+[0,0,r.uniform(-.3,.2)]); l=r.uniform(.55,.8)*(L*.4+.2)
                if re: card(b,o,e,(0,0,1),l*1.2,l*.68,'beech' if r.random()<.5 else 'beech2',.2,(.65,v,0),(1,v,1),2,cen=cen,fold=.15)
                else: 
                    for w in range(4): 
                        q2=o+e*l*(.2+.24*w)+r.normal(0,.09,3); leafq(b,q2,e+r.normal(0,.6,3),l*.36,v+r.uniform(-.2,.2),cen)
        z+=H*.05
    return t.build(name+'_tronc',mat('ecorce_hetre')),b.build(name+'_feuilles',mat('feuilles_hetre'))
def leafq(b,p,d,L,v,cen):
    d=nrm(d); s=nrm(np.cross(d,[0,0,1.]))*L*.34; V=[p,p+d*L*.45+s,p+d*L-np.array([0,0,.12*L]),p+d*L*.45-s]; n=nrm(nrm(p-cen)+np.array([0,0,.5])); b.add(V,[(0,1,2,3)],np.zeros((4,2)),(1,min(1,max(0,v)),.8),[n]*4)
def fern(name,re,sd):
    kit.seed(sd); r=kit.rng; b=Mesh()
    for i in range(9 if re else 8):
        a=2*math.pi*i/8+r.uniform(-.3,.3); d=(math.cos(a),math.sin(a),r.uniform(.7,1.3)); L=r.uniform(.55,.85); v=r.random()
        if re: card(b,(0,0,-.02),d,(0,0,1),L,L*.42,'fern',.62,(.3,v,0),(1,v,1),4,fold=.12)
        else: fronde(b,(0,0,-.02),d,L,L*.46,.62,v,np.array([0,0,-.3]),8,(.4,1))
    return b.build(name,mat('fougere')),
def grass(name,re,sd,big=1.):
    kit.seed(sd); r=kit.rng; b=Mesh()
    if re:
        for i in range(4):
            a=math.pi*i/4+r.uniform(-.2,.2); L=r.uniform(.26,.42)*big; s=np.array([math.cos(a),math.sin(a),0]); o=r.normal(0,.05,3)*[1,1,0]; card(b,o,(r.normal(0,.12),r.normal(0,.12),1),s,L,L*.75,'grass1' if i%2 else 'grass2',0,(.35,r.random(),0),(1,r.random(),1),2,fold=.0)
            b.N[-1][:]=[0,0,1]
    else:
        for i in range(15):
            a=r.uniform(0,2*math.pi); o=np.array([math.cos(a),math.sin(a),0])*r.uniform(0,.13); h=r.uniform(.14,.36)*big; l=np.array([math.cos(a),math.sin(a),0])*h*r.uniform(.2,.6); w=np.array([-math.sin(a),math.cos(a),0])*.013*(1+big*.3); v=r.random()
            b.add([o-w,o+w,o+l*.35+[0,0,h*.6]+w*.8,o+l*.35+[0,0,h*.6]-w*.8,o+l+[0,0,h]],[(0,1,2,3),(3,2,4)],np.zeros((5,2)),[(.4,v,0)]*2+[(.8,v,.6)]*2+[(1,v,1)],[(0,0,1)]*5)
    return b.build(name,mat('herbe')),
