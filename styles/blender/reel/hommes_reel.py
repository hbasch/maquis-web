"""Deux maquisards pour l'essai réaliste : mêmes hommes que le camp, proportions vraies, traits adoucis, et les coordonnées de texture
de MakeHuman pour poser une vraie photo de peau (images de peau CC0). python3 hommes_reel.py <sortie>
Avec « jeu » en premier argument : les sept hommes de la journée jouable, tous leurs gestes et leurs expressions, dans hommes_jeu.glb et .json.
Avec « meres » : les deux mères de l'ouverture (meres.py), dans meres.glb et .json.
Avec « soldats » : quatre soldats allemands et le chauffeur du camion (soldats.py), dans soldats.glb et .json."""
import sys, os, json, math, numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import bpy, hommes as H
OUT=sys.argv[-1]; MERES='meres' in sys.argv[1:-1]; SOLDATS='soldats' in sys.argv[1:-1]; JEU=MERES or SOLDATS or 'jeu' in sys.argv[1:-1]; H.EXAG=0.; QUI=('Robert','Marcel','Boby','Susz','Weygand','Leon','Inconnu') if JEU else ('Robert','Marcel'); NOM='/hommes_jeu' if JEU else '/hommes'
if MERES: QUI=('Jeanne','Odette'); NOM='/meres'
if SOLDATS: QUI=('Soldat1','Soldat2','Soldat3','Soldat4','Chauffeur','Blesse'); NOM='/soldats'
H.ENTIERS=('haut','bas','sourcils','cuir','foulard','chaussette','tablier','jupe','capote','casque')
import visage, tenues; TT=visage.Tete; _i=TT.__init__
def debut(t,*a):   # le noir de l'intérieur de la bouche ne déborde plus aux commissures
    _i(t,*a); t.levre[(t.levre>1)&(np.abs(t.X[:,0])>t.bl*.60)]=1
TT.__init__=debut
def note_sourcils(t,*a): t.h.sc=a
TT.moustache0=TT.moustache; TT.moustache=tenues.moustache; TT.sourcils=note_sourcils; TT.coiffer=lambda t,*a: None   # remplacés par les cheveux et les sourcils de tenues.py
class Vrai(H.Homme):
    def __init__(s,nom,cib,*a,**k):
        if nom in QUI: cib={c:(v if c in('age','femme','universal-female-old-averagemuscle-maxweight') else v*.62) for c,v in cib.items()}
        s.extra=a[7] if len(a)>7 else k.get('extra',()); s.pret=False; super().__init__(nom,cib,*a,**k); s.pret=True
        if nom in QUI: (meres.habiller(s) if MERES else soldats.habiller(s) if SOLDATS else tenues.habiller(s,a[3]))
    # les finitions de la première version ne servent plus, sauf quand tenues.py les demande sur les nouveaux habits
    def plans(s,V,FF,AA):   # normales lisses, pas de facettes
        n=np.zeros_like(V)
        for f in FF: n[list(f)]+=np.cross(V[f[2]]-V[f[0]],V[f[-1]]-V[f[1]])
        return H.nrm(n)
for n in('ourlet','manchette','col','ceinture','bretelles','poches','foulard'): setattr(Vrai,n,(lambda f:lambda s,*a,**k: f(s,*a,**k) if s.pret else None)(getattr(H.Homme,n)))
# des habits moins gonflés : les bras retombent le long du corps
H.BRAS=-.19; _k=H.calme
def calme(*a,**k):
    p=_k(*a,**k); n=len(p.R)
    F=[R@np.array([0,0,1.]) for R in p.R[:,H.ID['chest']]]; L=[R@np.array([1.,0,0]) for R in p.R[:,H.ID['chest']]]
    for q,sg in(('L',1),('R',-1)):
        P=p.fk(); d=P[:,H.ID['hand'+q]]-P[:,H.ID['arm'+q]]; e=float(np.mean([math.atan2(x@l*sg,-x[1]) for x,l in zip(d,L)])); t=min(max(e-.10,0),.55)   # écart moyen du bras, ramené à quelques degrés
        p.tourner(H.ID['arm'+q],np.array([H.rot(f,-sg*t) for f in F])); p.tourner(H.ID['for'+q],np.array([H.rot(l,-.08) for l in L])); p.doigts(q,(.62,.72))
    return p
