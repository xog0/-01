import cv2,numpy as np
from PIL import Image,ImageChops
from scipy.interpolate import splprep,splev
big=np.load('work/big.npy');fg=np.load('work/fg.npy');H,W=fg.shape
fg[(big.max(2)<70)&(np.mgrid[:H,:W][0]>862)]=0;fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((15,15)))|(fg*(np.mgrid[:H,:W][0]<800)).astype(np.uint8)
def P(pts,smooth=True):
    p=np.array(pts,float)
    if smooth:
        p=np.vstack([p,p[:1]]);tck,_=splprep(p.T,s=0,per=True,k=2);p=np.array(splev(np.linspace(0,1,700),tck)).T
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.round(p*8).astype(int)],1,cv2.LINE_8,3);return m
def soft(mask,s=1.5,er=.36):
    f=cv2.GaussianBlur(mask.astype(np.float32),(0,0),s);return np.clip((f-.5)*2.4+er,0,1)
def shiftfill(img,hole,box,src=None):
    x0,y0,x1,y1=box;c=img[y0:y1,x0:x1].copy();h=hole[y0:y1,x0:x1]
    ok=(h==0).astype(np.uint8)*255
    if src is not None: ok&=src[y0:y1,x0:x1]*255
    lab=cv2.cvtColor(c,cv2.COLOR_RGB2LAB);out=np.zeros_like(lab);cv2.xphoto.inpaint(lab,ok,out,cv2.xphoto.INPAINT_SHIFTMAP)
    o=cv2.cvtColor(out,cv2.COLOR_LAB2RGB);r=img.copy();k=ok[...,None]>0;r[y0:y1,x0:x1]=np.where(k,c,o);return r
def save(n,img,al):
    ys,xs=np.where(al>.02);b=(xs.min()-3,ys.min()-3,xs.max()+4,ys.max()+4)
    Image.fromarray(np.dstack([img,(al*255).astype(np.uint8)])[b[1]:b[3],b[0]:b[2]]).save(f'assets/{n}.png');print(n,b);return b
def nconv(img,good,scales=(3,7,16,40)):
    out=img.astype(np.float32).copy();g=good.astype(np.float32);done=good>0
    res=np.zeros_like(out);W_=np.zeros(g.shape,np.float32)
    for sg in scales:
        n=cv2.GaussianBlur(img.astype(np.float32)*g[...,None],(0,0),sg);d=cv2.GaussianBlur(g,(0,0),sg)
        w=np.clip(d*12,0,1)*(1-W_);res+=n/np.maximum(d,1e-5)[...,None]*w[...,None];W_+=w
    res/=np.maximum(W_,1e-4)[...,None]
    e=cv2.GaussianBlur(cv2.erode(good,np.ones((5,5))).astype(np.float32),(0,0),2)[...,None]
    return np.clip(out*e+res*(1-e),0,255).astype(np.uint8)
def shade(img,al,amt=.35,px=26):   # underside shading
    d=cv2.distanceTransform((al>.5).astype(np.uint8),cv2.DIST_L2,3)
    up=np.zeros_like(al);up[:-px]=al[px:];k=cv2.GaussianBlur(1-up,(0,0),px/2.5)*amt
    return np.clip(img*(1-k[...,None]),0,255).astype(np.uint8)
bunline=[(326,470),(350,452),(400,425),(500,396),(600,372),(740,353),(900,342),(1040,336),(1100,345),(1180,360),(1260,385),(1335,428),(1356,432)]
top=P([(300,40),(1400,40),(1400,430)]+bunline[::-1]+[(300,470)],False)&fg
und=P([(338,452),(400,424),(500,394),(740,350),(1040,334),(1180,358),(1260,383),(1345,424),(1300,432),(1100,440),(850,446),(600,452),(420,460)])
und=(und>0)&(top==0);tt=big.astype(np.float32);yy=np.mgrid[:H,:W][0]
uc=np.array([214,150,84])*(0.62+.38*np.clip((yy-335)/110,0,1))[...,None]+cv2.GaussianBlur(np.random.default_rng(1).normal(0,1,(H,W)).astype(np.float32),(0,0),3)[...,None]*50
ua=cv2.GaussianBlur((top==0).astype(np.float32),(0,0),1.5)[...,None];tt=np.clip(tt*(1-ua)+uc*ua,0,255).astype(np.uint8)
save('top',tt,soft(((top>0)|und).astype(np.uint8)))
Image.fromarray(np.dstack([big,(soft(fg)*255).astype(np.uint8)])[60:905,255:1425]).save('assets/full.png')
saucelow=[(1335,432),(1322,448),(1290,440),(1246,428),(1226,447),(1180,440),(1112,424),(1080,404),(1000,391),(930,391),(890,416),(850,420),(815,446),(760,450),(720,438),(690,414),(560,428),(476,432),(462,470),(432,506),(400,505),(372,462)]
sauce=P([(340,440)]+[(x,y+2) for x,y in bunline[2:-1]]+saucelow,False)
sauce=cv2.morphologyEx(cv2.GaussianBlur(sauce*255,(0,0),3),cv2.MORPH_OPEN,np.ones((3,3)));sauce=(sauce>127).astype(np.uint8)
# sauce: build domed top above the visible strip
dome=P([(372,440),(420,405),(600,352),(850,322),(1050,322),(1230,356),(1325,415),(1330,436),(1250,425),(850,400),(500,425)])
sm=((sauce|dome)>0).astype(np.uint8);hole=((sm>0)&(cv2.erode(sauce,np.ones((7,7)))==0)).astype(np.uint8)
hv=cv2.cvtColor(big,cv2.COLOR_RGB2HSV).astype(int)
gs=((cv2.erode(sauce,np.ones((5,5)))>0)&(hv[...,1]<140)&(hv[...,2]>195)).astype(np.uint8)
sc=nconv(big,gs)
sc=np.clip(sc.astype(float)*1.04+4,0,255).astype(np.uint8)
rng=np.random.default_rng(4)
for _ in range(46):
    x,y=rng.integers(420,1290),rng.integers(330,440)
    if hole[y,x]: cv2.ellipse(sc,(int(x),int(y)),(int(rng.integers(1,5)),int(rng.integers(1,4))),0,0,360,(92,58,40),-1,cv2.LINE_AA)
