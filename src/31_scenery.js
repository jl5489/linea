/* ===== 3b. 场景模型: 树木、骑楼、甘榜屋、奎笼、捷运、路牌 =====
   树冠用不规则的叶团和羽状叶拼成, 每种树有几个长相; 房子照新山老街和柔佛甘榜屋的实物比例画。 */
Object.assign(Geo.prototype,{
  // 叶团: 半径逐点错落, 底面压平, 轮廓不会是圆球
  clump(x,y,z,rx,ry,rz,m,sd=0,seg=9){const b=this.n,h=4,R=(i,j)=>i===0||i===h?1:.74+.46*hash((j%seg)*7.13+i*3.37+sd*1.91);
    for(let i=0;i<=h;i++)for(let j=0;j<=seg;j++){const a=i/h*PI,t=(j+(i%2)*.5)/seg*TAU,r=R(i,j),n=[Math.sin(a)*Math.cos(t),Math.cos(a),Math.sin(a)*Math.sin(t)];this.vert([x+n[0]*rx*r,y+n[1]*ry*r*(n[1]<0?.45:1),z+n[2]*rz*r],norm([n[0]/rx,n[1]/ry+.1,n[2]/rz]),m);}
    for(let i=0;i<h;i++)for(let j=0;j<seg;j++){const a=b+i*(seg+1)+j,c=a+seg+1;this.i.push(a,c,c+1,a,c+1,a+1);}return this;},
  // 羽状叶: 中轴两侧一排斜尖的小叶, 边缘是锯齿
  frond(o,a,len,rise,drop,wid,m,seg=7){const c=Math.cos(a),s=Math.sin(a),P=(t,w)=>{const r=len*t,y=o[1]+rise*Math.sin(t*2.5)-drop*t*t,q=w*wid*(.35+.65*Math.sin(PI*Math.min(1,t*.8+.16)));return[o[0]+c*r-s*q,y-Math.abs(w)*wid*.42,o[2]+s*r+c*q];};
    for(let k=0;k<seg;k++){const t=k/seg,u=(k+1)/seg;for(const e of[1,-1]){this.quad(P(t,0),P(u,0),P(u,e*.34),P(t,e*.34),m);this.tri(P(t+.01,e*.3),P(u,e*.3),P(Math.min(1.04,u+.11),e),m);}}return this;},
  // 竖直圆弧面片 (拱窗、山墙), 朝 +z
  fan(x,y,z,rx,ry,m,n=7){for(let q=0;q<n;q++){const a=q/n*PI,b=(q+1)/n*PI;this.tri([x,y,z],[x+Math.cos(a)*rx,y+Math.sin(a)*ry,z],[x+Math.cos(b)*rx,y+Math.sin(b)*ry,z],m);}return this;},
  rect(x,y,z,w,h,m,uv){return this.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],m,uv);},
  // 百叶窗: 白框 + 两扇木百叶 (横条是叶片) + 可选拱顶气窗
  louver(x,y,z,w,h,m,arch,lit,lo){if(lo){this.part++;this.rect(x,y-.09,z,w+.24,h+.18+(arch?w*.45:0),M.CWHITE);this.part++;return this.rect(x,y,z+.05,w,h,lit?M.WINLIT:m);}this.part++;this.rect(x,y-.09,z,w+.24,h+.18,M.CWHITE);if(arch){this.part++;this.fan(x,y+h,z+.015,w/2+.12,w/2+.12,M.CWHITE);this.part++;this.fan(x,y+h,z+.03,w/2-.06,w/2-.06,lit?M.WINLIT:M.WINDOW);}
    for(const e of[-1,1]){const X=x+e*w/4;this.part++;this.rect(X,y,z+.03,w/2-.05,h,m);if(lit&&e>0){this.part++;this.rect(X,y+.1,z+.045,w/2-.2,h-.2,M.WINLIT);continue;}for(let k=0;k<3;k++){this.part++;this.rect(X,y+.14+k*(h-.2)/3,z+.045,w/2-.2,(h-.2)/3-.14,m);}}return this;},
  // 两坡瓦顶, 屋脊沿 x
  gableX(x,y,z,w,d,h,m,wall){const a=w/2,b=d/2,p=this.part;this.quad([x-a,y,z+b],[x+a,y,z+b],[x+a,y+h,z],[x-a,y+h,z],m);this.quad([x-a,y,z-b],[x+a,y,z-b],[x+a,y+h,z],[x-a,y+h,z],m);this.part=p+1;for(const e of[-1,1])this.tri([x+e*(a-.15),y,z+b*.94],[x+e*(a-.15),y,z-b*.94],[x+e*(a-.15),y+h*.95,z],wall);this.part=p+2;this.box(x,y+h-.08,z,w+.1,.22,.3,M.WALL4);return this;},
});
// 树干: 从一个分叉点长出几根弯枝
function limbs(g,base,tips,r0,r1){tips.forEach((p,k)=>{const m=[lerp(base[0],p[0],.45),lerp(base[1],p[1],.62),lerp(base[2],p[2],.45)];g.tube([base,m,p],t=>lerp(r0,r1,t),M.TRUNK,5);});}
// 雨树: 伞形大树冠, 枝条向外撑开, 叶层扁平
function rainTree(sd,W,H,lo){const g=new Geo(),sg=lo?6:9,q=k=>hash(sd*13.7+k*5.3),base=[.15,H*.36,0];g.part=1;g.tube([[0,0,0],[.1,H*.18,.05],base],t=>lerp(.42,.27,t),M.TRUNK,7);if(!lo)for(let k=0;k<4;k++){const a=k*PI/2+.4;g.tube([[Math.cos(a)*.75,-.05,Math.sin(a)*.75],[Math.cos(a)*.2,.7,Math.sin(a)*.2]],t=>lerp(.05,.2,t),M.TRUNK,4);}
  const T=[];for(let k=0;k<6;k++){const a=k/6*TAU+q(k)*.7,r=W*(.5+.2*q(k+9));T.push([Math.cos(a)*r,H*(.74+.1*q(k+20)),Math.sin(a)*r]);}g.part=2;limbs(g,base,T,.2,.06);
  T.forEach((p,k)=>{g.part=4+k;g.clump(p[0],p[1]+.15,p[2],W*(.4+.12*q(k+30)),H*(.12+.04*q(k+40)),W*(.36+.12*q(k+50)),k%2?M.LEAF2:M.LEAF,sd+k,sg);});
  g.part=11;g.clump(0,H*.9,0,W*.55,H*.15,W*.5,M.LEAF2,sd+8,sg+1);g.part=12;g.clump(W*.2,H*.83,-W*.1,W*.5,H*.12,W*.52,M.LEAF,sd+9,sg+1);return g;}
