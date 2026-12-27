import cv2,numpy as np
from PIL import Image
rgb=np.array(Image.open('site/im1.webp').convert('RGB'));S=2
big=cv2.resize(rgb,None,fx=S,fy=S,interpolation=cv2.INTER_LANCZOS4)
bl=cv2.GaussianBlur(big,(0,0),2.2);big=np.clip(big*1.45-bl*.45,0,255).astype(np.uint8)
H,W=big.shape[:2]
# full mask
m=np.full((H,W),cv2.GC_BGD,np.uint8)
poly=np.array([[262,560],[330,500],[318,400],[350,280],[470,150],[660,80],[850,66],[1050,85],[1220,170],[1330,300],[1365,410],[1345,480],[1410,560],[1415,700],[1370,720],[1362,830],[1250,880],[850,895],[480,870],[360,810],[350,762],[262,750]])
cv2.fillPoly(m,[poly],cv2.GC_PR_FGD)
inn=np.array([[420,560],[480,420],[400,380],[430,260],[600,140],[850,100],[1100,130],[1250,260],[1300,400],[1280,520],[1330,600],[1290,800],[850,860],[450,820],[420,720]])
cv2.fillPoly(m,[inn],cv2.GC_FGD)
g=big[...,1].astype(int)
m[(m==cv2.GC_PR_FGD)&(g<9)]=cv2.GC_PR_BGD
a=np.zeros((1,65));b=np.zeros((1,65))
cv2.grabCut(cv2.cvtColor(big,cv2.COLOR_RGB2BGR),m,None,a,b,6,cv2.GC_INIT_WITH_MASK)
fg=((m==1)|(m==3)).astype(np.uint8)
n,l,st,_=cv2.connectedComponentsWithStats(fg);fg=(l==1+st[1:,4].argmax()).astype(np.uint8)
fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((7,7)));fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((5,5)))
def soft(mask,er=1.5,s=1.3):
    f=cv2.GaussianBlur(mask.astype(np.float32),(0,0),s+er);return np.clip((f-.5)*3.2+.36,0,1)
A=soft(fg)
def save(name,img,al): Image.fromarray(np.dstack([img,(al*255).astype(np.uint8)])).save(f'assets/{name}.png')
save('full',big,A);np.save('work/fg.npy',fg);np.save('work/big.npy',big)
# semantic classes
hsv=cv2.cvtColor(big,cv2.COLOR_RGB2HSV);h,s,v=[hsv[...,i].astype(int) for i in range(3)]
Y,X=np.mgrid[:H,:W]
R,G,B=[big[...,i].astype(int) for i in range(3)]
cheese=(fg>0)&(Y>465)&(Y<775)&(h>=17)&(h<=30)&(s>170)&(v>165)&(G>115)
cheese=cv2.morphologyEx(cheese.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((13,13)));cheese=cv2.morphologyEx(cheese,cv2.MORPH_OPEN,np.ones((5,5)))
np.save('work/cheese.npy',cheese)
v1=big.copy();v1[fg==0]=(229,175,213);v2=big.copy();v2[cheese>0]=(0,0,255)
Image.fromarray(np.vstack([v1,v2])).save('work/dbg.png')
