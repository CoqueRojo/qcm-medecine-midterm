/* drawing kit, 1920 x 1080. Every picture is a pure function of the time t (seconds): the film can be recorded in any order */
const W=1920,H=1080;let g,TL;
const C={ink:'#14223a',mut:'#5a6b82',vio:'#6b46c1',vioD:'#4c2f94',cor:'#ff6b57',yel:'#ffc857',teal:'#12a594',blue:'#2f8fd8',red:'#d93a45',redD:'#9c1f2b',ok:'#1b9e5f',bad:'#d6373b',bone:'#f6e8cd',boneL:'#b99a66',bone2:'#ecd6ae',mus:'#cf4f4a',musD:'#8f2a2c',ner:'#ffd23f',nerD:'#b98a10',air:'#e8f5fc',flu:'#8f7be8',fluD:'#5b45b8',muc:'#f4a9a4',mucD:'#c96a67',skin:'#f0bd97',skinD:'#c07e54',vein:'#4a7fd0',veinD:'#274f94',brain:'#f3b3b0',brainD:'#c06f70',navy:'#101d38'};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2;
const ease=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)},P=(t,a,d=.6)=>ease((t-a)/d),win=(t,a,b,d=.4)=>P(t,a,d)*(1-P(t,b-d,d));
const back=x=>{x=clamp(x);const c=1.5;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),col=(a,b,k)=>{a=hx(a);b=hx(b);return'#'+a.map((v,i)=>Math.round(mix(v,b[i],clamp(k))).toString(16).padStart(2,'0')).join('')},lt=(h,k)=>col(h,'#ffffff',k),dk=(h,k)=>col(h,'#000000',k),rgba=(h,a)=>`rgba(${hx(h).join()},${a})`;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let q=Math.imul(s^s>>>15,1|s);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296};
function A(k,f){if(k<=.004)return;g.save();g.globalAlpha*=clamp(k);f();g.restore()}
function at(x,y,s,f,r=0){g.save();g.translate(x,y);if(r)g.rotate(r);g.scale(s,s);f();g.restore()}
function pop(t,a,x,y,f,s=1){if(t<a)return;const k=(t-a)/.55;A(ease(k*1.8),()=>at(x,y,s*mix(.6,1,back(k)),f))}
function fs(fill,stroke,w=4){if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
function rr(x,y,w,h,r,fill,stroke,lw){g.beginPath();g.roundRect(x,y,w,h,r);fs(fill,stroke,lw)}
function ci(x,y,r,fill,stroke,lw){g.beginPath();g.arc(x,y,Math.max(0,r),0,7);fs(fill,stroke,lw)}
function el(x,y,a,b,fill,stroke,lw,r=0){g.beginPath();g.ellipse(x,y,Math.max(0,a),Math.max(0,b),r,0,7);fs(fill,stroke,lw)}
const PC=new Map(),p2=d=>{if(typeof d!=='string')return d;let p=PC.get(d);if(!p)PC.set(d,p=new Path2D(d));return p};
function pa(d,fill,stroke,lw){const p=p2(d);if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||4;g.stroke(p)}return p}
function li(pts,c,w=4,dash,off=0){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.save();if(dash){g.setLineDash(dash);g.lineDashOffset=off}fs(0,c,w);g.restore()}
const lg=(x0,y0,x1,y1,...s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach((c,i)=>q.addColorStop(i/(s.length-1),c));return q},rg=(x,y,r0,r1,...s)=>{const q=g.createRadialGradient(x,y,r0,x,y,r1);s.forEach((c,i)=>q.addColorStop(i/(s.length-1),c));return q};
const glow=(x,y,r,c,a=.9)=>{g.fillStyle=rg(x,y,0,r,rgba(c,a),rgba(c,a*.45),rgba(c,0));g.fillRect(x-r,y-r,2*r,2*r)};
let BOX=null;
function tx(s,x,y,size=40,c=C.ink,al='center',w=700){g.font=`${w} ${size}px Figtree`;g.textAlign=al;g.textBaseline='alphabetic';g.fillStyle=c;g.fillText(s,x,y);
  if(BOX&&g.globalAlpha>.6){const m=g.getTransform(),q=g.measureText(s).width,l=al==='center'?x-q/2:al==='right'?x-q:x,a=m.transformPoint(new DOMPoint(l,y-size*.72)),b=m.transformPoint(new DOMPoint(l+q,y+size*.2));BOX.push([s,Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y)])}}
