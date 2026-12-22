"""Construit le camp d'après les photos du C3 et l'exporte : camp.glb (objets, sol, hommes), arbres.glb, plan.json (placements).
 - table des Feuilles, tonneau, épicéas pâles à branches mortes : photo 02 (Baraque des Feuilles, 1943)
 - abri en rondins, tôle ondulée, tas de pierres, claies : photo 04 (cabane des Carteaux)
 - cuisine dehors, fourneau à tuyau, bassine, talus pierreux : photo du C3 à la cuisine
Repère : X à droite, Y vers le fond, Z en haut, en mètres."""
import bpy, sys, os, json, math, base64, numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
import kit, arbres
from kit import *
OUT=sys.argv[-1]; SCN=bpy.context.scene; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
FIRE=np.array([3.3,1.0]); ABRI=np.array([-6.6,4.2]); AY=-32.

def hgt(x,y):
    r=math.hypot(x,y-1); s=(x*.5+(y-2)*.86); h=float(ss(4.5,34,s))*9.5+float(ss(17,48,r))*4.5; k=float(ss(6,15,r))
    h+=k*(.55*nz((x,y,0),.13)+.22*nz((x,y,4),.38))+.035*nz((x,y,9),.9)
    b=float(ss(1.6,2.6,(x-FIRE[0])*.35+(y-FIRE[1])*.93))*float(ss(6.2,3.4,abs(x-FIRE[0]-.2)))*.85; return h+b*float(ss(12,6,r))   # talus derrière la cuisine
def path_(x,y):   # terre battue
    d=min(math.hypot((x)*.8,(y+.3)*.55),math.hypot(x-FIRE[0]+.4,y-FIRE[1]+.3)*.95,math.hypot(x-ABRI[0]-1.2,y-ABRI[1]+1.2)*.75,abs(x*.55-(y+.2)*-.8)/1.0+max(0,math.hypot(x,y)-7)*.8)
    return float(ss(3.3,1.5,d+.8*nz((x,y,2),.8)))
# --- sol
n=169; t=np.linspace(-1,1,n); ax=t*13+np.sign(t)*np.abs(t)**3*45; V=[];A=[]
for y in ax:
    for x in ax: V.append((x,y+1,hgt(x,y+1))); A.append((1,path_(x,y+1),.5+.5*nz((x,y,5),.35)))
S0=Mesh(); S0.add(V,[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(n-1) for i in range(n-1)],np.array(V)[:,:2]*.5,A); 
g=128; ext=58; hs=np.array([[hgt(-ext+2*ext*i/(g-1),-ext+2*ext*j/(g-1)) for i in range(g)] for j in range(g)])
Z=lambda x,y:np.array([x,y,hgt(x,y)])

pl,lo,bo,st,irn,rs,tl,cn,cr,cu,br,pa,ch,cer,bk,li=[Mesh() for _ in range(16)]
seed(5); r=kit.rng
X90=rot((0,0,1),90)
# --- table (3,2 m, planches grises, pieds en rondins écartés)
tb=np.array([0,.1,hgt(0,.1)]); 
for i in range(5): plank(pl,tb+[-.42+.21*i+r.normal(0,.004),r.normal(0,.03),.76+r.normal(0,.003)],3.2,.2,.045,X90@rot((0,1,0),r.normal(0,.25)))
for y in(-1.15,1.15):
    plank(pl,tb+[0,y,.70],.95,.1,.07)
    for s in(-1,1): tube(lo,[tb+[s*.46,y+.04*s,-.05],tb+[-s*.24,y+.04*s,.68]],[.052,.043],9,(1,r.random(),0),cap=bk,rough=.12)
    tube(lo,[tb+[-.36,y,.17],tb+[.36,y,.17]],.03,7,cap=bk)
for s in(-1,1):
    for k in(0,1): plank(pl,tb+[s*(.80+.155*k),.05,.45],3.0,.15,.05,X90)
    for y in(-1.2,1.2):
        for q in(-1,1): tube(lo,[tb+[s*(.88+q*.13),y+q*.05,-.05],tb+[s*(.88+q*.07),y,.43]],[.035,.032],7,(1,r.random(),0),rough=.1)
