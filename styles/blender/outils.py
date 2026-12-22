"""Outils et objets de la journée jouable : passe-partout, chevalet, billets, hache, marteau, toile roulée, seau, avion.
Chaque objet a son origine à l'endroit où on le tient ou à l'endroit où il pose. Z en haut, en mètres."""
import bpy, sys, os, math, numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); bpy.ops.wm.read_factory_settings(use_empty=True)
import kit; from kit import *
OUT=sys.argv[-1]; seed(9); r=kit.rng; O=[]; X90=rot((0,0,1),90)
def objet(n,**m):
    for k,v in m.items():
        if v.n: O.append(v.build(f'{n}__{k}',mat(k)))
# billet (couché, le long de X) et moitié fendue (face claire vers le haut)
for v in range(2):
    a,b=Mesh(),Mesh(); tube(a,[(x,0,0) for x in np.linspace(-.21,.21,5)],.112,14,(1,.3+.4*v,0),us=2,cap=b,rough=.07,seedo=v*7.); objet(f'billet{v}',rondin=a,bout=b)
    a,b=Mesh(),Mesh(); k=9; V=[];U=[]
    for i,x in enumerate(np.linspace(-.21,.21,5)):
        for j in range(k): an=math.pi+math.pi*j/(k-1); q=.112*(1+.07*nz((x*2,math.cos(an),math.sin(an)),2,v*5.)); V.append((x,q*math.cos(an),q*math.sin(an)+.045)); U.append((j/k,x))
    a.add(V,[(i*k+j,i*k+j+1,(i+1)*k+j+1,(i+1)*k+j) for i in range(4) for j in range(k-1)],U,(1,.3+.4*v,0))
    W=[]; 
    for i,x in enumerate(np.linspace(-.21,.21,7)):
        for j,y in enumerate(np.linspace(-.112,.112,6)): W.append((x,y*(.99),.045+.012*nz((x*1.5,y*16,v*3.),1.)*(0<j<5)))
    b.add(W,[(i*6+j,(i+1)*6+j,(i+1)*6+j+1,i*6+j+1) for i in range(6) for j in range(5)],[(.5,.5)]*42,(1,.6,1),smooth=False)
    for e,s in((0,1),(4,-1)): c=[V[e*k+j] for j in range(k)]; b.add(c,[tuple(range(k))[::-s]],[(.5,.5)]*k,(1,.5,1),smooth=False)
    objet(f'demi{v}',rondin=a,bout=b)
# chevalet : deux croix de rondins et une traverse, la bille repose à 0,72 m
a,b=Mesh(),Mesh()
for x in(-.55,.55):
    for s in(-1,1): tube(a,[(x+.035*s,s*.36,-.04),(x+.035*s,-s*.215,.93)],[.040,.034],8,(1,r.random(),0),cap=b,rough=.12)
for s in(-1,1): tube(a,[(-.66,s*.21,.22),(.66,s*.21,.24)],.026,7,(1,.4,0),cap=b,rough=.1)
objet('chevalet',rondin=a,bout=b)
# passe-partout : lame ventrue de 1,3 m le long de Y, dents vers le bas, deux poignées debout ; origine au milieu de la lame, au ras des dents
a,b=Mesh(),Mesh(); n=61; V=[]
for i in range(n):
    y=-.65+1.3*i/(n-1); w=(1-(y/.65)**2); t=(.018 if i%2 else 0); V+=[(-.0016,y,-.030*w+t*(abs(y)<.6)+.03),(.0016,y,-.030*w+t*(abs(y)<.6)+.03),(-.0016,y,.125+.045*w),(.0016,y,.125+.045*w)]
