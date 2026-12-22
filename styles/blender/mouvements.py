"""Capture CMU (BVH) -> rotations du squelette MakeHuman réduit. Repère : Y en haut, le personnage regarde +Z, sa gauche est +X."""
import numpy as np, os, json
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'data')
def nrm(v): v=np.asarray(v,float); return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def rot(ax,a): 
    ax=nrm(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def between(a,b):
    a,b=nrm(a),nrm(b); v=np.cross(a,b); s=np.linalg.norm(v); return np.eye(3) if s<1e-7 else rot(v,np.arctan2(s,a@b))
def ax3(k,a):
    c,s=np.cos(a),np.sin(a); o,z=np.ones_like(a),np.zeros_like(a)
    m={'X':[[o,z,z],[z,c,-s],[z,s,c]],'Y':[[c,z,s],[z,o,z],[-s,z,c]],'Z':[[c,-s,z],[s,c,z],[z,z,o]]}[k]; return np.moveaxis(np.array(m),2,0)
def quat(R):
    R=np.asarray(R); q=np.zeros(R.shape[:-2]+(4,)); t=np.trace(R,axis1=-2,axis2=-1)
    K=np.zeros(R.shape[:-2]+(4,4)); r=lambda i,j:R[...,i,j]
    K[...,0,0]=r(0,0)-r(1,1)-r(2,2);K[...,1,1]=r(1,1)-r(0,0)-r(2,2);K[...,2,2]=r(2,2)-r(0,0)-r(1,1);K[...,3,3]=t
    for (i,j,v) in((0,1,r(0,1)+r(1,0)),(0,2,r(0,2)+r(2,0)),(1,2,r(1,2)+r(2,1)),(0,3,r(2,1)-r(1,2)),(1,3,r(0,2)-r(2,0)),(2,3,r(1,0)-r(0,1))): K[...,i,j]=K[...,j,i]=v
    w,v=np.linalg.eigh(K); return v[...,:,-1]
def mat(q):
    x,y,z,w=np.moveaxis(nrm(q),-1,0); return np.stack([np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],-1),np.stack([2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],-1),np.stack([2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1)],-2)
class BVH:
    def __init__(s,f,pas=4):
        L=open(f).read().split('\n'); s.n=[];s.p=[];s.o=[];s.ch=[]; st=[]; i=0
        while not L[i].startswith('MOTION'):
            w=L[i].split(); i+=1
            if not w: continue
            if w[0] in('ROOT','JOINT'): s.n.append(w[1]); s.p.append(st[-1] if st else -1); cur=len(s.n)-1; s.o.append(None); s.ch.append(None); pend=cur
            elif w[0]=='End': pend=-2
            elif w[0]=='{': st.append(pend)
            elif w[0]=='}': st.pop()
            elif w[0]=='OFFSET' and st[-1]>=0: s.o[st[-1]]=np.array(w[1:4],float)
            elif w[0]=='CHANNELS': s.ch[st[-1]]=w[2:]
        X=np.array([list(map(float,l.split())) for l in L[i+3:] if l.strip()]); X=np.r_[X[:1],X[1::pas]]; s.fps=120/pas; F=len(X)
        s.R=np.zeros((F,len(s.n),3,3)); s.P=np.zeros((F,len(s.n),3)); c=0
        for j in range(len(s.n)):
            r=np.tile(np.eye(3),(F,1,1)); t=np.tile(s.o[j],(F,1))
            for k in s.ch[j]:
                if 'pos' in k: t[:,'XYZ'.index(k[0])]=X[:,c]
                else: r=r@ax3(k[0],np.radians(X[:,c]))
                c+=1
            if s.p[j]<0: s.R[:,j]=r; s.P[:,j]=t
            else: q=s.p[j]; s.R[:,j]=s.R[:,q]@r; s.P[:,j]=s.P[:,q]+np.einsum('fij,fj->fi',s.R[:,q],t)
    def d(s,a,b,f=0): return nrm(s.P[f,s.n.index(b)]-s.P[f,s.n.index(a)])
