"""Déroule le vrai visage de la photo sur la tête 3D : une image cylindrique (angle, hauteur) lue par le shader.
Le côté caché par le trois quarts est repris en miroir du côté visible ; l'ombre de la photo est adoucie pour laisser la lumière du camp faire son travail."""
import sys,os; sys.argv=['x','/tmp']; P=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,P+'/..')
import numpy as np, json; from PIL import Image, ImageDraw; from scipy.interpolate import RBFInterpolator; from scipy.ndimage import gaussian_filter as G, map_coordinates as mc
import hommes as H; from mathutils import Vector; from mathutils.bvhtree import BVHTree
F_=H.Homme; H.Homme=lambda nom,*a,**k: F_(nom,*a,**k) if nom=='Inconnu' else None; h=[q for q in H.fabriquer() if q][0]; X=h.X
# points du détecteur -> maillage (même correspondance que 3_ajuster.py, sur la tête neutre)
X0=np.load('/tmp/ph3/X.npy'); c=np.load('/tmp/ph3/c.npy'); BF=[f for f,g in zip(H.F,H.FT) if g=='body']; tr=BVHTree.FromPolygons([tuple(p) for p in X0],BF); N=np.load('/tmp/ph3/neutre.npy')[:468]; I=np.zeros((468,4),int);B=np.zeros((468,4)); ok=np.zeros(468,bool)
for k,(x,y) in enumerate(np.c_[(N[:,0]/700-.5)*.34,c[1]-.01-(N[:,1]/700-.5)*.34]):
    q=tr.ray_cast(Vector((x,y,1.)),Vector((0,0,-1)))
    if q[0] is None: continue
    ok[k]=True; f=BF[q[2]]; f=f if len(f)==4 else f+[f[-1]]; I[k]=f; d=1/(np.linalg.norm(X0[f]-np.array(q[0]),axis=1)+1e-5); B[k]=d/d.sum()
