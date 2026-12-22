"""Maquisards : corps MakeHuman (CC0), pose par visée d'os, vêtements obtenus en gonflant et lissant les zones du corps."""
import json, os, numpy as np, kit
from kit import Mesh,nrm,between,nz,mat
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'data')
V=[];UV=[];F=[];FT=[];g=''
for l in open(D+'/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(q) for q in p[1:4]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f' and g in('body','helper-l-eye','helper-r-eye'): F.append([int(q.split('/')[0])-1 for q in p[1:]]); FT.append(g)
V=np.array(V)*.1045; V=np.c_[V[:,0],-V[:,2],V[:,1]]; V[:,2]-=V[:13380,2].min()
SK=json.load(open(D+'/mh_default.mhskel')); WT=json.load(open(D+'/mh_default_weights.mhw'))['weights']
B=SK['bones']; J={k:V[i].mean(0) for k,i in SK['joints'].items()}; HD={b:J[B[b]['head']] for b in B}
order=[];
def _o(b):
    if b in order: return
    if B[b]['parent']: _o(B[b]['parent'])
    order.append(b)
for b in B: _o(b)
NEXT={'upperarm01':'lowerarm01','lowerarm01':'wrist','upperleg01':'lowerleg01','lowerleg01':'foot','wrist':'finger3-1'}
W=np.zeros((len(V),len(order)))
for b,l in WT.items():
    if b in B:
        for i,w in l: W[i,order.index(b)]=w
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
def reg(*pre): return W[:,[i for i,b in enumerate(order) if any(b.startswith(p) for p in pre)]].sum(1)
TOP=reg('spine01','spine02','spine03','breast','clavicle','shoulder','upperarm','lowerarm'); 
LEG=reg('root','pelvis','upperleg','lowerleg','spine05','spine04'); FOOT=reg('foot','toe'); HEAD=1-np.clip(TOP+LEG+FOOT+reg('wrist','finger','metacarpal','neck'),0,1)
nb=[[] for _ in V]
for f in F:
    for a,b in zip(f,f[1:]+f[:1]): nb[a].append(b); nb[b].append(a)
E0=np.array([(i,j) for i in range(len(V)) for j in nb[i]]); DEG=np.maximum(np.bincount(E0[:,0],minlength=len(V)),1)[:,None]
def lap(X,mask,n,k=.6):
    X=X.copy()
    for _ in range(n):
        S=np.zeros_like(X); np.add.at(S,E0[:,0],X[E0[:,1]]); X+=(S/DEG-X)*k*mask[:,None]
    return X
Fq=np.array([f if len(f)==4 else f+[f[-1]] for f in F])
def normals(X):
    n=np.cross(X[Fq[:,2]]-X[Fq[:,0]],X[Fq[:,3]]-X[Fq[:,1]]); N=np.zeros_like(X)
    for k in range(4): np.add.at(N,Fq[:,k],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9)
def person(name,pos,yaw,aim,lift=0.,beret=True,sleeves=1.,sd=1,spine=0.,head=(0,0)):
    """aim : direction visée par os, dans le repère du personnage (il regarde -Y, sa gauche est +X)."""
    R={};T={}
    for b in order:
        p=B[b]['parent']; Rp,Tp=(R[p],T[p]) if p else (np.eye(3),np.zeros(3)); h=Rp@HD[b]+Tp; r=Rp; base,_,sd_=b.partition('.')
        if b in('spine04','spine03','spine02'): r=kit.rot((1,0,0),spine/3)@Rp
        if b=='head': r=kit.rot((0,0,1),head[0])@kit.rot((1,0,0),head[1])@Rp
        if b in aim: r=between(Rp@(HD[NEXT[base]+'.'+sd_]-HD[b]),aim[b])@Rp
        if base.startswith('finger') and not base.startswith('finger1'): r=Rp@kit.rot((HD['finger2-1.'+sd_]-HD['finger5-1.'+sd_]),(-1 if sd_=='L' else 1)*(28 if '-1' in base else 40))
        R[b]=r; T[b]=h-r@HD[b]
    # vêtements dans la pose de repos : lissage des zones, puis gonflage
    X=V.copy(); top=TOP>.5; leg=LEG>.5; foot=FOOT>.5; wr=V[:,2]; armlen=reg('lowerarm')
    skinarm=(armlen>.5)&(sleeves<1); top&=~skinarm
    X=lap(X,(top*1.),6); X=lap(X,(leg*1.),6); X=lap(X,(foot*1.),14); N=normals(X)
    sw=np.zeros(len(V)); sw[top]=.017; sw[leg]=.020; sw[foot]=.013; low=leg&(V[:,2]<.62); sw[low]+=.014*(1-np.clip((V[low,2]-.12)/.5,0,1)); belt=top&(V[:,2]<1.05); sw[belt]+=.012
    X=X+N*sw[:,None]
    Y=np.einsum('vb,bij,vj->vi',W,np.array([R[b] for b in order]),X)+W@np.array([T[b] for b in order])
    N=normals(Y); o=sd*7.3
    for i in np.where(top|leg)[0]:   # plis
        q=Y[i]; Y[i]=q+N[i]*(.007*nz((q[0]*7,q[1]*7,q[2]*17),1,o)+.004*nz((q[0]*19,q[1]*19,q[2]*30),1,o))
    Y=lap(Y,((top|leg)*1.),1,.4); N=normals(Y)
    hz=V[:,2]; hd=HD['head']; scalp=(HEAD>.5)&(hz>hd[2]+.015)&(V[:,1]>hd[1]-.004-np.clip((hz-hd[2]-.05)*1.2,0,.125))
    cls=np.where(foot,3,np.where(leg,2,np.where(top,1,np.where(scalp,4,0)))); Y=Y+N*(scalp*.009)[:,None]
    yw=kit.rot((0,0,1),yaw); Z=Y@yw.T; NN=N@yw.T; b0=np.array(pos,float); 
    if lift is None: b0[2]-=Z[:13380,2].min()
    else: b0[2]+=lift
    names=['peau','tricot','pantalon','cuir','cheveux','oeil']; ms=[Mesh() for _ in names]; buck=[[] for _ in names]
    for f,g in zip(F,FT):
        c=5 if g!='body' else int(np.bincount([cls[i] for i in f]).argmax()); buck[c].append(f)
    for c,fs in enumerate(buck):
        ids=sorted({i for f in fs for i in f}); mp={i:k for k,i in enumerate(ids)}; P=Z[ids]
        hh=np.clip((V[ids,2]),0,2); uv=np.c_[np.arctan2(V[ids,0]-np.sign(V[ids,0])*.1*(V[ids,2]<.9),V[ids,1])*.35,hh]*2.2
        ms[c].add(P+b0,[[mp[i] for i in f] for f in fs],uv,(1,(sd*.31)%1,0),NN[ids])
    # iris, puis ourlets : un bourrelet cousu sur chaque limite de vêtement
    ids=sorted({i for f in buck[5] for i in f}); av=np.array(ms[5].A[0]); q=V[ids]
    for sg in(-1,1):
        k=np.where(np.sign(q[:,0])==sg)[0]; c=q[k].mean(0); fr=q[k][:,1].min(); d=np.linalg.norm(q[k]-[c[0],fr,c[2]],axis=1); av[k[d<.0085],2]=1
    ms[5].A[0]=av
    cl=[set() for _ in names]
    for c,fs in enumerate(buck):
        for f in fs: cl[c].update(f)
    def ourlet(a,b,m,rr,keep=lambda i:True,push=0.):
        e=np.array([i for i in cl[a]&cl[b] if keep(i)])
        if len(e)<6: return
        P=Z[e]; c=P.mean(0); U,_,Vt=np.linalg.svd(P-c,full_matrices=False); x,y=(P-c)@Vt[0],(P-c)@Vt[1]; an=np.arctan2(y,x); tt=np.linspace(-np.pi,np.pi,25)[:-1]; pts=[]
        for t in tt:
            w=np.exp(-(np.angle(np.exp(1j*(an-t)))/.28)**2)+1e-9; pts.append((P*w[:,None]).sum(0)/w.sum())
        pts=np.array(pts); g=pts-pts.mean(0); pts=pts+g/np.linalg.norm(g,axis=1,keepdims=True)*push+b0
        kit.tube(m,np.r_[pts,pts[:2]],rr,7,(1,(sd*.31)%1,0),us=.1)
    ourlet(1,2,ms[1],.017,push=.006); ourlet(1,0,ms[1],.013,lambda i:V[i,2]>1.3 and abs(V[i,0])<.14,.004)
    for s in(-1,1): ourlet(2,3,ms[2],.013,lambda i:V[i,0]*s>0,.008); ourlet(1,0,ms[1],.010,lambda i:V[i,0]*s>.14,.003)
    H=R['head']; top0=H@(np.array([hd[0],V[scalp,1].mean()-.0,V[HEAD>.5,2].max()]))+T['head']
    if beret:
        m=Mesh(); tl=yw@H@kit.rot((0,1,0),15*(1 if sd%2 else -1))@kit.rot((1,0,0),-9); P=[(.0,.030),(.05,.029),(.09,.023),(.114,.009),(.120,-.004),(.112,-.016),(.099,-.026),(.095,-.052)]
        kit.lathe(m,yw@top0+b0+tl@np.array([.010,.006,-.020]),P[::-1],22,(1,(sd*.31)%1,0),tl,2,6); kit.tube(m,[yw@top0+b0+tl@np.array([.010,.006,.006]),yw@top0+b0+tl@np.array([.010,.006,.024])],.004,5); ms.append(m); names.append('beret')
    out=[]
    for n,m in zip(names,ms):
        if m.n: out.append(m.build(f'{name}_{n}',mat(f'{n}{sd}' if n in('tricot','pantalon','beret') else n)))
    return out,{b:yw@(R[b]@HD[b]+T[b])+b0 for b in('wrist.L','wrist.R','head','finger3-1.L','finger3-1.R')}
