const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const p=await b.newPage();
for(const f of process.argv.slice(2)){const s=fs.readFileSync(f,'utf8');const m=s.match(/viewBox="([^"]+)"/);const [,,w,h]=m[1].split(/[ ,]+/).map(Number);const W=1600,H=Math.round(1600*h/w);
await p.setViewportSize({width:W,height:H});await p.setContent('<body style="margin:0;background:#fff">'+s.replace(/^<\?xml[^>]*>/,'').replace(/<svg /,'<svg style="width:'+W+'px;height:'+H+'px;display:block" '));await p.waitForTimeout(150);
await p.screenshot({path:'img/'+f.split('/').pop().replace('.svg','.png')});}await b.close()})()
