"""Les deux mères de l'ouverture (février 1943) : même méthode que les hommes, un corps de femme, deux visages, deux tenues.
Jeanne, à la ferme : chignon gris bas, gros gilet de laine, robe sombre à petits motifs, grand tablier à bavette, bas de laine.
Odette, au logement d'ouvrier : cheveux roulés sur le front et la nuque (photo IWM D2382, Londres 1941), chemisier, jupe de laine, tablier noué à la taille."""
import math, numpy as np, hommes as H, tenues as T_
from habits import Piece
from mathutils import Vector
ID=H.ID; nrm=H.nrm; ss=H.ss; rot=H.rot
FEMMES={'Jeanne':dict(haut=('casualsuit02',(1,)),ourlet=.30,evase=.085,bavette=1,tablier=.40,chignon=1,pull=1),
        'Odette':dict(haut=('casualsuit03',(0,)),ourlet=.43,evase=.060,bavette=0,tablier=.52,chignon=0,manches=.42)}
def fabriquer():
    return [
     # la fermière : 52 ans, visage plein et tanné, nez fort, paupières lourdes
     H.Homme('Jeanne',{'femme':1,'age':.72,'universal-female-old-averagemuscle-maxweight':.30,'eye-height2-incr':.5,'head-round':.5,'head-fat-incr':.5,'nose-volume-incr':.4,'nose-point-width-incr':.5,'cheek-bones-incr':.7,'cheek-volume-incr':.3,'chin-width-incr':.5,'mouth-laugh-lines-in':.8,'mouth-upperlip-volume-decr':.4,'eye-bag-incr':.6,'eye-corner2-down':.5,'neck-scale-horiz-incr':.3},1.58,'','long',None,11,ligne=(.066,.006),sourcil=(.0030,-.002,.000)),
     # l'ouvrière : 41 ans, visage long et fin, pommettes hautes, nez droit
     H.Homme('Odette',{'femme':1,'age':.36,'eye-height2-incr':.8,'head-oval':.7,'head-fat-decr':.5,'head-scale-horiz-decr':.35,'nose-greek-incr':.5,'nose-scale-vert-incr':.35,'nose-width3-decr':.5,'cheek-bones-incr':.9,'cheek-volume-decr':.5,'chin-triangle':.6,'mouth-lowerlip-volume-incr':.2,'mouth-laugh-lines-in':.35,'eye-bag-incr':.35,'eye-scale-incr':.3},1.65,'','long',None,12,ligne=(.062,.006),sourcil=(.0026,.002,.001))]
def pt(t,d,off):
    """Point du crâne dans cette direction ; sous la nuque, on remonte jusqu'à toucher la tête."""
    d=np.array(d,float)
    for _ in range(14):
        q=t.pt(d,off)
        if q is not None: return q
        d=nrm(d)+[0,.09,0]
    return t.c+nrm(d)*.09
