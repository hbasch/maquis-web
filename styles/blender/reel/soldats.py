"""Les soldats allemands de la fin (novembre 1943) et le chauffeur du camion : un même corps, cinq visages, une même tenue de saison.
Capote M42 en drap gris-vert (deux rangs de six boutons, grand col rabattu, poches à rabat, parements hauts, ceinturée, jusqu'à mi-mollet),
casque M42 mat sans insigne, ceinturon à trois cartouchières de chaque côté, brêlage en Y, boîtier de masque à gaz, étui à pain, bottes.
Références : sofmilitary.co.uk (capote M40), Wikipedia « Uniforms of the German Army (1935-1945) ». Le chauffeur porte la casquette de toile M43."""
import math, numpy as np, hommes as H, tenues as T_, meres as M_
from mathutils import Vector
ID=H.ID; nrm=H.nrm; ss=H.ss; rot=H.rot; UNI=(1,.5,0)
NOMS=('Soldat1','Soldat2','Soldat3','Soldat4','Chauffeur')
def fabriquer():
    F=lambda nom,cib,t,sd,ligne=(.060,.008),sourcil=(.0040,-.001,0): H.Homme(nom,cib,t,'','long',None,sd,ligne=ligne,sourcil=sourcil)
    return [
     # le sous-officier : 40 ans, mâchoire carrée, nez cassé, joues creuses
     F('Soldat1',{'age':.42,'head-square':.8,'head-fat-decr':.4,'nose-hump-incr':.8,'nose-width1-incr':.4,'cheek-volume-decr':.7,'cheek-bones-incr':.6,'chin-width-incr':.7,'chin-prominent-incr':.5,'eyebrows-trans-forward':.9,'eye-push1-in':.4,'mouth-lowerlip-volume-decr':.4,'mouth-upperlip-volume-decr':.5,'mouth-laugh-lines-in':.7,'eye-bag-incr':.4},1.79,21,sourcil=(.0046,-.004,-.001)),
     # dix-neuf ans, visage rond, nez court, lèvres pleines
     F('Soldat2',{'head-round':.8,'head-fat-incr':.3,'nose-scale-vert-decr':.5,'nose-point-up':.7,'nose-curve-concave':.5,'cheek-volume-incr':.6,'chin-height-decr':.5,'eye-scale-incr':.6,'eye-height2-incr':.7,'mouth-lowerlip-volume-incr':.5,'mouth-upperlip-volume-incr':.4,'ear-wing-incr':.8},1.71,22,sourcil=(.0032,.002,.001)),
     # long et maigre, grand nez droit, menton en galoche
     F('Soldat3',{'age':.18,'head-oval':.7,'head-scale-horiz-decr':.7,'nose-greek-incr':.9,'nose-scale-vert-incr':.7,'nose-scale-depth-incr':.5,'cheek-bones-incr':.5,'cheek-inner-decr':.6,'chin-height-incr':.8,'chin-prominent-incr':.6,'eye-height2-incr':.3,'mouth-scale-horiz-decr':.3},1.84,23,sourcil=(.0036,-.002,.001)),
     # trapu, 45 ans passés, bajoues, nez épaté, paupières lourdes
     F('Soldat4',{'age':.62,'head-rectangular':.4,'head-fat-incr':.7,'nose-width3-incr':.9,'nose-volume-incr':.6,'nose-flaring-incr':.5,'eye-bag-incr':.8,'eye-corner2-down':.6,'eye-eyefold-down':.35,'cheek-trans-down':.5,'neck-scale-horiz-incr':.5,'chin-width-incr':.5,'mouth-angles-down':.4},1.69,24,sourcil=(.0052,.000,-.001)),
     # le chauffeur : 30 ans, visage en triangle, front haut, oreilles larges
     F('Chauffeur',{'age':.15,'head-invertedtriangular':.8,'head-fat-decr':.3,'nose-point-down':.6,'nose-scale-vert-incr':.4,'nose-width3-decr':.4,'cheek-bones-incr':.9,'chin-triangle':.7,'forehead-scale-vert-incr':.4,'eye-scale-incr':.3,'ear-scale-incr':.6,'ear-wing-incr':.5,'mouth-scale-horiz-incr':.4},1.74,25,sourcil=(.0038,.001,0)),
     # le blessé du camp (un maquisard) : 22 ans, visage étroit, traits tirés ; seule la tête sort de la couverture
     F('Blesse',{'age':.08,'head-oval':.6,'head-fat-decr':.6,'nose-hump-incr':.4,'nose-point-width-incr':.4,'cheek-volume-decr':.5,'cheek-bones-incr':.4,'chin-width-decr':.3,'mouth-upperlip-volume-incr':.3,'mouth-scale-horiz-decr':.2,'eye-bag-incr':.7,'eye-height2-incr':.4,'ear-scale-incr':.3},1.73,26,sourcil=(.0040,-.002,0))]
