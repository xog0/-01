import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;N=SR*20;rng=np.random.default_rng(7);mus=np.zeros((N,2));fx=np.zeros((N,2));dk=np.ones(N)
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
def bell(f,d=2.2):
    t=T(d);return fade(sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-k*t) for r,a,k in((1,1,2.2),(2,.5,3),(2.76,.4,4.5),(5.4,.22,8),(8.9,.1,14))),.001,.2)*.3

def kk(tt,g=1):
    add(mus,kick,tt,g);i=(int(tt*SR)+np.arange(int(.2*SR)))%N;dk[i]=np.minimum(dk[i],.45+.55*np.linspace(0,1,len(i))**.7)
def crunch(d=.32,n=26):
    x=np.zeros(int(d*SR))
    for _ in range(n):
        p=int(rng.beta(1.2,2.6)*(d-.04)*SR);L=int(rng.uniform(.004,.03)*SR);x[p:p+L]+=rng.normal(0,1,L)*np.exp(-np.arange(L)/(L/4))*rng.uniform(.3,1)
    return fade(bp(x,900,9000)*1.3,.001)
def click(f=1500):
    t=T(.07);return fade(np.sin(2*np.pi*f*t)*np.exp(-90*t)*.5+hp(no(.07),3000)*np.exp(-160*t)*.4,.0005)
def finish(out):
    m=mus*dk[:,None]**.8
    ir=np.stack([no(.5),no(.5)],1)*np.exp(-9*T(.5))[:,None];wet=np.stack([fftconvolve(hp(fx[:,c]+.35*m[:,c],400),ir[:,c]) for c in(0,1)],1)
    w=wet[:N].copy();w[:len(wet)-N]+=wet[N:];mix=m*.62+fx*.6+w*.012
    mix*=.19/np.sqrt((mix**2).mean());mix=np.tanh(mix*1.1);mix*=min(1,.79/np.abs(mix).max());wavfile.write(out,SR,(mix*32767).astype(np.int16))
    e=[20*np.log10(np.sqrt((mix[i*SR:(i+2)*SR]**2).mean())) for i in range(0,20,2)];print(out,'dB/2s',np.round(e,1),'seam',np.abs(mix[0]-mix[-1]).max().round(3))
