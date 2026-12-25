/* drawings made for one chapter: DR.name=(S,t)=>{} ; cues = lines whose action is a number */
const DR_T=(S,n)=>{for(const l of S.L)if(l.a.some(a=>a[0]===String(n)))return l.t;return 1e9};
DR.wall=(S,t)=>{const c=n=>DR_T(S,n),cx=400,cy=372,f=(n)=>P(t,c(n),.5);
  A(f(1),()=>{el(cx,cy,190,212,'#c9b8ea','#5b4bb3',6);
    A(f(2),()=>{g.save();g.beginPath();g.rect(0,0,W,cy);g.clip();el(cx,cy,190,212,'#8ec5e8','#1278ac',6);g.restore()});A(f(3),()=>{g.save();g.beginPath();g.rect(0,cy,W,400);g.clip();el(cx,cy,190,212,'#f0a3a0','#b3372f',6);g.restore()});
    el(cx,cy,26,130,'#fff','#5b4bb3',5);li([[cx-190,cy],[cx-26,cy]],'#fff',5,[12,12]);li([[cx+26,cy],[cx+190,cy]],'#fff',5,[12,12]);tx('back',cx,cy-222,26,C.mut);tx('front',cx,cy+240,26,C.mut)});
  A(f(2),()=>{arrow(720,cy-110,612,cy-110,C.waterD,8);tx('Alar plate',745,cy-118,42,C.waterD,'left',800);tx('SENSORY',745,cy-72,34,C.ink,'left',800)});
  A(f(3),()=>{arrow(720,cy+110,612,cy+110,'#b3372f',8);tx('Basal plate',745,cy+102,42,'#b3372f','left',800);tx('MOTOR',745,cy+148,34,C.ink,'left',800)});
  pop(t,c(4),1090,cy,()=>{rr(-125,-62,250,124,22,AC);tx('for the',0,-8,30,'#fff');tx('whole year',0,34,36,'#fff','center',800)})};
DR.vesicles=(S,t)=>{const c=n=>DR_T(S,n),col=['#e98b6d','#f2b441','#5fae7b'],k=P(t,c(2),1.6),y=290,on=n=>t>=c(n);
  // tube, front on the left
  const three=[[230,95],[560,72],[880,100]],five=[[150,82],[370,62],[590,58],[800,66],[1010,62]],from=[0,0,1,2,2];
  A(P(t,c(1)-.4,.4),()=>{const d=`M60 ${y}H1220`;li([[120,y],[1235,y]],'#6b5aa8',54);li([[120,y],[1235,y]],'#d9cff2',44);
    from.forEach((f,i)=>{const x=mix(three[f][0],five[i][0],k),r=mix(three[f][1],five[i][1],k),w=mix(three[f][1],five[i][0]&&five[i][1]*1.12,k);if(k<=0&&(i===1||i===4))return;el(x,y,w,r,col[f],lerpC(col[f],'#3a2c22',.45),5)});
    const h=P(t,c(8),.6);A(h,()=>{li([[120,y],[1235,y]],C.water,14);from.forEach((f,i)=>{const r=[44,20,9,28,18][i];el(five[i][0],y,r*1.15,r,C.water,C.waterD,3)})});
    A(1-P(t,c(2),.3),()=>tx('front',62,y+10,26,C.mut));tx('spinal cord',1160,y+66,26,C.mut)});
  A(1-P(t,c(2),.4),()=>['Forebrain','Midbrain','Hindbrain'].forEach((s,i)=>A(P(t,c(1)+2.1+i*.75,.3),()=>{tx(s,three[i][0],y-122,36,C.ink,'center',800);tx(['prosencephalon','mesencephalon','rhombencephalon'][i],three[i][0],y+145,28,C.mut)})));
  const N=[['Telencephalon','hemispheres'],['Diencephalon','thalamus,','hypothalamus'],['Mesencephalon','midbrain'],['Metencephalon','pons,','cerebellum'],['Myelencephalon','medulla']],V=['lateral ventricles','3rd ventricle','aqueduct','4th ventricle',''];
  N.forEach((n,i)=>A(P(t,c(3+i),.35),()=>{const x=five[i][0]+(i===0?22:0);tx(n[0],x,y+128,25,lerpC(col[from[i]],'#3a2c22',.55),'center',800);tx(n[1],x,y+166,30,C.ink,'center',800);if(n[2])tx(n[2],x,y+200,30,C.ink,'center',800)}));
  A(P(t,c(8)+.4,.4),()=>V.forEach((v,i)=>{const x=i===3?905:five[i][0]+(i===0?22:0);if(v){const w=v.split(' ');tx(w[0],x,y-122,27,C.waterD,'center',800);if(w[1])tx(w.slice(1).join(' '),x,y-92,27,C.waterD,'center',800)}}))};
DR.tower=(S,t)=>{const c=n=>DR_T(S,n),F=[[250,150,108,'#f2b441','Midbrain','smallest'],[250,276,170,'#e98b6d','Pons','largest'],[250,464,140,'#5fae7b','Medulla','']],W0=[190,300,170],X=430;
  // floors: front of the tower is on the left, the cerebellum behind on the right
  F.forEach(([x,y,h,col,n,s],i)=>A(P(t,c(2+i)-(i?0:0),.4),()=>{const w=W0[i],on=t>=c(2+i)&&t<(c(3+i)>1e8?t+1:c(3+i));rr(X-w/2,y-20,w,h-8,26,col,lerpC(col,'#3a2c22',.45),on?8:4);tx(n,X,y-20+(h-8)/2+12,36,'#fff','center',800);if(s)A(P(t,c(2+i)+1,.3),()=>tx(s,X-w/2-24,y-20+(h-8)/2+10,30,C.mut,'right',700))}));
  A(1-P(t,c(2),.3),()=>A(P(t,c(1)+.6,.4),()=>[0,1,2].forEach(i=>rr(X-W0[i]/2,F[i][1]-20,W0[i],F[i][2]-8,26,'#fff','#b9c3d6',4))));
  A(P(t,c(5),.5),()=>{el(1010,345,170,190,'#d9b8d6','#7d4f7a',5);for(let i=-3;i<4;i++)li([[1010-150*Math.sqrt(1-(i/4.2)**2),345+i*44],[1010+150*Math.sqrt(1-(i/4.2)**2),345+i*44]],'rgba(125,79,122,.35)',3);rr(900,316,220,58,14,'#fff');tx('Cerebellum',1010,356,34,'#7d4f7a','center',800);
    [[525,176,880,255,16],[580,350,842,345,34],[515,524,880,435,20]].forEach(([a,b,d,e,w])=>{li([[a,b],[d,e]],'#7d4f7a',w+8);li([[a,b],[d,e]],'#ecd9ea',w)})});
  A(P(t,c(6),.3),()=>[['superior',690,160],['middle',705,392],['inferior',690,535]].forEach(([s,x,y],i)=>A(P(t,c(6)+i*.55,.3),()=>tx(s,x,y,32,AC,'center',800))));
  A(P(t,c(1)+.6,.4),()=>{tx('in front',150,600,24,C.mut);tx('behind',1010,600,24,C.mut)})};
