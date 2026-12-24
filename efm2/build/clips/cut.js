// node cut.js : labels of the pictures that the zoom cuts at the edge, for every clip already made (out/*.json)
const {chromium}=require('playwright'),fs=require('fs'),R=__dirname;
const BX={};for(const f of JSON.parse(fs.readFileSync(R+'/boxes.json'))){const[a,b,c,d]=f.cut;BX[f.k]=f.labs.map(l=>[l.s,(l.box[0]-a)/(c-a),(l.box[1]-b)/(d-b),(l.box[2]-a)/(c-a),(l.box[3]-b)/(d-b)])}
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage();await p.goto('file://'+R+'/src/index.html');
for(const f of fs.readdirSync(R+"/vids").filter(f=>fs.existsSync(`${R}/out/${f.slice(0,-4)}.json`))){const k=f.slice(0,-4),T=JSON.parse(fs.readFileSync(`${R}/out/${k}.json`));
 for(const s of T.S)if(s.im){s.key=s.im.replace(/.*\/|\.\w+$/g,'');s.lb=s.im.startsWith('labels')?BX[s.key]:[]}
 const r=await p.evaluate(async T=>{for(const s of T.S)if(s.im){const m=new Image();m.src='../'+s.im;await m.decode();IM[s.im]=m}const o=[];for(const S of T.S)if(S.k==='fig'){const im=IM[S.im],V=views(S),bx=V.bx;for(const l of S.L){const v=viewAt(S,l.e),L=v.x-bx[2]/2/v.s,Rr=v.x+bx[2]/2/v.s,U=v.y-bx[3]/2/v.s,D=v.y+bx[3]/2/v.s;const c=S.c&&S.cut?S.c:[0,0,1,1];for(const[n,x0,y0,x1,y1]of S.lb){const a=[x0*im.width,y0*im.height,x1*im.width,y1*im.height],X0=Math.max(L,c[0]*im.width),X1=Math.min(Rr,c[2]*im.width),Y0=Math.max(U,c[1]*im.height),Y1=Math.min(D,c[3]*im.height),w=Math.min(a[2],X1)-Math.max(a[0],X0),h=Math.min(a[3],Y1)-Math.max(a[1],Y0);if(w>0&&h>0){const q=w*h/((a[2]-a[0])*(a[3]-a[1]));if(q<.93&&q>.03)o.push([S.key,l.t,n,+q.toFixed(2)])}}}}return o},T);
 if(r.length)console.log(k,JSON.stringify(r))}
await b.close()})()