top=tb+[0,0,.785]
# --- objets de la table
def pot(m,c,R,h,k=20): lathe(m,c,[(0.001,0),(R*.96,0),(R,.01),(R*1.0,h),(R*1.03,h+.004),(R*.97,h),(R*.94,.012),(.001,.010)],k)
pot(tl,top+[.05,-.75,0],.06,.17); tube(tl,[top+[.11,-.75,.14],top+[.155,-.75,.12],top+[.155,-.75,.06],top+[.11,-.75,.035]],.006,6)
for x,y in((-.3,-.35),(.31,.05),(-.28,.75),(.3,1.1)): lathe(cer,top+[x,y,0],[(.001,0),(.045,0),(.078,.05),(.081,.052),(.074,.048),(.042,.008),(.001,.007)],18)
for x,y,h in((.16,.4,.26),): lathe(br,top+[x,y,0],[(.001,0),(.037,0),(.038,.15),(.034,.19),(.014,.215),(.013,.255),(.016,.257),(.016,.268),(.001,.268)],16)
lathe(cu,top+[-.1,1.2,0],[(.001,0),(.11,.0),(.135,.03),(.12,.075),(.06,.10),(.001,.105)],14)   # miche
c=top+[-.12,-.95,.006]; pc=[];M9=rot((0,0,1),7); nn=9
pa.add([M9@np.array([(i/nn-.5)*.62,(j/nn-.5)*.44,.004+.012*max(0,abs(i/nn-.5)*2-.8)*5*(j/nn)+.003*nz((i*.6,j*.6,1))])+c for j in range(nn+1) for i in range(nn+1)],[(j*(nn+1)+i,j*(nn+1)+i+1,(j+1)*(nn+1)+i+1,(j+1)*(nn+1)+i) for j in range(nn) for i in range(nn)],[(i/nn,j/nn) for j in range(nn+1) for i in range(nn+1)])
# lanterne tempête
L=top+[.18,-.28,0]; lathe(irn,L,[(.001,0),(.07,0),(.075,.02),(.06,.045),(.035,.055)],16); lathe(irn,L+[0,0,.17],[(.036,0),(.05,.015),(.03,.05),(.022,.07),(.001,.075)],16); lathe(li,L+[0,0,.055],[(.034,0),(.048,.04),(.046,.08),(.034,.115)],16)
for s in(-1,1): tube(irn,[L+[s*.06,0,.03],L+[s*.078,0,.10],L+[s*.045,0,.20]],.005,5)
tube(irn,[L+[-.05,0,.2],L+[-.045,.0,.29],L+[0,0,.32],L+[.045,0,.29],L+[.05,0,.2]],.003,5)
# --- tonneau (premier plan à gauche)
def barrel(c,H=.85,R=.29,tilt=np.eye(3)):
    k=22
    for j in range(k):
        a0,a1=[2*math.pi*(j+q)/k for q in(.02,.98)]; v0=r.random(); row=r.integers(8); VV=[];UU=[]
        for i in range(9):
            z=i/8; R1=R*(.80+.20*math.sin(math.pi*(z*.86+.07))**.8)
            for a in(a0,a1): VV.append((R1*math.cos(a),R1*math.sin(a),z*H)); UU.append((z*H*.6+v0,(row+(.2 if a==a0 else .8))/8))
        bw.add(np.array(VV)@tilt.T+c,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(8)],UU,(1,r.random(),0),smooth=False)
    for z in(.07,.24,.74,.93): R1=R*(.80+.20*math.sin(math.pi*(z*.86+.07))**.8)+.004; lathe(irn,np.array(c)+tilt@np.array([0,0,z*H]),[(R1,-.022),(R1+.004,-.02),(R1+.004,.02),(R1,.022)],22,R=tilt)
    Rt=R*(.80+.20*math.sin(math.pi*.93)**.8); lathe(bw,c,[(Rt-.003,H),(Rt-.022,H),(Rt-.024,H*.955)],22,A=(.9,.75,0),R=tilt,smooth=False)
    lathe(bw,c,[(R*(.80+.20*math.sin(math.pi*(z*.86+.07))**.8)-.012,z*H) for z in np.linspace(.01,.94,9)],22,A=(.12,.1,0),R=tilt)   # l'intérieur, sombre entre les douelles
    q=Rt-.024; nb=5
    for j in range(nb):   # fond en planches
        x0,x1=[-q+2*q*(j+e)/nb for e in(.02,.98)]; X_=np.linspace(x0,x1,5); P=[(x,-math.sqrt(max(0,q*q-x*x))) for x in X_]+[(x,math.sqrt(max(0,q*q-x*x))) for x in X_[::-1]]; row=(j*3)%8
        bw.add(np.array([(x,y,H*.955-.004*(j%2)) for x,y in P])@tilt.T+c,[tuple(range(10))],[(y*.6+j*.3,(row+.5+(x-(x0+x1)/2)*2)/8) for x,y in P],(1,(j*.37)%1,0),smooth=False)
bw=Mesh(); barrel(Z(-2.15,-1.35)); barrel(Z(-5.0,1.5)+[0,0,.0],.8,.27)
# --- cuisine dehors : foyer de pierres, bassine, fourneau à tuyau, talus
f0=Z(*FIRE)
for i in range(11): a=2*math.pi*i/11; q=.62+r.normal(0,.03); rock(st,Z(FIRE[0]+q*math.cos(a),FIRE[1]+q*math.sin(a))+[0,0,.05],(.16,.14,.12),2 if i%2 else 3)
for i in range(3): a=2.1*i+.5; rock(st,f0+[.34*math.cos(a),.34*math.sin(a),.12],(.13,.12,.17),3)
for i in range(7): a=r.uniform(0,6.28); d=np.array([math.cos(a),math.sin(a),0]); tube(cr,[f0+d*.55+[0,0,.08],f0+d*.05+[0,0,.12]],[.035,.028],7,(1,r.random(),1),rough=.2)
lathe(irn,f0+[0,0,.28],[(.001,0),(.20,.0),(.31,.06),(.37,.20),(.385,.27),(.405,.275),(.405,.285),(.37,.28),(.35,.2),(.30,.13)],26); lathe(cu,f0+[0,0,.47],[(.36,0),(.001,.005)],22)
for s in(-1,1): tube(irn,[f0+[s*.39,-.07,.52],f0+[s*.46,-.06,.55],f0+[s*.46,.06,.55],f0+[s*.39,.07,.52]],.009,6)
p0=Z(4.75,1.35); lathe(rs,p0,[(.001,0),(.27,0),(.275,.03),(.27,.55),(.29,.555),(.29,.58),(.001,.585)],24); lathe(irn,p0+[0,0,.585],[(.33,0),(.34,.01),(.14,.05),(.13,.09),(.001,.095)],24)
tube(rs,[p0+[.12,.12,.55],p0+[.12,.13,1.2],p0+[.14,.14,2.1]],.062,12); lathe(rs,p0+[.14,.14,2.1],[(.062,0),(.14,.0),(.13,.03),(.02,.10),(.001,.10)],14)
for i in range(70):  # pierres sèches du talus
    x=FIRE[0]+r.uniform(-3.0,3.2); y=FIRE[1]+1.75+.12*abs(x-FIRE[0])+r.uniform(-.12,.5); s=r.uniform(.10,.27); rock(st,Z(x,y)+[0,0,s*.25+r.uniform(0,.28)],(s*1.3,s,s*.72),3 if s>.17 else 2,cuts=11)
