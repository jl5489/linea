/* ===== 7.4 跨网络联机 =====
   房主的浏览器就是服务器 (Relay, 规则和 linea_server.py 一样), 朋友用 WebRTC 直接连到房主, 传输全程加密。
   两个公共 MQTT 服务只负责让双方互相找到。配对消息用房间码加密, 主题名也由房间码算出, 所以服务方看不到内容。
   没有中转服务器: 双方网络都不允许直连时 (部分手机流量、公司网络) 会连不上。 */
const SITE='https://jl5489.github.io/linea/',ROOMCH='23456789ABCDEFGHJKMNPQRSTUVWXYZ',CODELEN=8;
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
const BROKERS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const roomCode=v=>{v=String(v).trim();const m=/[?&]room=([^&#]+)/i.exec(v);return(m?m[1]:v).toUpperCase().replace(/[^0-9A-Z]/g,'').slice(0,CODELEN);};
const newCode=()=>[...crypto.getRandomValues(new Uint32Array(CODELEN))].map(n=>ROOMCH[n%ROOMCH.length]).join('');

// 最小的 MQTT 3.1.1 客户端: 只订阅一个主题, 只发 QoS 0
class Mqtt{
  constructor(url,sub,onmsg,onup){this.url=url;this.sub=sub;this.onmsg=onmsg;this.onup=onup;this.n=0;this.open();}
  str(t){const b=new TextEncoder().encode(t);return[b.length>>8,b.length&255,...b];}
  pack(h,body){const l=[];let n=body.length;do{let d=n%128;n=n>>7;l.push(n?d|128:d);}while(n);const o=new Uint8Array(1+l.length+body.length);o[0]=h;o.set(l,1);o.set(body,1+l.length);if(this.w.readyState===1)this.w.send(o);}
  open(){if(this.off)return;const w=this.w=new WebSocket(this.url,'mqtt');w.binaryType='arraybuffer';let buf=new Uint8Array(0);const slow=setTimeout(()=>{if(!this.up)w.close();},12000);   // 公共服务偶尔卡住: 12 秒没连好就重来 (慢的时候握手要 9 秒, 不能更短)
    w.onopen=()=>this.pack(0x10,[...this.str('MQTT'),4,2,0,30,...this.str('l'+newCode()+newCode())]);
    w.onmessage=e=>{const a=new Uint8Array(e.data),b=new Uint8Array(buf.length+a.length);b.set(buf);b.set(a,buf.length);buf=b;if(buf.length>65536){w.close();return;}
      for(;;){let i=1,n=0,m=1,d;do{if(i>=buf.length)return;d=buf[i++];n+=(d&127)*m;m*=128;}while(d&128&&i<5);if(buf.length<i+n)return;const h=buf[0]>>4,qos=buf[0]>>1&3,p=buf.slice(i,i+n);buf=buf.slice(i+n);
        if(h===2){if(p[1]){w.close();return;}this.pack(0x82,[0,1,...this.str(this.sub),0]);this.iv=setInterval(()=>this.pack(0xc0,[]),20000);}
        else if(h===9){this.n=0;this.up=true;this.onup();}
        else if(h===3){const t=p[0]<<8|p[1];this.onmsg(p.slice(2+t+(qos?2:0)));}}};
    w.onclose=()=>{clearTimeout(slow);clearInterval(this.iv);this.up=false;if(!this.off)this.rt=setTimeout(()=>this.open(),Math.min(30000,1500*2**this.n++));};}
  pub(t,data){if(this.up)this.pack(0x30,[...this.str(t),...data]);}
  close(){this.off=true;clearTimeout(this.rt);clearInterval(this.iv);this.w.close();}
}
// 用房间码加密的配对频道
class Signal{
  constructor(code,me,onmsg,onup){this.seen=new Set();this.bs=[];this.ready=(async()=>{const te=new TextEncoder(),k=await crypto.subtle.importKey('raw',te.encode(code),'PBKDF2',false,['deriveBits']);
      const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('linea-room-v1'),iterations:200000},k,384));
      this.key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);this.base='linea-race/'+[...bits.slice(32)].map(b=>b.toString(16).padStart(2,'0')).join('')+'/';
      if(this.off)return;const got=async d=>{let m;try{m=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},this.key,d.slice(12))));}catch(e){return;}if(this.off||!m||this.seen.has(m.n))return;this.seen.add(m.n);onmsg(m);};
      this.bs=BROKERS.map(u=>new Mqtt(u,this.base+me,got,onup));})();}
  async send(to,m){await this.ready;const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},this.key,new TextEncoder().encode(JSON.stringify({...m,n:newCode()+newCode()})))),d=new Uint8Array(12+c.length);d.set(iv);d.set(c,12);for(const b of this.bs)b.pub(this.base+to,d);}
  close(){this.off=true;for(const b of this.bs)b.close();}
}

