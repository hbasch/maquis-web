"""Cheveux tirés des deux mères : retire les larges bandes claires et sombres de chev_lisse.webp (de près, on aurait dit du plastique strié)
et sépare les mèches par de fins sillons irréguliers. python3 chev_lisse.py <entrée.webp> <sortie.webp> ; à lancer une seule fois sur l'image d'origine (commit 89fb49c)."""
import sys, numpy as np
from PIL import Image, ImageFilter
im=Image.open(sys.argv[1]).convert('RGBA'); a=np.asarray(im).astype(float); g=a[...,1]; h,w=g.shape; al=np.random.RandomState(5)
def flou(x,sx,sy):   # flou périodique en largeur, sans bord en hauteur
    def noyau(s): r=int(3*s); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); return k/k.sum(),r
    k,r=noyau(sx); y=np.concatenate([x[:,-r:],x,x[:,:r]],1); y=np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),1,y)
    k,r=noyau(sy); y=np.pad(y,((r,r),(0,0)),'edge'); return np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),0,y)
fin=g-.82*(flou(g,9,40)-g.mean()); x=np.arange(w)[None,:]; y=np.arange(h)[:,None]; s=np.zeros_like(g)
for _ in range(46):   # sillons entre les mèches : fins, un peu sinueux, ils naissent et meurent
    x0=al.uniform(0,w); y0=al.uniform(-.2,.9)*h; L=al.uniform(.25,.9)*h; am=al.uniform(2,9); ph=al.uniform(0,6.3); l=al.uniform(.9,2.0); c=x0+am*np.sin(y/h*al.uniform(2,5)+ph); d=(x-c+w/2)%w-w/2; e=np.clip((y-y0)/(.25*L),0,1)*np.clip((y0+L-y)/(.35*L),0,1); s=np.maximum(s,np.exp(-.5*(d/l)**2)*e*al.uniform(.35,1.))
fin=np.clip(fin*(1-.55*s)+4,0,255); a[...,:3]=fin[...,None]; Image.fromarray(a.astype('u1')).save(sys.argv[2],quality=88,method=6)
