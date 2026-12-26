/* the ear cut from the front (right ear: outside on the left, inner ear on the right). World 1920 x 1080 */
const EAR={
 bone:'M438 -1500V256C560 236 760 268 900 282C1010 292 1110 296 1190 290C1250 268 1300 208 1385 214C1470 222 1500 290 1580 330C1700 380 1820 400 1960 420V860C1800 850 1640 880 1500 900C1380 912 1260 906 1190 880C1170 800 1110 756 1060 756C1000 756 960 800 945 880C900 905 820 880 760 830C710 780 690 700 640 664L470 640L372 600L356 430C372 200 372 -200 366 -1500Z',
 cav:'M893 452C876 436 858 398 866 356C876 316 920 300 976 300C1050 298 1130 304 1160 332C1176 350 1178 362 1168 374C1146 384 1146 414 1166 426C1154 440 1154 470 1168 484L1168 502L1168 558C1150 566 1126 584 1124 608C1122 634 1144 650 1168 656L1168 694C1160 722 1110 738 1050 738C990 738 950 716 944 690L942 652C966 600 966 520 893 452Z',
 cavS:'M893 452C876 436 858 398 866 356C876 316 920 300 976 300C1050 298 1130 304 1160 332C1176 350 1178 362 1168 374C1146 384 1146 414 1166 426C1154 440 1154 470 1168 484L1168 502M1168 558C1150 566 1126 584 1124 608C1122 634 1144 650 1168 656M1168 694C1160 722 1110 738 1050 738C990 738 950 716 944 690L942 652',
 canal:'M300 430C400 470 520 500 640 486C740 474 820 450 893 452C966 520 966 600 942 652C840 652 740 640 640 632C520 626 420 640 320 620Z',
 mal:'M935 352C950 334 990 340 998 368C1003 392 985 412 966 420C950 428 944 444 942 462C946 500 958 540 966 566C970 582 952 588 946 574C934 540 922 506 916 484L900 476C894 468 902 460 912 462C918 452 920 440 922 424C922 396 922 372 935 352Z',
 inc:'M1004 356C1024 340 1054 346 1064 362C1082 366 1106 360 1120 366C1126 377 1106 387 1084 390C1066 394 1060 406 1058 422C1056 452 1064 484 1074 508C1078 517 1086 520 1093 521C1100 529 1095 541 1084 539C1064 537 1054 520 1049 500C1040 470 1034 440 1026 422C1012 416 1003 402 1002 388Z',
 vest:'M1176 478C1210 440 1270 440 1296 480C1310 520 1306 570 1290 600C1262 632 1200 630 1176 600Z'};
const PIV=[950,392];
const speck=(()=>{const r=rng(7),a=[];for(let i=0;i<900;i++)a.push([400+r()*1560,190+r()*730,2+r()*5,1.5+r()*3,r()*3,r()]);return a})();
function boneTex(){g.save();for(const[x,y,a,b,q,k]of speck){g.globalAlpha=.16+.2*k;el(x,y,a,b,k>.5?'#c9a56a':'#d9bb86',0,0,q)}g.restore()}
/* spiral of the snail, base (left, near the vestibule) -> top */
const COC=(()=>{const a=[];for(let i=0;i<=150;i++){const u=i/150,th=Math.PI*1.03-u*TAU*2.45,r=mix(128,16,Math.pow(u,.8));a.push([1372+r*1.02*Math.cos(th),668-r*Math.sin(th)*-.94,mix(62,26,Math.pow(u,.7))])}return[[1196,592,58],[1212,628,60],...a]})();
function tube(pts,c,extra=0){for(let i=1;i<pts.length;i++)li([pts[i-1],pts[i]],c,pts[i][2]+extra)}
function cochlea(o={}){const n=COC.length,part=(a,b)=>{const p=COC.slice(a,b);tube(p,C.fluD,12);tube(p,o.c||C.flu);g.save();g.globalAlpha*=.4;li(p.map(q=>[q[0]-q[2]*.12,q[1]-q[2]*.2]),'#fff',8);g.restore()};
  part(0,64);part(62,126);part(124,n);
  if(o.w!==undefined&&o.w>=0){for(let q=0;q<3;q++){const u=o.w-q*.22;if(u<=0||u>=1)continue;const p=COC[Math.floor(u*(n-1))];A(Math.sin(u*Math.PI),()=>glow(p[0],p[1],p[2]*1.05,'#fff6c9',.95))}}}