def uvm(h,V,F,W):
    """Le drap en mètres : autour du buste, ou autour du bras ; le raccord est caché dans le dos."""
    V=np.asarray(V); cz=h.J[ID['spine'],2]; a=np.arctan2(V[:,0],V[:,2]-cz); UV=np.stack([a,V[:,1]],1); k=np.full(len(V),.19)
    for q in'LR':
        m=(W[:,[ID[x+q] for x in('arm','for','hand')]].sum(1)>.5); o,b=h.J[ID['arm'+q]],h.J[ID['hand'+q]]; t=nrm(b-o); x=nrm(np.cross(t,[0,0,1.])); y=np.cross(t,x); d=V[m]-o; UV[m,0]=np.arctan2(d@y,d@x); UV[m,1]=d@t; k[m]=.065
    out=[]
    for f in F:
        a0=UV[f[0],0]; out.append([((a0+(UV[i,0]-a0+math.pi)%(2*math.pi)-math.pi)*k[f[0]],UV[i,1]) for i in f])
    return out
def drap(h,V,F,W,A=UNI):
    if isinstance(W,str): t=np.zeros((len(V),H.NJ)); t[:,ID[W]]=1; W=t
    h.add('capote',V,F,A,W); h.uvf.setdefault('capote',[]).extend(uvm(h,V,h.parts['capote'][-1][1],W))
def galet(h,mt,c,d,R,W='hips',r=.30,n=5):
    """Boîte aux arêtes adoucies : cuir moulé, toile gonflée."""
    VV=[];F=[]
    for ax in range(3):
        for sg in(-1,1):
            b=len(VV)
            for i in range(n):
                for j in range(n):
                    p=np.zeros(3); p[ax]=sg; p[(ax+1)%3]=2*i/(n-1)-1; p[(ax+2)%3]=2*j/(n-1)-1; q=p*(1-r*.42*(np.abs(p)@np.abs(p)-1)/2); VV.append(R@(q*d)+c)
            f=[(b+i*n+j,b+(i+1)*n+j,b+(i+1)*n+j+1,b+i*n+j+1) for i in range(n-1) for j in range(n-1)]; F+=f if sg>0 else [x[::-1] for x in f]
    h.add(mt,VV,F,UNI,W)
def casque(h):
    """Casque M42 : calotte, visière courte, couvre-nuque évasé, bord franc."""
    X=h.X0[:13380]; ymax=X[:,1].max(); c,e=h.tetec(X[X[:,1]>h.J[ID['head'],1]],ymax,.62); K=56; a,b=e[0]+.025,e[2]+.026; o=np.array([0,ymax-.071,c[2]-.004]); R=rot((1,0,0),.05); VV=[]
    haut_=.094; prof=[(math.cos(t)**.74,math.sin(t)**1.0*haut_) for t in np.linspace(math.pi/2-.02,0,13)]
    for r,y in prof:
        for k in range(K): t=2*math.pi*k/K; VV.append(R@np.array([a*r*math.sin(t),y,b*r*math.cos(t)])+o)
    for u,ep in((.12,0),(.35,0),(.65,0),(1.,0),(1.02,-.0035),(.62,-.0035),(.1,-.004)):
        for k in range(K):
            t=2*math.pi*k/K; f=math.cos(t); av=ss(.52,.80,f); ar=ss(.45,-.55,f); des=.017*av+.050*(1-av)*(.86+.14*ar); des*=1-.10*av; out=.028*av+(.007+.026*ar)*(1-av); g=u**1.5 if av<.5 else u**1.15
            VV.append(R@np.array([(a+out*g+ep)*math.sin(t),-des*u,(b+out*g+ep)*math.cos(t)])+o)
    n=len(VV)//K; F=[(i*K+k,(i+1)*K+k,(i+1)*K+(k+1)%K,i*K+(k+1)%K) for i in range(n-1) for k in range(K)]+[tuple(range(K))]; h.add('casque',VV,F,UNI,'head')
    for sg in(-1,1):   # œillet d'aération
        t=sg*1.35; p=R@np.array([(a+.001)*math.sin(t),.012,(b+.001)*math.cos(t)])+o; d=np.array([math.sin(t),0,math.cos(t)]); h.tube('casque',[p-d*.002,p+d*.0015],.0045,10,UNI,'head')
    P=[];Q=[]; g0=h.J[ID['head']]; oc=np.array([0,g0[1]+.075,g0[2]+.030])   # jugulaire
    for t in np.linspace(-1.75,1.75,23):
        d=nrm(np.array([math.sin(t),-math.cos(t)*.95,.10*math.cos(t)])); g=h.tree.ray_cast(Vector(oc+d*.135),Vector(-d)); P.append(np.array(g[0])+d*.003 if g[0] else oc+d*.075); Q.append(d)
    P=np.array(P)
    for _ in range(4): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    for i,d in enumerate(Q):   # le lissage coupait à travers la joue : la sangle disparaissait sous la peau dès l'oreille
        g=h.tree.ray_cast(Vector(oc+d*.135),Vector(-d)); r=(P[i]-oc)@d
        if g[0] and r<(np.array(g[0])-oc)@d+.0026: P[i]=P[i]+d*((np.array(g[0])-oc)@d+.0026-r)
    h.bande('cuir',P,Q,.0065,.0016); v=h.parts['cuir'][-1]; w=np.zeros((len(v[0]),H.NJ)); w[:,ID['head']]=1; h.parts['cuir'][-1]=(v[0],v[1],v[2],w,v[4])