# billot, hache, bûches
def quartier(c,d,R,v):   # bûche fendue en quartier : écorce ronde dessous, deux faces claires
    t=nrm(d); y=nrm(np.cross([0,0,1.],t)); z=np.cross(t,y); P=[np.array([0,.55*R])]+[R*np.array([math.cos(a),math.sin(a)])*(1+.06*math.sin(3*a+v*9)) +[0,.35*R] for a in np.linspace(math.radians(215),math.radians(325),5)]
    V=[c+e*d*(1+.05*v*(k%2))+y*p[0]+z*p[1] for e in(-1,1) for k,p in enumerate(P)]; n=6
    lo.add(V,[(i,i+1,i+1+n,i+n) for i in range(1,5)],[(i/8,j*.4) for j in(0,1) for i in range(n)],(1,v,0)); pl.add(V,[(0,1,1+n,n),(5,0,n,5+n)],[(j*.3,(.2+.5*i/5+int(v*7))/8) for j in(0,1) for i in range(n)],(1,.9,0),smooth=False)
    for e in(0,1): bk.add(V[e*n:e*n+n],[tuple(range(n))[::1 if e else -1]],[(.5+p[0]*4,.4+p[1]*4) for p in P],(1,v,1),smooth=False)
b0=Z(1.75,-1.35) ; tube(lo,[b0+[0,0,-.03],b0+[.01,0,.46]],[.25,.23],16,(1,.3,0),us=2,cap=bk,rough=.12)
ac=Mesh(); hu=nrm((-.62,.09,.78)); hx_=nrm(np.array([-.35,0,-1.])-hu*(hu@np.array([-.35,0,-1.]))); hR=np.stack([hx_,np.cross(-hu,hx_),-hu],1); hp=b0+[.05,0,.445]-hR@np.array([.150,0,.700]); hache(ac,tl,lambda v:hR@v+hp)
for k in range(5):
    for i in range(9-k%2):
        q=np.array([-9.3+0*k,0,0]); y=1.4+i*.17+(k%2)*.08; zz=hgt(-4.4,.2)+.07+k*.145; tube(lo,[(-6.0+r.normal(0,.03),y-1.1,zz),(-5.45+r.normal(0,.03),y-1.1,zz)],r.uniform(.066,.085),7,(1,r.random(),0),cap=bk,rough=.15)
for i in range(16): a=r.uniform(0,6.28); q=r.uniform(.35,1.1); c=Z(1.75+q*math.cos(a),-1.35+q*math.sin(a))+[0,0,.05]; d=nrm((r.normal(),r.normal(),0))*.17; w_=r.uniform(.025,.05); v_=r.random(); (tube(lo,[c-d,c+d],w_,9,(1,v_,0),us=2,cap=bk,rough=.2) if i%3 else quartier(c-[0,0,.02],d,w_*1.9,v_))
# --- abri des Carteaux
RA=rot((0,0,1),AY); za=hgt(*ABRI); 
def AB(x,y,z): return RA@np.array([x,y,z])+[ABRI[0],ABRI[1],za]
def gz(x,y): q=AB(x,y,0); return hgt(q[0],q[1])-za
W2,Dp=2.9,3.0
for x in(-2.9,-.95,1.0,2.9): 
    tube(lo,[AB(x,0,gz(x,0)-.2),AB(x+r.normal(0,.05),.03,1.1),AB(x+r.normal(0,.05),0,2.2)],[.085,.075,.07],9,(1,r.random(),0),rough=.2)
    tube(lo,[AB(x,Dp,gz(x,Dp)-.3),AB(x,Dp,1.65)],[.085,.075],8,(1,r.random(),0),rough=.15)
    tube(lo,[AB(x,-.6,2.33),AB(x,Dp+.4,1.62)],.055,8,(1,r.random(),0),rough=.1,cap=bk)
for y,z in((0,2.27),(Dp,1.74)): tube(lo,[AB(-3.2,y,z-.06),AB(0,y,z-.05),AB(3.2,y,z-.06)],.065,8,(1,.4,0),rough=.15,cap=bk)
for i in range(15): z=.08+i*.125; tube(lo,[AB(-3.05+r.normal(0,.05),Dp-.02,z),AB(0,Dp-.02+r.normal(0,.015),z),AB(3.05+r.normal(0,.05),Dp-.02,z)],[r.uniform(.055,.068)]*3,8,(.8,r.random(),0),rough=.15,cap=bk)
for sx in(-1,1):
    for i in range(16):
        z=.08+i*.125; ye=min(Dp,Dp-(z-1.72)/.20 if z>1.72 else Dp); 
        if ye>.3: tube(lo,[AB(sx*2.9,.08+r.normal(0,.04),z),AB(sx*2.9,ye,z)],r.uniform(.055,.068),8,(.85,r.random(),0),rough=.15,cap=bk)