function canals(o={}){const ring=(x,y,a,b,r,w=30)=>{el(x,y,a,b,0,C.fluD,w+10,r);el(x,y,a,b,0,C.flu,w,r);g.save();g.globalAlpha*=.4;el(x-2,y-4,a,b,0,'#fff',w*.22,r);g.restore()};
  ring(1462,410,40,84,.3);ring(1372,344,84,92,-.08);ring(1246,412,92,26,.06,26)}
/* membrane: d = how far the middle is pushed to the inside (px), out < 0 */
const drumPts=d=>{const a=[];for(let i=0;i<=24;i++){const u=i/24,b=Math.sin(Math.PI*u),um=Math.exp(-Math.pow((u-.6)/.26,2));a.push([mix(893,942,u)+12*b+um*(20+d)+b*d*.25,mix(452,652,u)])}return a};
function drum(d=0,o={}){const p=drumPts(d);g.save();const s=p.map(q=>[q[0]-13*Math.sin(Math.PI*(q[1]-452)/200),q[1]]);g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));s.reverse().forEach(q=>g.lineTo(...q));g.closePath();fs(lg(880,0,960,0,'#fff','#c9bfe6'));g.restore();
  li(p,'#6f6496',12);li(p,o.c||'#d9d0f2',7);li(p.slice(0,4),'#6f6496',10);li(p.slice(0,4),'#ff9f97',6)}
const boneFill=()=>lg(900,340,1100,560,'#fffaf0','#efdcb4','#dcbf88');
function bones(th=0,dx=0,o={}){ // th = rotation of the two big bones, dx = push of the stapes
  const R=(d,hl)=>{g.save();g.translate(...PIV);g.rotate(th);g.translate(-PIV[0],-PIV[1]);if(hl)A(hl,()=>shadow(()=>pa(d,'#ffd54a','#ffd54a',16),34,0,'rgba(255,190,30,1)'));pa(d,boneFill(),C.boneL,4.5);g.save();g.clip(p2(d));g.globalAlpha*=.5;g.translate(-5,-6);pa(d,0,'#fff',6);g.restore();g.restore()};
  if(o.i!==0)A(o.i??1,()=>R(EAR.inc,o.hi));if(o.m!==0)A(o.m??1,()=>R(EAR.mal,o.hm));if(o.s!==0)A(o.s??1,()=>stapes(dx,o.hs))}
function stapes(dx=0,hl=0,tilt=0){g.save();g.translate(dx,0);g.translate(1163,530);g.rotate(tilt);g.translate(-1163,-530);const c='M1106 526C1122 500 1146 504 1160 506M1106 534C1122 560 1146 556 1160 554';if(hl)A(hl,()=>shadow(()=>{pa(c,0,'#ffd54a',20);rr(1154,494,16,72,7,'#ffd54a')},34,0,'rgba(255,190,30,1)'));
  pa(c,0,C.boneL,15);pa(c,0,'#fbf0d8',8);rr(1155,498,13,64,6,'#fbf0d8',C.boneL,4);ci(1104,530,11,'#fbf0d8',C.boneL,4);g.restore()}
