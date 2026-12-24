"""Textures des habits et des cheveux : on ne garde des images de MakeHuman (CC0) que le relief et l'usure, la couleur vient du jeu.
python3 habits_tex.py <sortie> : hab_<nom>_n.webp (relief), hab_<nom>_d.webp (clair et sombre, 0,5 = neutre), chev_<nom>.webp (brins et transparence)."""
import sys, numpy as np; from PIL import Image, ImageDraw, ImageFilter; from habits import MH
OUT=sys.argv[-1]; T=2048
G=lambda a,r: np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(r)),'f4')/255
def masque(f,z,ok=lambda q:True):
    i=Image.new('L',(T,T)); d=ImageDraw.Draw(i)
    for u in z['fuvs'].astype(int):
        q=z['texco'][u]
        if ok(q.mean(0)): d.polygon([(a*T,(1-b)*T) for a,b in q],fill=255,outline=255)
    return i
def lire(f,mode='RGB'): return Image.open(f).convert(mode).resize((T,T),Image.LANCZOS)
def etale(a,m):   # prolonge les bords des pièces dans le vide, pour les niveaux réduits
    a=a.copy(); k=m.copy()
    for r in(3,8,24):
        w=G(k,r); b=np.stack([G(a[...,c]*k,r)/np.maximum(w,.004) for c in range(a.shape[2])],-1); t=(k<.5)&(w>.01); a[t]=np.clip(b[t],0,1); k=np.maximum(k,t)
    return a,k
# neutre(centre de face) : pièces dont on jette le dessin d'origine (logo du pull, chemise sous la veste)
HAB={'casualsuit01':(1,None),'casualsuit02':(1,lambda q:q[1]>.60 or q[0]>.745),'casualsuit03':(.55,None),'casualsuit05':(1,None),'elegantsuit01':(1,lambda q:(.33<q[0]<.50 and q[1]>.82) or (.32<q[0]<.365 and q[1]>.53))}
for n,(force,neutre) in HAB.items():
    d=f'{MH}/clothes/male_{n}/male_{n}'; z=np.load(d+'.npz'); m=np.asarray(masque(d,z),'f4')/255
    L=np.asarray(lire(d+'_diffuse.png').convert('L'),'f4')/255; s=G(L*m,34)/np.maximum(G(m,34),.02); r=np.clip(L/np.maximum(s,.03),.3,1.8); r=1+(r-1)*force
    if neutre: k=np.asarray(masque(d,z,neutre),'f4')/255; r=r*(1-k)+k
    try: r*=np.maximum(np.asarray(lire(d+'_ao.png','L'),'f4')/255,.4)**.6
    except FileNotFoundError: pass
    r[:40,:40]=1; D=etale(np.clip(r*.5,0,1)[...,None],m)[0][...,0]; D[:40,:40]=.5
    Image.fromarray((D*255).astype('u1')).resize((1024,1024),Image.LANCZOS).convert('RGB').save(f'{OUT}/hab_{n}_d.webp',quality=80)
    try: N=np.asarray(lire(d+'_normal.png'),'f4')/255
    except FileNotFoundError: continue
    N,k=etale(N,m); N[k<.5]=(.5,.5,1); N[:40,:40]=(.5,.5,1); N[N.sum(-1)<.9]=(.5,.5,1); Image.fromarray((N*255).astype('u1')).save(f'{OUT}/hab_{n}_n.webp',quality=78)
for n in('short01','short02','short04'):
    i=Image.open(f'{MH}/hair/{n}/{n}_diffuse.png').convert('RGBA'); a=np.asarray(i,'f4')/255; L=a[...,:3]@np.array([.3,.5,.2]); m=(a[...,3]>.3)*1.; s=G(L*m,60)/np.maximum(G(m,60),.02); r=np.clip(L/np.maximum(s,.02)*.5,0,1)
    if n=='short01': s=G(L*m,15)/np.maximum(G(m,15),.02); r2=np.clip((L+.05)/(s+.05)*.5,0,1); w=G((s<.62*G(L*m,60)/np.maximum(G(m,60),.02))*m,9)[...,None][...,0]; r=np.clip(.5+(r*(1-.55)+r2*.55-.5)*.82,0,1)*(1-w)+np.clip(.46+(r2-.5)*.75,0,1)*w   # les deux trous noirs peints aux tempes sont remplis
    D=etale(r[...,None],m)[0][...,0]
    q=np.zeros(a.shape,'u1'); q[...,:3]=(D*255).astype('u1')[...,None]; q[...,3]=(a[...,3]*255).astype('u1'); Image.fromarray(q).resize((1024,1024),Image.LANCZOS).save(f'{OUT}/chev_{n}.webp',quality=82,exact=True)
# sourcils : du nez (à gauche) vers la tempe, poils dressés puis couchés, plus rares sur les bords
R=np.random.default_rng(4); K=4; i=Image.new('L',(512*K,160*K)); d=ImageDraw.Draw(i)
for k in range(620):
    u=R.beta(1.15,1.35); e=np.clip(min(1,(u+.10)/.22)*(1 if u<.55 else 1-(u-.55)/.52),.12,1); b=R.normal(0,.42); x=30+u*440; y=84-b*30*e-6*np.sin(u*3); a=np.radians(np.interp(u,[0,.12,.4,1],[80,55,24,8])+R.normal(0,7)-b*16); l=R.uniform(16,30)*(.75+.4*e); P=[]
    for t in np.linspace(0,1,7): P.append(((x+l*t*np.cos(a-t*.35))*K,(y-l*t*np.sin(a-t*.35)+6)*K))
    c=int(R.uniform(120,255)*min(1,.45+e))
    for m in range(6): d.line([P[m],P[m+1]],fill=c,width=max(1,int(K*(1.7-1.3*m/6))))
al=i.resize((512,160),Image.LANCZOS); q=np.zeros((160,512,4),'u1'); q[...,:3]=128; q[...,3]=np.asarray(al); Image.fromarray(q).save(f'{OUT}/sourcils.webp',quality=85)
