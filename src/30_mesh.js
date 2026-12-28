/* ===== 3. 建模 =====
   顶点格式: 位置3 法线3 材质1 部件号1 局部uv2。
   部件号不同的地方, 描边着色器会自动画线 —— 车门缝、窗框都是这么来的。 */
class Geo{
  constructor(){this.v=[];this.i=[];this.part=1;}
  get n(){return this.v.length/10;}
  vert(p,n,m,u=0,w=0){this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],m,this.part,u,w);return this.n-1;}
  quad(a,b,c,d,m,uv){const n=norm(cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[d[0]-a[0],d[1]-a[1],d[2]-a[2]]));
    const k=this.n,U=uv||[0,0,1,0,1,1,0,1];[a,b,c,d].forEach((p,i)=>this.vert(p,n,m,U[i*2],U[i*2+1]));this.i.push(k,k+1,k+2,k,k+2,k+3);return this;}
  tri(a,b,c,m){const n=norm(cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]])),k=this.n;[a,b,c].forEach(p=>this.vert(p,n,m));this.i.push(k,k+1,k+2);return this;}
  // uv 用真实尺寸, 立面窗格按米数铺
  box(x,y,z,w,h,d,m,top){const X=w/2,Z=d/2,p=(a,b,c)=>[x+a*X,y+b*h,z+c*Z],t=top===undefined?m:top;
    this.quad(p(-1,0,1),p(1,0,1),p(1,1,1),p(-1,1,1),m,[0,0,w,0,w,h,0,h]);this.quad(p(1,0,-1),p(-1,0,-1),p(-1,1,-1),p(1,1,-1),m,[0,0,w,0,w,h,0,h]);
    this.quad(p(1,0,1),p(1,0,-1),p(1,1,-1),p(1,1,1),m,[0,0,d,0,d,h,0,h]);this.quad(p(-1,0,-1),p(-1,0,1),p(-1,1,1),p(-1,1,-1),m,[0,0,d,0,d,h,0,h]);
    this.quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),t);this.quad(p(-1,0,-1),p(1,0,-1),p(1,0,1),p(-1,0,1),t);return this;}
  // 沿任意折线的圆管
  tube(path,rad,m,seg=7,cap){const base=this.n;
    path.forEach((c,k)=>{const a=path[Math.max(0,k-1)],b=path[Math.min(path.length-1,k+1)],f=norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
      const u=norm(cross(f,Math.abs(f[1])>.9?[1,0,0]:[0,1,0])),v=cross(f,u),r=typeof rad==='function'?rad(k/(path.length-1)):rad;
      for(let j=0;j<=seg;j++){const t=j/seg*TAU,n=[0,1,2].map(q=>u[q]*Math.cos(t)+v[q]*Math.sin(t));this.vert([0,1,2].map(q=>c[q]+n[q]*r),n,m,j/seg,k);}});
    for(let k=0;k<path.length-1;k++)for(let j=0;j<seg;j++){const a=base+k*(seg+1)+j,b=a+seg+1;this.i.push(a,a+1,b+1,a,b+1,b);}
    if(cap)for(const k of[0,path.length-1]){const c0=this.vert(path[k],k?[0,1,0]:[0,-1,0],m);for(let j=0;j<seg;j++)this.i.push(c0,base+k*(seg+1)+j,base+k*(seg+1)+j+1);}
    return this;}
  ball(x,y,z,rx,ry,rz,m,seg=10){const b=this.n,h=seg>>1;
    for(let i=0;i<=h;i++)for(let j=0;j<=seg;j++){const a=i/h*PI,t=j/seg*TAU,n=[Math.sin(a)*Math.cos(t),Math.cos(a),Math.sin(a)*Math.sin(t)];this.vert([x+n[0]*rx,y+n[1]*ry,z+n[2]*rz],norm([n[0]/rx,n[1]/ry,n[2]/rz]),m);}
    for(let i=0;i<h;i++)for(let j=0;j<seg;j++){const a=b+i*(seg+1)+j,c=a+seg+1;this.i.push(a,c,c+1,a,c+1,a+1);}return this;}
}