/* N6: the bones grow more than the cord. Lower spine from T12 to the coccyx, the end of the cord climbs S1 -> L3 -> L1/L2 */
DR.race=(S,t)=>{const c=n=>DR_T(S,n),f=(n,d=.5)=>P(t,c(n),d),L=['T12','L1','L2','L3','L4','L5','S1','S2'],X=430,y0=112,h=56,mid=i=>y0+i*(h+4)+h/2;
  A(P(t,S.t+.1,.4),()=>{L.forEach((n,i)=>{const y=y0+i*(h+4),s=i>5;rr(X-150,y,78,h,14,s?'#e6d3b0':'#f3e6cc','#b59a68',4);tx(n,X-178,y+h/2+11,30,C.ink,'right',800);rr(X+86,y+8,64,h-16,12,s?'#e6d3b0':'#f3e6cc','#b59a68',4)});
    rr(X-64,y0-6,142,8*(h+4)+4,20,'#dff0f8','#7db4d6',4)});
  const end=mix(mix(mid(6),mid(3),P(t,c(4)-.1,1.3)),y0+2*(h+4)-2,P(t,c(5)-.1,1.3)),cy=X+7,on=P(t,c(1)-.1,.5);
  A(on,()=>{for(let i=0;i<7;i++){const k=(i-3)/3,k6=P(t,c(6),.6);li([[cy+k*14,end-30],[cy+k*34,mix(end+20,y0+8*(h+4)-12,mix(.55,1,clamp((mid(6)-end)/200)))]],lerpC('#e9cf8a','#e08a1e',k6),6)}
    g.beginPath();g.moveTo(cy-27,y0-2);g.lineTo(cy-27,end-46);g.quadraticCurveTo(cy-22,end-14,cy,end);g.quadraticCurveTo(cy+22,end-14,cy+27,end-46);g.lineTo(cy+27,y0-2);g.closePath();fs('#f2b441','#a86a00',5)});
  A(f(1)*(1-P(t,c(3)-.2,.3)),()=>{tx('cord = motorway',650,240,36,'#a86a00','left',800);tx('canal = tunnel',650,290,36,C.waterD,'left',800)});
  A(f(2)*(1-P(t,c(3)-.2,.3)),()=>{tx('the bones grow more',650,380,34,C.ink,'left',800);tx('than the cord',650,422,34,C.ink,'left',800)});
  [[3,6,'S1','fetus of 6 months'],[4,3,'L3','birth'],[5,1.5,'L1/L2','adult']].forEach(([n,i,a,b],q)=>{const nx=q<2?P(t,c(n+1)-.1,.4):0;A(f(n)*(q===0?1-P(t,c(6)-.3,.4):q===1?1-P(t,c(7)-.3,.4):1),()=>{const y=[430,300,170][q],k=1-.45*nx,yy=[mid(6),mid(3),y0+2*(h+4)-2][q];g.save();g.globalAlpha*=k;g.setLineDash([12,10]);li([[cy+30,yy],[640,yy]],q===2?C.bad:C.mut,4);g.restore();g.save();g.globalAlpha*=k;tx(a,656,yy+14,46,q===2?C.bad:C.ink,'left',800);tx(b,656+(q===2?150:72),yy+12,32,C.mut,'left',700);g.restore()})});
  A(f(6),()=>{tx('cauda equina',900,mid(5)+4,38,'#b4600a','left',800);tx('only roots',900,mid(5)+42,28,C.mut,'left',700);arrow(886,mid(5)-8,cy+52,mid(5)-8,'#e08a1e',7)});
  A(f(7),()=>{const k=P(t,c(7),.9),y=mid(4)-30,x=mix(760,cy+34,k);li([[x+230,y],[x,y]],'#5a6b7b',9);rr(x+170,y-15,76,30,8,'#cfe3ef','#5a6b7b',4);tx('needle: below L3',x+262,y+12,36,C.ok,'left',800)})};
/* N10: raise the eyebrows. Left card = lesion in the brain (forehead moves on both sides), right card = lesion of the nerve (half of the face is dead). The sick side is on the right of the picture */
DR.faces=(S,t)=>{const c=n=>DR_T(S,n),up=Math.max(0,Math.sin((t-c(1)-1)*2.4))*P(t,c(1)+.6,.5);
  const face=(x,nerve,on)=>at(x,330,1,()=>{const sick=nerve,sk='#7a5230';
    el(-118,8,16,26,C.skin,C.skinL,4);el(118,8,16,26,C.skin,C.skinL,4);el(0,0,116,142,C.skin,C.skinL,5);
    pa('M-112 -46C-110 -150 110 -150 112 -46C80 -112 -70 -116 -112 -46Z','#4a3527');
    for(const m of[-1,1]){const u=m>0&&sick?0:up,by=-34-18*u;pa(`M${m*22} ${by}Q${m*48} ${by-16} ${m*76} ${by+2}`,0,'#4a3527',8);
      A(u,()=>{for(const q of[0,1])pa(`M${m*14} ${-72-q*13}Q${m*40} ${-80-q*13} ${m*66} ${-70-q*13}`,0,sk,3.5)});
      const wide=m>0&&sick;el(m*48,-4,20,wide?15:11,'#fff','#4a3527',3.5);ci(m*48,-3,7,'#2c1b10')}
    pa('M-4 4C-14 34 -14 42 4 44',0,C.skinL,5);pa('M-52 72Q-20 88 6 82Q36 82 54 104',0,'#a3423f',8)});
  [[340,0,'STROKE','the lesion is in the brain','the forehead moves',C.waterD],[940,1,'SICK NERVE','the lesion is in the nerve','the forehead is dead',C.bad]].forEach(([x,n,ti,s1,s2,col])=>{const f=c(n?3:2),dim=n?t>=c(2)&&t<c(3):t>=c(3);
    A(P(t,S.t+.1,.4),()=>{rr(x-270,112,540,500,24,'#fff',t>=f?col:'#d3dbe8',t>=f?5:3);face(x,n);
      A(1-P(t,c(2)-.2,.3),()=>tx(n?'patient 2':'patient 1',x,560,34,C.mut));
      A(P(t,f+.3,.4),()=>tx(s2,x,528,34,C.ink,'center',800));const w=n?f+3:f+5;A(P(t,w,.4),()=>{tx(ti+': '+(n?'facial nerve':'the brain'),x,578,34,col,'center',800)})});
  })};
