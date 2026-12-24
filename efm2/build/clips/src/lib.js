/* drawing kit for the chapter videos: everything is a pure function of the time t (seconds) */
const W=1280,H=720,CAP=632;
const C={ink:'#0f2233',mut:'#55677a',line:'#c9d6e0',paper:'#f3f7fa',card:'#ffffff',water:'#3a9dcb',waterD:'#1278ac',blood:'#d8434a',bloodD:'#a3202b',lung:'#f6cbc4',lungL:'#c98479',skin:'#eab98f',skinL:'#b57d51',ok:'#17955a',okT:'#e3f5eb',bad:'#cf3336',badT:'#fdeaea',yel:'#f2b441',yelT:'#fdf3df',grey:'#dce6ed',greyL:'#9db0bf',navy:'#0c1a2c'};
let g,TL,BOX=null;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
const ease=x=>{x=clamp(x);return x*x*(3-2*x)},P=(t,a,d=.6)=>ease((t-a)/d);
const back=x=>{x=clamp(x);const c=1.4;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const cue=(id,i=0)=>TL.lines.find(l=>l.cue===id&&l.i===i).t,end=(id,i=0)=>TL.lines.find(l=>l.cue===id&&l.i===i).e;
const hex=(h)=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),lerpC=(a,b,k)=>{a=hex(a);b=hex(b);return`rgb(${a.map((v,i)=>Math.round(mix(v,b[i],clamp(k)))).join()})`};
function A(k,f){if(k<=.004)return;g.save();g.globalAlpha*=clamp(k);f();g.restore()}
function at(x,y,s,f,r=0){g.save();g.translate(x,y);if(r)g.rotate(r);g.scale(s,s);f();g.restore()}
function pop(t,a,x,y,f){if(t<a)return;const k=(t-a)/.5;A(ease(k*1.5),()=>at(x,y,mix(.82,1,back(k)),f))}
function fs(fill,stroke,w=4){if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
function rr(x,y,w,h,r,fill,stroke,lw){g.beginPath();g.roundRect(x,y,w,h,r);fs(fill,stroke,lw)}
function ci(x,y,r,fill,stroke,lw){g.beginPath();g.arc(x,y,r,0,7);fs(fill,stroke,lw)}
function el(x,y,a,b,fill,stroke,lw,r=0){g.beginPath();g.ellipse(x,y,a,b,r,0,7);fs(fill,stroke,lw)}
function pa(d,fill,stroke,lw){const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||4;g.stroke(p)}return p}
function li(pts,c,w=4,dash){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.save();if(dash)g.setLineDash(dash);fs(0,c,w);g.restore()}
function tx(s,x,y,size=30,c=C.ink,al='center',w=700){g.font=`${w} ${size}px Figtree`;g.textAlign=al;g.textBaseline='alphabetic';g.fillStyle=c;g.fillText(s,x,y);
  if(BOX&&g.globalAlpha>.6){const m=g.getTransform(),q=g.measureText(s).width,l=al==='center'?x-q/2:al==='right'?x-q:x,a=m.transformPoint(new DOMPoint(l,y-size*.72)),b=m.transformPoint(new DOMPoint(l+q,y+size*.2));BOX.push([s,Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y)])}}