// 青龙木: 树形高, 枝叶一簇簇往下垂
function angsana(sd,lo){const g=new Geo(),q=k=>hash(sd*9.1+k*4.7);g.part=1;g.tube([[0,0,0],[.12,1.6,0],[0,3.1,.1]],t=>lerp(.3,.18,t),M.TRUNK,6);const T=[];for(let k=0;k<8;k++){const a=k*2.4+q(k),r=.7+1.15*q(k+3);T.push([Math.cos(a)*r,3.5+k*.42+q(k+6)*.5,Math.sin(a)*r]);}g.part=2;limbs(g,[0,2.5,0],T.slice(0,5),.13,.04);
  T.forEach((p,k)=>{g.part=4+k;const w=.85+.55*q(k+11);g.clump(p[0],p[1],p[2],w,w*.78,w*.9,k%3?M.LEAF:M.LEAF2,sd*3+k,lo?5:8);});if(!lo)for(let k=0;k<6;k++){const p=T[k];g.part=14+k;g.tube([[p[0]*1.5,p[1]-.1,p[2]*1.5],[p[0]*1.72,p[1]-1.1-q(k)*.6,p[2]*1.72]],t=>lerp(.34,.03,t),M.LEAF2,5);}return g;}
// 椰子树 / 油棕 / 大王椰, 只差树干和叶子的比例
function palmTree(o){const g=new Geo(),P=[],n=7;for(let k=0;k<=n;k++){const t=k/n;P.push([o.lean*t*t,o.h*t,0]);}g.part=1;g.tube(P,o.r,M.TRUNK,7);if(o.ring)for(let k=1;k<6;k++){g.part=40+k%2;const t=k/6;g.tube([[o.lean*t*t,o.h*t,0],[o.lean*t*t+.01,o.h*t+.07,0]],o.r(t)+.025,M.TRUNK,7);}
  const O=[o.lean,o.h,0];if(o.shaft){g.part=45;g.tube([[o.lean,o.h-.1,0],[o.lean,o.h+1,0]],t=>lerp(.17,.07,t),M.LEAF2,7);O[1]+=.95;}
  for(let f=0;f<o.n;f++){g.part=2+f;const u=hash(f*3.1+o.sd),up=f%3;g.frond(O,f/o.n*TAU+u*.5,o.len*(.82+.3*u),o.rise*(up?.75:1.7),o.drop*(up===2?1.35:up?.95:.35),o.wid,f%2?M.LEAF:M.LEAF2,o.seg||6);}
  if(o.nut)for(let k=0;k<5;k++){g.part=50+k%3;const a=k*1.3;g.ball(O[0]+Math.cos(a)*.26,O[1]-.24-.1*(k%2),Math.sin(a)*.26,.17,.2,.17,k%2?M.YELLOW:M.LEAF2,6);}return g;}