for i in range(7): z=.75+i*.125; tube(lo,[AB(-2.9,.0,z),AB(-.95,.0,z)],r.uniform(.05,.062),8,(1,r.random(),0),rough=.15,cap=bk)   # claie de façade (photo 04)
for i in range(95): x=r.uniform(-2.9,-.8) if i<60 else r.uniform(1.1,3.1); s=r.uniform(.10,.24); h=r.uniform(0,.55)*(1 if i<60 else .8); y=-.1-r.uniform(0,.55)*(1-h); rock(st,AB(x,y,gz(x,y)+s*.4+h),(s*1.25,s,s*.75),3 if s>.17 else 2,cuts=11)
nw=150
for s in range(7):   # tôles ondulées posées une à une
    x0=-3.45+s*.99; o=r.normal(0,.02,3); VV=[];UU=[]; k=43; yy=np.linspace(-.85,Dp+.65,7)
    for j,y in enumerate(yy):
        for i in range(k): x=x0+i/(k-1)*1.06; VV.append(AB(x+o[0],y+o[1]*2,2.345-(y+.0)*.237+.013*math.sin(x*2*math.pi/.076)+.006*(s%2)+.02*nz((x*1.5,y*1.2,1),1,s*3.))) ; UU.append((x*.55+s*.37,y*.5))
    cn.add(VV,[(j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i) for j in range(6) for i in range(k-1)],UU,(1,r.random(),0))
om=Mesh(); om.add([AB(x,y,2.345-y*.237-.055) for x,y in((-3.4,-.8),(3.45,-.8),(3.45,Dp+.6),(-3.4,Dp+.6))],[(0,1,2,3)],[(0,0)]*4)   # ombre du toit, sans les ondulations
for x,y in((-2.6,.2),(-.3,1.4),(1.8,.1),(2.7,2.0),(-1.6,2.5)): rock(st,AB(x,y,2.345-y*.237+.07),(.15,.13,.08),3)
for i in range(3):  # paillasses et couvertures
    x=-2.0+i*1.6; VV=[AB(x+(a-.5)*.85,1.1+b*1.75,gz(x,2)+.16+.10*math.sin(math.pi*a)**.5*math.sin(math.pi*min(1,b*1.0+.02))**.4+.03*nz((a*4+i,b*6,1))) for b in np.linspace(0,1,14) for a in np.linspace(0,1,9)]
    ch.add(VV,[(b*9+a,b*9+a+1,(b+1)*9+a+1,(b+1)*9+a) for b in range(13) for a in range(8)],[(a/3,b/3) for b in range(14) for a in range(9)],(1,.5+.5*r.random(),0))
# linge sur une corde entre deux troncs, caisses
TA,TB=np.array([-2.55,4.7]),np.array([2.15,5.4]); 
def crate(c,yaw,s=(.62,.4,.34)):
    Rz=rot((0,0,1),yaw); 
    for q in(-1,1):
        for k in range(3): z=s[2]*(k+.5)/3; plank(pl,c+Rz@np.array([0,q*s[1]/2,z]),s[0],s[2]/3-.008,.016,Rz@rot((1,0,0),90),seg=1); plank(pl,c+Rz@np.array([q*s[0]/2,0,z]),s[1],s[2]/3-.008,.016,Rz@rot((0,0,1),90)@rot((1,0,0),90),seg=1)
        for w in(-1,1): plank(pl,c+Rz@np.array([w*(s[0]/2-.05),q*(s[1]/2+.016),s[2]/2]),s[2],.06,.016,Rz@rot((1,0,0),90)@rot((0,0,1),90),seg=1)
    for k in range(3): plank(pl,c+Rz@np.array([0,s[1]*((k+.5)/3-.5),s[2]]),s[0],s[1]/3-.008,.016,Rz,seg=1)
crate(Z(-3.6,1.55),20); crate(Z(-3.55,1.6)+[0,0,.36],-8); crate(Z(-3.0,2.0),55)
# --- ce qui fait un camp habité : linge sur la corde (photo 08), couvercles et marmites (photo 05), paillasses garnies, sacs pendus
rg=kit.rng; seed(77); r=kit.rng; lg,pz=Mesh(),Mesh()
ca,cb=Z(*TA)+[.18,-.10,2.05],Z(*TB)+[-.20,-.12,2.0]; co=lambda t:ca+(cb-ca)*t-[0,0,.34*4*t*(1-t)]; tube(ch,[co(t) for t in np.linspace(0,1,13)],.006,4,(1,.9,0)); ct=nrm(cb-ca); cn_=np.array([-ct[1],ct[0],0.])
def pan(m,t0,L,Hh,forme,v,nx=14,ny=12):   # une pièce de linge pliée sur la corde, plis tombants
    for face in(-1,1):
        V=[];U=[];A=[]
        for j in range(ny+1):
            for i in range(nx+1):
                u,w=i/nx,j/ny; x0,x1=forme(w if face>0 else w*.8); x=(x0+(x1-x0)*u)*L; hh=Hh*(1 if face>0 else .8)*w; p=co(t0+x/np.linalg.norm(cb-ca)); pli=.028*w**.7*math.sin(u*math.pi*5+t0*40+face)+.02*w*nz((x*4,w*3,v*9.),1)
                V.append(p+cn_*(face*(.007+.02*w)+pli)-[0,0,hh-.012*(1-w)]); U.append((u*L,w*Hh)); A.append((1,v,w**1.5))
        F=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]; m.add(V,F if face>0 else [f[::-1] for f in F],U,A)