/* N10: dopamine and acetylcholine on a scale */
DR.scale=(S,t)=>{const c=n=>DR_T(S,n),k=P(t,c(2)+1.2,1.6),a=.24*k+Math.sin(t*2.2)*.012,X=440,Y=230,R=250;
  A(P(t,S.t+.1,.4),()=>{li([[X,Y],[X,540]],'#7a8794',16);rr(X-110,535,220,24,12,'#7a8794');
    const pan=(m,n,col,r)=>{const x=X+m*Math.cos(a)*R,y=Y+m*Math.sin(a)*R;li([[x,y],[x-70,y+130]],'#9aa6b2',4);li([[x,y],[x+70,y+130]],'#9aa6b2',4);pa(`M${x-92} ${y+130}H${x+92}C${x+70} ${y+172} ${x-70} ${y+172} ${x-92} ${y+130}Z`,'#c9d2da','#7a8794',4);
      for(let i=0;i<9;i++){const row=i<4?0:i<7?1:2,cx=[-51,-17,17,51,-34,0,34,-17,17][i],vis=m<0&&i>2?1-P(t,c(2)+1.2+(8-i)*.18,.4):1;A(vis,()=>ci(x+cx,y+113-row*31,16,col,lerpC(col,'#1d2b36',.4),3))}
      A(P(t,c(1)+(m<0?2:2.9),.4),()=>tx(n,x,y+212,32,lerpC(col,'#1d2b36',.35),'center',800))};
    pan(-1,'dopamine','#5b8def');pan(1,'acetylcholine','#f0a03c');li([[X-Math.cos(a)*R,Y-Math.sin(a)*R],[X+Math.cos(a)*R,Y+Math.sin(a)*R]],'#5a6875',14);ci(X,Y,17,'#5a6875')});
  A(P(t,c(2)+1,.4),()=>{rr(820,150,400,96,18,'#fff','#d3dbe8',3);tx('substantia nigra dies',1020,192,30,C.ink,'center',800);tx('dopamine goes down',1020,228,28,C.bad,'center',800)});
  ['stiff','slow','trembles'].forEach((s,i)=>pop(t,c(3)+.75+i*.62,1020,310+i*88,()=>{const z=i===2?Math.sin(t*28)*3:0;rr(-150+z,-34,300,68,34,AC);tx(s,z,13,36,'#fff','center',800)}))};
/* N11: Brown-Sequard. Front view: the right side of the patient is on the left of the picture */
DR.half=(S,t)=>{const c=n=>DR_T(S,n),f=(n,d=.5)=>P(t,c(n),d);A(P(t,S.t+.1,.4),()=>{body(300,118,1,()=>{
    const leg=(m,col,k)=>A(k,()=>li([[m*28,280],[m*31,360],[m*31,452]],col,40));leg(-1,'#e58b86',f(2));leg(1,'#8ec5e8',P(t,c(4)+3.4,.5));
    rr(-15,96,30,176,14,'#fff6da','#a86a00',4);li([[0,98],[0,270]],'#d9b45c',3);
    A(f(1),()=>{const k=P(t,c(1)+.2,.6);li([[-44,180],[mix(-44,-1,k),180]],C.bad,10);at(-44,180,1,()=>{pa('M0 -9L-64 -13C-70 -6 -70 6 -64 13L0 9Z','#5a6b7b','#2c3944',3)})})});
    tx('RIGHT',192,470,30,'#b3372f','center',800);tx('LEFT',404,470,30,C.waterD,'center',800)});
  [[2,'Touch','lost on the RIGHT','it climbs on the same side','#b3372f',0],[3,'Movement','lost on the RIGHT','it crossed before, in the medulla','#b3372f',2.2],[4,'Pain','lost on the LEFT','it crossed at the door','#1278ac',3.4]].forEach(([n,a,b,s,col,d],i)=>A(f(n,.4),()=>{const y=128+i*132;rr(520,y,700,114,20,'#fff','#d3dbe8',3);g.fillStyle=col;g.beginPath();g.roundRect(520,y,10,114,[20,0,0,20]);g.fill();tx(a,556,y+50,40,C.ink,'left',800);tx(s,556,y+90,28,C.mut,'left',600);A(P(t,c(n)+(d||1.7),.35),()=>tx(b,1196,y+50,32,col,'right',800))}));
  A(f(5),()=>{rr(520,532,700,72,20,AC);tx('Brown-Séquard syndrome',870,580,38,'#fff','center',800)})};
/* N12: what each eye sees after a cut. Fields as the patient sees them: left eye on the left */
DR.fields=(S,t)=>{const c=n=>DR_T(S,n),fld=(x,y,r,lost)=>{ci(x,y,r,'#fff',C.ink,4);if(lost){g.save();g.beginPath();g.arc(x,y,r-2,0,7);g.clip();g.fillStyle='#1b2430';if(lost==='all')g.fillRect(x-r,y-r,2*r,2*r);else if(lost==='L')g.fillRect(x-r,y-r,r,2*r);else g.fillRect(x,y-r,r,2*r);g.restore()}li([[x,y-r],[x,y+r]],'#9aa6b2',2)};
  // small map of the cable on the left: two eyes, chiasm, tracts
  const at1=[t>=c(1)&&t<c(2),t>=c(2)&&t<c(3),t>=c(3)];
  A(P(t,S.t+.1,.4),()=>{rr(60,112,330,500,22,'#fff','#d3dbe8',3);const e1=[145,190],e2=[305,190],k=[225,345],g1=[150,470],g2=[300,470];
    for(const[e,o]of[[e1,g1],[e2,g2]]){li([e,k],'#d9a520',15);li([k,o],'#d9a520',15)}
    ci(...e1,34,'#fff',C.ink,4);ci(...e2,34,'#fff',C.ink,4);ci(e1[0],e1[1]-18,9,C.ink);ci(e2[0],e2[1]-18,9,C.ink);ci(...k,19,'#d9a520');
    tx('left eye',145,146,24,C.mut);tx('right eye',305,146,24,C.mut);tx('chiasm',136,352,24,C.mut);tx('left',150,512,24,C.mut);tx('right',300,512,24,C.mut);tx('seen from above',225,580,24,C.mut,'center',600);
    A(P(t,c(1)+.2,.3)*(1-P(t,c(2)-.1,.3)),()=>cross(268,264,24));A(P(t,c(2)+.6,.4)*(1-P(t,c(3)-.1,.3)),()=>{ci(225,372,24,'#e58b86',C.bad,4)});A(P(t,c(3)+.3,.3),()=>cross(266,410,24))});
  [[1,'Optic nerve','one blind eye',0,'all',1.4],[2,'Chiasm','bitemporal hemianopia','L','R',2.9],[3,'Behind the chiasm, right','homonymous hemianopia','L','L',2.3]].forEach(([n,a,b,l,r,d],i)=>A(P(t,c(n),.4),()=>{const y=112+i*170;rr(420,y,800,156,20,'#fff',at1[i]?AC:'#d3dbe8',at1[i]?5:3);const k=P(t,c(n)+d,.6);
    fld(510,y+78,56,0);fld(642,y+78,56,0);A(k,()=>{if(l)fld(510,y+78,56,l);if(r)fld(642,y+78,56,r)});tx(a,730,y+70,34,C.ink,'left',800);A(k,()=>tx(b,730,y+112,30,AC,'left',700))}))};
/* the glottis from above: front at the top, arytenoids at the bottom. l, r = how far each cord is from the middle (0 closed .. 1 wide open), st = stretched */
function glottis(x,y,s,l,r,{st=0,t=0,dead=[0,0],hum=0}={}){at(x,y,s,()=>{const L=mix(150,186,st),top=-L*.62,bot=top+L*1.5,wv=hum*Math.sin(t*60)*2;
  el(0,0,205,205,'#f3c1b8','#b0645a',6);el(0,14,150,168,'#e59a90',0);
  g.beginPath();g.moveTo(0,top);g.lineTo(-l*78-3-wv,bot);g.lineTo(r*78+3+wv,bot);g.closePath();fs('#3a1518');
  [[-1,l,dead[0]],[1,r,dead[1]]].forEach(([m,o,d])=>{const bx=m*(o*78+3+wv),w=mix(34,24,st);g.beginPath();g.moveTo(0,top);g.lineTo(bx,bot);g.lineTo(bx+m*w,bot);g.quadraticCurveTo(m*(w+o*34+6),(top+bot)/2,m*7,top-6);g.closePath();fs(d?'#d5dbe0':'#fffdf6',d?'#8b98a3':'#c9a99a',4);
    at(bx+m*15,bot+14,1,()=>pa('M-20 -14L20 -14L26 20L-26 20Z',d?'#a9b4bd':'#8ec5e8','#3f7ea6',4))});
  pa(`M-70 ${top-18}Q0 ${top-62} 70 ${top-18}`,0,'#8ec5e8',16)})}
