import cv2,numpy as np,sys
from PIL import Image
def run(k,out,poly,inn):
    small=np.array(Image.open(f'site/im{k}.webp').convert('RGB'));img=cv2.resize(small,None,fx=2,fy=2,interpolation=3);H,W=img.shape[:2]
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(poly)],3);cv2.fillPoly(m,[np.array(inn)],1)
    a=np.zeros((1,65));b=np.zeros((1,65));cv2.grabCut(img[...,::-1].copy(),m,None,a,b,6,cv2.GC_INIT_WITH_MASK)
    fg=((m==1)|(m==3)).astype(np.uint8);n,l,st,_=cv2.connectedComponentsWithStats(fg);fg=(l==1+st[1:,4].argmax()).astype(np.uint8)
    fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((7,7)));fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((5,5)))
    up=np.array(Image.open(f'../sr/up{k}.png').convert('RGB'));T=(W*5//4,H*5//4)   # 2.5x of the original
    rgb=cv2.resize(up,T,interpolation=cv2.INTER_AREA);f=cv2.GaussianBlur(fg.astype(np.float32),(0,0),2.6);f=cv2.resize(f,T,interpolation=cv2.INTER_CUBIC)
    al=np.clip((f-.68)*4.4+.5,0,1)
    # pull rim colours from inside to kill the backdrop fringe
    core=(f>.97).astype(np.uint8);d,lab=cv2.distanceTransformWithLabels(1-core,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    ys,xs=np.where(core>0);idx=np.zeros(lab.max()+1,int);idx[lab[ys,xs]]=np.arange(len(ys));src=rgb[ys[idx[lab]],xs[idx[lab]]]
    e=np.clip(d/3,0,1)[...,None]*.85;rgb=np.where(d[...,None]<14,rgb*(1-e)+src*e,rgb).astype(np.uint8)
    ys,xs=np.where(al>.02);im=Image.fromarray(np.dstack([rgb,(al*255).astype(np.uint8)])).crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1));im.save(out);print(out,im.size,'origin',xs.min(),ys.min())
    return im
A=run(3,'assets/triple.png',[(320,470),(385,430),(370,340),(400,180),(520,80),(700,20),(830,10),(1000,25),(1150,90),(1260,200),(1292,320),(1290,440),(1345,530),(1322,620),(1300,720),(1286,800),(1250,852),(1130,884),(900,898),(540,892),(420,893),(425,850),(375,790),(320,720),(322,560)],
 [(480,440),(420,330),(440,220),(600,90),(830,40),(1050,70),(1210,190),(1260,320),(1255,430),(1260,560),(1250,700),(1260,820),(900,870),(560,870),(400,780),(400,600)])
B=run(4,'assets/chicken.png',[(250,520),(330,430),(345,380),(360,290),(440,170),(560,95),(700,55),(840,32),(1010,46),(1130,82),(1230,145),(1310,250),(1335,390),(1420,450),(1395,600),(1300,640),(1375,690),(1320,700),(1318,800),(1285,780),(1290,850),(1130,880),(850,895),(500,870),(375,800),(345,770),(318,700),(380,650),(270,610)],
 [(420,440),(400,330),(500,170),(700,85),(840,60),(1010,85),(1150,170),(1260,300),(1290,400),(1350,480),(1330,570),(1250,650),(1240,820),(850,870),(500,840),(400,770),(420,650),(300,560)])
up=Image.open('assets/full.png');a=np.load('work/fg.npy');
import numpy as np
f=cv2.GaussianBlur(a.astype(np.float32),(0,0),2.4);u=np.array(Image.open('../sr/up1.png').convert('RGB'));T=(2090,1175);f=cv2.resize(f,T);u=cv2.resize(u,T,interpolation=cv2.INTER_AREA);al=np.clip((f-.58)*4+.5,0,1)
ys,xs=np.where(al>.02);C=Image.fromarray(np.dstack([u,(al*255).astype(np.uint8)])).crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1));C.save('assets/crusty.png');print(C.size)
S=Image.new('RGB',(2200,2100));
for i,(im,c) in enumerate(((A,(67,16,34)),(A,(255,238,138)),(B,(67,16,34)),(B,(255,238,138)))):
    t=Image.new('RGB',(1100,1050),c);q=im.copy();q.thumbnail((1060,1010));t.paste(q,(20,20),q);S.paste(t,(i%2*1100,i//2*1050))
S.save('work/two.png')
