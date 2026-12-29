/* ===== 7.5 联机 =====
   同一个 WiFi: 主机电脑运行 linea_server.py (http 网址), 走 WebSocket。
   其他情况 (公开网站, 或直接打开文件): 用房间码, 走 74_online.js 的 Room。
   赛道/道具由同一颗种子生成, 车流由同一个比赛时钟推算, 网络上只传各自的位置。 */
const Net={ws:null,outs:new Map(),wins:new Map(),lan:location.protocol==='http:'&&!/[?&]online/.test(location.search),id:0,list:[],peers:new Map(),fin:[],racing:false,opt:{map:0,len:3,diff:1},tags:new Map(),
  connect(name,paint,car,code){if(this.ws){const o=this.ws;this.ws=null;o.close();}
    if(!this.lan){const r=this.ws=new Room(code);r.onopen=()=>this.send({t:'hi',name,paint,car});r.onmessage=m=>{if(this.ws===r)this.recv(m);};r.onclose=why=>this.lost(r,why);r.onslow=()=>this.ws===r&&this.ui('房主还没回应，请房主切回游戏页面…');this.ui();return;}
    const w=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
    w.onopen=()=>this.send({t:'hi',name,paint,car});w.onclose=()=>this.lost(w,'连接断开了');
    w.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(_){return;}this.recv(m);};},
  lost(w,why){if(this.ws!==w)return;this.ws=null;if(!this.racing)this.list=[];this.peers.clear();this.clearTags();if(this.racing&&this.G.mp&&!this.G.shown)this.G.say(why||'连接断开了','full');this.ui(why);},
  send(m){if(this.ws&&this.ws.readyState===1)this.ws.send(this.lan?JSON.stringify(m):m);},
  link(){return(location.protocol==='https:'?location.origin+location.pathname.replace(/linea\.html$/,''):SITE)+'?room='+this.ws.code;},
  host(){return this.list.length&&this.list[0].id===this.id;},
  recv(m){const G=this.G;
    if(m.t==='full'){const w=this.ws;this.lost(w,'房间满了，最多 8 人');w.close();return;}
    if(m.t==='you'){this.id=m.id;return;}
    if(m.t==='list'){this.list=m.p;m.p.forEach((q,i)=>setTimeout(()=>{for(const k of['n_','w_'])if(MESH[k+GARAGE[q.car].k.slice(2)])this.G.R.make(k+GARAGE[q.car].k.slice(2));},60+i*40));   // 趁在房间里先把大家的车造好
     this.busy=m.busy;this.addr=m.addr||this.addr;for(const k of[...this.peers.keys()])if(!m.p.some(q=>q.id===k)){this.peers.delete(k);this.dropTag(k);}this.ui();if(this.racing){this.rank();this.check();}return;}
    if(m.t==='opt'){this.opt={map:m.map,len:m.len,diff:m.diff};this.ui();return;}
    if(m.t==='go'){this.fin=[];this.outs.clear();this.over=false;this.peers.clear();this.clearTags();this.racing=true;this.begin(m);return;}
    if(!G.mp)return;
    if(m.t==='s'){let p=this.peers.get(m.id);if(!p){p={s:m.s,x:m.x,y:0,yaw:0,roll:0,pitch:0,w:0};this.peers.set(m.id,p);}Object.assign(p,{rs:m.s,rx:m.x,ry:m.y,rw:m.a,rr:m.r,v:m.v,b:m.b,sh:m.h,at:performance.now()});return;}
    if(m.t==='hit')G.remoteHit(m.id);
    if(m.t==='ink'&&G.phase==='run')G.inked(this.name(m.from));
    if(m.t==='fin'){this.fin.push({id:m.from,time:m.time,score:m.score});this.fin.sort((a,b)=>a.time-b.time);if(m.from!==this.id&&G.phase!=='over')G.say(this.name(m.from)+' 到终点了','full');this.check();}
    if(m.t==='out'){this.outs.set(m.from,{s:m.s,score:m.score});if(m.from!==this.id&&G.phase!=='over')G.say(this.name(m.from)+' 的车报废了','full');this.check();}},
  // 还在跑的朋友; 自己不算
  alive(){return this.list.filter(q=>q.id!==this.id&&this.peers.has(q.id)&&!this.outs.has(q.id)&&!this.fin.some(f=>f.id===q.id));},
  // 自己跑完或报废之后: 报废的直接去观战, 没人可看就出名次
  after(){const a=this.ws?this.alive():[];if(this.outs.has(this.id)&&a.length)this.G.watch(a[0].id);else this.showRank();},
  next(d){const a=this.alive();if(!a.length)return;const i=a.findIndex(q=>q.id===this.G.spec);this.G.watch(a[(i+d+a.length)%a.length].id);},
  // 有人到终点、报废或离开: 刷新名次; 正在看的人没了就换下一位, 全部结束就出名次
  check(){const G=this.G;if(!G.mp)return;const a=this.alive(),me=!this.ws||this.outs.has(this.id)||this.fin.some(f=>f.id===this.id);
    if(me&&!a.length&&!this.over){this.over=true;const w=this.order()[0];if(w&&this.list.length>1){this.wins.set(w.id,(this.wins.get(w.id)||0)+1);if(w.id===this.id&&this.ws){Prog.add('mpWin');Prog.save();}}}
    if(G.spec&&G.phase==='watch'&&!a.some(q=>q.id===G.spec)){clearTimeout(this.wt);const mp=G.mp;this.wt=setTimeout(()=>{if(G.mp!==mp||G.phase!=='watch')return;this.alive().length?this.next(1):this.showRank();},1800);}
    if(G.shown)this.showRank();},
  name(id){const p=this.list.find(q=>q.id===id);return nm(p?p.name:'朋友');},
  me(){return this.list.find(q=>q.id===this.id);},
  tick(dt,now){const G=this.G;if(!G.mp)return;const P=G.P;if(!G.spec&&now-(this.lastS||0)>60){this.lastS=now;this.send({t:'s',s:+P.s.toFixed(2),x:+P.x.toFixed(2),y:+P.y.toFixed(2),v:+P.v.toFixed(1),a:+(P.yaw+P.spin).toFixed(2),r:+(P.roll+G.flipA()).toFixed(2),b:P.boost,h:+(G.shield>0)});}
    const sc=G.vs();for(const p of this.peers.values()){const age=Math.min(.4,(now-p.at)/1000),tx=p.rs+p.v*age;p.s+=p.v*dt;p.s=Math.abs(tx-p.s)>25?tx:damp(p.s,tx,7,dt);p.x=damp(p.x,p.rx,11,dt);p.y=damp(p.y,p.ry,16,dt);p.yaw=damp(p.yaw,p.rw,10,dt);{const d=((p.rr-p.roll+PI)%TAU+TAU)%TAU-PI;p.roll=damp(p.roll,p.roll+d,14,dt);}p.w+=p.v*dt/.325;
      // 玩家互相挤: 只推自己, 对方的电脑推对方
      const ds=p.s-P.s,dx=P.x-p.x,wa=1.78*sc;if(G.mode!=='side'&&G.phase==='run'&&Math.abs(ds)<4.3*sc&&Math.abs(dx)<wa&&Math.abs(p.y-P.y)<1.2&&!P.dead){const d=Math.sign(dx)||(this.id>0&&this.id%2?1:-1);P.x+=d*(wa-Math.abs(dx))*Math.min(1,dt*14);if(!(p.cd>now)){p.cd=now+500;G.shake=Math.max(G.shake,.35);Snd.fx('bump');G.puff(P.s,P.x-d*.9,.6,6,{m:M.SPARK,k:'cube',r:.09,l:.4,sp:3,up:3,f:P.v*.6});}}}
    if((this.rt=(this.rt||0)+dt)>.25){this.rt=0;this.rank();}},
  draw(G,sc){const side=G.mode==='side';let i=0;for(const q of this.list){if(q.id===this.id)continue;i++;const p=this.peers.get(q.id);if(!p||Math.abs(p.s-G.P.s)>620)continue;const x=side?-2.3*i:p.x;const C=GARAGE[q.car]||GARAGE[0],sk=paintOf(q.paint),mt=PSLOT+i*4;G.R.paint(i,sk);const at=G.vehicle(C.k,p.s,x,p.y,p.yaw,p.roll,0,mt,20+q.id,0,p.w,sc,1,+sk[4]);G.jets(at,C.f,p.b?1:0,p.y>(p.py||0)+.01?1:0,p.roll,sc,mt,C.f.ev&&(p.b||p.y>.2)?1:0);p.py=p.y;
      const w=G.W.at(p.s,x,p.y);if(p.sh)G.R.add('halo',w.x,w.y+.8,w.z,w.h,1.7,1,2.8,0,0,0,3,4);
      p.wp=[w.x,w.y+2.3*sc,w.z];}},
  // 名牌: 世界坐标投影到屏幕
  labels(vp,O){for(const q of this.list){if(q.id===this.id)continue;const p=this.peers.get(q.id);let e=this.tags.get(q.id);if(!p||!p.wp){if(e)e.hidden=true;continue;}if(!e){e=document.createElement('b');e.className='tag o';e.translate=false;$('tags').append(e);this.tags.set(q.id,e);}
      const x=p.wp[0]-O[0],y=p.wp[1]-O[1],z=p.wp[2]-O[2],W=vp[3]*x+vp[7]*y+vp[11]*z+vp[15],d=p.s-this.G.P.s,X=(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/W,Y=(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/W;const vis=W>0&&Math.abs(X)<1.05&&Math.abs(Y)<1.05&&Math.abs(d)<600;e.hidden=!vis;if(vis){e.textContent=nm(q.name)+(d>25?' '+Math.round(d)+'m':'');e.style.transform=`translate(-50%,-100%) translate(${((X*.5+.5)*innerWidth).toFixed(1)}px,${((.5-Y*.5)*innerHeight).toFixed(1)}px)`;}}},
  dropTag(k){const e=this.tags.get(k);if(e){e.remove();this.tags.delete(k);}},clearTags(){for(const k of[...this.tags.keys()])this.dropTag(k);},
  order(){const G=this.G;return this.list.filter(q=>q.id===this.id||this.peers.has(q.id)||this.fin.some(f=>f.id===q.id)||this.outs.has(q.id)).map(q=>{const f=this.fin.find(f=>f.id===q.id),x=this.outs.get(q.id);return{...q,f,x,s:x?x.s:q.id===this.id?G.P.s:(this.peers.get(q.id)||{s:0}).s};}).sort((a,b)=>a.f&&b.f?a.f.time-b.f.time:a.f?-1:b.f?1:b.s-a.s);},
  rank(){const o=this.order(),r=$('rank');r.replaceChildren(...o.map((q,i)=>{const e=document.createElement('div');e.className='o'+(q.id===this.id?' me':'')+(q.x?' x':'');e.translate=false;e.textContent=(i+1)+'  '+nm(q.name);return e;}));},
  // 名次页: 前三名站上领奖台, 其余排在下面
  showRank(){const G=this.G,o=this.order(),mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;},
      info=q=>q.f?q.f.time.toFixed(2)+' 秒':(q.x?'报废　':'还在跑　')+(Math.max(0,q.s-START)/1000).toFixed(2)+' km',pts=q=>q.f||q.x?NF.format((q.f||q.x).score)+' 分':'',
      who=q=>{const e=mk('b','nm'+(q.id===this.id?' me':''),nm(q.name));e.translate=false;return e;},car=q=>{const e=mk('span','cr',(GARAGE[q.car]||GARAGE[0]).name),i=mk('i');i.style.background=paintC(paintOf(q.paint),0);e.prepend(i);return e;},
      win=q=>{const n=this.wins.get(q.id);return n?mk('em','',`冠军 ${n} 次`):'';};
    $('pod').replaceChildren(...[1,0,2].filter(i=>o[i]).map(i=>{const q=o[i],e=mk('div','p'+(i+1));e.append(who(q),car(q),mk('span','',info(q)),mk('span','',pts(q)),win(q),mk('strong','o',i+1));return e;}));
    $('mpRows').replaceChildren(...o.slice(3).map((q,i)=>{const e=mk('div'),l=mk('span'),r=mk('span');l.append(mk('b','n',i+4),who(q));r.append(mk('b','',info(q)),' ',mk('small','',pts(q)));e.append(l,r);return e;}));
    const i=o.findIndex(q=>q.id===this.id),a=this.ws?this.alive():[];if(G.mp&&!G.mp.cnt){G.mp.cnt=1;Prog.add('mp');Prog.save();}
    $('mpWhy').textContent=!this.ws?'跑完了，房间已断开':a.length?`暂时第 ${i+1} 名`:i===0?'第一名':`第 ${i+1} 名`;$('mpWatch').hidden=!a.length;$('mpNote').hidden=!a.length;G.shown=true;UI.watch(0);UI.show('mpres');Snd.mute();},
  ui(msg){if(!$('lobby'))return;const L=this.list,h=this.host(),j=!!this.ws;const wait=j&&!L.length;$('lbJoin').hidden=j;$('lbRoom').hidden=!j||wait;$('lbCodeL').hidden=this.lan;$('lbNew').hidden=this.lan;$('lbIn').textContent=this.lan?'进房间':'加入房间';$('lbShare').hidden=this.lan;$('lbHow').textContent=this.lan?'朋友打开这个网址：':'把链接发给朋友，点开就能进来：';$('lbMsg').textContent=msg||(this.busy&&!this.racing?'他们正在比赛，这局跑完就能加入':wait?'正在连接…':'');
    if(!j||wait)return;$('lbAddr').textContent=this.lan?'http://'+(this.addr||[location.host])[0]:this.link();$('lbCodeT').textContent=this.lan?'':'房间码 '+this.ws.code;
    $('lbList').replaceChildren(...L.map((q,i)=>{const e=document.createElement('div'),d=document.createElement('i'),n=document.createElement('span');const r=document.createElement('span');n.translate=false;d.style.background=paintC(paintOf(q.paint),0);n.textContent=nm(q.name);r.textContent=(GARAGE[q.car]||GARAGE[0]).name+(i?'':'（房主）')+(q.id===this.id?' ← 你':'');e.append(d,n,r);return e;}));
    $('lbMap').value=this.opt.map;$('lbLen').value=this.opt.len;$('lbDif').value=this.opt.diff;$('lbDif').disabled=!h;$('lbMap').disabled=$('lbLen').disabled=!h;$('lbGo').hidden=!h;$('lbGo').disabled=!!this.busy;$('lbWait').hidden=h;}
};
