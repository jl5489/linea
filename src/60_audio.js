/* ===== 6. 声音: 全部实时合成 =====
   配器跟画面联动: 线稿时只有拨弦和铺底, 颜色越满, 贝斯/鼓/主旋律依次加入。 */
const SONG=[ // 下标 = 场景样式。根音(MIDI)、速度、四小节和弦、音阶、64 格旋律(音级, a=10 b=11 ...)、主奏音色
 {r:62,bpm:116,sw:0,ch:[[0,4,7,11],[9,12,16,19],[5,9,12,16],[7,11,14,17]],sc:[0,2,4,7,9],w:'pluck',mel:'7...9.7.a.9.7...9...7.6.4.......6...7.6.9.7.4...6.7.9...b.......'},
 {r:62,bpm:118,sw:.05,ch:[[0,4,7,14]],sc:[0,2,4,7,9],w:'drum',mel:'.'},   // 新山老街: 二十四节令鼓, 只有鼓、镲、锣
 {r:60,bpm:126,sw:0,ch:[[0,4,7],[7,11,14],[9,12,16],[5,9,12]],sc:[0,2,4,7,9],w:'square',mel:'5.5.7.9.a...9.7.6.6.7.9.7...6.4.5.5.7.9.a.c.a.9.a...9...7.......'},
 {r:64,bpm:106,sw:.08,ch:[[0,4,7,14],[5,9,12,16],[9,12,16,19],[7,11,14,16]],sc:[0,2,4,7,9],w:'flute',mel:'9.......a...9...7...6.7.........4...6...7...9...a...9.7.........'},
 // 皮影: 传统民歌《茉莉花》, 编磬主奏, 颜色够满时二胡加入齐奏
 {r:55,bpm:122,sw:.06,on:1,duo:1,ch:[[0,4,7,14],[0,4,7,14],[9,12,16,19],[0,4,7,14],[0,4,7,14],[5,9,12,16],[0,4,7,14],[0,4,7,14],[7,11,14,17],[0,4,7,14],[7,11,14,17],[9,12,16,19],[7,11,14,17],[0,4,7,14],[5,9,12,16],[7,11,14,17]],sc:[0,2,4,7,9],w:'gong',mel:'7...7.8.9.a.a.9.8...8.9.8.......7...7.8.9.a.a.9.8...8.9.8.......8...8...8...7.8.9...9...8.......7...6.7.8...7.6.5...5.6.5.......7.6.5.7.6.....7.8...9.a.8.......6...7.8.6.7.5.4.3.......4...5...6.....7.5.6.5.4.3...............3.4.5.6.7.8.9.a.8...8...8.......'},
 {r:57,bpm:124,sw:0,ch:[[0,3,7,10],[5,8,12,15],[8,12,15,19],[7,10,14,17]],sc:[0,3,5,7,10],w:'saw',mel:'7..7..9.a.9.7...6..6..7.9.7.6...5..5..7.9.a.c...a..9..7.9.......'},
 {r:59,bpm:120,sw:0,ch:[[0,4,7,11],[4,7,11,14],[5,9,12,16],[7,11,14,17]],sc:[0,2,4,7,9],w:'saw',mel:'5...7...9..a..9.7.......6...7...9...a...c..b..9.a.......9.7.....'},
 {r:65,bpm:112,sw:.1,ch:[[0,4,7,14],[9,12,16,19],[5,9,12,16],[7,11,14,17]],sc:[0,2,4,7,9],w:'flute',mel:'7.9.a...c...a.9.7...9...6.......7.9.a...c...d.c.a...9...7.......'}];