DR.glottis=(S,t)=>{const c=n=>DR_T(S,n),o=mix(mix(mix(.35,1,P(t,c(2)+.9,.8)),0,P(t,c(3)+.7,.8)),0,P(t,c(4),.4)),st=P(t,c(4)+.9,.9),q=P(t,S.t+.1,.4);
  A(q,()=>{glottis(330,372,1.08,o,o,{st,t,hum:P(t,c(4)+1.6,.4)*.6});tx('front',330,132,24,C.mut);tx('back',330,619,24,C.mut)});
  A(P(t,c(1)+2,.4)*(1-P(t,c(2)-.1,.3)),()=>{li([[560,300],[358,330]],C.ink,4);tx('vocal cord',572,308,34,C.ink,'left',800);li([[560,420],[334,420]],C.ink,4);tx('glottis',572,432,34,C.ink,'left',800)});
  [[2,'OPEN','posterior cricoarytenoid','the only one',C.ok,1.7],[3,'CLOSE','lateral cricoarytenoid, arytenoid,','thyroarytenoid',C.bad,1.5],[4,'STRETCH','cricothyroid','for the high notes',C.waterD,3.2]].forEach(([n,a,b,d,col,w],i)=>A(P(t,c(n),.35),()=>{const y=116+i*166;rr(600,y,620,150,20,'#fff',t>=c(n)&&(i===2||t<c(n+1))?col:'#d3dbe8',4);tx(a,630,y+50,36,col,'left',800);A(P(t,c(n)+w,.35),()=>{tx(b,630,y+92,32,C.ink,'left',800);tx(d,630,y+130,i===1?32:27,i===1?C.ink:C.mut,'left',i===1?800:600)})}))};
DR.nerves=(S,t)=>{const c=n=>DR_T(S,n),br=.5+.5*Math.sin(t*1.8),meet=P(t,c(1)+6.2,1.2)*(1-P(t,c(1)+9,.8));
  const box=(x,f,ti,col,sub,w)=>A(f,()=>{rr(x,112,560,500,24,'#fff','#d3dbe8',3);tx(ti,x+280,156,34,col,'center',800)});
  const k1=P(t,c(1)+1,.6),k2=P(t,c(2)+1,.6);
  A(P(t,S.t+.1,.4),()=>{box(60,1,'one nerve cut',C.ink,'');glottis(340,368,.88,mix(mix(.35,1,br),.13,k1),mix(mix(.35,1,br),-.1,meet),{t,dead:[k1>.5,0]});A(P(t,c(1)+3.6,.4),()=>tx('hoarse voice',340,592,32,'#b4531d','center',800))});
  A(P(t,c(2)-.1,.4),()=>{box(660,1,'both nerves cut',C.bad,'');glottis(940,368,.88,mix(mix(.35,1,br),.1,k2),mix(mix(.35,1,br),.1,k2),{t,dead:[k2>.5,k2>.5]});A(P(t,c(2)+5.6,.4),()=>tx('EMERGENCY: no air',940,592,34,C.bad,'center',800))})};
/* E8: the lateral wall as three shelves (conchae) with a gutter under each, and what opens in it */
DR.meatus=(S,t)=>{const c=n=>DR_T(S,n),q=P(t,S.t+.1,.4),Ys=[178,320,462],nm=['superior','middle','inferior'],col=['#7048a8','#1278ac','#0d7a5f'];
  A(q,()=>{rr(60,112,440,500,26,'#f8d3cb','#c98d82',4);tx('lateral wall, cut',280,598,24,C.mut)});
  Ys.forEach((y,i)=>{A(q,()=>{pa(`M62 ${y-26}C170 ${y-34} 300 ${y-30} 332 ${y+6}C350 ${y+34} 306 ${y+48} 290 ${y+26}C270 ${y+2} 160 ${y+6} 62 ${y+10}Z`,'#e58b7e','#a94f44',4);tx(nm[i]+' concha',84,y-1,25,'#fff','left',800)});
    A(P(t,c(1)+.6+i*.25,.35),()=>{const hot=i===1&&t>=c(2)&&t<c(3)?1:0;rr(76,y+36,206,44,12,hot?'#fff3bf':'#fff',col[i],hot?6:4);tx(nm[i]+' meatus',179,y+66,23,col[i],'center',800)})});
  const src=(n,i,y,h,a,b,d=.5)=>A(P(t,c(n)+d,.4),()=>{const k=P(t,c(n)+d,.6);rr(620,y,600,h,16,'#fff',col[i],4);tx(a,644,y+h/2+(b?-4:11),32,C.ink,'left',800);if(b)tx(b,644,y+h/2+28,24,C.mut,'left',600);const x0=612,x1=mix(x0,292,k),y0=y+h/2,y1=mix(y0,Ys[i]+58,k);li([[x0,y0],[x1,y1]],col[i],5);if(k>.9)ci(292,Ys[i]+58,9,col[i])});
  src(5,0,116,64,'posterior ethmoid',0,1.3);A(P(t,c(5)+3,.4),()=>{rr(620,190,600,64,16,'#fff',col[0],4);tx('sphenoid: just behind, its own corner',644,232,29,C.ink,'left',800)});
  src(4,1,280,58,'frontal sinus',0,2.1);src(4,1,346,58,'anterior ethmoid',0,3.2);src(4,1,412,58,'maxillary sinus',0,4.5);
  src(3,2,500,84,'the tears','nasolacrimal duct',1.6)};
/* F5: tongue from above, tip down (as in the course picture), and the tongue put out, seen from the front */
DR.tongue=(S,t)=>{const c=n=>DR_T(S,n),f=(n,d=.45)=>P(t,c(n),d),out='M120 250C96 170 150 128 250 128C350 128 404 170 380 250C404 400 360 590 250 590C140 590 96 400 120 250Z';
  A(P(t,S.t+.1,.4),()=>{pa(out,'#f0a59c','#a94f55',6);
    g.save();g.beginPath();const p=new Path2D(out);g.clip(p);A(f(4),()=>{g.fillStyle='#ffd9a0';g.beginPath();g.moveTo(80,100);g.lineTo(420,100);g.lineTo(420,300);g.lineTo(250,222);g.lineTo(80,300);g.closePath();g.fill()});
    for(let i=0;i<60;i++){const x=112+((i*83)%276),y=300+((i*47)%270);if(y>232+Math.abs(x-250)*.46+16)ci(x,y,4,'#dd8880')}
    for(let i=0;i<16;i++){const x=150+((i*57)%200),y=146+((i*31)%60);if(Math.abs(x-250)>66)ci(x,y,8,0,'#c97c74',3)}g.restore();
    A(f(1,1),()=>li([[122,281],[250,222],[378,281]],'#8a2f3c',7));pa(out,0,'#a94f55',6);
    A(P(t,c(1)+1.2,.4),()=>{tx('front 2/3',250,440,34,'#6d1f2c','center',800);tx('back 1/3',250,178,28,'#6d1f2c','center',800)});tx('back',56,150,24,C.mut,'center');tx('tip',56,570,24,C.mut,'center')});
  const card=(n,y,h,col,a,b,d,from,to)=>A(P(t,c(n)+.2,.4),()=>{rr(560,y,660,h,20,'#fff',col,4);tx(a,590,y+48,36,col,'left',800);A(P(t,c(n)+d,.4),()=>tx(b,590,y+94,33,C.ink,'left',800));li([[552,y+h/2],[mix(552,to[0],P(t,c(n)+.2,.6)),mix(y+h/2,to[1],P(t,c(n)+.2,.6))]],col,5);if(P(t,c(n)+.2,.6)>.9)ci(...to,9,col)});
  card(4,128,118,'#b4690e','Touch and taste','nerve IX, glossopharyngeal',2.2,0,[352,190]);
  card(2,290,118,'#1278ac','Touch','lingual nerve, from V3',1.2,0,[362,372]);
  card(3,430,118,'#7048a8','Taste','chorda tympani, from VII',1.2,0,[346,482])};
