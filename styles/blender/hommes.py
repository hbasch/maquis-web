"""Six maquisards animés, façon Firewatch. Tenues copiées des photos du C3 et du C2 (03, 04, 06, 13, 18, 19 de photos_menu) :
pulls épais, chemises aux manches roulées, pantalons larges, golf et chaussettes, short, bérets, casquette, feutre, foulard blanc, bretelles.
Corps et visages : MakeHuman et ses cibles (CC0). Mouvements : capture CMU. Sortie : hommes.glb + hommes.json.
Repère de travail : Y en haut, le personnage regarde +Z, sa gauche est +X ; converti pour Blender à la fin."""
from scipy.spatial import ConvexHull
import bpy, sys, os, json, base64, math, numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import mouvements as M
from mouvements import nrm,rot,between
from visage import Tete,EXPR
from mathutils.bvhtree import BVHTree
from mathutils import noise,Vector
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'data'); OUT=sys.argv[-1]; BV=os.environ.get('BVH','/tmp/bvh')
nz=lambda p,o=0.: noise.noise(Vector((p[0]+o,p[1]-o,p[2]+o*.7)))
V0=[];F=[];FT=[];VT=[];UVF={};EXAG=1.;g=''   # EXAG : 1 = proportions poussées (Firewatch), 0 = proportions vraies (blender/reel/hommes_reel.py)
for l in open(D+'/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V0.append([float(q) for q in p[1:4]])
    elif p[0]=='vt': VT.append([float(q) for q in p[1:3]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f' and g in('body','helper-l-eye','helper-r-eye','helper-upper-teeth','helper-lower-teeth','helper-l-eyelashes-1','helper-r-eyelashes-1','helper-l-eyelashes-2','helper-r-eyelashes-2'): F.append([int(q.split('/')[0])-1 for q in p[1:]]); FT.append(g); UVF[id(F[-1])]=[int(q.split('/')[1])-1 for q in p[1:]]
V0=np.array(V0); _ci={}
def cible(n):   # « cheek-… », « eye-… », « ear-… » : les deux côtés à la fois
    if n.startswith(('cheek-','ear-','eye-')) and not n.startswith(('eye-left','eye-right')): return cible('l-'+n)+cible('r-'+n)
    if n in _ci: return _ci[n]
    d=np.zeros_like(V0)
    for l in open(f'{D}/cibles/{n}.target'):
        if l[0]!='#' and l.strip(): p=l.split(); d[int(p[0])]=[float(q) for q in p[1:4]]
    _ci[n]=d; return d
SK=json.load(open(D+'/mh_default.mhskel')); WT=json.load(open(D+'/mh_default_weights.mhw'))['weights']; BO=SK['bones']
# --- squelette réduit : nom, parent, os MakeHuman qui donne l'articulation, os CMU
S=[('hips',-1,'root','Hips'),('spine',0,'spine04','LowerBack'),('chest',1,'spine02','Spine1'),('neck',2,'neck01','Neck1'),('head',3,'head','Head')]
for s,c in(('L','Left'),('R','Right')):
    k=len(S); S+=[('clav'+s,2,'clavicle.'+s,c+'Shoulder'),('arm'+s,k,'upperarm01.'+s,c+'Arm'),('for'+s,k+1,'lowerarm01.'+s,c+'ForeArm'),('hand'+s,k+2,'wrist.'+s,c+'Hand'),('fing'+s,k+3,'finger3-1.'+s,None),('tip'+s,k+4,'finger3-2.'+s,None)]
for s,c in(('L','Left'),('R','Right')):
    k=len(S); S+=[('leg'+s,0,'upperleg01.'+s,c+'UpLeg'),('shin'+s,k,'lowerleg01.'+s,c+'Leg'),('foot'+s,k+1,'foot.'+s,c+'Foot'),('toe'+s,k+2,'toe2-1.'+s,c+'ToeBase')]
for s in'LR': S+=[('pou'+s,[q[0] for q in S].index('hand'+s),'finger1-1.'+s,None),('pob'+s,len(S),'finger1-2.'+s,None)]   # pouces, ajoutés en fin de liste pour garder les numéros
NJ=len(S); ID={s[0]:i for i,s in enumerate(S)}; PA=[s[1] for s in S]
def os_vers(b):
    n,_,s=b.partition('.')
    for a,z in((('root','pelvis','spine05'),'hips'),(('spine04','spine03'),'spine'),(('spine02','spine01','breast'),'chest'),(('neck',),'neck')):
        if n.startswith(a): return z
    for a,z in((('clavicle','shoulder'),'clav'),(('upperarm',),'arm'),(('lowerarm',),'for'),(('wrist','metacarpal'),'hand'),(('upperleg',),'leg'),(('lowerleg',),'shin'),(('foot',),'foot'),(('toe',),'toe')):
        if n.startswith(a): return z+s
    if n.startswith('finger1'): return('pou' if '-1' in n else 'pob')+s
    if n.startswith('finger'): return('fing' if '-1' in n else 'tip')+s
    return 'head'
W=np.zeros((len(V0),NJ))
for b,l in WT.items():
    if b in BO:
        for i,w in l: W[i,ID[os_vers(b)]]+=w
W/=np.maximum(W.sum(1,keepdims=True),1e-9); w_=lambda *n: W[:,[ID[k] for k in n]].sum(1)
nb=[[] for _ in V0]
for f in F:
    for a,b in zip(f,f[1:]+f[:1]): nb[a].append(b); nb[b].append(a)
E0=np.array([(i,j) for i in range(len(V0)) for j in nb[i]]); DEG=np.maximum(np.bincount(E0[:,0],minlength=len(V0)),1)[:,None]
def lap(X,m,n,k=.6):
    X=X.copy()
    for _ in range(n): T=np.zeros_like(X); np.add.at(T,E0[:,0],X[E0[:,1]]); X+=(T/DEG-X)*k*m[:,None]
    return X
Fq=np.array([f if len(f)==4 else f+[f[-1]] for f in F])
def normals(X):
    n=np.cross(X[Fq[:,2]]-X[Fq[:,0]],X[Fq[:,3]]-X[Fq[:,1]]); N=np.zeros_like(X)
    for k in range(4): np.add.at(N,Fq[:,k],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))

jt=lambda X,b:X[SK['joints'][BO[b]['head']]].mean(0)
def paume(X,q):
    """Repère de la main au repos : axe index vers auriculaire (sens qui plie les doigts), direction des doigts, normale de la paume."""
    i,l,m,c=[jt(X,b+q) for b in('finger2-1.','finger5-1.','finger3-1.','wrist.')]; sg=1 if q=='L' else -1; ax=nrm(l-i); d0=nrm(m-c); n0=nrm(np.cross(d0,ax))*-sg; return ax*(1 if np.cross(ax,d0)@n0>0 else -1),d0,n0
RAWW={(f,q):sum((lambda a:(a.__setitem__([i for i,_ in WT[b]],[w for _,w in WT[b]]),a)[1])(np.zeros(len(V0))) for b in(f'finger{f}-{k}.{q}' for k in(1,2,3)) if b in WT) for f in(2,3,4,5) for q in'LR'}
def detendre(X):
    X=X.copy()
    for q in'LR':
        ax,d0,n0=paume(X,q); d3=jt(X,'finger3-3.'+q)-jt(X,'finger3-1.'+q); d3=nrm(d3-n0*(d3@n0))
        for f,pli in((2,-.04),(3,.03),(4,.12),(5,.24)):
            b=jt(X,f'finger{f}-1.{q}'); d=jt(X,f'finger{f}-3.{q}')-b; d=nrm(d-n0*(d@n0)); e=math.atan2(np.cross(d,d3)@n0,d@d3)*.72; w=RAWW[f,q][:,None]; X=X+w*((X-b)@(rot(ax,pli)@rot(n0,e)).T+b-X)
    return X
BRAS=0.   # bras plus ou moins écartés du corps en marchant
PARLE=lambda p:p   # redresse au besoin celui qui parle debout
ENTIERS=()   # morceaux à ne pas simplifier (rendu réaliste : ils portent des coordonnées de texture)
class Homme:
    def __init__(s,nom,cib,taille,haut,bas,coiffe,sd,manches='longues',col='pull',extra=(),coupe_=('arriere',1,1.),ligne=(.062,.012),sourcil=(.0042,-.001,0),expr={},photo=False):
        s.nom,s.sd=nom,sd; age=cib.pop('age',0); sx='female' if cib.pop('femme',0) else 'male'; X=V0+cible(f'caucasian-{sx}-young')*(1-age)+cible(f'caucasian-{sx}-old')*age+cible(f'universal-{sx}-young-averagemuscle-averageweight')*(1-age)+cible(f'universal-{sx}-old-averagemuscle-averageweight')*age
        for k,v in cib.items(): X=X+cible(k)*v
        s.photo=photo; al=np.random.default_rng(sd*31+5)   # personne n'est symétrique : un œil plus bas, une pommette plus forte, une oreille plus décollée
        for k,a in(('eye-trans-down',.22),('eye-height2-incr',.35),('eye-corner2-down',.35),('cheek-volume-incr',.35),('cheek-bones-incr',.4),('ear-wing-incr',.6),('cheek-trans-down',.35)): X=X+cible('lr'[al.integers(2)]+'-'+k)*a*al.uniform(.35,1)*(not photo)
        nz_=np.linalg.norm(cible('nose-volume-incr'),axis=1); X[:,0]+=nz_/nz_.max()*al.choice([-1,1])*al.uniform(.010,.026)*(not photo)
        X=X*.1; J=np.array([X[SK['joints'][BO[q[2]]['head']]].mean(0) for q in S])
        # proportions : tête et mains un peu grandes, épaules carrées, lisibles de loin
        for j,k,m in((ID['head'],1.09,w_('head')),(ID['handL'],1.16,w_('handL','fingL','tipL','pouL','pobL')),(ID['handR'],1.16,w_('handR','fingR','tipR','pouR','pobR')),(ID['footL'],1.08,w_('footL','toeL')),(ID['footR'],1.08,w_('footR','toeR'))): X=X+(X-J[j])*(k-1)*EXAG*m[:,None]
        X=detendre(X); J=np.array([X[SK['joints'][BO[q[2]]['head']]].mean(0) for q in S]); y0=X[:13380,1].min(); k=taille/(X[:13380,1].max()-y0); dt=np.array([i for i in{i for f,g in zip(F,FT) if 'teeth' in g for i in f}]); X=(X-[0,y0,0])*k; X[dt]-=[0,0,.004]
        cl_=sorted({i for f,g in zip(F,FT) if 'lashes' in g for i in f}); pe=np.where((np.linalg.norm(cible('eye-left-closure')+cible('eye-right-closure'),axis=1)>1e-3)&(np.arange(len(X))<13380))[0]; b_=X[pe][((X[cl_][:,None]-X[None,pe])**2).sum(-1).argmin(1)]; X[cl_]=b_+(X[cl_]-b_)*np.where(np.abs(X[cl_][:,:1])>np.percentile(np.abs(X[cl_][:,0]),72),.05,.15)+[0,0,.0005]; bas_cil=min(('-1','-2'),key=lambda q:np.mean([X[i,1] for f,g in zip(F,FT) if 'lashes'+q in g for i in f]))
        for g_ in('upper','lower'):   # dents raccourcies vers la gencive, pour laisser un jour quand la bouche s'ouvre
            q=sorted({i for f,g in zip(F,FT) if g_+'-teeth' in g for i in f}); y=X[q,1]; o_=y.max() if g_=='upper' else y.min(); X[q,1]=o_+(y-o_)*.80
        s.M={e:sum(cible(c)*v for c,v in q.items())*.1*k*1.09 for e,q in EXPR.items()}
        s.clos=s.M['clin']*(.92 if photo else 0)
        if photo: X=X+s.clos; s.M['clin']=s.M['clin']*0   # paupières closes : les yeux de la photo sont peints dessus
        J=(J-[0,y0,0])*k; s.X0=X.copy(); s.J=J; H=taille
        s.parts={}; o=sd*7.3
        torse=w_('spine','chest','clavL','clavR','armL','armR','forL','forR')>.5; bras=w_('forL','forR'); jambe=w_('hips','legL','legR','shinL','shinR')>.5; pied=w_('footL','footR','toeL','toeR')>.5; tete=w_('head')>.5
        yg=X[:,1]; ceint=J[ID['spine'],1]+.055; torse&=yg>ceint; jambe|=(w_('spine','chest','hips')>.5)&(yg<=ceint)
        ab=np.zeros(len(X)); 
        for q in'LR': a,b=J[ID['for'+q]],J[ID['hand'+q]]; m=W[:,ID['for'+q]]>.5; ab[m]=((X[m]-a)@(b-a))/((b-a)@(b-a))
        nu=np.zeros(len(X),bool)
        if manches=='roulees': nu=(bras>.5)&(ab>.12)
        torse&=~nu
        genou=J[ID['shinL'],1]; coupe={'long':0,'golf':genou-.13,'short':genou+.13}[bas]; mol=jambe&(yg<coupe); jambe&=~mol; chaus=mol&(yg<genou-.05)
        boot=pied|((w_('shinL','shinR')>.5)&(yg<J[ID['footL'],1]+(.035 if bas=='long' else .095))); jambe&=~boot; chaus&=~boot
        cls=np.zeros(len(X),int); cls[torse]=1; cls[jambe]=2; cls[boot]=3; cls[chaus]=6
        X=lap(X,torse*1.,8); X=lap(X,jambe*1.,8); X=lap(X,boot*1.,16); N=normals(X); sw=np.zeros(len(X))
        ep=.026 if col=='pull' else .017; sw[torse]=ep; sw[torse]+=(.022*np.exp(-((yg-ceint-.05)/.05)**2))[torse]
        sw[torse]+=(.014*np.exp(-((ab-.86)/.12)**2)*(bras>.5))[torse]
        lg=np.clip((J[ID['legL'],1]-yg)/(J[ID['legL'],1]-.12),0,1); sw[jambe]=(.020+.020*lg)[jambe]
        if bas=='golf': sw[jambe]+=(.030*np.exp(-((yg-coupe-.07)/.06)**2))[jambe]
        if bas=='short': sw[jambe]+=(.022*lg*2)[jambe]
        sw[boot]=.014; sw[chaus]=.007; X=X+N*sw[:,None]
        sem=boot&(X[:,1]<.024); X[sem,1]=np.minimum(X[sem,1],.004); X[sem]+=N[sem]*[.007,0,.007]
        for i in np.where(torse|jambe)[0]:
            q=X[i]; X[i]=q+N[i]*(.011*nz((q[0]*6,q[1]*15,q[2]*6),o)+.006*nz((q[0]*15,q[1]*26,q[2]*15),o))
        X=lap(X,(torse|jambe)*1.,1,.4); N=normals(X)
        h0=J[ID['head']]; tt=s.X0[tete]; ymax=tt[:,1].max(); zf=tt[:,2].max(); s.X=X; s.N=N
        aux=np.zeros((len(X),7)); aux[:,0]=1; aux[:,1]=(sd*.37)%1; aux[:,2]=np.where(boot&(s.X0[:,1]<.022),1,0)
        for sg in(-1,1):   # centre et face avant de chaque œil
            e=sorted({i for f,g in zip(F,FT) if g.endswith('-eye') for i in f if np.sign(s.X0[i,0])==sg}); c=X[e].mean(0); s.__dict__['oeil'+('L' if sg>0 else 'R')]=np.array([c[0],c[1],X[e][:,2].max()])
        s.tree=BVHTree.FromPolygons([tuple(q) for q in X],[f for f,g in zip(F,FT) if g=='body']); t=s.t=Tete(s,X,F,tete,cible,.1*k,ligne); aux[:,3],aux[:,4],aux[:,5],aux[:,6]=t.levre,t.rouge,t.barbe,t.chev
        face=(w_('head','neck')>.02)&(w_('armL','armR','forL','forR','handL','handR','pouL','pouR','pobL','pobR')<.05); cls[(cls==0)&face]=7
        noms={0:'peau',1:'haut',2:'bas',3:'cuir',4:'cheveux',5:'oeil',6:'chaussette',7:'visage',8:'dents',9:'cils'}; B={c:[] for c in noms}
        for f,g in zip(F,FT): ([] if 'lashes'+bas_cil in g else B[5 if g.endswith('-eye') else 9 if 'lashes' in g else 8 if g!='body' else int(np.bincount([cls[i] for i in f]).argmax())]).append(f)
        for c,fs in B.items():
            if not fs or (photo and c in(5,8,9)): continue
            ids=sorted({i for f in fs for i in f}); mp={i:k for k,i in enumerate(ids)}; s.__dict__.update(idv=ids) if c==7 else None; s.__dict__.setdefault('uvf',{})[noms[c]]=[[VT[k] for k in UVF[id(f)]] for f in fs]; s.add(noms[c],X[ids],[[mp[i] for i in f] for f in fs],aux[ids],W[ids],{e:m[ids] for e,m in s.M.items()} if c in(7,8,9) else None)
        s.parts.pop('cuir',None)
        for q in(-1,1):
            ids=np.array([i for i in np.where(boot)[0] if i<13380 and s.X[i,0]*q>0]); y=s.X0[ids,1]; za=s.X0[ids,2]; zc_=za[y>y.max()-.03].mean()
            for m in(y<.078,(np.abs(za-zc_)<.062)&(y>.03)):
                I=ids[m]; Q=s.X[I]+[0,.004,0]; Hh=ConvexHull(Q); T_=Hh.simplices.copy(); nn=Hh.equations[:,:3]; fl=np.einsum('ij,ij->i',np.cross(Q[T_[:,1]]-Q[T_[:,0]],Q[T_[:,2]]-Q[T_[:,0]]),nn)<0; T_[fl]=T_[fl][:,::-1]; u=np.unique(T_); mp=-np.ones(len(I),int); mp[u]=range(len(u))
                s.add('cuir',Q[u],mp[T_].tolist(),aux[I[u]],W[I[u]])
        s.cl={c:{i for f in fs for i in f} for c,fs in B.items()}; cw=w_('hips','spine','chest','legL','legR')>.6; s.treeT=BVHTree.FromPolygons([tuple(q) for q in X],[f for f,g in zip(F,FT) if g=='body' and all(cw[i] for i in f)]); s.cl[0]|=s.cl[7]
        # --- finitions cousues
        s.ourlet(1,2,'haut',.0095,.003); s.ourlet(2,3,'bas',.014,.010,True); s.ourlet(6,3,'chaussette',.012,.006,True); s.ourlet(2,0,'bas',.011,.006,True); s.ourlet(2,6,'bas',.012,-.004,True)
        for q in'LR':
            for u,r in(((.10,.017),(.17,.015)) if manches=='roulees' else ((.90,.012),(.955,.012)) if col=='pull' else ((.93,.013),)): s.manchette(q,u,r)
        cou=lambda i:abs(X[i,0])<.13 and X[i,1]>J[ID['chest'],1]
        if col=='pull': s.ourlet(1,0,'haut',.018,.0,False,cou)
        else:
            s.ourlet(1,0,'haut',.012,.004,False,cou); s.col()
        zc=ceint; 
        if 'ceinture' in extra or 'bretelles' in extra: s.ceinture(zc-.012)
        if 'bretelles' in extra: s.bretelles(zc)
        if 'foulard' in extra: s.foulard(cou)
        if 'poches' in extra: s.poches()
        VV=[];FF=[]   # fond de bouche sombre, courbé derrière les dents
        for i in range(9):
            u=i/4-1; VV+=[[u*t.bl*1.40,t.b[1]+v*.030,t.b[2]-.030-.014*u*u] for v in(-1,0,1)]
        for i in range(8): FF+=[(i*3+j,(i+1)*3+j,(i+1)*3+j+1,i*3+j+1) for j in(0,1)]
        s.parts.pop('dents',None); s.add('dents',VV,FF,(1,.5,1),'head',{e:np.zeros((27,3)) for e in EXPR}); VV=[]
        for i in range(9): u=i/4-1; VV+=[[u*t.bl*.80,t.b[1]+v,t.b[2]-.0165-.018*u*u] for v in(.0045,.018)]   # rangée du haut, en un seul aplat
        s.add('dents',VV,[(i*2,(i+1)*2,(i+1)*2+1,i*2+1) for i in range(8)],(1,.5,0),'head',{e:np.tile([0,-.020 if e=='ouvre' else 0,0],(18,1)) for e in EXPR})   # le rang de dents ne descend qu'avec la bouche ouverte
        if photo: s.parts.pop('dents',None)
        else: t.sourcils(*sourcil)
        if 'moustache' in extra: t.moustache()
        arr=coiffe=='arriere'; t.coiffer(coupe_[0] if coiffe is None or arr else 'bas',coupe_[1],sd,None if coiffe is None or arr else ymax-.050,coupe_[2],(lambda q:q[2]>t.c[2]+.030-(q[1]-t.c[1])*.25 or q[1]<t.oeil[1]+.02) if arr else None)
        {'beret':s.beret,'casquette':s.casquette,'feutre':s.feutre,'arriere':s.chapeau_arriere}.get(coiffe,lambda *a:None)(np.array([0,0,0.]) ,ymax,h0,tt)
    def add(s,mt,V,F_,A,Wt=None,M_=None,morph=False):
        V=np.asarray(V,float); A=np.asarray(A,float); A=np.tile(A,(len(V),1)) if A.ndim==1 else A; A=np.c_[A,np.zeros((len(V),7-A.shape[1]))]
        if morph is not False: R=V if morph is True else np.asarray(morph); v=np.where(s.t.chev>0)[0]; v=v[(s.X[v,2]>s.t.c[2])&(v<13380)]; q=v[((R[:,None]-s.X[None,v])**2).sum(-1).argmin(1)]; M_={e:m[q] for e,m in s.M.items()}
        if Wt is None:
            d=((V[:,None]-s.X[None,::3])**2).sum(-1); Wt=W[::3][d.argmin(1)]
        elif isinstance(Wt,str): t=np.zeros((len(V),NJ)); t[:,ID[Wt]]=1; Wt=t
        s.parts.setdefault(mt,[]).append((V,[list(f) for f in F_],A,Wt,M_))
    def tube(s,mt,P,r,k=6,A=None,Wt=None,ferme=False,plat=1.):
        P=np.asarray(P,float); n=len(P); r=np.broadcast_to(r,(n,)); VV=[]
        for i,p in enumerate(P):
            t=nrm(P[(i+1)%n if ferme else min(i+1,n-1)]-P[i-1 if ferme or i else 0]); c=s.X[:13380].mean(0); up=np.array([0,1.,0]) if abs(t[1])<.8 else np.array([0,0,1.]); a=nrm(np.cross(t,up)); b=np.cross(a,t)
            for j in range(k): an=2*math.pi*j/k; VV.append(p+a*math.cos(an)*r[i]*plat+b*math.sin(an)*r[i])
        FF=[(i*k+j,i*k+(j+1)%k,((i+1)%n)*k+(j+1)%k,((i+1)%n)*k+j) for i in range(n if ferme else n-1) for j in range(k)]
        if not ferme: FF+=[tuple(range(k))[::-1],tuple((n-1)*k+j for j in range(k))]
        s.add(mt,VV,FF,A if A is not None else (1,(s.sd*.37)%1,0),Wt)
    def anneau(s,e,push,n=22):
        P=s.X[e]; c=P.mean(0); _,_,Vt=np.linalg.svd(P-c,full_matrices=False); x,y=(P-c)@Vt[0],(P-c)@Vt[1]; an=np.arctan2(y,x); out=[]
        for t in np.linspace(-np.pi,np.pi,n+1)[:-1]: w=np.exp(-(np.angle(np.exp(1j*(an-t)))/.24)**2)+1e-9; out.append((P*w[:,None]).sum(0)/w.sum())
        out=np.array(out); g=out-out.mean(0); return out+nrm(g)*push
    def ourlet(s,a,b,mt,r,push,cote=False,ok=lambda i:True):
        for sg in((-1,1) if cote else(0,)):
            e=np.array([i for i in s.cl.get(a,set())&s.cl.get(b,set()) if ok(i) and (sg==0 or s.X[i,0]*sg>0)])
            if len(e)>6: s.tube(mt,s.anneau(e,push),r,6,ferme=True)
    def surf(s,p,d,off=.004):
        h=s.tree.ray_cast(Vector(p),Vector(d)); return np.array(h[0])+np.array(-nrm(d))*off if h[0] else None
    def manchette(s,q,u,r,n=16):
        a,b=s.J[ID['for'+q]],s.J[ID['hand'+q]]; c=a+(b-a)*u; t=nrm(b-a); x=nrm(np.cross(t,[0,0,1.])); y=np.cross(t,x); P=[]
        for i in range(n): d=x*math.cos(i*2*math.pi/n)+y*math.sin(i*2*math.pi/n); h=s.tree.ray_cast(Vector(c),Vector(d)); P.append(min(.07,h[3]) if h[0] else .035)
        P=np.array(P); P=(P+np.roll(P,1)+np.roll(P,-1))/3; s.tube('haut',[c+(x*math.cos(i*2*math.pi/n)+y*math.sin(i*2*math.pi/n))*(P[i]+.002) for i in range(n)],r,6,None,'for'+q,True)
    def tour(s,y,off=.004,n=26):
        c=np.array([0,y,s.J[ID['spine'],2]]); P=[]
        for i in range(n):
            a=2*math.pi*i/n; d=np.array([math.sin(a),0,math.cos(a)]); h=s.treeT.ray_cast(Vector(c+d*.6),Vector(-d)); P.append(np.array(h[0]) if h[0] else c+d*.15)
        P=np.array(P); return (P+np.roll(P,1,0)+np.roll(P,-1,0))/3+nrm(P-c)*off
    def ceinture(s,y): 
        P=s.tour(y,.008); s.tube('cuir',P,.019,4,(1,.5,0),'hips',True,.35); q=P[0]+[0,0,.008]; s.boite('metal',q,(.022,.017,.004),(1,.5,0),'hips')
    def boite(s,mt,c,h,A=(1,.5,0),Wt=None,R=np.eye(3)):
        VV=np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)])*np.array(h)@R.T+c; s.add(mt,VV,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],A,Wt)
    def bande(s,mt,P,N_,larg,ep=.004):
        P=np.asarray(P); n=len(P); L_=np.broadcast_to(larg,(n,)); VV=[];FF=[]
        for i in range(n): t=nrm(P[min(i+1,n-1)]-P[max(i-1,0)]); w=nrm(np.cross(t,N_[i]))*L_[i]; VV+=[P[i]-w,P[i]-w*.9+N_[i]*ep,P[i]+w*.9+N_[i]*ep,P[i]+w]
        for i in range(n-1): FF+=[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for j in range(3)]
        s.add(mt,VV,FF,(1,.5,0))
    def bretelles(s,y0):
        top=s.J[ID['neck'],1]-.01
        for sg in(-1,1):
            P=[];Q=[]
            for y in np.linspace(y0,top+.0,9): x=sg*(.075+.02*(y-y0)/(top-y0)); q=s.surf((x,y,.6),(0,0,-1),.011); (P.append(q),Q.append((0,.0,1))) if q is not None else 0
            for a in np.linspace(35,145,6): r=math.radians(a); d=np.array([0,math.sin(r),math.cos(r)]); o=np.array([sg*.098,top-.06,0]); q=s.surf(o+d*.5,-d,.011); (P.append(q),Q.append(d)) if q is not None else 0
            for y in np.linspace(top-.02,y0,8): x=sg*(.095-.085*(top-y)/(top-y0)); q=s.surf((x,y,-.6),(0,0,1),.011); (P.append(q),Q.append((0,0,-1))) if q is not None else 0
            P,Q=np.array(P,float),np.array(Q,float); e_=np.linspace(0,len(P)-1,34); P=np.array([np.interp(e_,range(len(P)),P[:,k]) for k in range(3)]).T; Q=np.array([np.interp(e_,range(len(Q)),Q[:,k]) for k in range(3)]).T
            for _ in range(5): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; Q[1:-1]=(Q[:-2]+2*Q[1:-1]+Q[2:])/4
            s.bande('cuir',P+Q*.002,[nrm(q) for q in Q],.0125)
    def col(s):
        n=s.J[ID['neck']]; e=np.array([i for i in s.cl[1]&s.cl[0] if abs(s.X[i,0])<.13 and s.X[i,1]>s.J[ID['chest'],1]]); 
        if len(e)<6: return
        A=s.anneau(e,.006,24); c=A.mean(0); f=A[A[:,2].argmax()]
        A=A[np.argsort(np.arctan2(A[:,0]-c[0],A[:,2]-c[2]))]; an=np.arctan2(A[:,0]-c[0],A[:,2]-c[2]); VV=[];m=19
        for i in range(m):   # du bouton de gauche au bouton de droite en passant par la nuque
            a=math.radians(14+332*i/(m-1)); a=a if a<=math.pi else a-2*math.pi; w=np.exp(-(np.angle(np.exp(1j*(an-a)))/.16)**2)+1e-9; p=(A*w[:,None]).sum(0)/w.sum(); d=nrm(np.array([math.sin(a),0,math.cos(a)])); g=max(0,1-min(i,m-1-i)/3.2)
            VV+=[p-d*.004+[0,-.006,0],p+d*.002+[0,.024-.010*g,0],p+d*.012+[0,.022-.010*g,0],p+d*(.026+.004*g)+[0,-.016-.040*g,0]]
        s.add('haut',VV,[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1)[::-1] for i in range(m-1) for j in range(3)],(1,(s.sd*.37)%1,.35),'chest')
        for y in np.linspace(f[1]-.07,s.J[ID['spine'],1]+.11,5): 
            q=s.surf((0,y,.6),(0,0,-1),.004); 
            if q is not None: s.tube('metal',[q+[0,0,-.002],q+[0,0,.0015],q+[0,0,.0028]],[.0058,.0058,.0040],9,(1,.5,0),'chest')
    def poches(s):
        for sg in(-1,1):
            y=s.J[ID['neck'],1]-.150; q=s.surf((sg*.088,y,.6),(0,0,-1),.004); q2=s.surf((sg*.088,y-.06,.6),(0,0,-1),.004)
            for x0,x1,y0,y1,e,z in((-.040,.040,-.088,.0,.006,.3),(-.043,.043,-.022,.008,.010,.5)):   # poche puis rabat, posés sur le tissu
                VV=[]
                for i in range(6):
                    for j in range(5): h=s.treeT.ray_cast(Vector((sg*.088+x0+(x1-x0)*i/5,y+y0+(y1-y0)*j/4,.6)),Vector((0,0,-1))); VV.append((np.array(h[0]) if h[0] else np.array([sg*.088,y,.1]))+[0,0,e if 0<i<5 and 0<j<4 else -.003])
                s.add('haut',VV,[(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for i in range(5) for j in range(4)],(1,(s.sd*.37)%1,z),'chest')
    def foulard(s,cou):
        e=np.array([i for i in s.cl[1]&s.cl[0] if cou(i)]); A=s.anneau(e,.010,20)+[0,.012,0]; s.tube('foulard',A,.017,7,(1,.5,0),'neck',True); f=A[A[:,2].argmax()]; s.boite('foulard',f+[0,-.012,.014],(.015,.013,.010),(.9,.5,0),'chest')
        for x,l in((-.030,.13),(.036,.10)):
            P=[f+[0,-.018,.014]]
            for k in range(1,6): q=s.surf((x*k/5+.010*math.sin(k*1.3),f[1]-.03-l*k/5,.6),(0,0,-1),.010+.004*(k%2)); P.append(q if q is not None else P[-1]+[0,-.03,0])
            s.bande('foulard',P,[nrm(np.array([(-1)**k*.25,.25,.95])) for k in range(6)],[.008,.016,.022,.024,.019,.003],.005)
    def tourne(s,mt,c,prof,R,k=24,sq=(1,1),A=(1,.5,0),f=None):
        VV=[];n=len(prof)
        for r,y in prof:
            for j in range(k): an=2*math.pi*j/k; p=np.array([r*math.sin(an)*sq[0],y,r*math.cos(an)*sq[1]]); VV.append((p if f is None else f(p,an,r))@R.T+c)
        s.add(mt,VV,[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(n-1) for j in range(k)],A,'head')
    def tetec(s,tt,ymax,q=.70):
        b=tt[(tt[:,1]>ymax-(ymax-s.J[ID['head'],1])*(1-q)*1.0)]; lo,hi=b.min(0),b.max(0); return (lo+hi)/2,(hi-lo)/2
    def beret(s,_,ymax,h0,tt):
        c,h=s.tetec(tt,ymax,.66); y=ymax-.050; sg=1 if s.sd%2 else -1; R=rot((0,0,1),sg*-.10)@rot((1,0,0),-.16); o=np.array([c[0],y,c[2]])
        def f(p,an,r): t=max(0,r-h[0])/.05; return p+np.array([sg*.022,-.018*max(0,math.sin(an)*sg),-.010])*min(1,t+.0)*(p[1]>.006)
        a=h[0]+.010; sq=(1,(h[2]+.008)/a); s.tourne('coiffe',o,[(a,-.022),(a+.004,-.016),(a+.004,-.006),(a+.024,.006),(a+.034,.018),(a+.022,.034),(a*.6,.047),(.004,.049)],R,26,sq,(1,.5,0),f); q=o+R@np.array([sg*.02,.047,-.01]); s.tube('coiffe',[q,q+R@np.array([0,.016,0])],.004,5,(1,.5,0),'head')
    def casquette(s,_,ymax,h0,tt):
        c,h=s.tetec(tt,ymax,.66); y=ymax-.046; R=rot((1,0,0),.10); o=np.array([c[0],y,c[2]]); a=h[0]+.010; sq=(1,(h[2]+.008)/a)
        def f(p,an,r): return p+np.array([0,-.013*max(0,math.cos(an))*(p[1]>-.005)*min(1,r/a),.018*(p[1]>-.005)*max(0,math.cos(an))*min(1,r/a)])
        s.tourne('coiffe',o,[(a,-.026),(a+.003,-.008),(a+.010,.001),(a+.010,.012),(a*.80,.031),(a*.4,.040),(.004,.041)],R,26,sq,(1,.5,0),f)
        VV=[];n=11
        for i in range(n):
            t=(i/(n-1)-.5)*2.1; p=np.array([math.sin(t)*a,-.010,math.cos(t)*a*sq[1]]); q=p+np.array([math.sin(t)*.012,-.015,.050*max(0,math.cos(t))**.8]); VV+=[p+[0,.004,0],q+[0,.002,0],q+[0,-.004,0],p+[0,-.006,0]]
        s.add('coiffe',np.array(VV)@R.T+o,[(i*4+j,(i+1)*4+j,(i+1)*4+(j+1)%4,i*4+(j+1)%4)[::-1] for i in range(n-1) for j in range(4)],(1,.3,0),'head')
    def feutre(s,_,ymax,h0,tt):
        c,h=s.tetec(tt,ymax,.66); y=ymax-.048; R=rot((1,0,0),.06)@rot((0,0,1),.07); o=np.array([c[0],y,c[2]]); a=h[0]+.010; sq=(1,(h[2]+.008)/a)
        def f(p,an,r):
            q=p.copy()
            if r>a+.02: q[1]+=.020*abs(math.sin(an))**2-.010*math.cos(an)
            if p[1]>.05: q[1]-=.022*math.exp(-(p[0]/.022)**2); q[0]*=1-.18*max(0,math.cos(an))
            return q
        s.tourne('coiffe',o,[(a,-.006),(a+.030,-.008),(a+.062,-.006),(a+.063,-.002),(a+.030,-.001),(a+.004,.004),(a-.002,.045),(a-.010,.082),(a*.55,.094),(.004,.092)],R,28,sq,(1,.5,0),f); s.tourne('cuir',o,[(a+.007,.002),(a+.006,.024)],R,28,sq)
    def chapeau_arriere(s,_,ymax,h0,tt):   # rond, rejeté en arrière comme sur la photo : le bord fait une auréole sombre
        c,h=s.tetec(tt,ymax,.66); R=rot((0,0,1),-.10)@rot((1,0,0),-.62); a=h[0]+.012; sq=(1,(h[2]+.004)/a); o=np.array([c[0],ymax-.052,c[2]-.030])
        f=lambda p,an,r: p+[0,.014*max(0,(r-a-.01)/.05)**1.5,0] if r>a+.01 else p
        s.tourne('coiffe',o,[(a,-.012),(a+.024,-.010),(a+.040,-.002),(a+.045,.005),(a+.040,.005),(a+.024,-.002),(a+.004,.004),(a-.003,.040),(a*.86,.066),(a*.5,.076),(.004,.077)],R,30,sq,(1,.5,0),f); s.tourne('cuir',o,[(a+.007,.000),(a+.005,.020)],R,30,sq)
    def plans(s,V,FF,AA):
        """Normales taillées en plans : on regroupe la peau par orientation, chaque groupe tire ses normales vers une même face."""
        n=np.zeros_like(V); E=[]
        for f in FF: q=np.cross(V[f[2]]-V[f[0]],V[f[-1]]-V[f[1]]); n[list(f)]+=q; E+=list(zip(f,f[1:]+f[:1]))
        n=nrm(n); E=np.array(E); E=np.r_[E,E[:,::-1]]; dg=np.maximum(np.bincount(E[:,0],minlength=len(V)),1)[:,None]
        def li(x,k):
            for _ in range(k): t=np.zeros_like(x); np.add.at(t,E[:,0],x[E[:,1]]); x=.4*x+.6*t/dg
            return x
        ns=nrm(li(n,3)); m=((V[:,2]>s.t.c[2]-.02)&(V[:,1]>s.t.menton-.03)&(AA[:,3]<.25)&~s.t.oreille[s.idv]).astype(float)
        for e in(s.oeilL,s.oeilR): m*=np.clip((np.linalg.norm((V-e)*[1,1.5,.6],axis=1)-.016)/.008,0,1)
        q=np.c_[ns*1.0,(V-s.t.c)/.075*.55]; al=np.random.default_rng(3); I_=np.where(m>.2)[0]; C_=q[[I_[0]]]
        for _ in range(51): d=((q[I_][:,None]-C_[None])**2).sum(-1).min(1); C_=np.r_[C_,q[[I_[d.argmax()]]]]
        for _ in range(10): k=((q[:,None]-C_[None])**2).sum(-1).argmin(1); C_=np.array([q[I_][k[I_]==j].mean(0) if (k[I_]==j).any() else C_[j] for j in range(len(C_))])
        m=li(m[:,None],1)*.60; return nrm(n*(1-m)+nrm(li(nrm(C_[k,:3]),2))*m)
    def blender(s,C):
        out=[]
        for mt,l in s.parts.items():
            n=0;VV=[];FF=[];AA=[];WW=[];MM=[]
            for V,F_,A,Wt,M_ in l: MM.append(M_);VV.append(V);AA.append(A);WW.append(Wt);FF+=[[i+n for i in f] for f in F_]; n+=len(V)
            VV=np.concatenate(VV); AA=np.concatenate(AA); WW=np.concatenate(WW); me=bpy.data.meshes.new(s.nom+'_'+mt); me.from_pydata(np.c_[VV[:,0],-VV[:,2],VV[:,1]].tolist(),[],FF)
            ix=np.argsort(-WW,1)[:,:4]; ww=np.take_along_axis(WW,ix,1); ww/=ww.sum(1,keepdims=True)
            a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[AA[:,:3],np.ones(len(AA))].astype('f4').ravel())
            ob=bpy.data.objects.new(me.name,me); C.objects.link(ob); me.materials.append(bpy.data.materials.get(mt) or bpy.data.materials.new(mt)); me.polygons.foreach_set('use_smooth',[True]*len(FF))
            if mt=='visage': n_=s.plans(VV,FF,AA); me.normals_split_custom_set_from_vertices(np.c_[n_[:,0],-n_[:,2],n_[:,1]].tolist())
            for j in range(NJ): 
                if (WW[:,j]>0).any(): ob.vertex_groups.new(name=S[j][0])
            g={v.name:v for v in ob.vertex_groups}
            for i in range(len(VV)):
                for k in range(4):
                    if ww[i,k]>.004: g[S[ix[i,k]][0]].add([i],float(ww[i,k]),'REPLACE')
            if mt=='visage': me.attributes.new('_PT','FLOAT_COLOR','POINT').data.foreach_set('color',AA[:,3:].astype('f4').ravel())
            if MM[0]:
                ob.shape_key_add(name='Basis')
                for e in EXPR: d=np.concatenate([m[e] for m in MM]); kb=ob.shape_key_add(name=e); kb.data.foreach_set('co',np.c_[VV[:,0]+d[:,0],-VV[:,2]-d[:,2],VV[:,1]+d[:,1]].astype('f4').ravel())
            if len(FF)>900 and not MM[0] and mt not in('visage','cheveux','peau')+ENTIERS:   # ce qui suit les expressions reste entier 
                md=ob.modifiers.new('d','DECIMATE'); md.ratio=.42; bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_apply(modifier='d')
            out.append(ob)
        return out