hl=np.zeros((H,W),np.float32)
for x,y,w in [(620,372,60),(860,345,80),(1080,350,46),(1210,380,26)]: cv2.ellipse(hl,(x,y),(w,4),-4,0,360,1,-1)
hl=cv2.GaussianBlur(hl,(0,0),4)[...,None]*.6;sc=(sc*(1-hl)+255*hl).astype(np.uint8)
al=soft(sm);save('sauce',shade(sc,al,.25,16),al)
# pickles + onion rebuilt from the cleanest slices of the photo
hsv=cv2.cvtColor(big,cv2.COLOR_RGB2HSV)
A=P([(463,440),(480,430),(560,428),(690,414),(722,432),(735,452),(690,462),(600,474),(490,487),(464,478)])
Bp=P([(513,492),(600,474),(690,462),(790,447),(850,430),(868,440),(858,462),(835,480),(720,501),(600,519),(522,518)])
C=P([(1086,430),(1110,425),(1180,441),(1230,448),(1288,452),(1288,474),(1280,492),(1200,484),(1098,462),(1088,446)])
O=[P(p) for p in ([(858,442),(900,437),(940,443),(936,482),(900,487),(864,479)],[(998,460),(1022,446),(1080,462),(1076,477),(1050,482),(1006,469)],[(424,486),(450,480),(484,488),(476,518),(450,524),(428,532)])]
def sprite(m,flip=False,ang=0,sx=1,sy=1):
    al=soft(m);ys,xs=np.where(al>.02);im=np.dstack([big,(al*255).astype(np.uint8)])[ys.min():ys.max()+1,xs.min():xs.max()+1]
    p=Image.fromarray(im);p=p.transpose(0) if flip else p
    return p.resize((int(p.width*sx),int(p.height*sy)),3).rotate(ang,3,expand=True)
for n,m in [('pA',A),('pB',Bp),('pC',C),('o0',O[0]),('o1',O[1]),('o2',O[2])]: sprite(m).save(f'assets/{n}.png')
L=Image.new('RGBA',(1100,190))
def put(m,cx,cy,**k):
    s=sprite(m,**k);sh=Image.new('RGBA',s.size,(20,18,0,0));sh.putalpha(s.getchannel('A').point(lambda v:v*.38));T=Image.new('RGBA',L.size);T.paste(sh,(int(cx-s.width/2),int(cy-s.height/2+8)));T.putalpha(ImageChops.multiply(T.getchannel('A'),L.getchannel('A')));L.alpha_composite(T);L.alpha_composite(s,(int(cx-s.width/2),int(cy-s.height/2)))
