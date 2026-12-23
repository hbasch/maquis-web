"""Deux maquisards pour l'essai réaliste : mêmes hommes que le camp, proportions vraies, traits adoucis, et les coordonnées de texture
de MakeHuman pour poser une vraie photo de peau (images de peau CC0). python3 hommes_reel.py <sortie>"""
import sys, os, json, numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import bpy, hommes as H
OUT=sys.argv[-1]; H.EXAG=0.; QUI=('Robert','Marcel')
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
    js['h'].append(dict(nom=h.nom,oeil=[[round(float(v),4) for v in q] for q in(h.oeilL,h.oeilR)],j=[[round(float(v),4) for v in q] for q in h.J],clips={k:c for k,c in A[h.nom].items() if k in('remuer','parler_assis','attendre')}))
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
    if me.shape_keys: o.shape_key_clear()
bpy.ops.export_scene.gltf(filepath=OUT+'/hommes.glb',use_selection=True,export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_attributes=True,export_animations=False,export_texcoords=True,export_normals=True,export_skins=False,export_morph=False)
json.dump(js,open(OUT+'/hommes.json','w'),separators=(',',':')); print('OK',[(o.name,len(o.data.vertices)) for o in obs])
