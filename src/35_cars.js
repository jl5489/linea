/* ===== 3.5 车库里的六台车 =====
   车身是两摞"横切环": 下半身 (门槛到腰线, 再收成引擎盖和尾箱盖) 和座舱 (腰线到车顶)。
   灯、格栅、车窗、门缝都是平面图形, 从正前/正后/侧面/正上方投影贴到车身上, 所以能照实车的轮廓来画。
   坐标单位是米, z 朝车头, 原点在车长正中、地面。 */
class CarKit{
  constructor(){this.g=new Geo();this.tris=[];this.grid={};}
  // p: 点阵 [环][站] -> [x,y,z]。左右镜像, 平滑法线, 并登记为可投影表面
  sheet(P,mat,part,flat){const g=this.g,R=P.length,S=P[0].length,at=(r,s)=>P[r][s],N=P.map((q,r)=>q.map((_,s)=>{
      const a=at(r,Math.max(0,s-1)),b=at(r,Math.min(S-1,s+1)),c=at(Math.max(0,r-1),s),d=r===R-1&&at(r,s)[0]<1e-4?[-at(r-1,s)[0],at(r-1,s)[1],at(r-1,s)[2]]:at(Math.min(R-1,r+1),s);
      let A=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];if(s===0)A=[at(r,1)[0]*2+1e-6,0,0];if(s===S-1)A=[-at(r,S-2)[0]*2-1e-6,0,0];
      let n=cross(A,[d[0]-c[0],d[1]-c[1],d[2]-c[2]]);if(Math.hypot(...n)<1e-9)n=[0,1,0];return norm(n);}));
    for(let r=0;r<R-1;r++){const m=typeof mat==='function'?mat(r):mat,pt=typeof part==='function'?part(r):part;for(let s=0;s<S-1;s++){const q=[[r,s],[r,s+1],[r+1,s+1],[r+1,s]];
      const Q=flat?q.map(([i,j])=>P[i][j]):0;let fn=null;if(flat){fn=norm(cross([Q[2][0]-Q[0][0],Q[2][1]-Q[0][1],Q[2][2]-Q[0][2]],[Q[3][0]-Q[1][0],Q[3][1]-Q[1][1],Q[3][2]-Q[1][2]]));const m=N[r][s];if(fn[0]*m[0]+fn[1]*m[1]+fn[2]*m[2]<0)fn=fn.map(v=>-v);if(!isFinite(fn[0]))fn=m;}
      for(const sg of[1,-1]){g.part=pt;const b=g.n;for(const[i,j]of q){const p=P[i][j],n=fn||N[i][j];g.vert([sg*p[0],p[1],p[2]],[sg*n[0],n[1],n[2]],m);}g.i.push(b,b+1,b+2,b,b+2,b+3);
        const V=q.map(([i,j])=>[sg*P[i][j][0],P[i][j][1],P[i][j][2],sg*N[i][j][0],N[i][j][1],N[i][j][2]]);if(sg>0||P[0][0][0]<9){this.tris.push([V[0],V[1],V[2]],[V[0],V[2],V[3]]);}}}}}
  // 横切环。o: zF(f) zR(f) 每层的前后端, w(z) 半宽, side(f) 每层宽度系数, lo(z) hi(z) 上下边, mid(z) 中线高度, n 圆角, bow 前后弧度
  shell(o){const U=[0,.14,.28,.42,.55,.67,.77,.85,.91,.95,.98],pw=(u,n)=>Math.pow(1-Math.pow(u,n),1/n),nF=o.nF||5,nR=o.nR||6,st=[];
    for(const u of U)st.push([pw(u,nF),u]);const a=pw(.98,nF),b=pw(.98,nR),L=(o.zF(.5)-o.zR(.5))/2,C=(o.zF(.5)+o.zR(.5))/2;
    let zs=[];const k=o.seg||16;for(let i=1;i<k;i++)zs.push(lerp(a,-b,i/k));for(const z of o.zs||[])zs.push((z-C)/L);
    zs=zs.filter(z=>z<a-.004&&z>-b+.004).sort((p,q)=>q-p).filter((z,i,q)=>!i||q[i-1]-z>.0035);for(const z of zs)st.push([z,z>0?pw(z,nF):pw(-z,nR)]);
    for(const u of[...U].reverse())st.push([-pw(u,nR),u]);
    const F=o.levels,P=F.map(f=>st.map(([zn,u])=>{const s=smooth(.35,1,Math.abs(zn)),zc=zn*L+C,ext=zn>0?o.zF(f)-o.zF(.5):o.zR(f)-o.zR(.5);
      const z=(o.lin?lerp(o.zR(f),o.zF(f),(zn+1)/2):zc+ext*s)-Math.sign(zn)*(zn>0?o.bowF:o.bowR)*u*u*s;const x=u*o.w(z)*o.side(f,z),y=lerp(o.lo(z),o.hi(z),f);return[x,y,z];}));
    const top=P[P.length-1];for(const r of o.cap||[.05,.16,.4,.7,1])P.push(top.map(p=>{const h=o.hi(p[2]),c=o.mid(p[2]);return[p[0]*(1-r),h+(c-h)*(1-Math.pow(1-r,o.dome||2.2)),p[2]];}));
    this.sheet(P,o.mat||M.BODY,o.part,o.flat);return this;}
  // 射线求交: v 视角 (f 前 r 后 s 侧 t 上), 返回贴在表面上的点和法线
  cast(v,a,b,off){const ax=v==='s'?[2,1,0]:v==='t'?[0,2,1]:[0,1,2],sg=v==='r'?-1:1;
    if(!this.grid[v]){const G=this.grid[v]=new Map();for(const t of this.tris){if(v==='s'&&t[0][0]+t[1][0]+t[2][0]<0)continue;const A=t.map(p=>p[ax[0]]),B=t.map(p=>p[ax[1]]);
        for(let i=Math.floor(Math.min(...A)*8);i<=Math.floor(Math.max(...A)*8);i++)for(let j=Math.floor(Math.min(...B)*8);j<=Math.floor(Math.max(...B)*8);j++){const k=i*1000+j;let q=G.get(k);if(!q)G.set(k,q=[]);q.push(t);}}}
    const L=this.grid[v].get(Math.floor(a*8)*1000+Math.floor(b*8));if(!L)return null;let best=null,bd=-1e9;
    for(const t of L){const[p,q,r]=t,x1=q[ax[0]]-p[ax[0]],y1=q[ax[1]]-p[ax[1]],x2=r[ax[0]]-p[ax[0]],y2=r[ax[1]]-p[ax[1]],D=x1*y2-x2*y1;if(Math.abs(D)<1e-10)continue;const X=a-p[ax[0]],Y=b-p[ax[1]],s=(X*y2-x2*Y)/D,w=(x1*Y-X*y1)/D;if(s<-1e-4||w<-1e-4||s+w>1.0001)continue;
      const d=p[ax[2]]+s*(q[ax[2]]-p[ax[2]])+w*(r[ax[2]]-p[ax[2]]);if(d*sg>bd){bd=d*sg;best=[0,1,2,3,4,5].map(i=>p[i]+s*(q[i]-p[i])+w*(r[i]-p[i]));}}
    if(!best)return null;const n=norm(best.slice(3));if(n[ax[2]]*sg<0)for(let i=0;i<3;i++)n[i]=-n[i];return{p:[best[0]+n[0]*off,best[1]+n[1]*off,best[2]+n[2]*off],n};}
  // 贴一块图形: 按车身的每个三角面裁开, 所以完全贴合。poly 只画 x>=0 的一半, 自动镜像。l 是第几层
  dec(v,poly,mat,part,l=1){const g=this.g,off=.0025+.0025*l,ax=v==='s'?[2,1,0]:v==='t'?[0,2,1]:[0,1,2],sg=v==='r'?-1:1,my=poly.reduce((a,p)=>a+p[1],0)/poly.length,lim=this.lim&&this.lim[v]?this.lim[v][my<.52?0:1]:null;this.cast(v,0,.5,0);
    for(const T of earcut(poly)){const x0=Math.min(...T.map(p=>p[0])),x1=Math.max(...T.map(p=>p[0])),y0=Math.min(...T.map(p=>p[1])),y1=Math.max(...T.map(p=>p[1])),set=new Set();
      for(let i=Math.floor(x0*8);i<=Math.floor(x1*8);i++)for(let j=Math.floor(y0*8);j<=Math.floor(y1*8);j++)for(const q of this.grid[v].get(i*1000+j)||[])set.add(q);
      for(const F of set){const W=F.map(p=>[p[ax[0]],p[ax[1]]]);let D=(W[1][0]-W[0][0])*(W[2][1]-W[0][1])-(W[2][0]-W[0][0])*(W[1][1]-W[0][1]);if(Math.abs(D)<1e-9)continue;let q=T;{const u=F[0],a=F[1],b=F[2],n=norm(cross([a[0]-u[0],a[1]-u[1],a[2]-u[2]],[b[0]-u[0],b[1]-u[1],b[2]-u[2]]));if(v==='s'&&Math.abs(n[0])<.42)continue;if(v==='t'&&Math.abs(n[1])<.3)continue;}
        for(let e=0;e<3&&q.length>2;e++)q=clipE(q,W[e],W[(e+1)%3],Math.sign(D));if(q.length<3)continue;
        const at=p=>{const s=((p[0]-W[0][0])*(W[2][1]-W[0][1])-(W[2][0]-W[0][0])*(p[1]-W[0][1]))/D,w=((W[1][0]-W[0][0])*(p[1]-W[0][1])-(p[0]-W[0][0])*(W[1][1]-W[0][1]))/D;return[0,1,2,3,4,5].map(i=>F[0][i]+s*(F[1][i]-F[0][i])+w*(F[2][i]-F[0][i]));};
        if(lim!==null){const z=q.map(p=>(at(p)[2]-lim)*sg),o=[];for(let i=0;i<q.length;i++){const j=(i+1)%q.length;if(z[i]>=0)o.push(q[i]);if(z[i]*z[j]<0){const k=z[i]/(z[i]-z[j]);o.push([lerp(q[i][0],q[j][0],k),lerp(q[i][1],q[j][1],k)]);}}q=o;if(q.length<3)continue;}
        const m=q.reduce((a,p)=>[a[0]+p[0]/q.length,a[1]+p[1]/q.length],[0,0]),see=this.cast(v,m[0],m[1],0);if(!see||(see.p[ax[2]]-at(m)[ax[2]])*sg>.004)continue;
        const H=q.map(p=>{const h=at(p),n=norm(h.slice(3));if(n[0]*h[0]+n[1]*(h[1]-.6)+n[2]*h[2]*.3<0)for(let i=0;i<3;i++)n[i]=-n[i];return[h[0]+n[0]*off,h[1]+n[1]*off,h[2]+n[2]*off,...n];});
        for(const s of[1,-1]){g.part=part;const b=g.n;for(const h of H)g.vert([s*h[0],h[1],h[2]],[s*h[3],h[4],h[5]],mat);for(let k=1;k<H.length-1;k++)g.i.push(b,b+k,b+k+1);}}}
    return this;}
  // 尾箱上的小鸭尾: 前缘贴着车身, 后缘翘起
  lip(z0,z1,w,h,mat,part,bend=.08){const g=this.g,n=10,A=[],B=[],C=[];for(let i=0;i<=n;i++){const u=i/n*2-1,x=u*w,q=bend*u*u,a=this.cast('t',Math.abs(x),z0+q,.004),b=this.cast('t',Math.abs(x)*.97,z1+q,.0);if(!a)return this;const by=b&&b.p[1]>a.p[1]-.1?b.p[1]:a.p[1]-.03;A.push([x,a.p[1],z0+q]);B.push([x*.97,by+h*(1-.5*u*u),z1+q-.03]);C.push([x*.97,by-.01,z1+q]);}
    for(let i=0;i<n;i++){g.part=part;g.quad(A[i],A[i+1],B[i+1],B[i],mat);g.part=part+1;g.quad(B[i],B[i+1],C[i+1],C[i],mat);}return this;}
  // 沿折线的细条 (灯带、装饰条、门缝)
  bar(v,pts,w,mat,part,l=2){const A=[],B=[];pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/d*w/2,y=(b[0]-a[0])/d*w/2;A.push([p[0]+x,p[1]+y]);B.push([p[0]-x,p[1]-y]);});return this.dec(v,[...A,...B.reverse()],mat,part,l);}
  // 马来西亚车牌: 黑底白字
  plate(v,y0,y1,l){const h=y1-y0;this.dec(v,[[0,y0],[.25,y0],[.25,y1],[0,y1]],M.BLACK,95,l);for(const x of[.012,.068,.124,.18])this.dec(v,[[x,y0+h*.24],[x+.038,y0+h*.24],[x+.038,y1-h*.24],[x,y1-h*.24]],M.PLATE,96,l+1);return this;}
}
// 圆弧 / 圆角
const arcP=(cx,cy,r,a,b,n=8,ry=r)=>Array.from({length:n+1},(_,i)=>{const t=lerp(a,b,i/n)*PI/180;return[cx+Math.cos(t)*r,cy+Math.sin(t)*ry];});
const roundP=(p,r=.03,n=3)=>p.flatMap((c,i)=>{const a=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length],u=[a[0]-c[0],a[1]-c[1]],v=[b[0]-c[0],b[1]-c[1]],lu=Math.hypot(...u),lv=Math.hypot(...v),q=Math.min(r,lu*.45,lv*.45),s=[c[0]+u[0]/lu*q,c[1]+u[1]/lu*q],e=[c[0]+v[0]/lv*q,c[1]+v[1]/lv*q];if(Math.abs(c[0])<1e-6)return[c];return Array.from({length:n+1},(_,k)=>{const t=k/n,m=1-t;return[m*m*s[0]+2*m*t*c[0]+t*t*e[0],m*m*s[1]+2*m*t*c[1]+t*t*e[1]];});});
function clipE(p,a,b,s){const o=[],d=q=>((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))*s;for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length],x=d(u),y=d(v);if(x>=0)o.push(u);if(x>0&&y<0||x<0&&y>0){const t=x/(x-y);o.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t]);}}return o;}
function earcut(p){p=p.filter((a,i)=>{const b=p[(i+1)%p.length];return Math.hypot(a[0]-b[0],a[1]-b[1])>1e-5;});let A=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length];A+=a[0]*b[1]-b[0]*a[1];});if(A<0)p=p.slice().reverse();const o=[],q=p.slice(),cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  let guard=0;while(q.length>3&&guard++<500){let done=false;for(let i=0;i<q.length;i++){const a=q[(i+q.length-1)%q.length],b=q[i],c=q[(i+1)%q.length],k=cr(a,b,c);if(k<-1e-12)continue;if(k<1e-9){q.splice(i,1);done=true;break;}if(q.some(z=>z!==a&&z!==b&&z!==c&&cr(a,b,z)>1e-9&&cr(b,c,z)>1e-9&&cr(c,a,z)>1e-9))continue;o.push([a,b,c]);q.splice(i,1);done=true;break;}if(!done)break;}if(q.length===3)o.push(q);return o;}