chem=lambda w:(-.5,.5) if w<.26 else (-.27-.03*w,.27+.03*w)
pan(lg,.24,.95,.72,chem,.85); pan(lg,.47,.62,.50,lambda w:(-.5,.5),.35); pan(ch,.70,1.05,.85,lambda w:(-.5,.5),.8)
for t in(.60,.625): pan(lg,t,.10,.34,lambda w:(-.5,.5) if w<.65 else (-.5,.5+.9*(w-.65)),.1,4,8)
# cuisine : deux marmites empilées sur le fourneau, grands couvercles bombés contre le talus, seau, louche
def marmite(c,R,h,m=irn): lathe(m,c,[(.001,0),(R*.90,0),(R*.97,.02),(R,.05),(R,h-.01),(R*1.05,h),(R*1.05,h+.008),(R*.97,h+.006),(R*.95,.03),(.001,.02)],26); [tube(m,[c+[s*R*math.cos(q),s*R*math.sin(q),h*.72] for q in(0,)]+[c+[s*(R+.045),d_,h*.72+.012] for d_ in(-.045,.045)]+[c+[s*R*.995,.05,h*.72]],.006,5) for s in(-1,1)]
def couvercle(c,Rm,Rr=.40,m=cn): lathe(m,c,[(Rr,0),(Rr*1.01,.010),(Rr*.95,.022),(Rr*.6,.052),(.05,.070),(.001,.071)],28,R=Rm); tube(irn,[np.array(c)+Rm@np.array(q) for q in((-.05,0,.066),(-.045,0,.105),(.045,0,.105),(.05,0,.066))],.007,5)
ps=p0+[-.02,-.05,.68]; marmite(ps,.25,.20); marmite(ps+[.0,.0,.205],.19,.16,cn); couvercle(ps+[0,0,.373],np.eye(3),.19)
for x,y,q,R_,m_ in((1.55,2.62,-58,.36,irn),(5.55,2.35,-62,.33,cn)): e=rot((0,0,1),r.uniform(-14,14))@rot((1,0,0),-q); couvercle(Z(x,y)+[0,0,R_*.86],e,R_,m_)
sx=Z(5.35,1.02); lathe(cn,sx,[(.001,0),(.105,0),(.145,.25),(.152,.255),(.148,.262),(.138,.25),(.100,.02)],20); lathe(cu,sx+[0,0,.19],[(.133,0),(.001,.002)],20); tube(irn,[sx+[.148*math.cos(q),.0,.25+.02*math.sin(q)]+np.array([0,-.10*math.sin(q),0]) for q in np.linspace(0,math.pi,9)],.004,5)
# caisse ouverte de pommes de terre près du fourneau
kc=Z(5.80,.15); s_=(.56,.38,.24)
for q in(-1,1):
    for k in range(2): z=s_[2]*(k+.5)/2; plank(pl,kc+[0,q*s_[1]/2,z],s_[0],s_[2]/2-.008,.014,rot((1,0,0),90),seg=1); plank(pl,kc+[q*s_[0]/2,0,z],s_[1],s_[2]/2-.008,.014,rot((0,0,1),90)@rot((1,0,0),90),seg=1)
V_,F_=ico(2)
for i in range(46): q=kc+[r.uniform(-.22,.22),r.uniform(-.13,.13),.15+r.uniform(0,.085)*(1.1-abs(i%7-3)/5)]; z_=r.uniform(.028,.042); pz.add(V_*np.array([1.35,1,.92])*z_@rot(r.normal(0,1,3),r.uniform(0,180)).T+q,F_,np.zeros((len(V_),2)),(1,r.random(),0))
# paillasses : la paille dépasse, une musette ou un manteau roulé sert d'oreiller
pi_=Mesh()
for i in range(3):
    x=-2.0+i*1.6; c=AB(x,1.98,gz(x,2)+.015)
    for k in range(120):
        e=r.integers(4); u=r.uniform(-1,1); p=np.array([(-.46,.46,u*.45,u*.45)[e]+r.normal(0,.04),(u*.92,u*.92,-.92,.92)[e]+r.normal(0,.05),r.uniform(0,.13)]); a=r.uniform(0,6.28); d=np.array([math.cos(a),math.sin(a),r.normal(0,.25)])*r.uniform(.07,.15); q=nrm(np.cross(d,[0,0,1.]))*.011; b=RA@p+c; f=RA@d; q=RA@q
        pi_.add([b-f-q,b-f+q,b+f+q*.4,b+f-q*.4],[(0,1,2,3)],[(0,0)]*4,(1,r.random(),0),smooth=False)
    tube(ch if i%2 else lg,[AB(x-.27,2.72,gz(x,2.7)+.23),AB(x,2.74,gz(x,2.7)+.25),AB(x+.27,2.71,gz(x,2.7)+.23)],[.075,.095,.075],12,(.9,.15+.3*i,0),rough=.25,cap=ch if i%2 else lg)
def musette(x,z,v):   # sac de toile à rabat, pendu à un clou du mur du fond
    p=lambda a,b,c:AB(x+a,Dp-.10-b,z+c); k=[(-.15,0,-.30),(.15,0,-.30),(.16,0,-.02),(-.16,0,-.02)]; loft(lg,[(0,0,0,.155,.045,5),(.05,0,0,.165,.065,4),(.17,0,0,.160,.055,4),(.26,0,0,.150,.030,4)],16,(1,v,0),T=lambda q:p(q[0],q[1]+.05,q[2]-.32)); loft(lg,[(-.004,0,0,.158,.072,4),(.07,0,0,.166,.070,4),(.105,0,0,.150,.040,4)],16,(1,v*.6,0),T=lambda q:p(q[0],q[1]+.05,q[2]-.155)); tube(lg,[p(-.13,.04,-.06),p(-.04,.02,.20),p(0,.0,.24),p(.04,.02,.20),p(.13,.04,-.06)],.009,5,(1,v*.5,0))