F=[]
for i in range(n-1): p,q=i*4,(i+1)*4; F+=[(p,q,q+2,p+2),(p+1,p+3,q+3,q+1),(p+2,q+2,q+3,p+3),(p,p+1,q+1,q)]
a.add(V,F,[(0,0)]*len(V),(1,1,0),smooth=False)
for s in(-1,1): lathe(b,(0,s*.68,.02),[(.001,0),(.015,.0),(.017,.05),(.014,.12),(.018,.20),(.013,.225),(.001,.23)],10); tube(a,[(0,s*.63,.09),(0,s*.68,.09)],.008,6)
objet('scie',acier=a,manche=b)
# hache : manche de 0,72 m le long de Z, tranchant vers X ; marteau de même
a,b=Mesh(),Mesh(); tube(b,[(-.012,0,0),(.004,0,.08),(0,0,.30),(.006,0,.55),(0,0,.735)],[.020,.0155,.0145,.015,.013],8)
V=[(-.045,-.018,.655),(-.045,.018,.655),(-.045,-.018,.725),(-.045,.018,.725),(.02,-.017,.65),(.02,.017,.65),(.02,-.017,.73),(.02,.017,.73),(.155,0,.60),(.165,0,.675),(.150,0,.745)]
a.add(V,[(0,1,3,2),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3),(4,6,10,9,8),(5,8,9,10,7),(4,8,5),(6,7,10)],[(0,0)]*11,(1,.9,0),smooth=False); objet('hache',acier=a,manche=b)
a,b=Mesh(),Mesh(); tube(b,[(0,0,0),(0,0,.14),(0,0,.31)],[.015,.0125,.011],8); tube(a,[(-.055,0,.30),(-.02,0,.30),(.035,0,.30),(.050,0,.30)],[.010,.014,.014,.017],8,cap=a); objet('marteau',acier=a,manche=b)
a=Mesh(); lathe(a,(0,0,0),[(.0025,0),(.003,.05),(.010,.052),(.010,.056),(.001,.057)],7); objet('clou',acier=a)
# toile roulée, ficelée
a,b=Mesh(),Mesh(); tube(a,[(x,0,.10) for x in np.linspace(-.95,.95,9)],.10,14,(1,.5,0),cap=a,rough=.10)
for x in(-.55,.5): tube(b,[(x+.01*math.sin(i),.112*math.cos(i*math.pi/6),.10+.112*math.sin(i*math.pi/6)) for i in range(13)],.008,5)
objet('rouleau',toile=a,manche=b)
# seau de fer blanc, plein d'eau et de terre
a,b=Mesh(),Mesh(); lathe(a,(0,0,0),[(.001,0),(.105,0),(.145,.25),(.152,.255),(.148,.262),(.138,.25),(.100,.02)],20); lathe(b,(0,0,.20),[(.135,0),(.001,.002)],20); tube(a,[(0,.148*math.cos(q),.25+.15*math.sin(q)) for q in np.linspace(0,math.pi,11)],.005,5); objet('seau',tole=a,verre=b)
# avion d'observation à aile haute, vu d'en bas ; nez vers X
a=Mesh(); lathe(a,(0,0,0),[(.001,-5.2),(.12,-5.1),(.30,-2.5),(.62,.2),(.66,1.8),(.50,3.1),(.42,3.5),(.05,3.62),(.001,3.64)],12,R=rot((0,1,0),90))
for c,L,W,T in(((.9,0,.75),14.2,1.9,.17),((-4.7,0,.35),4.4,1.0,.09)): plank(a,c,L,W,T,X90,warp=0,ch=.04,A=(1,.5,0))
plank(a,(-4.8,0,.95),1.2,1.5,.08,rot((1,0,0),90),warp=0,A=(1,.5,0))
for s in(-1,1): tube(a,[(.8,s*.5,-.35),(.9,s*3.4,.70)],.06,6); tube(a,[(1.4,s*.4,-.3),(1.5,s*1.15,-1.7)],.06,6); lathe(a,(1.5,s*1.2,-1.8),[(.001,-.1),(.3,-.1),(.3,.1),(.001,.1)],12,R=rot((1,0,0),90))
objet('avion',ardoise=a)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT+'/outils.glb',use_selection=True,export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_animations=False,export_texcoords=True,export_normals=True)
print('OUTILS',[(o.name,len(o.data.polygons)) for o in O])