# ---------- mouvements
def axang(R): t=math.acos(max(-1,min(1,(np.trace(R)-1)/2))); return nrm(np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])),t
def prise(h,q):
    """Axes de fermeture de la main : doigts, puis les deux os du pouce (axe, angle pour une main fermée)."""
    X=h.X0; ax,d0,n0=paume(X,q); tr=nrm(jt(X,'finger5-1.'+q)-jt(X,'finger2-1.'+q)); a,b,c=[jt(X,f'finger1-{k}.{q}') for k in(1,2,3)]
    R1=between(b-a,d0*.62+n0*.72+tr*.16); R2=between(R1@(c-b),d0*.42+n0*.38+tr*.80)@R1; return (ax,*axang(R1),*axang(R1.T@R2))
class Pose:
    """Rotations monde R[f,j] et position des hanches T[f], sur le squelette d'un homme."""
    def __init__(p,h,R,T): p.h,p.R,p.T=h,R,T
    def copy(p): return Pose(p.h,p.R.copy(),p.T.copy())
    def fk(p):
        P=np.zeros(p.R.shape[:2]+(3,)); P[:,0]=p.T
        for j in range(1,NJ): P[:,j]=P[:,PA[j]]+p.R[:,PA[j]]@(p.h.J[j]-p.h.J[PA[j]])
        return P
    def enfants(p,j): return [k for k in range(NJ) if _desc(k,j)]
    def tourner(p,j,D_):   # D_ : rotation monde appliquée à j et à toute sa descendance
        for k in p.enfants(j): p.R[:,k]=D_@p.R[:,k]
    def ik(p,q,cible,pole,wgt=1.,main=None):
        a,b,c=ID['arm'+q],ID['for'+q],ID['hand'+q]; P=p.fk(); J=p.h.J; l1=np.linalg.norm(J[b]-J[a]); l2=np.linalg.norm(J[c]-J[b]); cible=np.broadcast_to(cible,P[:,0].shape); w=np.broadcast_to(wgt,(len(P),))
        for f in range(len(P)):
            t=P[f,c]*(1-w[f])+cible[f]*w[f]-P[f,a]; d=min(np.linalg.norm(t),(l1+l2)*.985); t=nrm(t); po=np.asarray(pole,float); po=nrm(po-t*(po@t)); ca=(l1*l1+d*d-l2*l2)/(2*l1*d); e=P[f,a]+t*l1*ca+po*l1*math.sqrt(max(0,1-ca*ca)); h=P[f,a]+t*d
            D1=between(P[f,b]-P[f,a],e-P[f,a]); D2=between(P[f,c]-P[f,b],h-e)
            p.R[f,a]=D1@p.R[f,a]; p.R[f,b]=D2@p.R[f,b]
            for k in(c,c+1,c+2,ID['pou'+q],ID['pob'+q]): p.R[f,k]=D2@p.R[f,k]
        if main is not None: p.main(q,*main)
    def jambe(p,q,cible,pole=(0,0,1.)):
        """Pose la cheville sur une cible et garde le pied à plat."""
        a,b,c=ID['leg'+q],ID['shin'+q],ID['foot'+q]; J=p.h.J; l1=np.linalg.norm(J[b]-J[a]); l2=np.linalg.norm(J[c]-J[b]); P=p.fk(); cible=np.broadcast_to(cible,P[:,0].shape); sg=1 if q=='L' else -1
        for f in range(len(P)):
            t=cible[f]-P[f,a]; d=min(np.linalg.norm(t),(l1+l2)*.995); t=nrm(t); po=np.asarray(pole,float)+[sg*.25,0,0]; po=nrm(po-t*(po@t)); ca=(l1*l1+d*d-l2*l2)/(2*l1*d); e=P[f,a]+t*l1*ca+po*l1*math.sqrt(max(0,1-ca*ca)); h=P[f,a]+t*d
            p.R[f,a]=between(J[b]-J[a],e-P[f,a]); p.R[f,b]=between(J[c]-J[b],h-e); p.R[f,c]=p.R[f,c+1]=rot((0,1,0),sg*.22)
    def main(p,q,doigts,paume,curl=(.5,.6),w=1.):
        """Oriente la main : direction des doigts et de la paume dans le repère du personnage, puis ferme les doigts."""
        J=p.h.J; c=ID['hand'+q]; d0=nrm(J[c+1]-J[c]); sg=1 if q=='L' else -1; i,l=p.h.X0[SK['joints'][BO['finger2-1.'+q]['head']]].mean(0),p.h.X0[SK['joints'][BO['finger5-1.'+q]['head']]].mean(0); n0=nrm(np.cross(d0,l-i))*-sg; 
        d,n=nrm(doigts),np.asarray(paume,float); n=nrm(n-d*(n@d)); A=np.stack([d0,n0,np.cross(d0,n0)],1); B=np.stack([d,n,np.cross(d,n)],1); Rm=B@A.T
        for f in range(len(p.R)): p.R[f,c]=Rm
        p.doigts(q,curl)
    def doigts(p,q,curl):
        J=p.h.J; c=ID['hand'+q]; sg=1 if q=='L' else -1; X=p.h.X0; i,l=X[SK['joints'][BO['finger2-1.'+q]['head']]].mean(0),X[SK['joints'][BO['finger5-1.'+q]['head']]].mean(0); ax=nrm(l-i); d0=nrm(J[c+1]-J[c]); 
        n0=nrm(np.cross(d0,ax))*-sg; s_=1 if np.cross(ax,d0)@n0>0 else -1
        p.R[:,c+1]=p.R[:,c]@rot(ax,s_*curl[0]); p.R[:,c+2]=p.R[:,c+1]@rot(ax,s_*curl[1])
        _,a1,t1,a2,t2=prise(p.h,q); u=min(1,.12+curl[0]/1.25); k=ID['pou'+q]; p.R[:,k]=p.R[:,c]@rot(a1,t1*u); p.R[:,k+1]=p.R[:,k]@rot(a2,t2*u)