/* ---- 车身: 一条连续型面, 从门槛经腰线、车窗到车顶中线, 再镜像 ---- */
function buildCar(o){
  const g=new Geo(),B=M.BODY,L=o.len/2,R=o.wr,ax=o.axle;
  const top=curve(...o.top),belt=curve(...o.belt),wid=curve(...o.width),roof=curve(...o.roof);
  const archR=R+.055;
  const lift=o.lift||0,sill=z=>{let y=.215+lift;for(const c of ax){const d=Math.abs(z-c);if(d<archR)y=Math.max(y,R+Math.sqrt(archR*archR-d*d));}return y;};
  // 站位: 均匀 + 轮拱加密 + 所有分缝处
  let zs=[];for(let z=-L;z<=L+1e-6;z+=.11)zs.push(z);
  for(const c of ax)for(let k=0;k<=12;k++)zs.push(c+Math.cos(k/12*PI)*archR,c+Math.cos(k/12*PI)*(archR+.004));
  zs.push(...o.cuts,-L,L);
  zs=[...new Set(zs.filter(z=>z>=-L&&z<=L).map(z=>+z.toFixed(4)))].sort((a,b)=>a-b).filter((z,i,a)=>!i||z-a[i-1]>.0025);
  const side=y=>y<.62?lerp(.93,1,smooth(.15,.62,y)):lerp(1,.955,smooth(.62,1.05,y));
  const sect=z=>{const w=wid(z),b=belt(z),t=Math.max(top(z),b+.012),s=Math.min(sill(z),b-.05),gh=t-b,q=smooth(.05,.32,gh),p=[];
    for(const f of[0,.13,.42,.72,1]){const y=lerp(s,b,f);p.push([w*side(y),y]);}
    const sx=w*.9,sy=b+Math.min(.014,gh*.4),rx=lerp(w*.74,roof(z),q),ry=t-lerp(gh*.32,.055,q);
    p.push([sx,sy],[lerp(sx,rx,.09),lerp(sy,ry,.09)],[lerp(sx,rx,.55)+.018*q,lerp(sy,ry,.55)],[lerp(sx,rx,.9),lerp(sy,ry,.9)],[rx,ry],[rx*.62,t-lerp(gh*.08,.014,q)],[0,t]);
    return p;};
  const S=zs.map(sect),N=S[0].length;
  // 平滑法线
  const nrm=S.map((s,i)=>s.map((p,k)=>{
    const a=S[Math.max(0,i-1)][k],b=S[Math.min(S.length-1,i+1)][k],za=zs[Math.max(0,i-1)],zb=zs[Math.min(S.length-1,i+1)];
    const c=s[Math.max(0,k-1)],d=k===N-1?[-s[k-1][0],s[k-1][1]]:s[k+1];
    return norm(cross([d[0]-c[0],d[1]-c[1],0],[b[0]-a[0],b[1]-a[1],zb-za]));}));
  const inR=(z,r)=>r&&z>r[0]&&z<r[1];
  for(const sg of[1,-1])for(let k=0;k<N-1;k++)for(let i=0;i<S.length-1;i++){
    const z=(zs[i]+zs[i+1])/2;let m=B,part;
    if(k<4){ // 侧围: 按车门分部件
      part=z>o.door[0]?2:z>o.door[1]?3:z>o.door[2]?4:5;
      if(k===0){m=M.BLACK;part=6;}
      if(k===3&&z>L-o.lampF){m=M.HEAD;part=7;}
      if(k===3&&z<-L+o.lampR){m=M.TAIL;part=8;}
      if(sg<0)part+=20;
    }else if(k<9){
      part=9+(sg<0?20:0);
      if(k>=6&&k<=7){for(let w=0;w<o.win.length;w++)if(inR(z,o.win[w])){m=M.GLASS;part=10+w+(sg<0?20:0);}
        if(m===B&&z<o.win[0][1]&&z>o.win[o.win.length-1][0]){m=M.BLACK;part=14;}}
    }else{
      part=z>o.shield[1]?15:z<o.rearG[0]?16:17;
      if(o.pano&&inR(z,o.pano)){m=M.GLASS;part=13;}else if(inR(z,o.shield)){m=M.GLASS;part=18;}else if(inR(z,o.rearG)){m=M.GLASS;part=19;}
    }
    g.part=part;
    const q=[[i,k],[i+1,k],[i+1,k+1],[i,k+1]],b=g.n;
    for(const[a,c]of q)g.vert([sg*S[a][c][0],S[a][c][1],zs[a]],[sg*nrm[a][c][0],nrm[a][c][1],nrm[a][c][2]],m);
    g.i.push(b,b+1,b+2,b,b+2,b+3);
  }
  // 前后脸: 沿端面轮廓的网格, 中部外鼓
  const face=(end,rows,cols,matOf)=>{
    const s=S[end>0?S.length-1:0],z0=end*L,yb=s[0][1],yt=s[N-1][1];
    const hw=y=>{for(let k=0;k<N-1;k++){const a=s[k],b=s[k+1];if(y>=a[1]&&y<=b[1])return lerp(a[0],b[0],(y-a[1])/Math.max(1e-5,b[1]-a[1]));}return y<=yb?s[0][0]:s[N-2][0]*.6;};
    const ys=[yb,...rows.filter(y=>y>yb+.01&&y<yt-.02),yt-.012],us=cols;
    const P=(u,y)=>[u*hw(y),y,z0+end*o.bow*(1-u*u)*Math.sin(PI*clamp((y-yb)/(yt-yb)*.8+.12,0,1))];
    for(let r=0;r<ys.length-1;r++)for(let c=0;c<us.length-1;c++){
      const y=(ys[r]+ys[r+1])/2,u=(us[c]+us[c+1])/2,mp=matOf(u,y);g.part=mp[1];
      g.quad(P(us[c],ys[r]),P(us[c+1],ys[r]),P(us[c+1],ys[r+1]),P(us[c],ys[r+1]),mp[0]);}
  };
  const cols=[-1,-.9,-.78,-.64,-.5,-.36,-.24,-.1,0,.1,.24,.36,.5,.64,.78,.9,1];
  face(1,o.fRows,cols,o.fMat);face(-1,o.rRows,cols,o.rMat);
  // 底盘 (轮拱里看进去是黑的)
  g.part=45;g.box(0,.2+lift,0,1.22,.42,o.len*.9,M.BLACK);
  for(const c of ax)g.box(0,.3,c,o.w*.9,.42,.5,M.BLACK);
  // 后视镜
  for(const sg of[1,-1]){g.part=40+sg;g.box(sg*(o.w/2+.045),belt(o.mirror)+.02,o.mirror,.2,.13,.11,B);}
  if(o.extra)o.extra(g);
  return g;
}
const SEDAN={len:4.55,w:1.75,wr:.325,axle:[1.36,-1.27],bow:.075,mirror:.66,
  top:[[-2.275,.93],[-2.2,1.0],[-1.78,1.055],[-1.0,1.38],[-.45,1.465],[-.05,1.45],[.2,1.39],[1.02,.985],[1.6,.9],[2.05,.79],[2.275,.68]],
  belt:[[-2.275,.86],[-1.9,.965],[-1.0,.985],[.2,.95],[.9,.91],[1.6,.83],[2.05,.73],[2.275,.64]],
  width:[[-2.275,.735],[-2.12,.815],[-1.8,.862],[-1.2,.875],[1.2,.875],[1.75,.85],[2.08,.78],[2.275,.66]],
  roof:[[-2.2,.5],[-1.0,.55],[-.3,.575],[.3,.565],[1.0,.56]],
  cuts:[.96,.98,-.17,-.23,-1.14,-1.08,.7,-1.2,.13,-.98,-1.72,1.72,-1.86],
  door:[.98,-.2,-1.14],win:[[-.17,.7],[-1.08,-.23]],shield:[.13,.96],rearG:[-1.72,-.98],lampF:.5,lampR:.36,
  fRows:[.3,.36,.42,.5,.56,.6],cols:0,
  fMat:(u,y)=>{const a=Math.abs(u);if(y<.3)return[M.BLACK,50];if(a<.64&&y>.3&&y<.42)return[M.BLACK,51];if(y>.56&&a>.5)return[M.HEAD,52];if(y>.56&&a<=.5)return[M.BLACK,53];if(y>.42&&y<.5&&a<.24)return[M.PLATE,54];return[M.BODY,55];},
  rRows:[.33,.4,.46,.58,.68,.72,.8,.86],
  rMat:(u,y)=>{const a=Math.abs(u);if(y<.4)return[M.BLACK,60];if(y>.46&&y<.58&&a<.24)return[M.PLATE,61];if(y>.72&&y<.86&&a>.5)return[M.TAIL,62];if(y>.8&&y<.86)return[M.BLACK,63];return[M.BODY,64];},
  extra:g=>{g.part=70;g.quad([-.62,1.055,-2.05],[.62,1.055,-2.05],[.58,1.1,-2.3],[-.58,1.1,-2.3],M.BLACK);g.quad([-.62,1.035,-2.05],[.62,1.035,-2.05],[.58,1.085,-2.3],[-.58,1.085,-2.3],M.BLACK);
    g.part=71;g.box(0,1.44,-.86,.04,.07,.16,M.BLACK);}};
const HATCH={...SEDAN,len:3.85,axle:[1.2,-1.2],mirror:.56,bow:.07,
  top:[[-1.925,1.0],[-1.8,1.16],[-1.45,1.45],[-.8,1.54],[-.1,1.53],[.15,1.47],[.9,1.03],[1.4,.94],[1.75,.84],[1.925,.72]],
  belt:[[-1.925,.92],[-1.4,.99],[0,.96],[.9,.94],[1.5,.85],[1.925,.67]],
  width:[[-1.925,.74],[-1.75,.82],[-1.2,.845],[1.0,.845],[1.55,.81],[1.925,.66]],roof:[[-1.9,.58],[0,.6],[1,.58]],
  cuts:[.84,.06,-.2,-.26,-1.05,-1.12,.62,-1.5,-1.86],door:[.84,-.23,-1.12],win:[[-.2,.62],[-1.12,-.26]],shield:[.06,.84],rearG:[-1.86,-1.5],
  rRows:[.33,.4,.5,.6,.72,.86,.94],rMat:(u,y)=>{const a=Math.abs(u);if(y<.4)return[M.BLACK,60];if(y>.5&&y<.6&&a<.24)return[M.PLATE,61];if(y>.72&&a>.64)return[M.TAIL,62];return[M.BODY,64];},extra:null};
