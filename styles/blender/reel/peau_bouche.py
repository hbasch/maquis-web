"""Éclaircit les coins de bouche peints en brun sur les photos de peau MakeHuman (ils faisaient deux taches sur nos visages).
À passer une seule fois sur les peau_jeu_*.webp : python3 peau_bouche.py <dossier>"""
import sys, glob, numpy as np
from PIL import Image
for f in glob.glob(sys.argv[1]+'/peau_jeu_*.webp'):
    im=np.array(Image.open(f).convert('RGB')); Y,X=np.mgrid[960:1160,1780:1940]; z=im[960:1160,1780:1940].astype('f4'); src=z.copy()
    for y,s in((1010,-1),(1106,1)):
        w=np.exp(-(((X-1860)/26.)**2+((Y-y)/17.)**2)**2)[...,None]; g=y+s*46-960; ton=np.median(src[max(0,g-8):g+8,1868-1780:1896-1780].reshape(-1,3),0); grain=src-np.median(src,(0,1))
        z=z*(1-w)+w*(ton+grain*.06)
    for y in(1026,1084):   # et le fond brun des coins, ramené à la couleur des lèvres
        w=np.exp(-(((X-1859)/20.)**2+((Y-y)/11.)**2)**1.5)[...,None]; ton=np.median(src[1035-960:1075-960,1880-1780:1892-1780].reshape(-1,3),0)*.80+np.median(src[0:20,60:100].reshape(-1,3),0)*.12
        z=z*(1-w)+w*ton
    im[960:1160,1780:1940]=z.clip(0,255).astype('u1'); Image.fromarray(im).save(f,quality=82,method=6)
    # seconde passe : aux commissures, un simple passage de la peau à la lèvre ; l'arcade éclaircie, les sourcils sont posés par-dessus
    z=im.astype('f4'); coul=lambda y,x: np.median(z[y-4:y+5,x-6:x+7].reshape(-1,3),0)
    for s,ys,yl in((1,998,1042),(-1,1118,1076)):
        for x in range(1828,1902):
            m=np.clip(min(x-1828,1901-x)/10,0,1); p,l=coul(ys,x),coul(yl,x)
            for y in range(ys,yl,s): t=np.clip(abs(y-ys)/abs(yl-ys)*1.5-.5,0,1); t=t*t*(3-2*t); e=np.clip(min(abs(y-ys),abs(yl-y))/6,0,1)*m; z[y,x]=z[y,x]*(1-e)+(p*(1-t)+l*t)*e
    for a,b in((915,1005),(1115,1205)):
        r=z[a:b,1660:1704]; g=r.mean(-1,keepdims=True); c=np.median(z[a:b,1640:1656].reshape(-1,3),0); w=np.clip((c.mean()-g)/40,0,1)*.6*np.clip(np.minimum(np.arange(44),43-np.arange(44))/6,0,1)[None,:,None]; z[a:b,1660:1704]=r*(1-w)+c*w
    Image.fromarray(z.clip(0,255).astype('u1')).save(f,quality=88,method=6)