musette(-2.45,1.30,.30); musette(-.75,1.34,.7); musette(1.75,1.28,.15)
def manteau(x,z,v):   # vareuse pendue par le col
    n,mq=17,14; V=[];A=[]
    for j in range(mq):
        w=j/(mq-1); L_=.10+.17*min(1,w*5)**.7+.05*w
        for i in range(n): a=math.pi*2*i/(n-1); V.append(AB(x+L_*math.cos(a)*(1+.10*math.sin(a*5+v*9)*w),Dp-.17-(.05+.07*min(1,w*4))*math.sin(a)*(1+.25*math.sin(a*7)*w),z-.86*w+.03*math.cos(a*2)*(w>.95))); A.append((.55+.45*w,v,0))
    ch.add(V,[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(mq-1) for i in range(n-1)],np.zeros((len(V),2)),A)
    for s in(-1,1): tube(ch,[AB(x+s*.20,Dp-.19,z-.07),AB(x+s*.29,Dp-.22,z-.33),AB(x+s*.27,Dp-.25,z-.62)],[.062,.058,.05],10,(.9,v*.8,0),rough=.35,cap=ch)
manteau(.55,1.50,.1); manteau(-1.55,1.48,.55)
# lanterne pendue à la panne, gamelles au clou
Lh=AB(-.2,1.6,1.62); lathe(irn,Lh,[(.001,0),(.07,0),(.075,.02),(.06,.045),(.035,.055)],14); lathe(irn,Lh+[0,0,.17],[(.036,0),(.05,.015),(.03,.05),(.022,.07),(.001,.075)],14); lathe(br,Lh+[0,0,.055],[(.034,0),(.048,.04),(.046,.08),(.034,.115)],14)
for s in(-1,1): tube(irn,[Lh+[s*.06,0,.03],Lh+[s*.078,0,.10],Lh+[s*.045,0,.20]],.005,5)
tube(irn,[Lh+[-.05,0,.2],Lh+[0,0,.32],Lh+[.05,0,.2]],.003,5); tube(irn,[Lh+[0,0,.32],Lh+[0,0,.55]],.003,4)
for x,z in((2.35,1.25),(2.58,1.18)): lathe(cn,AB(x,Dp-.12,z),[(.001,0),(.085,.0),(.095,.05),(.098,.052),(.088,.048),(.08,.008),(.001,.006)],16,R=RA@rot((1,0,0),90)); tube(cn,[AB(x,Dp-.14,z+.09),AB(x,Dp-.14,z+.24)],.007,5)
# table : couteau et tranches à côté de la miche, cuillers, un quart de fer blanc de plus
kt=top+[.08,1.28,.006]; loft(irn,[(-.10,0,0,.0012,.012,3),(0,0,0,.0012,.012,3),(.055,0,0,.0010,.003,3)],6,axe=0,T=lambda q:kt+rot((0,0,1),35)@np.array([q[0],q[2],q[1]])); loft(tl,[(-.20,0,0,.008,.011,3),(-.10,0,0,.008,.010,3)],8,axe=0,T=lambda q:kt+rot((0,0,1),35)@np.array([q[0],q[2],q[1]])+[0,0,.004])
for i in range(3): loft(cu,[(0,0,0,.055,.040,2.4),(.014,0,0,.055,.040,2.4)],12,(1,.95,0),T=lambda q:top+[.13+.02*i,.98+.035*i,.014*i]+rot((0,0,1),20*i)@q)
for x,y in((.10,-1.18),(-.12,.10)): pot(cn,top+[x,y,0],.042,.08,16)
kit.rng=rg; r=rg
# --- hommes
import perso
P=perso.person; dn=(0,.05,-1)
Q=[]
Q.append(P('cuistot',Z(2.55,.35)+[0,0,-.02],62,{'upperarm01.R':(-.25,-.55,-.8),'lowerarm01.R':(.12,-.95,-.12),'upperarm01.L':(.35,-.1,-.93),'lowerarm01.L':(.05,-.75,-.62),'upperleg01.L':(.13,-.12,-1),'lowerleg01.L':(.03,.10,-1),'upperleg01.R':(-.12,.05,-1),'lowerleg01.R':(-.02,.12,-1)},None,spine=9,sd=1,sleeves=0,head=(0,14)))
Q.append(P('assis',tb+[-.93,-.55,-.0],82,{'upperarm01.R':(-.12,-.62,-.75),'lowerarm01.R':(.35,-.92,.02),'upperarm01.L':(.18,-.70,-.66),'lowerarm01.L':(-.30,-.95,.10),'upperleg01.L':(.16,-1,-.03),'lowerleg01.L':(.02,.10,-1),'upperleg01.R':(-.14,-1,-.05),'lowerleg01.R':(-.02,-.16,-1)},-.41,spine=14,sd=2,head=(-18,10)))
Q.append(P('assis2',tb+[.95,.55,-.0],-86,{'upperarm01.R':(-.15,-.66,-.7),'lowerarm01.R':(.45,-.85,.05),'upperarm01.L':(.2,-.72,-.62),'lowerarm01.L':(-.42,-.85,.12),'upperleg01.L':(.18,-1,-.03),'lowerleg01.L':(.02,-.12,-1),'upperleg01.R':(-.16,-1,-.03),'lowerleg01.R':(-.02,.2,-1)},-.41,spine=16,sd=3,head=(12,6)))
Q.append(P('debout',Z(-7.0,2.7),58,{'upperarm01.R':(-.45,.18,-.87),'lowerarm01.R':(.42,-.42,-.8),'upperarm01.L':(.45,.18,-.87),'lowerarm01.L':(-.42,-.42,-.8),'upperleg01.L':(.2,-.1,-1),'lowerleg01.L':(.05,.06,-1),'upperleg01.R':(-.10,0,-1),'lowerleg01.R':(-.03,.1,-1)},None,spine=2,sd=4,head=(-15,2)))
w=Q[0][1]['finger3-1.R']; cu_=Mesh(); tube(cu_,[w+nrm(w-(f0+[0,0,.5]))*.35+[0,0,.12],w,f0+[-.08,-.03,.46]],.013,7,(1,.6,0))
objs=[S0.build('sol',mat('sol'))]+[m.build(n,mat(n)) for n,m in dict(planche=pl,rondin=lo,bout=bk,bois_tonneau=bw,pierre=st,fer=irn,rouille=rs,manche=tl,tole=cn,braise=cr,brun=cu,verre=br,papier=pa,couverture=ch,terre_cuite=cer,lampe=li,ombre=om,acier=ac,linge=lg,patate=pz,paille=pi_).items() if m.n]
men=[o for q in Q for o in q[0]]+[cu_.build('baton',mat('manche'))]
for o in men:
    if o.data.polygons and len(o.data.polygons)>1500: 
        md=o.modifiers.new('d','DECIMATE'); md.ratio=.55
