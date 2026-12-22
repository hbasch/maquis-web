"""Relève 468 points par visage (MediaPipe 0.10.21, Python 3.12) sur la tête neutre et sur les photos. PHOTOS = dossier des photos."""
import sys,numpy as np,mediapipe as mp; from PIL import Image,ImageDraw
import os; P=os.environ['PHOTOS']+'/'
J={'neutre':('neutre.png',None),'chapeau':(P+'02_v04_Baraque_Feuilles_1943.jpg',(545,350,645,450)),'blanc':(P+'19_v03_C3_Robert_Boby.jpg',(780,320,950,490))}
fm=mp.solutions.face_mesh.FaceMesh(static_image_mode=True,refine_landmarks=True,max_num_faces=1,min_detection_confidence=.2); T=Image.new('RGB',(2100,700))
for k,(n,(f,b)) in enumerate(J.items()):
    im=Image.open(f).convert('RGB'); im=im.crop(b) if b else im; im=im.resize((700,int(700*im.height/im.width)),Image.LANCZOS); r=fm.process(np.array(im)).multi_face_landmarks; print(n,im.size,bool(r))
    if r:
        L=np.array([[p.x*im.width,p.y*im.height,p.z*im.width] for p in r[0].landmark]); np.save(n+'.npy',L); d=ImageDraw.Draw(im); [d.ellipse((x-1.5,y-1.5,x+1.5,y+1.5),fill=(255,60,40)) for x,y,_ in L]
    T.paste(im,(k*700,0))
T.save('lm.jpg')