def _desc(k,j):
    while k>=0:
        if k==j: return True
        k=PA[k]
    return False
_c={}
def capture(h,n,a,b,face=True,avance=False):
    if n not in _c: _c[n]=M.BVH(f'{BV}/{n}.bvh')
    m=_c[n]; i0,i1=1+int(a*30),min(len(m.R),1+int(b*30)); J=h.J; suiv={'armL':'forL','forL':'handL','handL':'fingL','legL':'shinL','shinL':'footL','clavL':'armL'}; suiv.update({k[:-1]+'R':v[:-1]+'R' for k,v in list(suiv.items())}); cm={'clav':('Shoulder','Arm'),'arm':('Arm','ForeArm'),'for':('ForeArm','Hand'),'leg':('UpLeg','Leg'),'shin':('Leg','Foot')}
    R=np.tile(np.eye(3),(i1-i0,NJ,1,1))
    for j,(nm,pa,_,c) in enumerate(S):
        if c is None: R[:,j]=R[:,pa]; continue
        k=m.n.index(c); A=np.eye(3); s=nm[:-1]
        if s in cm and s!='clav': L='Left' if nm[-1]=='L' else 'Right'; A=between(J[ID[suiv[nm]]]-J[j],m.d(L+cm[s][0],L+cm[s][1]))
        if s=='hand': A=prevA
        prevA=A if s=='for' else locals().get('prevA')
        R[:,j]=m.R[i0:i1,k]@m.R[0,k].T@A
    ech=(J[ID['legL'],1])/(-(m.P[0,m.n.index('LeftToeBase')]-m.P[0,m.n.index('LeftUpLeg')])[1]); T=m.P[i0:i1,0]*ech
    fw=(T[-1]-T[0]) if avance else (R[:,0]@np.array([0,0,1.])).mean(0); y=rot((0,1,0),-math.atan2(fw[0],fw[2])); p=Pose(h,y@R,T@y.T); p.T-=p.T.mean(0)*[1,0,1]; sol(p); return p