function arrow(x1,y1,x2,y2,c,w=8,k=1){if(k<=0)return;x2=mix(x1,x2,k);y2=mix(y1,y2,k);const a=Math.atan2(y2-y1,x2-x1),h=w*2.4;li([[x1,y1],[x2-Math.cos(a)*h*.8,y2-Math.sin(a)*h*.8]],c,w);g.beginPath();g.moveTo(x2,y2);for(const s of[-1,1])g.lineTo(x2-Math.cos(a+s*.5)*h*1.15,y2-Math.sin(a+s*.5)*h*1.15);g.closePath();fs(c)}
function check(x,y,r=26){ci(x,y,r,C.ok);li([[x-r*.45,y+r*.02],[x-r*.12,y+r*.36],[x+r*.48,y-r*.34]],'#fff',r*.24)}
function cross(x,y,r=26){ci(x,y,r,C.bad);const q=r*.36;li([[x-q,y-q],[x+q,y+q]],'#fff',r*.24);li([[x+q,y-q],[x-q,y+q]],'#fff',r*.24)}
function qmark(x,y,r=26){ci(x,y,r,C.yel);tx('?',x,y+r*.42,r*1.25,'#fff','center',800)}
function head(t,a,s,sub,c=C.ink){A(P(t,a,.4),()=>{const dx=mix(-18,0,P(t,a,.5));tx(s,60+dx,78,50,c,'left',800);if(sub)tx(sub,60+dx,116,28,C.mut,'left',600)})}
/* titles that follow each other: [time, title, sub, colour], the old one fades out while the new one comes in */
function heads(t,...L){L=L.filter(Boolean);L.forEach(([a,s,sub,c],i)=>{const n=L[i+1];A(n?1-P(t,n[0]-.2,.3):1,()=>head(t,a,s,sub,c))})}
function bubble(x,y,w,h,px,py,s,size=32,c=C.ink){g.beginPath();if(px<x&&py<y+h){g.moveTo(x+4,y+h*.3);g.lineTo(px,py);g.lineTo(x+4,y+h*.72)}else{g.moveTo(x+30,y+h-4);g.lineTo(px,py);g.lineTo(x+74,y+h-4)}fs('#fff');rr(x,y,w,h,24,'#fff');tx(s,x+w/2,y+h/2+size*.35,size,c)}
function bg(c=C.paper){g.fillStyle=c;g.fillRect(0,0,W,H)}
const drop='M0 -14C7 -4 10 1 10 6A10 10 0 0 1 -10 6C-10 1 -7 -4 0 -14Z';

/* front view: the patient's right lung (3 lobes) is on the left of the picture; the left one has the notch for the heart. About 250 x 270, centre 0,0 */
const LR='M-20 -78C-52 -122 -98 -66 -112 6C-120 52 -120 96 -108 108C-84 104 -48 92 -22 98C-14 60 -16 -30 -20 -78Z',LL='M20 -78C52 -122 98 -66 112 6C120 52 120 96 108 108C88 104 66 96 46 98C52 74 40 52 20 42C16 10 16 -40 20 -78Z';
function lungs(x,y,s,{water=0,col=C.lung,line=C.lungL,t=0,red=0}={}){at(x,y,s,()=>{
  g.lineJoin='round';li([[0,-150],[0,-92]],line,22);li([[0,-150],[0,-92]],'#fff',14);li([[0,-94],[-30,-58]],line,16);li([[0,-94],[30,-58]],line,16);
  const both=new Path2D(LR+LL);g.fillStyle=lerpC(col.startsWith('#')?col:C.lung,'#e2747a',red);g.fill(both);
  if(water>0){g.save();g.clip(both);const top=112-water*220;g.beginPath();g.moveTo(-130,120);for(let i=-130;i<=130;i+=10)g.lineTo(i,top+Math.sin(i*.07+t*2.4)*3);g.lineTo(130,120);g.closePath();g.fillStyle=C.water;g.globalAlpha*=.88;g.fill();g.restore()}
  g.strokeStyle=line;g.lineWidth=4;g.stroke(both);
  g.save();g.globalAlpha*=.55;g.lineWidth=3;g.stroke(new Path2D('M-116 34C-84 30 -52 8 -19 -14M-68 22C-50 28 -32 30 -17 30M30 -20C56 6 84 36 115 48'));g.restore()})}
/* front view: the left heart (red) is on the right of the picture. About 150 x 170 */
function heart(x,y,s,{beat=0,left=C.blood,right='#e9c4c4',line='#7d1b24'}={}){at(x,y,s*(1-.05*beat),()=>{g.lineJoin='round';g.lineCap='round';
  pa('M-2 -44C-6 -92 44 -100 48 -62',0,line,25);pa('M-2 -44C-6 -92 44 -100 48 -62',0,left,17);li([[-46,-82],[-44,-40]],line,21);li([[-46,-82],[-44,-40]],'#b9c9dc',13);
  const all='M-58 -30C-40 -58 -8 -50 4 -40C22 -56 62 -46 68 -10C74 30 58 66 40 84C0 78 -52 48 -62 12C-66 -6 -64 -20 -58 -30Z';const p=new Path2D(all);g.fillStyle=right;g.fill(p);
  g.save();g.clip(p);g.beginPath();g.moveTo(4,-60);g.bezierCurveTo(4,-10,14,40,40,92);g.lineTo(100,92);g.lineTo(100,-70);g.closePath();g.fillStyle=left;g.fill();g.restore();
  g.save();g.globalAlpha*=.6;pa('M4 -40C4 -6 14 42 40 84',0,line,3.5);g.restore();g.strokeStyle=line;g.lineWidth=4.5;g.stroke(p)})}