DR.deviate=(S,t)=>{const c=n=>DR_T(S,n),bend=P(t,c(2)+3.6,1),o1=P(t,c(1)+.5,.9),dead=P(t,c(2)+.4,.5),stay=1;
  A(P(t,S.t+.1,.4),()=>{const X=330,Y=318;rr(60,112,540,500,26,'#f6cdb6','#b9826a',5);tx("patient's right",80,596,25,'#7a4b38','left',700);tx("patient's left",580,596,25,'#7a4b38','right',700);
    pa(`M${X-46} 116C${X-50} 150 ${X-78} 160 ${X-66} 180C${X-52} 196 ${X-30} 182 ${X} 192C${X+30} 182 ${X+52} 196 ${X+66} 180C${X+78} 160 ${X+50} 150 ${X+46} 116`,'#f0bfa6','#b9826a',4);el(X-32,180,11,6,'#8a5a48');el(X+32,180,11,6,'#8a5a48');
    el(X,Y-14,128,74,'#5c1a26','#b3525c',16);rr(X-78,Y-76,156,24,8,'#fff');
    const L=mix(30,216,o1),d=bend*92,tip=[X+d,Y+L],bx=X;g.save();g.beginPath();g.moveTo(bx-72,Y-6);g.bezierCurveTo(bx-76,Y+L*.45,tip[0]-62,tip[1]-46,tip[0]-46,tip[1]-14);g.quadraticCurveTo(tip[0],tip[1]+40,tip[0]+46,tip[1]-14);g.bezierCurveTo(tip[0]+62,tip[1]-46,bx+76,Y+L*.45,bx+72,Y-6);g.closePath();fs('#ef8f8a','#a94f55',6);g.restore();
    A(o1,()=>{g.beginPath();g.moveTo(X,Y+10);g.quadraticCurveTo(X+d*.2,Y+L*.6,tip[0],tip[1]-6);fs(0,'#c9666a',4)});
    A(P(t,c(1)+2.4,.4),()=>{const q=.5+.5*Math.sin(t*4),e=Y+72+8*q;arrow(X-40,Y+14,X-36+bend*18,e,C.ok,9);A(1-dead,()=>arrow(X+40,Y+14,X+36,e,C.ok,9));A(dead,()=>cross(X+42,Y+34,20))})});
  const card=(n,y,a,b,col,d)=>A(P(t,c(n)+(d||.2),.4),()=>{rr(650,y,570,134,20,'#fff',col,4);tx(a,680,y+54,35,col,'left',800);tx(b,680,y+102,30,C.ink,'left',700)});
  card(1,124,'Two equal pushes','the tongue is straight',C.ok,4);card(2,282,'Left genioglossus dead','it points to the sick side',C.bad,2);card(3,440,'Nerve XII','except the palatoglossus: X',AC,.3)};
/* one eye seen from the front. gx, gy = where it looks (-1..1), pup = size of the pupil, lid = 0 open .. 1 closed */
function eyeF(x,y,r,{gx=0,gy=0,pup=.4,lid=0,brow=1,wet=0}={}){at(x,y,r/100,()=>{const al='M-165 0C-110 -92 -40 -112 0 -112C50 -112 118 -84 165 8C110 74 50 92 0 92C-60 92 -120 62 -165 0Z';
  if(brow)pa('M-146 -136Q0 -198 154 -118',0,'#5b4636',18);g.save();g.clip(new Path2D(al));g.fillStyle='#fff';g.fillRect(-200,-130,400,260);const X=gx*78,Y=gy*52-6;ci(X,Y,66,'#4b8bc4','#274f76',6);ci(X,Y,66*clamp(pup*1.1,.12,.85),'#0d1522');ci(X-22,Y-26,11,'rgba(255,255,255,.9)');
  if(lid>0){const h=mix(-116,96,lid);g.fillStyle='#eebfa4';g.beginPath();g.moveTo(-210,-140);g.lineTo(210,-140);g.lineTo(210,h*.55);g.quadraticCurveTo(0,h+34,-210,h*.55);g.closePath();fs('#eebfa4','#6b3f30',8)}g.restore();pa(al,0,'#6b3f30',8);if(wet)0})}
/* O4: the right eye when VI, IV or III is lost. The nose is on the right of the picture */
DR.palsy=(S,t)=>{const c=n=>DR_T(S,n),k=(n,d)=>P(t,c(n)+d,.8);
  const card=(i,ti,f)=>A(P(t,i?c(i+1)-.1:S.t+.1,.4),()=>{const x=60+i*394;rr(x,112,372,500,24,'#f9e0d0','#d9b39c',3);rr(x,112,372,70,[24,24,0,0],'#fff');tx(ti,x+186,160,36,C.ink,'center',800);g.save();g.translate(x,0);f();g.restore();tx('nose',x+352,436,22,'#8a5a48','right',700);li([[x+306,446],[x+352,446]],'#8a5a48',4)});
  const cap=(a,b,f,col)=>A(f,()=>{rr(16,466,340,130,16,'#fff',col,4);tx(a,186,518,34,col,'center',800);tx(b,186,564,27,C.ink,'center',700)});
  card(0,'Nerve VI lost',()=>{eyeF(178,352,86,{gx:.78*k(1,3.4)});cap('turned in','medial rectus alone',P(t,c(1)+3.6,.4),C.bad)});
  card(1,'Nerve IV lost',()=>{const l=Math.sin(clamp((t-c(2)-1)/3)*Math.PI);eyeF(178,352,86,{gx:.25*k(2,1),gy:.12*l-.18*k(2,1.2)});cap('double on the stairs','it does not go down well',P(t,c(2)+3.8,.4),C.bad)});
  card(2,'Nerve III lost',()=>{eyeF(178,352,86,{gx:-.62*k(3,3.4),gy:.62*k(3,3.4),pup:mix(.4,.8,k(3,6.2)),lid:.42*k(3,5)});cap('down and out','lid falls, large pupil',P(t,c(3)+3.8,.4),C.bad)})};