// 骑楼: 底层五脚基, 上层百叶窗, 立面样式按参数变
function shophouse(o){const g=new Geo(),lo=o.lo,F=o.f,H=3.3,top=H+F*3.4,Z=5;g.part=1;g.box(0,H,0,6,F*3.4,10,M.BODY,M.ROOF);g.part=2;g.box(0,0,-1.3,6,H,7.4,M.WALL4);
  for(const x of[-2.72,2.72]){g.part++;g.box(x,0,4.72,.5,H,.5,M.CWHITE);if(lo)continue;g.part++;g.box(x,0,4.72,.62,.35,.62,M.GREY);g.part++;g.box(x,H-.5,4.72,.66,.22,.62,M.CWHITE);}
  if(o.arch&&!lo){g.part++;for(let q=0;q<8;q++){const a=q/8*PI,b=(q+1)/8*PI,X=t=>Math.cos(t)*2.45,Y=t=>H-1.05+Math.sin(t)*.85;g.quad([X(a),H,4.94],[X(b),H,4.94],[X(b),Y(b),4.94],[X(a),Y(a),4.94],M.BODY);}}
  g.part++;g.box(0,H-.12,4.98,6.08,.26,.4,M.CWHITE);
  for(let f=0;f<F;f++){const y=H+.72+f*3.4;if(o.fin){for(let k=0;k<2;k++){g.part++;g.box(0,y+k*1.75-.2,5.14,5.7,.12,.5,M.CWHITE);}g.part++;g.rect(0,y,5.02,5.4,1.5,M.WINDOW);for(let k=0;k<4;k++){g.part++;g.rect(-2.02+k*1.35,y+.08,5.04,1.16,1.34,(k+f)%3?M.GLASS:M.WINLIT);}}
    else for(let k=0;k<3;k++){const x=-1.92+k*1.92;g.louver(x,y,5.03,1.08,1.72,o.sh,o.win,(k+f*2)%4===1,lo);if(!o.win&&!lo){g.part++;g.box(x,y+2.02,5.08,1.4,.14,.2,M.CWHITE);}}
    for(const x of[-2.88,-.96,.96,2.88])if(!o.fin&&!lo){g.part++;g.box(x,H+f*3.4+.2,5.03,.2,3.1,.1,M.CWHITE);}
    g.part++;g.box(0,H+(f+1)*3.4-.16,5.04,6.1,.22,.3,M.CWHITE);}
  if(o.roof){g.part=90;g.gableX(0,top,0,6,10.8,2,M.ROOF,M.BODY);}
  if(o.para){g.part=94;g.box(0,top,4.85,6.1,.85,.3,M.BODY);if(!lo)for(let k=0;k<7;k++){g.part=95+k%2;g.box(-2.55+k*.85,top+.12,5.02,.3,.55,.06,M.CWHITE);}g.part=97;g.box(0,top+.85,4.85,6.25,.18,.5,M.CWHITE);}
  if(o.ped){g.part=98;g.box(0,top+.9,4.85,3.3,.75,.3,M.BODY);g.part=99;g.fan(0,top+1.65,5.01,1.65,1.05,M.BODY,9);g.fan(0,top+1.65,4.7,1.65,1.05,M.BODY,9);if(!lo){g.part=100;g.fan(0,top+1.65,5.03,.62,.62,M.CWHITE,8);for(const x of[-2.9,2.9]){g.part=101;g.box(x,top+.9,4.85,.42,.9,.42,M.CWHITE);g.part=102;g.ball(x,top+2,4.85,.26,.3,.26,M.CWHITE,7);}}}
  // 铺面: 折叠门、货架灯、招牌横匾、冷气机
  g.part=110;g.rect(-1.35,0,2.42,2.5,2.7,o.sh);if(!lo)for(let k=0;k<4;k++){g.part=111+k%2;g.rect(-2.28+k*.62,.1,2.44,.52,2.5,o.sh);}g.part=113;g.rect(1.4,.75,2.42,2.4,1.9,M.WINLIT);g.part=114;g.box(1.4,0,2.7,2.5,.8,.6,M.WOOD);
  g.part=116;g.box(0,H-.98,4.62,4.4,.84,.12,M.GATE);g.part=117;g.rect(0,H-.94,4.7,4.2,.76,M.TXH,[1,1,0,1,0,0,1,0]);
  if(lo){if(o.awn){g.part=118;g.quad([-3,H,5.2],[3,H,5.2],[3,H-.74,6.55],[-3,H-.74,6.55],M.AWNING);}return g;}
  if(o.awn){for(let k=0;k<6;k++){g.part=118+k%2;const x=-3+k;g.quad([x,H,5.2],[x+1,H,5.2],[x+1,H-.62,6.55],[x,H-.62,6.55],k%2?M.CWHITE:M.AWNING);g.quad([x,H-.62,6.55],[x+1,H-.62,6.55],[x+1,H-.86,6.56],[x,H-.86,6.56],k%2?M.CWHITE:M.AWNING);}}
  if(o.ac)for(const[x,y]of o.ac){g.part=121;g.box(x,y,5.3,.85,.6,.4,M.CWHITE);g.part=122;g.rect(x-.12,y+.08,5.51,.46,.44,M.GREY);}
  g.part=124;g.tube([[2.92,H,5.12],[2.92,top,5.12]],.05,M.GREY,4);g.part=125;for(const[x,c]of[[-2,M.TRUNK],[2.2,M.CROOF]]){g.box(x,0,5.35,.42,.38,.42,c);g.clump(x,.62,5.35,.42,.45,.42,M.LEAF,x+3,7);}return g;}