# ---------- cheveux tirés : des nappes de mèches qui vont de la lisière au chignon, dessinées dans chev_lisse.webp
def nappe(h,ep,bout,gonfle,n=128,m=20,dec=0.):
    """Nappe continue : chaque colonne part de la ligne de cheveux et suit le crâne jusqu'au point « bout » (repère de la tête)."""
    t=h.t; VV=[]; UV=[]; b=nrm(np.array(bout)-t.c)
    for i in range(n+1):
        a=-180+360*i/n; la=3+5*ss(55,85,abs(a))*ss(178,150,abs(a)); ir=.0016*math.sin(a*1.9+dec*5)+.0014*math.sin(a*4.3+dec*9); y=ir+sum(t.yl(180-abs(180-abs(a+k*la))) for k in range(-3,4))/7; r=math.radians(a); q=pt(t,np.array([math.sin(r),0,math.cos(r)]),0)
        for _ in range(5): v=q-t.c; v[1]=y+.0015-t.c[1]; q=pt(t,v,0)
        d0=nrm(q-t.c); L=0.; pv=None; k=max(0,math.cos(r*.86))**.8; c_=nrm(d0*(1-.45*k)+b*(1-.45*k)+np.array([0,1.75*k+.02,0]))   # point d'appui : le devant passe par le dessus du crâne
        for j in range(m):
            u=j/(m-1); d=nrm(d0*(1-u)**2+c_*2*u*(1-u)+b*u*u)
            e=.0012+ep*ss(0,.16,u)+gonfle*math.exp(-((u-.20)/.16)**2)*max(0,math.cos(r))**.7; e+=.0011*math.sin(a*.52+dec)*ss(0,.2,u)+.0007*math.sin(a*1.7+dec*3); p=pt(t,d,e); L+=np.linalg.norm(p-pv) if pv is not None else 0; pv=p; VV.append(p); UV.append(((i/n)*6+dec*.13,.02+.17*min(1,L/.024)+.78*min(1,max(0,L-.024)/.26)))
    F=[(i*m+j,(i+1)*m+j,(i+1)*m+j+1,i*m+j+1) for i in range(n) for j in range(m-1)]; f=F[(n//4)*(m-1)+3]; q=np.array([VV[x] for x in f]); return VV,(F if np.cross(q[1]-q[0],q[3]-q[0])@(q.mean(0)-t.c)>0 else [f[::-1] for f in F]),UV
def rouleau(P,R,tours=1.,k=16,u0=0.,plat=1.,dehors=None):
    """Cheveux enroulés le long d'une ligne : les mèches tournent autour du rouleau."""
    P=np.asarray(P,float); n=len(P); VV=[]; UV=[]; l=0
    for i in range(n):
        g=nrm(P[min(i+1,n-1)]-P[max(i-1,0)]); a=nrm(np.cross(g,dehors[i] if dehors is not None else np.array([0,1.,0]))); b=np.cross(a,g); l+=np.linalg.norm(P[i]-P[i-1]) if i else 0
        for j in range(k+1): an=2*math.pi*j/k+.35*math.sin(i*.9); s=1+.06*math.sin(j*2.1+i*1.3); VV.append(P[i]+(a*math.cos(an)*plat+b*math.sin(an))*R[i]*s); UV.append((u0+l*5,.15+.75*j/k))
    F=[(i*(k+1)+j,i*(k+1)+j+1,(i+1)*(k+1)+j+1,(i+1)*(k+1)+j) for i in range(n-1) for j in range(k)]; f=F[(n//2)*k]; q=np.array([VV[x] for x in f]); return VV,(F if np.cross(q[1]-q[0],q[3]-q[0])@(q.mean(0)-P[n//2:n//2+2].mean(0))>0 else [f[::-1] for f in F]),UV
def coiffure(h,c):
    t=h.t; A=(1,.5,0); nuq=t.c[2]-.085; h.uvf['cheveux']=[]
    def pose(V,F,UV):
        V=np.array(V); f=F[len(F)//2]; g=V.mean(0); h.add('cheveux',V,F,A,'head'); h.uvf['cheveux']+=[[UV[i] for i in q] for q in F]
    if c['chignon']: bout=np.array([0,t.oeil[1]-.012,nuq-.012])
    else: bout=np.array([0,t.o0-.004,nuq+.004])
    for ep,dec,go in((.0040,0.,.004),(.0068,1.7,.006),(.0090,3.1,.0068)): pose(*nappe(h,ep,bout,go if c['chignon'] else go+.004,dec=dec))
    if c['chignon']:   # chignon bas : une torsade enroulée sur elle-même
        q=pt(t,bout-t.c,.004); d=nrm((bout-t.c)*[1,.4,1]); x=np.array([1.,0,0]); y=nrm(np.cross(d,x)); P=[];R=[];D_=[]
        for i in range(44): u=i/43; a=u*2*math.pi*2.35; r=.0255*(1-u*.86); P.append(q+d*(.006+.020*u)+(x*math.cos(a)+y*math.sin(a))*r); R.append(.0125*(1-.25*u)); D_.append(d)
        pose(*rouleau(P,R,dehors=D_))
        for sg,a0 in((1,.5),(-1,2.2)): o=q+d*.027+(x*math.cos(a0)+y*math.sin(a0))*.020; h.tube('metal',[o-(x*sg+y*.3)*.012,o+d*.004,o+(x*sg+y*.3)*.013],.0010,5,(1,.5,0),'head')   # épingles
    else:   # rouleau de nuque d'une oreille à l'autre, puis rouleau de front
        P=[];D_=[]; 
        for a in np.linspace(118,242,26):
            r=math.radians(a); y=t.o0+.004-.010*math.cos(math.radians((a-180)*1.45)); q=pt(t,np.array([math.sin(r),(y-t.c[1])/.085,math.cos(r)]),.012); P.append(q); D_.append(nrm((q-t.c)*[1,0,1]))
        P=np.array(P); P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; pose(*rouleau(P,.0165*np.sin(np.linspace(.32,math.pi-.32,26))**.6,dehors=D_))
        for sg in(1,-1):
            P=[];D_=[]
            for u in np.linspace(0,1,18): a=math.radians(sg*(2+58*u)); y=t.yl(abs(math.degrees(a)))+.020+.010*math.sin(math.pi*u); d=np.array([math.sin(a),0,math.cos(a)]); q=pt(t,np.array([d[0],(y-t.c[1])/.095,d[2]]),.010); P.append(q); D_.append(nrm((q-t.c)*[1,.6,1]))
            P=np.array(P); P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; pose(*rouleau(P,.0150*np.sin(np.linspace(.45,math.pi-.30,18))**.7,u0=.5,dehors=D_))
        q=pt(t,np.array([.55,.80,.30]),.012); h.tube('metal',[q+[-.012,.002,-.016],q+[0,.004,0],q+[.010,-.002,.014]],.0022,6,(1,.5,0),'head',plat=1.6)   # peigne
# ---------- jupe, tablier
def poids_jupe(h,V):
    y=V[:,1]; hh=h.J[ID['legL'],1]; g=ss(-.09,.09,V[:,0]); k=.80*ss(hh+.02,hh-.30,y); W=np.zeros((len(V),H.NJ)); b=ss(h.J[ID['shinL'],1]+.10,h.J[ID['shinL'],1]-.22,y)*.45; W[:,ID['legL']]=k*g*(1-b); W[:,ID['legR']]=k*(1-g)*(1-b); W[:,ID['shinL']]=k*g*b; W[:,ID['shinR']]=k*(1-g)*b; W[:,ID['hips']]=1-W.sum(1); sp=ss(hh+.10,hh+.24,y); W*=(1-sp)[:,None]; W[:,ID['spine']]+=sp; return W
def jupe(h,c,T,yt):
    """Jupe taillée en panneaux : elle suit les hanches puis tombe droit, avec des plis qui s'ouvrent vers l'ourlet."""
    n=96; Y=np.r_[np.linspace(yt+.004,yt-.26,12),np.linspace(yt-.30,c['ourlet'],18)]; cz=h.J[ID['spine'],2]; VV=[]; UV=[]; pR=None; hanche=None
    for i,y in enumerate(Y):
        R=[]
        for k in range(n+1): a=2*math.pi*k/n; d=np.array([math.sin(a),0,math.cos(a)]); g=T.ray_cast(Vector(np.array([0,y,cz])+d*.7),Vector(-d)); R.append(np.linalg.norm((np.array(g[0])-[0,y,cz])[[0,2]]) if g[0] and y>yt-.30 else 0.)
        R=np.array(R); R=(np.roll(R[:-1],2)+np.roll(R[:-1],1)+R[:-1]+np.roll(R[:-1],-1)+np.roll(R[:-1],-2))/5; R=np.r_[R,R[:1]]; R=R+.012 if pR is None else np.maximum(R+.013,pR-.0006*(y>yt-.25)); pR=R
        s=max(0,(yt-.20-y)/(yt-.20-c['ourlet']))
        for k in range(n+1): a=2*math.pi*k/n; pl=.55*math.sin(a*9+.7*math.sin(a*2+h.sd))+.45*math.sin(a*14+h.sd); r=R[k]+c['evase']*s**.9+(.0045+.016*s)*pl*ss(yt-.01,yt-.22,y); VV.append([math.sin(a)*r,y+.004*math.sin(a*3+h.sd)*(i==len(Y)-1),cz+math.cos(a)*r]); UV.append((a*.19,(yt-y)))
    m=n+1; r0=len(Y); F=[(i*m+k,i*m+k+1,(i+1)*m+k+1,(i+1)*m+k)[::-1] for i in range(r0-1) for k in range(n)]
    for k in range(m): v=np.array(VV[(r0-1)*m+k]); VV.append(v+[-v[0]*.05,.030,-(v[2]-cz)*.05]); UV.append(UV[(r0-1)*m+k])   # ourlet replié
    F+=[((r0-1)*m+k,(r0-1)*m+k+1,r0*m+k+1,r0*m+k)[::-1] for k in range(n)]; VV=np.array(VV); return VV,F,UV
def tablier(h,c,Tr,yt,TC):
    """Pan de devant posé sur la jupe, ceinture nouée dans le dos, et pour Jeanne une bavette avec ses brides."""
    cz=h.J[ID['spine'],2]; h.uvf['tablier']=[]
    def pt(a,y,off): d=np.array([math.sin(a),0,math.cos(a)]); g=Tr.ray_cast(Vector(np.array([0,y,cz])+d*.7),Vector(-d)); return np.array(g[0])+d*off if g[0] else np.array([0,y,cz])+d*.2
    def pose(V,F,UV,W): h.add('tablier',V,F,(1,.5,0),W); h.uvf['tablier']+=[[UV[i] for i in f] for f in F]
    A=math.radians(78 if c['bavette'] else 62); n=34; Y=np.linspace(yt+.004,c['tablier'],24); VV=[];UV=[]; lar=[]
    for i,y in enumerate(Y):
        w=A*(.80+.20*min(1,i/6)); P=np.array([pt(-w+2*w*k/n,y,.012) for k in range(n+1)]); r=np.linalg.norm(P[:,[0,2]]-[0,cz],axis=1)
        if i: r=np.maximum(r,lar-.004)   # le pan tombe, il ne rentre pas dans les plis
        for _ in range(2): r[1:-1]=np.maximum(r[1:-1],(r[:-2]+r[2:])/2)
        lar=r.copy(); s=i/(len(Y)-1)
        for k in range(n+1): a=-w+2*w*k/n; f=r[k]+(.0025+.006*s)*math.sin(a*11+h.sd)+.003; VV.append([math.sin(a)*f,y-.012*s*(1-math.cos(a*2))*(1-c['bavette']),cz+math.cos(a)*f]); UV.append((a*.2,yt-y))
    m=n+1; q=len(Y); F=[(i*m+k,i*m+k+1,(i+1)*m+k+1,(i+1)*m+k)[::-1] for i in range(q-1) for k in range(n)]; VV=np.array(VV); pose(VV,F,UV,poids_jupe(h,VV))
    if c['bavette']:
        top=h.J[ID['chest'],1]+.135; VV=[];UV=[]; ny=14; nx=16
        for i in range(ny):
            y=yt+.004+(top-yt)*i/(ny-1); w=.150-.035*i/(ny-1)
            for k in range(nx+1): x=w*(2*k/nx-1); g=Tr.ray_cast(Vector((x,y,.7)),Vector((0,0,-1))); VV.append(np.array([x,y,(g[0][2] if g[0] else .1)+.007])); UV.append((x,-(y-yt)))
        VV=np.array(VV); Z=VV[:,2].reshape(ny,nx+1)
        for _ in range(6): Z[1:-1]=np.maximum(Z[1:-1],(Z[:-2]+Z[2:])/2); Z[:,1:-1]=np.maximum(Z[:,1:-1],(Z[:,:-2]+Z[:,2:])/2)
        VV[:,2]=Z.ravel()+.0015*np.sin(VV[:,0]*70); F=[(i*(nx+1)+k,i*(nx+1)+k+1,(i+1)*(nx+1)+k+1,(i+1)*(nx+1)+k) for i in range(ny-1) for k in range(nx)]
        W=np.zeros((len(VV),H.NJ)); g=ss(yt+.02,yt+.22,VV[:,1]); W[:,ID['chest']]=g; W[:,ID['spine']]=1-g; pose(VV,F,UV,W)
        tp=h.J[ID['neck'],1]-.012
        for sg in(-1,1):   # brides : par-dessus l'épaule, croisées dans le dos
            P=[];Q=[]
            for y in np.linspace(top-.030,tp-.05,7): u=(y-top)/(tp-top); x=sg*(.108-.012*u); g=TC.ray_cast(Vector((x,y,.7)),Vector((0,0,-1))); P.append(np.array(g[0])+[0,0,.0065]); Q.append(np.array([0,0,1.]))
            for an in np.linspace(35,145,9): r=math.radians(an); d=np.array([0,math.sin(r),math.cos(r)]); o=np.array([sg*.096,tp-.06,-.01]); g=TC.ray_cast(Vector(o+d*.5),Vector(-d)); P.append(np.array(g[0])+d*.007); Q.append(d)
            for y in np.linspace(tp-.05,yt+.01,10): u=(tp-y)/(tp-yt); x=sg*(.096-.150*u); g=TC.ray_cast(Vector((x,y,-.7)),Vector((0,0,1))); P.append(np.array(g[0])-[0,0,.007]); Q.append(np.array([0,0,-1.]))
            P,Q=np.array(P),np.array(Q)
            for _ in range(3): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; Q[1:-1]=(Q[:-2]+2*Q[1:-1]+Q[2:])/4
            n0=len(h.parts['tablier']); h.bande('tablier',P,[nrm(q) for q in Q],.016,.002); h.uvf['tablier']+=[[(.3,.3)]*len(f) for f in h.parts['tablier'][-1][1]]
    # ceinture et nœud dans le dos
    P=np.array([pt(2*math.pi*k/48,yt,.0135) for k in range(48)]); P=(P+np.roll(P,1,0)+np.roll(P,-1,0))/3; P=np.r_[P,P[:1]]; N_=[nrm((p-[0,p[1],cz])*[1,0,1]) for p in P]; h.bande('tablier',P,N_,.016,.003); h.uvf['tablier']+=[[(.3,.3)]*len(f) for f in h.parts['tablier'][-1][1]]
    b=pt(math.pi,yt,.019)
    for sg in(-1,1):
        L=[b+[sg*x,y,-z] for x,y,z in((0,0,.004),(.022,.016,.012),(.052,.022,.014),(.072,.004,.012),(.052,-.014,.010),(.020,-.008,.008),(0,0,.006))]; pan=[b+[sg*(.006+.030*u),-.21*u*(1 if sg>0 else .82),-.008-.045*u] for u in np.linspace(0,1,7)]
        for K,l in((L,.013),(pan,.015)):
            K=np.array(K); h.bande('tablier',K,[nrm(np.array([sg*.15*math.sin(i*1.1),.35,-1])) for i in range(len(K))],l,.002); h.uvf['tablier']+=[[(.3,.3)]*len(f) for f in h.parts['tablier'][-1][1]]
    h.tube('tablier',[b+[-.010,0,-.006],b+[0,0,-.010],b+[.010,0,-.006]],.010,8,(1,.5,0),'spine'); h.uvf['tablier']+=[[(.3,.3)]*len(f) for f in h.parts['tablier'][-1][1]]
def lisse(U,m,n=5):
    """Adoucit l'encolure : chaque point va vers la moyenne de ses voisins."""
    E=np.array([(a,b) for f in U.F for a,b in zip(f,f[1:]+f[:1])]); E=np.r_[E,E[:,::-1]]; d=np.maximum(np.bincount(E[:,0],minlength=len(U.V)),1)[:,None]
    for _ in range(n): t=np.zeros_like(U.V); np.add.at(t,E[:,0],U.V[E[:,1]]); U.V+=(t/d-U.V)*.55*m[:,None]
def col_rond(h,T,larg,fe,z):
    """Petit col rabattu, cousu au ras du cou ; il suit le corps à l'épaisseur du vêtement. fe : ouverture devant, en radians."""
    n=h.J[ID['neck']]; K=72; c=np.array([0,0,n[2]-.002]); A=np.linspace(fe*.5,2*math.pi-fe*.5,K); D=np.stack([np.sin(A),0*A,np.cos(A)],1); Y=n[1]-.004-.022*np.clip(D[:,2],0,1)+.012*np.clip(-D[:,2],0,1); R=[]
    def ray(d,y): o=c+[0,y,0]; g=T.ray_cast(Vector(o+d*.2),Vector(-d)); return np.linalg.norm((np.array(g[0])-o)[[0,2]]) if g[0] else .062
    li=lambda v,k=6:[v:=np.r_[v[:1],(v[:-2]+2*v[1:-1]+v[2:])/4,v[-1:]] for _ in range(k)][-1]
    for i,d in enumerate(D):   # sur les épaules, le col remonte jusqu'au cou
        while ray(d,Y[i])>.066 and Y[i]<n[1]+.05: Y[i]+=.002
    Y=li(np.array([Y[max(0,i-2):i+3].max() for i in range(K)]),16); R=[max(ray(d,y+e) for e in(-.006,.004,.013)) for d,y in zip(D,Y)]; R=li(np.array([min(.082,max(R[max(0,i-3):i+4])) for i in range(K)]),20); print('R',R.min(),R.max(),Y.min()-n[1],Y.max()-n[1])
    rg=[c+D*(R+e)[:,None]+np.stack([0*Y,Y+dy,0*Y],1) for e,dy in((.005,-.014),(.0065,.006),(.010,.013),(.0155,.011))]; pt_=np.clip(1-(A-fe*.5)/.55,0,1)+np.clip(1-(2*math.pi-fe*.5-A)/.55,0,1)
    for t in(.25,.5,.75,1.,.98):
        q=c+D*(R+.016+larg*t*.80)[:,None]+np.stack([0*Y,Y+.004-larg*t*(.75+.55*pt_),0*Y],1); q=T_.colle(T,q,np.ones(K),.0215 if t!=.98 else .0145); q=np.stack([li(q[:,k],18) for k in range(3)],1); q=T_.colle(T,q,np.ones(K),.0205 if t!=.98 else .0140); rg.append(np.stack([li(q[:,k],8) for k in range(3)],1))
    print('COL',[round(float(np.abs(r[:-2]-2*r[1:-1]+r[2:]).max()*1000),1) for r in rg]); VV=np.concatenate(rg); W=H.W[[int(((h.X0[:13380]-v)**2).sum(1).argmin()) for v in VV]].reshape(len(rg),K,-1); g=np.zeros(H.NJ); g[[ID[k] for k in('neck','chest','clavL','clavR')]]=1; W=W*g; W[...,ID['chest']]+=1-W.sum(-1)
    for _ in range(24): W[:,1:-1]=(W[:,:-2]+2*W[:,1:-1]+W[:,2:])/4; W[1:-1]=(W[:-2]+2*W[1:-1]+W[2:])/4   # poids adoucis : le bord reste net quand le buste bouge
    h.add('haut',VV,[(i*K+k,i*K+k+1,(i+1)*K+k+1,(i+1)*K+k)[::-1] for i in range(len(rg)-1) for k in range(K-1)],(1,(h.sd*.37)%1,z),W.reshape(len(VV),-1)); h.uvf['haut']+=[[(VV[q][0]*2,VV[q][2]*2) for q in f] for f in h.parts['haut'][-1][1]]
def boutons(h,U,haut_,bas_,n):
    A=T_.arbre(U.V,U.F)
    for y in np.linspace(haut_,bas_,n):
        g=A.ray_cast(Vector((.004,y,.6)),Vector((0,0,-1)))
        if g[0]: q=np.array(g[0]); h.tube('metal',[q-[0,0,.001],q+[0,0,.0022],q+[0,0,.0034]],[.0068,.0068,.0048],10,(1,.5,0),'chest')
def habiller(h):
    c=dict(FEMMES[h.nom]); X=h.X0; corps=[f for f,g in zip(H.F,H.FT) if g=='body']; T=T_.arbre(X,corps); vis={frozenset(h.idv[i] for i in f) for f in h.parts['visage'][0][1]}
    for m in('haut','bas','cheveux','cuir','metal','foulard','chaussette','peau'): h.parts.pop(m,None)
    h.uvf={'visage':h.uvf['visage']}; U,cache=T_.haut(h,c,T)
    if c.get('manches'): U=T_.manche_roulee(h,U,c['manches'])
    ny=h.J[ID['neck'],1]; U.V=T_.colle(T,U.V,ss(ny-.10,ny-.05,U.V[:,1])*(np.abs(U.V[:,0])<.12),.0075,True)
    yt=h.J[ID['spine'],1]+.055; y=U.V[:,1].copy(); cw=U.W[:,[ID[k] for k in('hips','spine','chest','legL','legR')]].sum(1)>.6
    lisse(U,(U.V[:,1]>ny-.075)*(np.abs(U.V[:,0])<.12)*1.); U.V=T_.colle(T,U.V,ss(ny-.16,ny-.10,U.V[:,1])*(U.W[:,[ID[k] for k in('chest','neck','clavL','clavR')]].sum(1)>.4),.0075,True)
    if c.get('pull'):   # le gilet descend sur les hanches, par-dessus la robe
        U.V=T_.colle(T,U.V,cw*ss(1.16,1.04,y),.017,True); U.z=np.where(cw&(y<y[cw].min()+.045),.5,0)
    else:   # chemisier rentré dans la jupe
        U.V=T_.colle(T,U.V,cw*ss(yt-.005,yt-.045,y),.003); k=[max(y[i] for i in f)>yt-.07 or not cw[f[0]] for f in U.F]; mp=np.unique([j for a,f in enumerate(U.F) if k[a] for j in f]); z=U.z[mp]; U=U.faces(k); U.z=z
    kc=U.V[:,1]<ny-(.006 if c.get('pull') else .034)-.022*np.clip((U.V[:,2]-h.J[ID['neck'],2])/.06,-.5,1)+.025*ss(.045,.075,np.abs(U.V[:,0])); k=[any(kc[i] for i in f) or abs(U.V[f[0],0])>.12 for f in U.F]; mp=np.unique([j for a,f in enumerate(U.F) if k[a] for j in f]); z=U.z[mp]; cw=cw[mp] if len(cw)==len(U.V) else cw; y=U.V[mp,1].copy(); U=U.faces(k); U.z=z
    if c.get('pull'): m=(cw*ss(yt+.03,yt-.03,y))[:,None]; U.W=U.W*(1-m)+poids_jupe(h,U.V)*m
    def pose(mt,V,F,UV,z,W): h.add(mt,V,F,np.c_[np.ones(len(V)),np.full(len(V),(h.sd*.37)%1),z],W); h.uvf.setdefault(mt,[]).extend(UV)
    pose('haut',U.V,U.F,U.UV,U.z,U.W); cj=H.w_('hips','spine','chest','legL','legR')>.6; SV,SF,SU=jupe(h,c,T_.arbre(X,[f for f in corps if all(cj[i] for i in f)]),yt)
    if c.get('pull'): Tj=T_.arbre(SV,SF); m=cw; U.V[:]=U.V; V=T_.colle(Tj,U.V,m*(y<yt+.0),.006,True); h.parts['haut'][-1]=(V,)+h.parts['haut'][-1][1:]; U.V=V
    h.add('jupe',SV,SF,(1,.5,0),poids_jupe(h,SV)); h.uvf['jupe']=[[SU[i] for i in f] for f in SF]
    mU=U.W[:,[ID[k] for k in('hips','spine','chest','neck','clavL','clavR')]].sum(1)>.5; k=len(U.V); h.tree=T_.arbre(np.r_[U.V,SV],[f for f in U.F if all(mU[i] for i in f)]+[[i+k for i in f] for f in SF]); h.treeT=h.tree
    col_rond(h,T,*((.026,.10,1.) if c.get('pull') else (.040,.62,0.)))
    # peau visible
    cache=cache.copy(); yy=X[:,1]; av=H.w_('forL','forR','handL','handR','fingL','fingR','tipL','tipR','pouL','pouR','pobL','pobR')>.5
    if c.get('manches'):
        for q in'LR': a,b=h.J[ID['for'+q]],h.J[ID['hand'+q]]; m=H.W[:,ID['for'+q]]>.5; cache[m&(((X-a)@(b-a))/((b-a)@(b-a))>c['manches']-.12)]=False
    V_=h.parts['visage'][0][0]; m=np.linalg.norm(h.X[h.idv]-X[h.idv],axis=1)>.006; m|=X[h.idv][:,1]<ny+.05; V_[m]=X[h.idv][m]; cache[(yy>ny-.10)&(np.abs(X[:,0])<.12)]=False; cache|=(yy<1.0)&~av
    F=[f for f in corps if frozenset(f) not in vis and not all(cache[i] for i in f)]; ids=np.unique([i for f in F for i in f]); mp={i:k for k,i in enumerate(ids)}; h.add('peau',X[ids],[[mp[i] for i in f] for f in F],(1,.5,0),H.W[ids]); h.uvf['peau']=[[H.VT[k] for k in H.UVF[id(f)]] for f in F]
    for q in'LR':
        T_.brodequin(h,q); n=26; Y=[.12,.150,.168,.180]+list(np.linspace(.20,.56,14)); V=[]
        for y_ in Y:
            a=T_.axe_jambe(h,q,np.array([y_]))[0]; o=np.array([a[0],y_,a[1]])
            for j in range(n): t=2*math.pi*j/n; d=np.array([math.cos(t),0,math.sin(t)]); g=T.ray_cast(Vector(o+d*.16),Vector(-d)); r=max(.030,min(.075,np.linalg.norm(np.array(g[0])-o) if g[0] else .04)); V.append(o+d*(r+.003))
        h.add('chaussette',V,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)[::-1] for i in range(len(Y)-1) for j in range(n)],(1,.5,0),'shin'+q)
        if c.get('manches'): T_.revers(h,T_.arbre(U.V,U.F),q,c['manches'])
    VC,FC=[],[]; n0=0
    for V,F_,*_ in h.parts['haut']+h.parts['jupe']: VC.append(V); FC+=[[i+n0 for i in f] for f in F_]; n0+=len(V)
    TC=T_.arbre(np.concatenate(VC),FC) if c.get('pull') else h.tree; None if c.get('pull') else boutons(h,U,ny-.10,yt+.05,5); tablier(h,c,h.tree,yt,TC); coiffure(h,c); h.tree=T_.arbre(X,corps); T_.sourcils(h)
    # cils courts : chaque point revient vers la paupière
    V0=h.parts['visage'][0][0]; h.parts['cils']=[(np.array([v+(V0[((V0-v)**2).sum(1).argmin()]-v)*.5 for v in V]),)+tuple(r) for V,*r in h.parts['cils']]
# ---------- gestes
H.CALME.update(Jeanne=('40_10',17,26),Odette=('18_08',3,14))
def mouvements(L):
    A={}
    for h in L:
        J=h.J
        def base(n,a,b,**k):
            c=H.boucle(H.capture(h,n,a,b),**k); [c.doigts(q,(.35,.45)) for q in'LR']; return c
        # remuer la soupe, une main sur le bord du poêle
        p=H.droit(base('18_08',2,14,mini=200,maxi=330),5); n=len(p.R); c=J[ID['footL']]; p.T[:]=p.T*[.6,1,.6]; p.tourner(ID['spine'],np.tile(rot((1,0,0),.13),(n,1,1))); p.jambe('L',np.array([.11,c[1],.03])); p.jambe('R',np.array([-.11,c[1],-.04])); s_=np.arange(n)/n; tr=max(2,round(n/30/2.4)); t=s_*2*math.pi*tr; am=.35+.65*(H.ss(.0,.10,s_)*H.ss(.80,.68,s_))   # elle tourne, puis ralentit et regarde cuire
        ct=np.stack([-.075+.070*am*np.cos(t),1.085+.016*np.sin(2*t)*am+.02*(1-am),.375+.060*am*np.sin(t)],1); p.ik('R',ct,(-.75,-.6,-.3),1,((.30,-.45,.85),(.8,-.35,-.25),(1.15,1.2))); p.tourner(ID['chest'],np.array([rot((0,1,0),a) for a in np.sin(t)*.06*am])); p.ik('L',np.array([.27,.93,.26]),(.9,-.2,-.5),1,((-.30,-.25,.9),(0,-1,0),(.45,.5))); p.tourner(ID['head'],np.array([rot((1,0,0),a) for a in .14+.12*(1-am)])); a={'remuer':H.clip(p)}
        # attendre, les mains jointes sur le tablier
        p=H.droit(base(*H.CALME[h.nom],mini=105,maxi=240),4); n=len(p.R); c=J[ID['footL']]; p.T[:]=p.T*[.5,1,.5]; p.jambe('L',np.array([.095,c[1],.02])); p.jambe('R',np.array([-.095,c[1],-.03])); s=np.sin(np.arange(n)/n*2*math.pi*2)*.004; z=.262 if h.nom=='Odette' else .250
        P=p.fk(); o=P[:,0]*[1,0,1]
        if h.nom=='Odette':   # les mains serrées contre la poitrine
            p.ik('L',o+np.stack([np.full(n,.050),1.150+s,np.full(n,.225)],1),(.8,-.75,-.25),1,((-.72,.62,.30),(-.25,-.10,-1),(.60,.70))); p.ik('R',o+np.stack([np.full(n,-.052),1.128+s,np.full(n,.222)],1),(-.8,-.75,-.25),1,((.74,.60,.28),(.25,-.10,-1),(.70,.80))); a['attendre']=H.clip(p)
        else: p.ik('L',o+np.stack([np.full(n,.055),.985+s,np.full(n,z+.012)],1),(.9,-.5,-.35),1,((-.88,-.32,.22),(-.15,.10,-1),(.55,.6))); p.ik('R',o+np.stack([np.full(n,-.060),.965+s,np.full(n,z-.004)],1),(-.9,-.5,-.35),1,((.90,-.28,.18),(.15,.10,-1),(.60,.65))); a['attendre']=H.clip(p)
        p=H.calme(base('18_08',4,17.3,mini=100,maxi=260)); a['parler']=H.clip(H.retenu(p,.45)); A[h.nom]=a
    return A
