/* ===== 8. 界面 ===== */
const HINT={chase:'吃颜料，给世界上色',top:'世界压平成地图',side:TOUCH?'点「跳」，空中再点跳更高':'空格跳，空中再按跳更高'};
const NF=new Intl.NumberFormat('en-US');
const G_=()=>window.__linea.G;
// 整张地图: 一条手绘环线, 八段 = 八张地图。路过才上色, 颜色深浅 = 那一段你涂得多满
const ROUTE='M92 176C52 176 22 158 24 128S62 98 62 72 34 34 74 22 142 44 176 34 232 6 272 22 306 72 276 92 226 98 232 126 262 176 214 180 150 160 92 176Z',SEGC=['#2f9fd8','#e8654a','#e3a01f','#2f9e76','#c22c3e','#8a3fe0','#5d6fc4','#2f7fe0'];
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const Route={make(el,big){const n='http://www.w3.org/2000/svg',s=document.createElementNS(n,'svg');s.setAttribute('viewBox',big?'-34 -14 372 226':'10 4 296 188');const P=(a,t='path')=>{const e=document.createElementNS(n,t);for(const k in a)e.setAttribute(k,a[k]);s.append(e);return e;};
    const w=big?15:20;P({d:ROUTE,class:'rb','stroke-width':w+(big?6:9)});const base=P({d:ROUTE,class:'rp','stroke-width':w});const seg=[...Array(NCH)].map((_,i)=>P({d:ROUTE,class:'rs','stroke-width':w,pathLength:NCH*100,'stroke-dasharray':'0 9999','stroke-dashoffset':-i*100}));
    el.replaceChildren(s);const len=base.getTotalLength(),at=f=>base.getPointAtLength(((f%1)+1)%1*len);const a=at(0),b=at(.004);const fl=P({class:'rf',d:`M${a.x} ${a.y-w*.8}V${a.y+w*.8}`,'stroke-width':big?7:9});
    const lab=big?seg.map((_,i)=>{const p=at((i+.5)/NCH),cx=152,cy=100,d=Math.hypot(p.x-cx,p.y-cy)||1,t=P({x:p.x,y:p.y+4.5,class:'rl','text-anchor':'middle'},'text');return t;}):[];const dot=P({r:big?9:13,class:'rd'},'circle');return{seg,lab,dot,at,s};},
  // f = 本圈进度 (0..NCH); own = 每段涂色平均值
  draw(R,g,f,hide){const i=Math.floor(f);R.seg.forEach((e,k)=>{const q=g.seg[k],L=k<i?100:k===i?(f-i)*100:0,p=q&&q.n?Math.round(28+72*sat(q.s/q.n*1.25)):28,c=SEGC[g.W.sid(k)],v=L.toFixed(0)+'|'+p+c;if(e._v!==v){e._v=v;e.setAttribute('stroke-dasharray',L.toFixed(1)+' 9999');e.style.stroke=L?`color-mix(in srgb,${c} ${p}%,#cfc8b8)`:'none';}});
    R.lab.forEach((t,k)=>{t.textContent=CH[g.W.sid(k)].name;t.classList.toggle('no',k>=f);});const p=R.at(f/NCH);R.dot.setAttribute('cx',p.x.toFixed(1));R.dot.setAttribute('cy',p.y.toFixed(1));R.dot.style.display=hide?'none':'';}};
