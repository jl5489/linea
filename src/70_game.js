/* ===== 7. 游戏逻辑 ===== */
const CALM=matchMedia('(prefers-reduced-motion: reduce)').matches;
// 玩家车型: v 极速 / a 加速 / h 操控 / d 受伤倍率
const GARAGE=[
  {k:'car',name:'Honda City RS',tip:'平顺直加速，什么路都好开',v:1,a:1,h:1,d:1},
  {k:'hatch',name:'Perodua Myvi',tip:'起步轻快，钻缝之王，但比较脆',v:.96,a:1.06,h:1.2,d:1.15},
  {k:'bmw',name:'BMW M3',tip:'换挡干脆，回火噼啪，又快又稳',v:1.04,a:1.12,h:1.06,d:1.1},
  {k:'supra',name:'Toyota GR Supra',tip:'涡轮先憋再爆，极速最高，撞了最痛',v:1.08,a:1.2,h:1,d:1.35},
  {k:'tesla',name:'Tesla Roadster',tip:'冷气喷射，瞬间弹射，跳起来会翻滚',v:1.02,a:1.22,h:1.04,d:1.15,hop:.65},
  {k:'gclass',name:'Mercedes G-Class',tip:'起步沉，越跑越有力，几乎撞不坏',v:.95,a:.95,h:.92,d:.55}].map(c=>({...c,k:'n_'+c.k,f:FEEL[c.k]}));
const KIND={bmw:{l:4.76,w:1.86,h:1.42,r:.345,ax:[1.47,-1.37],tx:.8},tesla:{l:4.72,w:1.85,h:1.44,r:.35,ax:[1.47,-1.4],tx:.8},gclass:{l:4.9,w:1.92,h:1.97,r:.41,ax:[1.5,-1.38],tx:.82},car:{l:4.55,w:1.8,h:1.45,r:.325,ax:[1.36,-1.27],tx:.755},hatch:{l:3.9,w:1.72,h:1.5,r:.325,ax:[1.2,-1.2],tx:.74},suv:{l:4.5,w:1.88,h:1.72,r:.37,ax:[1.35,-1.35],tx:.8},moto:{l:1.9,w:.72,h:1.85,r:.3,ax:[.68,-.66],tx:0},truck:{l:7,w:2.35,h:3.1,r:.46,ax:[2.5,-1.4,-2.5],tx:.95}};
for(const k in NEWCAR){const d=NEWCAR[k];KIND['n_'+k]={l:d.l,w:Math.max(...d.width.map(p=>p[1]))*2,h:Math.max(...d.cab.roof.map(p=>p[1]))+.04,r:d.r,ax:d.ax,tx:d.tx,wheel:'w_'+k,f:FEEL[k]};}
const FAR={n_car:'car',n_hatch:'hatch',n_bmw:'bmw',n_supra:'bmw',n_tesla:'tesla',n_gclass:'gclass'};
const PAINT=[M.CWHITE,M.BLUE,M.YELLOW,M.GREEN,M.GREY,M.CWHITE];
// 各视角的速度 (m/s): 极速 / 氮气极速 / 车流
const SPEED={chase:{v:66,b:88,t:27,a:13.5},top:{v:35,b:45,t:14,a:11},side:{v:26,b:32,t:7,a:12}};
/* 难度: 每项是 [刚开始, 一直跑下去会趋近的值], 每过一张地图难一点, 永远不会到顶 (见 lv)。
   k 车速倍率 / sec 相邻两排车之间给多少秒反应 / two 一排挡两条道的概率 / sway 车辆左右晃动幅度 / mv 会变道的车的比例
   dmg 伤害 / time 限时倍率 / obs 路障间距倍率 / hole 坑洞间距(米) / jump 横版障碍间隔秒数 */
const DIFF=[{name:'轻松',k:[.82,1.12],sec:[2.7,1.5],two:[0,.6],sway:[0,.4],mv:[0,.5],dmg:[.6,1],time:[1.45,1],obs:[1.6,.9],hole:[900,340],jump:[2.9,1.9]},
 {name:'普通',k:[1.08,1.36],sec:[1.4,.86],two:[.5,1],sway:[.3,.6],mv:[.3,.9],dmg:[1.25,1.7],time:[.9,.76],obs:[.85,.5],hole:[420,170],jump:[1.95,1.4]},
 {name:'疯狂',k:[1.24,1.5],sec:[1.08,.72],two:[.8,1],sway:[.45,.7],mv:[.6,1],dmg:[1.6,2.2],time:[.84,.72],obs:[.62,.42],hole:[260,120],jump:[1.55,1.2]}];
const lv=c=>c/(c+8);
const START=120;

