"""Les mains : une image de détail (mains.webp) posée sur la photo de peau, trop floue à cet endroit. Tout est placé d'après les os des doigts :
ongles sales, plis des phalanges, lignes de la paume, tendons et veines, rougeurs du froid sur les jointures. python3 mains_tex.py <sortie>
rouge : hauteur (0,5 = 0 ; 1 = 1,5 mm) ; vert : clarté (1/1,3 = neutre) ; bleu : sous 0,4 l'ongle, au-dessus la rougeur"""
import sys, os, math, numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt
import hommes as H
OUT=sys.argv[-1]; T=1024; nrm=H.nrm; ss=H.ss; g=lambda x,s: np.exp(-(x/s)**2)
X=(H.V0+H.cible('caucasian-male-young')+H.cible('universal-male-young-averagemuscle-averageweight'))*.1; N=H.normals(X); Z=lambda b,e='head': X[H.SK['joints'][H.BO[b][e]]].mean(0)
def poids(b): w=np.zeros(len(X)); q=np.array(H.WT[b]); w[q[:,0].astype(int)]=q[:,1]; return w
DO=np.stack([sum(poids(f'finger{f}-{k}.L') for k in(1,2,3) if f'finger{f}-{k}.L' in H.WT) for f in range(1,6)],1); ME=sum(poids(b) for b in H.WT if b=='wrist.L' or b.startswith('metacarpal') and b.endswith('.L')); M=DO.sum(1)+ME; FO=[(f,H.UVF[id(f)]) for f,k in zip(H.F,H.FT) if k=='body' and all(M[i]>.45 for i in f) and H.VT[H.UVF[id(f)][0]][1]<.5]
UV=np.array([H.VT[k] for f,u in FO for k in u]); O=UV.min(0)-.004; E=UV.max(0)+.004-O; O=O+E/2-E.max()/2; E=np.full(2,E.max()); print('fenêtre u',O[0].round(5),'v (vers le bas)',(1-O[1]-E[1]).round(5),'côté',E[0].round(5))
IX=[]; VA=[]; A=np.c_[X,N,DO,ME]
for f,u in FO:
    q=(np.array([H.VT[k] for k in u])-O)/E*T; a=A[f]
    for t in((0,1,2),(0,2,3))[:len(f)-2]:
        p=q[list(t)]; k=int(np.ceil(np.abs(p-p[[1,2,0]]).max()*1.6))+2; i,j=np.mgrid[0:k,0:k]; m=i+j<k; b=np.stack([i[m]+.33,j[m]+.33],1)/k; b=np.c_[b,1-b.sum(1)]; r=b@p; VA.append(b@a[list(t)]); IX.append(np.clip((T-1-r[:,1]).astype(int),0,T-1)*T+np.clip(r[:,0].astype(int),0,T-1))
IX=np.concatenate(IX); VA=np.concatenate(VA); n=np.bincount(IX,minlength=T*T); som=np.stack([np.bincount(IX,VA[:,c],T*T) for c in range(12)],1)
ok=n>0; I=distance_transform_edt(~ok.reshape(T,T),return_distances=False,return_indices=True); src=(I[0]*T+I[1]).ravel(); D=distance_transform_edt(~ok.reshape(T,T)); a=(som/np.maximum(n,1)[:,None])[src]; P,Nn,W,WM=a[:,:3],nrm(a[:,3:6]),a[:,6:11],a[:,11]
ax,d0,n0=H.paume(X,'L'); dos=-n0; h=np.zeros(T*T); G=np.ones(T*T); R=np.zeros(T*T); O_=np.zeros(T*T); al=np.random.RandomState(5)
def bruit(P,f,s):   # bruit de valeur en trois dimensions
    q=P*f+s; i=np.floor(q).astype(int); u=q-i; u=u*u*(3-2*u); r=0
    for c in range(8): o=np.array([c&1,c>>1&1,c>>2]); k=i+o; w=np.prod(np.where(o,u,1-u),1); x=(k[:,0]*73856093^k[:,1]*19349663^k[:,2]*83492791)&0x7fffffff; x=(x^x>>13)*1274126177&0x7fffffff; r=r+w*((x^x>>16)%1000/999.)
    return r