/* O5: light on the patient's right eye (left of the picture): in by II, both sides in the midbrain, out by III on both sides */
function lamp(x,y,k,on){at(x,y,1,()=>{rr(-26,-58,52,58,10,'#44546a');rr(-34,-4,68,24,8,'#2b3850');if(on>0)A(on*.75*k,()=>{g.beginPath();g.moveTo(-28,22);g.lineTo(-58,104);g.lineTo(58,104);g.lineTo(28,22);g.closePath();fs('#ffe066')})})}
DR.reflex=(S,t)=>{const c=n=>DR_T(S,n),k=(n,d=0,w=.8)=>P(t,c(n)+d,w),pu=mix(.62,.2,k(3,3.2,.7)),R=[330,308],L=[950,308],M=[640,536];
  A(P(t,S.t+.1,.4),()=>{eyeF(...R,82,{pup:pu,brow:0});eyeF(...L,82,{pup:pu,brow:0});tx('right eye',R[0]-150,R[1]+92,26,C.mut,'right',700);tx('left eye',L[0]+150,L[1]+92,26,C.mut,'left',700);
    rr(M[0]-190,M[1]-58,380,130,26,'#fff','#8b98a3',4);tx('midbrain',M[0],M[1]+56,28,C.mut,'center',700);ci(M[0]-90,M[1]-8,22,'#efe7f8','#7048a8',4);ci(M[0]+90,M[1]-8,22,'#efe7f8','#7048a8',4)});
  lamp(R[0],162,1,P(t,c(1)+.3,.4));
  const inn=[[R[0]+34,R[1]+80],[430,462],[M[0]-116,M[1]-14]];A(P(t,c(1)+1.4,.2),()=>way(inn,C.waterD,t-c(1)-1.4,1.6));A(k(1,2.6,.4),()=>{rr(462,392,150,50,14,'#fff',C.waterD,4);tx('II · in',537,427,30,C.waterD,'center',800)});
  A(P(t,c(2)+1.4,.2),()=>{const q=P(t,c(2)+1.4,.8);ci(M[0]-90,M[1]-8,22,'#7048a8');li([[M[0]-66,M[1]-8],[mix(M[0]-66,M[0]+66,q),M[1]-8]],'#7048a8',8);A(P(t,c(2)+2.2,.3),()=>ci(M[0]+90,M[1]-8,22,'#7048a8'))});
  A(P(t,c(3)+1,.2),()=>{way([[M[0]-190,M[1]+10],[250,500],[R[0]-60,R[1]+78]],C.bad,t-c(3)-1,1.6);way([[M[0]+190,M[1]+10],[1030,500],[L[0]+60,L[1]+78]],C.bad,t-c(3)-1,1.6)});
  A(k(3,2,.4),()=>{[[196,510],[1084,510]].forEach(([x,y])=>{rr(x-84,y-34,168,50,14,'#fff',C.bad,4);tx('III · out',x,y+1,30,C.bad,'center',800)})})};
/* two patients: which nerve is broken? */
DR.cases=(S,t)=>{const c=n=>DR_T(S,n);
  const row=(y,n,ti,lights,ans,d)=>A(P(t,(n>1?c(n)-.1:S.t+.1),.4),()=>{rr(60,y,1160,246,24,'#fff','#d3dbe8',3);lights.forEach((l,i)=>A(l.t?P(t,c(n)+l.t,.35):1,()=>{const x=90+i*360,m=P(t,c(n)+(l.t||0)+l.d,.6),on=P(t,c(n)+(l.t||0)+.5,.3);[0,1].forEach(j=>{const X=x+76+j*170,lit=l.eye===j;eyeF(X,y+142,44,{pup:mix(.66,l.mv[j]?.2:.66,m),brow:0});if(lit){g.save();g.translate(X,y+40);g.scale(.52,.52);lamp(0,34,1,on);g.restore()}tx(j?'left':'right',X,y+216,23,C.mut,'center',700)})}));
    A(P(t,c(n)+d,.4),()=>{rr(820,y+54,372,140,18,C.badT,C.bad,4);tx(ans[0],1006,y+112,34,C.bad,'center',800);tx(ans[1],1006,y+162,30,C.ink,'center',800)})});
  row(112,1,'',[{eye:0,mv:[0,0],d:1.4},{eye:1,mv:[1,1],t:2.9,d:1.6}],['the bell is broken','right nerve II'],6.8);
  row(368,2,'',[{eye:0,mv:[0,1],d:1.6}],['the door is broken','right nerve III'],5)};
/* O6: ptosis (III) and the eye that stays open (VII) */
DR.lids=(S,t)=>{const c=n=>DR_T(S,n),card=(n,x,ti,nv,sub,f,d)=>A(P(t,n>1?c(n)-.1:S.t+.1,.4),()=>{rr(x,112,570,500,26,'#f9e0d0','#d9b39c',3);f();A(P(t,c(n)+.3,.35),()=>tx(ti,x+285,160,38,C.ink,'center',800));A(P(t,c(n)+d,.4),()=>{rr(x+30,470,510,118,18,'#fff',C.bad,4);tx(nv,x+285,520,36,C.bad,'center',800);tx(sub,x+285,566,28,C.ink,'center',700)})});
  card(1,60,'the eyelid falls','nerve III','the levator is weak',()=>eyeF(345,362,104,{lid:.5*P(t,c(1)+.5,1.2)}),3.2);
  const q=clamp((t-c(2)-.8)%2.6/2.6),tr=t>c(2)+.8?Math.sin(q*Math.PI):0;card(2,650,'the eye cannot close','nerve VII','the orbicularis is weak',()=>eyeF(935,362,104,{lid:.16*tr}),3.4)};
/* F1: the zygomatic arch, each arm named after the bone it goes to meet. Side view, the face looks to the left */
DR.arch=(S,t)=>{const c=n=>DR_T(S,n),y=330,k2=P(t,c(2)+.4,1),k3=P(t,c(3)+.4,1),Z='#4c9bd6',Zl='#256a9e',T='#e9a45b',Tl='#a8651f',M=650;
  A(P(t,S.t+.1,.4),()=>{rr(60,112,1160,500,24,'#fff','#d3dbe8',3);
    pa('M150 420C130 360 170 300 215 286C222 240 236 212 250 196L300 206C292 240 296 268 330 290C372 300 392 316 394 330L394 372C350 384 330 420 318 470C270 492 190 480 150 420Z',Z,Zl,5);
    pa('M906 300C900 210 960 170 1040 176C1130 184 1176 260 1166 350C1158 420 1120 470 1060 486C1020 492 990 470 976 440C950 400 910 384 906 366Z',T,Tl,5);el(1000,408,26,30,'#4a3527',Tl,4);tx('ear',1000,520,26,C.mut);
    tx('zygomatic bone',262,540,34,Zl,'center',800);tx('temporal bone',1040,268,31,'#5e350c','center',800);tx('front',110,150,26,C.mut);tx('back',1170,150,26,C.mut)});
  const arm=(a,b,col,l)=>{pa(`M${a} ${y-24}L${b} ${y-15}L${b+(b>a?-7:7)} ${y-2}L${b+(b>a?5:-5)} ${y+10}L${b} ${y+24}L${a} ${y+38}Z`,col,l,5)};
  A(P(t,S.t+.1,.4),()=>{arm(392,mix(420,M-3,k2),Z,Zl);arm(908,mix(880,M+3,k3),T,Tl)});
  A(P(t,c(1)+2,.4)*(1-P(t,c(2)-.1,.3)),()=>{li([[392,y+4],[908,y+4]],AC,7,[16,14]);tx('zygomatic arch',M,y-50,40,AC,'center',800)});
  A(P(t,c(2)+2.2,.4),()=>{tx('temporal process',520,y-56,33,Zl,'center',800);arrow(470,y-34,600,y-34,Zl,6,P(t,c(2)+2.4,.6))});
  A(P(t,c(3)+2.2,.4),()=>{tx('zygomatic process',780,y+92,33,'#7a4712','center',800);arrow(830,y+58,700,y+58,'#a8651f',6,P(t,c(3)+2.4,.6))});
  A(P(t,c(4)+.3,.4),()=>{rr(430,470,500,110,18,AC);tx('each arm has the name of',680,516,32,'#fff','center',700);tx('the bone it goes to meet',680,558,32,'#fff','center',800)})};