// 甘榜屋: 高脚、陡坡大屋顶、前廊和石阶
function kampung(o){const g=new Geo(),F=1.55;for(const x of[-3.2,-1.1,1.1,3.2])for(const z of[-2.3,0,2.3]){g.part=1;g.tube([[x,.18,z],[x,F,z]],.11,M.TRUNK,4);g.part=2;g.box(x,0,z,.42,.2,.42,M.GREY);}
  g.part=3;g.box(0,F,0,7,.2,5.2,M.TRUNK);g.part=4;g.box(0,F+.2,-.5,6.6,2.3,4,o.wall);for(let k=0;k<4;k++){g.part=5+k%2;g.rect(0,F+.35+k*.55,1.515,6.5,.5,o.wall);}
  for(const x of[-2.2,2.2])g.louver(x,F+.75,1.53,1.05,1.3,o.sh,0,x>0);g.part+=1;g.rect(0,F+.2,1.54,.95,2,M.DOOR);
  g.part=40;g.box(0,F+.95,2.45,6.8,.09,.09,M.CWHITE);for(let k=0;k<12;k++){const x=-3.3+k*.6;if(Math.abs(x)<.7)continue;g.part=41+k%2;g.box(x,F+.2,2.45,.07,.78,.07,M.CWHITE);}for(const x of[-3.3,-.85,.85,3.3]){g.part=43;g.box(x,F+.2,2.45,.13,2.3,.13,M.TRUNK);}
  g.part=50;g.gableX(0,F+2.45,.1,8,6.6,2.7,o.roof,o.wall);for(const e of[-1,1]){g.part=54;g.tube([[e*4,F+2.4,3.4],[e*4,F+5.25,.1]],.09,M.CWHITE,4);g.tube([[e*4,F+2.4,-3.2],[e*4,F+5.25,.1]],.09,M.CWHITE,4);g.part=55;g.tube([[e*4,F+5.1,.1],[e*4,F+5.8,.1]],t=>lerp(.09,.02,t),M.CWHITE,4);}
  for(let k=0;k<5;k++){g.part=60+k%2;g.box(0,0,2.9+k*.32,1.5,F-.05-k*.3,.32,M.GREY);}return g;}
