"""Habille les hommes du rendu réaliste avec les vêtements et les cheveux de MakeHuman (CC0), retaillés comme sur les photos du maquis :
pantalons hauts et larges, chemises rentrées, pulls à bords serrés, fuseau de ski dans les chaussettes, brodequins lacés."""
import math, numpy as np, hommes as H
from habits import Piece
import plis
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ID=H.ID; nrm=H.nrm; ss=H.ss; NEUTRE=(.008,.992)
# haut (habit, morceaux), chemise dessous (morceaux du même habit), bas (habit, morceau), largeur du bas, cheveux, épaisseur des cheveux
HABITS={
 'Robert':dict(haut=('casualsuit01',None),bas=('casualsuit03',1),large=.34,cheveux='short02',manches=.30,rentre=1,ceinture=1),
 'Marcel':dict(haut=('casualsuit02',(1,)),bas=('casualsuit05',3),large=.30,cheveux='short02',pull=1),
 'Boby':dict(haut=('casualsuit02',(1,)),bas=('casualsuit03',1),large=.42,cheveux='short01',ch=1.0,pull=1,serre=.40,chaussette=1),
 'Susz':dict(haut=('casualsuit03',(0,)),bas=('casualsuit05',3),large=.36,cheveux='short01',rentre=1,ceinture=1,poches=1),
 'Weygand':dict(haut=('casualsuit05',(0,1)),dessous=(2,),bas=('casualsuit03',1),large=.27,cheveux='short04',serre=.21,chaussette=1,echarpe=1),
 'Leon':dict(haut=('elegantsuit01',(1,)),bas=('casualsuit02',0),large=.30,cheveux='short01'),
 'Inconnu':dict(haut=('casualsuit01',None),bas=('casualsuit05',3),large=.32,cheveux='short01',rentre=1,ceinture=1,poches=1)}
def arbre(V,F): return BVHTree.FromPolygons([tuple(q) for q in V],[list(f) for f in F])
def colle(T,V,m,d,plus=False):
    """Ramène les points du masque m (0 à 1) à la distance d du corps T ; plus : seulement ceux qui en sont plus près."""
    V=V.copy()
    for i in np.where(m>.001)[0]:
        q,n,_,_=T.find_nearest(Vector(V[i])); q,n=np.array(q),np.array(n); e=(V[i]-q)@n
        if plus and e>=d: continue
        V[i]+=((q+n*d)-V[i])*m[i]
    return V
def axe_jambe(h,q,y):
    P=np.array([h.J[ID[k+q]] for k in('foot','shin','leg')]); return np.stack([np.interp(y,P[:,1],P[:,c]) for c in(0,2)],1)
def pantalon(h,c,T):
    nom,il=c['bas']; p=Piece('clothes','male_'+nom,h.X0,H.W).garde([il]); V=p.V; y=V[:,1].copy(); top=y.max(); jl=h.J[ID['legL'],1]; hf=h.J[ID['footL'],1]
    for sg,q in((1,'L'),(-1,'R')):
        m=np.where(V[:,0]*sg>0)[0]; a=axe_jambe(h,q,y[m]); d=V[m][:,[0,2]]-a; lg=ss(jl-.02,jl-.34,y[m]); an=np.arctan2(d[:,1],d[:,0]*sg)
        pl=np.array([H.nz((math.cos(t)*1.6,yy*2.2,math.sin(t)*1.6),h.sd*3.1) for t,yy in zip(an,y[m])]); k=1+c['large']*lg*(1+.35*pl)+.05*ss(jl+.02,jl-.1,y[m])
        n=a+d*k[:,None]; n[:,0]=sg*np.maximum(n[:,0]*sg,.004); V[m,0],V[m,2]=n[:,0],n[:,1]
        for y0,am,l_ in((hf+.09,.010,.05),(hf+.17,.007,.06),(h.J[ID['shin'+q],1]+.02,.008,.09)):
            if y0<c.get('serre',0)+.12: continue
            f=np.exp(-((y[m]-y0-.02*np.sin(an+h.sd))/l_)**2); on=np.sin((y[m]-y0)*90+an*1.5+h.sd+y0*40); V[m,0]+=sg*0+np.cos(an)*sg*am*f*on; V[m,2]+=np.sin(an)*am*f*on
        if c.get('serre'):   # golf ou fuseau : le tissu bouffe au-dessus d'un poignet serré
            yc=c['serre']; r0=.052 if yc>.3 else .046; e=np.clip((y[m]-yc)/.24,0,1); b=np.sin(np.pi*e**.62)*(e>0); a=axe_jambe(h,q,y[m]); d=V[m][:,[0,2]]-a; r=np.linalg.norm(d,axis=1); lim=ss(-.05,.42,e)*(e>0); r2=(r0+.004)*(1-lim)+r*(1+.05*b)*lim+.006*(1-lim)*np.sin(an*13)*(e>0)
            n=a+d/r[:,None]*r2[:,None]; V[m,0],V[m,2]=n[:,0],n[:,1]; V[m,1]=np.where(y[m]>yc,y[m]-.018*b,yc-.030)
        else: V[m,1]+=.030*np.clip(d[:,1]/.08,-.25,1)*ss(hf+.10,hf-.01,y[m])   # l'ourlet casse sur la chaussure
    if not c.get('serre'): V[:,1]+=.045*ss(.45,.08,y)   # l'ourlet s'arrête sur la tige du brodequin
    V[:,1]+=.050*ss(top-.10,top,y); w=ss(top-.12,top-.02,y); V=colle(T,V,w*.85,.010); V=colle(T,V,ss(jl-.05,jl+.02,y),.009,True); p.V=V
    # les plis de la laine, tombés dans Blender (plis.py) ; au-dessus d'un poignet serré le tissu bouffe, les plis s'y effacent
    n0=len(p.V); p=plis.tombe(p,nom,'bas',(lambda V:ss(c['serre']+.03,c['serre']+.26,V[:,1])) if c.get('serre') else None)
    if len(p.V)!=n0: p.V=colle(T,p.V,np.ones(len(p.V)),.006,True); y=p.V[:,1].copy()
    if c.get('serre'): p=p.faces([max(y[i] for i in f)>c['serre'] for f in p.F])
    return p