// 评级标准: 总分 = 跑完 2.0 + 平均上色 x 2.2 + 擦身 (45 次封顶) 1.0 - 每次撞车 0.12
const GRADE=[['神作',3.4],['杰作',2.7],['佳作',1.6],['习作',.8],['草稿',-1e9]];
const UI={last:{},set(id,v){if(this.last[id]!==v){this.last[id]=v;$(id).textContent=v;}},
  bar(el,p){const v=p.toFixed(2);if(el._p!==v){el._p=v;el.style.setProperty('--p',v);}},
  init(){this.mini=Route.make($('mini'));this.full=Route.make($('route'),1);},
  pop(t,c){const e=document.createElement('span');e.className='o '+c;e.textContent=t;$('pop').replaceChildren(e);setTimeout(()=>e.remove(),950);},
  big(t){$('big').innerHTML='';const e=document.createElement('span');e.className='o';e.textContent=t;$('big').append(e);},
  card(i){const g=G_(),k=g?g.chapter%NCH:0;const c=$('card'),q=CH[i],p=c.querySelectorAll('p');c.querySelector('h2').textContent=q.name;p[0].textContent=q.en;p[1].textContent=(g&&!g.mp?(k===NCH-1?'最后一张！':`第 ${k+1} / ${NCH} 张　`):'')+HINT[q.mode];c.classList.remove('go');void c.offsetWidth;c.classList.add('go');},
  frame(g,cc){const r=document.documentElement.style,k=cc.key;if(this.last.th!==k){this.last.th=k;r.setProperty('--ink',cc.pencil);r.setProperty('--paper',cc.paper);}
    if(g.demo)return;const now=performance.now();if(now-(this.at||0)<48)return;this.at=now;const P=g.P,c=g.chapter,G=g.W.gates;this.set('cn',CH[g.sid].name);const seg=c%NCH;Route.draw(this.mini,g,g.phase==='over'&&g.why==='画完了'?NCH:seg+sat((P.s-G[c])/(G[c+1]-G[c])));this.set('lapn',g.mp?`第 ${Math.min(c+1,g.mp.len)} / ${g.mp.len} 张`:`第 ${g.phase==='over'&&g.why==='画完了'?g.lap:Math.floor(c/NCH)+1} 圈　${g.phase==='over'&&g.why==='画完了'?NCH:seg+1}/${NCH}`);
    $('hud').classList.toggle('mp',!!g.mp);this.set('clock',g.mp?Math.max(0,g.raceT||0).toFixed(1):Math.ceil(g.clock));$('clock').classList.toggle('low',!g.mp&&g.clock<10);const pk=PACKS[g.pack],on=g.shield||g.magnet||g.rocket||g.slowmo||g.smash;this.set('skn',pk.e+(on>0?' '+Math.ceil(on)+'s':''));this.bar($('sk'),on>0?1:g.charge);if(TOUCH){this.bar($('te'),on>0?1:g.charge);$('te').classList.toggle('has',g.charge>=1);$('tj').classList.toggle('has',P.hop<=0&&P.y<=0);this.bar($('tb'),P.nitro);}$('sk').classList.toggle('has',g.charge>=1);$('hop').classList.toggle('has',P.hop<=0&&P.y<=0);this.set('score',NF.format(Math.round(g.score)));this.set('kmh',Math.round(P.v*3.6));this.set('gear',(g.gear||1)+' 挡');
    const m=$('mul');m.style.visibility=g.mult>1?'visible':'hidden';m.lastChild.textContent='×'+g.mult.toFixed(g.mult%1?2:0);m.firstChild.style.width=(g.combo?sat(g.comboT/4.2)*90:0)+'px';
    const h=$('bh');this.bar(h,P.hp/100);h.style.setProperty('--c',P.hp<35?'#e0262f':'#2f9e76');this.bar($('bn'),P.nitro);$('bn').classList.toggle('hot',P.boost>0);
    $('kr').setAttribute('width',(440*g.color).toFixed(1));this.set('btxt',g.full?'全彩 ×2':'上色');},
  show(id){for(const k of['title','pause','res','lobby','mpres','bag','ach','garage'])$(k).classList.toggle('on',k===id);const play=!id;$('hud').classList.toggle('on',play||id==='pause');$('btnP').classList.toggle('on',play);$('touch').classList.toggle('on',play);
    if(id){const b={title:'play',pause:'resume',res:'r1',lobby:Net.ws?'lbGo':'lbIn',mpres:'mpBack',bag:'bagX',garage:'garX',ach:'achX'}[id];$(b).focus({preventScroll:true});}else document.activeElement&&document.activeElement.blur();},
  // 标题按钮上的进度, 地图缩略图上的印章
  prog(){$('bCar').textContent='车库：'+G_().my.name;$('bAch').textContent=`成就 ${Prog.done.size}/${ACH.length}`;$('lapT').textContent=Prog.s.fin?`已跑完 ${Prog.s.fin} 圈`:'';$('bBag').textContent='技能包：'+PACKS[Prog.pack].name;[...$('maps').children].forEach((e,i)=>{const b=Prog.book[ORDER[i]]||{};e.dataset.s=b.full?'全彩':b.done?'到过':'';});},
  garage(){const g=G_();$('garRows').replaceChildren(...GARAGE.map((c,i)=>{const b=document.createElement('button');b.className='gr';b.setAttribute('aria-pressed',g.my===c);const T=(t,x,p=b)=>{const e=document.createElement(t);e.textContent=x;p.append(e);return e;};T('b',c.name);T('span',c.tip);const w=document.createElement('div');b.append(w);[['极速',(c.v-.86)/.24],['加速',(c.a-.8)/.42],['操控',(c.h-.78)/.44],['耐撞',(1.5-c.d)/1]].forEach(([n,v])=>{T('i',n,w);const m=document.createElement('u');m.style.setProperty('--p',clamp(v,.1,1));w.append(m);});
      b.onclick=()=>{g.my=c;store.set('car',i);Snd.fx('ui');UI.garage();UI.prog();};return b;}));
    $('garCol').replaceChildren(...CARMAT.map((k,i)=>{const b=document.createElement('button');b.style.background=BASEPAL[k].split('*')[0];b.setAttribute('aria-label','车色 '+(i+1));b.setAttribute('aria-pressed',g.myMat===M[k]);b.onclick=()=>{g.myMat=M[k];store.set('col',i);UI.garage();};return b;}));},
  bag(){const B=$('bagRows');B.replaceChildren(...Object.entries(PACKS).map(([k,p])=>{const h=Prog.has(k),b=document.createElement('button');b.className='pk';b.disabled=!h;b.setAttribute('aria-pressed',Prog.pack===k);b.style.setProperty('--c',p.c);const T=(t,x)=>{const e=document.createElement(t);e.textContent=x;b.append(e);return e;};T('b',p.name);T('span','E　'+p.e+'：'+p.act);T('span','被动　'+p.pas);if(!h){const a=Prog.need(k);T('em',`未解锁：${a[2]}（${Math.min(a[4],Math.floor(Prog.s[a[3]]))}/${a[4]}）`);}b.onclick=()=>{Prog.pack=k;Prog.save();Snd.fx('ui');UI.bag();UI.prog();};return b;}));},
  ach(){$('achN').textContent=`${Prog.done.size} / ${ACH.length}`;const bl=DIFF.map((d,i)=>[d.name,store.get('lap'+i,0)]).filter(q=>q[1]);$('achLap').textContent=`整张地图跑完 ${Prog.s.fin} 圈`+(bl.length?'，最快一圈：'+bl.map(q=>q[0]+' '+mmss(q[1])).join('，'):'');$('book').replaceChildren(...ORDER.map(q=>{const b=Prog.book[q]||{},c=CH[q],e=document.createElement('div');e.style.background=b.full?`linear-gradient(${c.top},${c.bot} 62%,${c.pal.ROAD||'#5d6470'} 62%)`:'var(--paper)';e.className=b.full?'full':b.done?'done':'';const s=document.createElement('span');s.textContent=c.name;const i=document.createElement('i');i.textContent=b.full?'全彩':b.done?'到过，还没涂满':'还是线稿';e.append(s,i);return e;}));
    $('achRows').replaceChildren(...ACH.map(a=>{const d=Prog.done.has(a[0]),v=Math.min(a[4],Math.floor(Prog.s[a[3]])),e=document.createElement('div');e.className='ac'+(d?' d':'');e.style.setProperty('--p',v/a[4]);const T=(t,x)=>{const q=document.createElement(t);q.textContent=x;e.append(q);};T('b',a[1]);T('span',a[2]);T('em',d?'完成':`${v}/${a[4]}`);if(a[5])T('i','奖励 '+PACKS[a[5]].name);return e;}));},
  result(g){const win=g.why==='画完了',S=Math.round(g.score),col=g.colSum/Math.max(1,g.colN),bk='best'+g.dif,old=store.get(bk,0),best=S>old;if(best)store.set(bk,S);
    const lk='lap'+g.dif,ob=store.get(lk,0),nb=win&&(!ob||g.lapTime<ob);if(nb)store.set(lk,g.lapTime);const c=g.chapter,GT=g.W.gates,f=win?NCH:c%NCH+sat((g.P.s-GT[c])/(GT[c+1]-GT[c]));Route.draw(this.full,g,f,win);
    $('why').textContent=win?`第 ${g.lap} 圈 跑完了`:g.why;$('lapI').textContent=win?`这圈 ${mmss(g.lapTime)}${nb?'，最快纪录！':`，最快 ${mmss(ob)}`}　累计 ${Prog.s.fin} 圈`:`第 ${Math.floor(c/NCH)+1} 圈，跑到第 ${c%NCH+1} / ${NCH} 张，还差 ${Math.ceil((NCH-f)/NCH*100)}% 就画完整张地图`;$('total').textContent=NF.format(S);$('bestl').textContent=best?DIFF[g.dif].name+'新纪录':DIFF[g.dif].name+'最佳 '+NF.format(old);
    const pt=[win?2:0,col*2.2,Math.min(1,g.stat.near/45),g.stat.crash*.12],q=pt[0]+pt[1]+pt[2]-pt[3],gi=GRADE.findIndex(r=>q>r[1]);$('grade').textContent=GRADE[gi][0];$('gsum').textContent=`评分 ${q.toFixed(2)} = 跑完 ${pt[0]} + 上色 ${pt[1].toFixed(2)} + 擦身 ${pt[2].toFixed(2)} − 撞车 ${pt[3].toFixed(2)}`+(gi?`，${GRADE[gi-1][0]}要超过 ${GRADE[gi-1][1]}`:'');$('gtip').textContent=gi?(!win?'跑完全程，评级会高很多':col<.6?'多吃颜料，让世界保持更满的颜色':g.stat.crash>3?'少撞车，每撞一次都会扣评级':'多擦身超车，再往上一级'):'满分画作，没有什么可以教你的了';
    const mm=mmss;
    $('rows').innerHTML=[['里程',((g.P.s-START)/1000).toFixed(2)+' km'],['用时',mm(g.elapsed)],['最高时速',Math.round(g.stat.top*3.6)+' km/h'],['平均上色',Math.round(col*100)+'%'],['颜料',g.stat.drops],['擦身',g.stat.near],['踩车',g.stat.stomp],['撞车',g.stat.crash]].map(r=>`<span>${r[0]}</span><b>${r[1]}</b>`).join('');
    $('r2').style.display=win?'':'none';$('r2').textContent=`继续第 ${g.lap+1} 圈`;$('r2').classList.toggle('go',win);$('r1').classList.toggle('go',!win);Prog.save();$('newAch').textContent=g.gotN&&Prog.done.size>g.gotN?`这局完成 ${Prog.done.size-g.gotN} 个成就`:'';this.show('res');if(win)$('r2').focus({preventScroll:true});Snd.mute();}};

