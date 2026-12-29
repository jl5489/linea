/* ===== 5. 赛道与场景 ===== */
const HALF=7.4, LANES=[-5.4,-1.8,1.8,5.4], STEP=4, CHUNK=48;
const VIA={x:-27,h:10};
class World{
  constructor(R){this.R=R;this.base=0;this.chunks=new Map();this.reset();}
  reset(seed){this.sd=seed===undefined?Math.random()*1e9|0:seed;for(const c of this.chunks.values())this.R.free(c);this.chunks.clear();this.jobs=new Map();
    this.P=[];this.gates=[0];this.forks=[];this.k=[];this.h=0;this.x=0;this.z=0;this.seed=this.sd%1000;for(let i=0;i<NCH*2;i++)this.extend();}
  sid(c){return ORDER[(c+this.base)%NCH];}                 // 第 c 章用哪个场景样式
  // 逐章生成: 弯道曲率两端缓入缓出, 朝向始终限制在 ±60° 内, 所以赛道不会打结
  extend(){return seeded(mulberry(this.sd+this.gates.length*7919),()=>this.ext());}
  ext(){const g=this.gates.length-1,sty=this.sid(g),c=CH[sty],s0=this.gates[g],n=c.len/STEP,ks=new Float32Array(n);
    let s=90,h=this.h;const tight=lerp(1.2,.72,g/(g+8));
    if(c.mode!=='side')while(s<c.len-170){const rad=c.mode==='top'?rand(300,480):sty===6?rand(420,640):rand(135,290)*tight,len=rand(110,clamp(rad*1.15,120,250)),want=h>.35?-1:h<-.35?1:(RNG()<.5?-1:1);
      const pk=want/rad;for(let q=0;q<len;q+=STEP){const i=((s+q)/STEP)|0;if(i<n)ks[i]=pk*Math.pow(Math.sin(q/len*PI),1.2);}h+=pk*len*.6;s+=len+rand(10,85);}
    else{let e=this.h;}
    // 岔路: 一条路分成左右两条再合回来。hard 是近路那一侧 (车多), 另一侧是大路
    {const a=s0+(g?rand(560,760):rand(860,940)),f={a,b:a+rand(430,540),hard:RNG()<.5?-1:1};this.forks[g]=c.mode==='chase'&&sty!==6&&(g===0||RNG()<.85)?f:null;}
    const F=this.forks[g],amp=[2.2,1.0,0,4.6,1.1,1.4,.5,2.6][sty];
    for(let i=0;i<n;i++){const s=s0+i*STEP,e=smooth(0,120,i*STEP)*smooth(0,120,c.len-i*STEP);
      const y=amp*e*(Math.sin(s*.0105+this.seed)+.45*Math.sin(s*.0231+this.seed*2)+.2);
      this.P.push([this.x,y,this.z,this.h,ks[i],F?8*smooth(F.a,F.a+140,s)*smooth(F.b,F.b-140,s):0]);this.h+=ks[i]*STEP;this.x+=Math.sin(this.h)*STEP;this.z-=Math.cos(this.h)*STEP;}
    this.gates.push(s0+c.len);}
  ch(s){let i=0;while(i<this.gates.length-2&&s>=this.gates[i+1])i++;return Math.max(0,i);}
  fork(s){return this.forks[this.ch(s)];}
  split(s){if(s<0)return 0;const f=s/STEP,i=f|0,a=this.P[i],b=this.P[i+1];return a&&b?lerp(a[5],b[5],f-i):0;}   // 两条岔路各自往外挪了多少米
  // 赛道坐标 (里程 s, 横向 x, 离地 y) -> 世界坐标
  at(s,x=0,y=0,o={}){while(s>this.gates[this.gates.length-1]-1600)this.extend();
    let a,b,t;if(s<0){a=this.P[0];o.x=a[0]+Math.sin(a[3])*s+Math.cos(a[3])*x;o.y=a[1]+y;o.z=a[2]-Math.cos(a[3])*s+Math.sin(a[3])*x;o.h=a[3];o.k=0;o.g=0;return o;}
    const f=s/STEP,i=f|0;t=f-i;a=this.P[i];b=this.P[i+1];const c=this.P[Math.max(0,i-1)],d=this.P[i+2]||b;
    const h=a[3]+(b[3]-a[3])*t,H=(q0,q1,q2,q3)=>.5*(2*q1+(q2-q0)*t+(2*q0-5*q1+4*q2-q3)*t*t+(3*q1-q0-3*q2+q3)*t*t*t);
    o.x=lerp(a[0],b[0],t)+Math.cos(h)*x;o.y=H(c[1],a[1],b[1],d[1])+y;o.z=lerp(a[2],b[2],t)+Math.sin(h)*x;o.h=h;o.k=lerp(a[4],b[4],t);
    o.g=Math.atan2(lerp(b[1]-c[1],d[1]-a[1],t),2*STEP);
    if(x&&(a[5]||b[5])){const e=clamp(x/.8,-1,1),q=e*lerp(a[5],b[5],t);o.x+=Math.cos(h)*q;o.z+=Math.sin(h)*q;o.h+=e*Math.atan(lerp(b[5]-c[5],d[5]-a[5],t)/(2*STEP));}return o;}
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
  *build(i){const s0=i*CHUNK,v=[],id=[],X=[-250,-150,-100,-68,-46,-30,-20,-13,-9.6,-8.15,-7.4,-3.7,-.001,.001,3.7,7.4,8.15,9.6,13,20,30,46,68,100,150,250];
    const rows=CHUNK/STEP,nX=X.length,o={};
    const hgt=(x,s)=>{const c=this.ch(s),e=this.gates[c+1],b=this.gates[c],w=60;let y=this.terr(this.sid(c),x,s);
      if(e-s<w)y=lerp(y,this.terr(this.sid(c+1),x,s),.5*smooth(w,0,e-s)+0);if(s-b<w&&c>0)y=lerp(this.terr(this.sid(c-1),x,s),y,.5+.5*smooth(0,w,s-b));
      const ax=Math.abs(x);if(x<-9)y=this.carve(x,s,y);const ramp=x<0&&(q=>q>.01&&q<.6)(this.via(s).w);return y+(ax>7.4&&ax<9&&!ramp?.13:0);};
    // 每章的地面样式必须整段一致, 所以跨章的块在门处拆成两组顶点
    const row=(s,st)=>{const D=this.split(s);for(let j=0;j<nX;j++){this.at(s,0,0,o);const lim=o.k?.82/Math.abs(o.k):1e9,X1=X[j]+Math.sign(X[j])*D,x=o.k*X1>0?clamp(X1,-lim,lim):X1,y=hgt(X[j],s);
        const dx=(hgt(X[j]+1.5,s)-hgt(X[j]-1.5,s))/3,ds=(hgt(X[j],s+2)-hgt(X[j],Math.max(0,s-2)))/4+Math.tan(o.g),R=[Math.cos(o.h),0,Math.sin(o.h)],F=[Math.sin(o.h),0,-Math.cos(o.h)];
        const n=Math.abs(X[j])<9?norm([-F[0]*ds,1,-F[2]*ds]):norm([-R[0]*dx-F[0]*ds,1,-R[2]*dx-F[2]*ds]);
        v.push(o.x+R[0]*x,o.y+y,o.z+R[2]*x,...n,st,0,X[j],s);}};
    const mid=nX/2-1;
    let base=0;for(let r=0;r<rows;r++){const s=s0+r*STEP,st=this.sid(this.ch(s+.1));row(s,st);row(s+STEP,st);
      for(let j=0;j<nX-1;j++){if(j===mid&&(this.split(s)||this.split(s+STEP)))continue;const a=base+j,b=a+nX;id.push(a,a+1,b+1,a,b+1,b);}base+=nX*2;
      if(this.split(s)||this.split(s+STEP)){for(const q of[s,s+STEP]){const D=this.split(q);this.at(q,0,0,o);for(const e of[-D,D])v.push(o.x+Math.cos(o.h)*e,o.y+Math.min(.16,D*.3),o.z+Math.sin(o.h)*e,0,1,0,st,0,-11,q);}id.push(base,base+1,base+3,base,base+3,base+2);base+=4;}if(r%2)yield;}
    const C=this.R.upload(new Float32Array(v),id,false);C.s=s0;C.props={};const rng=mulberry(this.sd+i*104729);for(let q=0;q<CHUNK;q+=8){seeded(rng,()=>this.props(C,s0,q,q+8));if(q%16)yield;}
    for(const k in C.props)C.props[k]=new Float32Array(C.props[k]);return C;}
  props(C,s0,q0,q1){
    const put=(k,s,x,o={})=>{if(x<-9&&k!=='blob'&&k!=='twin'){const v=this.via(s);if(v.w>.02&&Math.abs(x-lerp(-7,VIA.x,v.w))<(/^(palm|tree|pine|banana)/.test(k)?8:/^(villa|hut|shop|kelong)/.test(k)?10:5))return;}const c=this.sid(this.ch(s)),p=this.at(s,x),y=o.y!==undefined?o.y:x<-9?this.carve(x,s,this.terr(c,x,s)):this.terr(c,x,s),q=o.s||1;
      (C.props[k]||(C.props[k]=[])).push(p.x,p.y+y+(o.up||0),p.z,p.h+(o.yaw||0),o.sx||q,o.sy||q,o.sz||q,o.up&&o.sz>4?p.g:0,0,o.mat||0,o.id!==undefined?o.id:rand(100),o.ex!==undefined?o.ex:(x>0?1:0));};
    for(let s=s0+q0;s<s0+q1;s+=4){
      const c=this.ch(s),st=this.sid(c),G=this.gates,into=s-G[c],left=G[c+1]-s;
      if(into===240&&st===1){put('arch',s,0,{y:0,ex:0});put('signH',s,0,{y:9,sx:2.1,sy:1.4,sz:5.4,id:0,ex:0});}if(into<4)put(c%NCH===0||c===this.goal?'finish':'gate',G[c]+.01,0,{y:0,ex:0});
      // 护栏: 每 4 米一根立柱 + 横梁, 是速度感的主要来源
      const vi=this.via(s),vm=vi.w>.02&&vi.w<.6;
      if(vi.w>.02){const x=lerp(-7,VIA.x,vi.w),b=this.via(s+4),a=this.at(s,x),z=this.at(s+4,lerp(-7,VIA.x,b.w)),yw=Math.atan2(z.x-a.x,-(z.z-a.z))-a.h,m=this.at(s+2,(x+lerp(-7,VIA.x,b.w))/2),L=C.props.cube||(C.props.cube=[]),pt=Math.atan2(b.y+z.y-vi.y-a.y,4),ln=Math.hypot(z.x-a.x,z.z-a.z,4*Math.tan(pt))+.25,yy=(a.y+vi.y+z.y+b.y)/2;
        const add=(dx,dy,sx,sy,sz,mat,pp)=>{const h=a.h+yw;L.push(m.x+Math.cos(h)*dx,yy+dy,m.z+Math.sin(h)*dx,h,sx,sy,sz,pp===undefined?pt:pp,0,mat,30+dx,4);};
        add(0,-.38,7.4,.6,ln,M.ROAD);add(-3.6,.14,.3,.7,ln,M.CURBA);if(x<-14.6)add(3.6,.14,.3,.7,ln,M.CURBA);if(vi.y>2.4&&s%16===0)add(0,-vi.y/2-3.4,1.5,vi.y+5.6,1.5,M.POLE,0);}
      if(st!==1&&st!==2)for(const sd of[-1,1]){if((st===4&&sd>0)||(sd<0&&vm))continue;put('cube',s+2,sd*8.75,{y:0,up:.72,sx:.1,sy:.3,sz:4.02,mat:M.RAIL,ex:0});put('cube',s,sd*8.85,{y:0,up:.36,sx:.14,sy:.74,sz:.14,mat:M.POLE,ex:0});}
      const sp=this.split(s),fk=this.forks[c],fd=fk?s-fk.a:-1e9,nr=q=>fd>=q&&fd<q+4;
      if(sp>.35)for(const e of[-1,1])put('cube',s+2,e*.82,{y:0,up:.34,sx:.24,sy:.36,sz:4.1,mat:s%8?M.CURBB:M.CURBA,ex:0});
      if(nr(24))put('nose',s,0,{y:0,ex:0});
      if(nr(-150)){const e=fk.hard;for(const q of[-1,1])put('signH',s,q*4.9,{y:6.2,s:1.9,id:q===e?(q<0?8:11):(q<0?14:17),ex:0});put('cube',s,0,{y:0,up:8.3,sx:19.4,sy:.25,sz:.3,mat:M.POLE,ex:0});for(const q of[-1,1])put('cube',s,q*9.6,{y:0,up:4.2,sx:.35,sy:8.4,sz:.35,mat:M.POLE,ex:0});}
      // 分隔带: 越宽种得越满
      if(sp>2.6&&s%8===0)for(const e of sp>6?[-1,1]:[0]){const big=s%24===0,k=big?(st===5?'holo':pick(st===1?['tree3','palm3','tree3']:st===3?['fern','pine','tree2']:st===5?['holo']:['palm','palm1','tree3'])):st===5?null:pick(['bush','bush2']);if(!k)continue;
        const w=e*(sp*.42)+(RNG()-.5)*(sp-2)*.3,q=big?.85:rand(.7,1.1),p=this.at(s,0);(C.props[k]||(C.props[k]=[])).push(p.x+Math.cos(p.h)*w,p.y+.1,p.z+Math.sin(p.h)*w,p.h+(st===5?0:rand(TAU)),q,q,q,0,0,0,rand(100),0);}
      // 急弯外侧的箭头牌
      const kv=this.at(s).k;if(Math.abs(kv)>1/260&&s%20===0&&!sp&&st!==2&&st!==4&&vi.w<.02)put(kv>0?'chevR':'chevL',s,-Math.sign(kv)*10.4,{});
      if(into<10||left<10)continue;
      const R=(p)=>RNG()<p,sg=R(.5)?1:-1,yw=()=>({yaw:rand(TAU)}),TR=['tree','tree1','tree2'],PM=['palm','palm','palm1'],HT=['hut','hut1','hut2'];
      if(st===0){
        // 海岸: 椰林、甘榜屋、奎笼、渔船
        if(s%24===0){put(pick(PM),s,-rand(11.5,14),{yaw:rand(TAU),s:rand(.85,1.25)});if(R(.75))put(pick(PM),s+rand(-6,6),rand(12,19),{yaw:rand(TAU),s:rand(.8,1.2)});}
        if(R(.32))put(pick(['palm','palm1','palm','tree2','banana']),s,-rand(18,60),{yaw:rand(TAU),s:rand(.9,1.4)});if(R(.32))put(R(.35)?'bush2':'bush',s,-rand(11,34),{s:rand(.7,1.5),yaw:rand(TAU)});
        if(s%44===0&&R(.6))put(pick(HT),s,-rand(24,36),{yaw:PI/2+rand(-.3,.3),s:rand(1,1.25)});if(R(.05))put('stall',s,rand(12.5,16),{yaw:-PI/2+rand(-.5,.5),s:1.1});
        if(R(.07))put(R(.7)?'boat2':'boat',s,rand(46,150),{yaw:rand(TAU),s:rand(1.2,2),y:-3.3});if(s%340===170)put('kelong',s,rand(66,96),{yaw:rand(-.4,.4),s:1.25,y:-3.4});
        if(s%560===280)put('light',s,28,{s:1.5});
      }else if(st===1){
        // 两排骑楼, 四种立面混排。地标占位: 古庙在左, 红屋在右
        const tp=into>=760&&into<800,rh=into>=316&&into<344;
        if(into>=776&&into<780){put('temple',s,-26,{yaw:PI/2,s:1.25,ex:0});put('signH',s,-15.4,{yaw:PI/2,y:6.1,sx:1.5,sy:1.4,sz:1,id:5});}
        if(into>=328&&into<332){put('redhouse',s,20.6,{yaw:-PI/2,s:1.1});put('signH',s-3,14.9,{yaw:-PI/2,y:3.9,s:.8,id:4});}
        if(s%8===0)for(const sd of[-1,1]){if(!(sd<0&&tp)&&!(sd>0&&rh)){const k=pick(['shop','shop1','shop1','shop2','shop3']);put(k,s+4,sd*20,{yaw:sd>0?-PI/2:PI/2,sx:1.3,sy:rand(.94,1.08),sz:1,mat:pick([M.WALL1,M.WALL2,M.WALL3,M.WALL4,M.CWHITE,M.PINK,M.MINT]),id:pick([4,13,15,16,21,23])});if(R(.45))put('signV',s+rand(1,7),sd*13.6,{y:rand(3.9,4.4),s:rand(1.05,1.4),id:rand(16)|0});}if(R(.4))put(pick(TR),s,sd*rand(36,70),{...yw(),s:rand(1.1,1.8)});}
        if(s%180===60)put('signH',s,-10,{y:3.4,s:.62,id:1+((s/180|0)%3)}),put('cube',s,-10,{y:0,up:1.7,sx:.12,sy:3.4,sz:.12,mat:M.POLE});
        if(s%48===0&&sp<.5)put('lantern',s,0,{y:0,ex:0});if(s%32===16)put('lamp',s,sg*9.3,{yaw:sg>0?0:PI});if(s%40===20)put(R(.5)?'palm3':'tree3',s,-sg*10.6,{...yw(),s:rand(.72,.95)});if(R(.09))put('bush2',s,sg*9.8,{s:.6});if(R(.05))put('stall',s,sg*11.6,{yaw:sg>0?-PI/2:PI/2});
      }else if(st===6){
        // 长堤: 左边输水管, 右边是新柔捷运高架
        if(s%12===0&&vi.w===0&&this.via(s+12).w===0)put('pipe',s+6,-15.6,{y:-.3,ex:0});if(s%12===0)put('rts',s+6,36,{y:-3.4,ex:0});if(s%36===0)for(const sd of[-1,1])put('lamp',s,sd*9.5,{yaw:sd>0?0:PI});
        if(R(.05))put(R(.6)?'boat2':'boat',s,sg*rand(60,190),{yaw:rand(TAU),s:rand(1.2,2.2),y:-3.4});
        if(into===400||into===1000){put('signH',s,0,{y:6.3,s:2.2,id:into===400?6:7,ex:0});put('cube',s,0,{y:0,up:8.7,sx:19.4,sy:.25,sz:.3,mat:M.POLE,ex:0});for(const sd of[-1,1])put('cube',s,sd*9.6,{y:0,up:4.4,sx:.35,sy:8.8,sz:.35,mat:M.POLE,ex:0});}
      }else if(st===7){
        // 海峡边: 大王椰、雨树、甘榜屋, 海上奎笼
        if(s%28===0){put('palm3',s,rand(12,13.5),{yaw:rand(TAU),s:rand(.9,1.1)});put('lamp',s+12,9.5,{});}const lm=(into>480&&into<570)||(into>1070&&into<1175);if(!lm&&R(.24))put(pick(TR),s,-rand(15,75),{...yw(),s:rand(1,1.6)});if(R(.2))put(R(.4)?'bush2':'bush',s,-rand(11,30),{s:rand(.6,1.2)});
        if(R(.05))put(R(.7)?'boat2':'boat',s,rand(40,170),{yaw:rand(TAU),s:rand(1.1,2),y:-3.3});if(!lm&&s%52===0)put(pick(HT),s,-rand(26,44),{yaw:PI/2+rand(-.2,.2),s:rand(1,1.25)});if(R(.04))put('stall',s,12.6,{yaw:-PI/2});if(s%420===200)put('kelong',s,rand(64,90),{yaw:rand(-.4,.4),s:1.25,y:-3.4});
        if(into>=520&&into<524)put('mosque',s,-44,{yaw:PI/2,s:1.05,ex:0});if(into>=1120&&into<1124)put('sib',s,-66,{yaw:PI/2,s:1,ex:0});
      }else if(st===2){
        if(R(.55))put(pick(['tree','tree1','tree2','palm2','palm2','palm']),s,sg*rand(15,58),{...yw(),s:rand(1,1.6)});if(R(.3))put(pick(['hut','hut1','hut2','villa']),s,sg*rand(19,52),{yaw:pick([0,PI/2]),s:rand(1.1,1.6),mat:M.WALL1});if(R(.5))put(R(.3)?'bush2':'bush',s,sg*rand(11,50),{s:rand(1,2)});
        if(s%36===0)for(const sd of[-1,1])put('palm3',s,sd*11.5,{...yw(),s:.9});
      }else if(st===3){
        if(R(.2))put('pine',s,sg*rand(12,60),{...yw(),s:rand(1,1.8)});if(R(.14))put(pick(['tree1','tree2','fern']),s,-rand(13,90),{...yw(),s:rand(1,1.6)});if(R(.12))put('fern',s,sg*rand(11,26),{...yw(),s:rand(.8,1.3)});if(R(.045))put('villa',s,-rand(26,55),{yaw:PI/2+rand(-.3,.3)});
        if(s%60===0)put('lamp',s,-9.6,{yaw:PI});if(s%480===240){put('signH',s,13,{y:2.2,s:1.2,id:18});for(const e of[-1.6,1.6])put('cube',s,13+e,{up:1.2,sx:.16,sy:2.6,sz:.16,mat:M.TRUNK});}
      }else if(st===4){
        if(R(.42))put(pick(['palm','palm1','palm2','tree','tree2','banana','pine']),s,-rand(12,60),{yaw:rand(TAU),s:rand(1,1.7),ex:0});if(R(.13))put(pick(['hut','hut1','shop1','villa']),s,-rand(20,52),{yaw:PI/2,s:rand(1,1.4),mat:pick([M.WALL1,M.WALL2,M.WALL3]),id:4,ex:0});
        if(R(.3))put('bush',s,-rand(10,24),{s:rand(.8,1.8),ex:0});if(s%96===0)put('lamp',s,-9.5,{yaw:PI,ex:0});
      }else{
        if(s%12===0)for(const sd of[-1,1]){const w=rand(11,17),h=rand(14,58)+(R(.18)?45:0),x=sd*(20+w/2+rand(0,3)),m=pick([M.WALL1,M.WALL2,M.WALL3,M.WALL4]);if(h>30&&R(.6))put('tower2',s+6,x,{sx:w,sy:h,sz:11,mat:m,ex:3});else{put('tower',s+6,x,{sx:w,sy:h,sz:rand(10,12),mat:m,ex:3});put('cap',s+6,x,{y:h,sx:w,sy:w*.7,sz:11,ex:3});}
          if(R(.4))put('cube',s+6,sd*19.7,{y:rand(6,Math.min(h-3,26)),sx:.4,sy:rand(3,9),sz:rand(1.2,3.4),mat:pick([M.NEON1,M.NEON2,M.WINLIT]),ex:3});if(R(.16))put('signV',s+6,sd*18.6,{y:rand(5,10),s:rand(1.8,3),id:rand(16)|0});
          if(R(.6)){const w2=rand(14,24),h2=rand(40,120);put(R(.5)?'tower2':'tower',s,sd*rand(52,95),{sx:w2,sy:h2,sz:w2,mat:m,ex:3});}}
        if(s%32===0)for(const sd of[-1,1])put('lamp',s,sd*9.4,{yaw:sd>0?0:PI});if(s%72===36)put('holo',s,sg*13,{s:rand(1.1,1.5),ex:0});if(s%148===0&&sp<.1)put('ringway',s,0,{y:0,ex:0});if(s%300===120)put('signH',s,sg*14,{y:5,s:1.5,id:pick([10,19])}),put('cube',s,sg*14,{up:2.6,sx:.2,sy:5.2,sz:.2,mat:M.POLE});if(s%64===0)put('palm3',s,-sg*12,{s:.9});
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
