/* node smooth.js <key | dir/timeline.json> : every place where the picture jumps between two frames (1/60 s) instead of moving */
const {chromium}=require('playwright'),fs=require('fs'),R=__dirname;
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});
for(const key of process.argv.slice(2)){const p=await b.newPage(),old=key.endsWith('.json'),T=JSON.parse(fs.readFileSync(old?key:`${R}/out/${key}.json`));
await p.goto('file://'+(old?R+'/../src':R+'/src')+'/index.html');
const r=await p.evaluate(async([T,old])=>{await Promise.all([600,700,800].map(w=>document.fonts.load(w+' 30px Figtree')));if(old)TL=T;else{for(const s of T.S)if(s.im){const q=await fetch('../'+s.im),bl=await q.blob();s.im=await new Promise(z=>{const f=new FileReader();f.onload=()=>z(f.result);f.readAsDataURL(bl)})}await load(T,'')}
 const w=320,h=180,c=new OffscreenCanvas(w,h),X=c.getContext('2d',{willReadFrequently:true}),D=[],Y=[];let pr;
 for(let i=0;i<TL.dur*60;i++){X.setTransform(.25,0,0,.25,0,0);render(X,i/60);const d=X.getImageData(0,0,w,h-23).data;if(pr){let n=0,y0=1e9,y1=0,x0=1e9,x1=0;for(let k=0;k<d.length;k+=4){const e=Math.abs(d[k]-pr[k])+Math.abs(d[k+1]-pr[k+1])+Math.abs(d[k+2]-pr[k+2]);if(e>110){n++;const x=(k/4)%w,y=(k/4/w)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}D.push(n);Y.push([x0*4,y0*4,x1*4,y1*4])}pr=d}
 const o=[];D.forEach((n,i)=>{const nb=D.slice(Math.max(0,i-6),i).concat(D.slice(i+1,i+7)).sort((a,b)=>a-b),m=nb[nb.length>>1]||0;if(n>25&&n>3*m+20)o.push([+((i+1)/60).toFixed(2),n,Y[i].join()])});return o},[T,old]);
console.log(key.split('/').pop(),r.length,JSON.stringify(r));await p.close()}await b.close()})();
