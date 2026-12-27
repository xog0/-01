import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;N=SR*30;rng=np.random.default_rng(7);mus=np.zeros((N,2));fx=np.zeros((N,2));dk=np.ones(N)
def T(d):return np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2):return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def add(b,x,t,g=1,pan=0):
    i=(int(round(t*SR))+np.arange(len(x)))%N      # circular: tails wrap into the loop start
    x=x if x.ndim==2 else np.stack([x*np.sqrt((1-pan)/2)*1.41,x*np.sqrt((1+pan)/2)*1.41],1);np.add.at(b,i,x*g)
def no(d):return rng.normal(0,1,int(d*SR))
def fade(x,a=.003,r=.01):
    n=len(x);e=np.ones(n);p,q=int(a*SR),int(r*SR);e[:p]=np.linspace(0,1,p);e[-q:]*=np.linspace(1,0,q);return x*e
t=T(.34);kick=fade(np.tanh(1.8*np.sin(2*np.pi*(48*t+(150/32)*(1-np.exp(-32*t))))*np.exp(-9*t))+hp(no(.34),2500)*np.exp(-220*t)*.12,.001)
t=T(.24);clap=fade(bp(no(.24),900,5200)*(np.exp(-26*t)+sum(np.exp(-190*np.abs(t-k)) for k in(0,.011,.023))*.6))*.6
t=T(.06);hat=fade(hp(no(.06),8000)*np.exp(-80*t))*.35
t=T(.25);oh=fade(hp(no(.25),7000)*np.exp(-15*t))*.28
t=T(.22);dum=fade(np.sin(2*np.pi*(95*t+2.2*(1-np.exp(-30*t))))*np.exp(-15*t))
t=T(.09);tek=fade(bp(no(.09),1800,5200)*np.exp(-55*t)*.7+np.sin(2*np.pi*620*t)*np.exp(-60*t)*.35)
def midi(m):return 440*2**((m-69)/12)
def bass(m,d):
    t=T(d);f=midi(m);x=sum(np.sin(2*np.pi*f*k*t)/k*np.exp(-t*3*k) for k in range(1,9));return fade(np.tanh(1.6*x),.004,.02)*.5
def stab(ms,d=.2):
    t=T(d);x=0
    for m in ms:
        f=midi(m)
        for det in(.996,1.004):x=x+sum(np.sin(2*np.pi*f*det*k*t+k)/k for k in range(1,10))
    return fade(lp(x*np.exp(-11*t),3800),.003,.03)*.10
def pluck(m,d=.35):
    t=T(d);f=midi(m);return fade((np.sin(2*np.pi*f*t)*np.exp(-9*t)+.5*np.sin(2*np.pi*f*4*t)*np.exp(-26*t)+.2*np.sin(2*np.pi*f*9.2*t)*np.exp(-60*t)),.002,.03)*.33
# D minor groove, 15 bars of 2 s
prog=[38,38,34,36];ch=[[62,65,69],[62,65,69],[58,62,65],[60,64,67]]
riff=[(0,74),(.375,77),(.75,74),(1,81),(1.375,79),(1.75,77)]
def full(b):return not(b<4 or 24<=b<26)
def kk(tt,g=1):
    add(mus,kick,tt,g)
    i=(int(tt*SR)+np.arange(int(.2*SR)))%N;dk[i]=np.minimum(dk[i],.45+.55*np.linspace(0,1,len(i))**.7)
