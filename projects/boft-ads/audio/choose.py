from synth import *
b=5/11
# hijaz-flavoured hook on D over a four-on-the-floor with a maqsum-style hand drum
hook=[(0,74),(.5,75),(1,78),(1.5,79),(2,78),(2.5,75),(3,74),(3.5,74)];hook2=[(0,81),(.5,79),(1,78),(1.75,79),(2.25,78),(3,75),(3.5,74)]
for bar in range(11):
    t0=bar*4*b;stop=bar==2;r=[38,38,43,38][bar%4]
    for q in((0,) if stop else range(4)): kk(t0+q*b,.95)
    if not stop:
        for q in(1,3): add(mus,clap,t0+q*b,.7)
        for q in range(4): add(mus,oh,t0+(q+.5)*b,.5,.2);add(mus,hat,t0+(q+.25)*b,.3,-.3);add(mus,hat,t0+(q+.75)*b,.3,-.3)
        for q in range(4):
            for z in(.5,.75) if q%2 else (.5,): add(mus,bass(r,.13),t0+(q+z)*b,.8)
        for q in(.5,2.5): add(mus,stab([62,66,69] if r==38 else [62,67,70],.18),t0+q*b,.8)
    for q,s,g in((0,dum,.6),(.5,tek,.4),(1.5,tek,.4),(2,dum,.6),(3,tek,.42),(3.25,tek,.2),(3.5,tek,.25)): add(mus,s,t0+q*b,g,.35 if s is tek else 0)
    for q,m in(hook2 if bar%4==3 else hook):
        if stop and q<2: continue
        for e,(dl,p) in enumerate(((0,-.25),(b*.75,.5))): add(mus,pluck(m),t0+q*b+dl,.48*.35**e,p)
C=lambda n:n*b
for n,p in((0,.4),(2,-.4),(4,0),(6,.4)): add(fx,pan(whoosh(.5,500,4500,.5),p,-p),C(n)+.03,.55);add(fx,impact(.35,.25,80),C(n)+.05+C(1.35))
add(fx,impact(1.4,1.1,42),C(8));add(fx,fade(hp(no(1.2),3500)*np.exp(-3.5*T(1.2)))*.28,C(8))
for n in(12,18,24,30,38,44): add(fx,pan(whoosh(.5,500,8000,.62),-.95,.95),C(n)-.36,.95);add(fx,impact(.55,.3,65),C(n))
for i,n in enumerate((12,18,24)):
    h=C(n+1.5);add(fx,impact(.9,.5),h);add(fx,bell([1174.7,1318.5,1480][i],1.6),h,.8);add(fx,pop([500,560,630][i]),C(n+.5),.35)
add(fx,sizzle(2,.1,.8),C(12),.7);add(fx,sizzle(2,.1,.8),C(18),.7);add(fx,crunch(),C(24)+.02,1.2)
for i in range(3): add(fx,pop([494,587,740][i]),C(30+i*.5),.5);add(fx,pop([740,880,988][i]),C(32+i*.5),.5)
add(fx,impact(.9,.6),C(38));add(fx,bell(1174.7,1.6),C(38)+.03,.4);add(fx,pop(880),C(39.5),.5);add(fx,impact(.45,.3),C(39.5))
finish('ac.wav')
