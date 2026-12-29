/* shared by every video: background, part cards, chip, quiz, true or false, five things, end card. The video file gives NAMES and PC1 */
let NAMES=[],PC1=[];
const soft=(a,b)=>{g.fillStyle=lg(0,0,W,H,a,b);g.fillRect(0,0,W,H)};
const night=(t,a='#1a2a52',b='#0e1830')=>{soft(a,b);for(let i=0;i<16;i++)ci((i*263+t*14*(1+i%3))%2100-90,(i*181)%1080+18*Math.sin(t*.8+i),20+(i%5)*20,'rgba(255,255,255,.028)')};
function chip(t,n,a){A(P(t,a,.4),()=>{const s=NAMES[n],w=tw(s,32,800)+104;shadow(()=>rr(48,40,w,64,32,'rgba(255,255,255,.95)'),20,6);ci(80,72,25,PC1[n]);tx(String(n),80,84,34,'#fff','center',800);tx(s,120,83,32,C.ink,'left',800)})}
/* a circle of colour opens, then lets the scene appear */
function part(t,S,n){const a=S.t,b=S.L[1].t-.55,N=NAMES.length-1;if(t>b+.75)return;const k=P(t,a-.05,.65),q=P(t,b,.7),R=1150;g.save();g.beginPath();g.arc(960,540,R*k+1,0,7);if(q>0)g.arc(960,540,R*q,0,7);g.clip('evenodd');g.fillStyle=lg(0,0,W,H,PC1[n],dk(PC1[n],.38));g.fillRect(0,0,W,H);
  for(let i=0;i<14;i++){const x=(i*271+t*26*(1+i%3))%2100-90,y=(i*197)%1080;ci(x,y+20*Math.sin(t+i),26+(i%5)*22,'rgba(255,255,255,.055)')}
  A(1-P(t,b-.05,.3),()=>{pop(t,a+.18,960,400,()=>{ci(0,0,120,'rgba(255,255,255,.16)');ci(0,0,96,'#fff');tx(String(n),0,48,132,PC1[n],'center',800)});const y=mix(40,0,P(t,a+.35,.5));A(P(t,a+.35,.4),()=>tx(NAMES[n],960,650+y,92,'#fff','center',800));for(let i=1;i<=N;i++)A(P(t,a+.5,.4),()=>rr(960-N*37+(i-1)*74+8,730,58,12,6,i<=n?'#fff':'rgba(255,255,255,.28)'))});g.restore()}
/* window with a picture in it: f draws in full screen size, cam = what we see */
function pane(x,y,w,h,cam,f,bd='#fff'){shadow(()=>rr(x,y,w,h,34,'#fff'),34,12);g.save();g.beginPath();g.roundRect(x,y,w,h,34);g.clip();g.translate(x+w/2,y+h/2);g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y);f();g.restore();rr(x,y,w,h,34,0,bd,9)}
const count=(t,a,b,x,y,r)=>{const k=clamp((t-a)/(b-a));A(P(t,a,.2)*(1-P(t,b-.15,.2)),()=>{ci(x,y,r,'rgba(255,255,255,.08)','rgba(255,255,255,.2)',12);g.beginPath();g.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*(1-k));fs(0,C.yel,12);tx(String(clamp(Math.ceil((b-a)*(1-k)),1,3)),x,y+r*.36,r,'#fff','center',800)})};
/* title pill at the top */
const tag=(t,a,b,s,s2,c0,y=100)=>{const k=P(t,a,.35)*(1-P(t,b,.3));A(k,()=>at(960,y,mix(.8,1,back((t-a)/.5)),()=>{const w=tw(s,56,800)+(s2?tw(s2,44,700)+34:0)+80;shadow(()=>rr(-w/2,-50,w,100,50,c0));tx(s,-w/2+40,20,56,'#fff','left',800);if(s2)tx(s2,w/2-40,17,44,'rgba(255,255,255,.88)','right',700)}))};
/* question with two answers. O = [[cue time, text, right?, cam, draw],[..]] */
function quiz(t,c,S,q,O){night(t);A(P(t,c.q,.4),()=>{tx('STOP AND THINK',960,110,40,C.yel,'center',800);words(q,960,214,82,'#fff',C.yel)});
 O.forEach(([a,s,ok,cam,f],i)=>{const k=P(t,c.ans-.05,.4);pop(t,a-.2,i?1390:530,560,()=>{A(ok?1:1-.55*k,()=>{pane(-330,-230,660,390,cam,f,k>.5?(ok?'#35c67f':'#e05257'):'#fff');rr(-330,180,660,104,30,k>0?(ok?col('#ffffff','#1b9e5f',k):col('#ffffff','#7a2b3a',k)):'#fff');tx(s,0,248,50,k>.5?'#fff':C.ink,'center',800)});if(k>0)at(300,-210,back((t-c.ans)/.5),()=>(ok?check:cross)(0,0,52))})});count(t,S.L[0].e+.15,c.ans,960,560,66)}