/* ===== 9. 启动 ===== */
(function main(){
  let R,G;try{R=new Renderer($('c'));G=new Game(R);}catch(e){document.body.innerHTML='<div class="scr on"><div class="sheet"><h1>打不开</h1><p style="line-height:1.7">这个浏览器没有启用 WebGL2。请用新版 Chrome 或 Edge，并在设置里打开硬件加速。</p></div></div>';console.error(e);return;}
  window.__linea={G};let slow=0,n=0,fps=60;UI.init();const pickMap=i=>{G.W.base=i;[...$('maps').children].forEach((e,k)=>e.setAttribute('aria-pressed',k===i));};ORDER.forEach((q,i)=>{const b=document.createElement('button'),c=CH[q];b.style.background=`linear-gradient(${c.top},${c.bot} 62%,${(c.pal.ROAD||'#5d6470')} 62%)`;b.innerHTML=`<span class="o">${c.name}</span>`;b.onclick=()=>{pickMap(i);G.reset(true);Snd.fx('ui');};$('maps').append(b);});pickMap(0);const pickDif=i=>{G.wantDif=i;store.set('dif',i);[...$('difs').children].forEach((e,k)=>e.setAttribute('aria-pressed',k===i));};DIFF.forEach((d,i)=>{const b=document.createElement('button');b.textContent=d.name;b.onclick=()=>{pickDif(i);Snd.fx('ui');};$('difs').append(b);$('lbDif').add(new Option(d.name,i));});pickDif(G.wantDif);Snd.vol=store.get('vol',Snd.vol);$('vm').value=Snd.vol.music;$('vs').value=Snd.vol.sfx;let muted=false;
  const audio=()=>{try{Snd.init();Snd.pause(false);}catch(e){console.warn(e);}};       // 音频失败绝不挡开局
  const start=()=>{if(G.mp)return;audio();sndUI();G.reset(false);G.gotN=Prog.done.size;G.phase='count';G.cd=3.001;G.shown=false;G.paused=false;Snd.playing=true;Snd.step=0;UI.show(null);UI.big(3);Snd.fx('count');};
  const pause=p=>{if(p===G.paused||G.demo||G.shown)return;if(p)$('fpsT').textContent=`刚才约 ${Math.round(fps)} 帧/秒，画质「${['极速','流畅','清晰','华丽'][R.tier+1]}」，显卡 ${(/(NVIDIA[^(,/]*|Intel[^,/]*?Graphics|AMD[^(,/]*|Adreno[^,)]*|Mali[^,)]*|Apple[^,)]*)/i.exec(R.gpu)||[R.gpu.slice(0,40)||'未知'])[0].replace(/\(R\)|\(TM\)/g,'').trim()}`;G.paused=p;if(!G.mp)Snd.pause(p);UI.show(p?'pause':null);G.key={};G.press={};};
  const home=()=>{if(G.mp){Net.send({t:'quit'});Net.racing=false;Net.clearTags();}G.paused=false;audio();Snd.playing=true;Snd.mute();G.phase='title';G.shown=false;G.reset(true);UI.show('title');UI.prog();};
  const full=()=>{if(!TOUCH||document.fullscreenElement)return;const e=document.documentElement;e.requestFullscreen&&e.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{});};
  $('play').onclick=$('again').onclick=$('r1').onclick=()=>{full();start();};$('resume').onclick=()=>pause(false);$('btnP').onclick=()=>pause(true);$('home').onclick=$('r3').onclick=home;
  $('bBag').onclick=()=>{UI.bag();UI.show('bag');};$('bAch').onclick=()=>{UI.ach();UI.show('ach');};$('bagX').onclick=$('achX').onclick=()=>UI.show('title');$('bCar').onclick=()=>{G.show=1;UI.garage();UI.show('garage');};$('garX').onclick=()=>{G.show=0;UI.show('title');};
  const Q=$('vq');Q.value=store.get('q','auto');Q.onchange=()=>{store.set('q',Q.value);applyQ();};const applyQ=()=>{const v=Q.value;R.auto=v==='auto';const m=store.get('aq',null),ok=R.auto&&m&&m.g===R.gpu&&Date.now()-m.at<432e5;R.setTier(ok?m.t:R.auto?(R.weak?0:2):+v);if(ok)R.scale=m.s;slow=n=0;};$('gpuTip').hidden=!R.weak;$('gpuTip').textContent=R.soft?'浏览器没开硬件加速，会很卡。请到浏览器设置里打开「使用图形加速」。':'浏览器正在用集成显卡。想要最高画质：Windows 设置 → 系统 → 屏幕 → 显示卡，把浏览器设成「高性能」，再重开。';
  // 联机大厅
  Net.G=G;const lobby=()=>{UI.show('lobby');Net.ui();$('lbOff').hidden=Net.on;$('lbJoin').hidden=!Net.on||!!Net.ws;};$('friends').onclick=lobby;$('lbX').onclick=()=>{if(Net.ws){const w=Net.ws;Net.ws=null;w.close();Net.list=[];}home();};
  ORDER.forEach((q,i)=>$('lbMap').add(new Option(CH[q].name,i)));$('lbName').value=store.get('name','');
  $('lbIn').onclick=()=>{store.set('name',$('lbName').value);Net.connect($('lbName').value,store.get('col',0),store.get('car',0));};const opt=()=>Net.send({t:'opt',map:+$('lbMap').value,len:+$('lbLen').value,diff:+$('lbDif').value});$('lbMap').onchange=$('lbLen').onchange=$('lbDif').onchange=opt;$('lbGo').onclick=()=>Net.send({t:'go'});
  Net.begin=m=>{audio();const me=Net.me();G.W.base=m.map;G.paused=false;G.reset(false,{seed:m.seed,len:m.len,diff:m.diff,t0:performance.now()+3000});const i=Net.list.findIndex(q=>q.id===Net.id);G.P.x=LANES[i%4];G.camX=G.P.x;G.P.s=START-(i>>2)*8;G.phase='count';G.cd=3.001;G.shown=false;Snd.playing=true;Snd.step=0;UI.show(null);UI.big(3);Snd.fx('count');Net.rank();};
  const back=()=>{Net.racing=false;Net.clearTags();G.shown=false;G.phase='title';G.reset(true);lobby();};$('mpBack').onclick=back;if(Net.on&&location.search.includes('mp'))lobby();
  $('r2').onclick=()=>{UI.show(null);G.continueLap();};
  const vol=()=>{Snd.vol={music:muted?0:+$('vm').value,sfx:muted?0:+$('vs').value};Snd.setVol();if(!muted)store.set('vol',Snd.vol);sndUI();};
  const sndUI=()=>{const on=Snd.ac&&Snd.ac.state!=='closed'&&!muted&&Snd.vol.music+Snd.vol.sfx>0;$('btnS').textContent=on?'声音 开':'声音 关';$('btnS').setAttribute('aria-pressed',!!on);};
  const wake=()=>{if(!Snd.ac){audio();Snd.playing=true;sndUI();}else if(Snd.ac.state==='suspended'&&!Snd.held)Snd.ac.resume();};addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);
  $('btnS').onclick=()=>{const was=$('btnS').dataset.i;$('btnS').dataset.i=1;if(!was&&!muted){sndUI();return;}muted=!muted;if(!muted&&+$('vm').value+ +$('vs').value===0){$('vm').value=.8;$('vs').value=.9;}vol();$('btnS').blur();};$('vm').oninput=$('vs').oninput=()=>{muted=false;vol();};
  const GAME=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];
  addEventListener('keydown',e=>{const run=!G.demo&&!G.paused&&!G.shown;if(run&&GAME.includes(e.code))e.preventDefault();if(e.repeat)return;
    if(e.code==='KeyP'||e.code==='Escape'){pause(!G.paused);return;}if(e.code==='KeyM'){muted=!muted;vol();return;}if(G.demo&&$('title').classList.contains('on')&&(e.code==='Enter'||e.code==='Space')&&!(document.activeElement&&document.activeElement.tagName==='BUTTON')){e.preventDefault();start();return;}if(e.code==='KeyR'&&(run||G.shown)&&!G.mp){start();return;}
    if(e.target.tagName==='INPUT')return;if(run){G.key[e.code]=true;G.press[e.code]=true;}});
  addEventListener('keyup',e=>{G.key[e.code]=false;});addEventListener('blur',()=>{G.key={};if(!G.demo&&!G.mp)pause(true);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.demo)Snd.pause(true);else if(!G.mp)pause(true);}});
  // 触屏: 左手 ◀ ▶ (左半屏空白处也算), 右手 跳/氮气/技能
  const T=new Map(),sync=()=>{G.key.tL=[...T.values()].some(v=>v==='L');G.key.tR=[...T.values()].some(v=>v==='R');};
  $('c').addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;const f=e.clientX/innerWidth;if(f<.5&&G.mode!=='side')T.set(e.pointerId,f<.25?'L':'R');else G.press.tJ=true;sync();});
  for(const[id,v]of[['tl','L'],['tr','R']])$(id).addEventListener('pointerdown',e=>{T.set(e.pointerId,v);sync();});
  // 手指从一个方向键滑到另一个, 不用抬手
  addEventListener('pointermove',e=>{const v=T.get(e.pointerId);if(!v)return;const b=$('tr').getBoundingClientRect();if(e.clientY<b.top-60)return;const n=e.clientX<b.left?'L':'R';if(n!==v){T.set(e.pointerId,n);sync();}});
  for(const k of['pointerup','pointercancel'])addEventListener(k,e=>{T.delete(e.pointerId);sync();G.key.tB=false;});
  $('tb').addEventListener('pointerdown',()=>G.key.tB=true);$('tj').addEventListener('pointerdown',()=>G.press.tU=true);$('te').addEventListener('pointerdown',()=>G.press.tE=true);addEventListener('contextmenu',e=>e.preventDefault());
  // 主循环 + 自动画质: 连续掉帧就降内部分辨率
  let last=performance.now(),sm=1/60,debt=0;applyQ();
  const step=now=>{const raw=(now-last)/1000;last=now;// 浏览器给的帧间隔有抖动, 直接用会让画面微微一顿一顿; 平滑后把差额慢慢还上
    let dt;if(raw>.1||raw<=0){dt=Math.min(Math.max(raw,.001),1/20);debt=0;}else{sm+=(raw-sm)*.12;debt+=raw-sm;const pay=clamp(debt*.08,-.0015,.0015);debt-=pay;dt=Math.min(sm+pay,1/20);}
    if(!G.paused||G.mp){if(G.paused){G.key={};G.press={};}Net.tick(dt,now);for(let r=G.mp?Math.min(raw,.25):dt;r>1e-5;r-=1/60)G.update(Math.min(r,1/60));G.render(dt);
      Prog.tick(now);
      // 自动画质: 每 40 帧看一次, 多数帧不到 57 帧/秒才降档 (偶尔顿一下不算), 降到底再降分辨率
      if(raw<.5)fps+=(1/Math.max(raw,.004)-fps)*.03;if(raw<.5&&R.auto){if(raw>1/57)slow++;if(++n>=40){if(slow>24){if(R.tier>-1)R.setTier(R.tier-1);else if(R.scale>.72)R.scale*=.84;store.set('aq',{t:R.tier,s:R.scale,g:R.gpu,at:Date.now()});}slow=n=0;}}}};
  G.warm=1;G.render(.016);G.camYaw=null;                       // 预热: 所有模型先画一遍, 开局就不会顿
  const loop=now=>{requestAnimationFrame(loop);if(!window.__hold)step(now);};requestAnimationFrame(loop);
  window.__linea={Net,G,R,Snd,UI,start,step};UI.prog();
})();
