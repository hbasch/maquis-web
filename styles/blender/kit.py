"""Outils de modélisation : maillages construits en numpy, puis passés à Blender (biseaux, AO Cycles, export glTF)."""
import bpy, math
import numpy as np
from mathutils import noise, Vector
rng=np.random.default_rng(43)
def seed(s):
    global rng; rng=np.random.default_rng(s)
def nrm(v): v=np.asarray(v,float); return v/(np.linalg.norm(v)+1e-9)
def rot(ax,deg):
    ax=nrm(ax); a=math.radians(deg); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def between(a,b):
    a,b=nrm(a),nrm(b); v=np.cross(a,b); s=np.linalg.norm(v); c=a@b
    return np.eye(3) if s<1e-6 else rot(v,math.degrees(math.atan2(s,c)))
def nz(p,f=1.0,o=0.): return noise.noise(Vector((p[0]*f+o,p[1]*f+o*1.7,p[2]*f-o)))

class Mesh:
    """Accumule des morceaux : sommets, faces, uv par coin, aux (ao, variation, spécial), normales facultatives."""
    def __init__(s): s.V=[];s.F=[];s.U=[];s.A=[];s.N=[];s.n=0;s.sm=[]
    def add(s,V,F,U,A=(1,.5,0),N=None,smooth=True):
        V=np.asarray(V,float); A=np.asarray(A,float); A=np.tile(A,(len(V),1)) if A.ndim==1 else A
        U=np.asarray(U,float)
        s.V.append(V); s.A.append(A); s.N.append(np.zeros_like(V) if N is None else np.asarray(N,float))
        percorner = len(U)!=len(V) or getattr(s,'_pc',False)
        k=0
        for f in F:
            s.F.append([i+s.n for i in f]); s.sm.append(smooth)
            for i in f: s.U.append(U[k] if percorner else U[i]); k+=1
        s.n+=len(V)
    def build(s,name,mat=None):
        me=bpy.data.meshes.new(name); me.from_pydata(np.concatenate(s.V).tolist(),[],s.F)
        uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',np.asarray(s.U,'f4').ravel())
        me.polygons.foreach_set('use_smooth',s.sm)
        A=np.concatenate(s.A); a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[A,np.ones(len(A))].astype('f4').ravel())
        N=np.concatenate(s.N)
        if np.abs(N).sum()>0: me.normals_split_custom_set_from_vertices([tuple(nrm(n)) for n in N])
        ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
        if mat: me.materials.append(mat)
        return ob

_m={}
def mat(n):
    if n not in _m: _m[n]=bpy.data.materials.new(n)
    return _m[n]

def tube(m,pts,r,k=8,A=(1,.5,0),us=1.,vs=1.,cap=None,rough=0.,capm=None,flare=0,seedo=0.):
    """Tube le long de pts ; uv : u autour, v en mètres."""
    pts=np.asarray(pts,float); n=len(pts); r=np.broadcast_to(np.asarray(r,float),(n,)); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    V=[];U=[];ref=np.array([0.3,.9,.1])
    t0=nrm(pts[1]-pts[0]); a=nrm(np.cross(t0,ref)) if abs(t0@nrm(ref))<.95 else nrm(np.cross(t0,[1,0,0]))
    for i,p in enumerate(pts):
        t=nrm(pts[min(i+1,n-1)]-pts[max(i-1,0)]); a=nrm(a-t*(a@t)); c=np.cross(t,a)
        for j in range(k+1):
            an=2*math.pi*j/k; d=a*math.cos(an)+c*math.sin(an); q=r[i]*(1+rough*nz(d*1.3+p*1.1,1,seedo))
            if flare: q+=flare*math.exp(-L[i]/.28)*(.35+.65*max(0,math.sin(an*2.5+seedo))) 
            V.append(p+d*q); U.append((j/k*us,L[i]*vs))
    F=[(i*(k+1)+j,i*(k+1)+j+1,(i+1)*(k+1)+j+1,(i+1)*(k+1)+j) for i in range(n-1) for j in range(k)]
    m.add(V,F,U,A)
    if cap:
        for e,i in ((0,0),(1,n-1)):
            c0=pts[i]; ring=V[i*(k+1):i*(k+1)+k]; VV=[c0]+list(ring)
            UU=[(.5,.5)]+[(.5+.45*math.cos(2*math.pi*j/k),.5+.45*math.sin(2*math.pi*j/k)) for j in range(k)]
            FF=[(0,1+(j+1)%k,1+j) if e==0 else (0,1+j,1+(j+1)%k) for j in range(k)]
            cap.add(VV,FF,UU,(A[0],A[1],1),smooth=False)