def sol(p):   # pieds au sol
    J=p.h.J; P=p.fk(); mn=np.full(len(P),9.)
    for q in'LR':
        a,b=ID['foot'+q],ID['toe'+q]
        for j,pt in((a,np.array([J[a][0],0,J[a][2]-.05])),(b,np.array([J[b][0],0,J[b][2]])),(b,np.array([J[b][0],0,J[b][2]+.06]))): mn=np.minimum(mn,(P[:,j]+p.R[:,j]@(pt-J[j]))[:,1])
    k=np.ones(5)/5; mn=np.convolve(np.pad(mn,2,'edge'),k,'valid'); p.T[:,1]-=mn
def droit(p,mx=6.):
    """Borne l'inclinaison du buste (degrés) : au repos, un homme tient debout."""
    P=p.fk(); u=nrm(P[:,ID['neck']]-P[:,0]); mx=math.radians(mx)
    for f in range(len(P)):
        a=math.acos(min(1,u[f,1]))
        if a>mx:
            ax=nrm(np.cross(u[f],[0,1,0])); D_=rot(ax,(a-mx))
            for k in p.enfants(ID['spine']): p.R[f,k]=D_@p.R[f,k]
            p.R[f,ID['head']]=rot(ax,-(a-mx)*.45)@p.R[f,ID['head']]
    return p