// 房间规则。conn 只需要 send(对象) 和 close()
class Relay{
  constructor(){this.ps=new Map();this.next=1;this.busy=false;this.racers=new Set();this.o={map:0,len:3,diff:1};}
  num(v,a,b){v=Number(v);if(!(v>=a&&v<=b))throw 0;return v;}
  cast(m,skip){for(const p of this.ps.values())if(p!==skip)p.send(m);}
  roster(){this.cast({t:'list',p:[...this.ps.values()].map(p=>({id:p.id,name:p.name,paint:p.paint,car:p.car})),busy:this.busy});this.cast({t:'opt',...this.o});}
  leaveRace(id){this.racers.delete(id);if(this.busy&&!this.racers.size){this.busy=false;this.roster();}}
  drop(p){if(!p.id||!this.ps.delete(p.id))return;this.leaveRace(p.id);this.roster();}
  handle(p,m){try{this.take(p,m);}catch(e){if(e!==0&&!(e instanceof TypeError))throw e;}}
  take(p,m){const n=this.num,t=m.t;
    if(t==='hi'){if(p.id)return;if(this.ps.size>=8){p.send({t:'full'});return;}
      const name=[...String(m.name||'').replace(/[\p{C}]/gu,'')].slice(0,10).join('').trim(),paint=paintOf(String(m.paint)),car=n(m.car||0,0,5)|0;
      p.id=this.next++;Object.assign(p,{name:name||'车手'+p.id,paint,car});this.ps.set(p.id,p);p.send({t:'you',id:p.id});this.roster();return;}
    if(!p.id)return;
    if(t==='s')this.cast({t:'s',id:p.id,s:n(m.s,-10,1e6),x:n(m.x,-50,50),y:n(m.y,-50,50),v:n(m.v,0,200),a:n(m.a,-1e4,1e4),r:n(m.r,-50,50),b:m.b?1:0,h:m.h?1:0},p);
    else if(t==='hit')this.cast({t:'hit',id:String(m.id).slice(0,24)},p);
    else if(t==='ink')this.cast({t:'ink',from:p.id},p);
    else if(t==='fin'){this.cast({t:'fin',from:p.id,time:n(m.time,0,1e5),score:n(m.score,0,1e9)|0});this.leaveRace(p.id);}
    else if(t==='out'){this.cast({t:'out',from:p.id,s:n(m.s,-10,1e6),score:n(m.score,0,1e9)|0});this.leaveRace(p.id);}
    else if(t==='quit')this.leaveRace(p.id);
    else if((t==='opt'||t==='go')&&p.id===Math.min(...this.ps.keys())){
      if(t==='opt'){this.o={map:n(m.map,0,7)|0,len:n(m.len,1,8)|0,diff:n(m.diff,0,2)|0};this.roster();}
      else if(!this.busy){this.busy=true;this.racers=new Set(this.ps.keys());const seed=Math.random()*(1<<30)|0;
        // 离得远的人晚收到, 扣掉路上的时间, 大家才会同时起跑
        for(const q of this.ps.values())q.send({t:'go',seed,...this.o,lag:Math.min(900,(q.rtt||0)/2)});this.roster();}}}
}

