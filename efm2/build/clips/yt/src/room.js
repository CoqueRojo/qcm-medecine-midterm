/* the tympanic cavity as a room: six painted walls in real 3D (WebGL), seen from inside. x = front (+) / back (-), y = up, z = outside (+) / inside (-) */
const RM={L:1.5,H:1,D:1.1},WALLS={
 medial:[[-1,1,-1],[1,1,-1],[1,-1,-1],[-1,-1,-1],1500,1000],front:[[1,1,-1],[1,1,1],[1,-1,1],[1,-1,-1],1100,1000],back:[[-1,1,1],[-1,1,-1],[-1,-1,-1],[-1,-1,1],1100,1000],
 lateral:[[1,1,1],[-1,1,1],[-1,-1,1],[1,-1,1],1500,1000],roof:[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1],1500,1100],floor:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],1500,1100]};
let GLR=null;
const mucosa=(w,h,seed,a='#f7bfb6',b='#e58f88')=>{g.fillStyle=rg(w/2,h/2,80,Math.hypot(w,h)*.56,a,'#f0a9a1',b);g.fillRect(0,0,w,h);const r=rng(seed);g.lineCap='round';for(let i=0;i<16;i++){let x=r()*w,y=r()*h,q=r()*7,l=3.4;for(let j=0;j<7;j++){const nx=x+Math.cos(q)*48,ny=y+Math.sin(q)*48;li([[x,y],[nx,ny]],'rgba(190,60,70,.2)',l);x=nx;y=ny;q+=(r()-.5)*1.3;l*=.82}}};
const edge=(w,h)=>{const e=(x0,y0,x1,y1)=>{g.fillStyle=lg(x0,y0,x1,y1,'rgba(90,25,40,.5)','rgba(90,25,40,.13)','rgba(90,25,40,0)');g.fillRect(0,0,w,h)};e(0,0,150,0);e(w,0,w-150,0);e(0,0,0,150);e(0,h,0,h-150)};
const hole=(x,y,a,b,c0='#4a1622',c1='#8c3b41')=>{el(x,y,a+16,b+16,'#e8938c');el(x,y+4,a+8,b+8,'#fbd9d2');el(x,y,a,b,rg(x,y+b*.3,0,a*1.2,c0,c1),'#b25a56',5)};
const PAINT={
 medial(){mucosa(1500,1000,21);
  // lateral canal and facial canal: two smooth bulges
  const tubeB=(d,w,c1,c2)=>{pa(d,0,'rgba(120,40,50,.35)',w+20);pa(d,0,'#e79a90',w);g.save();g.translate(0,-w*.16);pa(d,0,'#fbd3ca',w*.5);g.restore()};
  tubeB('M210 150C340 84 520 82 640 134',84);tubeB('M1500 150C1200 160 900 214 700 228C520 240 380 262 330 400C300 520 300 700 300 1000',64);
  // promontory
  g.fillStyle='rgba(120,40,50,.28)';g.beginPath();g.ellipse(800,650,310,250,0,0,7);g.fill();el(790,630,292,232,rg(730,560,20,320,'#ffe9e2','#f8c0b6','#e2908a'));
  // oval window with the stapes, round window
  hole(600,360,128,64);el(600,360,112,50,lg(0,310,0,410,'#fffaf0','#e6cd9c'),C.boneL,6);
  g.fillStyle='rgba(120,40,50,.3)';g.beginPath();g.ellipse(446,706,100,86,0,0,7);g.fill();hole(446,700,66,54,'#5b45b8','#8f7be8');el(446,700,58,46,rg(430,684,4,64,'#fff','#d9d0f2','#a898dd'),'#6f6496',5);edge(1500,1000)},
 medialX(){g.fillStyle='#efdcb6';g.fillRect(0,0,1500,1000);g.save();g.translate(-300,-100);g.scale(1.1,1.1);boneTex();g.restore();
  pa('M150 190C250 50 600 40 700 170C760 260 460 300 330 250',0,C.fluD,86);pa('M150 190C250 50 600 40 700 170C760 260 460 300 330 250',0,C.flu,70);
  pa('M1500 150C1200 160 900 214 700 228C520 240 380 262 330 400C300 520 300 700 300 1000',0,C.nerD,40);pa('M1500 150C1200 160 900 214 700 228C520 240 380 262 330 400C300 520 300 700 300 1000',0,C.ner,28);
  pa('M420 340C420 270 760 260 800 340C820 440 740 470 600 470C480 470 420 430 420 340Z',C.flu,C.fluD,10);g.save();g.translate(900,650);const sp=[];for(let i=0;i<=120;i++){const u=i/120,a=Math.PI-u*TAU*2.3,r=mix(270,26,Math.pow(u,.8));sp.push([r*Math.cos(a),r*.86*Math.sin(-a)*-1,mix(120,46,u)])}for(const[a,b]of[[0,52],[50,100],[98,121]]){tube(sp.slice(a,b),C.fluD,20);tube(sp.slice(a,b),C.flu)}g.restore();edge(1500,1000)},
 plexus(){const L=['M780 1000C776 900 770 800 768 730','M768 730C700 690 640 640 600 560','M768 730C760 640 740 560 720 470','M768 730C830 660 880 600 960 560','M768 730C860 720 940 720 1020 760','M690 672C640 700 600 720 570 750','M752 600C800 560 820 520 830 470','M860 640C880 590 880 540 900 500'];for(const d of L)pa(d,0,C.nerD,19);for(const d of L)pa(d,0,C.ner,11)},
 front(){mucosa(1100,1000,31);
  g.fillStyle='rgba(120,40,50,.3)';g.beginPath();g.ellipse(520,820,190,250,.1,0,7);g.fill();el(520,830,172,240,lg(340,0,700,0,'#e2857f','#f6b3aa','#dd7f7a'));
  hole(430,196,84,62);el(430,200,62,42,lg(0,150,0,250,'#e8746c','#b63d3b'),C.musD,5);for(const q of[-18,0,18])li([[384,200+q*.6],[476,200+q*.6]],'rgba(143,42,44,.6)',4);
  hole(470,446,150,104,'#eef8fd','#7fb5d6');el(480,456,96,62,rg(480,460,4,110,'#1d3a5c','#5b94bd','#bfe0f4'));edge(1100,1000)},
 frontX(){g.fillStyle='#efdcb6';g.fillRect(0,0,1100,1000);g.save();g.translate(-300,-100);g.scale(1.1,1.1);boneTex();g.restore();const c='M640 1100C610 920 660 790 560 710C460 640 220 690 -100 620';pa(c,0,C.redD,206);pa(c,0,C.red,186);g.save();g.translate(-24,-30);pa(c,0,'#f07a78',46);g.restore();
  hole(430,196,84,62);el(430,200,62,42,lg(0,150,0,250,'#e8746c','#b63d3b'),C.musD,5);hole(470,446,150,104,'#eef8fd','#7fb5d6');el(480,456,96,62,rg(480,460,4,110,'#1d3a5c','#5b94bd','#bfe0f4'));edge(1100,1000)},
 back(){mucosa(1100,1000,41);hole(520,206,208,136,'#3b5f86','#a9d2ec');g.save();g.beginPath();g.ellipse(520,206,200,128,0,0,7);g.clip();g.fillStyle='#e9cf9f';g.fillRect(300,60,460,300);for(const[x,y,r]of[[420,150,50],[520,200,62],[630,160,46],[440,260,44],[600,276,50],[352,220,34],[690,240,32],[530,96,36]])ci(x,y,r,rg(x-r*.3,y-r*.3,2,r,'#e9f6fd','#7fb2d6'),C.mucD,6);g.restore();
  const f='M880 330C850 480 850 700 850 1000';pa(f,0,'rgba(120,40,50,.3)',100);pa(f,0,'#e79a90',80);g.save();g.translate(-12,0);pa(f,0,'#fbd3ca',34);g.restore();
  g.fillStyle='rgba(120,40,50,.3)';g.beginPath();g.ellipse(690,606,128,92,0,0,7);g.fill();pa('M560 640C590 560 650 520 690 516C740 524 790 580 812 650C740 700 630 700 560 640Z',lg(560,520,812,690,'#fff3e2','#f0b7a8','#d98078'),'#b25a56',5);ci(688,552,17,'#4a1622');li([[688,552],[720,470],[770,420]],'#b9ab90',17);li([[688,552],[720,470],[770,420]],'#fff7e8',9);edge(1100,1000)},
 backX(){g.fillStyle='#efdcb6';g.fillRect(0,0,1100,1000);g.save();g.translate(-300,-100);g.scale(1.1,1.1);boneTex();g.restore();const r=rng(9);for(let i=0;i<26;i++){const x=60+(i%6)*150+r()*50,y=390+Math.floor(i/6)*150+r()*50,q=40+r()*26;if(x>560&&y<760)continue;ci(x,y,q,rg(x-q*.3,y-q*.3,2,q,'#e9f6fd','#7fb2d6'),C.mucD,7)}
  hole(520,206,208,136,'#3b5f86','#a9d2ec');for(const[x,y,r2]of[[420,150,50],[520,200,62],[630,160,46],[440,260,44],[600,276,50]])ci(x,y,r2,rg(x-r2*.3,y-r2*.3,2,r2,'#e9f6fd','#7fb2d6'),C.mucD,6);
  const f='M880 330C850 480 850 700 850 1000';pa('M880 330C900 260 1000 220 1100 210',0,C.nerD,50);pa(f,0,C.nerD,50);pa('M880 330C900 260 1000 220 1100 210',0,C.ner,36);pa(f,0,C.ner,36);
  pa('M560 640C590 560 650 520 690 516C740 524 790 580 812 650C740 700 630 700 560 640Z','#fbe6c8',C.boneL,6);pa('M664 566C640 600 640 640 676 660C716 640 720 600 704 566Z',C.mus,C.musD,5);li([[688,556],[720,470],[770,420]],'#b9ab90',17);li([[688,556],[720,470],[770,420]],'#fff7e8',9);edge(1100,1000)},
 lateral(){mucosa(1500,1000,51);g.fillStyle=lg(0,0,0,240,'#f6e4c4','#efcfae');g.beginPath();g.roundRect(260,0,1000,210,[0,0,90,90]);g.fill();
  el(760,585,392,384,'#e2908a');el(760,582,372,366,'#f9c7be');el(760,580,346,346,rg(700,560,30,370,'#ffffff','#e8e2f6','#bfb3df'),'#8d80b8',9);for(let i=0;i<40;i++){const a=i/40*TAU;li([[760+60*Math.cos(a),600+60*Math.sin(a)],[760+330*Math.cos(a),580+330*Math.sin(a)]],'rgba(120,100,180,.16)',4)}
  g.save();g.translate(1520,0);g.scale(-1,1);
  pa('M700 150C650 90 700 20 790 30C870 44 880 120 830 170C810 200 806 230 804 260C806 380 790 520 768 620C756 650 724 640 726 610C740 500 748 380 740 270L700 262C680 250 690 232 712 234L744 232C746 200 730 180 700 150Z',lg(680,30,860,640,'#fffaf0','#efdcb4','#dcbf88'),C.boneL,8);
  pa('M690 60C640 10 560 10 520 60C480 80 420 70 380 90C370 116 420 130 480 132C540 140 560 190 566 260C570 340 560 400 530 450C540 480 570 474 580 450C616 390 620 320 616 250C620 200 660 190 690 160Z',lg(400,30,690,460,'#fffaf0','#efdcb4','#dcbf88'),C.boneL,8);g.restore();edge(1500,1000)},
 roof(){mucosa(1500,1100,61,'#fbd8cd','#e79a90');edge(1500,1100)},
 roofX(){g.fillStyle='#eb9c9c';g.fillRect(0,0,1500,1100);g.save();g.scale(1.25,1.25);for(const p of RGY){g.strokeStyle='#cc7478';g.lineWidth=100;g.stroke(p);g.strokeStyle='#f7c1bd';g.lineWidth=88;g.stroke(p);g.save();g.translate(0,-15);g.globalAlpha=.55;g.strokeStyle='#ffe0dc';g.lineWidth=16;g.stroke(p);g.restore()}g.restore();g.fillStyle='rgba(127,167,217,.16)';g.fillRect(0,0,1500,1100);const r=rng(5);for(let i=0;i<7;i++){let x=r()*1500,y=r()*1100,q=r()*7;for(let j=0;j<8;j++){const nx=x+Math.cos(q)*70,ny=y+Math.sin(q)*70;li([[x,y],[nx,ny]],'rgba(200,40,60,.55)',11-j);x=nx;y=ny;q+=(r()-.5)*1.2}}edge(1500,1100)},
 floor(){mucosa(1500,1100,71,'#f5b9b3','#dd8a86');el(780,560,400,300,rg(740,500,20,420,'rgba(150,150,215,.65)','rgba(190,140,180,.4)','rgba(230,150,150,0)'));edge(1500,1100)},
 floorX(){g.fillStyle='#efdcb6';g.fillRect(0,0,1500,1100);g.save();g.translate(-300,-100);g.scale(1.1,1.1);boneTex();g.restore();el(780,560,470,370,rg(660,440,30,520,'#a9cbf6','#4a7fd0','#2f5aa6'),C.veinD,14);el(640,420,120,60,'rgba(255,255,255,.35)',0,0,-.5);edge(1500,1100)},
 floorHole(){g.fillStyle='#f3dfb8';g.fill(p2('M0 0H1500V1100H0ZM470 520C480 380 640 300 800 320C960 330 1100 420 1100 570C1090 720 960 820 790 810C610 800 460 690 470 520Z'),'evenodd');g.save();g.translate(0,0);pa('M470 520C480 380 640 300 800 320C960 330 1100 420 1100 570C1090 720 960 820 790 810C610 800 460 690 470 520Z','rgba(244,150,150,.28)',C.boneL,16);g.restore();const r=rng(3);for(let i=0;i<160;i++){const x=r()*1500,y=r()*1100;if(Math.hypot((x-785)/360,(y-565)/280)<1)continue;el(x,y,4+r()*7,3+r()*4,'rgba(190,150,90,.4)')}edge(1500,1100)}};
