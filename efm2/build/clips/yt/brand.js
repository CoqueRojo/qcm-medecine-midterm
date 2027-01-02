/* node brand.js : channel picture (800) and banner (2560x1440, safe zone 1546x423) -> out/brand-*.png */
const {chromium}=require('playwright'),fs=require('fs'),R=__dirname,N=process.argv[2]||'Happy Organs';
(async()=>{const T=JSON.parse(fs.readFileSync(R+'/out/sdigd.tl.json'));const b=await chromium.launch({args:['--allow-file-access-from-files']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+R+'/src/brand.html');
const r=await p.evaluate(async([T,N])=>{await Promise.all([600,700,800].map(w=>document.fonts.load(w+' 30px Figtree')));try{start(T)}catch(e){}
const mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;g=c.getContext('2d');g.lineJoin='round';g.lineCap='round';f();return c.toDataURL('image/png').slice(22)};
const back=(w,h,a,b2)=>{const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,a);q.addColorStop(1,b2);g.fillStyle=q;g.fillRect(0,0,w,h)};
const pic=mk(800,800,()=>{back(800,800,'#ffd166','#ff9f5a');g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.arc(400,400,350,0,7);g.fill();heartO(400,424,1.85,.45,{face:0,f:0});face(400,405,86,.45,{mouth:'smile'})});
const ban=mk(2560,1440,()=>{back(2560,1440,'#22306b','#5b2a78');for(let i=0;i<46;i++){g.fillStyle='rgba(255,255,255,'+(.03+(i%4)*.012)+')';g.beginPath();g.arc((i*397)%2560,(i*263)%1440,30+(i*37)%90,0,7);g.fill()}
tx(N,1280,700,138,'#ffffff','center',800);tx('Medicine made simple, in drawings',1280,780,62,'#ffd166','center',700);
for(const[n,f]of[['lungs',()=>lungsO(352,720,.68,1)],['kid',()=>kidney(92,720,.5,1,{mouth:'smile'})],['liv',()=>liver(2240,720,.62,1,{mouth:'smile'})],['tub',()=>tubB(2450,720,.55,1,{m:'smile',nose:.5})]]){try{g.save();f();g.restore()}catch(e){console.log(n,e.message);throw e}}
heartO(640,730,.84,.45,{mouth:'smile',f:0});brainO(1925,705,.6,1,{mouth:'smile'});
});
return[pic,ban]},[T,N]);
fs.writeFileSync(R+'/out/brand-pic.png',Buffer.from(r[0],'base64'));fs.writeFileSync(R+'/out/brand-ban.png',Buffer.from(r[1],'base64'));await b.close()})();