fi=W.argmax(1); do=W.max(1)>.40*(W.sum(1)+WM)
for f in range(5):
    J=[Z(f'finger{f+1}-{k}.L') for k in(1,2,3)]+[Z(f'finger{f+1}-3.L','tail')]; L=np.r_[0,np.cumsum([np.linalg.norm(J[k+1]-J[k]) for k in range(3)])]; m=np.where(do&(fi==f))[0]; p=P[m]; best=np.full(len(m),9.); s=np.zeros(len(m)); cen=np.zeros_like(p); axe=np.zeros_like(p)
    for k in range(3):
        d=J[k+1]-J[k]; l=np.linalg.norm(d); d/=l; t=(p-J[k])@d; tc=np.clip(t,0,l) if k<2 else np.clip(t,0,None); tc=np.minimum(t,l) if k==0 else tc; q=J[k]+tc[:,None]*d; e=np.linalg.norm(p-q,axis=1); b=e<best; best[b]=e[b]; s[b]=(L[k]+tc)[b]; cen[b]=q[b]; axe[b]=d
    bout=s.max(); r=p-cen; r-=axe*(r*axe).sum(1,keepdims=True); de=dos if f else None
    if f==0:   # le pouce tourne son ongle vers le côté : le dos est à l'opposé de sa pliure
        c_=nrm(np.cross(J[1]-J[0],J[3]-J[1])); de=nrm(-n0*.35-ax*np.sign(ax@(Z('finger5-1.L')-Z('finger2-1.L')))*.95)
    dd=nrm(de-axe*(axe@de)[:,None]); la=np.cross(axe,dd); c=(Nn[m]*dd).sum(1); an=np.arctan2((r*la).sum(1),(r*dd).sum(1)); ray=np.linalg.norm(r,axis=1); x=an*np.maximum(ray,.004)*1000; y=(bout-s)*1000; S=s*1000; Lm=L*1000; cd=ss(.05,.65,c); cv=ss(-.05,-.60,c); k_=1.35 if f==0 else (.85 if f==4 else 1.); hh=np.zeros(len(m)); gg=np.ones(len(m)); rr=np.zeros(len(m)); oo=np.zeros(len(m)); print('doigt',f+1,'long',L.round(3),'rayon',np.median(ray).round(4),'dos',(c>.6).mean().round(2))
    # ongle : plaque un peu bombée, repli de peau autour, bord noir de terre
    yo=7.2*k_; q=(np.abs(x/(5.6*k_))**2.6+np.abs((y-yo)/(6.4*k_))**2.8)**(1/2.7); pl=ss(1.02,.93,q)*ss(-.05,.15,c)*(np.abs(an)<1.3); oo=np.maximum(oo,pl); hh+=.20*pl-.42*g(q-1.05,.09)*cd+.30*g(q-1.28,.16)*cd; gg*=1-.62*g(q-1.02,.075)*ss(-.05,.15,c)-.25*g(q-1.02,.075)*(y<yo-3*k_)*ss(-.05,.15,c); gg*=1-.45*pl*ss(1.9*k_,.6,y)
    # plis des jointures, sur le dos : des arcs serrés qui s'ouvrent de part et d'autre
    for j,(sj,amp,nb,pas) in enumerate(((Lm[1],.36,3,1.75),(Lm[2],.24,2,1.35)) if f else ((Lm[1],.30,3,2.1),(Lm[2],.30,3,1.9))):
        yy=S-sj; hh+=.55*g(yy,6.)*g(x,7.)*cd
        for i in range(-nb,nb+1): e=yy-(i*pas+.35*al.normal())-np.sign(i or 1)*.040*abs(i)*x**2*.5-.35*np.sin(x*.9+i*2.1); v=g(e,.36)*cd*g(x,6.5)*(1-.16*abs(i)); hh-=amp*v; gg*=1-.34*v
        rr=np.maximum(rr,.75*g(yy,6.5)*cd*g(x,8.))
    # plis de l'intérieur, plus francs
    for sj,k2 in((Lm[1]-.8,1.),(Lm[1]+1.1,.7),(Lm[2],1.),(Lm[0]+(20 if f else 6),.9)): e=S-sj-.5*np.sin(x*.35+f); v=g(e,.48)*cv*k2; hh-=.55*v; gg*=1-.36*v
    rr=np.maximum(rr,.62*ss(13.,3.,y)*(1-oo)); rr=np.maximum(rr,.20*cv); h[m]+=hh; G[m]*=gg; R[m]=np.maximum(R[m],rr); O_[m]=np.maximum(O_[m],oo)