/* F3: the retromandibular vein gives to both jugulars */
DR.rmv=(S,t)=>{const c=n=>DR_T(S,n),B='#2f7fc1',D='#1c5688',box=(x,y,w,s,k,col='#fff',ink=C.ink,sub)=>A(k,()=>{rr(x-w/2,y,w,sub?82:60,16,col,D,4);tx(s,x,y+40,30,ink,'center',800);if(sub)tx(sub,x,y+70,23,ink==='#fff'?'#fff':C.mut,'center',700)});
  const fl=(p,n,d)=>A(P(t,c(n)+d,.2),()=>way(p,B,t-c(n)-d,2));
  A(P(t,S.t+.1,.4),()=>rr(60,112,1160,500,24,'#fff','#d3dbe8',3));
  fl([[470,190],[470,216],[640,236],[640,262]],1,1.7);fl([[810,190],[810,216],[640,236],[640,262]],1,3);
  fl([[600,340],[600,372],[330,392],[330,512]],2,1.4);fl([[680,340],[680,372],[950,392],[950,512]],3,.4);
  box(470,130,380,'superficial temporal',P(t,c(1)+1.5,.4));box(850,130,300,'maxillary',P(t,c(1)+2.8,.4));
  box(640,262,420,'retromandibular vein',P(t,c(1)+4.4,.4),B,'#fff','in the parotid');
  box(330,420,440,'front branch + facial vein',P(t,c(2)+1.5,.4));box(330,514,440,'internal jugular',P(t,c(2)+3.4,.4),'#7048a8','#fff','deep');
  box(950,420,440,'back branch',P(t,c(3)+.4,.4));box(950,514,440,'external jugular',P(t,c(3)+1.4,.4),'#0f7a5a','#fff','under the skin')};
/* O3: accommodation. k = 0 far .. 1 near ; left = the ring seen from the front, right = the lens from the side */
DR.lens=(S,t)=>{const c=n=>DR_T(S,n),m=P(t,c(2)+1.6,1.4),l=P(t,c(3)+.3,1.4),R=mix(176,146,m),r=mix(104,92,l),M='#d9716b',Ml='#9c3a36',cy=378;
  const str=(a,b,sl)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy),N=12;const p=[];for(let i=0;i<=N;i++){const q=i/N,w=Math.sin(q*Math.PI*3)*sl*Math.sin(q*Math.PI);p.push([a[0]+dx*q-dy/n*w,a[1]+dy*q+dx/n*w])}li(p,'#7a6a3a',3.5)};
  const sl=l*9;
  A(P(t,S.t+.1,.4),()=>{rr(60,112,470,500,24,'#fff','#d3dbe8',3);rr(546,112,330,500,24,'#fff','#d3dbe8',3);tx('from the front',295,152,28,C.mut);tx('from the side',711,152,28,C.mut);
    g.beginPath();g.arc(295,cy,206,0,Math.PI*2);g.moveTo(295+R,cy);g.arc(295,cy,R,0,Math.PI*2,true);fs(M,Ml,4);
    for(let i=0;i<16;i++){const a=i*Math.PI/8+.2;str([295+Math.cos(a)*r,cy+Math.sin(a)*r],[295+Math.cos(a)*R,cy+Math.sin(a)*R],sl)}
    ci(295,cy,r,'#d6ecf7','#4d93b8',5);
    const X=711,lx=mix(36,58,l);for(const s of[-1,1]){const y0=cy+s*(R+16);for(const d of[-12,0,12])str([X+d*lx/40,cy+s*(r-6)],[X+d*1.4,cy+s*(R-2)],sl);rr(X-46,y0-(s<0?34:0)-(s<0?-18:18),92,34+mix(0,14,m)-0,16,M,Ml,4)}
    el(X,cy,lx,r,'#d6ecf7','#4d93b8',5)});
  const st=(i,ti,a,b,k,f,col)=>A(f,()=>{const y=112+i*170;rr(892,y,328,160,20,'#fff','#d3dbe8',3);g.fillStyle=col;g.beginPath();g.roundRect(892,y,10,160,[20,0,0,20]);g.fill();tx(ti,922,y+50,28,C.mut,'left',700);A(1-P(k,0,.45),()=>tx(a,922,y+112,46,C.ink,'left',800));A(P(k,.55,.45),()=>tx(b,922,y+112,46,AC,'left',800))});
  st(0,'the muscle','relaxed','contracts',m,P(t,c(1)+1.8,.4),Ml);st(1,'the strings (zonules)','tight','loose',l,P(t,c(1)+4.3,.4),'#7a6a3a');st(2,'the lens','flat','thicker',l,P(t,c(1)+5.8,.4),'#4d93b8')};
/* O3: the way of the aqueous humor. Section of the front of the eye, the cornea looks to the left */
DR.aqueous=(S,t)=>{const c=n=>DR_T(S,n),bl=P(t,c(4)+.4,.6),pr=P(t,c(4)+1.6,2);
  A(P(t,S.t+.1,.4),()=>{rr(60,112,800,500,24,'#fff','#d3dbe8',3);g.save();g.beginPath();g.roundRect(60,112,800,500,24);g.clip();
    const cor='M500 176C300 190 190 280 190 366C190 452 300 542 500 556';pa(cor+'L700 556L700 176Z',lerpC('#eaf6fc','#f7c4bd',pr*.8));
    el(690,366,92,150,'#d6ecf7','#4d93b8',5);
    for(const s of[-1,1]){for(const d of[-14,0,14])li([[700+d,366+s*140],[640+d*1.5,366+s*186]],'#a08d4e',3);
      pa(s<0?'M520 184C580 160 700 150 860 156L860 196C760 196 700 222 660 214C630 208 590 226 520 206Z':'M520 548C580 572 700 582 860 576L860 536C760 536 700 510 660 518C630 524 590 506 520 526Z','#d9716b','#9c3a36',4);
      pa(s<0?'M510 192C520 214 528 262 536 312C540 326 556 326 558 312C560 262 560 220 566 204Z':'M510 540C520 518 528 470 536 420C540 406 556 406 558 420C560 470 560 512 566 528Z','#8a6a44','#5a4224',4);
      pa(s<0?'M500 176C600 138 740 128 870 132':'M500 556C600 594 740 604 870 600',0,'#c9d0d8',22)}
    pa(cor,0,'#8fbdd6',14);
    ci(478,170,13,'#2f7fc1','#1c5688',4);for(let i=0;i<5;i++)li([[470+i*9,186],[464+i*9,200]],'#5b7f3a',4);g.restore();
    tx('cornea',122,366,28,C.mut);tx('lens',690,376,30,'#2b6a8c','center',800);tx('iris',514,476,27,'#5a4224','right',800);tx('ciliary body',742,186,26,'#fff','center',800);tx('pupil',560,374,27,C.mut,'center',700)});
  const W0=[[640,222],[606,232],[590,290],[582,340]],W1=[[582,340],[540,352],[470,344],[400,310]],W2=[[400,310],[420,250],[462,212],[476,176]];
  const fl=(p,n,d)=>A(P(t,c(n)+d,.2),()=>way(p,C.waterD,(t-c(n)-d)*(n>1||1),2.2));
  A(1-bl*.55,()=>{fl(W0,1,1.2);fl(W1,2,.4);fl(W2,3,.4)});
  A(P(t,c(3)+4.2,.4)*(1-bl),()=>arrow(476,160,452,124,C.waterD,6));A(bl,()=>cross(474,190,24));
  const cd=(i,n,a,b,d,col=AC)=>A(P(t,c(n)+d,.4),()=>{const y=112+i*127;rr(876,y,344,118,18,i===3?C.badT:'#fff',i===3?C.bad:'#d3dbe8',3);ci(912,y+59,20,i===3?C.bad:col);tx(String(i+1),912,y+68,26,'#fff','center',800);tx(a,944,y+52,29,i===3?C.bad:C.ink,'left',800);tx(b,944,y+88,24,C.mut,'left',700)});
  cd(0,1,'ciliary body','almost no protein',.6);cd(1,2,'through the pupil','to the front chamber',.5);cd(2,3,'out at the corner','filter, Schlemm canal',.6);cd(3,4,'drain blocked','pressure up: glaucoma',.6)};