# --- AO Cycles cuite aux sommets
SCN.render.engine='CYCLES'; SCN.cycles.device='CPU'; SCN.cycles.samples=48; SCN.world=bpy.data.worlds.new('w'); SCN.world.light_settings.distance=1.6; SCN.render.bake.target='VERTEX_COLORS'
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
for o in men: 
    if o.modifiers: me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me
AOs=objs+men
for o in AOs:
    b=o.data.color_attributes.new('AO','FLOAT_COLOR','POINT'); o.data.color_attributes.active_color=b; o.data.color_attributes.render_color_index=1
    for mt in o.data.materials: 
        mt.use_nodes=True
bpy.ops.object.select_all(action='DESELECT')
for o in AOs: o.select_set(True)
bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.bake(type='AO')
for o in AOs:
    c=o.data.color_attributes; k=len(o.data.vertices)*4; a=np.empty(k,'f4'); b=np.empty(k,'f4'); c['AO'].data.foreach_get('color',a); c['Col'].data.foreach_get('color',b); a[0::4]=np.maximum(a[0::4],.55 if o.name.split('.')[0] in('linge','couverture','paille') else 0); b[0::4]*=a[0::4]; c['Col'].data.foreach_set('color',b); print('AO',o.name,len(o.data.polygons),round(float(a[0::4].mean()),2)); c.remove(c['AO'])
    o.data.color_attributes.active_color=c['Col']; o.data.color_attributes.render_color_index=0
def export(obs,f):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f,use_selection=True,export_format='GLB',export_materials='EXPORT',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_apply=False,export_animations=False,export_texcoords=True,export_normals=True)
export(AOs,OUT+'/camp.glb'); export(objs,OUT+'/camp_fw.glb')
# --- arbres
T=[]
for re,s in((True,'re'),(False,'fw')):
    a=arbres
    T+=[*a.spruce('heros1_'+s,19,.215,8.2,2.5,re,11,deadz=(1.3,8.0)),*a.spruce('heros2_'+s,20,.235,8.8,2.6,re,12,deadz=(1.6,8.6))]
    T+=[*a.spruce('grand1_'+s,19,.20,4.6,3.0,re,21,deadz=(1.2,4.6)),*a.spruce('grand2_'+s,16.5,.17,3.2,2.7,re,22,deadz=(.9,3.2)),*a.spruce('grand3_'+s,21,.23,6.2,2.9,re,23,deadz=(1.5,6.2))]
    T+=[*a.spruce('loin1_'+s,18.5,.20,3.6,3.0,re,31,far=True),*a.spruce('loin2_'+s,21,.22,5.4,3.0,re,32,far=True)]
    T+=[*a.spruce('fond1_'+s,18.5,.20,3.6,3.2,re,33,whorl=.95,per=5,far=True),*a.spruce('fond2_'+s,21,.22,5.4,3.2,re,34,whorl=1.0,per=5,far=True)]   # au-delà de 33 m, noyés dans la brume
    T+=[*a.spruce('jeune1_'+s,3.4,.045,.25,1.15,re,41,whorl=.23,per=6),*a.spruce('jeune2_'+s,5.6,.07,.4,1.6,re,42,whorl=.30,per=6),*a.spruce('jeune3_'+s,1.5,.022,.1,.6,re,43,whorl=.14,per=5)]
    T+=[*a.beech('hetre1_'+s,4.2,re,51),*a.beech('hetre2_'+s,2.4,re,52)]
    T+=[*a.fern('fougere1_'+s,re,61),*a.fern('fougere2_'+s,re,62),*a.grass('herbe1_'+s,re,71),*a.grass('herbe2_'+s,re,72,1.4)]
