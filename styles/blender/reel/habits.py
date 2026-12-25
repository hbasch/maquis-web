"""Habits et cheveux de MakeHuman (CC0, fournis avec la version 1.1.1), ajustés à nos corps : chaque point suit trois points du corps de base.
MH : dossier « data » d'un MakeHuman 1.1.1, non déposé ici."""
import os, numpy as np
MH=os.environ.get('MH','/home/user/intoro/makehumanforblender/makehuman-1.1.1-win32/data')
class Piece:
    """Un habit : V points, F faces, UVF coordonnées de texture par coin, W poids des os, cache points du corps à cacher, ilot numéro de morceau par point, id0 numéro du point dans l'habit d'origine."""
    def __init__(p,genre,nom,X,W):
        d=f'{MH}/{genre}/{nom}/{nom}'; z=np.load(d+'.mhpxy'); m=np.load(d+'.npz'); r,w=z['ref_vIdxs'].astype(int),z['weights']; sc,ix=z['tmat_scale'],z['tmat_scale_idx'].astype(int)
        e=np.array([abs(X[ix[2*k],k]-X[ix[2*k+1],k])/sc[k] for k in range(3)]); p.r,p.w=r,w; p.V=(X[r]*w[:,:,None]).sum(1)+z['offsets']*e; p.W=(W[r]*np.clip(w,0,None)[:,:,None]).sum(1); p.W/=p.W.sum(1,keepdims=True)
        p.F=[list(dict.fromkeys(f)) for f in m['fvert'].astype(int).tolist()]; q=m['fuvs'].astype(int); p.UV=[[tuple(m['texco'][a]) for a in u[:len(f)]] for u,f in zip(q.tolist(),p.F)]; p.id0=np.arange(len(p.V)); p.cache=z['deleteVerts'].astype(bool) if 'deleteVerts' in z.files else np.zeros(len(X),bool); p.nom=nom
        pa=list(range(len(p.V)))
        def ra(i):
            while pa[i]!=i: pa[i]=pa[pa[i]]; i=pa[i]
            return i
        for f in p.F:
            for i in f[1:]: pa[ra(i)]=ra(f[0])
        g=np.array([ra(i) for i in range(len(p.V))]); u,p.ilot=np.unique(g,return_inverse=True)
    def garde(p,ok):
        """Ne garde que les faces dont tous les points sont dans ok (masque ou liste d'îlots)."""
        ok=np.asarray(ok); ok=ok if ok.dtype==bool else np.isin(p.ilot,ok); k=[i for i,f in enumerate(p.F) if all(ok[j] for j in f)]; ids=np.unique([j for i in k for j in p.F[i]]); mp={j:n for n,j in enumerate(ids)}
        import copy; q=copy.copy(p); q.F=[[mp[j] for j in p.F[i]] for i in k]; q.UV=[p.UV[i] for i in k]; q.V=p.V[ids].copy(); q.W=p.W[ids]; q.r,q.w=p.r[ids],p.w[ids]; q.ilot=p.ilot[ids]; q.id0=p.id0[ids]; return q

    def uv_ilots(p):
        """Numéro de morceau de texture par face."""
        c={}; pa=list(range(len(p.F)))
        def ra(i):
            while pa[i]!=i: pa[i]=pa[pa[i]]; i=pa[i]
            return i
        for k,u in enumerate(p.UV):
            for t in u:
                t=(round(t[0],5),round(t[1],5))
                if t in c: pa[ra(k)]=ra(c[t])
                else: c[t]=k
        return np.array([ra(i) for i in range(len(p.F))])
    def faces(p,ok):
        """Ne garde que ces faces (liste de vrai ou faux)."""
        import copy; k=[i for i in range(len(p.F)) if ok[i]]; ids=np.unique([j for i in k for j in p.F[i]]); mp={j:n for n,j in enumerate(ids)}
        q=copy.copy(p); q.F=[[mp[j] for j in p.F[i]] for i in k]; q.UV=[p.UV[i] for i in k]; q.V=p.V[ids].copy(); q.W=p.W[ids]; q.r,q.w=p.r[ids],p.w[ids]; q.ilot=p.ilot[ids]; q.id0=p.id0[ids]; return q
    def normales(p):
        n=np.zeros_like(p.V)
        for f in p.F: n[f]+=np.cross(p.V[f[2]]-p.V[f[0]],p.V[f[-1]]-p.V[f[1]])
        return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