const SUV={...HATCH,len:4.5,w:1.85,wr:.37,axle:[1.35,-1.35],mirror:.72,
  top:[[-2.25,1.15],[-2.12,1.42],[-1.85,1.66],[-1.0,1.73],[-.1,1.72],[.2,1.66],[1.0,1.18],[1.6,1.1],[2.05,1.02],[2.25,.88]],
  belt:[[-2.25,1.06],[-1.4,1.12],[.2,1.1],[1.0,1.08],[1.8,1.0],[2.25,.82]],
  width:[[-2.25,.82],[-2.05,.9],[-1.2,.925],[1.2,.925],[1.9,.89],[2.25,.76]],roof:[[-2.2,.64],[0,.66],[1,.64]],
  cuts:[.95,.12,-.16,-.22,-1.1,-1.18,.74,-2.2,-1.86,-1.24,-1.76],door:[.95,-.19,-1.18],win:[[-.16,.74],[-1.1,-.22],[-1.76,-1.24]],shield:[.12,.95],rearG:[-2.2,-1.86],
  fRows:[.34,.42,.5,.58,.66,.74,.78],fMat:(u,y)=>{const a=Math.abs(u);if(y<.34)return[M.BLACK,50];if(a<.64&&y>.42&&y<.74)return[M.BLACK,51];if(y>.66&&a>.64)return[M.HEAD,52];return[M.BODY,55];},
  rRows:[.36,.44,.58,.68,.8,.98,1.06],rMat:(u,y)=>{const a=Math.abs(u);if(y<.44)return[M.BLACK,60];if(y>.58&&y<.68&&a<.24)return[M.PLATE,61];if(y>.8&&a>.64)return[M.TAIL,62];return[M.BODY,64];}};
// 可选车型 (造型致敬真车, 不含商标)
const BMW={...SEDAN,len:4.76,w:1.86,wr:.345,axle:[1.47,-1.37],bow:.06,mirror:.7,
  top:[[-2.38,.92],[-2.28,1.02],[-1.8,1.07],[-1.05,1.35],[-.5,1.425],[-.1,1.415],[.15,1.35],[.98,1.0],[1.7,.93],[2.2,.83],[2.38,.7]],
  belt:[[-2.38,.86],[-1.9,.98],[-1.0,.97],[.2,.94],[.95,.92],[1.7,.86],[2.2,.76],[2.38,.65]],
  width:[[-2.38,.78],[-2.2,.87],[-1.4,.93],[-.6,.895],[.7,.895],[1.45,.925],[2.1,.85],[2.38,.72]],
  roof:[[-2.2,.5],[-1.0,.54],[-.3,.565],[.3,.55],[1.0,.56]],
  cuts:[.94,.96,-.21,-.27,-1.16,-1.1,.66,.1,-1.02,-1.76,1.8,-1.94],door:[.96,-.24,-1.16],win:[[-.21,.66],[-1.1,-.27]],shield:[.1,.94],rearG:[-1.76,-1.02],lampF:.5,lampR:.3,
  fRows:[.3,.36,.44,.52,.6,.66],fMat:(u,y)=>{const a=Math.abs(u);if(y<.3)return[M.BLACK,50];if(a>.0&&a<.24&&y>.36)return[M.BLACK,u>0?51:52];if(a>.5&&y>.58)return[M.HEAD,53];if(a>.64&&y<.52)return[M.BLACK,54];return[M.BODY,55];},
  rRows:[.33,.44,.56,.68,.74,.84],rMat:(u,y)=>{const a=Math.abs(u);if(y<.44)return[M.BLACK,60];if(y>.56&&y<.68&&a<.24)return[M.PLATE,61];if(y>.74&&y<.86&&a>.36)return[M.TAIL,62];return[M.BODY,64];},
  extra:g=>{for(const x of[-.52,-.4,.4,.52]){g.part=72;g.tube([[x,.33,-2.3],[x,.33,-2.45]],.055,M.CHROME,8,1);}g.part=73;g.box(0,1.05,-2.18,1.25,.03,.16,M.BLACK);}};
const SUPRA={...SEDAN,len:4.4,w:1.88,wr:.35,axle:[1.26,-1.24],bow:.1,mirror:.5,
  top:[[-2.2,.96],[-2.08,1.06],[-1.75,1.05],[-1.0,1.2],[-.45,1.285],[-.12,1.28],[.08,1.22],[.86,.93],[1.5,.87],[1.98,.76],[2.2,.6]],
  belt:[[-2.2,.88],[-1.7,.99],[-1.2,.98],[-.5,.92],[.85,.86],[1.4,.82],[1.9,.7],[2.2,.55]],
  width:[[-2.2,.72],[-1.95,.88],[-1.25,.94],[-.4,.87],[.6,.875],[1.25,.93],[1.8,.86],[2.2,.6]],roof:[[-1.8,.42],[-1,.48],[-.3,.52],[.8,.54]],
  cuts:[.82,.84,.04,-.72,-.78,.52,-.94,-1.72,1.7,-1.8],door:[.84,-.8,-4],win:[[-.72,.52]],shield:[.04,.82],rearG:[-1.72,-.94],lampF:.55,lampR:.34,
  fRows:[.24,.3,.4,.48,.54],fMat:(u,y)=>{const a=Math.abs(u);if(y<.26)return[M.BLACK,50];if(a<.36&&y<.44)return[M.BLACK,51];if(a>.5&&a<.9&&y<.4)return[M.BLACK,52];if(a>.5&&y>.46)return[M.HEAD,53];return[M.BODY,55];},
  rRows:[.33,.42,.54,.64,.72,.8,.9],rMat:(u,y)=>{const a=Math.abs(u);if(y<.42)return[M.BLACK,60];if(y>.54&&y<.64&&a<.24)return[M.PLATE,61];if(y>.72&&y<.82&&a>.36)return[M.TAIL,62];return[M.BODY,64];},
  extra:g=>{g.part=72;g.box(0,.36,-2.28,.13,.13,.1,M.CHROME);g.part=74;g.quad([-.78,1.06,-1.98],[.78,1.06,-1.98],[.72,1.17,-2.26],[-.72,1.17,-2.26],M.BODY);g.part=75;g.quad([-.78,1.03,-1.98],[.78,1.03,-1.98],[.72,1.14,-2.26],[-.72,1.14,-2.26],M.BLACK);}};
const TESLA={...SEDAN,len:4.72,w:1.85,wr:.35,axle:[1.47,-1.4],bow:.09,mirror:.72,
  top:[[-2.36,.98],[-2.26,1.08],[-1.95,1.12],[-1.2,1.33],[-.55,1.43],[-.05,1.44],[.3,1.38],[1.22,.97],[1.8,.87],[2.2,.74],[2.36,.6]],
  belt:[[-2.36,.9],[-1.9,1.0],[-1.0,.97],[.2,.92],[1.1,.88],[1.8,.8],[2.2,.68],[2.36,.55]],
  width:[[-2.36,.74],[-2.15,.86],[-1.4,.92],[-.5,.905],[.8,.905],[1.5,.92],[2.05,.84],[2.36,.62]],
  roof:[[-2.2,.48],[-1.1,.55],[-.3,.585],[.4,.575],[1.2,.57]],
  cuts:[1.14,1.16,-.13,-.19,-1.16,-1.1,.84,.27,-.62,-.68,-1.86,1.9,-1.98],door:[1.16,-.16,-1.16],win:[[-.13,.84],[-1.16,-.19]],shield:[.27,1.14],rearG:[-1.86,-.68],pano:[-.62,.21],lampF:.55,lampR:.42,
  // 没有进气格栅: 干净的车头, 只有细灯和底部进气口
  fRows:[.24,.32,.42,.5,.56],fMat:(u,y)=>{const a=Math.abs(u);if(y<.32)return[M.BLACK,50];if(y<.4&&a<.42)return[M.BLACK,51];if(y>.5&&a>.52)return[M.HEAD,53];return[M.BODY,55];},
  rRows:[.36,.46,.6,.7,.78,.88],rMat:(u,y)=>{const a=Math.abs(u);if(y<.46)return[M.BLACK,60];if(y>.6&&y<.7&&a<.24)return[M.PLATE,61];if(y>.78&&a>.4)return[M.TAIL,62];return[M.BODY,64];},
  extra:null};