const RGY=folds(17,-60,1300,-40,980,132,190);
function roomInit(){const c=new OffscreenCanvas(W,H),gl=c.getContext('webgl2',{antialias:true,alpha:false,premultipliedAlpha:false});if(!gl)throw Error('no webgl');
 const sh=(ty,s)=>{const q=gl.createShader(ty);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q},pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es
in vec3 p;in vec2 u;uniform mat4 m;uniform vec3 e;out vec2 v;out float d;void main(){v=u;d=length(p-e);gl_Position=m*vec4(p,1.);}`));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 v;in float d;uniform sampler2D s;uniform float a;out vec4 o;void main(){vec4 c=texture(s,v);float l=clamp(1.2-.034*d*d,.72,1.12);o=vec4(min(c.rgb*l,1.),c.a*a);}`));gl.linkProgram(pr);gl.useProgram(pr);
 const ext=gl.getExtension('EXT_texture_filter_anisotropic'),T={},sv=g;for(const n in PAINT){const w=Object.keys(WALLS).find(k=>n.startsWith(k))||'medial',[,,,,tw0,th]=WALLS[w],q=new OffscreenCanvas(tw0,th);g=q.getContext('2d');g.lineCap=g.lineJoin='round';PAINT[n]();const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,q);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,4);T[n]=x}g=sv;
 const B={};for(const n in WALLS){const q=WALLS[n].slice(0,4).map(([x,y,z])=>[x*RM.L,y*RM.H,z*RM.D]),uv=[[0,0],[1,0],[1,1],[0,1]],d=[];for(const i of[0,1,2,0,2,3])d.push(...q[i],...uv[i]);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);B[n]=b}
 const lp=gl.getAttribLocation(pr,'p'),lu=gl.getAttribLocation(pr,'u');gl.enableVertexAttribArray(lp);gl.enableVertexAttribArray(lu);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 return GLR={c,gl,T,B,lp,lu,um:gl.getUniformLocation(pr,'m'),ua:gl.getUniformLocation(pr,'a'),ue:gl.getUniformLocation(pr,'e')}}
