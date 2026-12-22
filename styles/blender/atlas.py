"""Atlas de feuillage du style réaliste.
On modélise en vraie géométrie (chaque aiguille est un triangle) un rameau d'épicéa, un rameau de hêtre,
une fougère et des touffes d'herbe, puis Cycles les photographie de dessus : couleur + alpha, et normales.
Usage : python atlas.py <dossier_sortie>"""
import bpy, sys, math, os
import numpy as np
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(43)
W, H = 512, 1024   # une case ; le rameau pousse vers +Y, 1 x 2 unités

class B:
    def __init__(s): s.v=[]; s.f=[]; s.c=[]; s.n=0
    def add(s, verts, faces, col):
        verts=np.asarray(verts,float); s.v.append(verts)
        for f in faces: s.f.append([i+s.n for i in f])
        c=np.asarray(col,float); c=np.tile(c,(len(verts),1)) if c.ndim==1 else c
        s.c.append(c); s.n+=len(verts)

def nrm(v): return v/ (np.linalg.norm(v)+1e-9)
def tube(b, pts, r0, r1, col, k=5):
    pts=np.asarray(pts); n=len(pts); vs=[]
    for i,p in enumerate(pts):
        t=nrm(pts[min(i+1,n-1)]-pts[max(i-1,0)]); a=nrm(np.cross(t,[0,0,1.0])); c=np.cross(a,t); r=r0+(r1-r0)*i/(n-1)
        for j in range(k): an=2*math.pi*j/k; vs.append(p+r*(a*math.cos(an)+c*math.sin(an)))
    fs=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(n-1) for j in range(k)]
    b.add(vs,fs,col)
def path(p,d,L,n,droop=0,wob=.04):
    pts=[np.array(p,float)]; d=nrm(np.array(d,float))
    for i in range(n):
        d=nrm(d+np.array([rng.normal(0,wob),rng.normal(0,wob),-droop/n+rng.normal(0,wob*.6)])); pts.append(pts[-1]+d*L/n)
    return np.array(pts)
def needles(b, pts, ln, dens, base, tip=None):
    seg=np.diff(pts,axis=0); L=np.linalg.norm(seg,axis=1); tot=L.sum()
    for k in range(int(tot*dens)):
        s=rng.random()*tot; i=min(np.searchsorted(np.cumsum(L),s),len(seg)-1)
        t=nrm(seg[i]); p=pts[i]+seg[i]*rng.random()
        a=nrm(np.cross(t,[0,0,1.0])); u=np.cross(a,t)
        an=rng.uniform(-.5,math.pi+.5)                # plutôt dessus et côtés, comme l'épicéa
        d=nrm(t*rng.uniform(.55,1.0)+a*math.cos(an)+u*math.sin(an)*.8); l=ln*rng.uniform(.7,1.15)
        w=nrm(np.cross(d,[0,0,1.0]))*ln*.055
        f=s/tot; c=np.array(base)*rng.uniform(.6,1.3)
        if tip is not None and f>.72: c=c*(1-(f-.72)*2.2)+np.array(tip)*(f-.72)*2.2
        b.add([p-w,p+w,p+d*l],[(0,1,2)],np.clip(c,0,1))

def spruce(seed, sparse=1.0):
    global rng; rng=np.random.default_rng(seed); b=B()
    main=path([0,-.98,0],[0,1,.05],1.9,16,.05,.03)
    tube(b,main,.016,.004,(.13,.085,.05))
    G=(.055,.105,.045); T=(.12,.19,.06)
    needles(b,main[5:],.05,330,G,T)
    for i in range(2,16):
        f=i/16
        for sd in (-1,1):
            if rng.random()<.06: continue
            L=min(.62,(1-f)*.75+.10)*rng.uniform(.75,1.1)*(0.55+min(1,f*3)*.45)
            p=main[i]+(main[min(i+1,16)]-main[i])*rng.random()
            tw=path(p,[sd*.95,.85,0],L,8,.12,.06); tube(b,tw,.007,.002,(.15,.095,.05),4)
            needles(b,tw,.045,360*sparse,G,T)
            for q in range(1,7):
                for s2 in (-1,1):
                    if rng.random()<.2: continue
                    d=nrm(tw[q+1]-tw[q]); per=np.array([-d[1],d[0],0])*s2
                    l2=L*.42*(1-q/8.5)*rng.uniform(.7,1.2)
                    t2=path(tw[q],d*.8+per*.75,l2,4,.1,.08); tube(b,t2,.004,.0015,(.16,.10,.05),3)
                    needles(b,t2,.042,380*sparse,G,T)
    return b
