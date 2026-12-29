/* ===== 6. 声音: 全部实时合成 =====
   配器跟画面联动: 线稿时只有拨弦和铺底, 颜色越满, 贝斯/鼓/主旋律依次加入。 */
// 每首歌分 A / B / C 三段旋律和两套和弦, form 是演奏顺序 (每个字母 4 小节, - 是间奏, 主奏休息)。
// 每首各有自己的节奏组 (kit) 和伴奏织体 (arp), 所以听起来不是同一首歌换旋律。
const SONG=[ // 下标 = 场景样式
 // bs / bb: 低音走向 (A 段 / B、C 段)。和弦用平滑连接的九和弦排列, 低音单独走
 // 海岸: 热带浩室 (tropical house)。四踩底鼓、沙锤和康加, 电钢琴切分和弦随底鼓起伏, 马林巴弹一句短而重复的 hook
 {r:60,bpm:112,sw:.08,g:1.35,kit:'tropic',arp:'keys',w:'marimba',sc:[0,2,4,7,9],form:'AAB-AACB',ch:[[-3,0,4,7],[-3,0,4,7],[-1,2,4,7],[-3,-1,2,7]],bs:[-3,-7,0,-5],cb:[[-3,0,4,7],[-3,-1,2,7],[-1,2,4,7],[-3,0,4,7]],bb:[-7,-5,-8,-3],
  mel:'7..7..8...7.6...5..5..6...5.....7..7..8...9.8...6..6..8.........',b:'9.....8.....7...8.....7.....6...7.....6.....7...8...............',c:'5..7..8..7..5...6..7..8..7..6...7..8..9..8..7...5..7..8.........'},
 {r:62,bpm:118,sw:.05,w:'drum',ch:[[0,4,7,14]],sc:[0,2,4,7,9],mel:'.'},   // 新山老街: 二十四节令鼓, 只有鼓、镲、锣
 // 地图: UK garage 两步舞曲 (2-step)。底鼓跳着走, 踩镲带摇摆, 爵士味的电钢琴和弦加圆润的低音
 {r:60,bpm:130,sw:.2,g:1.45,kit:'garage',arp:'step',w:'bell',sc:[0,2,4,7,9],form:'AAB-ACAB',ch:[[5,9,12,16],[5,9,11,16],[4,7,11,14],[0,4,7,11]],bs:[2,-5,0,-3],cb:[[5,9,12,16],[4,7,11,14],[5,9,12,16],[5,9,11,14]],bb:[5,4,2,-5],
  mel:'9..8..7.....6.7.8......7.6......7..8..9.....8.7.5...............',b:'7.7...7.9...8...7.......6.......6.6...6.8...7...6...............',c:'9.....8...7.....7.....8.........9.....a...9.....8...............'},
 // 茶山: 三拍子竹笛和竖琴
 {r:64,bpm:104,sw:0,bar:12,kit:'waltz',arp:'harp',w:'flute',sc:[0,2,4,7,9],form:'AAB-ACB',ch:[[0,4,7,14],[5,9,12,16],[9,12,16,19],[7,11,14,16]],cb:[[9,12,16,19],[4,7,11,14],[5,9,12,16],[7,11,14,17]],
  mel:'9.......a...9...7.......6...7...9...a...9...........',b:'c.......b...a.......9...a...9...7...6...7...........',c:'5...7...9...a.......9...7...9...7...6...5...........'},
 // 皮影: 传统民歌《茉莉花》, 编磬主奏, 颜色够满时二胡加入齐奏
 {r:55,bpm:122,sw:.06,on:1,duo:1,kit:'silk',arp:'gu',ch:[[0,4,7,14],[0,4,7,14],[9,12,16,19],[0,4,7,14],[0,4,7,14],[5,9,12,16],[0,4,7,14],[0,4,7,14],[7,11,14,17],[0,4,7,14],[7,11,14,17],[9,12,16,19],[7,11,14,17],[0,4,7,14],[5,9,12,16],[7,11,14,17]],sc:[0,2,4,7,9],w:'gong',mel:'7...7.8.9.a.a.9.8...8.9.8.......7...7.8.9.a.a.9.8...8.9.8.......8...8...8...7.8.9...9...8.......7...6.7.8...7.6.5...5.6.5.......7.6.5.7.6.....7.8...9.a.8.......6...7.8.6.7.5.4.3.......4...5...6.....7.5.6.5.4.3...............3.4.5.6.7.8.9.a.8...8...8.......'},
 // 霓虹: 科技舞曲。四踩底鼓, 滚动的酸性低音, 门限切碎的和弦, 每 16 小节抽空再推上来
 {r:57,bpm:132,sw:0,g:1.65,kit:'techno',arp:'gate',w:'saw',sc:[0,3,5,7,10],form:'-A-BA-CB',ch:[[0,3,7,10],[0,3,7,14],[8,12,15,19],[10,14,17,20]],cb:[[5,8,12,15],[8,12,15,19],[3,7,10,14],[7,10,14,17]],
  mel:'7..7..9.a.9.7...7..7..a.9.7.6...5..5..7.9.a.c...a..9..7.9.......',b:'a...c...e...c.a.9...a...c.......a...c...e...f.e.c.a.9...7.......',c:'7.7.7.7.9.9.9.9.a.a.a.a.9.9.7.7.5.5.5.5.7.7.7.7.9.9.a.a.c.......'},
 // 长堤: 黄昏公路, 半拍鼓和长音合成器
 {r:59,bpm:108,sw:0,g:1.75,kit:'half',arp:'pulse',w:'soft',sc:[0,2,4,7,9],form:'AB-ACBA',ch:[[0,4,7,11],[4,7,11,14],[5,9,12,16],[7,11,14,17]],cb:[[9,12,16,19],[5,9,12,16],[0,4,7,14],[7,11,14,17]],
  mel:'5...7...9..a..9.7.......6...7...9...a...c..b..9.a.......9.7.....',b:'c.......b...a...9.......7...9...a.......9...7...9...............',c:'7..9..a.......9.7..9..c.......a.9..7..6.......7.9...............'},
 // 海峡: 马来 joget 的二对三节拍, 手风琴和小提琴腔
 {r:65,bpm:116,sw:0,g:1.9,kit:'joget',arp:'accord',w:'reed',sc:[0,2,4,7,9],form:'AABBC-A',ch:[[0,4,7,14],[7,11,14,17],[5,9,12,16],[7,11,14,17]],cb:[[5,9,12,16],[0,4,7,12],[2,5,9,12],[7,11,14,17]],
  mel:'7.9.a.c.a...9...7.9.a.9.7...6...6.7.9.a.9...7...6.7.9.7.5.......',b:'c.c.d.c.a...9...a.a.c.a.9...7...9.9.a.9.7...6...7.6.4.6.7.......',c:'a...7.9.a.......9...6.7.9.......7...4.6.7...9...a.9.7.6.7.......'}];
