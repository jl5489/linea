/* ===== 5. 赛道与场景 ===== */
const HALF=7.4, LANES=[-5.4,-1.8,1.8,5.4], STEP=4, CHUNK=48;
const VIA={x:-27,h:10};
class World{
  constructor(R){this.R=R;this.base=0;this.chunks=new Map();this.reset();}
  reset(seed){this.sd=seed===undefined?Math.random()*1e9|0:seed;for(const c of this.chunks.values())this.R.free(c);this.chunks.clear();this.jobs=new Map();
    this.P=[];this.gates=[0];this.k=[];this.h=0;this.x=0;this.z=0;this.seed=this.sd%1000;for(let i=0;i<NCH*2;i++)this.extend();}
  sid(c){return ORDER[(c+this.base)%NCH];}                 // 第 c 章用哪个场景样式
  // 逐章生成: 弯道曲率两端缓入缓出, 朝向始终限制在 ±60° 内, 所以赛道不会打结
  extend(){return seeded(mulberry(this.sd+this.gates.length*7919),()=>this.ext());}
  ext(){const g=this.gates.length-1,sty=this.sid(g),c=CH[sty],s0=this.gates[g],n=c.len/STEP,ks=new Float32Array(n);
    let s=90,h=this.h;
    if(c.mode!=='side')while(s<c.len-170){const len=rand(130,250),rad=c.mode==='top'?rand(330,520):sty===6?rand(620,900):rand(210,420),want=h>.35?-1:h<-.35?1:(RNG()<.5?-1:1);
      const pk=want/rad;for(let q=0;q<len;q+=STEP){const i=((s+q)/STEP)|0;if(i<n)ks[i]=pk*Math.pow(Math.sin(q/len*PI),1.2);}h+=pk*len*.6;s+=len+rand(30,150);}
    else{let e=this.h;}
    const amp=[2.2,1.0,0,4.6,1.1,1.4,.5,2.6][sty];
    for(let i=0;i<n;i++){const s=s0+i*STEP,e=smooth(0,120,i*STEP)*smooth(0,120,c.len-i*STEP);
      const y=amp*e*(Math.sin(s*.0105+this.seed)+.45*Math.sin(s*.0231+this.seed*2)+.2);
      this.P.push([this.x,y,this.z,this.h,ks[i]]);this.h+=ks[i]*STEP;this.x+=Math.sin(this.h)*STEP;this.z-=Math.cos(this.h)*STEP;}
    this.gates.push(s0+c.len);}
  ch(s){let i=0;while(i<this.gates.length-2&&s>=this.gates[i+1])i++;return Math.max(0,i);}
  // 赛道坐标 (里程 s, 横向 x, 离地 y) -> 世界坐标
  at(s,x=0,y=0,o={}){while(s>this.gates[this.gates.length-1]-1600)this.extend();
    let a,b,t;if(s<0){a=this.P[0];o.x=a[0]+Math.sin(a[3])*s+Math.cos(a[3])*x;o.y=a[1]+y;o.z=a[2]-Math.cos(a[3])*s+Math.sin(a[3])*x;o.h=a[3];o.k=0;o.g=0;return o;}
    const f=s/STEP,i=f|0;t=f-i;a=this.P[i];b=this.P[i+1];const c=this.P[Math.max(0,i-1)],d=this.P[i+2]||b;
    const h=a[3]+(b[3]-a[3])*t,H=(q0,q1,q2,q3)=>.5*(2*q1+(q2-q0)*t+(2*q0-5*q1+4*q2-q3)*t*t+(3*q1-q0-3*q2+q3)*t*t*t);
    o.x=lerp(a[0],b[0],t)+Math.cos(h)*x;o.y=H(c[1],a[1],b[1],d[1])+y;o.z=lerp(a[2],b[2],t)+Math.sin(h)*x;o.h=h;o.k=lerp(a[4],b[4],t);
    o.g=Math.atan2(lerp(b[1]-c[1],d[1]-a[1],t),2*STEP);return o;}
  // 高架引道: w = 横向并过去的程度, y = 桥面高度
  via(s){const G=this.gates,c=this.ch(s),side=q=>q>=0&&CH[this.sid(q)].mode==='side';let w=0,y=0;const up=d=>[smooth(-190,-80,d),smooth(-150,40,d)];
    if(side(c)){const a=c?up(s-G[c])[1]:1,b=up(G[c+1]-s)[1];w=1;y=VIA.h*Math.min(a,b);}else if(side(c+1)){const q=up(s-G[c+1]);w=q[0];y=VIA.h*q[1];}else if(side(c-1)){const q=up(G[c]-s);w=q[0];y=VIA.h*q[1];}return{w,y};}
  // 引道经过的山坡要挖开, 桥面不会被地形顶起来
  carve(x,s,y){const v=this.via(s);if(v.w<.01)return y;const d=Math.abs(x-lerp(-7,VIA.x,v.w));return d<13?Math.min(y,lerp(v.y-.7,Math.max(y,v.y-.7),smooth(5.5,13,d))):y;}
  terr(st,x,s){const a=Math.abs(x)-10;if(a<=0)return 0;const n=noise1(s*.018+this.seed)*.7+noise1(s*.05+x*.02)*.3;
    switch(st){
      case 0:return x>0?-3.2*smooth(3,22,a):smooth(14,120,a)*(9+16*n);
      case 3:return x<0?smooth(1,95,a)*(20+26*n):-smooth(1,40,a)*11+smooth(60,240,a)*(34+30*n);
      case 4:return x>0?-7*smooth(1,16,a):smooth(10,60,a)*(.6+2.6*n)-smooth(70,200,a)*6;
      case 2:return 0;
      case 6:return -3.4*smooth(6,8.5,a);
      case 7:return x>0?-3.2*smooth(8,10.5,a):smooth(16,70,a)*(13+5*n);
      default:return smooth(90,250,a)*6*n;}}
  // 生成器: 可以在任意一步停下, 下一帧接着建
  *build(i){const s0=i*CHUNK,v=[],id=[],X=[-250,-150,-100,-68,-46,-30,-20,-13,-9.6,-8.15,-7.4,-3.7,0,3.7,7.4,8.15,9.6,13,20,30,46,68,100,150,250];
    const rows=CHUNK/STEP,nX=X.length,o={};
    const hgt=(x,s)=>{const c=this.ch(s),e=this.gates[c+1],b=this.gates[c],w=60;let y=this.terr(this.sid(c),x,s);
      if(e-s<w)y=lerp(y,this.terr(this.sid(c+1),x,s),.5*smooth(w,0,e-s)+0);if(s-b<w&&c>0)y=lerp(this.terr(this.sid(c-1),x,s),y,.5+.5*smooth(0,w,s-b));
      const ax=Math.abs(x);if(x<-9)y=this.carve(x,s,y);const ramp=x<0&&(q=>q>.01&&q<.6)(this.via(s).w);return y+(ax>7.4&&ax<9&&!ramp?.13:0);};
    // 每章的地面样式必须整段一致, 所以跨章的块在门处拆成两组顶点
    const row=(s,st)=>{for(let j=0;j<nX;j++){this.at(s,0,0,o);const lim=o.k?.82/Math.abs(o.k):1e9,x=o.k*X[j]>0?clamp(X[j],-lim,lim):X[j],y=hgt(X[j],s);
        const dx=(hgt(X[j]+1.5,s)-hgt(X[j]-1.5,s))/3,ds=(hgt(X[j],s+2)-hgt(X[j],Math.max(0,s-2)))/4+Math.tan(o.g),R=[Math.cos(o.h),0,Math.sin(o.h)],F=[Math.sin(o.h),0,-Math.cos(o.h)];
        const n=Math.abs(X[j])<9?norm([-F[0]*ds,1,-F[2]*ds]):norm([-R[0]*dx-F[0]*ds,1,-R[2]*dx-F[2]*ds]);
        v.push(o.x+R[0]*x,o.y+y,o.z+R[2]*x,...n,st,0,x,s);}};
    let base=0;for(let r=0;r<rows;r++){const s=s0+r*STEP,st=this.sid(this.ch(s+.1));row(s,st);row(s+STEP,st);
      for(let j=0;j<nX-1;j++){const a=base+j,b=a+nX;id.push(a,a+1,b+1,a,b+1,b);}base+=nX*2;if(r%2)yield;}
    const C=this.R.upload(new Float32Array(v),id,false);C.s=s0;C.props={};const rng=mulberry(this.sd+i*104729);for(let q=0;q<CHUNK;q+=8){seeded(rng,()=>this.props(C,s0,q,q+8));if(q%16)yield;}
    for(const k in C.props)C.props[k]=new Float32Array(C.props[k]);return C;}
  props(C,s0,q0,q1){
    const put=(k,s,x,o={})=>{if(x<-9&&k!=='blob'&&k!=='twin'){const v=this.via(s);if(v.w>.02&&Math.abs(x-lerp(-7,VIA.x,v.w))<(k==='palm'||k==='tree'?7.5:k==='villa'||k==='hut'||k==='shop'?9.5:5))return;}const c=this.sid(this.ch(s)),p=this.at(s,x),y=o.y!==undefined?o.y:x<-9?this.carve(x,s,this.terr(c,x,s)):this.terr(c,x,s),q=o.s||1;
      (C.props[k]||(C.props[k]=[])).push(p.x,p.y+y+(o.up||0),p.z,p.h+(o.yaw||0),o.sx||q,o.sy||q,o.sz||q,0,0,o.mat||0,o.id!==undefined?o.id:rand(100),o.ex!==undefined?o.ex:(x>0?1:0));};
    for(let s=s0+q0;s<s0+q1;s+=4){
      const c=this.ch(s),st=this.sid(c),G=this.gates,into=s-G[c],left=G[c+1]-s;
      if(into===240&&st===1){put('arch',s,0,{y:0,ex:0});put('signH',s,0,{y:9,sx:2.1,sy:1.4,sz:5.4,id:0,ex:0});}if(into<4)put(c%NCH===0||c===this.goal?'finish':'gate',G[c]+.01,0,{y:0,ex:0});
      // 护栏: 每 4 米一根立柱 + 横梁, 是速度感的主要来源
      const vi=this.via(s),vm=vi.w>.02&&vi.w<.6;
      if(vi.w>.02){const x=lerp(-7,VIA.x,vi.w),b=this.via(s+4),a=this.at(s,x),z=this.at(s+4,lerp(-7,VIA.x,b.w)),yw=Math.atan2(z.x-a.x,-(z.z-a.z))-a.h,m=this.at(s+2,(x+lerp(-7,VIA.x,b.w))/2),L=C.props.cube||(C.props.cube=[]),pt=Math.atan2(b.y+z.y-vi.y-a.y,4),ln=Math.hypot(z.x-a.x,z.z-a.z,4*Math.tan(pt))+.25,yy=(a.y+vi.y+z.y+b.y)/2;
        const add=(dx,dy,sx,sy,sz,mat,pp)=>{const h=a.h+yw;L.push(m.x+Math.cos(h)*dx,yy+dy,m.z+Math.sin(h)*dx,h,sx,sy,sz,pp===undefined?pt:pp,0,mat,30+dx,4);};
        add(0,-.38,7.4,.6,ln,M.ROAD);add(-3.6,.14,.3,.7,ln,M.CURBA);if(x<-14.6)add(3.6,.14,.3,.7,ln,M.CURBA);if(vi.y>2.4&&s%16===0)add(0,-vi.y/2-3.4,1.5,vi.y+5.6,1.5,M.POLE,0);}
      if(st!==1&&st!==2)for(const sd of[-1,1]){if((st===4&&sd>0)||(sd<0&&vm))continue;put('cube',s+2,sd*8.75,{y:0,up:.72,sx:.1,sy:.3,sz:4.02,mat:M.RAIL,ex:0});put('cube',s,sd*8.85,{y:0,up:.36,sx:.14,sy:.74,sz:.14,mat:M.POLE,ex:0});}
      if(into<10||left<10)continue;
      const R=(p)=>RNG()<p,sg=R(.5)?1:-1;
      if(st===0){
        if(s%24===0){put('palm',s,-rand(11.5,14),{yaw:rand(TAU),s:rand(.85,1.25)});if(R(.75))put('palm',s+rand(-6,6),rand(12,19),{yaw:rand(TAU),s:rand(.8,1.2)});}
        if(R(.32))put('palm',s,-rand(18,60),{yaw:rand(TAU),s:rand(.9,1.5)});if(R(.3))put('bush',s,-rand(11,34),{s:rand(.7,1.5),yaw:rand(TAU)});
        if(R(.05))put('hut',s,-rand(24,46),{yaw:PI/2+rand(-.4,.4),s:rand(1,1.4)});if(R(.06))put('boat',s,rand(50,170),{yaw:rand(TAU),s:rand(1.1,2.2),y:-3.3});
        if(s%560===280)put('light',s,28,{s:1.5});
      }else if(st===1){
        // 两排骑楼, 尺寸略有错落
        // 地标占位: 古庙在左, 红屋在右; 其余是两三层骑楼混排, 招牌竖着挂出来
        const tp=into>=760&&into<800,rh=into>=320&&into<340;
        if(into>=776&&into<780){put('temple',s,-26,{yaw:PI/2,s:1.25,ex:0});put('signH',s,-15.4,{yaw:PI/2,y:6.1,sx:1.5,sy:1.4,sz:1,id:5});}
        if(into>=328&&into<332){put('shop2',s,21,{yaw:-PI/2,sx:2.5,sy:1.12,sz:1.1,mat:M.GATE});put('signH',s,14.9,{yaw:-PI/2,y:3.6,s:1.1,id:4});}
        if(s%8===0)for(const sd of[-1,1]){if(!(sd<0&&tp)&&!(sd>0&&rh)){const three=R(.4);put(three?'shop2':'shop',s+4,sd*20,{yaw:sd>0?-PI/2:PI/2,sx:1.3,sy:three?rand(.85,1):rand(.95,1.25),sz:1,mat:pick([M.WALL1,M.WALL2,M.WALL3,M.WALL4,M.WALL1,M.CWHITE])});if(R(.62))put('signV',s+rand(1,7),sd*13.6,{y:rand(3.7,4.3),s:rand(1.05,1.4),id:rand(16)|0});}if(R(.5))put('tree',s,sd*rand(36,70),{s:rand(1.2,2.2)});}
        if(s%180===60)put('signH',s,-10,{y:3.4,s:.62,id:1+((s/180|0)%3)}),put('cube',s,-10,{y:0,up:1.7,sx:.12,sy:3.4,sz:.12,mat:M.POLE});
        if(s%48===0)put('lantern',s,0,{y:0,ex:0});if(s%32===16)put('lamp',s,sg*9.3,{yaw:sg>0?0:PI});if(R(.08))put('bush',s,sg*9.6,{s:.6});
      }else if(st===6){
        if(s%12===0&&vi.w===0&&this.via(s+12).w===0)put('pipe',s+6,-15.6,{y:-.3,ex:0});if(s%36===0)for(const sd of[-1,1])put('lamp',s,sd*9.5,{yaw:sd>0?0:PI});
        if(R(.05))put('boat',s,sg*rand(60,190),{yaw:rand(TAU),s:rand(1.2,2.4),y:-3.4});
        if(into===400||into===1000){put('signH',s,0,{y:6.3,s:2.2,id:into===400?6:7,ex:0});put('cube',s,0,{y:0,up:8.7,sx:19.4,sy:.25,sz:.3,mat:M.POLE,ex:0});for(const sd of[-1,1])put('cube',s,sd*9.6,{y:0,up:4.4,sx:.35,sy:8.8,sz:.35,mat:M.POLE,ex:0});}
      }else if(st===7){
        if(s%28===0){put('palm',s,rand(12,13.5),{yaw:rand(TAU),s:rand(.85,1.05)});put('lamp',s+12,9.5,{});}const lm=(into>480&&into<570)||(into>1070&&into<1175);if(!lm&&R(.3))put('tree',s,-rand(13,75),{s:rand(.9,1.7)});if(R(.2))put('bush',s,-rand(11,30),{s:rand(.6,1.2)});
        if(R(.05))put('boat',s,rand(40,170),{yaw:rand(TAU),s:rand(1.1,2.2),y:-3.3});if(!lm&&R(.07))put('villa',s,-rand(70,95),{yaw:PI/2});
        if(into>=520&&into<524)put('mosque',s,-44,{yaw:PI/2,s:1.05,ex:0});if(into>=1120&&into<1124)put('sib',s,-66,{yaw:PI/2,s:1,ex:0});
      }else if(st===2){
        if(R(.55))put(R(.6)?'tree':'pine',s,sg*rand(15,58),{s:rand(1.1,2)});if(R(.3))put(R(.5)?'hut':'villa',s,sg*rand(17,52),{yaw:pick([0,PI/2]),s:rand(1.1,1.7),mat:M.WALL1});if(R(.5))put('bush',s,sg*rand(11,50),{s:rand(1,2)});
        if(s%36===0)for(const sd of[-1,1])put('tree',s,sd*11.5,{s:.9});
      }else if(st===3){
        if(R(.22))put('pine',s,sg*rand(12,60),{s:rand(1,2)});if(R(.16))put('tree',s,-rand(13,90),{s:rand(1,1.8)});if(R(.045))put('villa',s,-rand(26,55),{yaw:PI/2+rand(-.3,.3)});
        if(s%60===0)put('lamp',s,-9.6,{yaw:PI});if(R(.03))put('board',s,sg*13,{yaw:0});
      }else if(st===4){
        if(R(.42))put(pick(['palm','palm','tree','pine']),s,-rand(12,60),{yaw:rand(TAU),s:rand(1,1.9),ex:0});if(R(.13))put(pick(['hut','shop','villa']),s,-rand(20,52),{yaw:PI/2,s:rand(1,1.5),mat:pick([M.WALL1,M.WALL2,M.WALL3]),ex:0});
        if(R(.3))put('bush',s,-rand(10,24),{s:rand(.8,1.8),ex:0});if(s%96===0)put('lamp',s,-9.5,{yaw:PI,ex:0});
      }else{
        if(s%12===0)for(const sd of[-1,1]){const w=rand(11,17),h=rand(14,58)+(R(.18)?45:0),x=sd*(20+w/2+rand(0,3)),m=pick([M.WALL1,M.WALL2,M.WALL3,M.WALL4]);put('tower',s+6,x,{sx:w,sy:h,sz:rand(10,12),mat:m,ex:3});put('cap',s+6,x,{y:h,sx:w,sy:w*.7,sz:11,ex:3});
          if(R(.5))put('cube',s+6,sd*19.7,{y:rand(6,Math.min(h-3,26)),sx:.4,sy:rand(3,9),sz:rand(1.2,3.4),mat:pick([M.NEON1,M.NEON2,M.WINLIT]),ex:3});
          if(R(.6)){const w2=rand(14,24),h2=rand(40,120);put('tower',s,sd*rand(52,95),{sx:w2,sy:h2,sz:w2,mat:m,ex:3});}}
        if(s%32===0)for(const sd of[-1,1])put('lamp',s,sd*9.4,{yaw:sd>0?0:PI});if(R(.05))put('board',s,sg*13.5,{s:1.15});if(s%64===0)put('palm',s,sg*12,{s:.9});
        if(into>=1240&&into<1244)put('twin',s,-120,{s:1.25,ex:3});
      }
      if(R(.5)&&st!==4&&st!==2){const x=sg*rand(180,620),r=rand(14,34),y=rand(95,190),n=3+(rand(3)|0);for(let k=0;k<n;k++)put('blob',s,x+(k-n/2)*r*.95,{y:y+rand(-3,5),sx:r*rand(.7,1.1),sy:r*rand(.42,.62),sz:r*.6,mat:M.CLOUD,ex:4});}
    }}
  // 只保留视野附近的块; 每帧最多新建两块, 避免卡顿
  update(s,ahead,behind,all){const a=Math.floor((s-behind)/CHUNK),b=Math.floor((s+ahead)/CHUNK),lo=Math.max(0,a);let n=0;
    for(const[i,c]of this.chunks)if(i<lo-1||i>b+3){this.R.free(c);this.chunks.delete(i);}
    const t0=performance.now(),run=(i,force)=>{let j=this.jobs.get(i);if(!j){this.at((i+2)*CHUNK);this.jobs.set(i,j=this.build(i));}for(;;){const r=j.next();if(r.done){this.jobs.delete(i);this.chunks.set(i,r.value);return true;}if(!force&&performance.now()-t0>1.2)return false;}};
    for(const i of this.jobs.keys())if(i<lo||i>b)this.jobs.delete(i);
    // 近处缺块必须马上补, 远处的每帧最多花 1.2 毫秒慢慢建
    for(let i=lo;i<=b;i++)if(!this.chunks.has(i)&&!run(i,all||i*CHUNK<s+260))break;}
  emit(s,ahead,behind,noCloud,out=[]){for(const c of this.chunks.values()){if(c.s+CHUNK<s-behind||c.s>=s+ahead)continue;out.push(c);for(const k in c.props){if(noCloud&&k==='blob')continue;this.R.addMany(k,c.props[k]);}}return out;}
}
