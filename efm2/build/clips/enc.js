/* records a clip: pages render frames in batches, ONE writer sends them in order (several writers shuffled the frames of the first sample) */
const {spawn}=require('child_process');
const FPS=60,Z=1.5;
async function encode(pages,dur,wav,out){
  const N=Math.ceil(dur*FPS),B=30,buf=new Map();let next=0,done=0,wrote=0;
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',FPS,'-i','-','-i',wav,'-map','0:v','-map','1:a',
    '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:v','libx264','-preset','veryfast','-crf','20','-profile:v','high','-level','4.2','-refs','3','-bf','2','-g',FPS*2,'-keyint_min',FPS,'-maxrate','6M','-bufsize','12M',
    '-c:a','aac','-ar','48000','-ac','2','-b:a','128k','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
  const closed=new Promise(r=>ff.on('close',r));
  const work=pages.map(async p=>{while(next<N){const s=next;next+=B;while(s-done>B*8)await new Promise(r=>setTimeout(r,20));
    buf.set(s,await p.evaluate(([s,e,f])=>{const o=[];for(let i=s;i<e;i++)o.push(shot(i/f,.92));return o},[s,Math.min(N,s+B),FPS]))}});
  const writer=(async()=>{for(;done<N;done+=B){while(!buf.has(done))await new Promise(r=>setTimeout(r,10));const F=buf.get(done);buf.delete(done);for(const x of F){wrote++;if(!ff.stdin.write(Buffer.from(x,'base64')))await new Promise(r=>ff.stdin.once('drain',r))}}ff.stdin.end()})();
  await Promise.all([...work,writer]);const c=await closed;if(c||wrote!==N)throw Error(`encode ${c} ${wrote}/${N}`)}
/* reads the finished file again, every frame: does frame n show time n ? A frame is wrong when another moment (up to 1 s away) fits it clearly better */
async function verify(p,dur,out){const {spawn:sp,execFileSync}=require('child_process'),N=Math.ceil(dur*FPS),w=160,h=90,Q=w*h;
  const ff=sp('ffmpeg',['-v','error','-i',out,'-an','-vf',`scale=${w}:${h}:flags=area:out_range=full`,'-f','rawvideo','-pix_fmt','gray','-']),ch=[];for await(const c of ff.stdout)ch.push(c);const raw=Buffer.concat(ch),M=raw.length/Q;if(M!==N)throw Error('frames '+M+'/'+N);
  await p.evaluate(([w,h])=>{const c=new OffscreenCanvas(w*2,h*2),x=c.getContext('2d',{willReadFrequently:true,alpha:false}),s=w*2/1280;window.small=t=>{x.setTransform(s,0,0,s,0,0);render(x,Math.max(0,t));const d=x.getImageData(0,0,w*2,h*2).data,o=new Float32Array(w*h),L=i=>.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];for(let y=0;y<h;y++)for(let q=0;q<w;q++){const i=(y*2*w*2+q*2)*4;o[y*w+q]=(L(i)+L(i+4)+L(i+w*8)+L(i+w*8+4))/4}return o};window.far=(a,b,k)=>{let z=0;for(let i=0;i<a.length;i++)z+=Math.abs(a[i]-b[k+i]);return z/a.length}},[w,h]);
  const bad=[];let worst=0;for(let a=0;a<N;a+=300){const e=Math.min(N,a+300),r=await p.evaluate(([a,e,f,b64])=>{const raw=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),R=[],bad=[];for(let i=a;i<e;i++){const z=far(small(i/f),raw,(i-a)*14400);R.push(z)}
      const med=[...R].sort((x,y)=>x-y)[R.length>>1];R.forEach((z,q)=>{if(z<med*1.5+.6||bad.length>5)return;let b=[z,0];for(let k=-60;k<=60;k++){const v=far(small((a+q+k)/f),raw,q*14400);if(v<b[0])b=[v,k]}if(Math.abs(b[1])>2&&b[0]<z*.75)bad.push([+((a+q)/f).toFixed(2),b[1]])});return[bad,Math.max(...R)]},[a,e,FPS,raw.subarray(a*Q,e*Q).toString('base64')]);bad.push(...r[0]);worst=Math.max(worst,r[1])}
  return{frames:N,worst:+worst.toFixed(1),bad}}
const setup=()=>{const c=document.getElementById('c');c.width=1920;c.height=1080;window.X=c.getContext('2d',{alpha:false});window.shot0=t=>{X.setTransform(1.5,0,0,1.5,0,0);render(X,t)};window.shot=(t,q)=>{shot0(t);return c.toDataURL('image/jpeg',q).slice(23)}};
module.exports={encode,verify,setup,FPS,Z};
