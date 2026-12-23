"""Deux maquisards pour l'essai réaliste : mêmes hommes que le camp, proportions vraies, traits adoucis, et les coordonnées de texture
de MakeHuman pour poser une vraie photo de peau (images de peau CC0). python3 hommes_reel.py <sortie>
Avec « jeu » en premier argument : les sept hommes de la journée jouable, tous leurs gestes et leurs expressions, dans hommes_jeu.glb et .json."""
import sys, os, json, numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import bpy, hommes as H
OUT=sys.argv[-1]; JEU='jeu' in sys.argv[1:-1]; H.EXAG=0.; QUI=('Robert','Marcel','Boby','Susz','Weygand','Leon','Inconnu') if JEU else ('Robert','Marcel'); NOM='/hommes_jeu' if JEU else '/hommes'
# des mèches deux fois plus fines et bien plus nombreuses, des sourcils moins épais : de loin, une chevelure et non des boudins
import visage; TT=visage.Tete; _m,_c,_s=TT.meche,TT.coiffer,TT.sourcils
def meche(t,d0,flux,L,larg,vol,alea,onde=0.,*a):
    """La même mèche, plus fine et moins bouclée ; la première valeur par sommet dit où l'on est dans sa largeur, pour y tracer les brins."""
    h,add=t.h,t.h.add; fine=larg<.0052
    def note(m,VV,FF,AA,*r): add(m,VV,FF,[((i%5)/4,x[1],x[2]) for i,x in enumerate(AA)],*r)
    h.add=note
    try: _m(t,d0,flux,L,larg*(.8 if fine else .52),vol*(.72 if fine else .84),alea,onde*.45,*a)
    finally: del h.add
TT.meche=meche; _i=TT.__init__
def debut(t,*a):   # le noir de l'intérieur de la bouche ne déborde plus aux commissures
    _i(t,*a); t.levre[(t.levre>1)&(np.abs(t.X[:,0])>t.bl*.60)]=1
TT.__init__=debut
TT.coiffer=lambda t,g,c,sd,pl=None,dens=1.,gar=None: _c(t,g,c,sd,pl,dens*2.7,gar)
TT.sourcils=lambda t,ep,*a: _s(t,ep*.66,*a)
class Vrai(H.Homme):
    def __init__(s,nom,cib,*a,**k):
        if nom in QUI: cib={c:(v if c=='age' else v*.62) for c,v in cib.items()}
        super().__init__(nom,cib,*a,**k)
    def plans(s,V,FF,AA):   # normales lisses, pas de facettes
        n=np.zeros_like(V)
        for f in FF: n[list(f)]+=np.cross(V[f[2]]-V[f[0]],V[f[-1]]-V[f[1]])
        return H.nrm(n)
B0=H.Homme; H.Homme=Vrai; T=H.fabriquer(); A=H.mouvements(T); T=[h for h in T if h.nom in QUI]
bpy.ops.wm.read_factory_settings(use_empty=True); obs=[]; js={'expr':list(H.EXPR),'os':[s[0] for s in H.S],'pa':H.PA,'h':[]}
for i,h in enumerate(T):
    C=bpy.data.collections.new(h.nom); bpy.context.scene.collection.children.link(C); o=h.blender(C); obs+=o
    for x in o:
        m=x.name.split('_')[1]
        if m in('visage','peau'):
            uv=x.data.uv_layers.new(name='UVMap'); d=[c for f in h.uvf[m] for c in f]; n=sum(len(f) for f in h.uvf[m]); q=np.zeros(len(x.data.loops)*2,'f4'); q[:n*2]=np.array(d,'f4').ravel(); uv.data.foreach_set('uv',q)
    js['h'].append(dict(nom=h.nom,oeil=[[round(float(v),4) for v in q] for q in(h.oeilL,h.oeilR)],j=[[round(float(v),4) for v in q] for q in h.J],**({'main':{q:[round(float(v),4) for k in H.prise(h,q) for v in np.atleast_1d(k)] for q in'LR'}} if JEU else {}),clips={k:c for k,c in A[h.nom].items() if JEU or k in('remuer','parler_assis','attendre')}))
SC=bpy.context.scene; SC.render.engine='CYCLES'; SC.cycles.device='CPU'; SC.cycles.samples=32; SC.world=bpy.data.worlds.new('w'); SC.world.light_settings.distance=.22; SC.render.bake.target='VERTEX_COLORS'
for i,h in enumerate(T):
    for o in obs:
        if o.name.startswith(h.nom): o.location.x=i*3
for o in obs: b=o.data.color_attributes.new('AO','FLOAT_COLOR','POINT'); o.data.color_attributes.active_color=b; o.select_set(True); [setattr(m,'use_nodes',True) for m in o.data.materials]
bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.bake(type='AO')
for o in obs:
    o.location.x=0; me=o.data; n=len(me.vertices); a=np.empty(n*4,'f4'); b=np.empty(n*4,'f4'); me.color_attributes['AO'].data.foreach_get('color',a); me.color_attributes['Col'].data.foreach_get('color',b); b[0::4]*=a[0::4]; me.color_attributes['Col'].data.foreach_set('color',b); me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color=me.color_attributes['Col']; me.color_attributes.render_color_index=0
    SI=np.zeros((n,4),'f4'); SW=np.zeros((n,4),'f4'); gi=[H.ID[g.name] for g in o.vertex_groups]
    for v in me.vertices:
        l=sorted(((g.weight,gi[g.group]) for g in v.groups),reverse=True)[:4]; t=sum(w for w,_ in l) or 1
        for k,(w,j) in enumerate(l): SI[v.index,k]=j; SW[v.index,k]=w/t
    o.vertex_groups.clear()
    for nm,d in(('_SI',SI),('_SW',SW)): me.attributes.new(nm,'FLOAT_COLOR','POINT').data.foreach_set('color',d.ravel())
    if me.shape_keys and not JEU: o.shape_key_clear()
bpy.ops.export_scene.gltf(filepath=OUT+NOM+'.glb',use_selection=True,export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_attributes=True,export_animations=False,export_texcoords=True,export_normals=True,export_skins=False,export_morph=JEU,export_morph_normal=False)
json.dump(js,open(OUT+NOM+'.json','w'),separators=(',',':')); print('OK',[(o.name,len(o.data.vertices)) for o in obs])