/* 通用流程: 尺寸和曲线 -> 车身 -> 贴图形。d 里是每台车自己的部分 */
function makeCar(d){const c=new CarKit(),g=c.g,R=d.r,ar=R+(d.archGap||.045),lin=(...p)=>curve(...p),belt=lin(...d.belt),wid=lin(...d.width),mid=lin(...d.top),sf=lin(...d.side),fr=lin(...d.front),rr=lin(...d.rear),L=d.l/2;
  const sill=d.sill||.2,lo=z=>{let y=sill+(d.rise?Math.max(0,smooth(L-.55,L,Math.abs(z)))*d.rise:0);for(const a of d.ax){const q=Math.abs(z-a);if(q<ar)y=Math.max(y,R+Math.sqrt(ar*ar-q*q));}return y;};
  const flare=(f,z)=>{let k=0;for(let i=0;i<2;i++){const q=Math.abs(z-d.ax[i])/(ar*1.75);if(q<1)k=Math.max(k,(1-q*q)**2*d.flare[i]);}return k*Math.sin(PI*clamp(.12+f*.8,0,1));};
  const zs=[];for(const a of d.ax)for(let i=0;i<=14;i++)zs.push(a+Math.cos(i/14*PI)*ar,a+Math.cos(i/14*PI)*(ar+.006));
  c.shell({zF:f=>L-fr(f),zR:f=>-L+rr(f),w:wid,side:(f,z)=>sf(f)+flare(f,z),lo,hi:belt,mid,nF:d.nF,nR:d.nR,bowF:d.bowF,bowR:d.bowR,levels:d.levels||[0,.12,.28,.45,.62,.78,.9,.97,1],cap:d.cap,dome:d.dome,flat:d.flat,seg:18,zs,part:1});
  const k=d.cab,cw=lin(...k.width),cs=lin(...k.side),zF=lin(...k.front),zR=lin(...k.rear),re=lin(...k.roof),cr=k.crown===undefined?.045:k.crown;
  const cb=new CarKit();cb.g=g;cb.shell({lin:1,zF,zR,w:cw,side:f=>cs(f),lo:z=>belt(z)-.05,hi:re,mid:z=>re(z)+cr*smooth(-.02,.4,zF(1)-z)*smooth(-.02,.4,z-zR(1)),nF:k.nF||4,nR:k.nR||4.5,flat:k.flat,bowF:k.bowF,bowR:k.bowR,levels:[0,.2,.42,.64,.84,.95,1],cap:k.cap||[.06,.2,.5,1],dome:2,seg:10,part:r=>r<5?30:31,mat:r=>r<5?(k.mat||M.BODY):(k.roofM||M.CROOF)});
  c.cb=cb;c.belt=belt;c.lim=d.lim;
  // 轮拱内衬、底盘
  for(const a of d.ax)for(let i=0;i<10;i++){const p=t=>[a+Math.cos(t)*(ar+.004),Math.max(sill-.02,R+Math.sin(t)*(ar+.004))],u=p(i/10*PI),v=p((i+1)/10*PI);const ox=q=>{const h=c.cast('s',q[0],q[1]+.012,0);return h?h.p[0]-.012:wid(a)*.9;},xu=ox(u),xv=ox(v);for(const s of[1,-1]){g.part=46;const yu=Math.min(u[1],mid(u[0])-.06),yv=Math.min(v[1],mid(v[0])-.06);g.quad([s*.5,yu,u[0]],[s*xu,u[1],u[0]],[s*xv,v[1],v[0]],[s*.5,yv,v[0]],M.BLACK);}}
  g.part=45;g.box(0,sill-.04,0,1.1,.3,d.l*.72,M.BLACK);for(const a of d.ax)g.box(0,.2,a,1.12,Math.min(.58,mid(a+Math.sign(a)*ar)-.26),ar*2.1,M.BLACK);
  // 刹车卡钳 (不跟着轮子转)
  for(const a of d.ax)for(const s of[1,-1]){g.part=47;const t0=a>0?160:20;const A=arcP(a,R,R*.62,t0-32,t0+32,4),B=arcP(a,R,R*.4,t0+32,t0-32,4),X=s*(d.tx+.052);const q=[...A,...B];for(const t of earcut(q))g.tri(...t.map(p=>[X,p[1],p[0]]),M.CALI);}
  d.make(c,g,cb);return g;}

