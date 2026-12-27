from synth import *
b=5/9
pr_=[(48,[60,64,67]),(45,[57,60,64]),(41,[57,60,65]),(43,[59,62,67])]
mel=[(0,79),(.5,76),(1,79),(1.5,84),(2.5,83),(3,79),(3.5,76)]
for bar in range(9):
    t0=bar*4*b;r,c=pr_[bar%4];thin=bar==0;brk=bar==2
    for q in((0,2) if thin else (0,1,2,3)):
        kk(t0+q*b,.9)
    for q in(1,3): add(mus,clap,t0+q*b,.7);add(mus,tek,t0+(q+.5)*b,.3,.3)
    for q in range(8): add(mus,hat,t0+q*b/2,.32 if q%2==0 else .5,.25)
    for q in range(4):
        add(mus,bass(r-12+12*(q%2==1),.16),t0+(q+.5)*b,.75);add(mus,bass(r,.12),t0+q*b,.45)
        if not thin: add(mus,stab(c,.16),t0+(q+.5)*b,.85)
    for q,m in mel:
        if brk and q<2: continue
        for e,(dl,p) in enumerate(((0,-.25),(b*.75,.45))): add(mus,pluck(m+(-3 if bar%4==1 and m==79 else 0)),t0+q*b+dl,.5*.35**e,p)
B=lambda n:n*b
for n in(2,4): add(fx,whoosh(.25,600,3000),B(n)-.12,.35);add(fx,click(900),B(n)+.3,.6)
add(fx,whoosh(.3),B(6)-.24,.8);add(fx,click(1500),B(6),1.5);add(fx,impact(.8,.4,60),B(6));add(fx,crunch(),B(6)+.02,.7);add(fx,bell(1568,1.),B(6)+.03,.4)
add(fx,pan(whoosh(.5,400,7000,.7),-.8,.5),B(8)-.35,.8);add(fx,impact(.8,.5),B(8)+.15)
for n in(10,11): add(fx,crunch(.42,46),B(n),1.6);add(fx,impact(.9,.4,58),B(n))
add(fx,crunch(.2,14),B(11.5),.7);add(fx,whoosh(.2),B(12)-.1,.5);add(fx,impact(.7,.5),B(13))
add(fx,pan(whoosh(.5,400,7000,.6),.8,-.8),B(16)-.38,.7)
for n in(17,17.5,18): add(fx,whoosh(.22),B(n)-.1,.35,.5)
add(fx,pop(500),B(19),.5);add(fx,click(1500),B(20),1.4);add(fx,impact(.8,.5),B(20));add(fx,bell(1318.5),B(20),.9,-.1);add(fx,bell(1975.5),B(20)+.1,.7,.2);add(fx,sizzle(2.2,.4,1.2),B(17),.5)
add(fx,pan(whoosh(.5,400,7000,.6),.8,-.8),B(24)-.38,.7);add(fx,impact(.8,.5),B(25));add(fx,pop(700),B(24)+.05,.5)
add(fx,whoosh(.35),B(32)-.05,.5);add(fx,pop(600),B(33),.4);add(fx,whoosh(.3),B(34)-.24,.7);add(fx,click(1200),B(34),1.4);add(fx,impact(.6,.35,60),B(34))
finish('ab.wav')