def casquette43(h):
    X=h.X0[:13380]; ymax=X[:,1].max(); c,e=h.tetec(X[X[:,1]>h.J[ID['head'],1]],ymax,.62); K=48; a,b=e[0]+.010,e[2]+.011; o=np.array([0,ymax-.060,c[2]]); R=rot((1,0,0),.02)@rot((0,0,1),.04); VV=[]
    for r,y in((-.004,-.012),(.002,-.013),(.004,.0),(.0045,.018),(.0045,.036),(.001,.038),(.0,.044),(-.002,.058),(-.010,.068),(-.030,.071),(-.055,.066),(-.074,.064)):
        for k in range(K): t=2*math.pi*k/K; f=math.cos(t); VV.append(R@np.array([(a+r)*math.sin(t),y+.012*max(0,f)*(y>.03)-.007*max(0,-f)*(y>.05)+.0015*math.sin(t*5+y*60),(b+r)*f])+o)
    n=len(VV)//K; h.add('coiffe',VV,[(i*K+k,i*K+(k+1)%K,(i+1)*K+(k+1)%K,(i+1)*K+k) for i in range(n-1) for k in range(K)]+[tuple((n-1)*K+k for k in range(K))],UNI,'head'); VV=[];n=15
    for i in range(n):
        t=(i/(n-1)-.5)*2.0; p=np.array([math.sin(t)*(a+.003),-.008,math.cos(t)*(b+.003)]); w=max(0,math.cos(t*1.55))**.6; q=p+np.array([math.sin(t)*.010*w,-.024*w,.058*w]); VV+=[R@x+o for x in(p+[0,.003,0],(p+q)/2+[0,.004,0],q+[0,.001,0],q+[0,-.0015,0],p+[0,-.003,0])]
    h.add('coiffe',VV,[(i*5+j,(i+1)*5+j,(i+1)*5+(j+1)%5,i*5+(j+1)%5)[::-1] for i in range(n-1) for j in range(5)],UNI,'head')
    for x in(-.007,.007): p=R@np.array([x,.030,b+.0045])+o; h.tube('metal',[p,p+[0,0,.003]],.0042,8,UNI,'head')
def bottes(h,q,T):
    n0=len(h.parts.get('cuir',[])); T_.brodequin(h,q,.150); h.parts['cuir']=h.parts['cuir'][:n0+1]; n=30; V=[]; Y=[.105,.125,.150,.18,.21,.24,.27,.30,.33,.355,.358,.350,.33]
    for i,y in enumerate(Y):
        ax=T_.axe_jambe(h,q,np.array([y]))[0]; o=np.array([ax[0],y,ax[1]]); r=[]
        for j in range(n): t=2*math.pi*j/n; d=np.array([math.cos(t),0,math.sin(t)]); g=T.ray_cast(Vector(o+d*.16),Vector(-d)); r.append(min(.075,np.linalg.norm(np.array(g[0])-o)) if g[0] else .045)
        r=np.array(r); r=(np.roll(r,1)+r+np.roll(r,-1))/3; e=.010+.007*ss(.20,.34,y)-(.005 if i>9 else 0)
        for j in range(n): t=2*math.pi*j/n; pl=.0045*math.sin(y*150+math.cos(t-1.2)*2.2+h.sd)*math.exp(-((y-.165)/.05)**2); V.append(o+np.array([math.cos(t),0,math.sin(t)])*(max(r[j],.044)+e+pl))
    V=np.array(V); W=np.zeros((len(V),H.NJ)); s=ss(.10,.17,V[:,1])*.75+.25*ss(.17,.24,V[:,1]); W[:,ID['shin'+q]]=s; W[:,ID['foot'+q]]=1-s
    h.add('cuir',V,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)[::-1] for i in range(len(Y)-1) for j in range(n)],UNI,W)
def parement(h,T,q):
    a,b=h.J[ID['for'+q]],h.J[ID['hand'+q]]; t=nrm(b-a); x=nrm(np.cross(t,[0,0,1.])); y=np.cross(t,x); n=26; VV=[]; pr=[(.985,-.010),(1.0,.001),(.995,.006),(.90,.007),(.70,.0075),(.52,.0085),(.500,.0065),(.505,-.002)]; R=[]
    for u,_ in pr:
        c=a+(b-a)*min(u,.93); r=[]
        for j in range(n): d=x*math.cos(2*math.pi*j/n)+y*math.sin(2*math.pi*j/n); g=T.ray_cast(Vector(c+d*.2),Vector(-d)); r.append(min(.075,np.linalg.norm(np.array(g[0])-c)) if g[0] else .05)
        r=np.array(r)
        for _ in range(3): r=(np.roll(r,1)+2*r+np.roll(r,-1))/4
        R.append(r)
    for (u,e),r in zip(pr,R):
        for j in range(n): an=2*math.pi*j/n; VV.append(a+(b-a)*u+(x*math.cos(an)+y*math.sin(an))*(r[j]+e))
    F=[(i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n) for i in range(len(pr)-1) for j in range(n)]; drap(h,np.array(VV),F,'for'+q)