Xo=X-np.asarray(h.clos); M=(Xo[I]*B[...,None]).sum(1)   # points posés sur les yeux ouverts : le regard de la photo est peint à sa vraie place sur les paupières closes
# la bouche 3D reste fermée : on écarte un peu les bords intérieurs des lèvres pour que les dents du sourire soient peintes entre les deux
for l_,e_ in(([191,80,81,82,13,312,311,310,415],.0030),([95,88,178,87,14,317,402,318,324],-.0034)): M[l_]=np.c_[M[l_][:,0],M[l_][:,1]+e_*np.sin(np.linspace(.25,np.pi-.25,len(l_))),M[l_][:,2]]
levres=[78,308]
L=np.load('/tmp/up/pts.npy')[:468]; Y=np.c_[L[:,0],-L[:,1],-L[:,2]]
a,b=M[ok].mean(0),Y[ok].mean(0); w=np.array([1,1,.5]); U,S,Vt=np.linalg.svd(((Y[ok]-b)*w).T@((M[ok]-a))); R=U@np.diag([1,1,np.linalg.det(U@Vt)])@Vt; s=((Y[ok]-b)*((M[ok]-a)@R.T))[:,:2].sum()/(((M[ok]-a)@R.T)[:,:2]**2).sum(); pj=lambda p:((p-a)@R.T)*s+b
# image déroulée
zc=h.t.c[2]; y0,y1=h.t.menton-.02,h.t.oeil[1]+.085; W_,H_=768,768; AM=np.radians(95); an=(np.arange(W_)+.5)/W_*2*AM-AM; yy=y1-(np.arange(H_)+.5)/H_*(y1-y0); tb=BVHTree.FromPolygons([tuple(p) for p in X],[f for f in BF if all(w_>.3 for w_ in H.w_('head','neck')[f])]); st=2
Pt=np.full((H_//st,W_//st,3),np.nan); Nn=np.zeros_like(Pt)
for i,y in enumerate(yy[::st]):
    for j,q in enumerate(an[::st]):
        d=np.array([np.sin(q),0,np.cos(q)]); r=tb.ray_cast(Vector(np.array([0,y,zc])+d*.3),Vector(-d))
        if r[0]: Pt[i,j]=r[0]; Nn[i,j]=r[1]
from scipy.ndimage import median_filter as MF
v=~np.isnan(Pt[...,0]); Pt=np.dstack([np.where(v,MF(np.nan_to_num(Pt[...,k]),9),np.nan) for k in range(3)])   # le creux entre les lèvres ne doit pas décaler la photo
cy=lambda p:np.c_[np.arctan2(p[:,0],p[:,2]-zc)*.09,p[:,1]]*100
res=(Y-pj(M))[:,:2]; cm=cy(M); fi=ok&(np.hypot(*res.T)<60)&(np.abs(cm[:,0])<9.5)&(cm[:,1]>100*(h.t.menton-.004)); fi[levres]=False; rb=RBFInterpolator(cy(M[fi])+np.random.default_rng(0).normal(0,1e-3,(fi.sum(),2)),res[fi],smoothing=.02,neighbors=60); print('écart px',np.hypot(*res[ok].T).mean().round(1))
q=Pt[v]; bord=np.clip((np.abs(cy(q)[:,0])-8.5)/3,0,1)[:,None]; uv=pj(q)[:,:2]+rb(cy(q))*(1-bord); face=(Nn[v]@R.T)[:,2]*np.sign((Nn[v]*(q-[0,0,zc])).sum(1)*1.)
im=np.asarray(Image.open('/tmp/up/lan_gfp.png').convert('L'),float)/255; g=mc(im,[-uv[:,1],uv[:,0]],order=1,mode='nearest')
T=np.zeros(v.shape);T[v]=g; Fv=np.zeros(v.shape);Fv[v]=face; Tm=T[:,::-1]; Fm=Fv[:,::-1]
big=lambda A:np.asarray(Image.fromarray(A.astype('f4')).resize((W_,H_),Image.BICUBIC)); np.savez('/tmp/up/der.npz',T=big(T),F=big(Fv),zc=zc,y0=y0,y1=y1)
T,Fv,Tm,Fm=map(big,(T,Fv,Tm,Fm)); np.save('/tmp/up/uvM.npy',cy(M)/100)
k=np.clip((Fv-.12)/.30,0,1); k=G(k,10); m1,m2=[G(x,45) for x in(T,Tm)]; T2=T*k+(Tm*np.clip((m1+.05)/(m2+.05),.6,1.6))*(1-k)
lo=G(T2,42); D=np.clip(T2/(lo+.06)*.50,0,1)*.50+np.clip((T2-.05)/.80,0,1)*.50   # ombre large retirée aux deux tiers
# masque : ovale du visage, sans le bord ni les cheveux
gx,gy=np.meshgrid(np.degrees(an),(y1-yy)/(y1-y0)); C=cy(M)/100; f_=np.clip(np.abs(gx)/52,0,1.3); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
ma=(1-ss(40,55,np.abs(gx)))*ss(0,.05,gy-(.045+.20*f_**2))*(1-ss(0,.06,gy-(.865-.10*f_**2)))
moy=(D*ma).sum()/ma.sum(); D=np.clip((D-moy)*1.30+.5,0,1); bo=ss(15,31,np.abs(gx)); bas_=1-ss(.40,.52,1-gy); D=D*(1-bo*bas_)+(.50+(D-G(D,9)))*bo*bas_   # joues : l'ombre portée de 1943 s'efface
# yeux redessinés net à l'endroit du regard de la photo : blanc (.5), iris (1), pupille et cils en ton sombre
Z=2; px=lambda c_:(((np.clip(c_[...,0]/.09,-AM,AM)+AM)/(2*AM)*W_*Z),((y1-c_[...,1])/(y1-y0)*H_*Z)); Bl=Image.new('L',(W_*Z,H_*Z)); Dk=Image.new('L',(W_*Z,H_*Z)); LA=np.load('/tmp/up/pts.npy')
for sup,inf,ir in(([33,246,161,160,159,158,157,173,133],[155,154,153,145,144,163,7],468),([362,398,384,385,386,387,388,466,263],[249,390,373,374,380,381,382],473)):
    P_=lambda l:np.stack(px(C[l]),1); hs,bs=P_(sup),P_(inf); e0,e1=LA[sup[0]][:2],LA[sup[-1]][:2]; t_=.545 if ir==468 else .43; mid=hs[0]+(hs[-1]-hs[0])*t_; ray=np.linalg.norm(hs[-1]-hs[0])*.205; cy_=(hs[3:6,1].mean()+bs[2:5,1].mean())/2-ray*.10; pass
    m_=Image.new('L',Bl.size); ImageDraw.Draw(m_).polygon([tuple(q_) for q_ in np.r_[hs,bs]],fill=255); e_=Image.new('L',Bl.size); d_=ImageDraw.Draw(e_); d_.rectangle((0,0,*Bl.size),fill=128); d_.ellipse((mid[0]-ray,cy_-ray,mid[0]+ray,cy_+ray),fill=255); Bl.paste(e_,(0,0),m_)
    p_=Image.new('L',Bl.size); d_=ImageDraw.Draw(p_); r_=ray*.46; d_.ellipse((mid[0]-r_,cy_-r_,mid[0]+r_,cy_+r_),fill=255); Dk.paste(p_,(0,0),m_); d_=ImageDraw.Draw(Dk); d_.line([tuple(q_) for q_ in hs],fill=255,width=9,joint='curve'); ImageDraw.Draw(Bl).line([tuple(q_) for q_ in hs],fill=0,width=9,joint='curve')
sm=lambda q_:np.asarray(q_.resize((W_,H_),Image.LANCZOS),float)/255; Bl,Dk=sm(Bl),sm(Dk); D=D*(1-Dk*.95)
im=Image.fromarray(np.dstack([D*255,ma*255,Bl*255]).astype('u1')); im.save(P+'/../../assets/visage_inconnu.webp',quality=90,method=6); im.convert('RGB').save('/tmp/up/tex.png')
Image.fromarray((D*255).astype('u1')).save('/tmp/up/D.png'); o=lambda i:h.surf if 0 else None
json.dump(dict(zc=round(float(zc),5),y0=round(float(y0),5),y1=round(float(y1),5),am=float(AM),yeux=[[round(float(C[i,0]/.09),4),round(float(C[i,1]),4)] for i in(159,145,386,374)]),open(P+'/../../assets/visage_inconnu.json','w')); print(open(P+'/../../assets/visage_inconnu.json').read())
