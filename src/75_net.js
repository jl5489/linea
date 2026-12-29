/* ===== 7.5 联机 =====
   同一个 WiFi: 主机电脑运行 linea_server.py (http 网址), 走 WebSocket。
   其他情况 (公开网站, 或直接打开文件): 用房间码, 走 74_online.js 的 Room。
   赛道/道具由同一颗种子生成, 车流由同一个比赛时钟推算, 网络上只传各自的位置。 */
const CARMAT=['RED','BLUE','YELLOW','GREEN','CWHITE','NEON1','GREY','DROP3'];
const Net={ws:null,lan:location.protocol==='http:'&&!/[?&]online/.test(location.search),id:0,list:[],peers:new Map(),fin:[],racing:false,opt:{map:0,len:3,diff:1},tags:new Map(),
  connect(name,color,car,code){if(this.ws){const o=this.ws;this.ws=null;o.close();}
    if(!this.lan){const r=this.ws=new Room(code);r.onopen=()=>this.send({t:'hi',name,color,car});r.onmessage=m=>{if(this.ws===r)this.recv(m);};r.onclose=why=>this.lost(r,why);r.onslow=()=>this.ws===r&&this.ui('房主还没回应，请房主切回游戏页面…');this.ui();return;}
    const w=this.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
    w.onopen=()=>this.send({t:'hi',name,color,car});w.onclose=()=>this.lost(w,'连接断开了');
    w.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(_){return;}this.recv(m);};},
  lost(w,why){if(this.ws!==w)return;this.ws=null;if(!this.racing)this.list=[];this.peers.clear();this.clearTags();if(this.racing&&this.G.mp&&!this.G.shown)this.G.say(why||'连接断开了','full');this.ui(why);},
  send(m){if(this.ws&&this.ws.readyState===1)this.ws.send(this.lan?JSON.stringify(m):m);},
  link(){return(location.protocol==='https:'?location.origin+location.pathname.replace(/linea\.html$/,''):SITE)+'?room='+this.ws.code;},
  host(){return this.list.length&&this.list[0].id===this.id;},
  recv(m){const G=this.G;
    if(m.t==='full'){const w=this.ws;this.lost(w,'房间满了，最多 8 人');w.close();return;}
    if(m.t==='you'){this.id=m.id;return;}
    if(m.t==='list'){this.list=m.p;this.busy=m.busy;this.addr=m.addr||this.addr;for(const k of[...this.peers.keys()])if(!m.p.some(q=>q.id===k)){this.peers.delete(k);this.dropTag(k);}this.ui();if(this.racing)this.rank();return;}
    if(m.t==='opt'){this.opt={map:m.map,len:m.len,diff:m.diff};this.ui();return;}
    if(m.t==='go'){this.fin=[];this.peers.clear();this.clearTags();this.racing=true;this.begin(m);return;}
    if(!G.mp)return;
    if(m.t==='s'){let p=this.peers.get(m.id);if(!p){p={s:m.s,x:m.x,y:0,yaw:0,roll:0,pitch:0,w:0};this.peers.set(m.id,p);}Object.assign(p,{rs:m.s,rx:m.x,ry:m.y,rw:m.a,rr:m.r,v:m.v,b:m.b,sh:m.h,at:performance.now()});return;}
    if(m.t==='hit')G.remoteHit(m.id);
    if(m.t==='ink'&&G.phase==='run')G.inked(this.name(m.from));
    if(m.t==='fin'){this.fin.push({id:m.from,time:m.time,score:m.score});this.fin.sort((a,b)=>a.time-b.time);if(m.from!==this.id&&G.phase==='run')G.say(this.name(m.from)+' 到终点了','full');if(G.shown)this.showRank();}},
  name(id){const p=this.list.find(q=>q.id===id);return p?p.name:'朋友';},
  me(){return this.list.find(q=>q.id===this.id);},
  tick(dt,now){const G=this.G;if(!G.mp)return;const P=G.P;if(now-(this.lastS||0)>60){this.lastS=now;this.send({t:'s',s:+P.s.toFixed(2),x:+P.x.toFixed(2),y:+P.y.toFixed(2),v:+P.v.toFixed(1),a:+(P.yaw+P.spin).toFixed(2),r:+P.roll.toFixed(2),b:P.boost,h:+(G.shield>0)});}
    const sc=G.vs();for(const p of this.peers.values()){const age=Math.min(.4,(now-p.at)/1000),tx=p.rs+p.v*age;p.s+=p.v*dt;p.s=Math.abs(tx-p.s)>25?tx:damp(p.s,tx,7,dt);p.x=damp(p.x,p.rx,11,dt);p.y=damp(p.y,p.ry,16,dt);p.yaw=damp(p.yaw,p.rw,10,dt);p.roll=damp(p.roll,p.rr,10,dt);p.w+=p.v*dt/.325;
      // 玩家互相挤: 只推自己, 对方的电脑推对方
      const ds=p.s-P.s,dx=P.x-p.x,wa=1.78*sc;if(G.mode!=='side'&&G.phase==='run'&&Math.abs(ds)<4.3*sc&&Math.abs(dx)<wa&&Math.abs(p.y-P.y)<1.2&&!P.dead){const d=Math.sign(dx)||(this.id>0&&this.id%2?1:-1);P.x+=d*(wa-Math.abs(dx))*Math.min(1,dt*14);if(!(p.cd>now)){p.cd=now+500;G.shake=Math.max(G.shake,.35);Snd.fx('bump');G.puff(P.s,P.x-d*.9,.6,6,{m:M.SPARK,k:'cube',r:.09,l:.4,sp:3,up:3,f:P.v*.6});}}}
    if((this.rt=(this.rt||0)+dt)>.25){this.rt=0;this.rank();}},
  draw(G,sc){const side=G.mode==='side';let i=0;for(const q of this.list){if(q.id===this.id)continue;i++;const p=this.peers.get(q.id);if(!p||Math.abs(p.s-G.P.s)>620)continue;const x=side?-2.3*i:p.x;G.vehicle((GARAGE[q.car]||GARAGE[0]).k,p.s,x,p.y,p.yaw,p.roll,0,M[CARMAT[q.color%8]],20+q.id,0,p.w,sc);
      const w=G.W.at(p.s,x,p.y);if(p.b){for(const d of[-.45,.45])G.R.add('flame',w.x+Math.cos(w.h)*d-Math.sin(w.h)*2.2,w.y+.36,w.z+Math.sin(w.h)*d+Math.cos(w.h)*2.2,w.h,sc,sc,rand(.9,1.7),0,0,0,9,4);}if(p.sh)G.R.add('halo',w.x,w.y+.8,w.z,w.h,1.7,1,2.8,0,0,0,3,4);
      p.wp=[w.x,w.y+2.3*sc,w.z];}},
  // 名牌: 世界坐标投影到屏幕
  labels(vp,O){for(const q of this.list){if(q.id===this.id)continue;const p=this.peers.get(q.id);let e=this.tags.get(q.id);if(!p||!p.wp){if(e)e.hidden=true;continue;}if(!e){e=document.createElement('b');e.className='tag o';$('tags').append(e);this.tags.set(q.id,e);}
      const x=p.wp[0]-O[0],y=p.wp[1]-O[1],z=p.wp[2]-O[2],W=vp[3]*x+vp[7]*y+vp[11]*z+vp[15],d=p.s-this.G.P.s,X=(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/W,Y=(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/W;const vis=W>0&&Math.abs(X)<1.05&&Math.abs(Y)<1.05&&Math.abs(d)<600;e.hidden=!vis;if(vis){e.textContent=q.name+(d>25?' '+Math.round(d)+'m':'');e.style.transform=`translate(-50%,-100%) translate(${((X*.5+.5)*innerWidth).toFixed(1)}px,${((.5-Y*.5)*innerHeight).toFixed(1)}px)`;}}},
  dropTag(k){const e=this.tags.get(k);if(e){e.remove();this.tags.delete(k);}},clearTags(){for(const k of[...this.tags.keys()])this.dropTag(k);},
  order(){const G=this.G;return this.list.filter(q=>q.id===this.id||this.peers.has(q.id)||this.fin.some(f=>f.id===q.id)).map(q=>{const f=this.fin.find(f=>f.id===q.id);return{...q,f,s:q.id===this.id?G.P.s:(this.peers.get(q.id)||{s:0}).s};}).sort((a,b)=>a.f&&b.f?a.f.time-b.f.time:a.f?-1:b.f?1:b.s-a.s);},
  rank(){const o=this.order(),r=$('rank');r.replaceChildren(...o.map((q,i)=>{const e=document.createElement('div');e.className='o'+(q.id===this.id?' me':'');e.textContent=(i+1)+'  '+q.name;return e;}));},
  showRank(){const o=this.order(),b=$('mpRows');b.replaceChildren(...o.map((q,i)=>{const e=document.createElement('div'),n=document.createElement('span'),t=document.createElement('b');n.textContent=(i+1)+'  '+q.name;if(q.id===this.id)n.style.color='var(--red)';t.textContent=q.f?q.f.time.toFixed(2)+' 秒　'+NF.format(q.f.score):'还在跑';e.append(n,t);return e;}));
    const i=o.findIndex(q=>q.id===this.id);if(this.G.mp&&!this.G.mp.cnt){this.G.mp.cnt=1;Prog.add('mp');if(this.ws&&i===0&&o.length>1)Prog.add('mpWin');Prog.save();}$('mpWhy').textContent=!this.ws?'跑完了，房间已断开':i===0?'第一名':'第 '+(i+1)+' 名';UI.show('mpres');Snd.mute();},
  ui(msg){if(!$('lobby'))return;const L=this.list,h=this.host(),j=!!this.ws;const wait=j&&!L.length;$('lbJoin').hidden=j;$('lbRoom').hidden=!j||wait;$('lbCodeL').hidden=this.lan;$('lbNew').hidden=this.lan;$('lbIn').textContent=this.lan?'进房间':'加入房间';$('lbShare').hidden=this.lan;$('lbHow').textContent=this.lan?'朋友打开这个网址：':'把链接发给朋友，点开就能进来：';$('lbMsg').textContent=msg||(this.busy&&!this.racing?'他们正在比赛，这局跑完就能加入':wait?'正在连接…':'');
    if(!j||wait)return;$('lbAddr').textContent=this.lan?'http://'+(this.addr||[location.host])[0]:this.link();$('lbCodeT').textContent=this.lan?'':'房间码 '+this.ws.code;
    $('lbList').replaceChildren(...L.map((q,i)=>{const e=document.createElement('div'),d=document.createElement('i'),n=document.createElement('span');d.style.background=(BASEPAL[CARMAT[q.color%8]]||'#888').split('*')[0];n.textContent=q.name+'　'+(GARAGE[q.car]||GARAGE[0]).name+(i?'':'（房主）')+(q.id===this.id?' ← 你':'');e.append(d,n);return e;}));
    $('lbMap').value=this.opt.map;$('lbLen').value=this.opt.len;$('lbDif').value=this.opt.diff;$('lbDif').disabled=!h;$('lbMap').disabled=$('lbLen').disabled=!h;$('lbGo').hidden=!h;$('lbGo').disabled=!!this.busy;$('lbWait').hidden=h;}
};
