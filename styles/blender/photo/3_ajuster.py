"""Cherche les cibles MakeHuman qui rapprochent la tête des points de la photo (pose et forme à tour de rôle). MH = dépôt makehuman."""
import sys; sys.argv=['x','/tmp']; import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import numpy as np, glob, os, json
import bpy
from scipy.optimize import lsq_linear
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import hommes as H
T=os.environ['MH']+'/makehuman/data/targets/'
X=np.load('X.npy'); c=np.load('c.npy'); tr=BVHTree.FromPolygons([tuple(p) for p in X],[f for f,g in zip(H.F,H.FT) if g=='body'])
tr2=[]; N=np.load('neutre.npy')[:468]; P=np.c_[(N[:,0]/700-.5)*.34,c[1]-.01-(N[:,1]/700-.5)*.34]
idx=[];bw=[];hit=[]
for x,y in P:
    h=tr.ray_cast(Vector((x,y,1.)),Vector((0,0,-1)))
    if h[0] is None: idx.append([0,0,0,0]);bw.append([0]*4);hit.append(0);continue
    f=[g for g,t in zip(H.F,H.FT) if t=='body'][h[2]] if 0 else None; hit.append(1); idx.append(h[2]); bw.append(tuple(h[0]))
BF=[f for f,g in zip(H.F,H.FT) if g=='body']; I=np.zeros((468,4),int);B=np.zeros((468,4))
for k in range(468):
    if hit[k]:
        f=BF[idx[k]]; f=f if len(f)==4 else f+[f[-1]]; I[k]=f; d=1/(np.linalg.norm(X[f]-np.array(bw[k]),axis=1)+1e-5); B[k]=d/d.sum()
sm=lambda A:(A[I]*B[...,None]).sum(1); X0=sm(X); hit=np.array(hit)>0
# biais de profondeur du détecteur, mesuré sur la tête neutre
Zn=-N[:,2]/700*.34; dz=X0[:,2]-Zn; dz-=dz[hit].mean()
def load(f):
    d=np.zeros_like(X)
    for l in open(f):
        if l[0]!='#' and l.strip(): p=l.split(); i=int(p[0]); 
        else: continue
        d[i]=[float(q) for q in p[1:4]]
    return d*.1
import re
noms={}
for d in('eyes','mouth','nose','head','chin','forehead','eyebrows','cheek'):
    for f in glob.glob(T+d+'/*.target'):
        n=os.path.basename(f)[:-7]
        if re.search('age|trans-(in|out)$|angle-(in|out)',n) and d in('head','mouth','nose'): continue
        k=n[2:] if n[:2] in('l-','r-') else n; noms.setdefault(k,[]).append(f)
ex=['mouth-open','mouth-corner-puller','eye-left-slit','eye-right-slit','eyebrows-left-down','eyebrows-right-down']
for e in ex: noms[e]=[T+'expression/units/caucasian/'+e+'.target']
K=list(noms); D=np.stack([sm(sum(load(f) for f in noms[k])) for k in K]); A0=np.abs(D).max((1,2)); 
oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
w=np.ones(468); w[oval]=.6; w[~hit]=0
for n in sys.argv[0:0] or ['chapeau','blanc']:
    L=np.load(n+'.npy')[:468]/700; Y=np.c_[L[:,0],-L[:,1],-L[:,2]]; co=np.zeros(len(K))
    for it in range(25):
        M=X0+np.tensordot(co,D,1); M2=M-[0,0,1]*dz[:,None]   # ce que verrait le détecteur
        ww=w[:,None]; a=(M2*ww).sum(0)/ww.sum(); b=(Y*ww).sum(0)/ww.sum(); U,S,Vt=np.linalg.svd(((Y-b)*ww).T@(M2-a)); R=U@np.diag([1,1,np.linalg.det(U@Vt)])@Vt; s=np.trace(((Y-b)*ww).T@((M2-a)@R.T))/(ww*(M2-a)**2).sum()
        Yt=((Y-b)@R)/s+a+[0,0,1]*dz[:,None]; e=Yt-X0; W=np.c_[w,w,w*.55]
        lam=.0010*np.ones(len(K)); r=lsq_linear(np.r_[(D*W).reshape(len(K),-1).T,np.diag(lam*np.sqrt(468)*.35)],np.r_[(e*W).ravel(),np.zeros(len(K))],bounds=(0,1.3)); co=.5*co+.5*r.x
    M=X0+np.tensordot(co,D,1); er=np.linalg.norm((M-Yt)*(w[:,None]>0),axis=1).mean()*1000; er0=np.linalg.norm((X0-Yt),axis=1).mean()*1000; print(n,'écart mm moyen',er.round(2),'neutre',er0.round(2)); 
    v,vv=np.degrees(np.arctan2(R[0,2],R[2,2])),0; print('lacet',v.round()); res={k:round(float(q),2) for k,q in sorted(zip(K,co),key=lambda t:-t[1]) if q>.06}; print(res); json.dump(res,open(n+'.json','w')); np.save(n+'_R.npy',R)
