"""Visages et cheveux : fards peints par sommet, ligne de cheveux nette, mèches taillées, sourcils et moustache.
Rien n'est texturé : le shader seuille des distances peintes, donc les bords restent nets de près."""
import math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
nrm=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
# les expressions exportées en formes clés, dans cet ordre (lu par src/hommes.js)
EXPR={'clin':{'eye-left-closure':1,'eye-right-closure':1},'ouvre':{'mouth-open':1},'sourire':{'mouth-corner-puller':1,'eye-left-slit':.35,'eye-right-slit':.35},'leve':{'eyebrows-left-up':1,'eyebrows-right-up':1},'fronce':{'eyebrows-left-down':1,'eyebrows-right-down':1},'arrondi':{'mouth-protusion':1}}
class Tete:
    """Repères d'une tête : yeux, bouche, sommet, oreilles, et distance à la ligne de cheveux."""
    def __init__(t,h,X,F,tete,cible,ech,ligne):
        t.h=h; t.X=X; d=lambda n:np.linalg.norm(cible(n),axis=1); q=lambda a:a/(np.percentile(a[a>1e-6],96))
        body=np.zeros(len(X),bool); body[:13380]=True
        t.levre=np.clip(q(np.maximum(q(d('mouth-lowerlip-volume-incr')),q(d('mouth-upperlip-volume-incr')))),0,1)*body
        t.joue=np.clip(q(d('l-cheek-volume-incr')+d('r-cheek-volume-incr')),0,1)*body; t.nez=np.clip(q(d('nose-volume-incr')),0,1)*body
        oe=d('l-ear-wing-incr')+d('r-ear-wing-incr'); t.oreille=(oe>.02*oe.max())&body
        l=X[t.levre>.5]; t.b=np.array([0,l[:,1].mean(),l[:,2].max()]); t.bl=np.abs(l[:,0]).max(); t.hl=l[:,1].max()
        o=X[t.oreille]; t.o0,t.o1=o[:,1].min(),o[:,1].max(); t.oz=o[:,2].mean(); T=X[tete&body]; t.haut=T[:,1].max(); t.menton=T[(np.abs(T[:,0])<.02)&(T[:,2]>t.b[2]-.03)][:,1].min()
        t.oeil=(h.oeilL+h.oeilR)/2; crane=T[T[:,1]>t.oeil[1]]; t.c=np.array([0,t.oeil[1]+.012,(crane[:,2].min()+crane[:,2].max())/2])
        t.tree=BVHTree.FromPolygons([tuple(p) for p in X],[f for f in F if all(tete[i] and body[i] and not t.oreille[i] for i in f)])
        t.F=[f for f in F if all(tete[i] and body[i] and not t.oreille[i] for i in f)]; t.ligne=ligne; o=o-t.c; t.a0=np.degrees(np.arctan2(np.abs(o[:,0]),o[:,2])); t.a0,t.a1=np.percentile(t.a0,4),np.percentile(t.a0,96); v=X-t.c; print(h.nom,'oreille',t.a0.round(),t.a1.round(),(t.o0-t.b[1]).round(3),(t.o1-t.oeil[1]).round(3)); az=np.degrees(np.abs(np.arctan2(v[:,0],v[:,2])))
        y=t.yl(az); s=(X[:,1]-y); s[t.oreille]=-.03; s[~(tete&body)]=-.03; t.chev=np.clip(s/.06+.5,0,1)
        # barbe : sous une ligne qui va du nez aux pattes, au-dessus de la gorge
        hau=np.interp(az,[0,12,26,48,t.a0-14,t.a0],[t.hl+.014,t.hl+.012,t.b[1]+.010,t.b[1]+.006,t.o0+.022,t.o0+.030]); bas=np.interp(az,[0,40,t.a0],[t.menton-.022,t.menton-.012,t.o0-.030]); s=np.minimum(hau-X[:,1],X[:,1]-bas); s[(az>t.a0+1)|t.oreille|~(tete|(X[:,1]>t.menton-.06))|~body]=-.03; t.barbe=np.clip(s/.06+.5,0,1)
        for i in np.where(body&(np.abs(X[:,0])<t.bl*.90)&(np.abs(X[:,1]-t.b[1])<.020)&(X[:,2]>t.b[2]-.075)&(X[:,2]<t.b[2]))[0]:   # intérieur de la bouche : caché derrière les lèvres
            q=h.surf((X[i,0],X[i,1],.6),(0,0,-1),0)
            if q is not None and q[2]-X[i,2]>.0016: t.levre[i]=2
        t.rouge=np.clip(t.nez*np.clip((X[:,2]-t.b[2]+.004)/.02,0,1)+t.joue*.75+t.oreille*.8,0,1)
    def yl(t,az):   # hauteur de la ligne de cheveux selon l'angle autour de la tête (0 = front, 90 = oreille, 180 = nuque)
        f,g=t.ligne; e=t.oeil[1]
        a,b=t.a0,t.a1; return np.interp(az,[0,18,36,50,a-24,a-15,a-11,a-1,a+4,b-4,b+7,b+22,180],[e+f,e+f+g*.35,e+f+g,e+f*.72+g*.3,e+.022,e+.004,t.o0+.026,t.o0+.024,t.o1+.002,t.o1+.001,t.o0+.026,t.o0+.006,t.o0-.008])
    def pt(t,d,off):
        d=nrm(d); r=t.tree.ray_cast(Vector(t.c+d*.4),Vector(-d),.37)
        return None if r[0] is None else np.array(r[0])+d*off
    def meche(t,d0,flux,L,larg,vol,alea,onde=0.,n=8,plonge=.35):
        """Une mèche taillée : ruban bombé qui suit le crâne, large au milieu, fin au bout."""
        if L<.028: return
        P=[];Q=[];d=nrm(np.array(d0,float)); pas=L/(n-1); ph=alea.random()*6.28
        for i in range(n):
            u=i/(n-1); p=t.pt(d,.002+vol*(math.sin(math.pi*min(1,u*.86+.10))**.8)*(1-plonge*u))
            if p is None: break
            P.append(p);Q.append(d.copy()); f=np.asarray(flux(d),float); f=f-d*(f@d); f=nrm(f); l=np.cross(d,f); d=nrm(d+(f+l*onde*math.sin(ph+u*7))*pas/.10)
        if len(P)<4: return
        P,Q=np.array(P),np.array(Q); m=len(P); VV=[];AA=[];a=(1,alea.uniform(.05,.95))
        for i in range(m):
            u=i/(m-1); w=larg*(.42+.58*math.sin(math.pi*min(1,u*.75+.15)))*(1 if u<.72 else max(.06,(1-u)/.28)**.75); tg=nrm(P[min(i+1,m-1)]-P[max(i-1,0)]); s=nrm(np.cross(tg,Q[i])); e=larg*.42*(w/larg)
            for x,y in((-1,-.9),(-.55,.55),(0,1.),(.55,.55),(1,-.9)): VV.append(P[i]+s*x*w+Q[i]*y*e); AA.append((1,a[1],u))
        FF=[(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for i in range(m-1) for j in range(4)]+[(0,1,2,3,4),tuple((m-1)*5+j for j in(4,3,2,1,0))]
        t.h.add('cheveux',VV,[f[::-1] for f in FF],AA,'head')   # dehors vers le crâne : normales vers l'extérieur
    def coiffer(t,genre,cote,sd,plafond=None,dens=1.,garde=None):
        al=np.random.default_rng(sd*17+3); e=t.oeil[1]; N=int(210*dens); D_=[]
        for i in range(N):   # points répartis sur la sphère
            y=1-2*(i+.5)/N; r=math.sqrt(1-y*y); a=i*2.399963; D_.append(np.array([r*math.sin(a),y,r*math.cos(a)]))
        def az(d): return abs(math.degrees(math.atan2(d[0],d[2])))
        part=cote*.42
        # calotte pleine sous les mèches : aucun jour entre deux mèches, même de profil
        X=t.X; ep={'arriere':.010,'ondes':.012,'raie':.0105,'court':.005,'bas':.0032}[genre]; F=[f for f in t.F if all(t.chev[i]>.52 and (garde is None or garde(X[i])) for i in f)]
        if F:
            ii=sorted({i for f in F for i in f}); ix={i:k for k,i in enumerate(ii)}; q=X[ii]; s=np.array([X[i,1]-t.yl(az(X[i]-t.c)) for i in ii]); u=np.clip(s/.030,0,1); t.h.add('cheveux',q+nrm(q-t.c)*(.0008+ep*u*u*(3-2*u))[:,None],[tuple(ix[i] for i in f) for f in F],(.9,.30,.15),'head')
        def flux(d):
            if genre=='bas': return (d[0]*.1,-1,-.55)
            if d[1]<.45 and az(d)>58: return (0,-.75,-1) if az(d)<t.a1+8 else (d[0]*-.3,-1,-.1)
            if genre=='raie':
                return (-cote*1.,.10,-.75) if d[0]*cote<part*cote else (cote*.8,-.5,-.9)
            return (d[0]*.35,-.1,-1)
        vol={'arriere':.017,'ondes':.021,'raie':.018,'court':.008,'bas':.005}[genre]; lon={'arriere':.105,'ondes':.10,'raie':.115,'court':.05,'bas':.042}[genre]; lar={'arriere':.0110,'ondes':.0125,'raie':.0115,'court':.010,'bas':.0095}[genre]; on={'ondes':.75,'raie':.18}.get(genre,.10)
        front=[] if genre=='bas' else [nrm(np.array([math.sin(math.radians(a)),0,math.cos(math.radians(a))])) for a in np.arange(-50,51,7.5)]
        for k,d in enumerate(front):   # premier rang, posé sur la ligne de cheveux
            y=t.yl(abs(-50+7.5*k)); q=t.pt(d,0)
            for _ in range(4):
                if q is None: break
                v=q-t.c; v[1]=y+.004-t.c[1]; q=t.pt(v,0)
            if q is not None and (garde is None or garde(q)): t.meche(q-t.c,flux,lon*al.uniform(.9,1.2),lar*1.12,vol*al.uniform(1.,1.35),al,on)
        for d in D_:
            q=t.pt(d,0)
            if q is None: continue
            s=q[1]-t.yl(az(q-t.c))
            if s<.006 or (garde is not None and not garde(q)) or (q[1]<t.o0+.02 and az(q-t.c)<t.a1+4) or d[1]<-.62 or (genre=='bas' and az(q-t.c)<t.a0-16) or (plafond is not None and q[1]>plafond) or (q[1]<t.o1+.006 and abs(q[2]-t.oz)<.029): continue
            if genre!='bas' and q[1]>e+.04 and al.random()<.30: t.meche(d,flux,lon*al.uniform(.7,1.),lar*.34,vol*al.uniform(1.15,1.45),al,on*1.3,8)   # fines mèches par-dessus
            bas=q[1]<e+.03 or az(q-t.c)>t.a1+4; t.meche(d,flux,min(lon*al.uniform(.8,1.15),max(.022,s+.006)) if bas or genre=='bas' else lon*al.uniform(.8,1.15),lar*al.uniform(.85,1.15),vol*(.45 if bas else 1)*al.uniform(.75,1.2),al,on)
    def sourcils(t,ep,ang,haut=0.):
        """Deux touffes épaisses vers le nez, fines vers la tempe."""
        for sg,e in((1,t.h.oeilL),(-1,t.h.oeilR)):
            VV=[];n=8
            for i in range(n):
                u=i/(n-1); x=e[0]+sg*(-.0165+.041*u); y=e[1]+.0172+haut+.0036*math.sin(math.pi*min(1,u*.95+.05))+ang*(u-.35)-.0035*max(0,u-.6)/.4; w=ep*(.78+.42*math.sin(math.pi*min(1,u+.22)))*(1 if u<.75 else (1-u)/.25*.85+.15)
                for a,b in((-1,-.0015),(-.5,.0026),(.5,.0026),(1,-.0015)):
                    p=t.h.surf((x,y+a*w,.6),(0,0,-1),0); VV.append((p if p is not None else np.array([x,y,e[2]]))+[0,0,b])
            FF=[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(n-1) for j in range(3)]+[(0,1,2,3),tuple((n-1)*4+j for j in(3,2,1,0))]
            t.h.add('poil',VV,FF if sg>0 else [f[::-1] for f in FF],(1,.5,0),'head',morph=True)
    def moustache(t,lon=1.,ep=1.):
        for sg in(1,-1):
            for k,(dy,l,r) in enumerate(((.0060,1.,.0075),(-.0005,.90,.0066),(.0112,.72,.0056))):
                VV=[];n=8
                for i in range(n):
                    u=i/(n-1); x=sg*(-.0010+t.bl*1.18*lon*l*u); y=t.hl+dy-.0150*u**2.*lon; p=t.h.surf((x,y,.6),(0,0,-1),.001); w=r*ep*(.75+.45*math.sin(math.pi*min(1,u*.9+.2)))*(1 if u<.7 else max(.1,(1-u)/.3))
                    for a,b in((-1,-.25),(-.6,.42),(.55,.50),(1,-.25)): VV.append(p+[0,a*w,b*w])
                FF=[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(n-1) for j in range(3)]+[(0,1,2,3),tuple((n-1)*4+j for j in(3,2,1,0))]
                t.h.add('poil',VV,FF if sg>0 else [f[::-1] for f in FF],(1,.3+.2*k,0),'head',morph=True)