def bande_tete(h,T):
    """Le pansement : trois tours de bande autour du front, un peu de travers."""
    X=h.X0[:13380]; ymax=X[:,1].max(); c,_=h.tetec(X[X[:,1]>h.J[ID['head'],1]],ymax,.62)
    for k,(dy,pe) in enumerate(((.0,.05),(.014,-.10),(.022,.16))):
        P=[];Q=[]
        for i in range(41):
            t=2*math.pi*i/40; d=np.array([math.sin(t),0,math.cos(t)]); o=np.array([0,ymax-.078+dy+pe*.09*math.sin(t+k),c[2]]); g=T.ray_cast(Vector(o+d*.3),Vector(-d)); P.append(np.array(g[0])+d*(.007+.0015*k)); Q.append(d)
        P=np.array(P); P[:-1]=(np.roll(P[:-1],1,0)+P[:-1]+np.roll(P[:-1],-1,0))/3; P[-1]=P[0]; h.bande('coiffe',P,Q,.021,.0025); v=h.parts['coiffe'][-1]; w=np.zeros((len(v[0]),H.NJ)); w[:,ID['head']]=1; h.parts['coiffe'][-1]=(v[0],v[1],v[2],w,v[4])
def pan(h,V):
    """Les pans de la capote suivent les cuisses : le drap reste par-dessus le genou quand l'homme s'agenouille, et le mollet pousse le dos du pan au lieu de le traverser."""
    y=V[:,1]; hh=h.J[ID['legL'],1]; g=ss(-.07,.07,V[:,0]); k=ss(hh+.03,hh-.24,y)*.98; W=np.zeros((len(V),H.NJ)); yk=h.J[ID['shinL'],1]; b=ss(yk+.07,yk-.08,y)*(.52+.28*ss(-.06,.05,V[:,2]-h.J[ID['shinL'],2])); W[:,ID['legL']]=k*g*(1-b); W[:,ID['legR']]=k*(1-g)*(1-b); W[:,ID['shinL']]=k*g*b; W[:,ID['shinR']]=k*(1-g)*b; W[:,ID['hips']]=1-W.sum(1); sp=ss(hh+.10,hh+.24,y); W*=(1-sp)[:,None]; W[:,ID['spine']]+=sp; return W
def col(h,T,TC):
    """Grand col rabattu, fermé : il monte droit contre le cou, se retourne, et retombe en deux pointes sur la poitrine."""
    ny,cz=h.J[ID['neck'],1],h.J[ID['neck'],2]; K=61; A=np.linspace(.0005,2*math.pi-.0005,K); D=np.stack([np.sin(A),0*A,np.cos(A)],1); av=np.clip(D[:,2],0,1); li=lambda v,k:[v:=np.r_[v[:1],(v[:-2]+2*v[1:-1]+v[2:])/4,v[-1:]] for _ in range(k)][-1]
    def ray(t,d,y,mx): o=np.array([0,y,cz]); g=t.ray_cast(Vector(o+d*.4),Vector(-d)); return min(mx,np.linalg.norm((np.array(g[0])-o)[[0,2]])) if g[0] else .06
    bas=ny-.012-.040*av; haut_=ny+.052-.030*av; R0=li(np.array([max(ray(T,d,y,.085) for y in(h_,(b+h_)/2)) for d,b,h_ in zip(D,bas,haut_)]),10)+.012; pt=np.clip(1-np.minimum(A,2*math.pi-A)/.62,0,1); rg=[]
    for u,e in((0,.004),(.5,.001),(.92,.001),(1.0,.004),(1.03,.009),(.98,.014)): rg.append(np.stack([D[:,0]*(R0+e),bas+(haut_-bas)*u,cz+D[:,2]*(R0+e)],1))
    prec=R0+.014
    for t in(.2,.4,.6,.8,1.0,.985):   # la chute du col : elle s'écarte pour passer par-dessus les épaules
        y=haut_-(.064+.044*pt)*t; B_=A+np.sign(math.pi-A)*.42*pt*t**1.2; D_=np.stack([np.sin(B_),0*B_,np.cos(B_)],1); r=np.array([ray(TC,d,q,.165) for d,q in zip(D_,y)])+.0085; r=li(np.maximum(r,R0+.015+.020*t),8); r=np.maximum(r,prec); r=np.minimum(r,prec+.028) if t!=.985 else prec-.004; prec=r if t!=.985 else prec; rg.append(np.stack([D_[:,0]*r,y,cz+D_[:,2]*r],1))
    VV=np.concatenate(rg); n=len(rg); W=np.zeros((len(VV),H.NJ)); s=np.tile(np.r_[.55,.65,.7,.7,.7,.65,.5,.35,.2,.1,.05,.05][:n,None],(1,K)).ravel(); W[:,ID['neck']]=s*.8; W[:,ID['chest']]=1-s*.8
    drap(h,VV,[(i*K+k,i*K+k+1,(i+1)*K+k+1,(i+1)*K+k)[::-1] for i in range(n-1) for k in range(K-1)],W)