// 一条到对方的 WebRTC 连接: ch 可靠有序, fast 只传位置, 丢了就算
class Link{
  constructor(h){this.h=h;this.dead=false;this.seen=performance.now();
    const c=this.pc=new RTCPeerConnection({iceServers:ICE});
    this.ch=c.createDataChannel('c',{negotiated:true,id:0});this.fast=c.createDataChannel('u',{negotiated:true,id:1,ordered:false,maxRetransmits:0});
    c.onconnectionstatechange=()=>{if(c.connectionState==='failed')this.close();};
    this.ch.onopen=()=>{this.seen=performance.now();this.up=true;h.open();};this.ch.onclose=()=>this.close();
    this.ch.onmessage=this.fast.onmessage=e=>{if(typeof e.data!=='string'||e.data.length>4096)return;let m;try{m=JSON.parse(e.data);}catch(_){return;}if(!m||typeof m!=='object')return;this.seen=performance.now();
      if(m.t==='ping'){this.send({t:'pong',n:m.n});return;}if(m.t==='pong'){const r=performance.now()-m.n;if(r>=0&&r<5000)this.rtt=this.rtt?Math.min(r,this.rtt*.7+r*.3):r;return;}h.msg(m);};
    // 手机切到别的 App 时页面会冻结: 醒来先重新计时, 不要立刻当成断线
    let last=performance.now();this.iv=setInterval(()=>{const t=performance.now();if(t-last>6000)this.seen=t;last=t;if(t-this.seen>(this.up?45000:65000))this.close();else if(this.up)this.send({t:'ping',n:performance.now()});},2000);}
  // 等候选地址收集完 (最多 2 秒), 一条消息带走全部
  async local(d){await this.pc.setLocalDescription(d);if(this.pc.iceGatheringState!=='complete')await new Promise(ok=>{const t=setTimeout(ok,2000);this.pc.addEventListener('icegatheringstatechange',()=>{if(this.pc.iceGatheringState==='complete'){clearTimeout(t);ok();}});});return this.pc.localDescription.toJSON();}
  async offer(){return this.local(await this.pc.createOffer());}
  async answer(sdp){await this.pc.setRemoteDescription(sdp);return this.local(await this.pc.createAnswer());}
  send(m){const c=m.t==='s'?this.fast:this.ch;if(c.readyState==='open'&&!(m.t==='s'&&c.bufferedAmount>4000))try{c.send(JSON.stringify(m));}catch(e){}}
  close(){if(this.dead)return;this.dead=true;clearInterval(this.iv);try{this.pc.close();}catch(e){}this.h.close();}
}

// 给 Net 用的"假 WebSocket": 房主和客人都长一样。onopen / onmessage(对象) / onclose(原因)
class Room{
  constructor(code){this.isHost=!code;this.code=code||newCode();this.readyState=0;this.links=new Map();this.me=newCode()+newCode();
    this.sg=new Signal(this.code,this.isHost?'host':this.me,m=>this.heard(m),()=>this.found());
    this.to=setTimeout(()=>{if(!this.readyState)this.end(!this.online?'连不上联机服务，检查网络后再试':!this.answered?'房主没有回应。请房主切回游戏页面再试，或检查房间码':'连不上房主，两边的网络不允许直连，换个 WiFi 再试');},this.isHost?30000:60000);
    if(!this.isHost)this.sl=setTimeout(()=>{if(!this.readyState&&this.online&&!this.answered)this.onslow();},6000);}
  found(){this.online=true;if(this.isHost){if(!this.relay)this.begin();}else this.dial();}
  begin(){const r=this.relay=new Relay(),self={send:m=>queueMicrotask(()=>this.readyState===1&&this.onmessage(m))};this.readyState=1;this.toHost=m=>r.handle(self,m);this.onopen();}
  async dial(){if(this.link||this.readyState)return;const l=this.link=new Link({open:()=>{this.readyState=1;clearInterval(this.rt);this.sg.close();this.toHost=m=>l.send(m);this.onopen();},msg:m=>this.onmessage(m),close:()=>this.end(this.readyState?'和房主的连接断开了':'连不上房主，两边的网络不允许直连，换个 WiFi 再试')});
    const sdp=await l.offer(),say=()=>this.readyState||this.answered||this.sg.send('host',{type:'offer',src:this.me,sdp});say();this.rt=setInterval(say,3000);}
  async heard(m){try{
    if(!this.isHost){if(m.type==='answer'&&this.link&&!this.answered){this.answered=true;await this.link.pc.setRemoteDescription(m.sdp);}return;}
    if(m.type!=='offer'||typeof m.src!=='string'||m.src.length!==CODELEN*2||!this.relay)return;const old=this.links.get(m.src);
    if(old){if(old.sdp)this.sg.send(m.src,{type:'answer',sdp:old.sdp});return;}if(this.links.size>=16)return;
    const r=this.relay,p={send:x=>l.send(x),get rtt(){return l.rtt;}},l=new Link({open(){},msg:x=>r.handle(p,x),close:()=>{this.links.delete(m.src);r.drop(p);}});this.links.set(m.src,l);
    try{l.sdp=await l.answer(m.sdp);}catch(e){l.close();return;}this.sg.send(m.src,{type:'answer',sdp:l.sdp});
  }catch(e){}}
  send(m){if(this.readyState===1)this.toHost(m);}
  end(why){if(this.readyState===3)return;this.readyState=3;clearTimeout(this.to);clearTimeout(this.sl);clearInterval(this.rt);this.sg.close();for(const l of[...this.links.values()])l.close();if(this.link)this.link.close();this.onclose(why);}
  close(){this.end('');}
}