def plank(m,c,L,W,T,R=np.eye(3),warp=.004,ch=.004,row=None,nrow=8,A=None,seg=6,us=1/1.6):
    """Planche le long de X local, chanfreinée, un peu voilée. L'uv prend une seule planche de la texture."""
    row=rng.integers(nrow) if row is None else row; u0=rng.random(); A=(1,rng.random(),0) if A is None else A
    prof=[(-W/2+ch,-T/2),(W/2-ch,-T/2),(W/2,-T/2+ch),(W/2,T/2-ch),(W/2-ch,T/2),(-W/2+ch,T/2),(-W/2,T/2-ch),(-W/2,-T/2+ch)]
    V=[];tw=rng.normal(0,warp,3); pc=[]
    o=rng.random()*50
    for i in range(seg+1):
        x=(i/seg-.5)*L; f=i/seg*2-1; e=L/2*rng.normal(0,.004) if i in(0,seg) else 0
        for (y,z) in prof: V.append([x+e, y+tw[0]*f*f+nz((x*1.3,y,0),1,o)*warp*.8, z+tw[1]*f*f*1.5+tw[2]*f*y*3])
    F=[];U=[]; per=[0]
    for a,b in zip(prof,prof[1:]+prof[:1]): per.append(per[-1]+math.dist(a,b))
    for i in range(seg):
        for j in range(8):
            F.append((i*8+j,i*8+(j+1)%8,(i+1)*8+(j+1)%8,(i+1)*8+j))
            def uv(ii,jj):
                y,z=prof[jj%8]; vv=(y/W+.5)*.8+.1 if j in(0,4) else .12+(z/T+.5)*.12
                return (u0+(ii/seg)*L*us,(row+vv)/nrow)
            U+= [uv(i,j),uv(i,j+1),uv(i+1,j+1),uv(i+1,j)]
    for i in (0,seg):
        f=[i*8+j for j in range(8)]; F.append(f[::-1] if i==0 else f); U+=[(u0+prof[j][0]*.05,(row+.3+prof[j][1])/nrow) for j in (range(7,-1,-1) if i==0 else range(8))]
    V=np.asarray(V)@R.T+np.asarray(c); m._pc=True; m.add(V,F,U,A,smooth=False); m._pc=False

def lathe(m,c,prof,k=20,A=(1,.5,0),R=np.eye(3),us=1,vs=1,smooth=True):
    P=np.asarray(prof,float); n=len(P); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; V=[];U=[]
    for i in range(n):
        for j in range(k+1): an=2*math.pi*j/k; V.append((P[i,0]*math.cos(an),P[i,0]*math.sin(an),P[i,1])); U.append((j/k*us,L[i]*vs))
    F=[(i*(k+1)+j,i*(k+1)+j+1,(i+1)*(k+1)+j+1,(i+1)*(k+1)+j) for i in range(n-1) for j in range(k)]
    m.add(np.asarray(V)@R.T+np.asarray(c),F,U,A,smooth=smooth)

_ico={}
def ico(sub):
    if sub not in _ico:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1); o=bpy.context.object
        _ico[sub]=(np.array([v.co[:] for v in o.data.vertices]),[tuple(p.vertices) for p in o.data.polygons]); bpy.data.objects.remove(o)
    return _ico[sub]
def rock(m,c,size,sub=3,A=None,cuts=9,uvs=1.0,sd=None):
    """Bloc calcaire : sphère tranchée par des plans, puis bruit."""
    V,F=ico(sub); V=V.copy(); g=np.random.default_rng(sd if sd is not None else rng.integers(1e9))
    for _ in range(cuts):
        n=nrm(g.normal(0,1,3)); h=g.uniform(.52,.82); d=V@n; V-=np.outer(np.maximum(d-h,0),n)*.95
    o=g.random()*90; V*=np.array([1+.10*nz(v*2,1,o)+.05*nz(v*5,1,o) for v in V])[:,None]
    V=V*np.asarray(size)@rot((0,0,1),g.uniform(0,360)).T@rot(g.normal(0,1,3),g.uniform(0,14)).T
    m.add(V+np.asarray(c),F,np.zeros((len(V),2)),(1,g.random(),0) if A is None else A,smooth=sub>2)   # texture triplanaire dans le shader