/* ---- Vital functions ---- */
/* A: the skull as a closed jar: brain, blood, CSF, then a mass that grows; the gauge shows the pressure */
DR.jar=(S,t)=>{const c=n=>DR_T(S,n),m=P(t,c(2)+.6,2.2)*.5+P(t,c(3)+.4,1.6)*.5,cs=1-.86*P(t,c(2)+1.6,2),bl=1-.8*P(t,c(2)+3.4,1.6),X=80,Y=150,Hh=400,Wd=620;
  A(P(t,S.t+.1,.4),()=>{const wC=96*cs+8,wB=96*bl+8,wM=150*m,rest=Wd-28-wC-wB-wM;let x=X+14;g.save();g.beginPath();g.roundRect(X+12,Y+12,Wd-24,Hh-24,40);g.clip();
    const col=(w,f,l,n,dark)=>{if(w<2)return;g.fillStyle=f;g.fillRect(x,Y,w+1,Hh);if(w>84)tx(n,x+w/2,Y+Hh/2+10,w>200?44:25,dark||C.ink,'center',800);x+=w};
    col(rest,'#e9d3b4',0,'BRAIN');if(m>.01)col(wM,'#5b2333',0,'MASS','#fff');col(wB,'#e58b86',0,'BLOOD');col(wC+8,'#a9d8ee',0,'CSF');g.restore();rr(X,Y,Wd,Hh,50,0,'#33465c',14);
    A(P(t,c(1)+.4,.4)*(1-P(t,c(2),.3)),()=>tx('87 %',X+220,Y+Hh/2+64,36,C.mut,'center',800));
    A(P(t,c(2)+1.8,.4),()=>{arrow(X+Wd-52,Y+Hh+8,X+Wd-52,Y+Hh+58,C.waterD,8);tx('to the spine',X+Wd-76,Y+Hh+48,26,C.waterD,'right',800)});A(P(t,c(2)+3.6,.4),()=>{arrow(X+Wd-150,Y-6,X+Wd-150,Y-34,C.bad,8);tx('to the neck veins',X+Wd-176,Y-12,26,C.bad,'right',800)})});
  const v=mix(mix(10,13,P(t,c(2)+1,3)),46,P(t,c(3)+.6,2)),q=clamp(v/60),bad=v>=20;
  A(P(t,c(1)+2.2,.4),()=>{rr(780,150,440,400,24,'#fff','#d3dbe8',3);tx('pressure (ICP)',1000,200,32,C.mut);g.beginPath();g.arc(1000,400,140,Math.PI,2*Math.PI);fs(0,'#e6ecf3',30);g.beginPath();g.arc(1000,400,140,Math.PI,Math.PI*(1+20/60));fs(0,'#9fd8ba',30);const a=Math.PI*(1+q);li([[1000,400],[1000+Math.cos(a)*116,400+Math.sin(a)*116]],bad?C.bad:C.ink,10);ci(1000,400,16,C.ink);tx(Math.round(v)+' mmHg',1000,480,48,bad?C.bad:C.ok,'center',800);tx(bad?'raised: 20 or more':'normal: 5 to 15',1000,524,28,C.mut)})};
/* B: the four elements of the circulation, and the shock when one fails */
DR.four=(S,t)=>{const c=n=>DR_T(S,n);const card=(n,x,y,ti,sh,col,f)=>A(P(t,S.t+.15+n*.12,.4),()=>{const k=P(t,c(n)+.5,1.2),on=t>=c(n)&&(n===4||t<c(n+1));rr(x,y,570,242,22,'#fff',on?col:'#d3dbe8',on?6:3);g.save();g.translate(x+120,y+122);f(k);g.restore();tx(ti,x+240,y+78,36,C.ink,'left',800);A(P(t,c(n)+1,.4),()=>{const w=sh.split('|');tx(w[0],x+240,y+134,34,col,'left',800);tx(w[1],x+240,y+182,27,C.mut,'left',700)})});
  card(1,60,112,'The tank','HYPOVOLAEMIC|the blood is lost','#b3372f',k=>{rr(-70,-84,140,168,16,'#fff');g.save();g.beginPath();g.roundRect(-70,-84,140,168,16);g.clip();g.fillStyle=C.blood;const h=mix(130,34,k);g.fillRect(-70,84-h,140,h);g.restore();rr(-70,-84,140,168,16,0,'#33465c',7)});
  card(2,650,112,'The pump','CARDIOGENIC|the heart is weak','#7048a8',k=>{const b=Math.pow(Math.max(0,Math.sin(t*mix(6,4,k))),6)*mix(2.2,.35,k);heart(0,0,.95,{beat:b,left:lerpC('#d8434a','#a98a8c',k)})});
  card(3,60,370,'The pipes','DISTRIBUTIVE|the vessels are too wide','#0d7a5f',k=>{const r=mix(24,62,k);rr(-92,-r-9,184,2*r+18,10,'#e58b86');rr(-92,-r,184,2*r,4,'#fbe3e1');for(let i=0;i<7;i++){const x=((i*31+t*mix(70,28,k))%184)-92;ci(x,((i*37)%40-20)/20*(r-12),9,C.blood)}});
  card(4,650,370,'The path','OBSTRUCTIVE|something blocks the way','#1278ac',k=>{rr(-92,-43,184,86,10,'#e58b86');rr(-92,-34,184,68,4,'#fbe3e1');for(let i=0;i<5;i++){const x=k<.5?((i*37+t*70)%184)-92:-92+((i*22)%88);ci(x,((i*17)%30-15),9,C.blood)}A(k,()=>rr(4,mix(-120,-46,k),44,92,10,'#33465c'))})};
