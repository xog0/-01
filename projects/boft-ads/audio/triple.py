from synth import *
b=.625
root=[33,33,29,31]
for bar in range(8):
    t0=bar*4*b;r=root[bar%4]
    if bar==1: ks=(0,1.5)
    else: ks=(0,.75,2.5)
    for q in ks: kk(t0+q*b,1.05)
    add(mus,clap,t0+2*b,1.0);add(mus,dum,t0+3.5*b,.4)
    for q in range(12):
        add(mus,hat,t0+q*b/3,.5 if q%3==0 else .28,.3*(-1)**q)
        if bar in(3,7) and q>8: add(mus,hat,t0+(q+.5)*b/3,.25)
    for q,m,d in((0,r,.5),(.75,r,.22),(1.5,r+12,.18),(2.5,r+3 if bar%2 else r,.4),(3.33,r+7,.18)): add(mus,bass(m+7 if False else m,d),t0+q*b,.85)
    if bar>=2:
        for q in(1,3): add(mus,stab([57,60,64] if bar%4<2 else [53,57,60] if bar%4==2 else [55,59,62],.28),t0+q*b,1.0)
    if bar!=1:
        for q,m in((0,69),(1/3,72),(2/3,76),(2,74),(2+1/3,72),(2+2/3,69)):
            for e,(dl,p) in enumerate(((0,-.2),(b,.5))): add(mus,pluck(m),t0+q*b+dl,.42*.4**e,p)
for t0,f in((0,1),(1.25,1.12),(2.5,1.25)):
    add(fx,pan(whoosh(.4,300,4000),-.9,.2),t0-.33,.75);add(fx,impact(1.0,.6,48*f),t0);add(fx,splat(),t0,.6)
add(fx,sizzle(3.6,.1,1.2),.1,.8)
t=T(.62);f=np.geomspace(200,1400,len(t));add(fx,fade((np.sin(2*np.pi*np.cumsum(f)/SR)*.25+hp(no(.62),2500)*.3)*(t/.62)**2,.01,.004),3.755,.9)
add(fx,impact(1.5,1.2,40),4.375);add(fx,fade(hp(no(1.6),3500)*np.exp(-3*T(1.6)))*.3,4.375)
for q in(5,7.5,7.8,8.1): add(fx,whoosh(.25),q-.12,.4,.5)
add(fx,impact(.7,.5),5.625)
for q in(10,15,20): add(fx,pan(whoosh(.55,400,7000,.6),.9,-.9),q-.48,.75)
add(fx,impact(1.1,.7),10.625);add(fx,bell(1174.7),10.625,.9,-.15);add(fx,bell(1760),10.73,.7,.2);add(fx,pop(520),11.25,.5);add(fx,impact(.5,.3),12.5);add(fx,pop(880),12.5,.4)
for q in(15.3125,15.625,16.25): add(fx,impact(.7,.4),q)
finish('aa.wav')