for b in range(60):
    tt=b*.5;bar=int(tt//2);r=prog[bar%4];intro=tt<4;drop=12<=tt<13;hi=tt>=13
    if intro:
        if b in(1,2,3,5,6,7): kk(tt,.95)
    elif not drop: kk(tt,.95)
    if not intro and not drop and b%2: add(mus,clap,tt,.75)
    if not drop and tt>=.5:
        add(mus,hat,tt+.25,.55,.3);
        if not intro:
            add(mus,hat,tt+.125,.28,-.3);add(mus,hat,tt+.375,.32,-.2);add(mus,oh,tt+.25,.45,.25)
    if tt>=4 and not drop: # darbuka colour
        for q,s,g in([(0,dum,.4),(.25,tek,.28),(.375,tek,.18)] if b%2==0 else [(.125,tek,.18),(.25,dum,.3),(.375,tek,.26)]): add(mus,s,tt+q,g,.35 if s is tek else 0)
    if not intro and not drop:
        for q,m in((0,r),(.25,r+12),(.375,r)): add(mus,bass(m,.12 if q else .22),tt+q,.62)
    if hi and b%2==0:
        for q in(.25,.625): add(mus,stab(ch[bar%4]),tt+q,.95)
for bar in range(15):
    if bar==0 or bar==6: continue
    for q,m in riff:
        g=.42 if bar>=7 else .3
        if bar==1 and q<.5: continue
        if bar==14: g*=.8
        for e,(dl,p) in enumerate(((0,-.2),(.375,.45),(.75,-.5))): add(mus,pluck(m+({2:-2,3:-2}.get(bar%4,0) if m in(74,) else 0)),bar*2+q+dl,g*.4**e,p)
mus*=dk[:,None]**.8
# ---- effects
def whoosh(d,lo=400,hi=5000,pk=.75):
    x=no(d);t=np.linspace(0,1,len(x));o=np.zeros_like(x);n=12;c=np.geomspace(lo,hi,n)
    pos=np.where(t<pk,t/pk,1-(t-pk)/(1-pk)*.6)*(n-1)
    for i in range(n): o+=bp(x,c[i]*.75,min(c[i]*1.35,20000))*np.exp(-((pos-i)/1.5)**2)
    e=np.where(t<pk,(t/pk)**2.2,((1-t)/(1-pk))**1.3);return fade(o*e)*.55
def impact(g=1,d=.6,f=55):
    t=T(d);return fade(np.tanh(2.2*np.sin(2*np.pi*(f*t+(140/20)*(1-np.exp(-20*t))))*np.exp(-6*t))+lp(no(d),1400)*np.exp(-20*t)*.7,.001)*g
def splat():
    t=T(.2);return fade(bp(no(.2),350,2200)*np.exp(-24*t)*(1+.5*np.sin(2*np.pi*38*t)))
def pan(x,a,b):
    p=np.linspace(a,b,len(x));return np.stack([x*np.sqrt((1-p)/2)*1.41,x*np.sqrt((1+p)/2)*1.41],1)
def pop(f=520):
    t=T(.12);return fade(np.sin(2*np.pi*(f*t+7*(1-np.exp(-35*t))))*np.exp(-28*t))*.5
def sizzle(d,a=.1,r=1.):
    x=hp(no(d),3200)*.10;n=int(d*SR);cr=np.zeros(n);k=rng.integers(0,n-400,int(d*75));
    for i in k: L=rng.integers(60,360);cr[i:i+L]+=rng.normal(0,1,L)*np.exp(-np.arange(L)/(L/5))*rng.uniform(.2,1)
    m=1+.35*lp(no(d),7)*14;return fade(x*np.clip(m,.4,1.8)+hp(cr,1800)*.42,a,r)
for b in(.5,1,1.5): add(fx,whoosh(.22),b-.18,.35);add(fx,impact(.45,.35),b)
add(fx,whoosh(.45),2.12,.7);add(fx,impact(.95,.8,46),2.5)
for i,(l,a) in enumerate(((4.5,-.8),(6,-.5),(7.5,.8),(9,-.8),(10.5,.8),(11.25,0))):
    add(fx,pan(whoosh(.5,350,4200),a,0),l-.42,.75);add(fx,impact([.55,.8,.4,.35,.35,.5][i],.35,70),l)
    if i in(1,2,4): add(fx,splat(),l,.55)
    if i==3:
        for q in(0,.03,.06,.1): add(fx,fade(bp(no(.03),1800,7000)*np.exp(-150*T(.03))),l+q,.8)
    if i<5: add(fx,pop([440,494,587,659,784][i]),l+.05,.32)
add(fx,sizzle(2.2,.03,1.6),6,1.0)
t=T(1.1);f=np.geomspace(180,1500,len(t));ris=fade((np.sin(2*np.pi*np.cumsum(f)/SR)*.22+hp(no(1.1),2500)*.28)*(t/1.1)**2,.01,.004);add(fx,ris,11.86,.9)
for i in range(8): add(mus,clap,12+i*.125 if i<4 else 12.5+(i-4)*.0625*1.5,.18+.05*i)
add(fx,impact(1.5,1.3,40),13);add(fx,splat(),13,.9);t=T(2.);add(fx,fade(hp(no(2.),3500)*np.exp(-2.6*t))*.3,13);add(fx,sizzle(3.6,.3,2.4),13.1,1.0)
for l in(13.5,14,14.5,15.5): add(fx,pan(whoosh(.25),.8,.3),l-.12,.38)
for i in range(21):   # counter ticks follow the on-screen ease-out
    q=1-(1-(i+1)/21)**(1/3);add(fx,pop(700+i*28),19.35+q*1.15 if i<20 else 20.45,.3)
def bell(f,d=2.2):
    t=T(d);return fade(sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-k*t) for r,a,k in((1,1,2.2),(2,.5,3),(2.76,.4,4.5),(5.4,.22,8),(8.9,.1,14))),.001,.2)*.3
add(fx,bell(1174.7),20.5,.95,-.15);add(fx,bell(1760),20.6,.75,.2);add(fx,impact(.9,.6),20.5);add(fx,impact(.45,.3),21.5);add(fx,pop(880),21.5,.4)
for l in(3.7,18.7,23.2,26.7,29.6): add(fx,pan(whoosh(.5,500,7000,.6),.9,-.9),l,.6)
for l,p in((23.75,.6),(24.1,-.6)): add(fx,whoosh(.3),l-.1,.4,p);add(fx,impact(.45,.3),l+.17)
add(fx,impact(.9,.7),27.1);add(fx,bell(1174.7,1.8),27.15,.4);add(fx,pop(660),27.5,.4);add(fx,impact(.45,.3),28);add(fx,pop(880),28,.4)
ir=np.stack([no(.5),no(.5)],1)*np.exp(-9*T(.5))[:,None];wet=np.stack([fftconvolve(np.r_[hp(fx[:,c]+.35*mus[:,c],400)]*1.,ir[:,c]) for c in(0,1)],1)
w=wet[:N].copy();w[:len(wet)-N]+=wet[N:];w*=.012
mix=mus*.62+fx*.62+w
mix=np.tanh(mix*1.05);mix*=.78/np.abs(mix).max();wavfile.write('audio.wav',SR,(mix*32767).astype(np.int16));print('rms',np.sqrt((mix**2).mean()),'seam',np.abs(mix[0]-mix[-1]).max())
for a,b in((0,4),(4,12),(12,13),(13,19),(19,23.5),(23.5,30)): print(a,b,round(20*np.log10(np.sqrt((mix[int(a*SR):int(b*SR)]**2).mean())),1),'dB')