def haut(h,c,T):
    nom,il=c['haut']; p=Piece('clothes','male_'+nom,h.X0,H.W); tout=p
    if nom=='casualsuit01': u=p.uv_ilots(); p=p.faces([np.mean([p.UV[k][j][0] for j in range(len(f))])<.355 or np.mean([p.UV[k][j][0] for j in range(len(f))])>.705 for k,f in enumerate(p.F)])
    else: p=p.garde(list(il)+list(c.get('dessous',())))
    p.z=np.zeros(len(p.V))
    if c.get('dessous'): p.z=np.isin(p.ilot,c['dessous'])*1.
    if nom=='elegantsuit01':   # veste et chemise, sans la cravate ; les blancs du dessin sont la chemise
        u=p.uv_ilots(); ch=np.zeros(len(p.V))
        for k in np.unique(u):
            t=np.where(u==k)[0]; I=np.unique([a for f in t for a in p.F[f]]); g=np.array([c for f in t for c in p.UV[f]]); lo,hi=g.min(0),g.max(0)
            if (hi[1]<.65 and .32<lo[0] and hi[0]<.37) or (lo[1]>.81 and lo[0]>.34 and hi[0]<.5) or (lo[0]>.32 and hi[0]<.40): ch[I]=1
        p.z=ch
    return p,tout.cache
def manche_roulee(h,p,u0):
    """Coupe les manches à la fraction u0 de l'avant-bras, puis pose un revers en trois épaisseurs."""
    V=p.V; ab=np.full(len(V),-1.); 
    for q in'LR': a,b=h.J[ID['for'+q]],h.J[ID['hand'+q]]; m=(p.W[:,ID['for'+q]]+p.W[:,ID['hand'+q]]>.5)&(V[:,0]*(1 if q=='L' else -1)>0); ab[m]=((V[m]-a)@(b-a))/((b-a)@(b-a)); k=m&(ab>u0); V[k]-=(b-a)*(ab[k]-u0)[:,None]
    z=p.z; p.k=ab; ok=[min(ab[i] for i in f)<u0 for f in p.F]; q=p.faces(ok); mp=np.unique([j for k,f in enumerate(p.F) if ok[k] for j in f]); q.z=z[mp]; return q
def revers(h,T,q,u0):
    a,b=h.J[ID['for'+q]],h.J[ID['hand'+q]]; t=nrm(b-a); x=nrm(np.cross(t,[0,0,1.])); y=np.cross(t,x); n=22; VV=[]; R=[]; c=a+(b-a)*(u0-.05)
    for j in range(n): d=x*math.cos(2*math.pi*j/n)+y*math.sin(2*math.pi*j/n); g=T.ray_cast(Vector(c+d*.2),Vector(-d)); R.append(np.linalg.norm(np.array(g[0])-c) if g[0] else .05)
    R=np.minimum(np.array(R),.075); R=(R+np.roll(R,1)+np.roll(R,-1))/3; pr=[(.03,-.012),(.055,.001),(.04,.007),(0,.010),(-.055,.010),(-.075,.006),(-.07,.010),(-.10,.014),(-.17,.013),(-.20,.009),(-.205,.002)]
    for du,e in pr:
        for j in range(n): an=2*math.pi*j/n; d=x*math.cos(an)+y*math.sin(an); w=.003*H.nz((math.cos(an)*2,du*30,math.sin(an)*2),h.sd); VV.append(a+(b-a)*(u0+du+.012*math.sin(an*2+h.sd))+d*(R[j]+e+w))
    h.add('haut',VV,[(i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n) for i in range(len(pr)-1) for j in range(n)],(1,.5,0),'for'+q)