const GCLASS={...SEDAN,len:4.7,w:1.92,wr:.41,lift:.17,axle:[1.5,-1.38],bow:.015,mirror:1.02,
  top:[[-2.35,1.9],[-2.3,1.95],[-1.2,1.97],[.3,1.97],[.52,1.93],[.86,1.3],[1.0,1.26],[2.1,1.22],[2.32,1.18],[2.35,1.1]],
  belt:[[-2.35,1.16],[.6,1.18],[.95,1.2],[2.1,1.16],[2.35,1.04]],
  width:[[-2.35,.92],[-2.25,.945],[2.2,.945],[2.35,.92]],roof:[[-2.35,.8],[0,.81],[.8,.78]],
  cuts:[.84,.86,.68,-.1,-.16,-.98,-1.04,-2.06,.5,-2.34,-2.3,2.0,-2.2,1.2],door:[.86,-.13,-1.01],win:[[-.1,.68],[-.98,-.16],[-2.06,-1.04]],shield:[.5,.84],rearG:[-2.34,-2.3],lampF:.2,lampR:.2,
  fRows:[.42,.52,.62,.7,.78,.86,.94,1.02],fMat:(u,y)=>{const a=Math.abs(u);if(y<.52)return[M.BLACK,50];if(y<.62)return[M.BODY,55];if(a<.46&&y>.64&&y<1.0)return Math.floor((y-.62)/.08)%2?[M.CHROME,30+Math.floor(y*12)]:[M.BLACK,30+Math.floor(y*12)];return[M.BODY,55];},
  rRows:[.46,.56,.66,.78,.9,1.06],rMat:(u,y)=>{const a=Math.abs(u);if(y<.56)return[M.BLACK,60];if(y>.56&&y<.7&&a>.62)return[M.TAIL,62];return[M.BODY,64];},
  extra:g=>{for(const q of[1,-1]){g.part=74+q;g.tube([[q*.68,.84,2.28],[q*.68,.84,2.42]],.155,M.BLACK,14,1);g.part=77+q;g.tube([[q*.68,.84,2.4],[q*.68,.84,2.45]],.125,M.HEAD,14,1);g.part=80+q;g.box(q*.74,1.2,2.0,.17,.09,.26,M.AMBER||M.HEAD);g.part=84+q;g.box(q*.98,.4,.05,.14,.07,1.9,M.BLACK);}
    // 背在尾门上的备胎, 车牌挂在旁边
    g.part=88;g.tube([[.06,1.12,-2.3],[.06,1.12,-2.56]],.37,M.BLACK,22,1);g.part=89;g.tube([[.06,1.12,-2.54],[.06,1.12,-2.6]],.3,M.CHROME,22,1);g.part=90;g.box(-.62,.78,-2.38,.42,.13,.04,M.PLATE);}};
function buildTruck(){const g=new Geo();
  g.part=1;g.box(0,.55,2.6,2.1,1.75,1.7,M.BODY);g.part=2;g.box(0,1.35,3.3,1.9,.72,.34,M.GLASS);g.part=3;g.box(0,.42,2.75,2.16,.3,1.6,M.BLACK);
  g.part=4;g.box(0,.75,-.9,2.3,2.35,5.1,M.WHITE);g.part=5;g.box(0,1.5,-.9,2.33,.42,5.13,M.BODY);g.part=6;g.box(0,.45,-.6,1.5,.3,6,M.BLACK);
  g.part=7;g.quad([-1.05,.85,-3.47],[-.02,.85,-3.47],[-.02,2.95,-3.47],[-1.05,2.95,-3.47],M.WHITE);g.part=8;g.quad([.02,.85,-3.47],[1.05,.85,-3.47],[1.05,2.95,-3.47],[.02,2.95,-3.47],M.WHITE);
  for(const s of[1,-1]){g.part=9+s;g.box(s*.9,.5,-3.45,.36,.18,.08,M.TAIL);g.part=12+s;g.box(s*.75,.75,3.46,.4,.2,.08,M.HEAD);g.part=15+s;g.box(s*1.2,1.4,3.2,.18,.42,.1,M.BLACK);}
  g.part=20;g.box(0,.55,-3.45,.6,.16,.06,M.PLATE);return g;}
function buildWheel(){const g=new Geo(),n=18,w=.105;
  g.part=1;g.tube([[-w,0,0],[w,0,0]],1,M.TIRE,n);          // 半径 1, 实例里缩放
  for(const s of[1,-1]){
    g.part=2;for(let j=0;j<n;j++){const a=j/n*TAU,b=(j+1)/n*TAU,p=(t,r,x)=>[s*x,Math.cos(t)*r,Math.sin(t)*r];g.quad(p(a,1,w),p(b,1,w),p(b,.7,w),p(a,.7,w),M.TIRE);g.tri([s*w*.6,0,0],p(a,.7,w*.6),p(b,.7,w*.6),M.BLACK);}
    g.part=3;for(let k=0;k<5;k++){const a=k/5*TAU,c=Math.cos(a),q=Math.sin(a),x=s*(w+.004);g.quad([x,c*.1-q*.13,q*.1+c*.13],[x,c*.7-q*.1,q*.7+c*.1],[x,c*.7+q*.1,q*.7-c*.1],[x,c*.1+q*.13,q*.1-c*.13],M.RIM);}
  }return g;}

