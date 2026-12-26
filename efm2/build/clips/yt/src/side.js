/* the head from the side (right ear, the face looks to the right) with the three spaces of the middle ear, drawn bigger than life */
const HD='M600 1700C610 1240 640 1010 540 870C430 780 350 640 350 470C350 180 620 -60 930 -60C1190 -60 1370 90 1400 290C1408 360 1390 400 1408 436C1440 500 1500 560 1520 606C1528 636 1496 648 1458 652C1448 670 1456 688 1470 704C1482 722 1466 734 1448 736C1466 748 1466 772 1444 784C1430 804 1444 824 1440 858C1430 918 1360 930 1262 922C1200 930 1180 990 1190 1060C1200 1300 1240 1500 1300 1700Z';
const GS=folds(11,360,1400,-20,430,66,92);
const TS=[[905,520],[985,560],[1070,606],[1158,650]];               // way of the tube
const CELLS=[[676,520,34],[640,590,31],[700,592,33],[668,662,30],[726,662,28],[606,528,25],[690,726,25],[752,602,24],[610,650,22],[652,452,24],[740,722,18],[618,462,18]];
function sideWorld(t,o={}){g.fillStyle=lg(0,0,0,H,'#cfe9f7','#eef8fd');g.fillRect(-2500,-2500,7000,6500);
 pa(HD,lg(350,0,1520,0,'#eab48f','#f3c3a0','#f7cfae'),C.skinD,9);
 // skull and brain
 pa('M420 470C420 210 650 10 930 10C1170 10 1330 130 1346 300C1350 380 1300 420 1240 430C1120 440 1040 452 960 440C860 430 790 408 700 440C660 520 600 640 520 640C450 610 420 540 420 470Z',lg(0,0,0,640,'#fbf0da','#efdbb4'),C.boneL,6);
 const bp='M452 470C452 230 670 44 930 44C1150 44 1300 150 1314 300C1316 364 1280 392 1220 402C1110 412 1030 424 960 412C860 400 780 380 690 412C640 470 610 590 530 600C470 580 452 520 452 470Z';g.save();g.clip(p2(bp));g.fillStyle='#eb9c9c';g.fillRect(300,0,1200,700);brainFill(GS,50);g.restore();pa(bp,0,'#c06f70',5);
 // nose, mouth, throat (air)
 const air='M1496 634C1450 620 1430 560 1380 536C1310 506 1226 516 1180 540C1140 566 1132 610 1134 660C1136 760 1128 860 1130 960C1132 1200 1150 1400 1180 1700H1240C1200 1400 1180 1200 1176 960C1176 900 1180 820 1192 772C1200 730 1196 700 1206 676C1280 664 1400 676 1440 656C1450 640 1480 646 1496 634Z';pa(air,lg(1100,500,1500,700,'#d5ecfa','#f4fbff'),C.mucD,7);
 pa('M1196 772C1240 716 1330 706 1410 730C1440 744 1440 766 1420 776C1400 830 1330 880 1230 880C1180 880 1176 810 1196 772Z','#e2747a','#a93f49',6);
 pa('M1206 676C1280 664 1400 676 1440 656L1444 690C1400 700 1300 692 1240 698C1214 716 1204 750 1190 762C1178 742 1190 700 1206 676Z',C.muc,C.mucD,5);
 for(const y of[552,592,630])pa(`M1420 ${y+16}C1360 ${y-14} 1290 ${y-10} 1240 ${y}C1230 ${y+8} 1240 ${y+14} 1254 ${y+12}C1310 ${y+6} 1370 ${y+8} 1420 ${y+16}Z`,C.muc,C.mucD,4);
 at(1330,430,1,()=>{pa('M-50 0C-20 -34 40 -34 66 -6C40 22 -20 26 -50 0Z','#fff',C.skinD,5);ci(24,-5,17,'#5b7fa8','#31506f',4);ci(26,-5,8,'#14223a');li([[-56,-48],[10,-66],[60,-50]],'#6b4630',11)});
 // temporal bone around the ear
 const tb='M560 440C640 400 760 396 860 416C940 424 1000 440 1010 480C1006 540 960 600 900 622C830 640 800 660 780 720C760 790 720 820 680 812C610 790 560 700 548 600C540 540 540 480 560 440Z';A(o.bone??1,()=>{shadow(()=>pa(tb,lg(0,400,0,820,'#fdf5e3','#efdcb4')),30,6);pa(tb,0,C.boneL,6);g.save();g.clip(p2(tb));g.translate(-220,60);boneTex();g.restore()});
 spaces(t,o);if(o.over)o.over()}