// 节令鼓鼓谱 (八小节一轮): D 齐奏鼓心 / d 轻击鼓心 / T 齐奏鼓边 / t 轻击鼓边; 第八小节由弱到强滚奏
const DRUM=['D..d..D.d.D.tttt','D..d..D.d.D.TtTt','D.ddD.ddD.D.tttt','DdddDdddtttttttt','T.tTt.T.D..D..D.','T.tTt.T.D.ddD.D.','D...T...D.D.T.T.','dddddddddddddddd'];
const Snd={ac:null,vol:{music:.8,sfx:.9},chap:0,lvl:0,step:0,next:0,playing:false,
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
  setVol(){if(!this.ac)return;const t=this.ac.currentTime;this.music.gain.setTargetAtTime(this.vol.music*.95,t,.04);this.sfx.gain.setTargetAtTime(this.vol.sfx*1.25,t,.04);},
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
  tick(){const a=this.ac;if(!a||a.state!=='running'||!this.playing)return;const S=this.song;if(S!==this.cur){this.cur=S;this.step=0;this.del.delayTime.setTargetAtTime(60/S.bpm*.75,a.currentTime,.05);}
    if(this.next<a.currentTime-.2)this.next=a.currentTime+.05;while(this.next<a.currentTime+.14){const d=60/S.bpm/4,n=this.step++;this.note(n,this.next+(n%2?d*S.sw:0));this.next+=d;}},
  // 主奏音色: 二胡带滑音和揉弦, 其余用各自的泛音组合
  lead(S,m,t,d){const a=this.ac,D=this.duck,R=this.rev,f=this.f,F=f(m);
    if(S.w==='erhu'||S.w==='flute'){const er=S.w==='erhu',o=a.createOscillator(),bp=a.createBiquadFilter(),g=a.createGain(),v=a.createOscillator(),vg=a.createGain();o.type=er?'sawtooth':'triangle';o.frequency.setValueAtTime(F*(er?.944:.985),t);o.frequency.exponentialRampToValueAtTime(F,t+(er?.07:.04));
      v.frequency.value=er?5.6:4.8;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(F*(er?.011:.006),t+.28);v.connect(vg).connect(o.frequency);bp.type=er?'bandpass':'lowpass';bp.frequency.value=er?1500:3200;bp.Q.value=er?.75:.5;
      const p=er?.42:.3;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+.06);g.gain.setValueAtTime(p,t+d*.6);g.gain.linearRampToValueAtTime(.0001,t+d+.09);o.connect(bp).connect(g);for(const x of[D,this.del,R])g.connect(x);if(!er)this.noise(t,.08,'bandpass',F*2,2,.05,D);for(const q of[o,v]){q.start(t);q.stop(t+d+.12);}return;}
    if(S.w==='gong'){this.tone(F,t,.9,'sine',.24,[D,R]);this.tone(F*2.76,t,.5,'sine',.1,[D,R]);this.tone(F*5.4,t,.16,'sine',.06,D);return;}
    if(S.w==='pluck'){this.tone(F,t,.6,'triangle',.3,[D,this.del,R]);this.tone(F*2,t,.3,'sine',.1,D);return;}
    const ty=S.w==='square'?'square':'sawtooth';this.tone(F,t,d+.12,ty,.13,[D,this.del,R],{lp:3400,lpTo:1500,a:.012,det:-6});this.tone(F,t,d+.12,ty,.11,D,{lp:2800,a:.012,det:8});},
  note(n,t){if(this.cur.w==='drum')return this.festive(n,t);const S=this.cur,b=n%16,bar=(n>>4)%S.ch.length,N=S.mel.length,c=S.ch[bar],L=this.lvl,D=this.duck,R=this.rev,f=this.f,st=60/S.bpm/4;
    // 一开局就有完整的底子: 铺底 + 拨弦 + 贝斯 + 鼓; 颜色负责往上加人
    if(b===0)c.forEach((k,i)=>this.tone(f(S.r+k),t,st*16,'sawtooth',.052,[D,R],{a:.25,lp:700+L*1500,det:i%2?8:-8}));
    const ar=[0,2,1,3,2,3,1,2],k=c[ar[b>>1]%c.length];if(b%2===0){this.tone(f(S.r+12+k),t,.42,'triangle',b%4?.15:.2,[D,this.del,R]);this.tone(f(S.r+24+k),t,.12,'sine',.05,D);}else if(L>.55)this.tone(f(S.r+24+c[(b>>1)%c.length]),t,.14,'triangle',.06,[D,this.del]);
    if(b===0||b===6||b===8||b===14||(L>.5&&b===11)){const m=S.r-24+c[0]%12+(b===14?7:0);this.tone(f(m),t,st*2.4,'sawtooth',.34,D,{lp:1100,lpTo:220,q:3});this.tone(f(m+12),t,st*2,'triangle',.16,D);}
    if(b%4===0&&(L>.2||b%8===0)){this.tone(165,t,.26,'sine',.62,this.music,{to:44,gl:.1});this.noise(t,.02,'highpass',2500,.5,.09,this.music);this.duck.gain.setValueAtTime(.7,t);this.duck.gain.linearRampToValueAtTime(1,t+st*2);}
    if(b===4||b===12){this.noise(t,.16,'bandpass',1900,.7,L>.25?.34:.15,this.music);this.tone(215,t,.1,'triangle',.16,this.music,{to:130});if(L>.4)this.noise(t,.24,'highpass',2600,.5,.07,R);}
    if(b%2===1||L>.5)this.noise(t,b%4===2?.1:.035,'highpass',7800,.6,b%4===2?.1:.06,this.music);
    if(S.w==='gong'&&b%8===0)this.tone(f(S.r-12+(bar%2?7:0)),t,1.2,'sine',.16,[D,R]);
    const q=S.mel[n%N];if(q!=='.'&&(S.on||L>.12||(n>>6)%2===1)){let d=1;while(d<8&&S.mel[(n+d)%N]==='.')d++;const g=parseInt(q,16),m=S.r+S.sc[g%5]+12*Math.floor(g/5);this.lead(S,m,t,Math.min(d,6)*st*.92);if(S.duo&&L>.45)this.lead({w:'erhu'},m,t,d*st*.95);if(L>.75)this.tone(f(m-12),t,d*st*.6,'triangle',.1,[D,R]);}},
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
  dip(){const t=this.ac.currentTime;this.music.gain.cancelScheduledValues(t);this.music.gain.setTargetAtTime(this.vol.music*.12,t,.02);this.music.gain.setTargetAtTime(this.vol.music*.95,t+.35,.35);}
};
