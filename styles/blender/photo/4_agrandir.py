"""Agrandit le visage de la photo (GFPGAN 1.4 en ONNX), aligné sur 512 px. Le modèle invente les détails fins que la photo n'a pas ; les proportions viennent de la photo."""
import numpy as np, onnxruntime as o; from PIL import Image
im=Image.open('/mnt/project-files/photos_menu/originaux/v04_Baraque_Feuilles_1943.jpg').convert('RGB'); X0,Y0,X1,Y1=525,325,685,495
c=im.crop((X0,Y0,X1,Y1)); a=lambda i:np.asarray(i,np.float32).transpose(2,0,1)[None]/255; I=lambda t:Image.fromarray((np.clip(t[0].transpose(1,2,0),0,1)*255).astype('u1'))
up=o.InferenceSession('upscaler-x4.onnx'); e=I(up.run(None,{'rgb':a(c)})[0]); e.save('esr4.png'); l=c.resize(e.size,Image.LANCZOS); l.save('lan4.png')
L=np.load('/tmp/ph3/chapeau.npy'); p=lambda i:(np.array(L[i][:2])/7+[545-X0,350-Y0])*4   # points MediaPipe -> image agrandie
S=np.array([p(468),p(473),p(1),p(61),p(291)]) if len(L)>470 else np.array([(p(33)+p(133))/2,(p(362)+p(263))/2,p(1),p(61),p(291)])
D=np.array([(192.98,239.95),(318.90,240.19),(256.63,314.02),(201.26,371.41),(313.09,371.15)]); 
ms,md=S.mean(0),D.mean(0); s,d=S-ms,D-md; U,W,V=np.linalg.svd(d.T@s); R=U@np.diag([1,np.linalg.det(U@V)])@V; k=(W*[1,np.linalg.det(U@V)]).sum()/(s**2).sum(); A=k*R; t=md-A@ms; iA=np.linalg.inv(A); print('echelle',k)
np.savez('align.npz',A=A,t=t,o=[X0,Y0])
f=o.InferenceSession('face-restorer.onnx'); T=[]
for q,n in((l,'lan'),(e,'esr')):
    w=q.transform((512,512),Image.AFFINE,(iA[0,0],iA[0,1],-(iA@t)[0],iA[1,0],iA[1,1],-(iA@t)[1]),Image.BICUBIC,fillcolor=(132,133,135)); w.save(n+'_al.png'); g=I(f.run(None,{'rgb':a(w)})[0]); g.save(n+'_gfp.png'); T+=[w,g]
W=Image.new('RGB',(2048,512)); [W.paste(x,(i*512,0)) for i,x in enumerate(T)]; W.save('cmp.jpg')