def calme(p):
    """Attente : dos droit, et jamais une main derrière les fesses."""
    p=droit(p,6); P=p.fk(); J=p.h.J
    for q,s in(('L',1),('R',-1)):
        c=P[:,ID['hand'+q]].copy(); F=np.array([R@[0,0,1.] for R in p.R[:,0]]); L=np.array([R@[1.,0,0] for R in p.R[:,0]]); d=c-P[:,0]; z=(d*F).sum(1); x=(d*L).sum(1)*s
        c+=F*np.maximum(0,.03-z)[:,None]+L*(s*np.maximum(0,.21-x)*np.clip((.02-d[:,1])/.10,0,1))[:,None]; w=np.clip(np.maximum((.05-z)/.05,(.23-x)/.04*(d[:,1]<0)),0,1); w=np.convolve(np.pad(w,6,'edge'),np.ones(13)/13,'valid'); p.ik(q,c,(s*.55,-.2,-1),w)
    return p
def retenu(p,k):
    """Réduit l'ampleur des bras autour de leur pose moyenne : des hommes qui parlent bas."""
    for q in'LR':
        a=ID['arm'+q]; b=ID['clav'+q]; Q=M.quat(np.swapaxes(p.R[:,b],-1,-2)@p.R[:,a]); Q*=np.sign((Q*Q[:1]).sum(-1,keepdims=True)); m=nrm(Q.mean(0)); N=p.R[:,b]@M.mat(nrm(m*(1-k)+Q*k)); D_=N@np.swapaxes(p.R[:,a],-1,-2)
        for j in p.enfants(a): p.R[:,j]=D_@p.R[:,j]
        a,b=ID['for'+q],ID['arm'+q]; Q=M.quat(np.swapaxes(p.R[:,b],-1,-2)@p.R[:,a]); Q*=np.sign((Q*Q[:1]).sum(-1,keepdims=True)); m=nrm(Q.mean(0)); N=p.R[:,b]@M.mat(nrm(m*(1-k)+Q*k)); D_=N@np.swapaxes(p.R[:,a],-1,-2)
        for j in p.enfants(a): p.R[:,j]=D_@p.R[:,j]
    return p