/* true or false. Q = [[sentence, right?, why, cam, draw]] ; cues q1 a1 q2 a2 .. */
function trueFalse(t,c,S,Q,n){night(t);Q.forEach(([s,ok,why,cam,f],i)=>{const a=c['q'+(i+1)],b=c['a'+(i+1)],e=c['q'+(i+2)]??1e9,k=P(t,a-.3,.4)*(1-P(t,e-.35,.3));if(k<=0)return;const l=S.L.find(q=>Math.abs(q.t-a)<.01);A(k,()=>{const dx=mix(80,0,P(t,a-.3,.5)),r=P(t,b-.05,.4);
   for(let j=0;j<Q.length;j++)rr(960-Q.length*46+j*92+8,44,76,14,7,j<i?'#fff':j===i?C.yel:'rgba(255,255,255,.2)');
   g.save();g.translate(dx,0);const y=mix(430,236,r);tx('TRUE OR FALSE?',960,y-100,36,C.yel,'center',800);words(s,960,y,78,'#fff',C.yel);g.restore();count(t,l.e+.1,b,960,650,88);
   if(r>0)F(r,()=>{pane(120,300,860,560,cam,()=>f(t),ok?'#35c67f':'#e05257');at(1440,470,mix(.6,1,back((t-b)/.5)),()=>{rr(-300,-88,600,176,60,ok?C.ok:C.bad);(ok?check:cross)(-190,0,52,'rgba(255,255,255,.25)');tx(ok?'TRUE':'FALSE',56,34,100,'#fff','center',800)});A(P(t,b+.5,.4),()=>{let z=58;while(tw(why.replace(/\*/g,''),z,800)>820)z--;words(why,1440,700,z,'#fff',C.yel)})})})});part(t,S,n)}
/* five things. T = [[text, draw(t in a 910 x 760 window)]] ; cues keep k1 .. k5 */
function five(t,c,T,cc,bg=['#f3effd','#d9cff5']){soft(...bg);const K=T.map((_,i)=>c['k'+(i+1)]);A(1-P(t,K[0]-.5,.4),()=>pop(t,c.keep,960,540,()=>tx('Keep five things',0,40,130,cc,'center',800)));
 const n=K.findLastIndex(a=>t>=a-.25);if(n<0&&t<=K[0]-.5)return;F(P(t,K[0]-.4,.5),()=>{const i=Math.max(0,n),dr=j=>{shadow(()=>rr(940,70,910,760,34,'#fff'),34,12);g.save();g.beginPath();g.roundRect(940,70,910,760,34);g.clip();g.translate(1395,450);T[j][1](t,K[j]);g.restore();rr(940,70,910,760,34,0,'#fff',9)};
   if(i>0&&P(t,K[i]-.25,.45)<1)dr(i-1);F(i?P(t,K[i]-.25,.45):1,()=>dr(i));
   T.forEach(([s],j)=>{const y=70+j*156,on=P(t,K[j]-.25,.3)*(1-P(t,(K[j+1]??1e9)-.25,.3)),k=P(t,K[j]-.25,.4);A(k,()=>{const dx=mix(-50,0,k);shadow(()=>rr(60+dx,y,830,136,34,col('#ffffff',cc,on)),20,6);ci(128+dx,y+68,38,col(cc,C.yel,on));tx(String(j+1),128+dx,y+84,46,col('#ffffff',C.ink,on),'center',800);let z=46;while(tw(s,z,800)>680)z--;tx(s,192+dx,y+68+z*.35,z,col(C.ink,'#ffffff',on),'left',800)})})})}
function endCard(t,a,sub,f){A(P(t,a,1),()=>{night(t,'#2b2160','#101d38');at(1420,540,1,()=>{ci(0,0,330,'rgba(255,255,255,.06)');f(t)});A(P(t,a+.6,.6),()=>{g.fillStyle=C.yel;g.fillRect(150,400,120,10);tx('EFM 2 Révision',150,520,96,'#fff','left',800);tx(sub,150,594,46,'#b9b2dd','left',700)})})}
const SC={};let CU={},OFF=null;
function start(T){TL=T;T.lines=T.S.flatMap(s=>s.L);T.S.forEach(s=>CU[s.id]=s.c)}
function frame(ctx,t){const S=TL.S;let i=S.findLastIndex(s=>s.t<=t);if(i<0)i=0;const k=i?P(t,S[i].t,.5):1;const draw=(j,q)=>{g=q;g.save();g.lineCap=g.lineJoin='round';SC[S[j].id](t,S[j].c,S[j]);g.restore()};
  if(k<1)draw(i-1,ctx);g=ctx;F(k,()=>draw(i,g));
  g=ctx;g.save();g.lineCap=g.lineJoin='round';subs(t);g.restore()}