/* the whole picture. o: d push of the membrane, th, dx, wave (0..1 in the snail), tube, dim, press */
/* folds of the brain: winding ribbons */
function folds(seed,x0,x1,y0,y1,step,w){const r=rng(seed),o=[];for(let y=y0;y<y1;y+=step){let d='',X=x0+r()*40,i=0;d=`M${X} ${y}`;while(X<x1){const l=w*(1.1+r()*.9),h=step*(.42+.3*r())*(i++%2?1:-1);d+=`C${X+l*.1} ${y+h} ${X+l*.9} ${y+h} ${X+l} ${y+(r()-.5)*step*.25}`;X+=l}o.push(new Path2D(d))}return o}
const GY=folds(5,380,2500,-900,470,74,104);
const brainFill=(P,w)=>{for(const p of P){g.strokeStyle='#cc7478';g.lineWidth=w+9;g.stroke(p);g.strokeStyle='#f7c1bd';g.lineWidth=w-1;g.stroke(p);g.save();g.translate(0,-w*.17);g.globalAlpha*=.55;g.strokeStyle='#ffe0dc';g.lineWidth=w*.2;g.stroke(p);g.restore()}};
function earWorld(t,o={}){const th=o.th||0,dx=o.dx||0,d=o.d||0;
  g.fillStyle=lg(0,0,0,H,'#cfe9f7','#eaf6fc');g.fillRect(-2200,-1500,6300,4200);
  // soft tissues
  pa('M300 -1500C330 -300 330 60 318 240C300 330 300 420 300 520C300 640 320 760 372 900C430 1040 470 1500 480 2700H4200V-1500Z',lg(300,0,900,0,'#f3c3a0','#efae93','#e99f8c'));
  pa('M300 -1500C330 -300 330 60 318 240C300 330 300 420 300 520C300 640 320 760 372 900C430 1040 470 1500 480 2700',0,C.skinD,9);
  // brain
  g.save();g.beginPath();g.moveTo(420,250);g.bezierCurveTo(560,224,760,256,900,270);g.bezierCurveTo(1010,280,1110,284,1190,278);g.bezierCurveTo(1250,256,1300,196,1385,202);g.bezierCurveTo(1470,210,1500,278,1580,318);g.bezierCurveTo(1700,368,1820,388,2300,430);g.lineTo(4200,430);g.lineTo(4200,-1500);g.lineTo(420,-1500);g.closePath();fs(lg(0,-100,0,320,'#f7c4c0','#eb9c9c'));g.clip();
  brainFill(GY,56);g.restore();
  // meninges
  for(const[c,w,o2]of[['#7fa7d9',5,-9],['#d98ad0',4,-3]]){g.save();g.translate(0,o2);pa('M420 256C560 230 760 262 900 276C1010 286 1110 290 1190 284C1250 262 1300 202 1385 208C1470 216 1500 284 1580 324C1700 374 1820 394 2300 436',0,c,w);g.restore()}
  // bone
  pa(EAR.bone,lg(0,250,0,900,'#fbf0da','#f0dcb6'),C.boneL,6);g.save();g.clip(p2(EAR.bone));boneTex();g.restore();
  // vein under the floor
  if(!o.noVein){pa('M985 1200C985 1010 975 930 988 860C1000 792 1034 772 1064 772C1104 772 1132 800 1140 860C1148 930 1140 1010 1146 1200Z',lg(985,0,1146,0,'#86b2ee','#4a7fd0','#3a68b4'),C.veinD,6)}
  {
   pa('M1420 610C1500 560 1640 540 1960 520V650C1700 650 1560 660 1440 690Z','#d8b98a',C.boneL,4);
   for(let i=0;i<5;i++)pa(`M${1380+i*4} ${628+i*13}C1500 ${574+i*17} 1640 ${556+i*17} 1960 ${538+i*20}`,0,i%2?C.nerD:C.ner,13);
   canals();pa(EAR.vest,C.flu,C.fluD,6);cochlea({w:o.wave});g.save();g.clip(p2(EAR.vest));if(o.vw>0)for(let i=0;i<3;i++){const k=((t*.9+i/3)%1);A((1-k)*o.vw,()=>ci(1168,530,20+k*130,0,'#fff',7))}g.restore();if(o.dim)A(o.dim*.72,()=>{g.save();g.clip(p2(EAR.bone));g.fillStyle='#f6e8c9';g.fillRect(1090,180,1300,740);g.restore()})}
  // canal and its skin
  pa(EAR.canal,lg(300,0,950,0,'#f9dcc4','#d79a7c','#b87460'),0);pa('M300 430C400 470 520 500 640 486C740 474 820 450 893 452',0,C.skinD,9);pa('M942 652C840 652 740 640 640 632C520 626 420 640 320 620',0,C.skinD,9);
  for(let i=0;i<9;i++){const x=430+i*26;li([[x,482+i*1.4+(i<5?0:2)],[x+10,506+i]],'#8a5637',3);if(i%2)li([[x+6,628],[x+14,606]],'#8a5637',3)}
  pinna();
  // cavity
  pa(EAR.cav,lg(870,300,1170,740,'#f4fbff','#d5ecfa','#bfe0f4'),0);
  if(o.zone)o.zone();
  pa(EAR.cavS,0,C.mucD,11);pa(EAR.cavS,0,C.muc,6);
  // facial nerve in its canal, round window
  ci(1186,455,19,'#e8c98f',C.boneL,4);ci(1186,455,12,C.ner,C.nerD,3);
  if(!o.noOval){li([[1168,500],[1168,560]],'#8a78d8',8)}
  {const b=(o.rw||0);pa(`M1168 660Q${1160-b} 676 1168 692`,0,'#6f6496',10);pa(`M1168 660Q${1160-b} 676 1168 692`,0,'#d9d0f2',5)}
  if(o.behind)o.behind();
  A(o.tube||0,()=>earTube(o.open||0));
  drum(d,o);bones(th,dx,o);if(o.over)o.over()}