CALME={'Weygand':('18_08',2,8),'Boby':('40_10',45.5,51.5),'Leon':('18_08',3,14),'Robert':('18_08',3,14),'Marcel':('40_10',24,34),'Inconnu':('40_10',17,26),'Susz':('40_10',30,50)}
PAS={'Marcel':'07_02','Susz':'08_01','Leon':'07_02','Robert':'08_01'}
def boucle(p,mini=40,maxi=400,K=10):
    """Choisit le meilleur raccord puis fond la fin sur le début."""
    n=len(p.R); f=np.concatenate([(p.R[:,:,:,k]*w).reshape(n,-1) for k,w in((0,1),(2,1))],1); best=(9e9,0,0)
    for a in range(K,n-mini,2):
        e=min(n,a+maxi); d=((f[a+mini:e]-f[a])**2).sum(1)+((f[a+mini-3:e-3]-f[a-3])**2).sum(1); i=int(d.argmin()); 
        if d[i]*(1+.0)<best[0]: best=(d[i],a,a+mini+i)
    _,a,b=best; q=Pose(p.h,p.R[a:b].copy(),p.T[a:b].copy()); 
    dr=(p.T[b]-p.T[a]) if b<n else p.T[b-1]-p.T[a]; q.derive=dr; Q=M.quat(q.R)
    for i in range(K):
        w=(i+1)/(K+1); w=w*w*(3-2*w); u=len(Q)-K+i; B_=M.quat(p.R[a-K+i]); s=np.sign((Q[u]*B_).sum(-1,keepdims=True)); Q[u]=nrm(Q[u]*(1-w)+B_*s*w); q.T[u]=q.T[u]*(1-w)+(p.T[a-K+i]+dr*[1,0,1])*w
    q.R=M.mat(Q); return q
def assis(h,p,siege,avance=.0):
    """Garde le haut du corps de la capture, assoit les jambes."""
    q=p.copy(); n=len(q.R); y=q.R[:,0]@np.array([0,0,1.]); 
    h0=nrm(q.R[:,0].mean(0)[:,2]*[1,0,1]); base=rot((0,1,0),math.atan2(h0[0],h0[2])); D_=rot((1,0,0),.10+avance)@base@np.array([r.T for r in q.R[:,0]]); q.tourner(0,D_)
    J=h.J
    for s_,sg in(('L',1),('R',-1)):
        a,b,c,t=[ID[k+s_] for k in('leg','shin','foot','toe')]; R1=between(J[b]-J[a],(sg*.20,-.10,1.)); R2=between(J[c]-J[b],(sg*.03,-1,.06 if sg>0 else -.22)); q.R[:,a]=R1; q.R[:,b]=R2; q.R[:,c]=q.R[:,t]=rot((0,1,0),sg*.18)@(rot((1,0,0),.0 if sg>0 else .22))
    q.T[:]=[0,siege+.095,0]; return q
def clip(p,pas=2):
    R=p.R[::pas]; L=np.zeros(R.shape[:2]+(3,3)); 
    for j in range(NJ): L[:,j]=R[:,j] if PA[j]<0 else np.swapaxes(R[:,PA[j]],-1,-2)@R[:,j]
    Q=M.quat(L); 
    for f in range(1,len(Q)): Q[f]*=np.where((Q[f]*Q[f-1]).sum(-1,keepdims=True)<0,-1,1)
    return dict(n=len(Q),fps=30/pas,q=base64.b64encode(np.round(Q*32767).astype('<i2').tobytes()).decode(),t=[[round(float(x),4) for x in t] for t in p.T[::pas]])