function kidney(x,y,s,flip){g.save();g.translate(x,y);g.scale(flip?-s:s,s);pa('M4 -46C-34 -50 -44 -14 -38 14C-33 40 -8 54 10 42C24 32 20 18 10 8C4 2 6 -6 14 -12C28 -24 22 -44 4 -46Z','#b5654f','#7a3327',4);g.restore()}
/* standing body, front view. 0,0 = top of the head, 480 high */
function body(x,y,s,f){at(x,y,s,()=>{g.lineJoin='round';g.lineCap='round';
  for(const m of[-1,1]){li([[m*66,120],[m*88,190],[m*92,262]],C.greyL,36);li([[m*66,120],[m*88,190],[m*92,262]],C.grey,28);li([[m*28,270],[m*31,360],[m*31,452]],C.greyL,50);li([[m*31,456],[m*42,464]],C.greyL,34)}
  pa('M-22 78C-24 96 -40 98 -62 104C-84 112 -80 140 -70 170C-62 200 -62 214 -60 236C-60 262 -58 280 -52 290H52C58 280 60 262 60 236C62 214 62 200 70 170C80 140 84 112 62 104C40 98 24 96 22 78Z',C.grey,C.greyL,4);
  for(const m of[-1,1]){li([[m*28,272],[m*31,360],[m*31,452]],C.grey,42);li([[m*31,456],[m*42,464]],C.grey,26)}
  ci(0,42,40,C.grey,C.greyL,4);f&&f()})}
/* person in bed, side view. x,y = hip; a = 0 lying .. 1 sitting. The lung is an ellipse whose water stays level */
const LU={x:-100,y:-3,a:58,b:27};
function lungWater(cx,cy,th,k,w,t){ // ellipse at cx,cy turned by th, drawn k times bigger; w = share of its height under water
  const a=LU.a*k,b=LU.b*k,hh=Math.hypot(a*Math.sin(th),b*Math.cos(th)),e=new Path2D();e.ellipse(cx,cy,a,b,th,0,7);g.fillStyle=C.lung;g.fill(e);
  g.save();g.clip(e);const top=cy+hh*(1-2*w);g.beginPath();g.moveTo(cx-a-9,cy+a+9);for(let i=-a-8;i<=a+8;i+=6)g.lineTo(cx+i,top+Math.sin(i*.09/k+t*3)*1.4*Math.sqrt(k));g.lineTo(cx+a+9,cy+a+9);g.closePath();g.fillStyle=C.water;g.fill();g.restore();g.strokeStyle='#a8574c';g.lineWidth=3.5*Math.sqrt(k);g.stroke(e)}