def loft(m,secs,k=12,A=(1,.5,0),axe=2,smooth=True,cap=None,T=None):
    """Solide tendu entre des coupes (t, cx, cy, demi-largeur, demi-épaisseur, exposant) ; exposant 2 = ovale, 6 et plus = carré arrondi. axe : 0 = le long de X, 2 = le long de Z."""
    V=[]
    for t,cx,cy,a,b,n in secs:
        for j in range(k):
            an=2*math.pi*(j+.5)/k; c,s=math.cos(an),math.sin(an); q=(abs(c)**n+abs(s)**n)**(-1/n); x,y=cx+a*c*q,cy+b*s*q; V.append((t,x,y) if axe==0 else (x,y,t))
    V=np.array(V); ret=False   # ret : les faces regardent dehors, même si le repère d'arrivée est retourné ou les coupes données à l'envers
    if T is not None: o=np.array(T(np.zeros(3))); ret=np.linalg.det(np.stack([np.array(T(e))-o for e in np.eye(3)],1))<0; V=np.array([T(v) for v in V])
    ret^=secs[-1][0]<secs[0][0]; n=len(secs); w=(lambda f:tuple(f)[::-1]) if ret else tuple
    m.add(V,[w((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j)) for i in range(n-1) for j in range(k)],[(j/k,s[0]) for s in secs for j in range(k)],A,smooth=smooth)
    for f,i in((tuple(range(k))[::-1],0),(tuple(range(k)),n-1)): (cap or m).add(V[i*k:i*k+k],[w(f)],[(.5+.45*math.cos(2*math.pi*j/k),.5+.45*math.sin(2*math.pi*j/k)) for j in range(k)],(A[0],A[1],1 if cap else A[2]),smooth=False)

def _objet(P,a,b,f):
    V=[f(x,y,z) for z in(a,b) for x,y in P]; k=len(P); me=bpy.data.meshes.new('t'); me.from_pydata(V,[],[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]); o=bpy.data.objects.new('t',me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); return o
_fer=[]
def hache(ac,ma,T=None):
    """Hache de bûcheron de 0,75 m, manche le long de Z, tranchant vers X : profil découpé dans un coin, arêtes cassées, manche ovale à crosse."""
    T=T or (lambda v:v)
    if not _fer:
        c=_objet([(-.047,.660),(-.049,.690),(-.047,.722),(-.02,.728),(.02,.728),(.055,.731),(.085,.738),(.115,.749),(.150,.768),(.158,.748),(.164,.724),(.167,.698),(.166,.670),(.162,.642),(.156,.618),(.148,.598),(.125,.614),(.100,.630),(.070,.644),(.045,.651),(.02,.654),(-.02,.654)],-.05,.05,lambda x,y,z:(x,z,y))
        w=_objet([(-.06,-.017),(-.02,-.019),(.02,-.0185),(.045,-.0125),(.075,-.009),(.132,-.0056),(.172,-.0005),(.172,.0005),(.132,.0056),(.075,.009),(.045,.0125),(.02,.0185),(-.02,.019),(-.06,.017)],.5,.9,lambda x,y,z:(x,y,z))
        m=c.modifiers.new('b','BOOLEAN'); m.operation='INTERSECT'; m.object=w; m.solver='EXACT'; m=c.modifiers.new('v','BEVEL'); m.width=.0014; m.limit_method='ANGLE'; m.angle_limit=math.radians(45)
        me=bpy.data.meshes.new_from_object(c.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.shade_smooth_by_angle(angle=math.radians(32)) if hasattr(me,'shade_smooth_by_angle') else (me.shade_smooth(),me.set_sharp_from_angle(angle=math.radians(32)))
        N=np.array([q.vector[:] for q in me.corner_normals]); V=[];F=[];A=[]
        for p in me.polygons: F.append(tuple(range(len(V),len(V)+len(p.vertices)))); x=p.center.x; V+=[me.vertices[i].co[:] for i in p.vertices]; A+=[(1,1.0 if x>.134 else .22,0)]*len(p.vertices)
        _fer.append((V,F,A,N)); bpy.data.objects.remove(c); bpy.data.objects.remove(w)
    V,F,A,N=_fer[0]; o=np.array(T(np.zeros(3))); ac.add([T(np.array(v)) for v in V],F,[(0,0)]*len(V),A,N=[np.array(T(np.array(n)))-o for n in N])
    B=np.array([(-.030,-.012),(.034,.16),(-.020,.42),(.0,.745)]); S_=[]
    for t in np.linspace(0,1,15):
        p=sum(math.comb(3,j)*t**j*(1-t)**(3-j)*B[j] for j in range(4)); g=1.32*math.exp(-(t/.07)**2)*.35; S_.append((p[1],p[0]-.006*math.exp(-(t/.05)**2),0,.0185*(1-.12*t+g),.0125*(1-.08*t+g*.6),2.3))
    loft(ma,S_,14,(1,.45,0),T=T)