def habiller(h):
    if h.nom=='Blesse': T_.HABITS['Blesse']=dict(haut=('casualsuit01',None),bas=('casualsuit05',3),large=.32,cheveux='short01',poches=1); T_.habiller(h,None); bande_tete(h,h.tree); return
    X=h.X0; ch=h.nom=='Chauffeur'; corps=[f for f,g in zip(H.F,H.FT) if g=='body']; T=T_.arbre(X,corps); vis={frozenset(h.idv[i] for i in f) for f in h.parts['visage'][0][1]}
    for m in('haut','bas','cheveux','cuir','metal','foulard','chaussette','peau','coiffe'): h.parts.pop(m,None)
    h.uvf={'visage':h.uvf['visage']}; ny=h.J[ID['neck'],1]; yt=h.J[ID['spine'],1]+.045; cz=h.J[ID['spine'],2]
    P=T_.pantalon(h,dict(bas=('casualsuit05',3),large=.28,serre=.37),T); P=P.faces([min(P.V[i,1] for i in f)<.50 for f in P.F]); h.add('bas',P.V,P.F,(1,(h.sd*.37)%1,0),P.W); h.uvf['bas']=list(P.UV)
    # buste et manches : drap épais, donc à distance du corps
    U,cache=T_.haut(h,dict(haut=('casualsuit02',(1,))),T); U.V=T_.colle(T,U.V,np.ones(len(U.V)),.017,True); bra=U.W[:,[ID[k+q] for k in('arm','for','hand') for q in'LR']].sum(1); U.V+=U.normales()*(.004+.001*bra)[:,None]
    M_.lisse(U,np.ones(len(U.V))*.35,3); cw=U.W[:,[ID[k] for k in('hips','spine','chest','legL','legR')]].sum(1)>.6; y=U.V[:,1]
    U.V=T_.colle(T,U.V,cw*ss(yt+.10,yt,y),.017); k=[max(U.V[i,1] for i in f)>yt-.05 or not cw[f[0]] for f in U.F]; U=U.faces(k)
    for q in'LR':   # emmanchure et coude : quelques plis en travers
        for nm,am,la in(('arm',.003,.09),('for',.0045,.09)):
            j=h.J[ID[nm+q]]; t=nrm(h.J[ID['hand'+q]]-h.J[ID['arm'+q]]); m=ss(.35,.95,U.W[:,[ID[x+q] for x in('arm','for')]].sum(1)); d=(U.V-j)@t; U.V+=U.normales()*(m*am*np.exp(-(d/la)**2)*np.sin(d*95+U.V[:,2]*30+h.sd))[:,None]
    drap(h,U.V,U.F,U.W); cj=H.w_('hips','spine','chest','legL','legR')>.6; SV,SF,_=M_.jupe(h,dict(ourlet=.40 if not ch else .44,evase=.085),T_.arbre(X,[f for f in corps if all(cj[i] for i in f)]),yt)
    d=SV-[0,0,cz]; d[:,1]=0; SV=SV+nrm(d)*(.012*ss(yt+.01,yt-.06,SV[:,1])+.006)[:,None]; drap(h,SV,SF,pan(h,SV))
    mU=U.W[:,[ID[k] for k in('hips','spine','chest','neck','clavL','clavR')]].sum(1)>.5; n=len(U.V); TC=T_.arbre(np.r_[U.V,SV],[f for f in U.F if all(mU[i] for i in f)]+[[i+n for i in f] for f in SF]); h.tree=h.treeT=TC
    # col rabattu à longues pointes, taillé dans le même drap
    h.uvf['haut']=[]; h.uvf.pop('haut'); col(h,T,TC)
    dev=lambda x,y,off=.0: (lambda g:np.array(g[0])+[0,0,off] if g[0] else None)(TC.ray_cast(Vector((x,y,.8)),Vector((0,0,-1))))
    P0=[]   # tour de cou en laine grise, remonté sous le menton
    for i,(dy,e) in enumerate(((-.075,.004),(-.045,.011),(-.015,.013),(.012,.014),(.030,.012),(.042,.008),(.040,.002))):
        rr=[]
        for k in range(36): t=2*math.pi*k/36; d=np.array([math.sin(t),0,math.cos(t)]); o=np.array([0,ny+dy+.022*(1-math.cos(t))*.5+.004*math.sin(t*3+i),h.J[ID['neck'],2]+.45*dy]); g=T.ray_cast(Vector(o+d*.25),Vector(-d)); rr.append((o,d,min(.082,np.linalg.norm(np.array(g[0])-o)) if g[0] else .06))
        q=np.array([x[2] for x in rr]); 
        for _ in range(3): q=(np.roll(q,1)+2*q+np.roll(q,-1))/4
        P0+=[o+d*(v+e+.0025*math.sin(k*1.7+i*2)) for k,((o,d,_),v) in enumerate(zip(rr,q))]
    h.add('foulard',P0,[(i*36+k,i*36+(k+1)%36,(i+1)*36+(k+1)%36,(i+1)*36+k) for i in range(6) for k in range(36)],UNI)
    # bord croisé du devant, du col à l'ourlet
    L=[dev(.052+.018*ss(ny-.10,yt,y_),y_,.0015) for y_ in np.linspace(ny-.050,.44,36)]; L=np.array([p for p in L if p is not None])
    for _ in range(2): L[1:-1]=(L[:-2]+2*L[1:-1]+L[2:])/4
    Wb=lambda V:np.where((V[:,1]>yt)[:,None],np.eye(H.NJ)[ID['chest']]*ss(yt,yt+.2,V[:,1])[:,None]+np.eye(H.NJ)[ID['spine']]*(1-ss(yt,yt+.2,V[:,1]))[:,None],pan(h,V)); r0=.0032; VV=np.concatenate([np.array([p+[-.012,-0,-.002],p+[-.002,0,.0030],p+[.002,0,.0026],p+[.0035,0,-.003]]) for p in L]); F=[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(len(L)-1) for j in range(3)]; drap(h,VV,F,Wb(VV))
    for i in range(6):   # deux rangs de six boutons grainés
        y_=ny-.125-(ny-.125-yt+.085)*i/5
        if abs(y_-yt)<.03: y_=yt+.040
        for sg in(-1,1):
            p=dev(sg*(.072-.010*ss(ny-.12,yt,y_))-.004,y_)
            if p is not None: h.tube('metal',[p-[0,0,.001],p+[0,0,.0060],p+[0,0,.0090],p+[0,0,.0095]],[.0125,.0125,.0085,.002],12,UNI,None); v=h.parts['metal'][-1]; h.parts['metal'][-1]=(v[0],v[1],v[2],Wb(np.tile(p,(len(v[0]),1))),v[4])
    for sg in(-1,1):   # poches de hanche à rabat
        VV=[]; nx,nz_=9,5
        for i in range(nx):
            for j in range(nz_):
                a=sg*(.62+.62*(i/(nx-1))); y_=yt-.115-.062*j/(nz_-1)-.010*(i/(nx-1)); d=np.array([math.sin(a),0,math.cos(a)]); g=TC.ray_cast(Vector(np.array([0,y_,cz])+d*.8),Vector(-d)); q=np.array(g[0]) if g[0] else np.array([0,y_,cz])+d*.2; VV.append(q+d*(.007 if 0<i<nx-1 and j<nz_-1 else .0035))
        F=[(i*nz_+j,(i+1)*nz_+j,(i+1)*nz_+j+1,i*nz_+j+1) for i in range(nx-1) for j in range(nz_-1)]; F=[f[::-1] for f in F] if sg>0 else F; VV=np.array(VV); drap(h,VV,F,pan(h,VV))
        Pp=[]; 
        for x in np.linspace(.066,.150,7): g=TC.ray_cast(Vector((sg*x,ny+.3,h.J[ID['arm'+('L' if sg>0 else 'R')],2]+.005)),Vector((0,-1,0))); Pp+=[np.array(g[0])+[0,.009,0]] if g[0] else []
        if len(Pp)>3: n0=len(h.parts['capote']); h.bande('capote',Pp,[np.array([0,1.,0])]*len(Pp),.022,.003); v=h.parts['capote'][-1]; h.uvf['capote']+=uvm(h,v[0],v[1],v[3]); p=np.array(Pp[1]); h.tube('metal',[p,p+[0,.006,0]],.0075,8,UNI,'clav'+('L' if sg>0 else 'R'))
    for q in'LR': parement(h,T_.arbre(U.V,U.F),q); bottes(h,q,T_.arbre(P.V,P.F) if False else T)
    # ceinturon et équipement
    Pc=h.tour(yt-.004,.010,40); N_=[nrm((p-[0,p[1],cz])*[1,0,1]) for p in np.r_[Pc,Pc[:1]]]; h.bande('cuir',np.r_[Pc,Pc[:1]],N_,.0225,.004); v=h.parts['cuir'][-1]; w=np.zeros((len(v[0]),H.NJ)); w[:,ID['spine']]=1; h.parts['cuir'][-1]=(v[0],v[1],v[2],w,v[4])
    def pose(a,dy,prof): d=np.array([math.sin(a),0,math.cos(a)]); g=TC.ray_cast(Vector(np.array([0,yt+dy,cz])+d*.8),Vector(-d)); R=rot((0,1,0),a); return (np.array(g[0]) if g[0] else np.array([0,yt+dy,cz])+d*.17)+d*prof,R
    p,R=pose(0,-.004,.017); galet(h,'metal',p,np.array([.031,.023,.0035]),R,'spine',.12)
    if not ch:
        for sg in(-1,1):
            for i in range(3): p,R=pose(sg*(.40+.285*i),-.012,.030); galet(h,'cuir',p,np.array([.0235,.036,.018]),R,'spine',.34); p2=p+R@np.array([0,.016,.004]); galet(h,'cuir',p2,np.array([.0250,.021,.018]),R,'spine',.30)
        s0=h.surf; h.surf=lambda p,d,off=.004:s0((p[0]*1.28,p[1],p[2]) if abs(p[2])==.6 and p[2]>0 else p,d,off); h.bretelles(yt+.01); del h.surf
        p,R=pose(math.pi-.62,-.050,.068); A=R@rot((0,0,1),-1.05); Pp=[p+A@np.array([0,t,0]) for t in(-.130,-.128,-.110,-.108,.085,.088,.092,.122,.126)]; h.tube('casque',Pp,[.050,.058,.058,.060,.060,.063,.063,.060,.050],20,UNI,'hips')   # boîtier du masque à gaz
        for t in np.linspace(-.09,.07,7): h.tube('casque',[p+A@np.array([math.cos(k*math.pi/8)*.0605,t,math.sin(k*math.pi/8)*.0605]) for k in range(16)],.0022,4,UNI,'hips',True)
        p,R=pose(math.pi+.85,-.110,.034); galet(h,'toile',p,np.array([.105,.088,.030]),R,'hips',.40); galet(h,'toile',p+R@np.array([0,.028,.006]),np.array([.108,.060,.030]),R,'hips',.40)   # étui à pain
        p2=p+R@np.array([-.045,-.004,.050]); h.tube('toile',[p2+R@np.array([0,t,0]) for t in(-.085,-.075,-.04,.03,.060,.075,.095,.098)],[.02,.042,.052,.052,.040,.018,.016,.004],14,UNI,'hips',plat=.72)   # bidon
        VV=[];n=20   # pelle-bêche à la hanche gauche
        p,R=pose(math.pi-1.42,-.115,.030); galet(h,'cuir',p,np.array([.072,.085,.007]),R,'hips',.25); h.tube('manche',[p+R@np.array([0,t,.006]) for t in(-.07,-.12,-.26,-.29)],[.013,.013,.014,.018],8,UNI,'hips')
    # peau : seuls le cou et le visage se voient ; les mains sont gantées
    cache=cache.copy(); yy=X[:,1]; mains=H.w_('handL','handR','fingL','fingR','tipL','tipR','pouL','pouR','pobL','pobR')>.4; V_=h.parts['visage'][0][0]; m=np.linalg.norm(h.X[h.idv]-X[h.idv],axis=1)>.006; m|=X[h.idv][:,1]<ny+.05; V_[m]=X[h.idv][m]
    cou=(yy>ny-.09)&(np.abs(X[:,0])<.12); F=[f for f in corps if frozenset(f) not in vis and all(cou[i] or (yy[i]>ny and not mains[i]) for i in f)]; ids=np.unique([i for f in F for i in f]); mp={i:k for k,i in enumerate(ids)}; h.add('peau',X[ids],[[mp[i] for i in f] for f in F],UNI,H.W[ids]); h.uvf['peau']=[[H.VT[k] for k in H.UVF[id(f)]] for f in F]
    F=[f for f in corps if all(mains[i] for i in f)]; ids=np.unique([i for f in F for i in f]); mp={i:k for k,i in enumerate(ids)}; F=[[mp[i] for i in f] for f in F]; G=X[ids]; nn=np.zeros_like(G)
    for f in F: nn[f]+=np.cross(G[f[2]]-G[f[0]],G[f[-1]]-G[f[1]])
    h.add('foulard',G+nrm(nn)*.0028,F,UNI,H.W[ids])
    h.tree=T_.arbre(X,corps); q=T_.cheveux(h,dict(cheveux='short01'),T,'casque'); h.add('cheveux',q.V,q.F,np.c_[np.ones(len(q.V)),np.full(len(q.V),(h.sd*.37)%1),np.zeros(len(q.V))],q.W); h.uvf['cheveux']=list(q.UV); casquette43(h) if ch else casque(h); T_.sourcils(h)