/* v = {e:[x,y,z], yaw (0 = to the inner ear, + = to the front), pitch, fov} */
const axes=v=>{const a=v.yaw,b=v.pitch,f=[Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b)],r=[Math.cos(a),0,Math.sin(a)],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];return{f,r,u}};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function proj(v,p){const{f,r,u}=axes(v),q=[p[0]-v.e[0],p[1]-v.e[1],p[2]-v.e[2]],z=dot(q,f),k=H/2/Math.tan(v.fov/2);return z<.05?null:[W/2+dot(q,r)/z*k,H/2-dot(q,u)/z*k]}
const wall=(n,x,y)=>{const w=WALLS[n],a=x/w[4],b=y/w[5],s=[RM.L,RM.H,RM.D];return[0,1,2].map(i=>((w[0][i]*(1-a)+w[1][i]*a)*(1-b)+(w[3][i]*(1-a)+w[2][i]*a)*b)*s[i])};
function room(v,x={}){const R=GLR||roomInit(),{gl}=R,{f,r,u}=axes(v),k=1/Math.tan(v.fov/2),n=.05,fa=20,e=v.e,V=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,e),-dot(u,e),dot(f,e),1],Q=[k*H/W,0,0,0,0,k,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0],M=new Float32Array(16);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let q=0;q<4;q++)s+=Q[q*4+j]*V[i*4+q];M[i*4+j]=s}
 gl.viewport(0,0,W,H);gl.clearColor(.2,.06,.1,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniformMatrix4fv(R.um,false,M);gl.uniform3f(R.ue,...e);
 const q=(w,t,a)=>{if(a<=.003)return;gl.bindBuffer(gl.ARRAY_BUFFER,R.B[w]);gl.vertexAttribPointer(R.lp,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(R.lu,2,gl.FLOAT,false,20,12);gl.bindTexture(gl.TEXTURE_2D,R.T[t]);gl.uniform1f(R.ua,a);gl.drawArrays(gl.TRIANGLES,0,6)};
 for(const w in WALLS){q(w,w,1);if(PAINT[w+'X'])q(w,w+'X',x[w]||0)}q('medial','plexus',x.plexus||0);q('floor','floorHole',x.hole||0);
 gl.flush();g.drawImage(R.c,0,0)}