function pinna(){pa('M322 236C250 150 128 176 104 290C84 392 128 480 158 560C184 640 178 740 236 776C292 800 336 740 350 660L330 610C300 600 288 560 300 520C290 470 296 440 316 420Z',lg(90,0,360,0,'#f9d0ad','#f0b58e','#dd9873'),C.skinD,8);
  pa('M306 268C250 214 170 226 156 304C146 380 190 450 204 530C214 590 214 640 232 668',0,C.skinD,8);pa('M300 330C264 296 220 312 218 362C218 410 246 440 252 490C258 540 250 590 268 624',0,'#c98860',7);
  pa('M316 424C288 428 262 470 270 530C278 590 300 622 330 616C318 560 318 480 316 424Z','#b87460',0)}
/* the tube, drawn in front of the cut (it leaves the front wall) */
const TB=[[1086,672],[1150,742],[1240,812],[1350,884],[1470,960],[1600,1048],[1700,1130]];
function earTube(open){const top=[],bot=[],n=40;for(let i=0;i<=n;i++){const u=i/n*(TB.length-1),j=Math.min(TB.length-2,Math.floor(u)),f=u-j,x=mix(TB[j][0],TB[j+1][0],f),y=mix(TB[j][1],TB[j+1][1],f),a=Math.atan2(TB[j+1][1]-TB[j][1],TB[j+1][0]-TB[j][0]),k=i/n,w=(k<.34?mix(20,13,k/.34):mix(13,30,(k-.34)/.66)),lum=k<.3?w:mix(w,w*mix(.12,1.15,open),clamp((k-.3)/.12));top.push([x+Math.sin(a)*w,y-Math.cos(a)*w,lum/w]);bot.push([x-Math.sin(a)*w,y+Math.cos(a)*w])}
  const seg=(a,b,out,c,l)=>{const T=top.slice(a,b),B=bot.slice(a,b);g.beginPath();const off=(p,q,m)=>{const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,L=Math.hypot(p[0]-q[0],p[1]-q[1]);return[p[0]+(p[0]-q[0])/L*m,p[1]+(p[1]-q[1])/L*m]};T.forEach((p,i)=>{const q=off(p,B[i],out);i?g.lineTo(...q):g.moveTo(...q)});for(let i=B.length-1;i>=0;i--)g.lineTo(...off(B[i],T[i],out));g.closePath();fs(c,l,5)};
  seg(0,15,13,C.bone,C.boneL);seg(14,41,13,'#9fd0ee','#4f8fb8');
  g.beginPath();top.forEach((p,i)=>{const q=bot[i],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;const x=mix(mx,p[0],p[2]),y=mix(my,p[1],p[2]);i?g.lineTo(x,y):g.moveTo(x,y)});for(let i=n;i>=0;i--){const p=top[i],q=bot[i],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;g.lineTo(mix(mx,q[0],p[2]),mix(my,q[1],p[2]))}g.closePath();fs('#eef8fd',C.mucD,5);
  el(1086,672,27,20,'#eef8fd',C.mucD,6,.8)}
