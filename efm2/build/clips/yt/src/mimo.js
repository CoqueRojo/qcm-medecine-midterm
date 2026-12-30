/* a face that shows feelings, with its muscles. Screen left = the person's right. e: br (-1..1) brows, fr frown, lid, sq squint (crow's feet), sm (-1..1), wd wide, op open, pr purse, pou pout; e.a / e.b = other values for the left / right side of the screen; m {muscle:0..1}, ml lit, sk skin colour, hair, nv nerve 0..1 */
const MMU='#d9625a';
const mimE=(x,y,s,t,e={})=>at(x,y,s,()=>{const v=(k,d)=>{const z=d<0?e.a:e.b;return z&&z[k]!==undefined?z[k]:(e[k]||0)},m=e.m||{},M=(k,f)=>{if(m[k])A(m[k],()=>f(e.ml===k?hl(1,MMU,t,'#ff9f1c'):MMU))},fib='rgba(120,40,40,.42)',sk=e.sk||'#f2c09a',se='#8f5a34';
 if(e.neck!==0){pa('M-110 230V420H110V230Z',sk,se,9)}M('pla',c=>both(()=>{pa('M20 300C60 290 120 260 150 220L112 420H14Z',c,MUD,6);for(let i=0;i<4;i++)li([[34+i*24,300-i*10],[28+i*22,414]],fib,5)}));
 both(()=>el(256,0,34,58,sk,se,9));pa('M-250 -60C-256 -310 256 -310 250 -60C250 150 150 304 0 306C-150 304 -250 150 -250 -60Z',sk,se,10);
 const cx=[],hs=e.hair||'#4a2f1c';for(const d of[-1,1]){cx.push([d*(82+v('wd',d)*34-(e.pr||0)*40),158-v('sm',d)*32-(v('op',d)||0)*4])}
 M('fro',c=>both(()=>{pa('M24 -240C80 -262 150 -250 180 -210L170 -126C120 -146 70 -140 30 -120Z',c,MUD,6);for(let i=0;i<5;i++)li([[46+i*28,-232],[46+i*26,-138]],fib,5)}));
 M('buc',c=>both(d=>{const q=cx[d<0?0:1];pa(`M218 96C190 120 150 140 ${Math.abs(q[0])+4} ${q[1]-16}V${q[1]+22}C140 196 180 206 196 190Z`,c,MUD,6);for(let i=0;i<4;i++)li([[204-i*3,116+i*22],[Math.abs(q[0])+16,q[1]-6+i*8]],fib,5)}));
 for(const d of[-1,1]){const lid=clamp(v('lid',d)+v('sq',d)*.35),X=d*102,Y=-36,on=!e.shutline;g.save();g.beginPath();g.ellipse(X,Y,56,36,0,0,TAU);g.clip();g.fillStyle='#fff';g.fillRect(X-70,Y-50,140,100);const lk=e.look||[0,0];ci(X+lk[0]*22,Y+lk[1]*12,24,IRI2,'#1f3f66',5);ci(X+lk[0]*22,Y+lk[1]*12,11,'#0c1220');ci(X+lk[0]*22-8,Y-8+lk[1]*12,5,'#fff');if(lid>0){g.fillStyle=m.pal&&e.ml==='pal'?hl(1,sk,t,'#ff9f1c'):sk;g.fillRect(X-70,Y-50,140,14+72*lid);li([[X-60,Y-36+72*lid],[X+60,Y-36+72*lid]],se,7)}g.restore();el(X,Y,56,36,0,se,8);
  M('orb',c=>{for(let i=0;i<3;i++)el(X,Y,76+i*20,56+i*17,0,i%2?lt(c,.25):c,15)});M('pal',c=>{for(let i=0;i<2;i++)el(X,Y,60+i*4,40+i*4,0,c,9)});
  if(v('sq',d)>.3)A(v('sq',d),()=>{for(let i=-1;i<2;i++)li([[X+d*74,Y+i*14],[X+d*104,Y+i*24]],se,6)});
  const br=v('br',d),fr=v('fr',d);pa(`M${X-d*58} ${-98-br*30+fr*16}Q${X} ${-124-br*36-fr*4} ${X+d*62} ${-96-br*24}`,0,hs,20)}
 if((e.br||0)>.5&&!e.a)A(e.br,()=>{for(let i=0;i<3;i++)pa(`M-110 ${-196+i*22}Q0 ${-212+i*22} 110 ${-196+i*22}`,0,'rgba(143,90,52,.6)',6)});if((e.fr||0)>.4)A(e.fr,()=>{for(const d of[-1,1])li([[d*14,-116],[d*10,-76]],se,8)});
 M('cor',c=>both(()=>{pa('M12 -92C40 -112 80 -130 112 -132L108 -108C80 -104 46 -92 20 -74Z',c,MUD,6)}));M('pro',c=>pa('M-16 -130H16L20 -50H-20Z',c,MUD,6));
 pa('M-8 -20C-10 40 -46 62 -36 82C-20 98 20 98 36 82C40 74 30 64 24 58',0,se,9);M('nas',c=>both(()=>pa('M10 -6L46 66L30 76L6 24Z',c,MUD,5)));
 M('lev',c=>both(()=>{pa('M44 26L104 26L62 132L30 134Z',c,MUD,6);for(let i=0;i<3;i++)li([[58+i*16,32],[38+i*10,126]],fib,5)}));
 const L=cx[0],R=cx[1],yc=158+((e.a||e.b)?0:(e.sm||0)*16),op=e.op||0,wO=op*118;
 M('zyg',c=>both(d=>{const q=cx[d<0?0:1];pa(`M176 18L212 46L${Math.abs(q[0])+12} ${q[1]+6}L${Math.abs(q[0])-8} ${q[1]-10}Z`,c,MUD,6);li([[190,40],[Math.abs(q[0])+6,q[1]-4]],fib,5)}));M('ris',c=>both(d=>{const q=cx[d<0?0:1];pa(`M214 128L212 160L${Math.abs(q[0])+2} ${q[1]+10}V${q[1]-8}Z`,c,MUD,6)}));
 M('dao',c=>both(d=>{const q=cx[d<0?0:1];pa(`M46 276L124 250L${Math.abs(q[0])+10} ${q[1]}L${Math.abs(q[0])-10} ${q[1]+4}Z`,c,MUD,6);for(let i=0;i<3;i++)li([[62+i*20,264-i*5],[Math.abs(q[0]),q[1]+10]],fib,5)}));M('men',c=>pa('M-36 210L36 210L46 286C20 300 -20 300 -46 286Z',c,MUD,6));
 M('ori',c=>{for(let i=0;i<2;i++)el(0,164+wO/2,100+i*20-(e.pr||0)*46,44+i*16+wO/2,0,i?lt(c,.25):c,16)});
 if(op>.05){pa(`M${L[0]} ${L[1]}Q0 ${yc-22} ${R[0]} ${R[1]}Q${R[0]*.9} ${yc+wO} 0 ${yc+wO}Q${L[0]*.9} ${yc+wO} ${L[0]} ${L[1]}Z`,'#5a1a22','#a8403c',13);if(op>.3)el(0,yc+wO*.76,56,24*op,'#e58a8a')}
 else if(e.pr>.2)el(0,160,30,24,'#5a1a22','#c9605a',15);
 else{const p=e.pou||0;pa(`M${L[0]} ${L[1]}Q0 ${yc+(e.sm||0)*26-10*p} ${R[0]} ${R[1]}`,0,'#a8403c',13+p*3);if((e.sm||0)>.5&&e.teeth){pa(`M${L[0]} ${L[1]}Q0 ${yc+20} ${R[0]} ${R[1]}Q0 ${yc+92} ${L[0]} ${L[1]}Z`,'#fff','#a8403c',10)}if(p>0)pa(`M-52 ${yc+16}Q0 ${yc+16+34*p} 52 ${yc+16}`,'#e08a84','#a8403c',8)}
 if(e.dim)both(d=>{const q=cx[d<0?0:1];pa(`M${Math.abs(q[0])+16} ${q[1]-24}Q${Math.abs(q[0])+32} ${q[1]} ${Math.abs(q[0])+16} ${q[1]+20}`,0,se,7)});
 pa('M-262 -40C-284 -390 284 -390 262 -40C250 -100 222 -160 190 -178C90 -212 -90 -212 -190 -178C-222 -160 -250 -100 -262 -40Z',hs,'#2a1a10',8);if(e.over)e.over(L,R)});
const IRI2='#4b7bb0';