function inBed(x,y,s,{a=0,awake=1,water=-1,wk=1,t=0,heartK=0,bad=1,pj='#7fa8c9',pjL='#4b7698'}={}){const th=a*1.45,br=Math.sin(t*(bad?5.2:2.2))*(bad?2.2:1.4)*awake+Math.sin(t*1.8)*(1-awake)*1.6;at(x,y,s,()=>{g.lineJoin='round';g.lineCap='round';
  rr(-322,-104,24,226,10,'#b98a63','#86603f',4);rr(-300,44,610,48,12,'#fff',C.greyL,4);rr(-300,86,610,26,8,'#b98a63','#86603f',4);li([[-282,114],[-282,140]],'#86603f',14);li([[290,114],[290,140]],'#86603f',14);
  rr(-292,16,120,32,16,'#fff',C.greyL,4);
  g.save();g.rotate(th);
  // neck, head
  li([[-190,0],[-160,0]],C.skinL,36);li([[-192,0],[-156,0]],C.skin,28);
  ci(-218,-6,40,C.skin,C.skinL,4);pa('M-216 -46C-212 -56 -204 -54 -204 -44',C.skin,C.skinL,4);
  pa('M-229 -45C-262 -40 -268 6 -243 27C-228 38 -207 36 -196 28C-206 14 -214 14 -218 2C-222 -8 -234 -16 -229 -45Z','#4a3527');
  el(-213,4,7,9,C.skin,C.skinL,3);
  if(awake>.5){ci(-222,-27,4.6,C.ink);if(bad)li([[-236,-31],[-231,-22]],C.ink,3.5)}else li([[-222,-32],[-219,-26],[-222,-20]],C.ink,3.5);
  if(awake>.5&&bad)el(-197,-31,6,7+br*.6,'#7d1b24');else li([[-196,-37],[-194,-28]],'#8d4b3a',3.5);
  rr(-170,-42-br,196,80+br,32,pj,pjL,4);
  if(water>=0){g.restore();g.save();const c=Math.cos(th),q=Math.sin(th);A(wk,()=>lungWater(LU.x*c-LU.y*q,LU.x*q+LU.y*c,th,1,water,t));g.rotate(th)}
  if(heartK>0)A(heartK,()=>{const b=Math.pow(Math.max(0,Math.sin(t*6.5)),6);ci(-92,-6,58+b*10,'rgba(216,67,74,.35)');g.save();g.translate(-92,-6);g.rotate(-th);heart(0,0,.42,{beat:b});g.restore()});
  if(heartK<=0&&(water<0||wk<1))A(water<0?1:1-wk,()=>{const ex=mix(-84,-92,a),ey=mix(18,20,a),hx=mix(-18,-104,a),hy=mix(24,-46,a);li([[-142,2],[ex,ey],[hx,hy]],pjL,31);li([[-142,2],[ex,ey],[hx,hy]],pj,23);ci(hx,hy,13,C.skin,C.skinL,3.5)})
  g.restore();
  pa('M-40 46C-44 4 -30 -44 14 -46C90 -48 170 -30 236 -34C262 -40 284 -26 286 4L290 46Z','#e8eef5',C.greyL,4);li([[-34,22],[-18,-22],[16,-34]],C.greyL,3)})}
function wrap(s,size,max){g.font=`600 ${size}px Figtree`;if(g.measureText(s).width<=max)return[s];const w=s.split(' ');let best=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),m=Math.max(g.measureText(a).width,g.measureText(b).width);if(!best||m<best[0])best=[m,a,b]}return best.slice(1)}
function captions(t){g.fillStyle=C.ink;g.fillRect(0,CAP,W,H-CAP);
  const L=TL.lines,i=L.findLastIndex(l=>l.t-.08<=t);if(i>=0&&t<Math.max(L[i].e+.35,0)){const r=wrap(L[i].text,29,1190);r.forEach((s,k)=>tx(s,W/2,r.length>1?CAP+39+k*35:CAP+56,29,'#fff','center',600))}
  g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,CAP,W,5);g.fillStyle=C.water;g.fillRect(0,CAP,W*t/TL.dur,5)}
let off;
function render(ctx,t){const S=TL.scenes;let i=S.findLastIndex(s=>s.t<=t);if(i<0)i=0;const k=i?ease((t-S[i].t)/.45):1;g=ctx;g.save();g.lineCap='round';g.lineJoin='round';
  if(k<1){SC[S[i-1].id](t);const z=ctx.getTransform().a;if(!off||off.width!==W*z)off=new OffscreenCanvas(W*z,H*z);const o=off.getContext('2d');o.setTransform(z,0,0,z,0,0);g=o;g.save();g.lineCap='round';g.lineJoin='round';SC[S[i].id](t);g.restore();g=ctx;g.save();g.globalAlpha=k;g.drawImage(off,0,0,W,H);g.restore()}else SC[S[i].id](t);
  captions(t);g.restore()}
const SC={};