def dead(seed):
    global rng; rng=np.random.default_rng(seed); b=B(); C=(.12,.10,.08); LI=(.17,.19,.12)
    main=path([0,-.98,0],[0,1,0],1.9,18,.1,.05); tube(b,main,.018,.003,C)
    def rec(pts,L,lev):
        for q in range(1,len(pts)-1):
            for s2 in (-1,1):
                if rng.random()<.35: continue
                d=nrm(pts[q+1]-pts[q]); per=np.array([-d[1],d[0],0])*s2
                l2=L*(.34 if lev else .30)*(1-q/len(pts)*.8)*rng.uniform(.4,1.25)
                t=path(pts[q],d*.7+per*.8,l2,7 if lev==0 else 4,.25,.14); tube(b,t,.006/(lev+1),.0016,C if rng.random()<.8 else LI,4)
                if lev<1: rec(t,l2,lev+1)
                if rng.random()<.35: needles(b,t[2:],.03,60,(.15,.17,.10))
    rec(main,1.9,0); return b
def leaf(b,p,d,up,L,col,w=.52):
    d=nrm(d); s=nrm(np.cross(d,up)); u=np.cross(s,d); n=7; vs=[];cs=[]
    for i in range(n+1):
        f=i/n; ww=w*L*math.sin(math.pi*min(1,f*.96+.02)**.8)*.5
        c=p+d*L*f+u*(-.18*L*f*f); vs+= [c-s*ww+u*ww*.35, c-u*0.0, c+s*ww+u*ww*.35]; k=1-.22*abs(math.sin(i*2.1)); cs+=[np.array(col)*k,np.array(col)*1.25,np.array(col)*k]
    fs=[]
    for i in range(n): a=i*3; fs+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    b.add(vs,fs,np.clip(cs,0,1))
def beech(seed):
    global rng; rng=np.random.default_rng(seed); b=B(); pal=[(.42,.17,.035),(.50,.25,.05),(.30,.10,.025),(.46,.32,.07),(.24,.21,.05)]
    main=path([0,-.98,0],[0,1,0],1.75,12,.05,.07); tube(b,main,.013,.003,(.17,.15,.13))
    tw=[main]
    for i in range(2,12):
        sd=1 if i%2 else -1; L=(.75-(i/12)*.45)*rng.uniform(.8,1.1); t=path(main[i],[sd*.95,.8,0],L,8,.1,.1); tube(b,t,.007,.002,(.17,.15,.13),4); tw.append(t)
    for t in tw:
        for q in range(1,len(t)):
            for k in range(3):
                d=nrm(t[q]-t[q-1]); sd=rng.choice([-1,1]); per=np.array([-d[1],d[0],0])*sd
                p=t[q-1]+(t[q]-t[q-1])*rng.random()+np.array([0,0,rng.uniform(-.03,.05)])
                leaf(b,p,d*.6+per+np.array([0,0,rng.normal(0,.3)]),nrm(np.array([rng.normal(0,.35),rng.normal(0,.35),1])),rng.uniform(.13,.2),np.array(pal[rng.integers(5)])*rng.uniform(.7,1.15))
    return b
def fern(seed):
    global rng; rng=np.random.default_rng(seed); b=B(); G=np.array((.13,.17,.035)); Y=np.array((.33,.20,.05))
    main=path([0,-.98,0],[0,1,0],1.9,40,.05,.012); tube(b,main,.010,.002,(.22,.15,.06),4)
    for i in range(6,40):
        f=i/40; L=.47*math.sin(math.pi*min(1,(f-.08)*1.02)**.75)+.02
        for sd in (-1,1):
            t=path(main[i],[sd,.35,0],L,10,.12,.03); mix=rng.random()*.5+(.4 if f>.7 else 0)
            for q in range(10):
                for s2 in (-1,1):
                    d=nrm(t[q+1]-t[q]); per=np.array([-d[1],d[0],0])*s2
                    leaf(b,t[q],per+d*.5,np.array([0,0,1.0]),max(.03,.095*(L/.49)**.5*(1-q/14)),(G*(1-mix)+Y*mix)*rng.uniform(.75,1.2),.85)
    return b