/* ---- 场景物件 ---- */
const MESH={
  car:()=>buildCar(SEDAN),bmw:()=>buildCar(BMW),supra:()=>buildCar(SUPRA),tesla:()=>buildCar(TESLA),gclass:()=>buildCar(GCLASS),hatch:()=>buildCar(HATCH),suv:()=>buildCar(SUV),truck:buildTruck,wheel:buildWheel,
  palm(){const g=new Geo(),P=[];for(let k=0;k<=7;k++){const t=k/7;P.push([.9*t*t,7*t,0]);}g.part=1;g.tube(P,t=>lerp(.2,.11,t),M.TRUNK,7);
    for(let f=0;f<9;f++){g.part=2+f;const a=f/9*TAU+.3,len=2.9+hash(f)*.7,m=f%2?M.LEAF:M.LEAF2,seg=5,c=Math.cos(a),s=Math.sin(a);
      const pt=(t,w)=>{const r=len*t,y=7+.55*Math.sin(t*2.6)-1.7*t*t;const q=w*.42*Math.sin(PI*Math.min(1,t*.86+.12));return[.9+c*r-s*q,y-Math.abs(w)*.14,s*r+c*q];};
      for(let k=0;k<seg;k++){const t=k/seg,u=(k+1)/seg;g.quad(pt(t,0),pt(u,0),pt(u,1),pt(t,1),m);g.quad(pt(t,0),pt(u,0),pt(u,-1),pt(t,-1),m);}}
    g.part=12;for(let k=0;k<3;k++)g.ball(.9+Math.cos(k*2.1)*.2,6.75,Math.sin(k*2.1)*.2,.15,.17,.15,M.TRUNK,6);return g;},
  tree(){const g=new Geo();g.part=1;g.tube([[0,0,0],[.05,1.3,0],[0,2.4,0]],t=>lerp(.2,.13,t),M.TRUNK,6);g.part=2;g.ball(0,3.5,0,1.75,1.55,1.7,M.LEAF);g.part=3;g.ball(.95,2.95,.4,1.05,.95,1.05,M.LEAF2);g.part=4;g.ball(-.85,3.05,-.35,1.1,1,1.05,M.LEAF);return g;},
  pine(){const g=new Geo();g.part=1;g.tube([[0,0,0],[0,1.4,0]],.16,M.TRUNK,6);[[1.1,1.65,1.9],[2.3,1.3,1.8],[3.4,.92,1.8]].forEach((q,k)=>{g.part=2+k;g.tube([[0,q[0],0],[0,q[0]+q[2],0]],t=>lerp(q[1],.02,t),k%2?M.LEAF2:M.LEAF,9);});return g;},
  bush(){const g=new Geo();g.part=1;g.ball(0,.35,0,.95,.6,.8,M.LEAF,8);g.part=2;g.ball(.6,.25,.2,.55,.45,.55,M.LEAF2,8);return g;},
  // 骑楼: 底层拱廊 + 百叶窗 + 山墙, 宽 6 深 10
  shop(){const g=new Geo();g.part=1;g.box(0,3.1,0,6,4.3,10,M.BODY,M.ROOF);g.part=2;g.box(0,0,-1,6,3.1,8,M.WALL4);
    for(const x of[-2.75,0,2.75]){g.part=3;g.box(x,0,4.75,.42,3.1,.42,M.BODY);}
    g.part=4;g.box(0,3.0,4.95,6.1,.28,.5,M.WALL4);g.part=5;g.box(0,7.2,4.85,6.15,.34,.6,M.WALL4);
    g.part=6;g.quad([-1.5,7.5,4.9],[1.5,7.5,4.9],[1,8.4,4.9],[-1,8.4,4.9],M.BODY);
    g.part=7;g.quad([-3,7.4,4.6],[3,7.4,4.6],[3,9,0],[-3,9,0],M.ROOF);g.quad([-3,7.4,-5],[3,7.4,-5],[3,9,0],[-3,9,0],M.ROOF);g.tri([3,7.4,4.6],[3,7.4,-5],[3,9,0],M.BODY);g.tri([-3,7.4,4.6],[-3,7.4,-5],[-3,9,0],M.BODY);
    for(let k=0;k<3;k++){g.part=8+k;const x=-1.9+k*1.9;g.quad([x-.55,4.1,5.02],[x+.55,4.1,5.02],[x+.55,6.3,5.02],[x-.55,6.3,5.02],k===1?M.WINLIT:M.DOOR);g.part=12+k;g.box(x,6.4,5.02,1.35,.16,.14,M.WALL4);}
    g.part=16;g.quad([-2.5,0,3.02],[-.3,0,3.02],[-.3,2.5,3.02],[-2.5,2.5,3.02],M.DOOR);g.part=17;g.quad([.4,.6,3.02],[2.5,.6,3.02],[2.5,2.4,3.02],[.4,2.4,3.02],M.WINLIT);
    g.part=18;g.quad([-3,2.95,5],[3,2.95,5],[3,2.35,6.4],[-3,2.35,6.4],M.AWNING);g.part=19;g.box(1.9,3.5,5.5,.12,1.9,.9,M.SIGN);return g;},
  tower(){const g=new Geo();g.part=1;g.box(0,0,0,1,1,1,M.BODY,M.ROOF);return g;},      // 缩放后由着色器铺窗格
  cap(){const g=new Geo();g.part=1;g.box(0,0,0,1,.05,1,M.ROOF);g.part=2;g.box(.1,.05,.1,.4,.08,.4,M.WALL4);g.part=3;g.tube([[-.2,.05,0],[-.2,.42,0]],.012,M.POLE,5);return g;},
  twin(){const g=new Geo();for(const x of[-9,9]){let y=0;[[7,55],[6,24],[4.8,16],[3.2,10]].forEach(([r,h],k)=>{g.part=x>0?10+k:20+k;g.tube([[x,y,0],[x,y+h,0]],r,M.TOWER,14);g.part+=5;g.tube([[x,y+h,0],[x,y+h+1.2,0]],r+.5,M.WINLIT,14,1);y+=h;});g.part=x>0?30:31;g.tube([[x,y,0],[x,y+20,0]],t=>lerp(1.6,.06,t),M.TOWER,8);}
    g.part=33;g.box(0,50,0,14,2.2,2.6,M.WINLIT);g.tube([[-4,49,0],[0,40,0]],.35,M.TOWER,5);g.tube([[4,49,0],[0,40,0]],.35,M.TOWER,5);return g;},
  hut(){const g=new Geo();for(const x of[-2.2,2.2])for(const z of[-1.8,1.8]){g.part=1;g.tube([[x,0,z],[x,1.5,z]],.12,M.TRUNK,5);}g.part=2;g.box(0,1.4,0,5.2,2.2,4.4,M.WOOD);g.part=3;
    const a=[-3.1,3.5,2.8],b=[3.1,3.5,2.8],c=[3.1,3.5,-2.8],d=[-3.1,3.5,-2.8],e=[-2.2,5.6,0],f=[2.2,5.6,0];g.quad(a,b,f,e,M.ROOF);g.quad(c,d,e,f,M.ROOF);g.tri(b,c,f,M.ROOF);g.tri(d,a,e,M.ROOF);
    g.part=4;g.quad([-.5,1.45,2.23],[.5,1.45,2.23],[.5,3.1,2.23],[-.5,3.1,2.23],M.DOOR);for(const x of[-1.7,1.7]){g.part=6+x;g.quad([x-.5,2.1,2.23],[x+.5,2.1,2.23],[x+.5,3,2.23],[x-.5,3,2.23],M.WINLIT);}return g;},
  villa(){const g=new Geo();g.part=1;g.box(0,0,0,8,4.4,6,M.WALL1);g.part=2;g.quad([-4.5,4.4,3.5],[4.5,4.4,3.5],[4,7.6,0],[-4,7.6,0],M.ROOF);g.quad([-4.5,4.4,-3.5],[4.5,4.4,-3.5],[4,7.6,0],[-4,7.6,0],M.ROOF);g.tri([4.5,4.4,3.5],[4.5,4.4,-3.5],[4,7.6,0],M.WALL2);g.tri([-4.5,4.4,3.5],[-4.5,4.4,-3.5],[-4,7.6,0],M.WALL2);
    g.part=3;for(let x=-3;x<=3;x+=1.5)g.box(x,0,3.03,.18,4.4,.06,M.WALL2);g.box(0,2.1,3.03,8,.2,.07,M.WALL2);g.part=5;g.box(2.6,6,-1,.8,2.4,.8,M.WALL2);for(const x of[-2.25,.75,2.25]){g.part=6+x*4;g.quad([x-.5,2.6,3.08],[x+.5,2.6,3.08],[x+.5,3.9,3.08],[x-.5,3.9,3.08],M.WINLIT);}return g;},
  lamp(){const g=new Geo();g.part=1;g.tube([[0,0,0],[0,5.4,0],[-.35,6.1,0],[-1.7,6.35,0]],t=>lerp(.1,.055,t),M.POLE,6);g.part=2;g.box(-2,6.22,0,.95,.14,.34,M.LAMP,M.POLE);return g;},
  lantern(){const g=new Geo();g.part=1;const P=[];for(let k=0;k<=16;k++){const t=k/16*2-1;P.push([t*9.5,6.9+t*t*1.5,0]);}g.tube(P,.03,M.POLE,4);for(let k=0;k<7;k++){const t=(k-3)/3.6;g.part=2+k;g.ball(t*9.5,6.45+t*t*1.5,0,.42,.36,.42,k%2?M.LAMP:M.LANTERN,9);g.part=12;g.box(t*9.5,5.8+t*t*1.5,0,.06,.3,.06,M.LANTERN);}return g;},
  board(){const g=new Geo();for(const x of[-2.2,2.2]){g.part=1;g.box(x,0,0,.22,3.2,.22,M.POLE);}g.part=2;g.box(0,3,0,6.6,3.4,.28,M.SIGN);g.part=3;g.quad([-2.9,3.4,-.16],[-.4,3.4,-.16],[-.4,6,-.16],[-2.9,6,-.16],M.SIGN2);g.part=4;g.quad([.1,4.9,-.16],[2.8,4.9,-.16],[2.8,5.7,-.16],[.1,5.7,-.16],M.SIGN2);g.part=5;g.quad([.1,3.8,-.16],[2,3.8,-.16],[2,4.3,-.16],[.1,4.3,-.16],M.AWNING);return g;},
  light(){const g=new Geo();[[1.5,3],[1.35,3],[1.2,3]].forEach((q,k)=>{g.part=1+k;g.tube([[0,k*3,0],[0,k*3+3,0]],t=>q[0]-t*.15,k%2?M.RED:M.WHITE,12);});g.part=5;g.tube([[0,9,0],[0,9.3,0]],1.5,M.POLE,12,1);g.part=6;g.tube([[0,9.3,0],[0,10.6,0]],.7,M.LAMP,10);g.part=7;g.tube([[0,10.6,0],[0,11.7,0]],t=>lerp(1,.05,t),M.RED,10);return g;},
  boat(){const g=new Geo();g.part=1;const s=[[-1,.9,2.6],[-1,.8,-2],[0,1.2,3.6],[1,.9,2.6],[1,.8,-2]];g.quad([-.55,0,2.2],[-.55,0,-1.8],s[1],s[0],M.BOAT);g.quad([.55,0,2.2],[.55,0,-1.8],s[4],s[3],M.BOAT);g.quad([-.55,0,2.2],s[0],s[2],[0,.1,3],M.BOAT);g.quad([.55,0,2.2],s[3],s[2],[0,.1,3],M.BOAT);g.quad([-.55,0,-1.8],[.55,0,-1.8],s[4],s[1],M.BOAT);g.quad(s[0],s[1],s[4],s[3],M.WOOD);
    g.part=2;g.tube([[0,.7,.6],[0,6.6,.6]],.06,M.TRUNK,5);g.part=3;g.tri([0,1.4,.4],[0,6.4,.5],[.5,1.4,-2.4],M.WHITE);g.part=4;g.tri([0,1.4,.8],[0,5.6,.7],[-.4,1.3,3.1],M.RED);return g;},
  // 起终点: 黑白格横幅 + 路面方格线
  finish(){const g=new Geo();for(const x of[-9.6,9.6]){g.part=x>0?1:2;g.box(x,0,0,1.3,9.4,1.3,M.RED);g.part=x>0?3:4;g.box(x,0,0,2,.8,2,M.WHITE);}g.part=5;g.box(0,6.4,0,20.6,3,.7,M.WHITE);for(let i=0;i<20;i++)for(let j=0;j<3;j++)if((i+j)%2){g.part=6+(i*3+j)%50;g.box(-9.5+i,6.42+j*.99,0,1,.97,.84,M.BLACK);}g.part=60;g.box(0,9.5,0,22,.5,1.5,M.RED);
    for(let i=0;i<16;i++)for(let j=0;j<3;j++){g.part=61+(i+j)%2;const x=-7.5+i,z=-1+j;g.quad([x-.5,.045,z+.5],[x+.5,.045,z+.5],[x+.5,.045,z-.5],[x-.5,.045,z-.5],(i+j)%2?M.BLACK:M.WHITE);}return g;},
  gate(){const g=new Geo();for(const x of[-9.6,9.6]){g.part=x>0?1:2;g.box(x,0,0,1.1,8.2,1.1,M.GATE);g.part=x>0?3:4;g.box(x,0,0,1.7,.7,1.7,M.WHITE);}g.part=5;g.box(0,7.2,0,22.4,1,1.2,M.GATE);g.part=6;g.box(0,8.6,0,25,.55,1.7,M.GATE);g.part=7;g.box(0,9.15,0,26,.2,2,M.BLACK);g.part=8;g.box(0,5.9,0,18.2,.4,.7,M.GATE);g.part=9;g.box(0,6.2,-.05,2.4,2.4,.95,M.WHITE);return g;},
  cone(){const g=new Geo();g.part=1;g.box(0,0,0,.62,.07,.62,M.BLACK);g.part=2;g.tube([[0,.07,0],[0,.36,0]],t=>lerp(.24,.17,t),M.CONE,9);g.part=3;g.tube([[0,.36,0],[0,.56,0]],t=>lerp(.17,.11,t),M.WHITE,9);g.part=4;g.tube([[0,.56,0],[0,.86,0]],t=>lerp(.11,.035,t),M.CONE,9);return g;},
  barrier(){const g=new Geo();for(const x of[-1.05,1.05]){g.part=1;g.box(x,0,0,.12,1.15,.55,M.POLE);}for(let k=0;k<6;k++){g.part=2+k;const x=-1.32+k*.44;for(const z of[-.08,.08])g.quad([x,.5,z],[x+.44,.5,z],[x+.44,1.12,z],[x,1.12,z],k%2?M.WHITE:M.RED);}g.part=9;g.box(0,1.12,0,2.64,.05,.16,M.WHITE);g.part=10;g.ball(-1.05,1.3,0,.13,.13,.13,M.LAMP,8);g.ball(1.05,1.3,0,.13,.13,.13,M.LAMP,8);return g;},
  crate(){const g=new Geo();g.part=1;g.box(0,0,0,1.5,1.5,1.5,M.WOOD);g.part=2;for(const z of[-.77,.77]){g.box(0,.02,z,1.5,.2,.05,M.TRUNK);g.box(0,1.28,z,1.5,.2,.05,M.TRUNK);}for(const x of[-.77,.77]){g.part=3;g.box(x,.02,0,.05,.2,1.5,M.TRUNK);g.box(x,1.28,0,.05,.2,1.5,M.TRUNK);g.quad([x*1.01,.2,-.7],[x*1.01,.2,-.5],[x*1.01,1.28,.7],[x*1.01,1.28,.5],M.TRUNK);}return g;},
  drop(){const g=new Geo();g.part=1;g.tube([0,.06,.16,.3,.46,.62,.8,1].map(t=>[0,t*1.15,0]),t=>[0,.2,.33,.41,.38,.26,.12,.005][Math.round(t*7)],M.BODY,12);return g;},
  flame(){const g=new Geo();g.part=1;g.tube([0,.12,.3,.55,.8,1].map(t=>[0,0,-t]),t=>[.1,.15,.14,.1,.05,.004][Math.round(t*5)],M.SPARK,8);return g;},
  under(){const g=new Geo();g.part=1;const P=[];for(let k=0;k<20;k++){const a=k/20*TAU,e=q=>Math.sign(q)*Math.pow(Math.abs(q),.35);P.push([e(Math.cos(a)),0,e(Math.sin(a))]);}for(let k=0;k<20;k++)g.tri([0,0,0],P[k],P[(k+1)%20],M.BLACK);return g;},
  pad(){const g=new Geo();for(let k=0;k<3;k++){g.part=1+k;const z=-1.6+k*1.5;for(const s of[1,-1])g.quad([0,.04,z+1],[0,.04,z+.2],[s*1.4,.04,z-.8],[s*1.4,.04,z],M.PAD);}return g;},
  // 三层骑楼: 拱窗 + 女儿墙, 跟两层的混排
  shop2(){const g=new Geo();g.part=1;g.box(0,3.2,0,6,8,10,M.BODY,M.ROOF);g.part=2;g.box(0,0,-1,6,3.2,8,M.WALL4);for(const x of[-2.7,2.7]){g.part=3;g.box(x,0,4.72,.55,3.2,.55,M.WALL4);}
    g.part=4;g.box(0,3.05,4.95,6.1,.3,.55,M.WALL4);g.part=5;g.box(0,6.95,5.02,6.05,.22,.3,M.WALL4);g.part=6;g.box(0,11.1,4.8,6.2,.4,.7,M.WALL4);g.part=7;g.box(0,11.5,4.8,3.2,1.1,.4,M.BODY);g.part=8;g.box(0,12.6,4.8,2,.3,.5,M.WALL4);
    for(let f=0;f<2;f++)for(let k=0;k<3;k++){const x=-1.9+k*1.9,y=3.9+f*3.8;g.part=10+f*6+k;const N=7,z=5.03;for(let q=0;q<N;q++){const a=q/N*PI,b=(q+1)/N*PI;g.tri([x,y+1.7,z],[x+Math.cos(a)*.62,y+1.7+Math.sin(a)*.62,z],[x+Math.cos(b)*.62,y+1.7+Math.sin(b)*.62,z],M.WALL4);}
      g.part=30+f*6+k;g.quad([x-.62,y,z],[x-.03,y,z],[x-.03,y+1.7,z],[x-.62,y+1.7,z],(k+f)%3===1?M.WINLIT:M.DOOR);g.part=50+f*6+k;g.quad([x+.03,y,z],[x+.62,y,z],[x+.62,y+1.7,z],[x+.03,y+1.7,z],M.DOOR);}
    g.part=70;g.quad([-2.4,0,3.02],[2.4,0,3.02],[2.4,2.6,3.02],[-2.4,2.6,3.02],M.WINLIT);g.part=71;g.quad([-3,3,5],[3,3,5],[3,2.45,6.3],[-3,2.45,6.3],M.AWNING);return g;},
  // 招牌: 文字来自字库贴图, 字形边缘照样描墨线
  signV(){const g=new Geo();g.part=1;g.box(0,0,0,1,2,.14,M.GATE);g.part=2;for(const s of[1,-1])g.quad([s*.44,.08,s*.08],[-s*.44,.08,s*.08],[-s*.44,1.92,s*.08],[s*.44,1.92,s*.08],M.TXV,[0,1,1,1,1,0,0,0]);return g;},
  signH(){const g=new Geo();g.part=1;g.box(0,0,0,4,1,.16,M.GATE);g.part=2;for(const s of[1,-1])g.quad([s*1.92,.05,s*.09],[-s*1.92,.05,s*.09],[-s*1.92,.95,s*.09],[s*1.92,.95,s*.09],M.TXH,[0,1,1,1,1,0,0,0]);return g;},
  // 街口牌楼: 红柱黄瓦
  arch(){const g=new Geo();for(const x of[-9.8,-6.2,6.2,9.8].filter(x=>Math.abs(x)>9)){g.part=x>0?1:2;g.tube([[x,0,0],[x,8.4,0]],.5,M.GATE,10);g.part=x>0?3:4;g.box(x,0,0,1.5,.9,1.5,M.WHITE);}
    g.part=5;g.box(0,7,0,20.6,.8,.8,M.GATE);g.part=6;g.box(0,8.5,0,20.6,.6,.8,M.YELLOW);g.part=7;g.box(0,7.8,0,20.6,.7,.5,M.GREEN);
    const roof=(cx,w,y,h)=>{const n=14,P=(t,z,up)=>{const u=t*2-1;return[cx+u*w,y+Math.pow(Math.abs(u),3)*1.1+up,z];};for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n;g.quad(P(a,1.7,0),P(b,1.7,0),P(b,0,h),P(a,0,h),M.YELLOW);g.quad(P(a,-1.7,0),P(b,-1.7,0),P(b,0,h),P(a,0,h),M.YELLOW);}
      const L=[];for(let k=0;k<=n;k++)L.push(P(k/n,0,h+.1));g.part++;g.tube(L,.2,M.GATE,6);};g.part=10;roof(0,6.4,10.2,1.5);g.part=20;roof(-8.6,3.4,9.1,1.1);g.part=30;roof(8.6,3.4,9.1,1.1);g.part=40;g.box(0,9,0,9,1.4,.7,M.GATE);return g;},
  // 古庙: 燕尾脊
  temple(){const g=new Geo();g.part=1;g.box(0,0,0,18,.8,12,M.WALL4);g.part=2;g.box(0,.8,-1,16,4,9,M.GATE);for(let k=0;k<6;k++){g.part=3+k;g.tube([[-7.5+k*3,.8,4.6],[-7.5+k*3,4.9,4.6]],.3,M.YELLOW,8);}
    for(const x of[-5,0,5]){g.part=12+x;g.quad([x-1.1,.8,3.55],[x+1.1,.8,3.55],[x+1.1,3.9,3.55],[x-1.1,3.9,3.55],x?M.DOOR:M.WINLIT);}
    const roof=(w,y,d,h)=>{const n=18,P=(t,z,up)=>{const u=t*2-1;return[u*w,y+Math.pow(Math.abs(u),4)*1.5+up,z-.4];};for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n;g.quad(P(a,d,0),P(b,d,0),P(b,0,h),P(a,0,h),M.GREEN);g.quad(P(a,-d,0),P(b,-d,0),P(b,0,h),P(a,0,h),M.GREEN);}const L=[];for(let k=0;k<=n;k++)L.push(P(k/n,0,h+.15));g.part++;g.tube(L,.28,M.GATE,6);};
    g.part=25;roof(9.8,4.9,6.6,2.6);g.part=27;g.box(0,7,-.4,8,1.3,3,M.GATE);g.part=28;roof(5.4,8.3,3,1.7);g.part=30;for(const x of[-3,3])g.ball(x,4.1,5.2,.42,.5,.42,M.LANTERN,9);return g;},
  // 苏丹依布拉欣大厦: 长条主体 + 中央方塔
  sib(){const g=new Geo();g.part=1;g.box(0,0,0,64,3,20,M.WALL1);g.part=2;g.box(0,3,0,58,14,15,M.WALL4);g.part=3;g.box(0,17,0,60,1,17,M.WALL1);g.part=4;g.box(0,3,1,15,31,16,M.WALL4);g.part=5;g.box(0,34,1,16.4,1.2,17.4,M.WALL1);g.part=6;g.box(0,35.2,1,10,5,10,M.WALL4);g.part=7;g.box(0,40.2,1,11,.8,11,M.WALL1);g.part=8;for(const x of[-6.6,6.6])for(const z of[-6,8])g.box(x,35.2,z,1.8,3.4,1.8,M.WALL1);g.tube([[0,41,1],[0,48,1]],.16,M.POLE,5);
    let q=10;for(const z of[7.56])for(let k=0;k<9;k++){for(const sd of[-1,1]){const x=sd*(9.4+k*2.35);for(let f=0;f<3;f++){g.part=q++;g.quad([x-.6,4.2+f*4.4,z],[x+.6,4.2+f*4.4,z],[x+.6,7+f*4.4,z],[x-.6,7+f*4.4,z],M.WINDOW);}}}
    for(let k=0;k<4;k++){const x=-4.8+k*3.2;g.part=q++;g.quad([x-.8,8,9.06],[x+.8,8,9.06],[x+.8,31,9.06],[x-.8,31,9.06],M.WINDOW);}g.part=q++;g.quad([-2,3,9.08],[2,3,9.08],[2,7,9.08],[-2,7,9.08],M.DOOR);return g;},
  // 白墙蓝顶, 四座钟楼式宣礼塔
  mosque(){const g=new Geo();g.part=1;g.box(0,0,0,40,1.4,22,M.WALL1);g.part=2;g.box(0,1.4,0,34,8,16,M.WALL4);g.part=3;const a=[-18,9.4,9],b=[18,9.4,9],c=[18,9.4,-9],d=[-18,9.4,-9],e=[-12,14.4,0],f=[12,14.4,0];g.quad(a,b,f,e,M.ROOF);g.quad(c,d,e,f,M.ROOF);g.tri(b,c,f,M.ROOF);g.tri(d,a,e,M.ROOF);
    let q=10;for(const x of[-17.5,-6.5,6.5,17.5]){const z=x%2===.5&&Math.abs(x)<9?9:7;g.part=q++;g.box(x,1.4,z,4.6,12,4.6,M.WALL4);g.part=q++;g.box(x,13.4,z,5.2,.6,5.2,M.WALL1);g.part=q++;g.box(x,14,z,3.6,6,3.6,M.WALL4);g.part=q++;g.box(x,20,z,4.2,.5,4.2,M.WALL1);g.part=q++;g.ball(x,20.6,z,1.9,2.4,1.9,M.ROOF,12);g.tube([[x,22.5,z],[x,25,z]],.09,M.POLE,5);for(const y of[5,15.4]){g.part=q++;g.quad([x-.6,y,z+(y>9?1.83:2.33)],[x+.6,y,z+(y>9?1.83:2.33)],[x+.6,y+3,z+(y>9?1.83:2.33)],[x-.6,y+3,z+(y>9?1.83:2.33)],M.WINDOW);}}
    for(const x of[-13.5,-10.5,-2.6,0,2.6,10.5,13.5]){g.part=q++;g.quad([x-.7,2.6,8.06],[x+.7,2.6,8.06],[x+.7,7.4,8.06],[x-.7,7.4,8.06],x?M.WINDOW:M.DOOR);}return g;},
  // 长堤边的三条输水管
  pipe(){const g=new Geo();for(let k=0;k<3;k++){g.part=1+k;g.tube([[k*1.9,1+k*.12,-6.02],[k*1.9,1+k*.12,6.02]],.78-k*.08,M.WALL4,10);g.part=5+k;g.tube([[k*1.9,1+k*.12,-.25],[k*1.9,1+k*.12,.25]],.92-k*.08,M.POLE,10);}g.part=9;g.box(1.9,0,3,6,.5,.5,M.SHOULDER);return g;},
  moto(){const g=new Geo();g.part=1;g.box(0,.52,-.05,.3,.42,1.25,M.BODY);g.part=2;g.box(0,.9,-.35,.3,.12,.8,M.BLACK);g.part=3;g.box(0,.55,.62,.2,.55,.16,M.BODY);g.part=4;g.box(0,1.05,.62,.66,.06,.06,M.BLACK);g.part=5;g.box(0,.86,.72,.18,.16,.08,M.HEAD);g.part=6;g.box(0,.78,-.8,.2,.12,.06,M.TAIL);
    g.part=7;g.box(0,.98,-.3,.42,.62,.3,M.BLUE);g.part=8;g.ball(0,1.78,-.2,.17,.19,.19,M.YELLOW,9);for(const s of[1,-1]){g.part=9+s;g.tube([[s*.2,1.5,-.25],[s*.32,1.25,.2],[s*.28,1.1,.6]],.065,M.BLUE,5);g.part=12+s;g.tube([[s*.14,1,-.25],[s*.24,.88,.15],[s*.2,.42,.1]],.085,M.BLACK,5);}g.part=16;g.box(0,.95,-.72,.44,.36,.36,M.GREY);return g;},
  // 技能箱 / 回血十字 / 护盾环
  box(){const g=new Geo();g.part=1;g.box(0,-.6,0,1.2,1.2,1.2,M.BODY);g.part=2;for(const z of[-.62,.62]){g.box(0,-.32,z,.16,.16,.04,M.WHITE);g.box(0,-.02,z,.16,.2,.04,M.WHITE);g.box(.12,.14,z,.34,.14,.04,M.WHITE);g.box(.22,.26,z,.14,.14,.04,M.WHITE);g.box(0,.36,z,.5,.14,.04,M.WHITE);}return g;},
  heal(){const g=new Geo();g.part=1;g.box(0,-.7,0,.46,1.4,.46,M.PLUS);g.part=1;g.box(0,-.23,0,1.4,.46,.46,M.PLUS);return g;},
  halo(){const g=new Geo(),P=[];for(let k=0;k<=36;k++){const a=k/36*TAU;P.push([Math.cos(a),0,Math.sin(a)]);}g.part=1;g.tube(P,.035,M.NEON2,6);return g;},
  blob(){const g=new Geo();g.part=1;g.ball(0,0,0,1,1,1,M.BODY,10);return g;},
  cube(){const g=new Geo();g.part=1;g.box(0,-.5,0,1,1,1,M.BODY);return g;},
  bird(){const g=new Geo();g.part=1;for(const s of[1,-1]){g.quad([0,0,.25],[0,0,-.2],[s*.8,.35,-.15],[s*.8,.35,.12],M.BLACK);g.tri([s*.8,.35,.12],[s*.8,.35,-.15],[s*1.7,.1,-.3],M.BLACK);}return g;},
  ringH(){return ring((a,l)=>l?95+70*(noise1(a*3+9)+.4*noise1(a*9)):45+45*(noise1(a*5)+.35*noise1(a*13)));},
  ringM(){return ring((a,l)=>l?190+190*Math.pow(noise1(a*4+3),1.3)+50*noise1(a*13):70+130*Math.pow(noise1(a*6+20),1.2)+30*noise1(a*17));},
  ringC(){return ring((a,l)=>{const k=Math.floor(a/TAU*(l?90:130));return (l?60:30)+(l?170:110)*Math.pow(hash(k*3.7+l*91),2.2);},1);},
};
const noise1=x=>{const w=8*TAU/TAU;const i=Math.floor(x),f=x-i,t=f*f*(3-2*f);return lerp(hash(i),hash(i+1),t);};
// 远景: 两层环形剪影, 跟着相机走
function ring(h0,step){const h=step?h0:(a,l)=>{const t=smooth(TAU*.9,TAU,a);return lerp(h0(a,l),h0(a-TAU,l),t);};const g=new Geo();for(let l=0;l<2;l++){g.part=1+l;const R=l?1750:1450,n=step?(l?540:780):220,m=l?M.MTN2:M.MTN1;
  for(let k=0;k<n;k++){const a=k/n*TAU,b=(k+1)/n*TAU,ha=h(a+(step?.0005:0),l),hb=step?h(a+.0005,l):h(k===n-1?0:b,l),P=(t,y)=>[Math.sin(t)*R,y,Math.cos(t)*R];g.quad(P(a,-160),P(b,-160),P(b,hb),P(a,ha),m);}}return g;}