// 四种骑楼立面。名字后面带 _ 的是远处用的简模
const SHOP={shop:{f:1,sh:M.DOOR,roof:1,awn:1,ac:[[2.1,3.45]]},shop1:{f:1,sh:M.GREEN,arch:1,win:1,para:1,ped:1},shop2:{f:2,sh:M.BLUE,win:1,para:1,arch:1,ped:1},shop3:{f:2,fin:1,sh:M.GREY,para:1,awn:1,ac:[[-2,6.35],[1.4,6.35],[2.2,3.4]]}};
const PALM={palm:{sd:1,lean:1.3,h:7.2,r:t=>lerp(.23,.11,t)+(t<.05?.1:0),n:11,len:3.3,rise:.8,drop:2.2,wid:.72,nut:1,ring:1},palm1:{sd:7,lean:.35,h:8.6,r:t=>lerp(.2,.1,t),n:10,len:2.9,rise:1,drop:2.5,wid:.66,nut:1,ring:1}},FARP={nut:0,ring:0,seg:3};
Object.assign(MESH,{
  tree:()=>rainTree(1,3.1,5.4),tree1:()=>rainTree(5,2.5,6.2),tree2:()=>angsana(2),tree_:()=>rainTree(1,3.1,5.4,1),tree1_:()=>rainTree(5,2.5,6.2,1),tree2_:()=>angsana(2,1),
  // 鸡蛋花: 光秃分叉的枝, 顶端一撮叶和白花
  tree3(){const g=new Geo();g.part=1;g.tube([[0,0,0],[.06,.9,0]],t=>lerp(.17,.13,t),M.TRUNK,6);for(let k=0;k<5;k++){const a=k/5*TAU+.3,r=.75+.35*hash(k),y=2+.6*hash(k+4),p=[Math.cos(a)*r,y,Math.sin(a)*r];g.part=2;g.tube([[.06,.85,0],[p[0]*.6,y*.68,p[2]*.6],p],t=>lerp(.11,.07,t),M.TRUNK,5);g.part=4+k;g.clump(p[0],y+.16,p[2],.68,.42,.66,k%2?M.LEAF:M.LEAF2,k+2,8);for(let f=0;f<3;f++){g.part=12+f;const b=f*2.1+k;g.ball(p[0]+Math.cos(b)*.36,y+.52,p[2]+Math.sin(b)*.36,.12,.08,.12,f%2?M.YELLOW:M.CWHITE,5);}}return g;},
  palm:()=>palmTree(PALM.palm),palm1:()=>palmTree(PALM.palm1),palm_:()=>palmTree({...PALM.palm,...FARP}),palm1_:()=>palmTree({...PALM.palm1,...FARP}),
  palm2:()=>palmTree({sd:4,lean:0,h:3,r:t=>.36+.05*Math.sin(t*40),n:14,len:3.6,rise:1.7,drop:1.7,wid:.62,ring:1}),           // 油棕
  palm3:()=>palmTree({sd:9,lean:0,h:6.4,r:t=>.24+.06*Math.sin(t*PI),n:9,len:2.6,rise:.9,drop:1.9,wid:.55,shaft:1}),            // 大王椰
  // 香蕉树: 宽大的叶片带裂口
  banana(){const g=new Geo();g.part=1;g.tube([[0,0,0],[.05,1.9,0]],t=>lerp(.2,.12,t),M.LEAF2,6);for(let f=0;f<7;f++){g.part=2+f;const a=f*2.4,len=1.9+.5*hash(f),c=Math.cos(a),s=Math.sin(a),P=(t,w)=>{const r=len*t,q=w*.36*Math.sin(PI*Math.min(1,t*.85+.13));return[c*r-s*q,1.8+1.5*Math.sin(t*2.2)-1.1*t*t*(f%2?1.5:.7)-Math.abs(w)*.09,s*r+c*q];};for(let k=0;k<5;k++)for(const e of[1,-1])g.quad(P(k/5,0),P(k/5+.2,0),P(k/5+.17,e),P(k/5+.02,e),f%2?M.LEAF:M.LEAF2);}g.part=12;g.tube([[.1,1.9,.1],[.5,1.7,.3],[.55,1.2,.35]],.05,M.LEAF,4);g.part=13;g.clump(.55,1.45,.33,.22,.3,.22,M.YELLOW,3,6);return g;},
  fern(){const g=palmTree({sd:3,lean:.15,h:2.6,r:t=>lerp(.17,.12,t),n:12,len:2.1,rise:.75,drop:1.1,wid:.42,seg:6});return g;},
  // 南洋杉: 一层层上翘的枝, 边缘带刺
  pine(){const g=new Geo();g.part=1;g.tube([[0,0,0],[0,6.2,0]],t=>lerp(.17,.03,t),M.TRUNK,6);for(let k=0;k<7;k++){const y=1.2+k*.74,r=1.85*(1-k/7.6),n=9;g.part=2+k;for(let j=0;j<n;j++){const a=(j+k*.5)/n*TAU,w=.3,P=(t,q)=>[Math.cos(a+q)*r*t,y+.62*t*t*(k%2?.8:.35)+(1-t)*.42,Math.sin(a+q)*r*t];const m=(j+k)%2?M.LEAF:M.LEAF2;g.tri([0,y+.55,0],P(.72,-w),P(1,0),m);g.tri([0,y+.55,0],P(1,0),P(.72,w),m);}}return g;},
  bush(){const g=new Geo();[[0,.3,0,.8,.62,.7],[.65,.22,.25,.5,.42,.5],[-.6,.2,-.15,.52,.4,.46]].forEach((q,k)=>{g.part=1+k;g.clump(...q,k%2?M.LEAF2:M.LEAF,k+1,8);});return g;},
  // 大红花丛 / 九重葛
  bush2(){const g=new Geo();[[0,.42,0,.85,.75,.7],[.6,.25,.2,.52,.5,.5]].forEach((q,k)=>{g.part=1+k;g.clump(...q,k?M.LEAF2:M.LEAF,k+6,8);});for(let k=0;k<9;k++){const a=k*2.4,r=.35+.45*hash(k);g.part=5+k%3;g.ball(Math.cos(a)*r,.5+.55*hash(k+3),Math.sin(a)*r,.13,.12,.13,k%4?M.RED:M.YELLOW,5);}return g;},
  shop:()=>shophouse(SHOP.shop),shop_:()=>shophouse({...SHOP.shop,lo:1}),
  shop1:()=>shophouse(SHOP.shop1),shop1_:()=>shophouse({...SHOP.shop1,lo:1}),
  shop2:()=>shophouse(SHOP.shop2),shop2_:()=>shophouse({...SHOP.shop2,lo:1}),
  shop3:()=>shophouse(SHOP.shop3),shop3_:()=>shophouse({...SHOP.shop3,lo:1}),
  // 陈旭年街口的红屋: 白线脚、转角八角阳台
  redhouse(){const g=new Geo(),W=15,H=8.2;g.part=1;g.box(0,0,0,W,H,10,M.GATE,M.ROOF);g.part=2;g.box(0,0,.06,W+.2,.6,10.1,M.CWHITE);g.part=3;g.box(0,3.9,.08,W+.2,.35,10.2,M.CWHITE);g.part=4;g.box(0,H,.1,W+.6,.4,10.6,M.CWHITE);
    for(let k=0;k<6;k++){const x=-4.6+k*2.3;g.louver(x,1.1,5.03,1.05,1.75,k%2?M.GREEN:M.DOOR,1,k===2);g.louver(x,4.8,5.03,1.05,1.9,M.GREEN,1,k===4);g.part++;g.box(x+1.15,.6,5.06,.22,H-.6,.14,M.CWHITE);}
    g.part=200;const a=W/2+.8,b=5.9,r=3.2,y=H+.4,e=W/2-3.6;g.quad([-a,y,b],[a,y,b],[e,y+r,0],[-e,y+r,0],M.ROOF);g.quad([-a,y,-b],[a,y,-b],[e,y+r,0],[-e,y+r,0],M.ROOF);g.part=201;g.tri([a,y,b],[a,y,-b],[e,y+r,0],M.ROOF);g.tri([-a,y,b],[-a,y,-b],[-e,y+r,0],M.ROOF);
    const cx=-W/2-.2,cz=4.6,O=(q,R,Y)=>[cx+Math.cos(q/8*TAU+.39)*R,Y,cz+Math.sin(q/8*TAU+.39)*R];
    for(let q=0;q<8;q++){g.part=210+q;const m=(q%2)?M.CWHITE:M.GATE;g.quad(O(q,2.3,3.7),O(q+1,2.3,3.7),O(q+1,2.3,4.1),O(q,2.3,4.1),M.CWHITE);g.quad(O(q,2.2,4.1),O(q+1,2.2,4.1),O(q+1,2.2,5.1),O(q,2.2,5.1),m);g.tube([O(q,2.15,q%2?0:4.1),O(q,2.15,H+.2)],.15,M.CWHITE,5);g.part=220+q%2;g.tri(O(q,2.75,H+.2),O(q+1,2.75,H+.2),[cx,H+2.9,cz],M.ROOF);g.part=230;g.quad(O(q,2.6,H-.3),O(q+1,2.6,H-.3),O(q+1,2.6,H+.2),O(q,2.6,H+.2),M.CWHITE);}
    g.part=232;g.tube([[cx,H+2.7,cz],[cx,H+4,cz]],t=>lerp(.12,.02,t),M.CWHITE,5);return g;},
  hut:()=>kampung({wall:M.WOOD,sh:M.DOOR,roof:M.ROOF}),hut1:()=>kampung({wall:M.CWHITE,sh:M.BLUE,roof:M.WALL2}),hut2:()=>kampung({wall:M.WALL3,sh:M.CWHITE,roof:M.GREY}),
  // 奎笼: 海上木桩平台, 棚屋、吊网和栈桥
  kelong(){const g=new Geo();for(let x=-9;x<=9;x+=3)for(const z of[-4,0,4]){g.part=1;g.tube([[x,-1,z],[x+.1,2.4+(z&&x%2?1:0),z]],.13,M.TRUNK,4);}g.part=2;g.box(0,2,0,19,.22,9,M.WOOD);for(let k=0;k<6;k++){g.part=3+k%2;g.box(-7.9+k*3.16,2.22,0,3.05,.03,8.9,M.WOOD);}
    g.part=6;g.box(-3.5,2.25,-.6,7.5,2.3,5,M.WALL3);g.part=7;g.gableX(-3.5,4.5,-.6,8.6,6.2,1.7,M.GREY,M.WALL3);g.part=11;g.box(5,2.25,-1.4,4,2,3,M.WOOD);g.part=12;g.gableX(5,4.2,-1.4,4.8,3.9,1.2,M.ROOF,M.WOOD);g.part=15;g.rect(-5.4,2.9,1.93,1.2,1.1,M.WINLIT);g.part=16;g.rect(-2.6,2.25,1.93,1,2,M.DOOR);
    for(const x of[2.5,8]){g.part=17;g.tube([[x,2,4],[x+(x<5?-1.6:1.6),6.4,6]],.07,M.TRUNK,4);}g.part=18;g.tube([[.9,6.4,6],[9.6,6.4,6]],.05,M.TRUNK,4);g.part=19;g.quad([1.6,1.2,5.4],[9,1.2,5.4],[9.4,4.6,6],[1.2,4.6,6],M.GREY);for(let k=0;k<12;k++){g.part=20;const x=10.5+k*2;g.tube([[x,-1,0],[x,2.1,0]],.09,M.TRUNK,4);}g.part=21;g.box(21,1.95,0,23,.14,1.3,M.WOOD);return g;},
  // 渔船: 高翘船头, 驾驶棚, 蓝红线条
  boat2(){const g=new Geo(),S=[[-3.4,.75,.95],[-1.5,.95,.7],[.8,1.05,.72],[2.6,.75,1.05],[4,.06,1.75]];for(let k=0;k<4;k++){const[a,w,y]=S[k],[b,v,u]=S[k+1];for(const e of[1,-1]){g.part=1;g.quad([e*w*.6,-.3,a],[e*v*.6,-.3,b],[e*v*.92,u*.55,b],[e*w*.92,y*.55,a],M.BLUE);g.part=2;g.quad([e*w*.92,y*.55,a],[e*v*.92,u*.55,b],[e*v,u*.85,b],[e*w,y*.85,a],M.CWHITE);g.part=3;g.quad([e*w,y*.85,a],[e*v,u*.85,b],[e*v,u,b],[e*w,y,a],M.RED);}g.part=4;g.quad([-w*.95,y*.8,a],[w*.95,y*.8,a],[v*.95,u*.8,b],[-v*.95,u*.8,b],M.WOOD);}g.part=5;g.quad([-.75,0,-3.4],[.75,0,-3.4],[.75,.95,-3.4],[-.75,.95,-3.4],M.CWHITE);
    g.part=6;g.box(0,.6,-1.7,1.3,1.6,1.9,M.CWHITE);g.part=7;g.box(0,2.2,-1.5,1.7,.1,2.7,M.GREEN);g.part=8;g.rect(0,1.35,-.74,1,.6,M.WINDOW);g.part=9;g.tube([[0,.7,1],[0,3.6,1]],.05,M.TRUNK,4);g.tube([[0,3.4,1],[0,1.5,3.4]],.025,M.POLE,3);g.part=10;g.tri([0,3.5,1],[0,3,1],[.02,3.25,.2],M.RED);return g;},
  // 路边摊: 遮阳伞、推车、塑料椅
  stall(){const g=new Geo();g.part=1;g.box(0,.35,0,2.6,.85,1.1,M.GREY);g.part=2;g.box(0,1.2,-.2,2.5,.55,.6,M.GLASS);g.part=3;g.box(0,.45,.58,2.4,.6,.04,M.RED);for(const x of[-.9,.9]){g.part=4;g.tube([[x-.06,.32,.6],[x+.06,.32,.6]],.3,M.BLACK,8,1);}g.part=5;g.tube([[0,0,-.1],[0,3,-.1]],.045,M.POLE,4);
    for(let k=0;k<8;k++){g.part=6+k%2;const a=k/8*TAU,b=(k+1)/8*TAU;g.tri([Math.cos(a)*2,2.45,Math.sin(a)*2-.1],[Math.cos(b)*2,2.45,Math.sin(b)*2-.1],[0,3.15,-.1],k%2?M.CWHITE:M.AWNING);}for(const[x,z,c]of[[-2.4,.9,M.RED],[-1.9,2,M.BLUE],[2.3,1.2,M.RED]]){g.part=9;g.box(x,.4,z,.42,.05,.42,c);g.box(x,.45,z-.2,.42,.45,.05,c);for(const e of[-.17,.17]){g.box(x+e,0,z-.17,.05,.4,.05,c);g.box(x+e,0,z+.17,.05,.4,.05,c);}}g.part=11;g.tube([[-2.1,.7,1.45],[-2.1,.74,1.45]],.5,M.CWHITE,9,1);g.tube([[-2.1,0,1.45],[-2.1,.7,1.45]],.05,M.POLE,4);return g;},
  // 新柔捷运高架: 一节 12 米
  rts(){const g=new Geo();g.part=1;g.tube([[0,-2,0],[0,9,0]],1,M.CWHITE,8);g.part=2;g.quad([-1,8,.9],[1,8,.9],[3.3,10.4,.9],[-3.3,10.4,.9],M.CWHITE);g.quad([-1,8,-.9],[1,8,-.9],[3.3,10.4,-.9],[-3.3,10.4,-.9],M.CWHITE);for(const e of[-1,1])g.quad([e,8,.9],[e,8,-.9],[e*3.3,10.4,-.9],[e*3.3,10.4,.9],M.CWHITE);g.part=3;g.box(0,10.4,0,5,1.3,12.1,M.CWHITE);g.part=4;g.box(0,11.7,0,8,.3,12.1,M.CWHITE);for(const x of[-3.9,3.9]){g.part=5;g.box(x,12,0,.16,1,12.1,M.CWHITE);}return g;},
  train(){const g=new Geo();g.part=1;g.box(0,.5,0,2.7,1,17.6,M.RED);g.part=2;g.box(0,1.5,0,2.8,1.9,17.6,M.CWHITE);g.part=3;g.box(0,3.4,0,2.3,.35,17,M.GREY);for(const x of[-1.42,1.42]){for(let k=0;k<4;k++){g.part=4+k;const z=-6.6+k*4.4;g.quad([x,1.9,z-1.4],[x,1.9,z+1.4],[x,2.95,z+1.4],[x,2.95,z-1.4],M.GLASS);g.part=8+k;g.quad([x,.6,z+1.65],[x,.6,z+2.75],[x,3.1,z+2.75],[x,3.1,z+1.65],M.BLUE);}}for(const z of[-8.83,8.83]){g.part=13;g.rect(0,1.9,z,2.2,1.2,M.BLACK);g.part=14;g.rect(-.9,1,z,.5,.22,M.HEAD);g.rect(.9,1,z,.5,.22,M.HEAD);}return g;},
  // 岔路分流鼻端: 黄黑防撞桶
  nose(){const g=new Geo();for(let k=0;k<3;k++){g.part=1+k*3;const z=-.6+k*1.3,r=.42+k*.1;g.tube([[0,0,z],[0,.45,z]],r,M.YELLOW,9);g.part=2+k*3;g.tube([[0,.45,z],[0,.75,z]],r,M.BLACK,9);g.part=3+k*3;g.tube([[0,.75,z],[0,1.15,z]],r,M.YELLOW,9,1);}g.part=12;g.tube([[0,1.1,1.6],[0,2.4,1.6]],.06,M.POLE,5);g.part=13;g.quad([0,1.9,1.5],[.8,2.7,1.5],[0,3.5,1.5],[-.8,2.7,1.5],M.YELLOW);for(const e of[-1,1]){g.part=15+e;g.tri([e*.5,2.7,1.48],[e*.12,3,1.48],[e*.12,2.4,1.48],M.BLACK);}return g;},
  chevR:()=>chev(1),chevL:()=>chev(-1),
  // 坑洞: 碎裂的边, 深色底
  hole(){const g=new Geo(),n=11,P=(k,r,y)=>{const a=k%n/n*TAU,q=r*(.78+.44*hash(k%n*3.3));return[Math.cos(a)*q*.9,y,Math.sin(a)*q*1.15];};for(let k=0;k<n;k++){g.part=1;g.quad(P(k,1.12,.01),P(k+1,1.12,.01),P(k+1,.8,.035),P(k,.8,.035),M.GREY);g.part=2;g.tri([0,.02,0],P(k,.8,.04),P(k+1,.8,.04),M.BLACK);}g.part=3;for(let k=0;k<4;k++){const a=k*1.7+.5,c=Math.cos(a),s=Math.sin(a);g.quad([c,.02,s],[c*1.75-.1*s,.02,s*1.75],[c*1.75+.1*s,.02,s*1.75+.05],[c*1.02-s*.1,.02,s+c*.1],M.BLACK);}return g;},
  // 霓虹城: 悬浮全息柱、数据拱门、分段发光塔
  holo(){const g=new Geo();g.part=1;g.tube([[0,0,0],[0,.5,0]],t=>lerp(.7,.5,t),M.POLE,8,1);g.part=2;g.tube([[0,.5,0],[0,.62,0]],.42,M.NEON2,8,1);for(let k=0;k<4;k++){g.part=3+k;const y=1.5+k*.95,r=.9-k*.12,Q=[];for(let j=0;j<=6;j++){const a=j/6*TAU+k*.5;Q.push([Math.cos(a)*r,y,Math.sin(a)*r]);}g.tube(Q,.06,k%2?M.NEON1:M.NEON2,4);}g.part=8;g.tri([0,5.6,0],[.45,4.9,0],[-.45,4.9,0],M.NEON2);g.tri([0,4.2,0],[.45,4.9,0],[-.45,4.9,0],M.NEON1);g.tri([0,5.6,0],[0,4.9,.45],[0,4.9,-.45],M.NEON2);g.tri([0,4.2,0],[0,4.9,.45],[0,4.9,-.45],M.NEON1);return g;},
  ringway(){const g=new Geo(),P=[[-9.7,0,0],[-11.2,4.6,0],[-7.6,9.4,0],[7.6,9.4,0],[11.2,4.6,0],[9.7,0,0]];g.part=1;g.tube(P,.5,M.WALL4,4);for(const z of[-.55,.55]){g.part=2;g.tube(P.map(p=>[p[0]*.955,p[1]*.965,z]),.09,M.NEON2,4);}for(let k=0;k<5;k++){g.part=4+k%2;g.box(-4.8+k*2.4,9.75,0,1.7,.5,.5,k%2?M.NEON1:M.NEON2);}return g;},
  tower2(){const g=new Geo();[[1,0,.62],[.78,.62,.24],[.5,.86,.14]].forEach(([w,y,h],k)=>{g.part=1+k;g.box(0,y,0,w,h,w,M.BODY,M.ROOF);g.part=5+k;g.box(0,y+h-.006,0,w+.03,.008,w+.03,k%2?M.NEON1:M.NEON2);});for(const x of[-.505,.505])for(const z of[-.505,.505]){g.part=9;g.box(x,0,z,.025,.62,.025,x*z>0?M.NEON2:M.NEON1);}g.part=11;g.tube([[0,1,0],[0,1.22,0]],t=>lerp(.02,.004,t),M.NEON1,4);return g;},
});
function chev(d){const g=new Geo();for(const x of[-.7,.7]){g.part=1;g.box(x,0,0,.1,1.2,.1,M.POLE);}g.part=2;g.box(0,1,0,2.1,1.25,.08,M.YELLOW);for(const o of[-.5,.35]){g.part=o<0?3:4;const X=x=>d*(x+o);for(const e of[1,-1])g.quad([X(-.25),1.625+e*.52,-.06],[X(.08),1.625+e*.52,-.06],[X(.5),1.625,-.06],[X(.17),1.625,-.06],M.BLACK);}return g;}