def grass(seed,n,dry):
    global rng; rng=np.random.default_rng(seed); b=B()
    for k in range(n):
        x=rng.normal(0,.13); L=rng.uniform(.7,1.85); lean=x*1.6+rng.normal(0,.22); z=rng.uniform(-.1,.1); m=9; w=rng.uniform(.008,.016)
        g=np.array((.12,.17,.035)); y=np.array((.42,.31,.12)); mx=np.clip(rng.normal(dry,.3),0,1); col=(g*(1-mx)+y*mx)*rng.uniform(.7,1.2)
        vs=[];cs=[]
        for i in range(m+1):
            f=i/m; c=np.array([x+lean*f**1.8*.55, -.99+L*(f-.18*abs(lean)*f**3), z+f*rng.normal(0,.004)]); ww=w*(1-f**2.2)
            vs+=[c+[-ww,0,.003],c+[ww,0,-.003]]; cs+=[col*(.45+.75*f)]*2
        b.add(vs,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(m)],np.clip(cs,0,1))
    return b

def mat(kind):
    m=bpy.data.materials.new(kind); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    o=nt.nodes.new('ShaderNodeOutputMaterial'); e=nt.nodes.new('ShaderNodeEmission')
    if kind=='col':
        a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='Col'
        ao=nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.12; ao.samples=8
        r=nt.nodes.new('ShaderNodeMath'); r.operation='MULTIPLY_ADD'; r.inputs[1].default_value=.65; r.inputs[2].default_value=.35
        nt.links.new(ao.outputs['AO'],r.inputs[0])
        mu=nt.nodes.new('ShaderNodeVectorMath'); mu.operation='SCALE'
        nt.links.new(a.outputs['Color'],mu.inputs[0]); nt.links.new(r.outputs[0],mu.inputs['Scale']); nt.links.new(mu.outputs[0],e.inputs[0])
    else:
        g=nt.nodes.new('ShaderNodeNewGeometry'); s=nt.nodes.new('ShaderNodeVectorMath'); s.operation='MULTIPLY_ADD'
        s.inputs[1].default_value=(.5,.5,.5); s.inputs[2].default_value=(.5,.5,.5)
        nt.links.new(g.outputs['Normal'],s.inputs[0]); nt.links.new(s.outputs[0],e.inputs[0])
    nt.links.new(e.outputs[0],o.inputs[0]); return m

bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=24; S.cycles.use_denoising=False; S.cycles.max_bounces=0; S.cycles.transparent_max_bounces=0
S.render.film_transparent=True; S.render.resolution_x=W; S.render.resolution_y=H; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=2.0; co=bpy.data.objects.new('c',cam); co.location=(0,0,5); S.collection.objects.link(co); S.camera=co
M={'col':mat('col'),'nor':mat('nor')}
cells=dict(spruceA=spruce(1),spruceB=spruce(7,.8),beech=beech(21),fern=fern(4),grass1=grass(5,95,.35),grass2=grass(6,70,.8),dead=dead(8),beech2=beech(11))
ONLY=os.environ.get("CASES","").split()
for name,b in cells.items():
    if ONLY and name not in ONLY: continue
    me=bpy.data.meshes.new(name); me.from_pydata(np.concatenate(b.v).tolist(),[],b.f); a=me.color_attributes.new('Col','FLOAT_COLOR','POINT')
    c=np.concatenate(b.c); a.data.foreach_set('color',np.c_[c,np.ones(len(c))].astype('f4').ravel())
    ob=bpy.data.objects.new(name,me); S.collection.objects.link(ob); me.materials.append(M['col'])
    for k in ('col','nor'):
        me.materials[0]=M[k]; S.view_settings.view_transform='Standard' if k=='col' else 'Raw'
        S.render.filepath=f'{OUT}/{name}_{k}.png'; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ob); print('CASE',name,len(me.polygons),flush=True)
