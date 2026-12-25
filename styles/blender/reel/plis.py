"""Les vrais plis des habits. Le tissu de chaque habit, taillé un peu trop long, est jeté dans Blender sur l'homme à demi accroupi, bras pliés,
puis l'homme se redresse (plis_tombe.py) ; il en reste un déplacement par point (../data/plis.npz) et deux images, relief et ombre des creux (plis_cuit.py).
Ici on pose ce déplacement sur la maille du jeu : le pantalon est affiné une fois, les hauts gardent la leur."""
import os, copy, numpy as np, bpy
D={} if os.environ.get('SANS_PLIS') else np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','plis.npz')) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','plis.npz')) else {}
nrm=lambda v: v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def affine(V,F,n=1,UV=None):
    """La même maille, n fois plus fine, à plat : les points gardent l'ordre de Blender, comme dans plis_cuit.py."""
    me=bpy.data.meshes.new('m'); me.from_pydata([tuple(map(float,v)) for v in V],[],F); ob=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(ob)
    if UV is not None: me.uv_layers.new(name='u').data.foreach_set('uv',np.array([c for f in UV for c in f],'f4').ravel())
    m=ob.modifiers.new('s','SUBSURF'); m.levels=n; m.subdivision_type='SIMPLE'; m.boundary_smooth='PRESERVE_CORNERS'; e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P=np.empty(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',P); FF=[list(p.vertices) for p in e.polygons]; u=None
    if UV is not None: q=np.empty(len(e.loops)*2,'f4'); e.uv_layers[0].data.foreach_get('uv',q); q=q.reshape(-1,2); u=[[tuple(map(float,q[i])) for i in p.loop_indices] for p in e.polygons]
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return P.reshape(-1,3).astype(float),FF,u
def porte(V,F,a):
    """Une valeur par point, portée sur la maille affinée."""
    r=[]
    for i in range(0,a.shape[1],3): b=np.zeros((len(V),3)); b[:,:min(3,a.shape[1]-i)]=a[:,i:i+3]; r.append(affine(b,F)[0])
    return np.concatenate(r,1)[:,:a.shape[1]]
def carre(F): return np.array([f if len(f)==4 else list(f)+list(f[-1:]) for f in F])
def normales(P,F):
    n=np.zeros_like(P)
    for k in range(4):
        a,b,c=P[F[:,k]],P[F[:,(k+1)%4]],P[F[:,k-1]]; u,v=nrm(b-a),nrm(c-a); np.add.at(n,F[:,k],nrm(np.cross(b-a,c-a))*np.arccos(np.clip((u*v).sum(1),-1,1))[:,None])
    return nrm(n)
def cadre(P,F,N):
    """Un repère par point qui ne dépend que de la maille : la normale et la direction du premier voisin. Le même pli va ainsi à tous les hommes."""
    v=np.full(len(P),-1)
    for k in range(4): a,b=F[:,k],F[:,(k+1)%4]; m=v[a]<0; v[a[m]]=b[m]
    t=P[v]-P; t=nrm(t-N*(t*N).sum(1,keepdims=True)); return np.stack([t,np.cross(N,t),N],2)
def tombe(p,habit,piece,poids=None):
    """p : l'habit ajusté à l'homme (habits.Piece) ; poids(V) : où les plis s'effacent (0 à 1)."""
    k=f'{habit}_{piece}'
    if k not in D: return p
    if piece=='haut':   # rangé par point de l'habit d'origine : le pli va à tous ceux qui le portent, manches coupées ou non
        q=copy.copy(p); F=carre(p.F); n=normales(p.V,F); N0=max(len(D[k]),p.id0.max()+1); d=np.zeros((N0,3)); d[:len(D[k])]=D[k]; d=d[p.id0]; vo=np.full(N0,-1); vo[:len(D[k])]=D[k+'_v']; inv=np.full(N0+1,-1); inv[p.id0]=np.arange(len(p.V)); v=inv[vo[p.id0]]; ok=v>=0; v=np.where(ok,v,0)
        t=p.V[v]-p.V; t=nrm(t-n*(t*n).sum(1,keepdims=True)); C=np.stack([t,np.cross(n,t),n],2); d=d*ok[:,None]
        E=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]); g=np.bincount(E.ravel(),minlength=len(p.V)).astype(float); l=d[:,2].copy()   # le tissu simulé est tombé plus près du corps : on garde les plis, pas l'amaigrissement
        for _ in range(16): l=.4*l+.6*(np.bincount(E[:,0],l[E[:,1]],len(l))+np.bincount(E[:,1],l[E[:,0]],len(l)))/g
        d[:,2]-=np.minimum(l,0); q.V=p.V+np.einsum('ijk,ik->ij',C,d); return q
    q=copy.copy(p); d=D[k].astype(float)
    if piece=='bas': q.W=porte(p.V,p.F,p.W); q.V,q.F,q.UV=affine(p.V,p.F,1,p.UV); q.W=np.clip(q.W,0,1); q.W/=q.W.sum(1,keepdims=True); q.ilot=np.zeros(len(q.V),int); q.id0=np.arange(len(q.V)); q.r=np.zeros((len(q.V),3),int); q.w=np.zeros((len(q.V),3))
    if len(d)!=len(q.V): print('plis : maille différente',k,len(d),len(q.V)); return p
    F=carre(q.F); C=cadre(q.V,F,normales(q.V,F)); w=1. if poids is None else poids(q.V)[:,None]; q.V=q.V+np.einsum('ijk,ik->ij',C,d)*w; return q