# le dos et la paume
MC=[Z(f'finger{f}-1.L') for f in range(1,6)]; po=Z('wrist.L'); m=np.arange(T*T); dc=Nn@dos; cd=ss(.05,.6,dc); cv=ss(-.05,-.6,dc); plat=lambda p: np.stack([(p-po)@ax*np.sign(ax@(MC[4]-MC[1])),(p-po)@d0],-1)*1000; q=plat(P); C=[plat(c) for c in MC]
def ligne(pts,q):
    pts=np.array(pts,float); d=np.full(len(q),1e9); t=np.zeros(len(q)); L=0
    for a_,b_ in zip(pts[:-1],pts[1:]): u=b_-a_; l=np.linalg.norm(u); k=np.clip(((q-a_)@u)/l**2,0,1); e=np.linalg.norm(q-a_-k[:,None]*u,axis=1); w=e<d; d[w]=e[w]; t[w]=L+k[w]*l; L+=l
    return d,t/L
def courbe(a_,b_,c_,n=14): t=np.linspace(0,1,n)[:,None]; return (1-t)**2*np.array(a_)+2*t*(1-t)*np.array(b_)+t**2*np.array(c_)
main=np.clip(WM/(W.sum(1)+WM+1e-6),0,1)
for f in(1,2,3,4):
    d,t=ligne([C[f]*[.35,.30],C[f]],q); h+=.42*g(d,2.4)*cd*ss(0,.4,t)*np.maximum(main,.3); e=np.linalg.norm(q-C[f],axis=1); h+=.75*g(e,7.5)*cd; R=np.maximum(R,.85*g(e,9.)*cd)
    for i in range(-2,3): v=g((q-C[f])[:,1]-i*2.4-.5*np.sin((q-C[f])[:,0]*.7+i+f),.45)*g(e,8.)*cd; h-=.14*v; G*=1-.16*v
for a_,b_,c_ in((C[1]*[.7,.2],C[2]*[1,.55]+[3,0],(C[2]+C[3])/2-[0,9]),(C[4]*[.9,.15],C[3]*[1.2,.6],(C[3]+C[4])/2-[0,8]),(C[1]*[1.1,.35],C[1]*[1.,.6],(C[1]+C[2])/2-[0,8])): d,t=ligne(courbe(a_,b_,c_),q+np.c_[1.3*np.sin(q[:,1]*.23),1.*np.sin(q[:,0]*.31)]); v=g(d,1.7)*cd*main*ss(0,.15,t); h+=.42*v; G*=1-.10*v; R*=1-.6*v
x0,x1=C[1][0]-9,C[4][0]+8; yb=C[2][1]; ch=lambda u,v:np.array([x0+(x1-x0)*u,yb*v])
for a_,b_,c_,k in((ch(1.02,.72),ch(.55,.70),ch(.28,1.0),1.),(ch(-.02,.72),ch(.45,.66),ch(.95,.42),.9),(ch(0.,.70),ch(.62,.50),ch(.42,.02),1.),(ch(.62,.08),ch(.55,.4),ch(.50,.75),.4)): d,t=ligne(courbe(a_,b_,c_),q); v=g(d,.75)*cv*main*k; h-=.6*v; G*=1-.34*v
# la peau elle-même : grain croisé, terre dans les creux, plaques plus sombres
b1,b2,b3=bruit(P,260.,3.),bruit(P,900.,7.),bruit(P,90.,11.); gr=np.abs(np.sin(q[:,0]*2.6+b1*5))*np.abs(np.sin(q[:,1]*2.2-q[:,0]*1.1+b1*6)); h+=.10*(b1-.5)+.07*(gr-.4)*(1-O_)+.04*(b2-.5); G*=.93+.16*b3; sa=.5*bruit(P,55.,23.)+.3*bruit(P,130.,29.)+.2*bruit(P,310.,31.); G*=1-.34*ss(.48,.80,sa)*(1-.5*O_); G*=1+.06*cv; R=np.clip(R*(.75+.5*b1),0,1)
h=h.reshape(T,T); crx=ss(.02,.30,gaussian_filter(h,5)-h); G=G.reshape(T,T)*(1-.30*crx); R=R.reshape(T,T); O_=O_.reshape(T,T); f=ss(14,4,D)
S=np.stack([.5+h/3*f,1/1.3*(1+(np.clip(G,0,1.29)-1)*f),np.where(O_>.02,.4*(1-O_),.4+.6*R)*f+.4*(1-f)],-1); Image.fromarray((np.clip(S,0,1)*255+.5).astype('u1')).save(OUT+'/mains.webp',quality=88,method=6); print('mains.webp',os.path.getsize(OUT+'/mains.webp'),'octets')
