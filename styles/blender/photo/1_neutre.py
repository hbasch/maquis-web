"""Rend la tête MakeHuman neutre de face, pour savoir quel point du détecteur tombe sur quel point du maillage. À lancer dans un dossier de travail."""
import sys; sys.argv=['x','/tmp']; import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import numpy as np, bpy
from hommes import *
base=['caucasian-male-young','universal-male-young-averagemuscle-averageweight']
X=(V0+sum(cible(c) for c in base))*.1; np.save('X.npy',X)
e=X[SK['joints'][BO['eye.L']['head']]].mean(0); e2=X[SK['joints'][BO['eye.R']['head']]].mean(0); c=(e+e2)/2; print('c',c); np.save('c.npy',c)
bpy.ops.wm.read_factory_settings(use_empty=True); S_=bpy.context.scene
def ob(n,fs,col):
    me=bpy.data.meshes.new(n); me.from_pydata(np.c_[X[:,0],-X[:,2],X[:,1]].tolist(),[],fs); o=bpy.data.objects.new(n,me); S_.collection.objects.link(o); me.polygons.foreach_set('use_smooth',[True]*len(fs)); m=bpy.data.materials.new(n); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*col,1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.6; me.materials.append(m)
ob('p',[f for f,g in zip(F,FT) if g=='body'],(.62,.38,.27)); ob('o',[f for f,g in zip(F,FT) if g.endswith('-eye')],(.9,.88,.85))
for s in(-1,1):   # iris
    q=e if s>0 else e2; zf=max(X[i,2] for f,g in zip(F,FT) if g.endswith('-eye') for i in f); bpy.ops.mesh.primitive_uv_sphere_add(radius=.0062,location=(q[0],-zf+.0045,q[1])); m=bpy.data.materials.new('i'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.05,.03,.02,1); bpy.context.object.data.materials.append(m)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=.34; o=bpy.data.objects.new('c',cam); o.location=(0,-2,c[1]-.01); o.rotation_euler=(math.pi/2,0,0); S_.collection.objects.link(o); S_.camera=o
for p,en in(((-1,-2,2.2),60),((1.5,-1.6,1.2),25)):
    l=bpy.data.lights.new('l','AREA'); l.energy=en; l.size=1; q=bpy.data.objects.new('l',l); q.location=p; q.rotation_euler=(Vector((0,0,c[1]))-Vector(p)).to_track_quat('-Z','Y').to_euler(); S_.collection.objects.link(q)
S_.world=bpy.data.worlds.new('w'); S_.world.use_nodes=True; S_.world.node_tree.nodes['Background'].inputs[0].default_value=(.4,.4,.4,1); S_.render.engine='CYCLES'; S_.cycles.samples=24; S_.render.resolution_x=S_.render.resolution_y=640; S_.render.filepath=os.path.abspath('neutre.png'); bpy.ops.render.render(write_still=True)