const tw=(s,size,w=700)=>{g.font=`${w} ${size}px Figtree`;return g.measureText(s).width};
function arrow(x1,y1,x2,y2,c,w=10,k=1){if(k<=0)return;x2=mix(x1,x2,k);y2=mix(y1,y2,k);const a=Math.atan2(y2-y1,x2-x1),h=Math.min(w*2.5,Math.hypot(x2-x1,y2-y1));li([[x1,y1],[x2-Math.cos(a)*h*.8,y2-Math.sin(a)*h*.8]],c,w);g.beginPath();g.moveTo(x2,y2);for(const s of[-1,1])g.lineTo(x2-Math.cos(a+s*.5)*h*1.15,y2-Math.sin(a+s*.5)*h*1.15);g.closePath();fs(c)}
function check(x,y,r=26,c=C.ok){ci(x,y,r,c);li([[x-r*.45,y+r*.02],[x-r*.12,y+r*.36],[x+r*.48,y-r*.34]],'#fff',r*.22)}
function cross(x,y,r=26,c=C.bad){ci(x,y,r,c);const q=r*.36;li([[x-q,y-q],[x+q,y+q]],'#fff',r*.22);li([[x+q,y-q],[x-q,y+q]],'#fff',r*.22)}
function shadow(f,b=30,y=10,c='rgba(20,30,60,.25)'){g.save();const z=g.getTransform().a;g.shadowColor=c;g.shadowBlur=b*z;g.shadowOffsetY=y*z;f();g.restore()}
/* camera: keys [t,x,y,zoom,duration] ; the point x,y of the world sits in the middle of the picture */
function camAt(t,K,drift=1){let[,x,y,z]=K[0];for(let i=1;i<K.length;i++){const[a,X,Y,Z,d=1.3]=K[i],k=P(t,a,d);if(k<=0)break;const z0=z;z=Math.exp(mix(Math.log(z0),Math.log(Z),k));x=mix(x,X,k);y=mix(y,Y,k)}return{x:x+drift*Math.sin(t*.43)*5/z,y:y+drift*Math.cos(t*.37)*4/z,z}}
const inCam=(c,f)=>{g.save();g.translate(W/2,H/2);g.scale(c.z,c.z);g.translate(-c.x,-c.y);f();g.restore()},sc=(c,x,y)=>[(x-c.x)*c.z+W/2,(y-c.y)*c.z+H/2];
/* name card with a line to its point. (x,y) the point on the screen, (lx,ly) middle of the card */
function label(t,a,b,x,y,lx,ly,s,sub,c=C.vio,size=42){const k=P(t,a,.5)*(1-P(t,b,.35));if(k<=0)return;const w=Math.max(tw(s,size,800),sub?tw(sub,size*.68,600):0)+56,h=sub?size*2.3:size*1.62;
  const dx=x-lx,dy=y-ly,r=Math.min(Math.abs((w/2+4)/(dx||1e-6)),Math.abs((h/2+4)/(dy||1e-6)));const x0=lx+dx*Math.min(r,1),y0=ly+dy*Math.min(r,1),q=P(t,a,.4);
  A(k,()=>{if(r<1){li([[x,y],[mix(x,x0,q),mix(y,y0,q)]],'rgba(255,255,255,.95)',11);li([[x,y],[mix(x,x0,q),mix(y,y0,q)]],c,5);ci(x,y,11+1.5*Math.sin(t*5),c,'#fff',4)}
   at(lx,ly,mix(.7,1,back((t-a-.08)/.5)),()=>{shadow(()=>rr(-w/2,-h/2,w,h,20,'#fff'),26,8);rr(-w/2,-h/2,w,h,20,0,c,4);tx(s,0,sub?-h/2+size*1.08:size*.35,size,C.ink,'center',800);if(sub)tx(sub,0,h/2-size*.42,size*.68,c==='#ffc857'?C.mut:dk(c,.12),'center',700)})})}