def fabriquer():
    """Six têtes bien distinctes, chacune partie d'un type vu sur les photos du C3 et du C2 : traits forcés d'un cran pour se lire de loin."""
    return [
     # cuisinier : tête carrée, nez large et court, joues pleines, barbe de trois jours
     Homme('Robert',{'age':.35,'eye-height2-incr':.7,'head-square':.55,'head-fat-incr':.35,'nose-width3-incr':.9,'nose-point-width-incr':.8,'nose-scale-vert-decr':.3,'chin-width-incr':.8,'chin-cleft-incr':.8,'cheek-volume-incr':.6,'mouth-scale-horiz-incr':.5,'mouth-angles-up':.5,'eyebrows-trans-forward':.7,'neck-scale-horiz-incr':.6,'ear-lobe-incr':.6},1.72,'','long','beret',1,'roulees','chemise',('bretelles',),('bas',1,1.),(.060,.010),(.0052,-.002,-.001)),
     # long visage maigre, grand nez busqué, sourire en coin (photo 19, au béret)
     Homme('Marcel',{'eye-height2-incr':.7,'head-oval':.5,'head-scale-horiz-decr':.5,'nose-hump-incr':.9,'nose-scale-vert-incr':.7,'nose-scale-depth-incr':.7,'nose-point-down':.5,'cheek-bones-incr':.6,'cheek-volume-decr':.6,'chin-prominent-incr':.6,'mouth-angles-up':.9,'mouth-laugh-lines-in':.7,'mouth-scale-horiz-incr':.6,'l-eye-eyefold-angle-down':.4,'r-eye-eyefold-angle-down':.4,'ear-wing-incr':.5},1.76,'','long','beret',2,'longues','pull',(),('bas',1,1.),(.064,.008),(.0040,-.004,.0005)),
     # visage rond et jeune, nez retroussé, pommettes hautes, tignasse ondulée rousse, taches de rousseur
     Homme('Boby',{'eye-height2-incr':.9,'head-round':.6,'nose-curve-concave':.8,'nose-point-up':.9,'nose-scale-vert-decr':.5,'cheek-bones-incr':.8,'cheek-volume-incr':.5,'eye-scale-incr':.7,'chin-height-decr':.4,'chin-triangle':.4,'mouth-angles-up':.6,'mouth-upperlip-volume-incr':.4,'mouth-lowerlip-volume-incr':.4},1.69,'','golf',None,3,'longues','pull',(),('ondes',1,1.),(.060,.006),(.0038,-.001,.001)),
     # taillé à la serpe : pommettes, joues creuses, menton long, yeux enfoncés (photo 03, à la casquette)
     Homme('Susz',{'age':.45,'head-rectangular':.9,'head-fat-decr':.6,'cheek-bones-incr':1.,'cheek-volume-decr':1.,'cheek-inner-decr':.6,'nose-scale-depth-incr':.6,'nose-hump-incr':.5,'nose-width1-decr':.4,'chin-height-incr':.7,'chin-bones-incr':.7,'eyebrows-trans-forward':1.,'eye-push1-in':.5,'eye-height2-incr':.35,'mouth-lowerlip-volume-decr':.4,'mouth-upperlip-volume-decr':.5,'mouth-laugh-lines-in':.6,'eye-bag-incr':.4},1.81,'','long','casquette',4,'longues','chemise',('ceinture','poches'),('bas',1,1.),(.058,.014),(.0048,-.003,-.002)),
     # tout jeune, visage étroit, oreilles décollées, raie sur le côté (photo 02, au bout de la table)
     Homme('Weygand',{'eye-height2-incr':.8,'head-invertedtriangular':.6,'head-scale-horiz-decr':.5,'head-fat-decr':.4,'nose-scale-vert-incr':.4,'nose-greek-incr':.6,'nose-width3-decr':.5,'ear-wing-incr':1.,'ear-scale-incr':.5,'chin-width-decr':.6,'forehead-scale-vert-incr':.3,'eye-scale-incr':.5,'mouth-scale-horiz-incr':.4,'mouth-lowerlip-volume-incr':.3,'mouth-angles-up':.7},1.74,'','short',None,5,'roulees','chemise',('foulard','ceinture','poches'),('raie',1,1.),(.066,.010),(.0034,0.,.001)),
     # l'ancien : visage lourd, nez en patate, poches sous les yeux, bajoues, grosse moustache
     Homme('Leon',{'age':.9,'head-square':.4,'head-fat-incr':.9,'head-age-incr':.7,'nose-volume-incr':.7,'nose-point-width-incr':1.,'nose-flaring-incr':.6,'nose-base-down':.4,'eye-bag-incr':1.,'eye-height2-incr':.5,'eye-eyefold-down':.35,'eye-corner2-down':.5,'cheek-trans-down':.6,'neck-double-incr':.7,'chin-jaw-drop-incr':.5,'mouth-angles-down':.3,'ear-scale-incr':.6,'ear-lobe-incr':1.},1.70,'','long','feutre',6,'longues','chemise',('ceinture','moustache'),('bas',1,1.),(.075,.016),(.0062,-.003,-.0005)),
     # essai d'après photo : traits mesurés sur l'homme au chapeau de la Baraque des Feuilles (photo.py), un peu appuyés
     Homme('Inconnu',dict(json.load(open(D+'/homme_photo.json'))['cibles']),1.77,'','long','arriere',7,'longues','chemise',('ceinture','poches'),('raie',-1,1.),(.064,.010),(.0036,.000,-.0025))]