function spaces(t,o={}){const hl=(k,f)=>k>0&&A(k,()=>shadow(f,40,0,'rgba(255,190,30,1)')),AN='M720 452C716 430 740 418 770 422C800 426 820 436 846 440L852 470C826 474 806 486 782 500C750 510 724 490 720 452Z',CV='M838 436C850 418 900 416 926 432C950 452 960 500 940 548C924 590 880 600 852 576C826 548 824 470 838 436Z';
 const PR=[-1,0,0,2,2,0,4,2,3,0,4,9],lk=(c,w)=>CELLS.forEach(([x,y],i)=>li([[x,y],PR[i]<0?[752,470]:CELLS[PR[i]]],c,w)),cells=c=>{lk(c,14);for(const[x,y,r]of CELLS)ci(x,y,r,c)};
 A(o.mast??1,()=>{hl(o.hm,()=>{cells('#ffd54a');pa(AN,'#ffd54a')});g.save();lk(C.mucD,24);for(const[x,y,r]of CELLS)ci(x,y,r+5,C.mucD);cells('#dff1fb');g.restore();pa(AN,'#dff1fb',C.mucD,6);if(o.ha)hl(o.ha,()=>pa(AN,'#ffd54a',C.mucD,6));li([[832,456],[848,456]],'#dff1fb',24)});
 A(o.tu??1,()=>sideTube(o.open||0,o.ht));
 A(o.cv??1,()=>{hl(o.hc,()=>pa(CV,'#ffd54a'));pa(CV,lg(830,420,950,600,'#f4fbff','#c5e4f6'),C.mucD,6);if((o.mast??1)>.5)li([[840,446],[840,464]],'#dff1fb',12);
  // the membrane behind, the two bones
  A(o.bn??1,()=>{el(886,524,40,46,'rgba(217,208,242,.9)','#8d80b8',4,.2);at(886,470,.42,()=>{pa('M-14 -52C10 -58 28 -34 14 -12C10 6 4 40 -2 96C-8 110 -22 104 -20 92C-16 50 -14 10 -20 -8C-32 -26 -30 -46 -14 -52Z',C.bone,C.boneL,7);pa('M-26 -44C-50 -58 -84 -44 -110 -46C-116 -36 -100 -26 -78 -24C-60 -18 -56 10 -48 44C-42 56 -30 50 -32 38C-34 10 -30 -10 -26 -20Z',C.bone,C.boneL,7)})})})}
function sideTube(open,h,c){const n=36,L=[],R=[];for(let i=0;i<=n;i++){const u=i/n*3,j=Math.min(2,Math.floor(u)),f=u-j,k=i/n,x=mix(TS[j][0],TS[j+1][0],f),y=mix(TS[j][1],TS[j+1][1],f),a=.45,w=k<.34?mix(15,9,k/.34):mix(9,19,(k-.34)/.66),m=k<.3?1:mix(1,mix(.16,1.2,open),clamp((k-.3)/.12));L.push([x+Math.sin(a)*w,y-Math.cos(a)*w,x+Math.sin(a)*w*m,y-Math.cos(a)*w*m,x+Math.sin(a)*(w+9),y-Math.cos(a)*(w+9)]);R.push([x-Math.sin(a)*w,y+Math.cos(a)*w,x-Math.sin(a)*w*m,y+Math.cos(a)*w*m,x-Math.sin(a)*(w+9),y+Math.cos(a)*(w+9)])}
 const sh=(a,b,q)=>{g.beginPath();for(let i=a;i<b;i++)i>a?g.lineTo(L[i][q],L[i][q+1]):g.moveTo(L[i][q],L[i][q+1]);for(let i=b-1;i>=a;i--)g.lineTo(R[i][q],R[i][q+1]);g.closePath()};
 if(h>0)A(h,()=>shadow(()=>{sh(0,n+1,4);fs('#ffd54a','#ffd54a',10)},40,0,'rgba(255,190,30,1)'));
 sh(0,14,4);fs(C.bone,C.boneL,4);sh(13,n+1,4);fs('#9fd0ee','#4f8fb8',4);sh(0,n+1,2);fs('#eef8fd',C.mucD,4)}