def cheveux(h,c,T,coiffe):
    q=Piece('hair',c['cheveux'],h.X0,H.W); ymax=h.X0[:13380,1].max()
    if c['cheveux']=='short01':   # deux voiles de poils posés sur les tempes : de près, un peigne clair en travers de la tête
        i=q.uv_ilots(); m=np.array([np.mean(u,0) for u in q.UV]); g={k:m[i==k].mean(0) for k in np.unique(i)}; q=q.faces([not((.03<g[k][0]<.20 or .50<g[k][0]<.68) and .39<g[k][1]<.55 and (i==k).sum()<60) for k in i])
    q.V=colle(T,q.V,np.ones(len(q.V)),.0024,True)   # la racine des pattes et de la nuque ne passe plus sous la peau
    if coiffe=='arriere': m=1-np.array([1. if v[2]>h.t.c[2]+.030-(v[1]-h.t.c[1])*.25 or v[1]<h.t.oeil[1]+.02 else 0. for v in q.V]); q.V=colle(T,q.V,m,.002)
    elif coiffe: q.V=colle(T,q.V,ss(ymax-.088,ymax-.062,q.V[:,1]),.003); q.V=colle(T,q.V,np.ones(len(q.V))*.35*ss(ymax-.14,ymax-.09,q.V[:,1]),.005)
    return q
def moustache(t):
    """La moustache du vieux, poil par poil : un fond mince, puis des mèches plates couchées du nez vers les commissures. Chaque mèche suit la peau à sa racine."""
    al=np.random.RandomState(11); t.moustache0(1.,.62); VV=[]; FF=[]; AA=[]; RR=[]
    for k in range(620):
        sg=1 if k%2 else -1; u=al.beta(1.05,1.25); v=al.uniform(0,1); x0=t.bl*1.02*u; y0=t.hl+.0030+.0150*v*(1-.45*u)-.0105*u**2; an=np.radians(14+50*u**.8+al.normal(0,7)); lo=(.0105+.0060*(1-v)*(1-u)+.0040*u)*al.uniform(.75,1.15); la=al.uniform(.00042,.00075); ro=al.normal(0,.5); ep=.0016+.0034*(1-v*.55)*math.sin(math.pi*min(1,.30+.55*(1-u)))+al.uniform(0,.0010); b=len(VV); n=5; P=[]; z0=t.h.surf((sg*x0,t.hl+.003-.0105*u**2,.6),(0,0,-1),0)[2]
        for i in range(n):
            s=i/(n-1); a=an+.55*s*(.4+u); x=sg*(x0+lo*s*math.sin(a)); y=y0-lo*s*math.cos(a); p=t.h.surf((x,y,.6),(0,0,-1),0); z=min(p[2],z0+.0035) if p is not None else (P[-1][2] if P else z0)   # sous le nez, on reste sur la lèvre
            if P and z<P[-1][2]-.0022: z=P[-1][2]-.0022   # au bord de la lèvre la mèche passe devant, elle ne rentre pas dans la bouche
            P.append(np.array([x,y,z]))
        for i in range(n):
            s=i/(n-1); d=H.nrm(P[min(i+1,n-1)]-P[max(i-1,0)]); c=H.nrm(np.cross(d,[0,0,1.])); w=la*(1 if s<.5 else 1-.80*(s-.5)*2); c=c*math.cos(ro)+np.array([0,0,1.])*math.sin(ro); z=ep*math.sin(math.pi*(.12+.60*s))
            for q in(-1,1): VV.append(P[i]+c*w*q+[0,0,z]); AA.append((1,(k*.618)%1,0)); RR.append(P[0])
        FF+=[(b+i*2,b+i*2+1,b+i*2+3,b+i*2+2)[::sg] for i in range(n-1)]
    t.h.add('poil',VV,FF,np.array(AA),'head',morph=np.array(RR))