def mouvements(H):
    A={}; R,Ma,B,Su,We,Le,In=H
    def base(h,n,a,b,**k): 
        p=capture(h,n,a,b); c=boucle(p,**k); 
        for q in'LR': c.doigts(q,(.35,.45))
        return c
    # le cuisinier remue : bras droit en rond au-dessus de la bassine, l'autre main posée sur la hanche
    p=droit(base(R,'18_08',2,12,mini=100,maxi=240),5); n=len(p.R); c=R.J[ID['footL']]; p.T[:]=p.T*[.6,1,.6]; p.T[:,1]-=.012; p.tourner(ID['spine'],np.tile(rot((1,0,0),.13),(n,1,1))); p.jambe('L',np.array([.19,c[1],.05])); p.jambe('R',np.array([-.19,c[1],-.05])); t=np.arange(n)/n*2*math.pi*max(2,round(n/30/2.3)); ct=np.stack([-.03+.10*np.cos(t),1.05+.012*np.sin(2*t),.50+.09*np.sin(t)],1)
    p.ik('R',ct,(-.75,-.6,-.3),1,((.25,-.35,.9),(.8,-.35,-.25),(1.15,1.2))); tw=np.sin(t)*.05
    p.tourner(ID['chest'],np.array([rot((0,1,0),a) for a in tw])); p.ik('L',np.array([.245,1.0,.045]),(.9,-.1,-.5),1,((-.75,-.45,.35),(-.5,.1,-.6),(.5,.6))); 
    p.tourner(ID['head'],np.tile(rot((1,0,0),.16),(n,1,1))); A[R.nom]={'remuer':clip(p)}
    siege,tab=.475,.80
    # à table : l'un explique avec les mains, l'autre écoute, coudes sur la table
    p=assis(Ma,base(Ma,'18_08',2,16,mini=90,maxi=240),siege,.17); n=len(p.R); P=p.fk(); c=P[:,ID['handR']].copy(); c=(c-c.mean(0))*[.9,.6,.8]+[-.17,tab+.12,.47]; c[:,1]=np.maximum(c[:,1],tab+.06); p.ik('R',c,(-.8,-.7,-.2)); p.doigts('R',(.25,.3)); p.ik('L',np.array([.17,tab+.035,.40]),(.8,-.7,-.1),1,((-.75,-.02,.65),(0,-1,0),(.12,.15))); A[Ma.nom]={'parler_assis':clip(p)}
    p=assis(B,base(B,'40_10',18,34,mini=100,maxi=260),siege,.16); n=len(p.R); p.ik('L',np.array([.16,tab+.035,.40]),(.8,-.7,-.1),1,((-.95,.0,.3),(0,-1,0),(.2,.3))); p.ik('R',np.array([-.09,tab+.045,.42]),(-.8,-.7,-.1),1,((.95,.0,.25),(0,-1,0),(.2,.3))); p.tourner(ID['head'],np.tile(rot((0,1,0),.12)@rot((1,0,0),.05),(n,1,1))); A[B.nom]={'ecouter_assis':clip(p)}
    p=assis(In,base(In,'40_10',34,50,mini=100,maxi=260),siege,.20); n=len(p.R); p.ik('L',np.array([.12,tab+.040,.43]),(.8,-.7,-.1),1,((-.95,.05,.3),(0,-1,0),(.45,.5))); p.ik('R',np.array([-.12,tab+.050,.40]),(-.8,-.7,-.1),1,((.80,.0,.55),(0,-1,0),(.35,.45))); A[In.nom]={'ecouter_assis':clip(p)}
    # debout : attendre, écouter, parler
    A[Su.nom]={'attendre':clip(calme(base(Su,'40_10',30,50,mini=120,maxi=300)))}
    A[Le.nom]={'parler':clip(PARLE(base(Le,'18_08',4,17.3,mini=100,maxi=260)))}
    # le porteur : marcher, porter une bûche à l'épaule, ramasser, attendre
    w=capture(We,'07_01',0,9,avance=True); w=boucle(w,mini=26,maxi=44,K=6); 
    for q in'LR': w.doigts(q,(.45,.55))
    dv=np.linalg.norm(w.derive[[0,2]])/(len(w.R)/30); n=len(w.R); w.T[:,2]-=np.linspace(0,1,n,endpoint=False)*w.derive[2]; w.T[:,0]-=np.linspace(0,1,n,endpoint=False)*w.derive[0]; w.T-=w.T.mean(0)*[1,0,1]
    c=w.copy(); P=c.fk(); c.ik('R',P[:,ID['chest']]*[1,0,1]+[-.225,0,.30]+np.stack([0*P[:,0,0],P[:,ID['armR'],1]+.045,0*P[:,0,0]],1),(-.5,-1,.25),1,((.35,.85,.2),(.75,-.3,-.4),(.9,1.0)))
    a=calme(base(We,*CALME['Weygand'],mini=105,maxi=170)); r=capture(We,'26_10',0,5.8); 
    for q in'LR': r.doigts(q,(.5,.5))
    A[We.nom]={'porter':{**clip(c,1),'v':round(float(dv),3)},'attendre':clip(a),'ramasser':clip(r)}; 
    # la journée jouable : chacun sait marcher et attendre ; les joueurs portent, scient et fendent. Les mains sont recalées sur l'outil par le jeu.
    def allure(h,n,a,b,mini,maxi,K,bras):
        """Boucle de marche ou de course sur place : pied gauche devant à l'image 0, vitesse lue sur le pied posé."""
        w=boucle(capture(h,n,a,b,avance=True),mini=mini,maxi=maxi,K=K); n=len(w.R)
        for q,s in(('L',1),('R',-1)):
            w.doigts(q,(.75,.85))
            for k in w.enfants(ID['arm'+q]): w.R[:,k]=rot((0,0,1),s*(bras+BRAS))@w.R[:,k]
        dv=np.linalg.norm(w.derive[[0,2]])/(n/30)
        for i in(0,2): w.T[:,i]-=np.linspace(0,1,n,endpoint=False)*w.derive[i]
        w.T-=w.T.mean(0)*[1,0,1]; k=int((w.fk()[:,ID['footL'],2]-w.fk()[:,ID['footR'],2]).argmax()); w.R=np.roll(w.R,-k,0); w.T=np.roll(w.T,-k,0)
        return w,round(float(dv),3)
    def marche(h): return allure(h,PAS.get(h.nom,'07_01'),0,9,26,44,6,.13)
    def tendre(h,cles,n=24):   # posture tenue entre des clés (temps, penché, vrille, bassin y, bassin z), pieds plantés
        p=Pose(h,np.tile(np.eye(3),(n,NJ,1,1)),np.zeros((n,3))); u=np.linspace(0,1,n); k=np.array(cles,float); I_=lambda c:np.interp(u,k[:,0],k[:,c]); J=h.J; p.T[:]=J[0]; p.T[:,1]+=I_(3); p.T[:,2]=J[0,2]+I_(4)
        for j,w in((ID['spine'],.45),(ID['chest'],.55)): p.tourner(j,np.array([rot((0,1,0),b*w)@rot((1,0,0),a*w) for a,b in zip(I_(1),I_(2))]))
        p.tourner(ID['head'],np.array([rot((1,0,0),-a*.45+.12) for a in I_(1)])); return p
    for h in H:
        a=A[h.nom]
        if 'marcher' not in a: w,dv=marche(h); a['marcher']={**clip(w,1),'v':dv}
        w,dv=allure(h,'16_35',0,2,20,27,4,.05); a['courir']={**clip(w,1),'v':dv}; print('COURSE',h.nom,len(w.R),dv)
        if 'attendre' not in a: a['attendre']=clip(calme(base(h,*CALME[h.nom],mini=105,maxi=240)))
        if h in(Su,Ma): a['parler']=clip(retenu(calme(base(h,'18_08',*((8,17.3) if h is Su else (5,14)),mini=90,maxi=240)),.20 if h is Su else .65))
        if h in(We,B,Su):
            p=tendre(h,[(0,.62,-.10,-.10,.10),(1,.20,.16,-.07,-.12)]); c=h.J[ID['footL']]; p.jambe('L',np.array([.13,c[1],.30])); p.jambe('R',np.array([-.17,c[1]+.02,-.30]))
            for q,s in(('L',1),('R',-1)): p.ik(q,np.stack([np.full(24,s*.03),np.full(24,.86),np.linspace(.74,.30,24)],1),(s,-.8,-.2)); p.doigts(q,(1.15,1.2))
            a['scier']=clip(p,1)
        if h in(We,B):
            p=tendre(h,[(0,.12,0,-.02,0),(.30,-.02,.05,-.02,-.02),(.50,-.24,.08,.0,-.03),(.64,.64,-.02,-.15,-.05),(.72,.68,0,-.16,-.05),(1,.12,0,-.02,0)],40); c=h.J[ID['footL']]; p.jambe('L',np.array([.17,c[1],.15])); p.jambe('R',np.array([-.17,c[1],-.13]))
            for q in'LR': p.doigts(q,(1.15,1.2))
            a['fendre']=clip(p,1)
        if h in(We,B): # se baisser : 26_10, le plus bas au milieu
            p=capture(h,'26_10',.6,4.4); m=int(p.T[:,1].argmin()); k=np.round(np.r_[np.linspace(0,m,16),np.linspace(m,len(p.R)-1,17)[1:]]).astype(int); p=Pose(h,p.R[k],p.T[k]); p.T-=p.fk()[:1,[ID['footL'],ID['footR']]].mean(1)*[1,0,1]; [p.doigts(q,(.5,.5)) for q in'LR']; a['baisser']=clip(p,1)
        if h in(Ma,B,In): # se lever du banc : l'acteur qui s'assoit, à l'envers
            p=capture(h,'13_05',28.,29.9); k=np.arange(len(p.R)-1,-1,-2); p=Pose(h,p.R[k],p.T[k]); p.T-=p.fk()[-1:,[ID['footL'],ID['footR']]].mean(1)*[1,0,1]; [p.doigts(q,(.35,.4)) for q in'LR']; p.T[:,[0,2]]=0; a['lever']=clip(p,1)
    print('MARCHE',n,round(dv,2),'m/s','ramasser hanche',r.T[:,1].min().round(2),r.T[:,1].argmin()/30)
    return A
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); H=fabriquer(); A=mouvements(H); obs=[]; js={'expr':list(EXPR),'os':[s[0] for s in S],'pa':PA,'h':[]}
    for i,h in enumerate(H):
        C=bpy.data.collections.new(h.nom); bpy.context.scene.collection.children.link(C); o=h.blender(C); obs+=o; print(h.nom,sum(len(x.data.polygons) for x in o),{x.name.split('_')[1]:len(x.data.polygons) for x in o}); js['h'].append(dict(nom=h.nom,oeil=[[round(float(v),4) for v in q] for q in(h.oeilL,h.oeilR)],j=[[round(float(v),4) for v in q] for q in h.J],main={q:[round(float(v),4) for k in prise(h,q) for v in np.atleast_1d(k)] for q in'LR'},clips=A[h.nom]))
    # AO de chaque homme seul, au repos ; poids écrits en attributs _SI/_SW pour three
    SC=bpy.context.scene; SC.render.engine='CYCLES'; SC.cycles.device='CPU'; SC.cycles.samples=32; SC.world=bpy.data.worlds.new('w'); SC.world.light_settings.distance=.22; SC.render.bake.target='VERTEX_COLORS'
    for i,h in enumerate(H):
        for o in obs:
            if o.name.startswith(h.nom): o.location.x=i*3
    for o in obs: b=o.data.color_attributes.new('AO','FLOAT_COLOR','POINT'); o.data.color_attributes.active_color=b; o.select_set(True); [setattr(m,'use_nodes',True) for m in o.data.materials]
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.bake(type='AO')
    for o in obs:
        o.location.x=0; me=o.data; n=len(me.vertices); a=np.empty(n*4,'f4'); b=np.empty(n*4,'f4'); me.color_attributes['AO'].data.foreach_get('color',a); me.color_attributes['Col'].data.foreach_get('color',b); b[0::4]*=a[0::4]; me.color_attributes['Col'].data.foreach_set('color',b); me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color=me.color_attributes['Col']; me.color_attributes.render_color_index=0
        SI=np.zeros((n,4),'f4'); SW=np.zeros((n,4),'f4'); gi=[ID[g.name] for g in o.vertex_groups]
        for v in me.vertices:
            l=sorted(((g.weight,gi[g.group]) for g in v.groups),reverse=True)[:4]; t=sum(w for w,_ in l) or 1
            for k,(w,j) in enumerate(l): SI[v.index,k]=j; SW[v.index,k]=w/t
        o.vertex_groups.clear()
        for nm,d in(('_SI',SI),('_SW',SW)): me.attributes.new(nm,'FLOAT_COLOR','POINT').data.foreach_set('color',d.ravel())
    bpy.ops.export_scene.gltf(filepath=OUT+'/hommes.glb',use_selection=True,export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_attributes=True,export_animations=False,export_texcoords=False,export_normals=True,export_skins=False,export_morph=True,export_morph_normal=False)
    json.dump(js,open(OUT+'/hommes.json','w'),separators=(',',':')); bpy.ops.wm.save_as_mainfile(filepath='/tmp/hommes.blend')