const BG={hills:'ringH',mountains:'ringM',city:'ringC'};
class Game{
  constructor(R){this.R=R;this.W=new World(R);this.key={};this.press={};this.time=0;this.phase='title';this.paused=false;this.parts=[];
    this.wantDif=store.get('dif',1);this.my=GARAGE[store.get('car',0)]||GARAGE[0];this.skin=paintOf(store.get('paint',['024b0','524b0','b24b0','d24b0','124b0','924b0','324b0','a24b0'][store.get('col',0)%8]));this.reset(true);}
  reset(demo,mp){this.demo=demo;this.mp=mp||null;this.dif=mp?mp.diff:demo?1:this.wantDif;this.D=DIFF[this.dif];this.raceT=0;this.flow=0;this.rowA=[];this.rowS=[0];this.rowOpen=1;this.spec=0;this.charge=.35;this.rocket=0;this.slowmo=0;this.smash=0;this.crash0=0;this.pack=PACKS[Prog.pack]&&Prog.has(Prog.pack)?Prog.pack:'ink';const sd=mp?mp.seed:Math.random()*1e9|0;this.W.goal=mp?mp.len:NCH;this.W.reset(sd);this.seg=[];this.lapT0=0;this.lapTime=0;this.rowR=mulberry(sd+4242);this.hits=new Set();this.skill=null;this.shield=0;this.magnet=0;const t0=this.W.sid(0);this.P={s:START,x:-1.8,v:demo?50:0,vx:0,y:0,vy:0,steer:0,yaw:0,roll:0,pitch:0,hp:100,nitro:demo?0:.35,boost:0,slide:0,dir:1,inv:0,jumps:0,spin:0,wheel:0,air:0,flip:0,fdir:1,gr:0,cut:0,pop:0,spool:0,wing:0,dead:0,hop:0,sq:0,sqv:0};
    Object.assign(this,{lap:0,color:demo?.55:0,colR:0,score:0,combo:0,comboT:0,clock:Math.round(35*this.D.time[0]),elapsed:0,full:false,wave:-1,themeA:t0,themeB:t0,chapter:0,camT:{chase:+(CH[t0].mode==='chase'),top:+(CH[t0].mode==='top'),side:+(CH[t0].mode==='side')},camYaw:null,camX:-1.8,camY:0,
      shake:0,hit:0,slow:1,wash:0,scrape:0,colSum:0,colN:0,ai:{x:-1.8},stat:{drops:0,near:0,top:0,maxCombo:0,stomp:0,crash:0},pitchRun:0,dropT:0,gatePos:null,fade:0,overT:0,orbit:0});
    this.cursors(sd);this.parts.length=0;this.R.splats.fill(0);this.W.update(this.P.s,760,140,true);}
  // 道具和车流从头铺起。同一颗种子铺出来永远一样
  cursors(sd){Object.assign(this,{cars:[],items:[],obs:[],live:new Map(),rg:{c:mulberry(sd+1),d:mulberry(sd+2),o:mulberry(sd+3),p:mulberry(sd+4),k:mulberry(sd+5),h:mulberry(sd+6)},spawnS:START+130,dropS:START+45,obsS:START+420,padS:START+300,boxS:START+190,holeS:START+700});}
  // plain: 不含车型加成, 车流排距用它, 这样换车不会改变路况
  dv(key,c=this.chapter){const a=this.D[key];return lerp(a[0],a[1],lv(c));}
  S(m,plain,ch){const q=SPEED[m],k=this.dv('k',ch),c=plain||m==='side'?{v:1,a:1}:this.my;return{v:q.v*k*c.v,b:q.b*k*c.v,t:q.t,a:q.a*(.6+.4*k)*c.a};}
  // 每章有一条边道封闭施工: 路障只放这里, 车流不走这里
  works(c){return hash(this.W.sd%991+c*17.3)<.5?0:3;}
  lanes(c){const w=this.works(c);return[0,1,2,3].filter(l=>l!==w);}
  get mode(){return CH[this.sid].mode;}
  get sid(){return this.W.sid(this.chapter);}
  /* ---- 生成 ---- */
  clear(s){const c=this.W.ch(s),G=this.W.gates;return s-G[c]>(c?95:0)&&G[c+1]-s>85;}
  // 岔路 (连同前后并线的一段) 里不放路障和坑洞; 颜料多半在近路那一侧
  inFork(s,a=60,b=60){const f=this.W.fork(s);return f&&s>f.a-a&&s<f.b+b?f:null;}
  spawn(){const P=this.P,H=P.s+(this.mode==='chase'?620:260),W=this.W,D=this.D,ch=s=>W.ch(s),md=s=>CH[W.sid(W.ch(s))].mode;
    while(this.spawnS<H)seeded(this.rg.c,()=>{const s=this.spawnS;if(md(s)==='side'&&this.clear(s))this.sideSet(s);this.spawnS+=md(s)==='side'?this.S('side',0,ch(s)).v*this.dv('jump',ch(s))*rand(1,1.3):50;});
    while(this.dropS<H)seeded(this.rg.d,()=>{const s=this.dropS,L=this.lanes(ch(s)),i0=rand(3)|0,f=this.inFork(s,100),fl=rand()<.7,q0=RNG()<.5,e=f&&(fl?f.hard:-f.hard)<0?0:2,a=f?e+q0:L[i0],b=f?e+1-q0:L[clamp(i0+pick([-1,0,1]),0,2)],m=pick([M.DROP1,M.DROP2,M.DROP3]);if(md(s)!=='side'&&this.clear(s)&&this.clear(s+44))for(let i=0;i<6;i++)this.items.push({k:'drop',s:s+i*7.5,x:lerp(LANES[a],LANES[b],smooth(0,5,i)),y:.55,m,id:rand(9)});this.dropS+=rand(74,112);});
    while(this.obsS<H)seeded(this.rg.o,()=>{const s=this.obsS;if(md(s)!=='side'&&this.clear(s)&&this.clear(s-70)&&!this.inFork(s,200,190)){const l=this.works(ch(s)),d=l?1:-1;this.obs.push({k:'barrier',s,x:LANES[l],w:2.7,h:1.2});for(let i=1;i<7;i++)this.obs.push({k:'cone',s:s-i*8,x:LANES[l]+d*(i*.42-1.3),w:.5,h:.9});}this.obsS+=rand(230,340)*this.dv('obs',ch(s));});
    // 坑洞: 比车道窄, 挪半个车身就能躲, 也能跳过去
    while(this.holeS<H)seeded(this.rg.h,()=>{const s=this.holeS,x=LANES[pick(this.lanes(ch(s)))]+rand(-.7,.7);if(md(s)==='chase'&&this.clear(s)&&!this.inFork(s,40))this.obs.push({k:'hole',s,x,w:.9,h:.45});this.holeS+=rand(.6,1.4)*this.dv('hole',ch(s));});
    while(this.padS<H)seeded(this.rg.p,()=>{const s=this.padS,x=LANES[pick(this.lanes(ch(s)))];if(md(s)!=='side'&&this.clear(s))this.items.push({k:'pad',s,x,y:0,id:1});this.padS+=rand(330,520);});
    while(this.boxS<H)seeded(this.rg.k,()=>{const s=this.boxS,sd=md(s)==='side',x=sd?0:LANES[pick(this.lanes(ch(s)))],q=RNG();if(this.clear(s))this.items.push({k:q<[.6,.36,.25][this.dif]?'heal':'box',s,x,y:sd?3.1:1.15,id:rand(9)});this.boxS+=rand(170,270);});}
  /* 车流队形: 所有车排成若干"排", 全部同速, 所以排与排永远不会合拢。
     每排只占 1~2 条道, 必留一条空道, 且空道相对上一排最多挪一格 —— 保证任何时候都有路可走。
     整条队伍从起点前方一直排到终点, 不循环不瞬移: 车不会凭空消失, 也不会从背后冒出来。
     单机时队伍速度不超过玩家; 联机时由比赛时钟决定, 每台电脑看到同一批车。 */
  // 第 i 排: rowS 是它离队首多远。越往后排得越密; 玩家追上第 i 排时大约跑到 1.6 倍的地方, 按那时的难度算
  row(i){while(this.rowA.length<=i){const R=this.rowR,n=this.rowA.length,c=this.rowS[n]*(this.mp?1.45:1.65)/1550,two=R()<this.dv('two',c)&&n>3;this.rowOpen=clamp(this.rowOpen+(R()*3|0)-1,0,2);const o=[0,1,2].filter(k=>k!==this.rowOpen),b=two?o:[o[R()*2|0]],h=R()<.5;
      // 会变道的车: 只在单车排, 只在另外两格之间换, 所以那条空道始终是空的
      const mv=R()<this.dv('mv',c)&&!two&&this.rowOpen!==1&&n>3?o[0]+o[1]-b[0]:-1;this.rowA.push(b.map(k=>({k,z:R(),p:R(),h,mv,two})));this.rowS.push(this.rowS[n]+(66*this.dv('k',c)-(this.mp?20:27))*this.dv('sec',c));}return this.rowA[i];}
  rowAt(d){let i=0,j=this.rowS.length-1;while(this.rowS[j]<d){this.row(j);j=this.rowS.length-1;}while(i<j){const m=i+j>>1;this.rowS[m]<d?i=m+1:j=m;}return i;}
  // 第 u 格的车在里程 s 处的横向位置: 过章节时平滑并线。
  // 横版章节只留一条路: 其他车提前靠左驶上后方高架, 过完再下来, 不会跟玩家重叠造成误会
  carX(u,s,q=0){const W=this.W,c=W.ch(s),G=W.gates,side=q=>CH[W.sid(q)].mode==='side',X=q=>{const L=this.lanes(q),a=LANES[L[u.k]];return u.mv<0?a:lerp(a,LANES[L[u.mv]],this.sway(u,s));},v=W.via(s);if(v.w>=1||side(c))return VIA.x;let x=X(c);const e=G[c+1]-s;if(!side(c+1))x=lerp(x,X(c+1),smooth(130,20,e));
    // 岔路: 每排在近路放一台 (里外道不定), 双车排的另一台走大路外道, 所以两边各自都有空道
    const f=W.forks[c];if(f){const w=smooth(f.a-240,f.a-110,s)*smooth(f.b+150,f.b+40,s);if(w>0){const hd=!u.two||(q===0)===(f.hard<0);x=lerp(x,hd?f.hard*(u.h?1.8:5.4):-f.hard*5.4,w);}}
    return lerp(x,VIA.x,v.w);}
  sway(u,s){return smooth(.35,.65,.5-.5*Math.cos(s*.021+u.p*TAU));}
  blink(u,s){if(u.mv<0||this.W.fork(s)&&this.inFork(s,240,150))return 0;const a=this.sway(u,s-16),b=this.sway(u,s+14);return Math.abs(a-b)>.02;}
  mpCars(){const P=this.P,W=this.W,t=this.raceT,s0=START+190+this.flow,seen=new Set();for(let i=Math.max(0,this.rowAt(P.s-70-s0)-1);;i++){const row=this.row(i),base=s0+this.rowS[i];if(base>P.s+680)break;
      row.forEach((u,q)=>{const id=i+'_'+q,s=base+(q?2.5+7.5*smooth(0,.3,W.via(base).w):0);if(this.hits.has(id))return;let o=this.live.get(id);const sid=W.sid(W.ch(s));
        if(!o){const ks=sid===6&&u.z>.55?'moto':['hatch','car','suv','tesla','gclass','truck','hatch','suv'][u.z*8|0],pc=PAINT;o={k:ks,nid:id,yaw:0,y:0,m:pc[u.p*pc.length|0],id:u.z*90,s};this.live.set(id,o);this.cars.push(o);}
        const a=this.dv('sway')*(u.mv<0?1-.5*this.camT.top:.3)*(this.inFork(s,240,150)?.5:1),px=o.x;o.blink=this.blink(u,s);{const vi=W.via(s);o.x=this.carX(u,s,q)+Math.sin(t*.9+u.p*TAU)*a*(1-vi.w);o.y=vi.y;}{const a=W.via(s-2),b=W.via(s+2);o.pt=Math.atan((b.y-a.y)/4);o.yaw=b.w!==a.w?Math.atan((this.carX(u,s+2,q)-this.carX(u,s-2,q))/4):px===undefined?0:damp(o.yaw,clamp((o.x-px)*1.6,-.25,.25),6,.016);}o.c=W.ch(s);o.s=s;o.v=o.cv=this.flowV;seen.add(o);});}
    this.cars=this.cars.filter(o=>o.hit||!o.nid||seen.has(o));for(const[k,o]of this.live)if(!seen.has(o))this.live.delete(k);}
  sideSet(s){const t=RNG(),m=pick([M.DROP1,M.DROP2,M.DROP3]),arc=(h,n,w)=>{for(let i=0;i<n;i++){const u=i/(n-1)*2-1;this.items.push({k:'drop',s:s+u*w,x:0,y:.7+h*(1-u*u),m,id:rand(9)});}};
    if(t<.4){this.obs.push({k:'barrier',s,x:0,w:2.7,h:1.2,yaw:PI/2});arc(2.3,5,8);}
    else if(t<.68||(t<.84&&this.dif===0)){this.obs.push({k:'crate',s,x:0,w:1.5,h:1.5});arc(2.6,5,8);}
    else if(t<(this.dif===2?.8:.76)){for(let q=0;q<2;q++)this.obs.push({k:'crate',s,x:0,w:1.5,h:1.5,b:q*1.5});arc(4.4,7,11);}
    else{const k=pick(['hatch','suv','car','bmw']);this.obs.push({k:'parked',ck:k,s,x:0,w:1.8,h:KIND[k].h,m:pick(PAINT),id:rand(90)});arc(2.9,5,9);}}
  /* ---- 粒子 ---- */
  puff(s,x,y,n,o={}){const p=this.W.at(s,x,y),F=[Math.sin(p.h),0,-Math.cos(p.h)],Rr=[Math.cos(p.h),0,Math.sin(p.h)];
    for(let i=0;i<n&&this.parts.length<220;i++){const a=rand(-1,1)*(o.sp||3),b=(o.f||0)+rand(-1,1)*(o.sp||3);this.parts.push({x:p.x,y:p.y,z:p.z,vx:Rr[0]*a+F[0]*b,vy:rand(.3,1)*(o.up||3),vz:Rr[2]*a+F[2]*b,t:0,l:rand(.6,1)*(o.l||.7),r:rand(.6,1.2)*(o.r||.3),g:o.g===undefined?1:o.g,m:o.m||M.SMOKE,k:o.k||'blob',gr:o.gr||0,id:rand(100),a:rand(TAU)});}}
  splat(n){const S=this.R.splats;for(let i=0;i<n;i++){const o=(rand(8)|0)*4;S[o]=pick([rand(.04,.3),rand(.7,.96)]);S[o+1]=rand(.2,.95);S[o+2]=rand(.05,.15);S[o+3]=1.6;}}
  say(t,c=''){if(!this.demo)UI.pop(t,c);}
  addCombo(){this.combo++;this.comboT=this.pack==='rainbow'?6.7:4.2;if(!this.demo)Prog.max('combo',this.combo);this.stat.maxCombo=Math.max(this.stat.maxCombo,this.combo);}
  get mult(){return Math.min(6,1+this.combo*.25)*(this.full?2:1);}
  hurt(d,big){const P=this.P;if(this.demo)d=0;d*=this.dv('dmg')*this.my.d*(this.pack==='armor'?.65:1);if(this.shield>0&&big){this.shield=0;P.inv=1;this.shake=.5;Snd.fx('shield');this.say('护盾挡住','near');return;}P.hp=Math.max(0,P.hp-d);P.inv=big?1.1:.35;this.shake=Math.max(this.shake,big?1:.45);this.hit=big?1:.4;this.combo=0;this.color=Math.max(0,this.color-(big?.24:.06));this.full=this.full&&this.color>.9;if(big){this.wash=1;this.stat.crash++;this.splat(3);this.slowT=.09;Snd.fx('crash');}else Snd.fx('bump');
    if(P.hp<=0&&!P.dead&&!this.demo)this.wreck();}
  wreck(){const P=this.P;P.dead=1;if(this.mp){this.phase='over';this.overT=0;this.shown=false;this.say('车辆报废','full');Snd.fx('over');const f={t:'out',s:+P.s.toFixed(1),score:Math.round(this.score)};if(Net.ws)Net.send(f);else Net.recv({...f,from:Net.id});}else this.over('车辆报废');}
  // 观战: 镜头和路况都跟着朋友 id 走, 自己的车收起来。跳到很远的地方时要把那一段路重新铺好
  watch(id){const p=Net.peers.get(id);if(!p)return;const P=this.P,far=p.s<P.s-30||p.s>P.s+400;this.spec=id;this.phase='watch';this.shown=false;Object.assign(P,{s:p.s,x:p.x,y:0,vx:0,steer:0,spin:0,boost:0,flip:0,dead:0,slide:0,jet:0,wing:0});
    if(far){const W=this.W,c=this.chapter=W.ch(p.s),i=W.sid(c);this.themeA=this.themeB=i;this.wave=-1;for(const k in this.camT)this.camT[k]=+(CH[i].mode===k);this.camYaw=null;this.cursors(this.W.sd);W.update(p.s,CH[i].mode==='chase'?500:300,60,true);}
    this.color=.75;UI.watch(p?id:0);}
  follow(){const P=this.P,p=Net.peers.get(this.spec);if(p){P.s=p.s;P.x=p.x;P.y=p.y;P.v=p.v;}P.vx=0;this.color=.75;}
  over(why){if(this.phase!=='run')return;this.phase='over';this.overT=0;this.why=why;Snd.fx('over');}
  // 被撞的东西整个飞出路外: 先抛高, 落地点一定在护栏以外, 期间不再参与碰撞, 也不会回到车道上
  launch(c,dx,v0,soft){const P=this.P,side=this.mode==='side',d=side?-1:Math.abs(dx)>.35?Math.sign(dx):(c.x>=0?1:-1),T=soft?.5:.62;
    c.hit=1;c.ft=0;c.v=Math.max(c.cv||c.v||0,v0*1.06)+rand(5,11);c.vx=side?-rand(15,20):(d*(13+rand(5))-c.x)/T;c.vy=soft?rand(1,2):rand(12,16);c.w=d*rand(3,6);c.rr=-d*rand(4,8);c.pr=rand(-3.5,3.5);c.rl=c.pt=0;if(c.nid&&!this.hits.has(c.nid)){this.hits.add(c.nid);this.live.delete(c.nid);if(this.mp)Net.send({t:'hit',id:c.nid});}}
  remoteHit(id){if(this.hits.has(id))return;this.hits.add(id);const c=this.live.get(id);if(c&&!c.hit){this.live.delete(id);this.launch(c,hash(c.id)-.5,c.v+26);}}
  /* ---- 技能 ---- */
  gain(n){const f=this.charge<1;this.charge=Math.min(1,this.charge+n);if(f&&this.charge>=1&&!this.demo){Snd.fx('box');this.say(PACKS[this.pack].e+(TOUCH?' 充满，点技能':' 充满，按 E'),'near');}}
  use(){const k=this.pack,P=this.P;if(this.charge<1||P.dead||this.demo)return;this.charge=0;this.shake=.4;
    if(k==='armor'){this.shield=9;Snd.fx('shield');}
    if(k==='magnet'){this.magnet=10;Snd.fx('heal');}
    if(k==='rocket'){this.rocket=3;P.vy=9;P.y=Math.max(P.y,.02);Snd.fx('boost');}
    if(k==='time'){this.slowmo=5;P.nitro=Math.min(1,P.nitro+.35);Snd.fx('shield');}
    if(k==='rainbow'){this.smash=6;this.color=1;Snd.fx('full');this.party(3);if(!this.full){this.full=true;Prog.add('full');Prog.stamp(this.sid,'full');}}
    if(k==='ink'){Snd.fx('ink');this.color=Math.min(1,this.color+.2);let n=0;for(const c of this.cars)if(!c.hit&&c.s>P.s-4&&c.s<P.s+85&&Math.abs(c.x-P.x)<13){this.launch(c,c.x-P.x,P.v);n++;}for(const o of this.obs)if(!o.fly&&o.s>P.s&&o.s<P.s+50&&o.k!=='parked'&&o.k!=='hole'){o.fly=1;o.fs=P.v+10;o.fx=(o.x<P.x?-1:1)*16;o.fy=11;o.fr=6;n++;}
      for(let i=0;i<4;i++)this.puff(P.s+8+i*10,P.x,1,6,{m:pick([M.DROP1,M.DROP2,M.DROP3]),r:.6,l:.8,sp:9,up:6,f:P.v,gr:1});this.score+=n*80*this.mult;if(this.mp)Net.send({t:'ink'});}
    this.say(PACKS[k].e+'!','full');}
  inked(n){this.splat(8);for(let i=0;i<8;i++)this.R.splats[i*4+3]=2.6;Snd.fx('ink');this.say(n+' 泼了你一脸墨','full');}
  /* ---- 主更新 ---- */
  update(dt){this.time+=dt;const P=this.P;
    if(this.slowT>0){this.slowT-=dt;dt*=.12;}else if(this.phase==='over'&&P.dead&&!this.mp)dt*=.45;
    if(this.mp)this.raceT=(performance.now()-this.mp.t0)/1000;
    this.shield=Math.max(0,this.shield-dt);this.magnet=Math.max(0,this.magnet-dt);this.rocket=Math.max(0,this.rocket-dt);this.slowmo=Math.max(0,this.slowmo-dt);this.smash=Math.max(0,this.smash-dt);if(this.smash>0)this.color=1;
    if(this.phase==='count'){const n=Math.ceil(this.cd);this.cd-=dt;if(Math.ceil(this.cd)!==n){const q=Math.ceil(this.cd);if(q>0){UI.big(q);Snd.fx('count');}else{UI.big('走!');Snd.fx('count',1);this.phase='run';UI.card(this.sid);}}}
    if(this.phase==='over'){this.overT+=dt;if(this.overT>(P.dead?.9:1.6)&&!this.shown){this.shown=true;this.mp?Net.after():UI.result(this);}}
    const run=this.phase==='run'||this.demo;
    if(run&&!this.demo&&this.mp)this.elapsed=this.raceT;else if(run&&!this.demo){this.elapsed+=dt;this.clock-=dt;if(this.clock<10&&Math.ceil(this.clock)!==this.lastSec){this.lastSec=Math.ceil(this.clock);Snd.fx('warn');}if(this.clock<=0){this.clock=0;this.over('时间到');}}
    this.spec?this.follow():this.drive(dt,run);this.traffic(dt);if(!this.spec)this.pickups(dt);this.gate(dt);this.spawnTick(dt);
    for(let i=this.parts.length-1;i>=0;i--){const q=this.parts[i];q.t+=dt;if(q.t>q.l){this.parts.splice(i,1);continue;}q.vy-=12*q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vx*=1-1.5*dt;q.vz*=1-1.5*dt;}
    if(this.comboT>0&&(this.comboT-=dt)<=0)this.combo=0;
    this.shake=damp(this.shake,0,5,dt);this.hit=damp(this.hit,0,7,dt);this.wash=damp(this.wash,0,5,dt);for(let i=0;i<8;i++)this.R.splats[i*4+3]=Math.max(0,this.R.splats[i*4+3]-dt*.8);
    if(this.demo){const u=(this.time*.075)%1;this.color=u<.62?smooth(.06,.6,u):1-smooth(.86,.99,u);this.full=false;}
    // 颜色 -> 上色半径 (指数增长, 前期看得见一点点漫开)
    const t=this.color,want=t<=.001?0:14*(Math.exp(t*4.85)-1)+2.5;this.colR=damp(this.colR,want,want>this.colR?2.6:7,dt);
    if(run){this.colSum+=this.color*dt;this.colN+=dt;const q=this.seg[this.chapter%NCH]||(this.seg[this.chapter%NCH]={s:0,n:0});q.s+=this.color*dt;q.n+=dt;}
    Snd.chap=this.sid;Snd.lvl=this.demo?.6:this.color;
  }
  spawnTick(){this.spawn();const s=this.P.s;for(const k of['cars','items','obs'])this[k]=this[k].filter(o=>!o.gone&&o.s>s-45&&o.s<s+760);this.W.update(s,this.mode==='chase'?740:330,this.mode==='chase'&&this.camT.chase>.98?60:190);}
  input(){const k=this.key,on=(...a)=>a.some(q=>k[q]);let L=on('ArrowLeft','KeyA','tL'),Rr=on('ArrowRight','KeyD','tR');
    return{x:(Rr?1:0)-(L?1:0),gas:!on('ArrowDown','KeyS'),brake:on('ArrowDown','KeyS'),boost:on('ShiftLeft','ShiftRight','KeyJ','tB'),drift:on('KeyX','KeyC'),jump:this.take('Space','ArrowUp','KeyW','tU',...(this.mode==='side'?['tJ']:[])),use:this.take('KeyE','KeyQ','Enter','tE')};}
  take(...a){let r=false;for(const q of a)if(this.press[q]){r=true;this.press[q]=false;}return r;}
  pilot(){ // 标题画面与测试用的自动驾驶
    const P=this.P,m=this.mode,near=1.25;let jump=false;
    if(m==='side'){const all=[...this.obs,...this.cars].filter(o=>!o.gone);const t=all.filter(o=>o.s>P.s&&o.s-P.s<P.v*.44+1.5&&!o.hit).sort((a,b)=>a.s-b.s)[0];if(t&&P.y<=0)jump=true;if(t&&P.jumps===1&&P.vy<1&&(this.obs.some(o=>o.b>0&&Math.abs(o.s-P.s)<12)))jump=true;return{x:0,gas:true,brake:false,boost:false,drift:false,jump};}
    let best=null,bs=-1e9;for(const x of LANES){let q=-Math.abs(x-P.x)*2.2-(x*P.x<0&&(this.W.split(P.s+30)>.1||this.W.split(P.s)>.1)?1e4:0);for(const o of[...this.cars,...this.obs]){const d=o.s-P.s,rel=P.v-(o.v||0);if(d>-7&&Math.abs(o.x-x)<2.4){const T=d/Math.max(4,rel);if(T<3.2)q-=(3.4-Math.max(0,T))*22;}}
      for(const o of this.items){const d=o.s-P.s;if(d>4&&d<85&&Math.abs(o.x-x)<1.2)q+=2.6;}if(q>bs){bs=q;best=x;}}
    const d=best-P.x;const hop=P.hop<=0&&this.cars.some(o=>!o.hit&&o.k!=='truck'&&Math.abs(o.x-P.x)<1.7&&o.s-P.s>5&&o.s-P.s<(P.v-(o.cv||o.v))*.42);return{x:Math.abs(d)<.25?0:clamp(d*near,-1,1),gas:true,brake:false,boost:P.nitro>.55||(P.boost>0&&P.nitro>.02),drift:false,jump:hop,use:Math.random()<.01};}
  drive(dt,run){const P=this.P,m=this.mode,S=this.S(m);let I=this.demo||this.auto?this.pilot():this.input();if(!run||P.dead)I={x:0,gas:false,brake:false};if(I.use)this.use();
    // 氮气
    const was=P.boost;P.boost=I.boost&&P.nitro>.01&&run?1:0;if(P.boost&&!was)Snd.fx('boost');const E=this.my.f;if(P.boost){P.nitro=Math.max(0,P.nitro-dt*E.use);if(Math.random()<dt*(E.ev?44:26)){const j=pick(E.jet);this.puff(P.s+j[2]-1,P.x+j[0],P.y+j[1],1,{r:E.ev?.26:.16,l:.45,up:.7,sp:.6,f:P.v*.4,g:0,gr:E.ev?2.2:1.5});}}
    // 纵向: 牵引力随车速衰减, 极速自然收敛; 换视角时平滑过渡
    const vm=P.boost?S.b:S.v,r=P.v/vm;let a=run&&I.gas?S.a*(P.boost?E.nos:1)*(1-r*r)*lerp(E.lo,E.hi,sat(r)):0;
    // 每台车的脾气: 涡轮要先憋一下; 有挡位的车换挡会断一下油门, 再回火
    if(E.lag){P.spool=I.gas&&!I.brake&&run?Math.min(1,P.spool+dt/E.lag):Math.max(0,P.spool-dt*2);a*=.62+.5*P.spool*P.spool;}
    const gr=[14,25,37,50,64].filter(q=>P.v>q*this.dv('k')).length;if(gr>P.gr&&run&&I.gas&&E.shift&&m!=='side'){P.cut=E.shift;P.pop=.16;if(E.pop&&!this.demo)Snd.fx('pop');}P.gr=gr;P.pop=Math.max(0,P.pop-dt);if(P.cut>0){P.cut-=dt;a*=.15;}if(r>1)a=-(P.v-vm)*1.6-2;if(I.brake)a=-26;if(!run)a=this.phase==='over'?-16:-9;P.v=clamp(P.v+a*dt,0,120);
    // 横向: 松手立即停止横移并守住车道, 没有任何自行漂移
    P.steer=damp(P.steer,I.x,I.x?9:20,dt);const lat=(m==='top'?9.5:11)*this.my.h*sat(P.v/14);
    const sl=I.drift&&I.x&&P.v>20&&m!=='side'?1:0;if(sl&&P.slide<.1)P.dir=Math.sign(I.x);P.slide=damp(P.slide,sl,sl?7:5,dt);
    if(P.slide>.4&&run){P.nitro=Math.min(1,P.nitro+dt*(this.pack==='time'?.23:.15));P.v-=4.5*dt;if(Math.random()<dt*26)for(const q of[-.7,.7])this.puff(P.s-1.4,P.x+q,.25,1,{r:.34,l:.7,up:1.1,sp:.8,f:P.v*.35,g:-.05,gr:1.4});}
    P.vx=damp(P.vx,P.steer*lat*(1+.3*P.slide),18,dt);if(m==='side'){P.vx=0;P.x=damp(P.x,0,3,dt);}
    // 弯道内侧路程短, 岔路的近路也短一点点; 只影响里程, 方向盘不会被拉走
    const at=this.W.at(P.s,0),sp=m==='chase'?this.W.split(P.s):0,fk=sp>1?this.W.fork(P.s):null;
    P.s+=P.v*dt*(m==='side'?1:1/(1-clamp(at.k*P.x,-.06,.06)))*(fk?(P.x*fk.hard>0?1.05:.985):1);P.x+=P.vx*dt;
    const mn=1.7*smooth(.05,1.1,sp);if(mn>0&&Math.abs(P.x)<mn)P.x=(P.x||P.vx||1)<0?-mn:mn;
    const lim=m==='side'?99:HALF+.35-.9;this.scrape=0;if(Math.abs(P.x)>lim||(mn>1.6&&Math.abs(P.x)<=mn&&P.x*P.vx<0)){if(Math.abs(P.x)>lim)P.x=Math.sign(P.x)*lim;if(P.v>12&&Math.abs(P.vx)>1){this.scrape=1;P.v-=9*dt;if(!this.demo&&run)P.hp=Math.max(0,P.hp-4*dt);this.shake=Math.max(this.shake,.18);if(Math.random()<dt*45)this.puff(P.s-rand(-1.5,2),P.x+Math.sign(P.x)*(Math.abs(P.x)>3?.95:-.95),.55,1,{m:M.SPARK,k:'cube',r:.09,l:.4,up:3.5,sp:2,f:P.v*.6});if(P.hp<=0&&run&&!this.demo&&!P.dead)this.wreck();}P.vx=0;}
    // 跳跃 (横版章节)
    P.hop=Math.max(0,P.hop-dt);P.jb=I.jump?.16:Math.max(0,(P.jb||0)-dt);   // 早按一点点也算数
    if(run&&P.jb>0&&P.jumps<(m==='side'?2:1)&&(m==='side'||P.hop<=0)&&!P.dead){P.vy=P.jumps?11.5:m==='side'?12.6:13.4;P.hop=(this.pack==='rocket'?.95:1.9)*(this.my.hop||1);P.sqv=4.5;P.jumps++;P.jb=0;P.y=Math.max(P.y,.01);Snd.fx('jump');for(const q of[[-.8,1.2],[.8,1.2],[-.8,-1.3],[.8,-1.3]])this.puff(P.s+q[1]+1,P.x+q[0]*1.3,P.y+.15,4,{r:.42,l:.7,sp:4.5,up:.5,f:P.v*.8,g:0,gr:2.1});if(E.ev&&m!=='side'&&!CALM){P.flip=.001;P.fdir=I.x<0?1:I.x>0?-1:-P.fdir;}}
    if(P.flip>0){P.flip+=dt/.7;if(P.flip>=1||P.y<=0)P.flip=0;}P.jet=damp(P.jet||0,P.y>0&&(P.vy>1||this.rocket>0)?1:0,P.vy>1?30:9,dt);P.wing=damp(P.wing,E.ev&&(P.boost||P.y>0)?1:0,10,dt);
    if(P.jet>.3&&P.y>.3&&Math.random()<dt*38)this.puff(P.s-.4,P.x+pick([-.9,.9]),P.y-.1,1,{r:.3,l:.5,up:-4,sp:1.4,f:P.v*.8,g:0,gr:2.2});
    if(this.rocket>0){P.vy=(4.3-P.y)*4;P.y+=P.vy*dt;if(Math.random()<dt*40)this.puff(P.s-1.5,P.x+pick([-.6,.6]),P.y+.1,1,{r:.3,l:.5,up:-2,sp:.8,f:P.v*.5,g:0,gr:1.5});}
    else if(P.y>0||P.vy>0){P.vy-=(m==='side'?(P.vy<0?31:25):(P.vy<0?32:30))*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.vy=0;P.jumps=0;P.sqv=-5.5;Snd.fx('land');this.shake=Math.max(this.shake,.16);this.puff(P.s-.5,P.x,.15,6,{r:.3,l:.45,sp:3,up:.9,g:0,gr:1});}}
    // 车身姿态
    P.yaw=damp(P.yaw,P.v>1?Math.atan2(P.vx,Math.max(P.v,18))*1.25+P.dir*P.slide*.42:0,11,dt);P.roll=damp(P.roll,-P.steer*.052*sat(P.v/30)-P.slide*P.dir*.05,8,dt);P.pitch=damp(P.pitch,P.y>0?clamp(P.vy*.022,-.3,.26):clamp(a*.0022*E.dip,-.05*E.dip,.035*E.dip),9,dt);
    P.sqv+=(-P.sq*260-P.sqv*15)*dt;P.sq=clamp(P.sq+P.sqv*dt,-.24,.2);P.wheel+=P.v*dt/.325;P.inv=Math.max(0,P.inv-dt);if(P.hp<35&&!P.dead&&Math.random()<dt*7)this.puff(P.s+1.4,P.x,P.y+1,1,{r:.3,l:.8,up:1.8,sp:.5,f:P.v*.7,g:-.1,gr:1.6,m:M.GREY});if(P.dead){P.spin+=dt*(3.4*Math.max(0,P.v)/30);if(Math.random()<dt*14)this.puff(P.s+1.2,P.x,1,1,{r:.45,l:1.2,up:2.6,sp:.8,g:-.1,gr:1.6,m:M.GREY});}
    this.stat.top=Math.max(this.stat.top,P.v);if(run&&!this.demo&&!this.auto){this.km=(this.km||0)+P.v*dt/1000;if(this.km>.1){Prog.add('km',this.km);this.km=0;Prog.max('top',Math.floor(P.v*3.6));}}if(run){this.score+=P.v*dt*.6*this.mult;if(P.v>S.v*.8&&this.color<.35)this.color+=dt*.006;}
    if(!this.demo||Snd.playing)this.gear=Snd.drive(run?P.v:P.v*.6,90,run&&I.gas,P.slide,this.scrape,P.boost,E);}
  traffic(dt){const P=this.P,scale=this.vs();if(this.mp){this.flowV=20;this.flow=Math.max(0,this.raceT)*20;}else{this.raceT+=dt;const V=SPEED[this.mode].t*(this.slowmo>0?.12:1);this.flowV=damp(this.flowV||0,Math.min(V,P.v*.88),4,dt);this.flow+=this.flowV*dt;}this.mpCars();
    for(const c of this.cars){
      if(c.hit){c.ft+=dt;c.s+=c.v*dt;c.x+=c.vx*dt;c.vy-=24*dt;c.y+=c.vy*dt;c.yaw+=c.w*dt;c.rl+=c.rr*dt;c.pt+=c.pr*dt;
        const out=Math.abs(c.x)>11,gy=out?this.W.terr(this.W.sid(this.W.ch(c.s)),c.x,c.s):0;if(c.y<gy&&c.vy<0){if(!c.land){c.land=1;Snd.fx('bump');this.puff(c.s,c.x,gy+.4,9,{r:.6,l:.9,sp:5,up:4,gr:1.5});}if(out){c.y=gy;c.vy*=-.35;c.v*=.5;c.vx*=.5;c.w*=.5;c.rr*=.5;c.pr*=.5;}else{c.y=gy;c.vy=9;}}
        if(c.land&&c.y<=gy+.05){c.v=damp(c.v,0,3,dt);c.w=damp(c.w,0,4,dt);c.rr=damp(c.rr,0,5,dt);c.pr=damp(c.pr,0,5,dt);c.vx=damp(c.vx,0,3,dt);}if(c.ft>15||c.s<P.s-50)c.gone=true;continue;}

      if(c.y>2.5||this.spec)continue;
      // 碰撞
      const K=KIND[c.k],MK=KIND[this.my.k],la=(MK.l-.15+K.l)/2*scale,wa=(MK.w-.14+K.w)/2*scale-.12,ds=c.s-P.s,dx=c.x-P.x,ax=Math.abs(dx);
      if(Math.abs(ds)<la&&ax<wa&&P.y<c.y+K.h*scale-.1&&P.y+1.2>c.y){
        if(P.y>Math.max(.55,K.h*.42)){this.launch(c,dx,P.v*(this.mode==='side'?.2:.8),1);P.vy=Math.max(P.vy,10.5);P.jumps=1;this.addCombo();this.stat.stomp++;if(!this.demo){Prog.add('stomp');this.gain(.12);}P.nitro=Math.min(1,P.nitro+.15);this.score+=150*this.mult;this.color=Math.min(1,this.color+.05);this.say('踩!  +'+Math.round(150*this.mult),'near');Snd.fx('stomp');this.puff(c.s,c.x,1.4,10,{r:.35,sp:5,up:3,gr:1});continue;}
        if(P.inv>0||P.dead||this.smash>0||(ds<-1&&c.cv>=P.v)){if(this.smash>0)this.score+=120*this.mult;this.launch(c,dx,P.v);Snd.fx('bump');this.puff(P.s+2,P.x,.8,7,{r:.4,l:.6,sp:5,up:3,f:P.v*.6,gr:1.4});continue;}
        if(wa-ax<.55&&Math.abs(ds)<la-.25){ // 侧刮
          const d=Math.sign(dx)||1;P.x-=d*(wa-ax+.06);P.vx=-d*6;c.x+=d*.3;if(P.inv<=0){this.hurt(8);this.puff(P.s,P.x+d*.9,.6,9,{m:M.SPARK,k:'cube',r:.1,l:.5,sp:3,up:4,f:P.v*.5});}
        }else{ // 追尾
          this.launch(c,dx,P.v);P.v=Math.max(this.mode==='side'?16:9,P.v*.42);this.hurt(this.mode==='side'?16:22,true);
          this.puff(P.s+2.6,P.x,.8,9,{r:.42,l:.55,sp:6,up:4,f:P.v*1.15,gr:1.3});this.puff(P.s+2.3,P.x,.8,14,{m:pick([M.BLACK,M.GREY,M.SPARK]),k:'cube',r:.17,l:1.1,sp:9,up:9,f:P.v});}
      }else if(!c.passed&&ds<-1&&P.y>K.h*scale-.3&&ax<wa&&this.mode!=='side'){c.passed=1;this.addCombo();if(!this.demo){Prog.add('fly');this.gain(.08);}const pts=Math.round(140*this.mult);this.score+=pts;P.nitro=Math.min(1,P.nitro+.12);if(!this.demo)this.say(`飞跃 +${pts}`,'near');Snd.fx('near',this.combo);}
      else if(!c.passed&&ds<-1&&this.mode!=='side'){c.passed=1;const gap=ax-wa;if(gap<1.5&&P.v-c.cv>8&&P.inv<=0){this.addCombo();this.stat.near++;if(!this.demo){Prog.add('near');this.gain(.08);}const pts=Math.round(100*this.mult);this.score+=pts;P.nitro=Math.min(1,P.nitro+.13*(this.pack==='time'?1.5:1));if(!this.demo)this.say(`擦身 +${pts}`,'near');Snd.fx('near',this.combo);}}}
    if(!this.spec)for(const o of this.obs){if(o.gone||o.fly){if(o.fly){o.t=(o.t||0)+dt;o.s+=o.fs*dt;o.x+=o.fx*dt;o.fy-=26*dt;o.y=(o.y||0)+o.fy*dt;o.r=(o.r||0)+o.fr*dt;const fy=Math.abs(o.x)>9?this.W.terr(this.W.sid(this.W.ch(o.s)),o.x,o.s):0;if(o.y+(o.b||0)<fy){o.y=fy-(o.b||0);o.fy*=-.3;o.fs*=.6;o.fx*=.6;o.fr*=.5;}if(o.t>12)o.gone=1;}continue;}
      if(o.k==='parked'&&P.y>.55&&P.vy<0&&Math.abs(o.s-P.s)<4&&P.y<o.h+.1){const c={k:o.ck,s:o.s,x:0,m:o.m,id:o.id,y:0,yaw:0,c:this.W.ch(o.s),v:0};o.gone=1;this.cars.push(c);this.launch(c,-1,5,1);P.vy=13;P.jumps=1;this.addCombo();this.stat.stomp++;if(!this.demo){Prog.add('stomp');this.gain(.12);}P.nitro=Math.min(1,P.nitro+.15);this.score+=150*this.mult;this.color=Math.min(1,this.color+.05);if(!this.demo)this.say('踩! +'+Math.round(150*this.mult),'near');Snd.fx('stomp');continue;}
      if(o.k==='parked'&&Math.abs(o.s-P.s)<(KIND[this.my.k].l+KIND[o.ck].l)/2-.2&&P.y<o.h-.15){const c={k:o.ck,s:o.s,x:0,m:o.m,id:o.id,y:0,yaw:0,c:this.W.ch(o.s),v:0};o.gone=1;this.cars.push(c);this.launch(c,-1,P.v);if(P.inv<=0){P.v*=.62;this.hurt(15,true);}continue;}if(o.k==='parked')continue;
      if(o.k==='hole'){if(!o.hit&&P.y<.25&&P.inv<=0&&!P.dead&&this.smash<=0&&Math.abs(o.s-P.s)<2.2&&Math.abs(o.x-P.x)<1.25){o.hit=1;P.v*=.86;P.vy=3.6;P.y=.02;P.sqv=-6;this.hurt(7);this.puff(P.s,o.x,.2,8,{m:M.GREY,k:'cube',r:.12,l:.6,sp:4,up:5,f:P.v*.5});}continue;}
      const cone=o.k==='cone',L=this.mode==='side'?(o.k==='crate'?.7:o.k==='parked'?2:1.3):.3,ds=o.s-P.s,wa=(o.w+1.66*scale)/2,b=o.b||0;
      if(Math.abs(ds)<(this.mode==='side'?KIND[this.my.k].l/2-.15:2.2)*scale+L&&Math.abs(o.x-P.x)<wa&&P.y<b+o.h-(this.mode==='side'?.12:.28)&&P.y+1.3>b){const sf=P.inv>0||this.smash>0;const od=this.mode==='side'?-1:(Math.sign(o.x-P.x)||1);
        const kick=q=>{q.fly=1;q.fs=P.v*1.05+rand(4,12);q.fx=od*rand(13,20);q.fy=rand(8,13);q.fr=rand(-9,9);};kick(o);if(cone||sf){Snd.fx('bump');this.shake=Math.max(this.shake,.2);}else{for(const q of this.obs)if(!q.fly&&q.k===o.k&&Math.abs(q.s-o.s)<3)kick(q);
          P.v*=this.mode==='side'?.62:.45;this.hurt(this.mode==='side'?15:24,true);this.puff(P.s+2.3,P.x,.7,16,{m:pick([M.WOOD,M.RED,M.WHITE]),k:'cube',r:.2,l:1.1,sp:8,up:9,f:P.v});}}}}
  pickups(dt){const P=this.P,sc=this.vs();this.dropT-=dt;if(this.dropT<0)this.pitchRun=0;
    for(const o of this.items){if(o.gone)continue;const ds=o.s-P.s,dx=o.x-P.x;
      if(o.k==='heal'||o.k==='box'){if(this.magnet>0&&ds<30&&ds>-4)o.x=damp(o.x,P.x,7,dt);if(Math.abs(ds)<2.9*sc&&Math.abs(dx)<1.75*sc&&Math.abs(o.y-P.y-.7)<2.1){o.gone=1;if(o.k==='heal'){P.hp=Math.min(100,P.hp+30);Snd.fx('heal');if(!this.demo)this.say('车况 +30','heal');this.puff(P.s+1,P.x,P.y+1,10,{m:M.PLUS,r:.2,l:.7,sp:4,up:5,f:P.v*.9});}else{Snd.fx('box');this.gain(.5);if(!this.demo&&this.charge<1)this.say('技能充能 +50%','near');}}continue;}
      if(o.k==='drop'){if((Math.abs(ds)<7&&Math.abs(dx)<2.6&&Math.abs(o.y-.6-P.y)<2.4)||(this.magnet>0&&ds<38&&ds>-6)||(this.pack==='magnet'&&Math.abs(ds)<12&&Math.abs(dx)<4.4)){o.mag=1;}if(o.mag){o.x=damp(o.x,P.x,12,dt);o.y=damp(o.y,P.y+.7,12,dt);}
        if(Math.abs(ds)<2.6&&Math.abs(o.x-P.x)<1.5&&Math.abs(o.y-P.y-.6)<1.5){o.gone=1;this.stat.drops++;if(!this.demo){Prog.add('drops');this.gain(.022);}this.color=Math.min(1,this.color+(this.pack==='ink'?.0425:.034));this.score+=20*this.mult;P.nitro=Math.min(1,P.nitro+.008);Snd.fx('drop',this.pitchRun++);this.dropT=1.1;this.puff(P.s+1.5,P.x,P.y+.8,4,{m:o.m,r:.17,l:.45,sp:4,up:4,f:P.v*.85});
          if(this.color>=1&&!this.full){this.full=true;P.nitro=1;this.party(3);if(!this.demo){Prog.add('full');Prog.stamp(this.sid,'full');}Snd.fx('full');if(!this.demo)this.say('全彩!  得分 ×2','full');}}}
      else if(Math.abs(ds)<2.6&&Math.abs(dx)<1.9*sc){o.gone=1;P.v=Math.min(P.v+13,this.S(this.mode).b);P.nitro=Math.min(1,P.nitro+.22);Snd.fx('boost');this.shake=Math.max(this.shake,.25);if(!this.demo)this.say('加速','near');}}
    if(this.full&&this.color<.9)this.full=false;}
  gate(dt){const P=this.P,c=this.W.ch(P.s);
    if(c>this.chapter){if(!this.demo){Prog.stamp(this.sid,'done');if(this.stat.crash===this.crash0)Prog.add('clean');this.crash0=this.stat.crash;Prog.save();}this.chapter=c;const i=this.sid;this.lap=Math.floor(c/NCH);this.gatePos=this.W.at(this.W.gates[c],0,0);this.themeA=this.themeB;this.themeB=i;this.wave=0;this.color*=.42;if(this.mp&&c>=this.mp.len&&this.phase==='run'){this.phase='over';this.overT=0;this.shown=false;Snd.fx('win');{const f={t:'fin',time:this.raceT,score:Math.round(this.score)};if(Net.ws)Net.send(f);else Net.recv({...f,from:Net.id});}return;}this.full=false;Snd.fx('gate');this.shake=Math.max(this.shake,.3);
      
      if(!this.demo&&this.phase==='run'){if(c%NCH===0&&!this.mp){this.finish();return;}const S=this.S(CH[i].mode);{const T=this.dv('time');this.clock=Math.min(60*T,this.clock+(CH[i].len/(S.v*.9)+1)*T);}P.hp=Math.min(100,P.hp+[22,14,8][this.dif]);this.score+=500;UI.card(i);}}
    if(this.wave>=0){this.wave+=dt/2.3;if(this.wave>=1){this.wave=-1;this.themeA=this.themeB;}}}
  party(n){for(let j=0;j<n;j++)for(const x of[-6,6])for(let i=0;i<9;i++)this.puff(this.P.s+10+j*9,x,.6,1,{m:pick([M.DROP1,M.DROP2,M.DROP3,M.YELLOW]),k:i%3?'cube':'blob',r:i%3?.2:.3,l:1.5,sp:5,up:15,f:this.P.v*.8,g:.8});}
  finish(){this.party(5);UI.big('完成!');this.lapTime=this.elapsed-this.lapT0;this.lapT0=this.elapsed;Prog.add('fin');Prog.max('lapRun',this.lap);if(this.dif===2)Prog.add('finHard');Prog.save();this.phase='over';this.why='画完了';this.shown=false;this.overT=0;this.score+=Math.round(this.clock)*40+Math.round(this.P.hp)*20;Snd.fx('win');}
  continueLap(){this.seg=[];
    this.gotN=Prog.done.size;this.wave=-1;this.themeA=this.themeB;this.phase='run';this.shown=false;this.clock=48*this.dv('time');this.P.hp=100;this.P.v=30;UI.card(this.sid);}
  vs(){return 1+.32*this.camT.top;}
  /* ---- 相机: 三种视角用同一组参数描述, 所以切 2D 是一镜到底的 ---- */
  camera(dt){const P=this.P,T=this.camT,m=this.mode;const total=(k)=>{T[k]=damp(T[k],m===k?1:0,2.5,dt);if(Math.abs(T[k]-(m===k?1:0))<.0015)T[k]=m===k?1:0;};['chase','top','side'].forEach(total);
    const asp=this.R.W/this.R.H||1.6,sp=sat(P.v/90),port=asp<1?1.25:1,fov=(56+18*sp*sp+(P.boost?5:0))*PI/180*port;
    const fx=m==='chase'?P.x:0,here=this.W.at(P.s,fx),ah=this.W.at(P.s+16,fx),hy=here.h+(ah.h-here.h)*.55;if(this.camYaw===null){this.camYaw=hy;this.camP=here.g;}
    this.camYaw=damp(this.camYaw,hy,9,dt);this.camP=damp(this.camP,here.g,6,dt);this.camX=damp(this.camX,P.x,8,dt);this.camY=damp(this.camY,P.y,5,dt);
    if(this.show)this.orbit=2.5+this.time*.45;else if(this.demo)this.orbit=Math.sin(this.time*.16)*.5;else this.orbit=this.phase==='count'?smooth(.2,3,this.cd)*2.3:P.dead||(this.phase==='over'&&!this.mp)?this.orbit+dt*.5:damp(this.orbit,0,4,dt);
    const q=[{w:T.chase,yaw:this.orbit,p:-.185+this.camP*.85,f:fov,h:2*(6.5+(KIND[this.my.k].l-4.55)*.7+(KIND[this.my.k].h-1.45)*1.3-.5*sp+(P.boost?-.25:0))*Math.tan(fov/2),u:1.22+(KIND[this.my.k].h-1.45)*.62,fw:0,x:this.show?P.x:this.camX*.94+P.vx*.02},
      {w:T.top,yaw:0,p:-1.5695,f:.14,h:78,u:0,fw:27,x:0},{w:T.side,yaw:-PI/2,p:-.035,f:.15,h:clamp(64/asp,30,66),u:clamp(64/asp,30,66)*.27,fw:Math.min(24,.36*clamp(64/asp,30,66)*asp),x:0}];
    const sum=q[0].w+q[1].w+q[2].w,mix=(k,lg)=>{let a=0;for(const c of q)a+=c.w/sum*(lg?Math.log(c[k]):c[k]);return lg?Math.exp(a):a;};
    const yaw=this.camYaw+mix('yaw'),pt=mix('p')-(this.show&&asp<=1?.2:0),f=mix('f',1),H=mix('h',1)*(this.show&&asp<=1?1.75:1),dist=H/2/Math.tan(f/2),u=mix('u'),fw=mix('fw'),x=mix('x');
    const c=this.W.at(P.s,x,0),h=here.h;if(this.show&&asp>1){const o=2.1;c.x-=Math.cos(yaw)*o;c.z-=Math.sin(yaw)*o;}else if(this.show)c.y-=3.3;const F=[Math.sin(h),0,-Math.cos(h)],sh=CALM?0:this.shake*.16*H/7.7,j=()=>rand(-1,1)*sh;
    const tgt=[c.x+F[0]*fw+j(),c.y+u+this.camY*lerp(lerp(.45,.8,smooth(1.8,5,this.camY)),.12,T.side)+j(),c.z+F[2]*fw+j()];
    const r=[Math.cos(yaw),0,Math.sin(yaw)],L=[Math.sin(yaw)*Math.cos(pt),Math.sin(pt),-Math.cos(yaw)*Math.cos(pt)],up=cross(r,L);
    const eye=[tgt[0]-L[0]*dist,tgt[1]-L[1]*dist,tgt[2]-L[2]*dist];return{eye,L,r,up,f,dist,asp};}
  flipA(){const f=this.P.flip;return f>0?smooth(0,1,f)*TAU*this.P.fdir:0;}
  vehicle(k,s,x,y,yaw,roll,pitch,mat,id,brake,spin,sc,sy=1,mt=0){if(id>20&&mat>=PSLOT&&Math.abs(s-this.P.s)>(this.R.tier>0?70:16))k=FAR[k]||k;const K=KIND[k],p=this.W.at(s,x,0),h=p.h+yaw,c=Math.cos(h),q=Math.sin(h),pt=p.g+pitch,cp=Math.cos(pt),sp=Math.sin(pt),cr=Math.cos(roll),sr=Math.sin(roll),piv=y>.6?K.h*.45*sc:0;
    const tf=(a,b,d)=>{const y1=b*cp+d*sp,z1=d*cp-b*sp;return[a*cr-y1*sr,y1*cr+a*sr,z1];},o=piv?tf(0,-piv,0):[0,0,0],Y=p.y+y+piv,W=(l)=>[p.x+(l[0]+o[0])*c+(l[2]+o[2])*q,Y+l[1]+o[1],p.z+(l[0]+o[0])*q-(l[2]+o[2])*c],B=W([0,0,0]);
    this.R.add(k,B[0],B[1],B[2],h,sc,sc*sy,sc,pt,roll,mat,id,(brake?2:4)+(mt?0:mat>=PSLOT?.25:0));if(y<.6)this.R.add('under',p.x,p.y+.035,p.z,h,K.w*.47*sc,1,K.l*.475*sc,p.g,0,0,1,4);
    for(const a of K.ax)for(const d of K.tx?[-1,1]:[0]){const w=W(tf(d*K.tx*sc,K.r*sc,a*sc));this.R.add(K.wheel||'wheel',w[0],w[1],w[2],h+(a>0&&id===7?this.P.steer*.3:0),K.tx?sc:sc*.5,K.r*sc,K.r*sc,pt-spin,roll,mat>=PSLOT?mat:0,id+a+d*3,4);}
    return l=>[...W(tf(l[0]*sc,l[1]*sc,l[2]*sc)),h,pt];}
  // 喷口: 往后的喷焰 (氮气/回火), 往下的白气 (跳跃)
  jets(at,E,back,down,roll,sc,mat,wing){const R=this.R;
    if(back>0)for(const j of E.jet){const p=at(j),l=rand(.75,1.35)*back*E.js*sc;R.add('flame',p[0],p[1],p[2],p[3]+(E.side?-Math.sign(j[0])*1.15:0),E.js*sc,E.js*sc,l,p[4],0,M[E.jm],9,4);}
    if(down>.05&&Math.cos(roll)>.8)for(const q of[[-.78,.2,1.25],[.78,.2,1.25],[-.78,.2,-1.35],[.78,.2,-1.35]]){const p=at(q),l=rand(.9,1.3)*down*sc;R.add('flame',p[0],p[1],p[2],p[3],1.1*sc,1.1*sc,l,PI/2,0,M.WHITE,9,4);}
    if(wing>.05){const p=at([0,-.35*(1-wing),.25*(1-wing)]);R.add('wing',p[0],p[1],p[2],p[3],sc,sc,sc,p[4],roll,mat,7,4.25);}}
  // 每章自己的空气: 天灯 / 落叶 / 火星 / 夜雨。位置由时间推算, 不占粒子池
  ambient(chase,C){const st=this.sid,A={1:['ball',26],3:['leaf',44],4:['ember',40],5:['rain',90],0:['leaf',10],7:['leaf',12]}[st];if(!A||this.camT.top>.3)return;const R=this.R,W=this.W,P=this.P,t=this.time,[k,n]=A;
    for(let i=0;i<n;i++){const a=hash(i*3.1),b=hash(i*7.7),c=hash(i*13.3);
      if(k==='ball'){const L=420,s=Math.floor((P.s+L-a*L)/L)*L+a*L,p=W.at(Math.max(0,s),(b-.5)*70,13+c*34+Math.sin(t*.4+i)*2.5+((t*1.6+i*9)%26));if(s<P.s+22)continue;const z=.8+b*.8;R.add('blob',p.x,p.y,p.z,t*.2+i,z,z*1.25,z,0,0,i%3?M.LANTERN:M.LAMP,i,4);}
      else if(k==='rain'){const L=46,s=Math.floor((P.s+L-6-a*L)/L)*L+a*L,y=14-((t*26+c*14)%14),p=W.at(Math.max(0,s),P.x+(b-.5)*30,y);R.add('cube',p.x,p.y+.5,p.z,p.h,.014,1.15,.014,.35*Math.min(1,P.v/60),0,M.NEON2,i,4);}
      else{const L=k==='ember'?64:80,s=Math.floor((P.s+L*.75-a*L)/L)*L+a*L,up=k==='ember',y=up?((t*2.1+c*16)%16):9-((t*1.3+c*9)%9),p=W.at(Math.max(0,s),(this.camT.side>.5?-4-b*18:(b-.5)*34)+Math.sin(t*1.3+i)*1.2,y);const z=up?.1+c*.12:0.1+c*.08;R.add('cube',p.x,p.y,p.z,t*2+i,z,up?z:.02,z*1.6,t*3+i,t*2.3,up?M.SPARK:i%2?M.LEAF:M.LEAF2,i,4);}}}
  render(dt){const R=this.R,P=this.P,W=this.W;if(!R.resize())return;const C=this.camera(dt),O0=W.at(P.s,P.x,0),O=[O0.x,O0.y,O0.z],sc=this.vs();
    R.begin();if(this.warm){this.warm=0;const p=W.at(P.s+30,0);for(const k in R.inst)R.add(k,p.x,p.y-60,p.z,0,.01,.01,.01,0,0,M.RED,1,4);R.shadowMark();}const chase=this.camT.chase>.5,far=chase?(R.tier>0?760:R.tier<0?480:600):340,bk=this.camT.chase>.98?(this.demo||Math.abs(this.orbit)>.3?150:70):200,nearS=Math.ceil((P.s+(chase?125:150))/CHUNK)*CHUNK,chunks=W.emit(P.s,nearS-P.s,bk,!chase);
    // 车
    R.paint(0,this.skin);const E=this.my.f,rl=P.roll+this.flipA(),at=!this.spec&&this.vehicle(this.my.k,P.s,P.x,P.y,P.yaw+P.spin,rl,P.pitch,PSLOT,7,this.key.ArrowDown||this.key.KeyS||this.phase==='over',P.wheel,sc,1+P.sq,+this.skin[4]);
    const back=P.boost||this.rocket>0?1:P.pop>0&&E.pop?.55:0;if(at)this.jets(at,E,back,P.jet||0,rl,sc,PSLOT,P.wing);
    if(this.smash>0)for(let i=0;i<4;i++){const p=W.at(P.s,P.x,P.y+.2+i*.45);R.add('halo',p.x,p.y,p.z,p.h+this.time*5,1.9,2,3.1,0,0,0,3,4);}
    if(!this.spec&&this.shield>0&&(this.shield>2||Math.sin(this.time*20)>0))for(let i=0;i<3;i++){const p=W.at(P.s,P.x,P.y+.35+i*.55);R.add('halo',p.x,p.y,p.z,p.h+this.time*(i%2?-3:3),1.75-i*.22,1,2.95-i*.4,.12*Math.sin(this.time*3+i),.1*Math.cos(this.time*3+i),0,3,4);}
    if(this.mp)Net.draw(this,sc);
    // 高架上来回跑的捷运列车
    {const c=W.ch(P.s+200);if(W.sid(c)===6){const g=W.gates[c],n=CH[6].len;for(let k=0;k<4;k++){const s=g+20+((this.time*21+k*18.2)%(n-90));if(Math.abs(s-P.s)<520){const p=W.at(s,36);R.add('train',p.x,p.y+8.7,p.z,p.h,1,1,1,p.g,0,0,k,0);}}}}
    for(const c of this.cars){if(c.s-P.s>(chase?640:300))continue;const br=c.blink&&Math.sin(this.time*16)>0;if(br&&!c.hit){const K=KIND[c.k],p=W.at(c.s-K.l/2*sc,c.x);for(const d of[-1,1])R.add('cube',p.x+Math.cos(p.h)*d*K.w*.46*sc,p.y+.85*sc,p.z+Math.sin(p.h)*d*K.w*.46*sc,p.h,.24*sc,.2*sc,.2*sc,0,0,M.AMB,2,4);}this.vehicle(c.k,c.s,c.x,c.y,c.yaw,c.rl||0,c.pt||0,c.m,c.id,br||c.hit,c.s/.325,sc);}
    for(const o of this.items){if(o.gone||this.show)continue;const p=W.at(o.s,o.x,o.y);if(o.k==='drop'){const z=(1+1.1*this.camT.top+.3*this.camT.side)*1.05,b=Math.sin(this.time*4+o.s*.35)*.1;R.add('drop',p.x,p.y+b,p.z,this.time*2.4+o.id,z,z,z,0,0,o.m,o.id,4);}else if(o.k==='heal'||o.k==='box'){const z=1.1+.6*this.camT.top,b=Math.sin(this.time*3+o.s)*.14;R.add(o.k,p.x,p.y+b,p.z,this.time*1.7+o.id,z,z,z,0,0,[M.DROP3,M.DROP2,M.DROP1][o.id%3|0],o.id,4);}else R.add('pad',p.x,p.y+.02,p.z,p.h,sc,1,sc,p.g,0,0,1,4);}
    for(const o of this.obs){if(o.gone)continue;if(o.k==='hole'){const p=W.at(o.s,o.x);R.add('hole',p.x,p.y+.03,p.z,p.h,1,1,1,p.g,0,0,hash(o.s)*50,4);continue;}if(o.k==='parked'){this.vehicle(o.ck,o.s,o.x,0,0,0,0,o.m,o.id,0,0,sc);continue;}const p=W.at(o.s,o.x,(o.b||0)+(o.y||0));R.add(o.k,p.x,p.y,p.z,p.h+(o.yaw||0)+(o.r||0)*.4,1,1,1,o.r||0,0,0,hash(o.s+(o.b||0))*50,4);}
    for(const q of this.parts){if(q.k==='blob'&&chase&&(q.x-C.eye[0])**2+(q.y-C.eye[1])**2+(q.z-C.eye[2])**2<30)continue;const k=1-q.t/q.l,r=q.r*(q.gr?(.5+q.gr*q.t/q.l)*Math.min(1,k*2.4):k);R.add(q.k,q.x,q.y,q.z,q.a+q.t*6,r,r,r,q.k==='cube'?q.t*9:0,0,q.m,q.id,4);}
    R.shadowMark();{const old=P.s;for(const c of W.chunks.values())if(c.s>=nearS&&c.s<=old+far){chunks.push(c);for(const k in c.props)if(chase||k!=='blob')R.addMany(MESH[k+'_']?k+'_':k,c.props[k]);}}
    this.ambient(chase,C);
    // 鸟
    if(chase)for(let i=0;i<5;i++){const a=this.time*.25+i*.5,p=W.at(P.s+120+i*9,Math.sin(a)*46+i*7-20,30+i*2.4+Math.sin(a*2)*3);R.add('bird',p.x,p.y,p.z,a*2,1.3,1.3*Math.sin(this.time*7+i*2),1.3,0,0,0,i,4);}
    const A=this.themeA,B=this.themeB,wv=this.wave>=0?this.wave:1,cb=CH[B],bg=BG[wv>.5?cb.bg:CH[A].bg];
    const farBg=this.camT.top<.4;if(farBg)R.add(bg,C.eye[0],lerp(O[1],C.eye[1],.6)-20-(this.camT.side>.5?6:0),C.eye[2],this.camT.side>.3?.7:0,1,this.camT.side>.5?.3:1,1,0,0,0,3,4);
    // 光照与阴影
    const l=smooth(0,1,wv),La=CH[A].light,Lb=cb.light,Lh=W.at(P.s,0).h*0,L=norm([lerp(La[0],Lb[0],l),lerp(La[1],Lb[1],l),lerp(La[2],Lb[2],l)]);
    const lr=norm(cross([0,1,0],L)),lu=cross(L,lr),ext=chase?58:this.camT.top>.5?64:48,F=[Math.sin(O0.h),0,-Math.cos(O0.h)],cw=[F[0]*ext*.62,0,F[2]*ext*.62],tx=2*ext/R.shZ,ab=[O[0]+cw[0],O[1]+cw[1],O[2]+cw[2]];
    const du=Math.round(dot(ab,lr)/tx)*tx-dot(ab,lr),dv=Math.round(dot(ab,lu)/tx)*tx-dot(ab,lu),ct=[0,1,2].map(i=>cw[i]+lr[i]*du+lu[i]*dv+L[i]*120);
    const lvp=M4.mul(M4.ortho(ext,1,260),M4.view(ct,lr,lu,[-L[0],-L[1],-L[2]]));
    const eye=[0,1,2].map(i=>C.eye[i]-O[i]),near=C.dist>30?C.dist*.35:.35,fz=C.dist+2600,vp=M4.mul(M4.persp(C.f,C.asp,near,fz),M4.view(eye,C.r,C.up,C.L));
    const rel=g=>g?[g.x-O[0],g.y-O[1],g.z-O[2]]:[0,0,0],gR=this.wave>=0?6+2900*Math.pow(this.wave,2.4):0;
    const ty=W.at(P.s,0).h,th=[...themeVec(A,ty),...themeVec(B,ty)],in2=this.wave<0||this.wave>.25,cc=CH[in2?B:A];
    const chaseK=this.camT.chase>.98?1:0,jc=E.jm==='NEON2'?[.3,.9,1.3]:E.ev||!back?[.8,.95,1.15]:[1.4,.8,.3];
    const ink=this.color>.25&&!cc.neon?cc.ink:cc.pencil;
    R.render({vp,r0:[0,1,2].map(i=>C.L[i]-(C.r[i]*C.asp+C.up[i])*Math.tan(C.f/2)),r1:C.r.map(v=>v*2*C.asp*Math.tan(C.f/2)),r2:C.up.map(v=>v*2*Math.tan(C.f/2)),z:[(fz+near)/(near-fz),2*fz*near/(near-fz)],wet:cb.neon&&(this.wave<0||this.wave>.5)?1:0,eye,fwd:C.L,fov:C.f,dist:C.dist,O,col:[0,P.y+.6,0],colR:this.colR,gate:rel(this.gatePos),gateR:gR,time:this.time,boil:CALM?3:Math.floor(this.time*7)*3.71%97,wash:this.wash,themes:new Float32Array(th),L,lvp,fold:smooth(.15,.75,this.camT.side),
      speedFx:this.demo?0:sat((P.v-52)/40)*this.camT.chase*(P.boost?1:.5),hit:CALM?0:this.hit,dark:cc.neon,ink:hex1(ink),fade:this.fade,cf:[Math.sin(O0.h+P.yaw+P.spin),-Math.cos(O0.h+P.yaw+P.spin)],beam:(cb.beam||0)*chaseK*(P.dead?0:1),jet:[...jc,Math.max(back,(P.jet||0)*.6)*chaseK]},chunks);
    if(this.mp)Net.labels(vp,O);UI.frame(this,cc);}
}
