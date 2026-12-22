"""Assemble les cases en un atlas 2048 (4 x 2), avec débordement de couleur sous l'alpha pour des mipmaps propres."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
src,out=sys.argv[1:3]
N='spruceA spruceB beech fern grass1 grass2 dead beech2'.split()
C=Image.new('RGBA',(2048,2048)); Q=Image.new('RGB',(2048,2048),(128,128,255))
for i,n in enumerate(N):
    a=np.array(Image.open(f'{src}/{n}_col.png').convert('RGBA')); q=np.array(Image.open(f'{src}/{n}_nor.png').convert('RGB'))
    ix=nd.distance_transform_edt(a[...,3]<200,return_distances=False,return_indices=True)
    a[...,:3]=a[...,:3][ix[0],ix[1]]; q=q[ix[0],ix[1]]
    p=((i%4)*512,(i//4)*1024); C.paste(Image.fromarray(a),p); Q.paste(Image.fromarray(q),p)
C.save(out+'/feuillage.webp',quality=86,method=4,exact=True); Q.resize((1024,1024),Image.LANCZOS).save(out+'/feuillage_n.webp',quality=82)