/* the chain of bones from above: front = bottom of the picture, outside = left */
function topWorld(t,o={}){const pull=o.tens||0,st=o.stap||0,vib=o.vib||0,mx=pull*16+vib*7;
 g.fillStyle='#f3e2c2';g.fillRect(-600,-600,3200,2400);g.fillStyle=lg(0,0,1920,0,'#f8ebd0','#f1ddb5','#ecd4a6');g.fillRect(-600,-600,3200,2400);g.save();g.translate(-250,-120);g.scale(1.25,1.25);boneTex();g.restore();
 // canal, membrane, cavity
 pa('M-600 330C100 330 420 350 640 356L668 726C420 720 100 700 -600 700Z',lg(0,0,660,0,'#f3c9a9','#b87460'),C.skinD,8);
 const cav='M650 356C640 240 700 120 860 92C980 74 1090 100 1130 190C1160 260 1160 340 1160 430L1160 600C1130 640 1120 690 1140 740C1160 840 1140 960 1090 1010C1000 1060 860 1040 780 960C700 890 676 800 672 726Z';pa(cav,lg(650,0,1160,0,'#f4fbff','#c5e4f6'),0);
 // inner ear: snail in front, canals behind
 pa('M1170 420C1250 380 1360 420 1380 510C1376 600 1260 640 1170 604Z',C.flu,C.fluD,6);el(1330,330,60,120,0,C.fluD,38,.7);el(1330,330,60,120,0,C.flu,28,.7);el(1420,400,110,40,0,C.fluD,38,-.3);el(1420,400,110,40,0,C.flu,28,-.3);
 g.save();g.translate(1320,790);for(const[r,w]of[[118,58],[66,46],[24,34]]){ci(0,0,r,0,C.fluD,w+11);ci(0,0,r,0,C.flu,w)}g.restore();pa('M1190 560C1180 660 1190 720 1206 770L1270 740C1250 690 1260 640 1290 590Z',C.flu,C.fluD,5);
 if(o.wave>0)for(let i=0;i<3;i++){const k=(t*1.1+i/3)%1;A((1-k)*o.wave,()=>{g.beginPath();g.arc(1172,515,20+k*170,-1.1,1.1);fs(0,'#fff',8)})}
 g.save();pa('M650 356C640 240 700 120 860 92C980 74 1090 100 1130 190C1160 260 1160 340 1160 430M1160 600C1130 640 1120 690 1140 740C1160 840 1140 960 1090 1010C1000 1060 860 1040 780 960C700 890 676 800 672 726',0,C.mucD,12);pa('M650 356C640 240 700 120 860 92C980 74 1090 100 1130 190C1160 260 1160 340 1160 430M1160 600C1130 640 1120 690 1140 740C1160 840 1140 960 1090 1010C1000 1060 860 1040 780 960C700 890 676 800 672 726',0,C.muc,7);g.restore();
 // facial nerve behind, in the back wall
 A(o.vii??.25,()=>{const p='M1300 270C1230 190 1180 90 1150 -60L1130 -400',q='M1160 0C1110 20 1070 60 1034 96';pa(q,0,C.nerD,15);pa(p,0,C.nerD,30);pa(p,0,C.ner,20);pa(q,0,C.ner,8)});
 // tensor tympani: comes from the front, turns on the spoon of bone, goes to the malleus
 A(o.ten??1,()=>{const y0=mix(1330,1318,pull),w=mix(30,40,pull);pa('M1030 1400L1040 1010C1050 950 1090 940 1110 1000L1130 1400Z','#e2c795',C.boneL,5);if(o.ht)A(o.ht,()=>glow(1080,900,260,'#ffc400',.7));
  pa(`M1084 660C${1084+w} 740 ${1084+w+6} 900 1090 ${y0-140}L1076 ${y0-140}C${1070-w} 900 ${1076-w} 740 1076 660Z`,lg(1040,0,1130,0,'#e8746c','#c04743'),C.musD,6);for(const q of[-.5,0,.5])pa(`M1080 690C${1080+q*w*1.5} 780 ${1080+q*w*1.5} 900 1083 1100`,0,'rgba(143,42,44,.55)',4);
  li([[1080,672],[1078,640],[1058,622],[786+mx,560]],'#b9ab90',17);li([[1080,672],[1078,640],[1058,622],[786+mx,560]],'#fff7e8',10);pa('M1168 640C1130 640 1090 652 1072 668C1060 654 1066 628 1086 618C1110 606 1140 612 1168 618Z',C.bone2,C.boneL,5)});
 A(o.v3||0,()=>{const p='M1480 1300C1400 1120 1260 1010 1106 940';pa(p,0,C.nerD,24);pa(p,0,C.ner,15)});
 // stapedius: from the back, out of the pyramid
 const sx=1030,sy=500-st*16;A(o.sta??1,()=>{if(o.hs)A(o.hs,()=>glow(1010,180,220,'#ffc400',.7));pa('M930 70C960 110 984 180 1000 236L1032 236C1050 180 1076 110 1110 90L1090 20L940 20Z',C.bone2,C.boneL,6);const w=mix(17,23,st);pa(`M1012 214C${1012-w} 170 ${1012-w} 100 1016 ${62-st*6}C${1026+w} 100 ${1026+w} 170 1020 214Z`,'#d9605a',C.musD,5);li([[1016,212],[sx,sy-6]],'#b9ab90',14);li([[1016,212],[sx,sy-6]],'#fff7e8',8)});
 // membrane from above: a curve pushed to the inside
 const b=34+mx*1.3,tight=pull;pa(`M650 356Q${668+b*2} 560 672 726`,0,'#6f6496',20);pa(`M650 356Q${668+b*2} 560 672 726`,0,col('#d9d0f2','#ff9d8c',tight*.8),12);
 // handle + head of the malleus, incus, stapes
 const hl=(k,f)=>k>0&&A(k,()=>shadow(f,40,0,'rgba(255,190,30,1)'));
 g.save();g.translate(mx,0);const M='M706 556C730 544 752 540 770 520C780 490 820 476 850 494C880 516 872 560 840 574C806 588 774 574 752 572C734 574 716 576 706 570Z';hl(o.hm,()=>pa(M,'#ffd54a'));pa(M,boneTop(),C.boneL,5);g.restore();
 g.save();g.translate(mx*.8,0);const I='M800 486C790 450 812 410 834 380C830 330 830 270 846 224C860 214 874 226 874 244C876 300 888 340 904 380C930 420 950 456 996 484C1010 494 1006 516 990 516C940 510 900 500 868 500C844 508 812 508 800 486Z';pa(I,boneTop(),C.boneL,5);g.restore();
 g.save();const px=mx*.7;g.translate(px,0);const T=st*.17;g.translate(1152,515);g.rotate(T);g.translate(-1152,-515);const S='M1034 506C1070 460 1110 452 1146 456M1034 520C1070 566 1110 576 1146 572';hl(o.hst,()=>pa(S,0,'#ffd54a',30));pa(S,0,C.boneL,22);pa(S,0,'#fbf0d8',12);rr(1140,440,20,148,9,'#fbf0d8',C.boneL,5);ci(1022,509,19,'#fbf0d8',C.boneL,5);g.restore();
 if(o.over)o.over()}
const boneTop=()=>lg(760,380,960,600,'#fffaf0','#efdcb4','#dcbf88');