for i in range(3): m=Mesh(); kit.seed(80+i); rock(m,(0,0,0),(1,.85,.62),3,cuts=12,sd=80+i); T.append(m.build(f'bloc{i+1}',mat('pierre')))
m=Mesh(); kit.seed(90)
for i in range(1): tube(m,[(-.5,0,.0),(-.2,.05,.02),(.15,.0,.015),(.5,.09,.0)],[.016,.014,.011,.005],5,rough=.3); tube(m,[(.1,0,.015),(.3,-.14,.03)],[.008,.003],4)
T.append(m.build('brindille',mat('rondin')))
for o in T: print('ARBRE',o.name,len(o.data.polygons),sum(len(p.vertices)-2 for p in o.data.polygons))
export(T,OUT+'/arbres.glb'); export([o for o in T if '_re' not in o.name],OUT+'/arbres_fw.glb')
# --- placements (tirage par rejet)
seed(99); r=kit.rng; pts=[(*TA,.25),(*TB,.25)]; I={}
SUN=nrm([-.80,.60,0])[:2]   # couloir de lumière : le soleil vient du fond gauche
def put(k,x,y,yaw,s,dz=0,tilt=0): I.setdefault(k,[]).append([round(float(q),3) for q in(x,hgt(x,y)+dz,-y,yaw,s,tilt)])
put('heros1',*TA,.4,1); put('heros2',*TB,2.2,1)
def free(x,y,d,cam=True):
    if any(math.hypot(x-a,y-b)<d+c for a,b,c in pts): return False
    q=RA.T@np.array([x-ABRI[0],y-ABRI[1],0]); 
    if abs(q[0])<3.9+d*.3 and -3.2-d*.3<q[1]<Dp+.9+d*.2: return False
    if math.hypot(x-FIRE[0],y-FIRE[1])<2.6+d*.4 or math.hypot(x*1.0,(y+.4)*.8)<3.9+d*.35: return False
    if y<0 and abs(x)<2.2+abs(y)*.35 and y>-9: return False
    return True
for _ in range(9000):
    R=5+50*r.random()**.62; a=r.uniform(0,6.283); x,y=R*math.cos(a),1+R*math.sin(a)
    al=x*SUN[0]+(y-1)*SUN[1]; pe=abs(-x*SUN[1]+(y-1)*SUN[0]); 
    if al>0 and pe<6.3+al*.05 and r.random()<.98: continue   # trouée jusqu'à la lisière
    d=2.1 if R<26 else 3.1
    if not free(x,y,d/2+.2): continue
    pts.append((x,y,d/2)); u=r.random()
    k=('grand1' if u<.38 else 'grand2' if u<.68 else 'grand3') if R<19 else (('loin' if R<33 else 'fond')+('1' if u<.5 else '2'))
    put(k,x,y,r.uniform(0,6.28),r.uniform(.82,1.14),0,r.normal(0,.02))
nt=len(pts)
def scatter(n,ks,sz,d,rmin,rmax,pw=.6,dz=0,dirt=.35,nof=False):
    c=0
    for _ in range(n*12):
        if c>=n: break
        R=rmin+(rmax-rmin)*r.random()**pw; a=r.uniform(0,6.283); x,y=R*math.cos(a),1+R*math.sin(a)
        if path_(x,y)>dirt: continue
        if not nof and not free(x,y,d): continue
        if nof and (math.hypot(x-FIRE[0],y-FIRE[1])<1.2 or abs((RA.T@np.array([x-ABRI[0],y-ABRI[1],0]))[0])<3 and -.7<(RA.T@np.array([x-ABRI[0],y-ABRI[1],0]))[1]<3.2): continue
        if d>.5: pts.append((x,y,d*.5))
        put(ks[r.integers(len(ks))],x,y,r.uniform(0,6.28),r.uniform(*sz),dz,r.normal(0,.05)); c+=1
scatter(46,['jeune1','jeune2','jeune3'],(.75,1.3),.9,7,30,.8); scatter(13,['hetre1','hetre2'],(.8,1.35),.9,6.2,20,.9)
for x,y,k,s in((-4.6,7.6,'jeune2',1),(5.9,4.9,'hetre1',1.1),(-1.2,7.9,'hetre2',1.4),(7.2,1.2,'jeune1',1),(-9.8,.6,'hetre1',1.2),(4.4,7.6,'jeune1',1.2)): put(k,x,y,r.uniform(0,6),s)
scatter(230,['fougere1','fougere2'],(.6,1.25),.25,4.8,26,.8,nof=True); scatter(1500,['herbe1','herbe1','herbe2'],(.6,1.35),.05,3,24,.75,nof=True,dirt=.55)
scatter(260,['bloc1','bloc2','bloc3'],(.05,.30),.05,3.2,26,.8,dz=.0,nof=True,dirt=1.1); scatter(26,['bloc1','bloc2','bloc3'],(.4,1.0),.8,8,30,.7,dz=-.05); scatter(420,['brindille'],(.4,1.5),.02,2.5,20,.8,dz=.01,nof=True,dirt=1.1)
hq=np.round(hs*1000).astype('<i2')
def G(v): return [round(float(v[0]),3),round(float(v[2]),3),round(-float(v[1]),3)]
json.dump(dict(inst=I,h=dict(n=g,ext=ext,mm=base64.b64encode(hq.tobytes()).decode()),feu=G(f0+[0,0,.2]),lampe=G(L+[0,0,.11]),tuyau=G(p0+[.14,.14,2.2]),soleil=[float(SUN[0]),float(-SUN[1])],tetes=[G(q[1]['head']) for q in Q]),open(OUT+'/plan.json','w'),separators=(',',':'))
print('PLACE',nt,{k:len(v) for k,v in I.items()})
bpy.ops.wm.save_as_mainfile(filepath='/tmp/camp.blend')
