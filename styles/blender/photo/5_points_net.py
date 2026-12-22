import numpy as np, mediapipe as mp; from PIL import Image, ImageDraw
im=Image.open('/tmp/up/lan_gfp.png').convert('RGB'); r=mp.solutions.face_mesh.FaceMesh(static_image_mode=True,refine_landmarks=True,max_num_faces=1,min_detection_confidence=.2).process(np.array(im)).multi_face_landmarks[0]; L=np.array([[p.x*512,p.y*512,p.z*512] for p in r.landmark]); np.save('/tmp/up/pts.npy',L); d=ImageDraw.Draw(im); [d.ellipse((x-1.3,y-1.3,x+1.3,y+1.3),fill=(255,60,40)) for x,y,_ in L]; im.save('/tmp/up/pts.jpg')
np.save('/tmp/ph3/net.npy',L/512*700)