# ---------- gestes : marche l'arme en travers, tir debout, tir à genou, attente
FUSIL=.36   # de la poignée au fût
H.PAS.update(Soldat1='07_02',Soldat2='08_01',Soldat3='07_01',Soldat4='07_02',Chauffeur='08_01')
def mouvements(L):
    A={}
    def allure(h,n,a,b,mini,maxi,K,bras):
        w=H.boucle(H.capture(h,n,a,b,avance=True),mini=mini,maxi=maxi,K=K); n=len(w.R)
        for q,s in(('L',1),('R',-1)):
            w.doigts(q,(.75,.85))
            for k in w.enfants(ID['arm'+q]): w.R[:,k]=rot((0,0,1),s*(bras+H.BRAS))@w.R[:,k]
        dv=np.linalg.norm(w.derive[[0,2]])/(n/30)
        for i in(0,2): w.T[:,i]-=np.linspace(0,1,n,endpoint=False)*w.derive[i]
        w.T-=w.T.mean(0)*[1,0,1]; return w,round(float(dv),3)
    def tenir(p,R,G,dR,dG):   # les deux mains sur l'arme : poignée R, fût G
        p.ik('R',R,(-.8,-.8,-.35),1,dR); p.ik('L',G,(.8,-.9,-.1),1,dG)
    for i,h in enumerate(L):
        if h.nom=='Blesse':   # couché sur le dos, la tête tournée, un bras le long du corps, l'autre posé sur la couverture
            p=H.Pose(h,np.tile(np.eye(3),(4,H.NJ,1,1)),np.tile(h.J[0],(4,1)).astype(float)); p.T[:]=[0,h.J[0,1],0]; P=p.fk(); p.ik('L',P[:,0]+[.25,-.13,-.04],(1,0,-.3),1); p.ik('R',P[:,0]+[-.02,.13,.215],(-1,-.2,-.35),1,((.9,-.25,.05),(0,0,-1),(.35,.45))); p.tourner(ID['head'],np.tile(rot((0,1,0),.35)@rot((1,0,0),.18),(4,1,1))); A[h.nom]={'couche':H.clip(p,1)}; continue
        J=h.J; k=h.J[ID['neck'],1]/1.5; a={}; w,dv=allure(h,H.PAS[h.nom],0,9,26,44,6,.13)
        if h.nom=='Chauffeur':
            a['marcher']={**H.clip(w,1),'v':dv}; r,dv=allure(h,'16_35',0,2,20,27,4,.05); a['courir']={**H.clip(r,1),'v':dv}; a['attendre']=H.clip(H.calme(H.boucle(H.capture(h,'40_10',10,26),mini=105,maxi=240)))
            c=w.fk()[:,ID['chest']]; w.ik('R',c+[-.10,.06,.50],(-.7,-.8,-.1),1,((.10,.05,1),(.95,-.15,-.1),(1.0,1.1))); w.tourner(ID['chest'],np.tile(rot((1,0,0),.08),(len(w.R),1,1))); a['braquer']={**H.clip(w,1),'v':a['marcher']['v']}; A[h.nom]=a; continue
        # marche prudente, un peu courbée, le fusil en travers du corps
        for j,x in((ID['spine'],.10),(ID['chest'],.10)): w.tourner(j,np.tile(rot((1,0,0),x),(len(w.R),1,1)))
        w.tourner(ID['head'],np.tile(rot((1,0,0),-.14),(len(w.R),1,1))); c=w.fk()[:,ID['chest']]; R=c+[-.13,-.20*k,.22]; d=nrm(np.array([.74,.60,.28])); tenir(w,R,R+d*FUSIL,((.55,.55,.62),(.75,-.1,-.65),(1.0,1.1)),((-.35,.55,.75),(-.55,.55,-.6),(.95,1.05))); a['avancer']={**H.clip(w,1),'v':dv}
        # tir : la crosse à l'épaule droite, la joue sur le bois
        for nom,bas in(('viser',0),('genou',1)):
            n=48; p=H.Pose(h,np.tile(np.eye(3),(n,H.NJ,1,1)),np.tile(J[0],(n,1)).astype(float)); t=np.arange(n)/n*2*math.pi; y=J[ID['footL'],1]; p.T[:,1]-=(.42*k if bas else .05); p.tourner(0,np.tile(rot((0,1,0),-.50),(n,1,1)))
            p.tourner(ID['spine'],np.array([rot((1,0,0),.10+.006*math.sin(x)) for x in t])); p.tourner(ID['chest'],np.array([rot((0,1,0),.10)@rot((1,0,0),.08+.008*math.sin(x)) for x in t]))
            if bas:   # genou droit au sol, pied gauche devant
                p.jambe('L',np.array([.10,y,.30])); a_,b_,c_=[ID[x+'R'] for x in('leg','shin','foot')]; p.R[:,a_]=H.between(J[b_]-J[a_],(-.28,-1,-.02)); p.R[:,b_]=H.between(J[c_]-J[b_],(-.05,-.12,-1)); p.R[:,c_]=rot((1,0,0),.95); p.R[:,c_+1]=rot((1,0,0),.30); gx=p.fk()[0,b_,1]; p.T[:,1]-=gx-.075; p.jambe('L',np.array([.10,y,.30])); 
            else: p.jambe('L',np.array([.10,y,.20])); p.jambe('R',np.array([-.16,y,-.22]))
            P=p.fk(); ep=P[:,ID['armR']]; yh=P[:,ID['head'],1]; g=np.stack([np.full(n,-.055)+P[:,ID['neck'],0]*.5,yh-.125+.003*np.sin(t),ep[:,2]+.20],1); p.ik('R',g,(-.75,-1,-.25),1,((.10,.25,1),(.85,-.25,-.3),(.95,1.1))); p.ik('L',g+np.array([0,.012,1.])*FUSIL,(.30,-1,-.1),1,((-.25,.35,1),(-.1,1,-.25),(.75,.85)))
            p.tourner(ID['head'],np.tile(rot((0,0,1),.24)@rot((1,0,0),.27)@rot((0,1,0),.05),(n,1,1))); a[nom]=H.clip(p)
        p=H.calme(H.boucle(H.capture(h,'40_10',*[(10,26),(30,50),(17,26),(24,34)][i]),mini=105,maxi=240)); a['attendre']=H.clip(p); A[h.nom]=a
    return A