// 节令鼓鼓谱 (八小节一轮): D 齐奏鼓心 / d 轻击鼓心 / T 齐奏鼓边 / t 轻击鼓边; 第八小节由弱到强滚奏
const DRUM=['D..d..D.d.D.tttt','D..d..D.d.D.TtTt','D.ddD.ddD.D.tttt','DdddDdddtttttttt','T.tTt.T.D..D..D.','T.tTt.T.D.ddD.D.','D...T...D.D.T.T.','dddddddddddddddd'];
const Snd={ac:null,vol:{music:.5,sfx:.9},chap:0,lvl:0,step:0,next:0,playing:false,
  init(){if(this.ac)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const a=this.ac=new A();
    const cp=a.createDynamicsCompressor();cp.threshold.value=-9;cp.ratio.value=9;cp.attack.value=.003;cp.release.value=.16;const og=this.out=a.createGain();og.gain.value=.85;const lim=a.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=i/1024-1,q=Math.abs(x);cv[i]=Math.sign(x)*(q<.6?q:.6+.34*Math.tanh((q-.6)/.34));}lim.curve=cv;cp.connect(og).connect(lim).connect(a.destination);this.out=lim;const G=(v,d)=>{const g=a.createGain();g.gain.value=v;g.connect(d);return g;};
    this.master=G(1.35,cp);this.music=G(0,this.master);this.sfx=G(0,this.master);this.duck=G(1,this.music);
    const len=a.sampleRate*1.9,ir=a.createBuffer(2,len,a.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.8);}
    const rv=a.createConvolver();rv.buffer=ir;this.rev=G(.55,rv);rv.connect(this.duck);
    const dl=a.createDelay(1),fb=G(.32,dl);dl.delayTime.value=60/120*.75;dl.connect(fb);const dg=G(.35,this.duck);dl.connect(dg);this.del=dl;
    const nb=this.nb=a.createBuffer(1,a.sampleRate,a.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    this.drums();
    // 引擎: 两个失谐锯齿 + 次低音, 过低通
    const eg=this.eg=G(0,this.sfx),f=this.ef=a.createBiquadFilter();f.type='lowpass';f.frequency.value=300;f.Q.value=2;f.connect(eg);
    this.eo=[['sawtooth',1,.5],['sawtooth',1.006,.4],['square',.5,.35],['triangle',2,.25]].map(([t,m,v])=>{const o=a.createOscillator();o.type=t;o.connect(G(v,f));o.start();return[o,m];});
    const loop=(type,fr,q)=>{const s=a.createBufferSource();s.buffer=nb;s.loop=true;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=fr;fl.Q.value=q;const g=G(0,this.sfx);s.connect(fl).connect(g);s.start();return{f:fl,g};};
    this.wind=loop('bandpass',700,.5);this.sk=loop('bandpass',1900,5);this.nz=loop('bandpass',900,.8);
    this.setVol();this.next=a.currentTime+.1;setInterval(()=>this.tick(),30);},
  get mg(){return this.vol.music*.5*(this.cur&&this.cur.g||1);},   // 各首歌响度补平
  setVol(){if(!this.ac)return;const t=this.ac.currentTime;this.music.gain.setTargetAtTime(this.mg,t,.04);this.sfx.gain.setTargetAtTime(this.vol.sfx*1.25,t,.04);},
  // 暂停直接挂起整个音频时钟: 引擎、余音、已排队的音符一起停
  held:false,pause(p){if(!this.ac)return;this.held=p;p?this.ac.suspend():this.ac.resume();},
  f:m=>440*Math.pow(2,(m-69)/12),
  tone(fr,t,d,type,v,out,o={}){const a=this.ac,s=a.createOscillator(),g=a.createGain();s.type=type;s.frequency.setValueAtTime(fr,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.gl||d));if(o.det)s.detune.value=o.det;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.005));g.gain.exponentialRampToValueAtTime(.0001,t+d);let n=s;if(o.lp){const f=a.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(o.lp,t);if(o.lpTo)f.frequency.exponentialRampToValueAtTime(o.lpTo,t+d*.7);f.Q.value=o.q||.7;s.connect(f);n=f;}
    n.connect(g);(Array.isArray(out)?out:[out]).forEach(x=>g.connect(x));s.start(t);s.stop(t+d+.03);},
  noise(t,d,type,fr,q,v,out,to){const a=this.ac,s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=this.nb;s.loop=true;f.type=type;f.frequency.setValueAtTime(fr,t);if(to)f.frequency.exponentialRampToValueAtTime(to,t+d);f.Q.value=q;
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(out);s.start(t,Math.random()*.8);s.stop(t+d+.02);},
  // 狮鼓采样: 用鼓皮的振动模态算出单击, 再叠七个人略微错开的击打, 就是一排鼓齐奏的厚度
  drums(){const a=this.ac,sr=a.sampleRate,one=(modes,len,sl,sd,gl)=>{const n=len*sr|0,o=new Float32Array(n),ph=modes.map(()=>0);let lp=0;for(let i=0;i<n;i++){const t=i/sr,b=1+gl*Math.exp(-t/.028);let v=0;for(let j=0;j<modes.length;j++){const m=modes[j];ph[j]+=TAU*m[0]*b/sr;v+=Math.sin(ph[j])*m[1]*Math.exp(-t/m[2]);}lp+=((Math.random()*2-1)-lp)*.45;o[i]=Math.tanh((v+lp*sl*Math.exp(-t/sd))*1.5)*Math.min(1,(n-i)/400);}return o;};
    const skin=f=>one([[f,.8,.17],[f*1.59,.75,.12],[f*2.14,.65,.1],[f*2.65,.5,.08],[f*3.6,.35,.055]],.6,1.9,.012,.45),rim=f=>one([[f,.6,.03],[f*1.63,.5,.022],[f*2.7,.35,.014]],.16,1.3,.007,.05);
    const row=(src,k,spread)=>{const n=src[0].length+(spread*sr|0)+8,B=a.createBuffer(2,n,sr),l=B.getChannelData(0),r=B.getChannelData(1);for(let q=0;q<k;q++){const s=src[q%src.length],off=q?Math.random()*spread*sr|0:0,rt=q?.93+Math.random()*.14:1,p=k>1?q/(k-1):.5,v=1.15/Math.sqrt(k)*(q?1:1.3),gl=v*Math.cos(p*PI/2),gr=v*Math.sin(p*PI/2);for(let i=0;i*rt<s.length-1&&i+off<n;i++){const x=s[i*rt|0];l[i+off]+=x*gl;r[i+off]+=x*gr;}}return B;};
    const S=[skin(104),skin(110),skin(98)],E=[rim(760),rim(820)];this.dr={d:row(S,1,0),D:row(S,7,.02),t:row(E,1,0),T:row(E,7,.016),B:row([skin(62)],3,.012)};},
  hit(k,t,v,rt=1){const a=this.ac,s=a.createBufferSource(),g=a.createGain();s.buffer=this.dr[k];s.playbackRate.value=rt*(.985+Math.random()*.03);g.gain.value=v*.85;s.connect(g);g.connect(this.music);if(k!=='d'&&k!=='t'){const w=this.rw||(this.rw=(()=>{const q=a.createGain();q.gain.value=.3;q.connect(this.rev);return q;})());g.connect(w);}s.start(t);},
  // 线稿时只有领鼓和几个人, 颜色越满, 上场的鼓手越多
  festive(n,t){const b=n%16,bar=(n>>4)%8,q=DRUM[bar][b],L=this.lvl,roll=bar===7,acc=b%4===0?1:.72,M=this.music;
    if(roll)this.hit(L>.3||b>7?'D':'d',t,(.16+.5*(b/15)**1.5));
    else if(q==='D')this.hit(L>.3||b===0?'D':'d',t,.5+.3*L);else if(q==='d')this.hit('d',t,.3*acc);else if(q==='T')this.hit(L>.3?'T':'t',t,.45+.25*L);else if(q==='t')this.hit(L>.35?'T':'t',t,.4*acc);
    if(!roll&&(b===0||b===8||(L>.4&&(b===6||b===14))))this.hit('B',t,(b?.4:.62)*(.55+.45*L));
    if(L>.25&&!roll&&b%4===2&&q==='.')this.hit('t',t,.3,1.18);
    if(L>.55&&!roll&&(b===4||b===12)){this.noise(t,.2,'highpass',5200,.7,.13,M);this.noise(t,.05,'bandpass',3400,2,.16,M);}
    if(L>.75&&!roll&&b%2===0&&bar>3)this.hit('d',t+.006,.26,1.3);
    if(b===0&&(bar===0||bar===4)){this.noise(t,1.5,'highpass',3600,.6,bar?.12:.22,this.rev);[1,1.48,2.09,2.75].forEach((k,i)=>this.tone(178*k,t,2.2-i*.4,'sine',.13/(1+i*.5),[M,this.rev],{to:172*k,gl:.5}));}},
  get song(){return SONG[this.chap%SONG.length];},
  tick(){const a=this.ac;if(!a||a.state!=='running'||!this.playing)return;const S=this.song;if(S!==this.cur){this.cur=S;this.step=0;this.setVol();this.del.delayTime.setTargetAtTime(60/S.bpm*.75,a.currentTime,.05);}
    if(this.next<a.currentTime-.2)this.next=a.currentTime+.05;while(this.next<a.currentTime+.14){const d=60/S.bpm/4,n=this.step++;this.note(n,this.next+(n%2?d*S.sw:0));this.next+=d;}},
  // 主奏音色: 二胡带滑音和揉弦, 其余用各自的泛音组合
  lead(S,m,t,d){const a=this.ac,D=this.duck,R=this.rev,X3=[D,this.del,R],f=this.f,F=f(m);
    if(S.w==='erhu'||S.w==='flute'){const er=S.w==='erhu',o=a.createOscillator(),bp=a.createBiquadFilter(),g=a.createGain(),v=a.createOscillator(),vg=a.createGain();o.type=er?'sawtooth':'triangle';o.frequency.setValueAtTime(F*(er?.944:.985),t);o.frequency.exponentialRampToValueAtTime(F,t+(er?.07:.04));
      v.frequency.value=er?5.6:4.8;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(F*(er?.011:.006),t+.28);v.connect(vg).connect(o.frequency);bp.type=er?'bandpass':'lowpass';bp.frequency.value=er?1500:3200;bp.Q.value=er?.75:.5;
      const p=er?.42:.3;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+.06);g.gain.setValueAtTime(p,t+d*.6);g.gain.linearRampToValueAtTime(.0001,t+d+.09);o.connect(bp).connect(g);for(const x of[D,this.del,R])g.connect(x);if(!er)this.noise(t,.08,'bandpass',F*2,2,.05,D);for(const q of[o,v]){q.start(t);q.stop(t+d+.12);}return;}
    if(S.w==='gong'){this.tone(F,t,.9,'sine',.24,[D,R]);this.tone(F*2.76,t,.5,'sine',.1,[D,R]);this.tone(F*5.4,t,.16,'sine',.06,D);return;}
    if(S.w==='marimba'){this.tone(F,t,.42,'sine',.34,X3);this.tone(F*4,t,.09,'sine',.07,D);this.tone(F/2,t,.3,'triangle',.1,D);this.noise(t,.012,'bandpass',1800,1,.05,D);return;}
    if(S.w==='bell'){this.tone(F,t,.5,'triangle',.24,X3,{lp:2600});this.tone(F*2,t,.22,'sine',.08,[D,R]);this.tone(F/2,t,Math.min(d,.4),'sine',.1,D);return;}
    if(S.w==='reed'){for(const q of[-7,7])this.tone(F,t,d+.08,'sawtooth',.075,[D,R],{lp:2300,a:.03,det:q});this.tone(F*2,t,d,'square',.025,[D,this.del],{lp:3000,a:.03});return;}
    if(S.w==='soft'){this.tone(F,t,d+.5,'triangle',.2,[D,this.del,R],{a:.04});this.tone(F,t,d+.3,'sawtooth',.07,[D,R],{lp:1500,a:.06,det:9});return;}
    if(S.w==='pluck'){this.tone(F,t,.6,'triangle',.3,[D,this.del,R]);this.tone(F*2,t,.3,'sine',.1,D);return;}
    const ty='sawtooth';this.tone(F,t,d+.12,ty,.13,[D,this.del,R],{lp:3400,lpTo:1500,a:.012,det:-6});this.tone(F,t,d+.12,ty,.11,D,{lp:2800,a:.012,det:8});},
  // 拨弦类: 木吉他、尤克里里、竖琴共用, 亮度和余音不同
  pluck(m,t,v,o,br=2600,len=.7){const F=this.f(m);this.tone(F,t,len,'triangle',v,o,{a:.003});this.tone(F,t,len*.6,'sawtooth',v*.32,o,{lp:br,lpTo:400,a:.003});this.tone(F*2,t,len*.35,'sine',v*.25,this.duck);},
  // 电钢琴: 圆润的基音加一点敲击感的高泛音; 低音: 正弦打底, 泛音让小喇叭也听得到
  ep(m,t,v,d){const F=this.f(m),D=this.duck;this.tone(F,t,d+.25,'sine',v*1.25,[D,this.rev],{a:.004});this.tone(F,t,d,'triangle',v*.6,D,{lp:1500,a:.004});this.tone(F*2,t,d*.7,'sine',v*.3,D,{det:4});this.tone(F*7,t,.07,'sine',v*.12,D);},
  sub(m,t,d,v){const F=this.f(m),D=this.duck;this.tone(F,t,d+.06,'sine',v*1.15,D,{a:.008});this.tone(F,t,d,'sawtooth',v*.32,D,{lp:520,lpTo:200,a:.006});},
  clap(t,v){for(const q of[0,.011,.022])this.noise(t+q,q>.02?.17:.03,'bandpass',1500,.9,v*(q>.02?1:.6),this.music);this.noise(t+.02,.22,'highpass',2200,.5,v*.18,this.rev);},
  kick(t,v=.62,f0=165){this.tone(f0,t,.26,'sine',v,this.music,{to:44,gl:.1});this.noise(t,.02,'highpass',2500,.5,v*.14,this.music);},
  snare(t,v=.34,br=1900){this.noise(t,.16,'bandpass',br,.7,v,this.music);this.tone(215,t,.1,'triangle',v*.47,this.music,{to:130});},
  hat(t,v=.07,d=.035,f=7800){this.noise(t,d,'highpass',f,.6,v,this.music);},
  pump(t,st,q=.7){const g=this.duck.gain;g.setValueAtTime(q,t);g.linearRampToValueAtTime(1,t+st*2.5);},
  note(n,t){if(this.cur.w==='drum')return this.festive(n,t);const S=this.cur,B=S.bar||16,b=n%B,bar=n/B|0,F=S.form||'A',sec=F[(bar>>2)%F.length],rest=sec==='-',ch=sec==='B'||sec==='C'?S.cb||S.ch:S.ch,c=ch[bar%ch.length],L=this.lvl,D=this.duck,R=this.rev,f=this.f,st=60/S.bpm/4,fill=bar%4===3&&b>=B-4,m0=S.r-24+(S.bs?(ch===S.cb?S.bb:S.bs)[bar%4]:c[0]%12),X=[D,this.del,R];
    // 铺底
    if(b===0&&S.arp!=='gate')c.forEach((k,i)=>this.tone(f(S.r+k),t,st*B,S.arp==='harp'?'triangle':'sawtooth',S.bs?.028:.045,[D,R],{a:.3,lp:600+L*1300,det:i%2?7:-7}));
    this[S.kit](n,b,bar,t,st,L,fill,rest);
    const lo=(m,d,v=.34,o={})=>{this.tone(f(m),t,d,'sawtooth',v,D,{lp:1000,lpTo:220,q:2.5,...o});this.tone(f(m+12),t,d*.8,'triangle',v*.45,D);};
    switch(S.arp){
      // 电钢琴切分和弦 + 跟着底鼓反拍走的低音
      case'keys':{const hit=bar%2?[0,3,6,11,14]:[0,3,6,10];if(hit.includes(b))c.forEach((k,i)=>this.ep(S.r+k+(i?0:12),t+i*.006,b?.07:.09,b?st*2.2:st*3));
        if([2,6,10,11,14].includes(b)||b===0)this.sub(m0+(b===11?12:0),t,st*(b===0?1.6:b===11?.8:1.5),b?.34:.26);if(L>.55&&b%4===2)this.tone(f(S.r+24+c[(n>>2)%c.length]),t,.16,'sine',.05,X);break;}
      case'step':{if((bar%2?[0,3,7,10]:[0,3,10]).includes(b))c.forEach((k,i)=>this.ep(S.r+k,t+i*.005,b?.07:.095,b?st*1.7:st*2.8));
        const q={0:[0,2.4],3:[12,.7],6:[0,1.2],7:[7,.8],10:[0,1.8],13:[12,.7],14:[bar%2?7:10,.9]}[b];if(q&&!(rest&&bar%4<2))this.sub(m0+(q[0]===10?7:q[0]),t,st*q[1],q[0]?.28:.38);break;}
      case'harp':{const q=[0,1,2,3,2,1];if(b%2===0)this.pluck(S.r+12+c[q[b>>1]],t,.13,X,2200,1);if(b===0)this.tone(f(m0+12),t,st*9,'triangle',.3,D,{a:.02});break;}
      case'gu':{const k=c[[0,2,1,3,2,3,1,2][b>>1]%c.length];if(b%2===0)this.pluck(S.r+12+k,t,b%4?.12:.17,X,2600,.45);if(b%8===0){lo(m0,st*5,.26);this.tone(f(S.r-12+(bar%2?7:0)),t,1.2,'sine',.16,[D,R]);}break;}
      // 科技舞曲: 低音十六分滚动, 滤波器随小节开合; 和弦切成碎片
      case'gate':{const w=.5+.5*Math.sin(n*.049),cut=300+w*1500+L*900,oct=[0,0,12,0,0,12,0,10,0,0,12,0,3,0,12,7][b];if(b%4||rest)this.tone(f(m0+oct),t,st*.9,'sawtooth',.26,D,{lp:cut,lpTo:cut*.3,q:9});this.tone(f(m0),t,st*.8,'square',b%4?.1:0.001,D,{lp:260});
        if([0,3,6,10,12].includes(b)&&(!rest||L>.4))c.forEach((k,i)=>this.tone(f(S.r+12+k),t,st*1.5,'sawtooth',.055,X,{lp:900+w*2600,lpTo:600,det:i%2?11:-11}));
        if(L>.3&&b%2===0)this.tone(f(S.r+24+c[(n>>1)*3%c.length]+(n>>3)%2*12),t,.09,'square',.035,X,{lp:4200});if(rest&&bar%4===3)this.noise(t,st,'bandpass',500+b*330,1.4,.03+b*.008,R);if(b===0&&bar%8===0)this.tone(1500,t,.5,'sine',.07,X,{to:90});break;}
      case'pulse':if(b%2===0){const k=c[(b>>1)%c.length];this.tone(f(S.r+12+k),t,.22,'sawtooth',.06,X,{lp:900+L*1200});}if(b===0||b===10||b===13)lo(m0,st*(b?2:7),.3);break;
      case'accord':if([0,4,6,8,12,14].includes(b))c.slice(1).forEach((k,i)=>this.tone(f(S.r+k),t,st*1.4,'sawtooth',b%8?.05:.035,[D,R],{a:.02,lp:2400,det:i*6}));if(b===0||b===8||b===12)lo(m0+(b===8?7:0),st*3,.28);break;
    }
    // 主旋律: 线稿时隔一段才出现, 颜色越满越完整; 重复段在句尾加花
    const mel=sec==='B'&&S.b||sec==='C'&&S.c||S.mel,N=mel.length,p=S.bar?n%(B*4)%N:n%N,q=mel[p];if(q!=='.'&&!rest&&(S.on||L>.12||(bar>>2)%2===0)){let d=1;while(d<8&&mel[(p+d)%N]==='.')d++;const g=parseInt(q,16),m=S.r+S.sc[g%5]+12*Math.floor(g/5)-(g>9&&S.r>63?12:0);this.lead(S,m,t,Math.min(d,6)*st*.92);
      if(d>3&&(bar>>2)%3===1&&!S.on&&!S.bs){const g2=g+(g%2?1:-1);this.lead(S,S.r+S.sc[(g2+5)%5]+12*Math.floor(g2/5)-(g>9&&S.r>63?12:0),t+st*2,st*.9);}
      if(S.duo&&L>.45)this.lead({w:'erhu'},m,t,d*st*.95);if(L>.75)this.tone(f(m-12),t,d*st*.6,'triangle',.09,[D,R]);}},
  // ---- 节奏组 ----
  tropic(n,b,bar,t,st,L,fill,rest){const drop=rest&&bar%4===3;if(b%4===0&&!(rest&&bar%4>1)){this.kick(t,.6,140);this.pump(t,st,.5);}if((b===4||b===12)&&!rest)this.clap(t,.2);if(b%4===2)this.hat(t,.085,.1,7000);this.hat(t,[.05,.02,.035,.028][b%4],.03,5400);
    if(L>.2)for(const[q,m,v]of[[3,262,.13],[6,196,.18],[7,196,.09],[11,262,.12],[14,220,.17]])if(q===b)this.tone(m,t,.16,'sine',v,[this.music,this.rev],{to:m*.9});if(drop)this.noise(t,st,'highpass',1500+b*300,.6,.015+b*.004,this.rev);if(fill&&L>.4&&b%2)this.tone(330-b*6,t,.1,'sine',.14,this.music);},
  garage(n,b,bar,t,st,L,fill,rest){const br=rest&&bar%4<2;if(!br&&(b===0||b===10||(bar%4===3&&b===7))){this.kick(t,b?.5:.64,155);this.pump(t,st,b?.75:.6);}if(b===4||b===12){this.clap(t,br?.09:.22);if(!br)this.tone(200,t,.09,'triangle',.13,this.music,{to:140});}
    if(!br&&(b===9||b===15)&&L>.3)this.noise(t,.03,'bandpass',2100,1.5,.07,this.music);if(b%4===2)this.hat(t,.08,.07,7600);else if(b%2||b%8===0)this.hat(t,b%4===3?.05:.028,.025,9000);if(L>.45&&(b===3||b===11))this.tone(820,t,.035,'triangle',.09,this.music,{to:700});},
  waltz(n,b,bar,t,st,L,fill){if(b===0)this.kick(t,.4,110);if(b===4||b===8){this.noise(t,.09,'bandpass',2100,.9,.1,this.music);if(L>.4)this.hat(t,.05,.08,6200);}if(L>.5&&b%4===2)this.tone(1100,t,.05,'sine',.08,[this.music,this.rev]);},
  silk(n,b,bar,t,st,L,fill){if(b%8===0||(L>.2&&b===10))this.kick(t,b?.42:.55,150);if(b===4||b===12){this.tone(900,t,.06,'triangle',.18,[this.music,this.rev],{to:700});if(L>.4)this.snare(t,.16,2400);}if(b%2)this.hat(t,b%4===3?.08:.045);if(fill)this.tone(980,t,.05,'triangle',.05+.03*(b-12),[this.music,this.rev],{to:760});},
  techno(n,b,bar,t,st,L,fill,rest){const drop=rest&&bar%4>1;if(b%4===0&&!drop){this.kick(t,.78,190);this.pump(t,st,.4);}if((b===4||b===12)&&!rest)this.noise(t,.13,'bandpass',1700,.9,.34,this.music);if(b%4===2)this.hat(t,.13,.11,8200);else if(!drop)this.hat(t,.045,.02,9500);if(L>.35&&[3,6,11,14].includes(b))this.tone(b%2?620:480,t,.05,'square',.05,this.music,{to:260});if(drop&&bar%4===3)this.snare(t,.05+b*.015,1500+b*120);if(b===0&&!rest&&bar%4===0)this.noise(t,1.2,'highpass',5000,.5,.14,this.rev);},
  half(n,b,bar,t,st,L,fill){if(b===0||b===7||(b===10&&bar%2))this.kick(t,b?.42:.62);if(b===0)this.pump(t,st,.75);if(b===8){this.snare(t,.36,1500);this.noise(t,.4,'highpass',2400,.5,.09,this.rev);}if(b%2===0)this.hat(t,b%4===2?.07:.04,.04);if(fill&&L>.3)this.tone(230-(b-12)*28,t,.2,'sine',.34,[this.music,this.rev],{to:80});},
  joget(n,b,bar,t,st,L,fill){const dung=[0,6,8].includes(b),tak=[2,4,10,12,14].includes(b);if(dung)this.tone(b?135:118,t,.24,'sine',b?.4:.55,this.music,{to:72,gl:.08});if(tak){this.noise(t,.05,'bandpass',2500,2,.17,this.music);this.tone(560,t,.05,'triangle',.12,this.music,{to:400});}if(b%4===0)this.noise(t,.07,'highpass',6500,.8,.06,this.music);if(b===8&&bar%2)this.tone(196,t,1.2,'sine',.13,[this.music,this.rev],{to:190});if(L>.5&&fill)this.noise(t,.04,'bandpass',2900,2,.15,this.music);},
  drive(v,vm,on,slide,scrape,boost,E={}){if(!this.ac)return;const t=this.ac.currentTime,k=.05;
    const g=[0,14,25,37,50,64,200];let i=0;while(v>g[i+1])i++;const r=clamp((v-g[i])/((g[i+1]>100?88:g[i+1])-g[i]),0,1.1),f=E.ev?95+v*4.6+(boost?40:0):((42+i*3)+r*(58-i*3)+(boost?10:0))*(E.sfx||1);
    this.eo.forEach(([o,m])=>o.frequency.setTargetAtTime(f*m,t,k));this.ef.frequency.setTargetAtTime(420+r*900+(on?600:0)+(boost?900:0),t,k);this.eg.gain.setTargetAtTime(v<.5?.05:.062+(on?.035:0)+r*.02,t,k);
    const q=sat(v/vm);this.wind.g.gain.setTargetAtTime(q*q*.13+(boost?.09:0),t,.1);this.wind.f.frequency.setTargetAtTime(400+q*1100,t,.1);this.sk.g.gain.setTargetAtTime(slide*.12,t,.05);this.nz.g.gain.setTargetAtTime(scrape*.3,t,.03);return i+1;},
  mute(){if(!this.ac)return;const t=this.ac.currentTime;for(const g of[this.eg,this.wind.g,this.sk.g,this.nz.g])g.gain.setTargetAtTime(0,t,.1);},
  fx(k,n=0){const a=this.ac;if(!a||a.state!=='running')return;const t=a.currentTime,X=this.sfx,S=this.song,f=this.f;
    if(k==='drop'){const m=S.r+12+S.sc[n%5]+12*Math.min(2,Math.floor(n/5));this.tone(f(m),t,.3,'sine',.22,[X,this.rev],{a:.003});this.tone(f(m+12),t+.02,.2,'triangle',.08,[X,this.del]);}
    if(k==='near'){this.noise(t,.28,'bandpass',900,1.2,.42,X,3400);this.tone(f(S.r+19+Math.min(n,8)*2),t+.04,.2,'triangle',.14,[X,this.del]);}
    if(k==='crash'){this.noise(t,.5,'lowpass',3200,.6,.8,X,180);this.tone(120,t,.4,'sine',.75,X,{to:32});for(let i=0;i<4;i++)this.noise(t+.04+i*.05,.09,'bandpass',rand(2200,5200),7,.35,X);this.dip();}
    if(k==='bump'){this.noise(t,.16,'lowpass',1700,.8,.5,X,300);this.tone(105,t,.18,'sine',.45,X,{to:52});}
    if(k==='boost'){this.noise(t,.7,'bandpass',360,.8,.55,X,4200);this.tone(90,t,.5,'sawtooth',.16,X,{to:340,lp:1300});}
    if(k==='gate'){[0,4,7,12,16].forEach((q,i)=>this.tone(f(S.r+12+(S.sc[1]===2?q:[0,3,7,12,15][i])),t+i*.06,1,'triangle',.15,[X,this.rev]));this.noise(t,1.1,'highpass',900,.5,.16,this.rev,8000);}
    if(k==='full'){[0,7,12,19,24].forEach((q,i)=>this.tone(f(S.r+12+q),t+i*.045,1.1,'sawtooth',.06,[X,this.rev],{lp:3800}));this.noise(t,1.3,'bandpass',500,.6,.3,this.rev,6000);}
    if(k==='jump'){this.tone(230,t,.2,'triangle',.16,X,{to:620});this.noise(t,.42,'highpass',1500,.6,.34,X,5200);}if(k==='pop')for(let i=0;i<3;i++)this.noise(t+.05+i*.055+rand(.02),.035,'bandpass',rand(700,1500),1.4,.42,X);if(k==='land'){this.noise(t,.1,'lowpass',700,.7,.35,X);}
    if(k==='stomp'){this.tone(320,t,.2,'square',.09,X,{to:760});this.noise(t,.12,'lowpass',1500,.8,.4,X);}
    if(k==='heal')[0,4,7,12].forEach((q,i)=>this.tone(f(S.r+12+q),t+i*.07,.4,'sine',.26,[X,this.rev]));if(k==='box')[0,7,12,19].forEach((q,i)=>this.tone(f(S.r+12+q),t+i*.04,.22,'square',.07,[X,this.del]));
    if(k==='shield'){this.tone(260,t,.6,'sine',.32,[X,this.rev],{to:880});this.tone(390,t,.6,'triangle',.16,X,{to:1320});}if(k==='ink'){this.noise(t,.45,'lowpass',900,2,.8,X,160);this.tone(300,t,.4,'sine',.4,X,{to:55});for(let i=0;i<5;i++)this.tone(rand(300,700),t+.08+i*.05,.09,'sine',.16,X,{to:180});}
    if(k==='count')this.tone(n?880:440,t,n?.7:.25,'triangle',.3,[X,this.rev]);if(k==='ui')this.tone(660,t,.08,'triangle',.13,X);
    if(k==='warn')this.tone(880,t,.1,'square',.045,X);
    if(k==='over')[12,8,5,0].forEach((q,i)=>this.tone(f(S.r+q),t+i*.17,1,'triangle',.18,[X,this.rev]));
    if(k==='win')[0,4,7,12,16,19,24].forEach((q,i)=>this.tone(f(62+q),t+i*.09,1.4,'triangle',.16,[X,this.rev]));},
  dip(){const t=this.ac.currentTime;this.music.gain.cancelScheduledValues(t);this.music.gain.setTargetAtTime(this.vol.music*.06,t,.02);this.music.gain.setTargetAtTime(this.mg,t+.35,.35);}
};
