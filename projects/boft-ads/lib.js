
const W=1920,H=1080,TAU=Math.PI*2,M='#431022',Y='#FFEE8A',K='#E5AFD5',CR='#FFF7EA';
const cv=document.getElementById('c'),out=cv.getContext('2d',{alpha:false});
const buf=new OffscreenCanvas(W,H);let g=buf.getContext('2d',{alpha:false});
const I={};const names=['top','sauce','pickles','cheese','patty','bottom','full','logo','o0','o1','o2'];
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,pr=(t,a,b)=>cl((t-a)/(b-a));
const eo=x=>1-Math.pow(1-x,3),ei=x=>x*x*x,eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const spring=(t,f=9,d=6.5)=>t<=0?0:1-Math.exp(-d*t)*Math.cos(f*t);
const wob=(t,f=22,d=7)=>t<=0?0:Math.exp(-d*t)*Math.sin(f*t);
const rnd=s=>{const x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const beat=t=>{const p=((t%.5)+.5)%.5;return Math.exp(-p*9)};
function A(a,f){g.save();g.globalAlpha*=cl(a);f();g.restore()}
function font(s,w=800,f='Changa'){g.font=`${w} ${s}px ${f}`}
function txt(s,x,y,size,col,o={}){font(size,o.w||800,o.f||'Changa');g.direction=o.f?'ltr':'rtl';g.textAlign=o.al||'center';g.textBaseline='alphabetic';
  if(o.max){const w=g.measureText(s).width;if(w>o.max){size*=o.max/w;font(size,o.w||800,o.f||'Changa')}}
  const yy=y+size*.33;if(o.sh){g.fillStyle=o.sh;g.fillText(s,x+(o.shx??size*.045),yy+size*.055)}g.fillStyle=col;g.fillText(s,x,yy);return g.measureText(s).width}
function at(x,y,sx,sy,r,f){g.save();g.translate(x,y);if(r)g.rotate(r);g.scale(sx||1e-4,sy||1e-4);f();g.restore()}
function img(im,x,y,s=1){g.drawImage(im,x-im.width*s/2,y-im.height*s/2,im.width*s,im.height*s)}
function rr(x,y,w,h,r,c){g.beginPath();g.roundRect(x,y,w,h,r);if(c){g.fillStyle=c;g.fill()}}
function bg(c,c2,a,t){g.fillStyle=c;g.fillRect(0,0,W,H);g.save();g.globalAlpha=a;g.fillStyle=c2;const q=120,o=(t*48)%240;g.beginPath();
  for(let j=-3;j<10;j++)for(let i=-3;i<18;i++)if((i+j)&1)g.rect(i*q+o,j*q+o,q,q);g.fill();g.restore()}
function band(y,q,c1,c2,t,rows=2,dir=1){g.fillStyle=c1;g.fillRect(0,y,W,q*rows);g.fillStyle=c2;const o=(((t*q*2*dir)%(2*q))+2*q)%(2*q);g.beginPath();for(let j=0;j<rows;j++)for(let i=-3;i<W/q+3;i++)if((i+j)&1)g.rect(i*q+o,y+j*q,q,q);g.fill()}
function vig(a,c='0,0,0'){const v=g.createRadialGradient(W/2,H/2,350,W/2,H/2,1150);v.addColorStop(0,`rgba(${c},0)`);v.addColorStop(1,`rgba(${c},${a})`);g.fillStyle=v;g.fillRect(0,0,W,H)}
function burst(x,y,c,a,rot,n=16){g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(rot);g.fillStyle=c;g.beginPath();for(let i=0;i<n;i++){const b=i*TAU/n;g.moveTo(0,0);g.lineTo(Math.cos(b)*2200,Math.sin(b)*2200);g.lineTo(Math.cos(b+TAU/n/2)*2200,Math.sin(b+TAU/n/2)*2200)}g.fill();g.restore()}
function shadow(x,y,w,h,a){g.save();g.translate(x,y);g.scale(w,h);const s=g.createRadialGradient(0,0,0,0,0,1);s.addColorStop(0,`rgba(38,4,16,${a})`);s.addColorStop(.6,`rgba(38,4,16,${a*.55})`);s.addColorStop(1,'rgba(38,4,16,0)');g.fillStyle=s;g.fillRect(-1,-1,2,2);g.restore()}
function pill(s,x,y,size,bgc,fc,o={}){font(size,800);g.direction='rtl';const w=g.measureText(s).width+size*1.1,h=size*1.5;if(o.sh)rr(x-w/2+9,y-h/2+11,w,h,h/2,o.sh);rr(x-w/2,y-h/2,w,h,h/2,bgc);txt(s,x,y,size,fc);return w}
// flying bits
const kinds=['pd','o0','pd','o1','pd','o2','sq','sq2','drop','sq'];
function bit(k,x,y,s,r,fl,t,bl){const im=I[(bl?'b_':'')+k];at(x,y,s,s*(.35+.65*Math.abs(Math.cos(fl))),r,()=>{
  if(im)img(im,0,0);else if(k=='drop'){g.fillStyle='#F2B27E';g.beginPath();g.ellipse(0,0,24,30,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(-7,-10,5,8,.5,0,TAU);g.fill()}
  else{g.fillStyle=k=='sq'?M:Y;g.fillRect(-26,-26,52,52)}})}
function floaters(t,n,a,seed=0,mask=null){for(let i=0;i<n;i++){const s=seed+i,k=kinds[i%kinds.length],d=.45+rnd(s+3)*.9,x=rnd(s)*2100-90,sp=70+130*d,y=((rnd(s+9)*1300-t*sp)%1300+1300)%1300-110;
  const mx=mask?mask(x,y):1;if(mx>0)A(a*mx,()=>bit(k,x+Math.sin(t*1.3+s)*30,y,d*1.05,t*(rnd(s+5)-.5)*2.6+s,t*1.7+s,t,d<.75||d>1.2))}}
function explode(t,x,y,n,v,seed){if(t<0||t>1.6)return;for(let i=0;i<n;i++){const a=rnd(seed+i)*TAU,sp=v*(.35+rnd(seed+i+50)),q=(1-Math.exp(-2.6*t))/2.6,k=kinds[(i*3+seed)%kinds.length];
  A(1-pr(t,1,1.6),()=>bit(k,x+Math.cos(a)*sp*q,y+Math.sin(a)*sp*q*.8+700*t*t-120*t,.6+rnd(seed+i+7)*.8,a+t*(rnd(seed+i+4)-.5)*14,t*9+i,t,0))}}
function steam(t,x,y,a){for(let i=0;i<7;i++){const p=((t*.42+i/7)%1);A(a*Math.sin(p*Math.PI)*.30,()=>{const X=x+(i-3)*105+Math.sin(p*5+i*2)*38,R=60+p*110;const s=g.createRadialGradient(X,y-p*330,0,X,y-p*330,R);s.addColorStop(0,'rgba(255,255,255,.75)');s.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(X-R,y-p*330-R,2*R,2*R)})}}
function ring(t,x,y,c,r){if(t<0||t>.55)return;const p=eo(t/.55);g.save();g.globalAlpha*=(1-p)*.9;g.strokeStyle=c;g.lineWidth=46*(1-p)+2;g.beginPath();g.arc(x,y,60+r*p,0,TAU);g.stroke();g.restore()}
function mix(a,b,k){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return`rgb(${x.map((v,i)=>Math.round(lerp(v,y[i],k)))})`}