H.calme=calme; H.PARLE=lambda p: H.droit(p,4)
B0=H.Homme; H.Homme=Vrai
if MERES: import meres
if SOLDATS: import soldats
R_=meres if MERES else soldats if SOLDATS else H; T=R_.fabriquer(); A=R_.mouvements(T); T=[h for h in T if h.nom in QUI]
bpy.ops.wm.read_factory_settings(use_empty=True); obs=[]; js={'expr':list(H.EXPR),'os':[s[0] for s in H.S],'pa':H.PA,'h':[]}
for i,h in enumerate(T):
    C=bpy.data.collections.new(h.nom); bpy.context.scene.collection.children.link(C); o=h.blender(C); obs+=o
    for x in o:
        m=x.name.split('_')[1]
        if m in h.uvf:
            uv=x.data.uv_layers.new(name='UVMap'); d=[c for f in h.uvf[m] for c in f]; n=sum(len(f) for f in h.uvf[m]); q=np.tile(np.array(tenues.NEUTRE,'f4'),len(x.data.loops)); q[:n*2]=np.array(d,'f4').ravel(); uv.data.foreach_set('uv',q)
    js['h'].append(dict(nom=h.nom,oeil=[[round(float(v),4) for v in q] for q in(h.oeilL,h.oeilR)],j=[[round(float(v),4) for v in q] for q in h.J],**({'main':{q:[round(float(v),4) for k in H.prise(h,q) for v in np.atleast_1d(k)] for q in'LR'}} if JEU else {}),clips={k:c for k,c in A[h.nom].items() if JEU or k in('remuer','parler_assis','attendre')}))
if JEU and not MERES and not SOLDATS: # Léon attend l'avion comme Gaspard, les bras le long du corps : son geste à lui (la main au bord du chapeau) est celui de la photo
    a,b=[next(q for q in js['h'] if q['nom']==n) for n in('Leon','Inconnu')]; k=b['j'][0][1]/a['j'][0][1]; c=a['clips']['attendre']; b['clips']['attendre']={**c,'t':[[x,round(y*k,4),z] for x,y,z in c['t']]}
SC=bpy.context.scene; SC.render.engine='CYCLES'; SC.cycles.device='CPU'; SC.cycles.samples=32; SC.world=bpy.data.worlds.new('w'); SC.world.light_settings.distance=.22; SC.render.bake.target='VERTEX_COLORS'
for i,h in enumerate(T):
    for o in obs:
        if o.name.startswith(h.nom): o.location.x=i*3
for o in obs: b=o.data.color_attributes.new('AO','FLOAT_COLOR','POINT'); o.data.color_attributes.active_color=b; o.select_set(True); [setattr(m,'use_nodes',True) for m in o.data.materials]
bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.bake(type='AO')
for o in obs:
    o.location.x=0; me=o.data; n=len(me.vertices); a=np.empty(n*4,'f4'); b=np.empty(n*4,'f4'); me.color_attributes['AO'].data.foreach_get('color',a); me.color_attributes['Col'].data.foreach_get('color',b)
    if o.name.endswith('visage') or MERES and o.name.endswith('peau'):   # sur le visage, l'ombre des creux est adoucie : posée par point, elle tachait les commissures et le dessous du nez
        r=a[0::4].copy(); E=np.empty(len(me.edges)*2,'i4'); me.edges.foreach_get('vertices',E); E=E.reshape(-1,2); d=np.maximum(np.bincount(E.ravel(),minlength=n),1)
        for _ in range(4): t=np.bincount(E[:,0],r[E[:,1]],n)+np.bincount(E[:,1],r[E[:,0]],n); r=.4*r+.6*t/d
        a[0::4]=.62+.38*r
    if MERES and o.name.endswith('cheveux'): a[0::4]=.45+.55*a[0::4]
    if SOLDATS and o.name.endswith('capote'): a[0::4]=.40+.60*a[0::4]   # sans cela le pied du col, enfermé sous ses pointes, est un trou noir
    b[0::4]*=a[0::4]; me.color_attributes['Col'].data.foreach_set('color',b); me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color=me.color_attributes['Col']; me.color_attributes.render_color_index=0
    SI=np.zeros((n,4),'f4'); SW=np.zeros((n,4),'f4'); gi=[H.ID[g.name] for g in o.vertex_groups]
    for v in me.vertices:
        l=sorted(((g.weight,gi[g.group]) for g in v.groups),reverse=True)[:4]; t=sum(w for w,_ in l) or 1
        for k,(w,j) in enumerate(l): SI[v.index,k]=j; SW[v.index,k]=w/t
    o.vertex_groups.clear()
    for nm,d in(('_SI',SI),('_SW',SW)): me.attributes.new(nm,'FLOAT_COLOR','POINT').data.foreach_set('color',d.ravel())
    if me.shape_keys and not JEU: o.shape_key_clear()
bpy.ops.export_scene.gltf(filepath=OUT+NOM+'.glb',use_selection=True,export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_attributes=True,export_animations=False,export_texcoords=True,export_normals=True,export_skins=False,export_morph=JEU,export_morph_normal=False)
json.dump(js,open(OUT+NOM+'.json','w'),separators=(',',':')); print('OK',[(o.name,len(o.data.vertices)) for o in obs])