/* big plain statement in a card, without a line */
function card(t,a,b,x,y,s,c=C.ink,size=56,bgc='#fff'){const k=P(t,a,.4)*(1-P(t,b,.35));if(k<=0)return;const w=tw(s,size,800)+72,h=size*1.8;A(k,()=>at(x,y,mix(.75,1,back((t-a)/.5)),()=>{shadow(()=>rr(-w/2,-h/2,w,h,h/2.6,bgc),30,10);tx(s,0,size*.35,size,c,'center',800)}))}
const drops='M0 -14C7 -4 10 1 10 6A10 10 0 0 1 -10 6C-10 1 -7 -4 0 -14Z';
/* one line of words, * marks the coloured ones */
function words(s,x,y,size,c,ac,al='center',w=800){g.font=`${w} ${size}px Figtree`;const T=s.split('*').map((q,i)=>[q,i%2,g.measureText(q).width]),n=T.reduce((a,b)=>a+b[2],0);let X=al==='center'?x-n/2:x;T.forEach(([q,o,m])=>{if(q)tx(q,X,y,size,o?ac:c,'left',w);X+=m})}
/* spoken line at the bottom: the words light up with the voice */
function subs(t){for(const S of TL.S)for(let i=0;i<S.L.length;i++){const l=S.L[i],nx=TL.lines[TL.lines.indexOf(l)+1],end=Math.min(l.e+.45,nx?nx.t-.06:1e9);if(t<l.t-.1||t>=end)continue;const k=Math.min(P(t,l.t-.1,.15),1-P(t,end-.12,.12)),size=40;g.font=`600 ${size}px Figtree`;const sp=g.measureText(' ').width,ww=l.w.map(q=>g.measureText(q[0]).width),tot=ww.reduce((a,b)=>a+b,0)+sp*(ww.length-1);
  let rows=[l.w.map((_,j)=>j)];if(tot>1500){let best=null;for(let j=1;j<ww.length;j++){const a=ww.slice(0,j).reduce((a,b)=>a+b,0)+sp*(j-1),q=tot-a-sp,m=Math.max(a,q)-(/[.,?]$/.test(l.w[j-1][0])?160:0);if(!best||m<best[0])best=[m,j]}rows=[rows[0].slice(0,best[1]),rows[0].slice(best[1])]}
  const rw=rows.map(r=>r.reduce((a,j)=>a+ww[j],0)+sp*(r.length-1)),bw=Math.max(...rw)+72,bh=rows.length*52+28,y=H-38-bh;
  A(k,()=>{rr(W/2-bw/2,y,bw,bh,24,'rgba(16,24,48,.86)');rows.forEach((r,n)=>{let x=W/2-rw[n]/2;for(const j of r){const on=P(t,l.w[j][1]-.05,.14);tx(l.w[j][0],x,y+14+n*52+39,size,`rgba(255,255,255,${mix(.5,1,on)})`,'left',600);x+=ww[j]+sp}})})}}

/* fades a whole picture (not its pieces one by one): drawn apart, then laid down at once */
const POOL=[];let DEP=0;
function F(k,f){k=clamp(k);if(k<=.004)return;if(k>=.996)return f();const c=POOL[DEP]=POOL[DEP]||new OffscreenCanvas(W,H),o=c.getContext('2d'),G=g;DEP++;o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,W,H);o.save();o.lineCap=o.lineJoin='round';const m=G.getTransform();o.setTransform(m);g=o;const B=BOX;if(k<.6)BOX=null;f();BOX=B;o.restore();g=G;DEP--;G.save();G.setTransform(1,0,0,1,0,0);G.globalAlpha*=k;G.drawImage(c,0,0);G.restore()}