// 轮圈。每台车一款, 半径 1, 实例里缩放
function carWheel(style){const g=new Geo(),n=28,w=.108,rim=style.rim||.76;g.part=1;g.tube([[-w,0,0],[-w*.8,0,0],[w*.8,0,0],[w,0,0]],t=>t<.1||t>.9?.965:1,M.TIRE,n);
  const P=(s,r,a,x)=>[s*x,Math.sin(a)*r,Math.cos(a)*r];
  for(const s of[1,-1]){const ring=(r0,r1,x0,x1,m,pt)=>{g.part=pt;for(let j=0;j<n;j++){const a=j/n*TAU,b=(j+1)/n*TAU;g.quad(P(s,r0,a,x0),P(s,r0,b,x0),P(s,r1,b,x1),P(s,r1,a,x1),m);}};
    ring(.965,rim,w,w,M.TIRE,1);ring(rim,rim-.05,w+.003,w+.003,style.lip||M.RIM,3);ring(rim-.05,rim-.07,w+.003,w*.2,M.RIM,3);ring(rim-.05,.2,w*.2,w*.2,M.BLACK,4);ring(.5,.2,w*.24,w*.24,M.CHROME,5);
    const X=w+.005,pl=(p,m,pt,x=X)=>{g.part=pt;for(const t of earcut(p))g.tri(...t.map(q=>[s*x,q[1],q[0]]),m);};
    style.draw((shape,m,pt,x)=>pl(shape,m||M.RIM,pt||6,x),(k,N,shape,m,pt,x)=>{const a=k/N*TAU,c=Math.cos(a),q=Math.sin(a);pl(shape.map(p=>[p[0]*c-p[1]*q*s,p[0]*q*s+p[1]*c].map((v,i)=>i?v:v)),m||M.RIM,pt||6,x);});
    pl(arcP(0,0,.13,0,360,12).slice(0,-1),style.hub||M.RIM,8,X+.002);}
  return g;}
