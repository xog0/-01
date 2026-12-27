const{chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const [,,dir,a,b,list,N]=process.argv;(async()=>{fs.mkdirSync(dir,{recursive:true});
const srv=http.createServer((q,r)=>{fs.readFile(path.join(__dirname,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{const x=path.extname(q.url.split('?')[0]);r.writeHead(e?404:200,{'content-type':{'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg'}[x]||'font/ttf'});r.end(d)})}).listen(0,'127.0.0.1');await new Promise(r=>srv.on('listening',r));
const br=await chromium.launch(),p=await br.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log(m.text()));
await p.goto(`http://127.0.0.1:${srv.address().port}/${process.env.PAGE||'film.html'}`);await p.evaluate(()=>window.ready);
const fr=list&&list!='-'?list.split(',').map(x=>Math.round(x*30)):Array.from({length:b-a},(_,i)=>+a+i);const t0=Date.now();
for(const f of fr){fs.writeFileSync(`${dir}/${String(f).padStart(4,'0')}.jpg`,Buffer.from(await p.evaluate(([f,n])=>grab(f,n),[f,+(N||8)]),'base64'))}
console.log(fr.length,'frames',(Date.now()-t0)/1000,'s');await br.close();srv.close()})()