put(A,300,70,flip=True,ang=4);put(C,560,62,ang=-3,sx=1.3);put(A,800,72,ang=-5);put(O[0],445,56,sx=.8,sy=.8);put(O[1],690,52,ang=8)
put(C,150,102,flip=True,sx=1.15);put(Bp,360,112,sx=1.05);put(Bp,730,110,flip=True,sx=.95);put(C,955,104,ang=-4,sx=1.1)
put(O[0],545,112);put(O[2],240,86,ang=14);put(O[1],880,92);put(O[0],1010,82,sx=.7,sy=.7,ang=20)
bb=L.getbbox();L.crop(bb).save('assets/pickles.png');print('pickles',L.crop(bb).size)
# cheese
ch=P([(396,652),(398,605),(420,565),(425,540),(440,520),(560,492),(720,474),(900,464),(1100,470),(1290,486),(1350,505),(1395,555),(1403,598),(1390,612),(1355,570),(1300,524),(1190,514),(1162,526),(1142,566),(1115,572),(1062,538),(990,531),(920,516),(850,550),(792,590),(762,636),(702,676),(676,681),(632,640),(592,601),(555,586),(480,604),(432,640),(412,681)])
h,s,v=[hsv[...,i].astype(int) for i in range(3)]
good=((h>=16)&(h<=30)&(s>185)&(v>185)&(big[...,1]>120)).astype(np.uint8);good=cv2.erode(good,np.ones((3,3)))
spec=((v>225)&(np.mgrid[:H,:W][0]>520)).astype(np.uint8)
hole=((ch>0)&(good==0)&(spec==0)).astype(np.uint8);cc=big.copy();cc[(ch==0)]=0
big2=big.copy();ring=((cv2.dilate(ch,np.ones((25,25)))>0)&(good==0)&~((ch>0)&(spec>0))).astype(np.uint8)
cc=nconv(big,((ch>0)&(good>0)).astype(np.uint8))
hl=np.zeros((H,W),np.float32)
for x,y,w in [(640,497,80),(900,482,70),(1150,488,60),(450,560,14),(690,640,20)]: cv2.ellipse(hl,(x,y),(w,3),-3,0,360,1,-1)
hl=cv2.GaussianBlur(hl,(0,0),4)[...,None]*.55;cc=(cc*(1-hl)+np.array([255,240,170])*hl).astype(np.uint8)
al=soft(ch);save('cheese',shade(cc,al,.22,14),al)
# patties
pat=P([(250,540),(330,540),(420,528),(560,512),(720,502),(900,500),(1180,508),(1300,530),(1345,556),(1440,590),(1440,700),(1330,703),(1220,713),(1090,724),(900,732),(760,735),(640,737),(500,747),(370,760),(250,765)],False)
fp=fg.copy();fp[500:560,430:1340]=1;pat&=fp
yel=((h>=11)&(h<=32)&(s>150)&(v>120)).astype(np.uint8)
cov=cv2.dilate(((yel>0)|(ch>0)).astype(np.uint8),np.ones((9,9)));low=P([(870,655),(1000,628),(1180,614),(1325,640),(1330,720),(1240,770),(1160,672),(1115,728),(1040,672)]);cov|=cv2.dilate(low,np.ones((11,11)))
cov[:535,420:1165]=1
src=(pat>0).astype(np.uint8)
hole=((pat>0)&(cov>0)).astype(np.uint8)
pp=shiftfill(big,hole,(260,490,1425,775),src)
miss=((pat>0)&((pp.astype(int)[...,2]>pp.astype(int)[...,0]+40)|(pp.max(2)<3))).astype(np.uint8);miss=cv2.dilate(miss,np.ones((9,9)))
alt=np.zeros_like(pp);alt[480:620]=pp[540:680][:, ::-1] if False else np.roll(pp[545:685],60,1)
mk=cv2.GaussianBlur(miss.astype(np.float32),(0,0),2)[...,None];mk=np.maximum(mk,cv2.erode(miss,np.ones((3,3)))[...,None]);pp=(pp*(1-mk)+alt*mk).astype(np.uint8)
rough=pat.copy() # crisp irregular top edge
prof=(np.convolve(rng.normal(0,1,W+40),np.ones(9)/9,'same')[:W]*9)
for x in range(420,1180): rough[:int(508-10*np.sin((x-420)/760*np.pi)+prof[x]),x]=0
al=soft(rough);save('patty',shade(np.clip(pp*1.12,0,255).astype(np.uint8),al,.3,20),al)
# bottom bun
bot=P([(340,752),(430,744),(600,734),(800,728),(1000,724),(1200,716),(1330,706),(1380,700),(1380,910),(340,910)],False)&fg
hole=((bot>0)&((cv2.dilate(low,np.ones((21,21)))>0)|(cv2.dilate(pat,np.ones((23,23)))>0))).astype(np.uint8)
bb_=shiftfill(big,hole,(355,700,1365,895),(bot>0).astype(np.uint8))
crumb=P([(374,752),(500,722),(850,704),(1200,698),(1354,712),(1300,728),(1000,742),(700,748),(450,764)])
c=np.array([246,205,140])+cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),5)[...,None]*70
ca=soft(crumb,3,.5)[...,None];bb_=np.clip(bb_*(1-ca)+c*ca,0,255).astype(np.uint8)
al=soft(((bot|crumb)>0).astype(np.uint8));save('bottom',bb_,al)
names=['top','sauce','pickles','cheese','patty','bottom'];ims=[Image.open(f'assets/{n}.png') for n in names]
S=Image.new('RGB',(1300,sum(i.height+30 for i in ims)),(229,175,213));y=10
for i in ims: S.paste(i,(650-i.width//2,y),i);y+=i.height+30
S.save('work/layers.png')
