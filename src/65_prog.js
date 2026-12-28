/* ===== 6.5 成就与技能包 ===== */
// 技能包: E 主动技能 + 一项被动。泼墨包一开始就有, 其余靠成就解锁
const PACKS={
  ink:{name:'泼墨包',e:'泼墨',act:'把前面的车全部掀飞，联机时糊朋友一脸',pas:'颜料上色 +25%',c:'#ff3d7f'},
  magnet:{name:'磁力包',e:'磁铁',act:'10 秒内颜料和补给自动飞过来',pas:'平时拾取范围更大',c:'#10b8e8'},
  armor:{name:'铁甲包',e:'护盾',act:'9 秒护盾，完全挡下一次撞击',pas:'受到的伤害 −35%',c:'#2f9e76'},
  rocket:{name:'火箭包',e:'起飞',act:'喷射升空 3 秒，从车流头顶飞过去',pas:'蹦跳冷却减半',c:'#ff7a1a'},
  time:{name:'时间包',e:'慢放',act:'5 秒内其他车几乎静止',pas:'氮气获取 +50%',c:'#7a5cff'},
  rainbow:{name:'全彩包',e:'彩虹冲刺',act:'世界瞬间全彩，6 秒无敌，撞谁谁飞',pas:'连击保持时间 +60%',c:'#ffb400'}};
// [编号, 名字, 说明, 统计项, 目标, 奖励的技能包]
const ACH=[
  ['d1','第一笔','吃到第 1 滴颜料','drops',1],['d2','小画匠','累计 100 滴颜料','drops',100,'magnet'],['d3','上色师','累计 600 滴颜料','drops',600],['d4','颜料大王','累计 2500 滴颜料','drops',2500],
  ['k1','上路了','累计开 10 公里','km',10,'armor'],['k2','老司机','累计开 60 公里','km',60],['k3','环岛一周','累计开 300 公里','km',300],
  ['f1','凌空','蹦起来飞越 10 台车','fly',10,'rocket'],['f2','飞人','飞越 80 台车','fly',80],
  ['n1','好险','擦身而过 20 次','near',20],['n2','贴身功夫','擦身而过 80 次','near',80,'time'],['n3','针尖过人','擦身而过 400 次','near',400],
  ['c1','全彩时刻','第一次把世界涂满','full',1],['c2','调色大师','涂满 20 次','full',20,'rainbow'],['c3','彩虹制造机','涂满 120 次','full',120],
  ['s1','踩踩乐','踩 5 台车','stomp',5],['s2','弹簧腿','踩 50 台车','stomp',50],
  ['l1','跑完一圈','跑完全部 8 张地图','fin',1],['l2','五圈长卷','跑完 5 圈','fin',5],['l4','马拉松画家','跑完 20 圈','fin',20],['l5','停不下来','一局连跑 3 圈','lapRun',3],['l3','疯子画家','疯狂难度跑完一圈','finHard',1],
  ['x1','一尘不染','一张地图零碰撞过关','clean',1],['x2','十连击','单局连击达到 10','combo',10],['x3','风驰电掣','时速冲破 300','top',300],
  ['m1','两个人的路','和朋友跑完一局','mp',1],['m2','领先一步','联机拿第一名','mpWin',1],
  ['a1','画册集齐','8 张地图都涂满过','maps',8]];
const Prog={s:Object.assign({drops:0,km:0,fly:0,near:0,full:0,stomp:0,fin:0,finHard:0,lapRun:0,clean:0,combo:0,top:0,mp:0,mpWin:0,maps:0},store.get('stat',{})),done:new Set(store.get('ach',[])),book:store.get('book',{}),pack:store.get('pack','ink'),queue:[],
  has(p){return p==='ink'||ACH.some(a=>a[5]===p&&this.done.has(a[0]));},
  need(p){return ACH.find(a=>a[5]===p);},
  add(k,n=1){this.s[k]+=n;this.check(k);},max(k,v){if(v>this.s[k]){this.s[k]=v;this.check(k);}},
  check(k){for(const a of ACH)if(a[3]===k&&!this.done.has(a[0])&&this.s[k]>=a[4]){this.done.add(a[0]);this.queue.push(a);this.save();}},
  stamp(i,k){const b=this.book[i]=this.book[i]||{};if(b[k])return;b[k]=1;if(k==='full')this.max('maps',Object.values(this.book).filter(q=>q.full).length);this.save();},
  save(){store.set('stat',this.s);store.set('ach',[...this.done]);store.set('book',this.book);store.set('pack',this.pack);},
  // 屏幕上方弹出的解锁提示, 一次一条
  tick(now){if(!this.queue.length||now<(this.next||0))return;const a=this.queue.shift();this.next=now+3300;const e=$('toast');e.innerHTML='';const t=document.createElement('b'),d=document.createElement('span');t.textContent='成就　'+a[1];d.textContent=a[5]?'解锁 '+PACKS[a[5]].name+'！回标题换上':a[2];e.append(t,d);e.className='';void e.offsetWidth;e.className='go'+(a[5]?' big':'');Snd.fx(a[5]?'full':'heal');}};