def sourcils(h):
    """Une bande de peau par sourcil, qui suit le front ; les poils sont dans la texture (sourcils.webp, dessinée par habits_tex.py)."""
    ep,ang,ht=(*h.sc,0.)[:3]; h.uvf['sourcils']=[]; n=12
    for sg,e in((1,h.oeilL),(-1,h.oeilR)):
        VV=[]
        for i in range(n):
            u=i/(n-1); x=e[0]+sg*(-.0185+.047*u); y=e[1]+.0172+ht+.0036*math.sin(math.pi*min(1,u*.95+.05))+(ang+.0035)*(u-.35)-.0065*max(0,u-.6)/.4
            for a in(-1,-.33,.33,1): g=h.surf((x,y+a*ep*3.0,.6),(0,0,-1),.0016); VV.append(g if g is not None else np.array([x,y,e[2]]))
        F=[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(n-1) for j in range(3)]; uv=lambda k:((k//4)/(n-1),(k%4)/3); F=F if sg>0 else [f[::-1] for f in F]
        h.add('sourcils',VV,F,(1,.5,0),'head',morph=True); h.uvf['sourcils']+=[[uv(k) for k in f] for f in F]
def brodequin(h,q,haut_=.165):
    """Chaussure montante cousue tranche par tranche, du sol à la cheville, avec semelle et lacets."""
    sg=1 if q=='L' else -1; X=h.X0; m=(X[:,1]<.10)&(X[:,0]*sg>0)&(np.arange(len(X))<13380); P=X[m][:,[0,2]]; b=X[m&(X[:,1]<.03)][:,[0,2]] if False else P; tal=h.J[ID['foot'+q]][[0,2]]; d=h.J[ID['toe'+q]][[0,2]]-tal; d/=np.linalg.norm(d); l=np.array([d[1],-d[0]])
    u=(P-tal)@d; v=(P-tal)@l; u0,u1=u.min()-.006,u.max()+.016; L=u1-u0; n=30; VV=[]; AA=[]; v0=np.median(v[(u>u1-.10)&(u<u1-.05)])
    ch=h.J[ID['foot'+q]]; tr=[(.0,.004,1),(.004,.007,1),(.018,.007,1),(.0205,.0065,1),(.0215,.001,0),(.030,.0,0),(.040,-.001,0),(.052,-.001,0),(.064,.0,0),(.078,.0,0),(.092,.0,0),(.108,.0,0),(.128,.001,0),(.150,.002,0),(haut_,.003,0),(haut_+.004,.0,0),(haut_-.012,-.006,0)]
    av=np.array([[0,1],[.022,1],[.034,.985],[.046,.93],[.058,.80],[.072,.665],[.088,.56],[.105,.50],[.13,.47],[.18,.47]])
    for y,e,sem in tr:
        f=np.interp(y,av[:,0],av[:,1])*L; r0=.004*math.sin(min(1,y/.08)*math.pi); mi=(f+r0)/2+u0; 
        for j in range(n):
            a=2*math.pi*j/n; ca,sa=math.cos(a),math.sin(a); uu=mi+(f/2-r0/2+e)*np.sign(ca)*abs(ca)**.86; t=(uu-u0)/L
            lar=np.interp(t,[-.05,0,.08,.22,.42,.70,.86,.96,1.04],[.018,.024,.032,.034,.036,.049,.044,.030,.014]); hau=np.interp(y,[0,.03,.06,.09,.13,.2],[1,1,.90,.86,.98,1.05]); w=(lar*hau+e)*np.sign(sa)*abs(sa)**.72
            if y>.09: w=np.sign(sa)*abs(sa)**.9*(.040+.05*(y-.09)+e)
            off=np.interp(t,[0,.3,.75,1],[0,0,v0,v0*.8])*(1-ss(.05,.10,y)); pl=.0022*H.nz((uu*40,y*55,w*40),h.sd)*(0 if sem else 1)*(1+1.5*math.exp(-((t-.60)/.08)**2)); g=tal+d*(uu+pl)+l*(w*(1+pl*8)+off); VV.append([g[0],y+.002,g[1]]); AA.append((1,min(max(t,.01),.99),1 if sem else 0))   # la deuxième valeur : du talon (0) à la pointe (1), pour les coutures
    N=len(tr); F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(N-1) for j in range(n)]+[tuple(range(n))[::-1]]; VV=np.array(VV)
    if np.cross(VV[F[60][2]]-VV[F[60][0]],VV[F[60][3]]-VV[F[60][1]])@(VV[F[60][0]]-VV[60:90].mean(0))<0: F=[f[::-1] for f in F]
    def poids(V): W=np.zeros((len(V),H.NJ)); u=(V[:,[0,2]]-tal)@d; t=ss(.105,.150,u)*ss(.09,.05,V[:,1]); s=ss(.10,.17,V[:,1])*.75; W[:,ID['toe'+q]]=t; W[:,ID['shin'+q]]=s*(1-t); W[:,ID['foot'+q]]=1-W.sum(1); return W
    h.add('cuir',VV,F,np.array(AA),poids(VV)); T=arbre(VV,F)
    for k in range(6):   # lacets
        yy=.052+k*.020; Q=[]
        for s_ in np.linspace(-1,1,7):
            c=tal+l*(s_*.019+np.interp(yy,[.05,.1],[v0*.5,0])); o=np.array([c[0],yy+.05,c[1]])+np.array([d[0],0,d[1]])*.22; g=T.ray_cast(Vector(o),Vector((-d[0],-.22,-d[1])).normalized()); 
            if g[0]: Q.append(np.array(g[0])+np.array([d[0],.5,d[1]])*.0022)
        if len(Q)>3: Q=np.array(Q); n0=len(h.parts['cuir']); h.tube('cuir',Q,.0019,5,(1,.5,.5)); V_,F_,A_,_,M_=h.parts['cuir'][-1]; h.parts['cuir'][-1]=(V_,F_,A_,poids(V_),M_)
def col_pull(h,T,U):
    """Col en côtes roulées : il part du bord de l'encolure du pull et monte au ras du cou."""
    n=h.J[ID['neck']]; ar={}
    for f in U.F:
        for a,b in zip(f,f[1:]+f[:1]): k=(min(a,b),max(a,b)); ar[k]=ar.get(k,0)+1
    B=np.array([U.V[i] for i in {i for k,v in ar.items() if v==1 for i in k} if abs(U.V[i,0])<.13 and U.V[i,1]>n[1]-.16]); c=np.array([0,0,n[2]-.002]); an=np.arctan2(B[:,0],B[:,2]-c[2]); K=56; VV=[]; P=[]
    for k in range(K): a=2*math.pi*k/K; w=np.exp(-(np.angle(np.exp(1j*(an-a)))/.16)**2)+1e-9; P.append((B*w[:,None]).sum(0)/w.sum())
    P=np.array(P); D=nrm((P-c)*[1,0,1]); r0=np.linalg.norm((P-c)[:,[0,2]],axis=1); H_=P[:,1]; rc=[]; yh=n[1]+.004-.012*np.clip(D[:,2],0,1)+.010*np.clip(-D[:,2],0,1); yh=np.maximum(yh,H_+.012)
    for k in range(K): o=np.array([0,yh[k],c[2]]); g=T.ray_cast(Vector(o+D[k]*.2),Vector(-D[k])); rc.append(np.linalg.norm((np.array(g[0])-o)[[0,2]]) if g[0] else .062)
    rc=np.array(rc)
    for _ in range(5): rc=np.maximum(rc,(np.roll(rc,1)+2*rc+np.roll(rc,-1))/4)
    rc=np.minimum(rc+.013+.005*np.clip(D[:,2],0,1),r0+.004)
    for t,e,dy in((-.10,.004,-.008),(0,.0045,.001),(.33,.005,0),(.66,.0055,0),(1,.0055,0),(1.06,.002,.004),(1.02,-.004,.003),(.75,-.006,0)):
        u=min(max(t,0),1); r=r0*(1-u)+rc*u+e; y=H_+(yh-H_)*u+dy
        for k in range(K): VV.append(c+D[k]*r[k]+[0,y[k],0])
    h.add('haut',VV,[(i*K+k,i*K+(k+1)%K,(i+1)*K+(k+1)%K,(i+1)*K+k) for i in range(7) for k in range(K)],(1,(h.sd*.37)%1,.5),H.W[[int(((h.X0[:13380]-v)**2).sum(1).argmin()) for v in np.array(VV)]])
def beret(h,ymax):
    """Béret basque : un bord étroit posé droit, la calotte souple qui retombe d'un côté."""
    X=h.X0; b=X[(X[:,1]>ymax-.075)&(X[:,1]<ymax-.045)&(np.arange(len(X))<13380)]; lo,hi=b.min(0),b.max(0); c=(lo+hi)/2; e=(hi-lo)/2; sg=1 if h.sd%2 else -1; R_=H.rot((0,0,1),sg*-.15)@H.rot((1,0,0),-.17); K=44; VV=[]; o=np.array([c[0],ymax-.062,c[2]])
    for r,y in((.004,-.016),(.008,-.015),(.009,-.004),(.010,.003),(.016,.005),(.025,.007),(.030,.015),(.028,.025),(.019,.038),(.004,.050),(-.022,.060),(-.050,.066),(-.074,.066)):
        for k in range(K):
            a=2*math.pi*k/K; s_,c_=math.sin(a),math.cos(a); m=np.clip((r-.006)/.03,0,1) if y>.004 else 0; t=max(0,s_*sg); pend=(t**1.4)*m*1.25; w=H.nz((s_*1.7,y*20,c_*1.7),h.sd*5)
            q=np.array([(e[0]+r+.026*pend+.007*w*m)*s_,y-.034*pend+(.006*w+.004*math.sin(a*3+h.sd))*(y>.012)-.006*max(0,c_)*m,(e[2]+r+.006*w*m)*c_]); q+=np.array([sg*.010,0,-.008])*(y>.004); VV.append(R_@q+o)
    n=13; F=[(i*K+k,i*K+(k+1)%K,(i+1)*K+(k+1)%K,(i+1)*K+k) for i in range(n-1) for k in range(K)]+[tuple((n-1)*K+k for k in range(K))]; h.add('coiffe',VV,F,(1,.5,0),'head'); q=o+R_@np.array([sg*.010,.066,-.008]); h.tube('coiffe',[q,q+R_@np.array([.001,.005,0])],.0020,5,(1,.5,0),'head')
def bretelles(h,y0):
    """Deux bandes de cuir ; la bande entière, bords compris, est reposée sur la chemise après lissage : aucun bout ne passe dessous."""
    top=h.J[ID['neck'],1]-.01; ax=h.J[ID['spine']]; T=h.tree; Q0=[]; Vh,Fh,Ah,Wh=h.parts['haut'][0][:4]
    def suit(P):   # la bande suit la chemise qu'elle touche : poids des points voisins, les mêmes sur toute la largeur, adoucis le long
        P=np.asarray(P); d=((P[:,None]-Vh[None])**2).sum(2); i=np.argsort(d,1)[:,:6]; w=1/(np.take_along_axis(d,i,1)+1e-5); W=(Wh[i]*w[:,:,None]).sum(1)/w.sum(1)[:,None]
        for _ in range(4): W[1:-1]=(W[:-2]+2*W[1:-1]+W[2:])/4
        return np.repeat(W/W.sum(1,keepdims=True),4,0)
    def pose(p,d,e):   # p : un point proche ; d : vers l'extérieur
        g=T.ray_cast(Vector(p+d*.12),Vector(-d)); return np.array(g[0])+d*e if g[0] and g[3]<.2 else p
    for sg in(-1,1):
        P=[]
        for y in np.linspace(y0,top,9): x=sg*(.075+.02*(y-y0)/(top-y0)); q=h.surf((x,y,.6),(0,0,-1),.006); P+=[q] if q is not None else []
        for a in np.linspace(35,145,6): r=math.radians(a); d=np.array([0,math.sin(r),math.cos(r)]); q=h.surf(np.array([sg*.098,top-.06,0])+d*.5,-d,.006); P+=[q] if q is not None else []
        for y in np.linspace(top-.02,y0+.13,8): x=sg*(.095-.083*(top-y)/(top-y0-.13)); q=h.surf((x,y,-.6),(0,0,1),.006); P+=[q] if q is not None else []
        P=np.array(P); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=64; e=np.linspace(0,L[-1],n); P=np.array([np.interp(e,L,P[:,k]) for k in range(3)]).T
        for _ in range(6): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
        VV=[]
        for i in range(n):
            t=nrm(P[min(i+1,n-1)]-P[max(i-1,0)]); d=nrm(P[i]-np.array([P[i][0]*.8,min(P[i][1],top-.07),ax[2]])); d=nrm(d-t*(d@t)); w=nrm(np.cross(t,d))*.0125
            m=max((pose(P[i]+w*k,d,0)-P[i])@d for k in(-1,-.5,0,.5,1)); VV+=[P[i]+w*k+d*(m+z) for k,z in((-1,.0),(-.9,.0055),(.9,.0055),(1,.0))]
        h.add('cuir',VV,[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(n-1) for j in range(3)],(1,.5,0),suit(P)); Q0.append(VV[-4:])
    # patte de cuir en bas du dos, puis une seule bande jusqu'à la ceinture
    VV=[];Y=np.linspace(y0+.150,y0-.01,12)
    for i,y in enumerate(Y):
        l=np.interp(y,[y0+.085,y0+.115,y0+.150],[.013,.026,.022]); z=[h.surf((x,y,-.6),(0,0,1),.0) for x in(-l,0,l)]; z=min(q[2] for q in z if q is not None); VV+=[[-l,y,z],[-l*.94,y,z-.0085],[l*.94,y,z-.0085],[l,y,z]]
    F=[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(11) for j in range(3)]; VV=np.array(VV); a=VV[F[1][1]]-VV[F[1][0]]; b=VV[F[1][2]]-VV[F[1][1]]; F=F if np.cross(a,b)[2]<0 else [f[::-1] for f in F]; h.add('cuir',VV,F,(1,.5,0),suit(VV.reshape(-1,4,3).mean(1)))
def echarpe(h,T,Tv):
    """Écharpe claire enroulée deux fois et rentrée dans la veste (photo v06)."""
    n=h.J[ID['neck']]; c0=np.array([0,n[1]+.002,n[2]+.004]); K=48
    for t,(dy,e,r) in enumerate(((0,.018,.021),(.024,.014,.017))):
        P=[]
        for k in range(K):
            a=2*math.pi*k/K; d=np.array([math.sin(a),0,math.cos(a)]); o=c0+[0,dy-.016*math.cos(a)+.006*math.sin(a*2+t*2),0]; g=T.ray_cast(Vector(o+d*.22),Vector(-d)); q=np.array(g[0]) if g[0] else o+d*.065; R=min(np.linalg.norm((q-o)[[0,2]]),.082); P.append(o+d*(R+e+.003*math.sin(a*3+t)))
        P=np.array(P)
        for _ in range(3): P=(np.roll(P,1,0)+2*P+np.roll(P,-1,0))/4
        m=16; VV=[]
        for k in range(K):
            tg=nrm(P[(k+1)%K]-P[k-1]); ou=nrm((P[k]-c0)*[1,0,1]); up=np.array([0,1,0])
            for j in range(m): b=2*math.pi*j/m; f=1+.13*math.sin(b*4+k*.24+t*2); VV.append(P[k]+ou*math.cos(b)*r*.55*f+up*math.sin(b)*r*f)
        h.add('foulard',VV,[(k*m+j,k*m+(j+1)%m,((k+1)%K)*m+(j+1)%m,((k+1)%K)*m+j)[::-1] for k in range(K) for j in range(m)],(1,.5,0),'neck')
    for x0,x1,lo in((.018,.040,.20),(-.022,-.030,.17)):
        VV=[];K=9
        for i in range(K):
            y=n[1]-.004-lo*i/(K-1); x=x0+(x1-x0)*i/(K-1); w=.020+.010*i/(K-1)
            for j in range(7): u=j/3-1; g=Tv.ray_cast(Vector((x+u*w,y,.6)),Vector((0,0,-1))); z=g[0][2] if g[0] else .1; VV.append([x+u*w,y,max(z,n[2]+.05 if i<1 else 0)+.007+.005*math.cos(u*5+i*.4+x0*90)+(.012 if i==0 else 0)])
        h.add('foulard',VV,[(i*7+j,(i+1)*7+j,(i+1)*7+j+1,i*7+j+1) for i in range(K-1) for j in range(6)],(1,.5,0),'chest')
def sans_doublure(h,p):
    """Ôte la doublure des manches (le tissu replié à l'intérieur), sauf les deux derniers centimètres : serrée contre la peau, elle ressortait à travers la manche."""
    N=p.normales(); ote=np.zeros(len(p.V),bool)
    for q in'LR':
        b,c=h.J[ID['for'+q]],h.J[ID['hand'+q]]; d=c-b; t=((p.V-b)@d)/(d@d); R=nrm(p.V-b-t[:,None]*d); ote|=(p.W[:,[ID[k+q] for k in('arm','for','hand')]].sum(1)>.6)&(t>.05)&(t<.98)&((N*R).sum(1)<-.2)
    k=[not all(ote[i] for i in f) for f in p.F]; mp=np.unique([j for a,f in enumerate(p.F) if k[a] for j in f]); z=p.z[mp]; q=p.faces(k); q.z=z; return q
def habiller(h,coiffe):
    c=HABITS[h.nom]; X=h.X0; corps=[f for f,g in zip(H.F,H.FT) if g=='body']; T=arbre(X,corps); vis={frozenset(h.idv[i] for i in f) for f in h.parts['visage'][0][1]}
    for m in('haut','bas','cheveux','cuir','metal','foulard','chaussette','peau'): h.parts.pop(m,None)
    h.uvf={'visage':h.uvf['visage']}
    def pose(mt,p,z=None,M=None): z=np.zeros(len(p.V)) if z is None else z; h.add(mt,p.V,p.F,np.c_[np.ones(len(p.V)),np.full(len(p.V),(h.sd*.37)%1),z],p.W,M); h.uvf.setdefault(mt,[]).extend(p.UV)
    P=pantalon(h,c,T); U,cache=haut(h,c,T); U=plis.tombe(U,c['haut'][0],'haut'); U.V=colle(T,U.V,(U.z<.5)*1.,.0075,True)   # aucun pli ne rentre dans la peau
    U=sans_doublure(h,U)
    if c.get('manches'): U=manche_roulee(h,U,c['manches'])
    U.V=colle(T,U.V,ss(h.J[ID['neck'],1]-.10,h.J[ID['neck'],1]-.05,U.V[:,1])*(np.abs(U.V[:,0])<.12),.0075,True)   # le col ne touche pas la peau
    yt=P.V[:,1].max(); y=U.V[:,1]; cw=U.W[:,[ID[k] for k in('hips','spine','chest','legL','legR')]].sum(1)>.6
    if c.get('rentre'):
        U.V=colle(T,U.V,cw*ss(yt-.005,yt-.045,y),.003); g=cw*ss(yt+.02,yt-.015,y); U.W=U.W.copy()
        for i in np.where(g>0)[0]: U.W[i]=(1-g[i])*U.W[i]+g[i]*P.W[((P.V-U.V[i])**2).sum(1).argmin()]   # sous la ceinture, la chemise suit le pantalon
        k=[max(y[i] for i in f)>yt-.06 or not cw[f[0]] for f in U.F]; mp=np.unique([j for a,f in enumerate(U.F) if k[a] for j in f]); z=U.z[mp]; U=U.faces(k); U.z=z
    else:
        U.V=colle(T,U.V,cw*(U.z<.5)*ss(1.16,1.04,y),.020,True)
        if c.get('pull'):   # côtes serrées à la taille, un peu de tissu qui retombe au-dessus
            b=y[cw].min(); U.V=colle(T,U.V,cw*ss(b+.050,b+.030,y)*.8,.016); s=cw*np.exp(-((y-b-.085)/.03)**2); U.V+=U.normales()*s[:,None]*.010
    if c.get('pull'): b=y[cw].min(); U.z=np.where((cw&(U.V[:,1]<b+.055)),.5,0)
    pose('bas',P); pose('haut',U,U.z); h.id0=U.id0
    # peau visible : ce que les habits ne cachent pas
    cache=cache.copy(); yy=X[:,1]; av=H.w_('forL','forR','handL','handR','fingL','fingR','tipL','tipR','pouL','pouR','pobL','pobR')>.5
    if c.get('manches'):
        for q in'LR': a,b=h.J[ID['for'+q]],h.J[ID['hand'+q]]; m=(W_:=H.W[:,ID['for'+q]])>.5; cache[m&(((X-a)@(b-a))/((b-a)@(b-a))>c['manches']-.12)]=False
    V_=h.parts['visage'][0][0]; m=np.linalg.norm(h.X[h.idv]-X[h.idv],axis=1)>.006; m|=X[h.idv][:,1]<h.J[ID['neck'],1]+.05; V_[m]=X[h.idv][m]   # le bas du cou n'est plus gonflé avec l'ancien col
    cache[(yy>h.J[ID['neck'],1]-.10)&(np.abs(X[:,0])<.12)]=False
    cache|=(yy<1.0)&~av; F=[f for f in corps if frozenset(f) not in vis and not all(cache[i] for i in f)]; ids=np.unique([i for f in F for i in f]); mp={i:k for k,i in enumerate(ids)}; cs={id(f):[H.VT[k] for k in H.UVF[id(f)]] for f in F}
    h.add('peau',X[ids],[[mp[i] for i in f] for f in F],(1,.5,0),H.W[ids]); h.uvf['peau']=[cs[id(f)] for f in F]
    TV=arbre(np.r_[U.V,P.V],U.F+[[i+len(U.V) for i in f] for f in P.F]); mU=U.W[:,[ID[k] for k in('hips','spine','chest','neck','clavL','clavR')]].sum(1)>.5; h.tree=TV; h.treeT=arbre(np.r_[U.V,P.V],[f for f in U.F if all(mU[i] for i in f)]+[[i+len(U.V) for i in f] for f in P.F])
    for q in'LR':
        brodequin(h,q)
        if c.get('manches'): revers(h,arbre(U.V,U.F),q,c['manches'])
        if c.get('chaussette'):   # chaussette de laine, revers roulé sur la chaussure
            yc=c['serre']; V=[]; Y=[.12,.150,.168,.180,.186,.172,.158,.152,.160,.20]+list(np.linspace(.23,yc+.025,8)) if yc>.3 else [.12,.150,.168,.180,.186,.172,.158,.152,.160,.19,.205,.225]; E=[-.004,.004,.013,.015,.010,.018,.018,.010,.006,.004]+[.004]*(len(Y)-10); n=26
            for y_,e in zip(Y,E):
                a=axe_jambe(h,q,np.array([y_]))[0]; o=np.array([a[0],y_,a[1]])
                for j in range(n): t=2*math.pi*j/n; d=np.array([math.cos(t),0,math.sin(t)]); g=T.ray_cast(Vector(o+d*.16),Vector(-d)); r=max(.034,min(.075,np.linalg.norm(np.array(g[0])-o) if g[0] else .04)); V.append(o+d*(r+e+.004+.0015*H.nz((math.cos(t)*3,y_*40,math.sin(t)*3),h.sd)))
            h.add('chaussette',V,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)[::-1] for i in range(len(Y)-1) for j in range(n)],(1,.5,0),'shin'+q)
    if c.get('pull'): col_pull(h,T,U)
    if c.get('ceinture'): h.ceinture(yt-.022)
    if 'bretelles' in h.extra: bretelles(h,yt-.02)
    if c.get('poches'): h.poches()
    if c.get('echarpe'): echarpe(h,T,TV)
    if coiffe=='beret': h.parts.pop('coiffe'); beret(h,X[:13380,1].max())
    if coiffe=='casquette': h.parts['coiffe']=[(V-np.array([0,.003,0]),)+tuple(r) for V,*r in h.parts['coiffe']]
    V0=h.parts['visage'][0][0]; h.parts['cils']=[(np.array([v+(V0[((V0-v)**2).sum(1).argmin()]-v)*.55 for v in V]),)+tuple(r) for V,*r in h.parts['cils']]   # cils courts
    pose('cheveux',cheveux(h,c,T,coiffe)); h.tree=arbre(X,corps); sourcils(h)
