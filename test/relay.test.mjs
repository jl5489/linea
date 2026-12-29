// 房间规则的测试。用法: node --test
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
// 直接取游戏里的 paintOf, 不另抄一份, 两边才不会走样
const theme=read('20_theme.js'),line=k=>theme.split('\n').find(l=>l.startsWith('const ')&&l.includes(k+'='));
const {paintOf,PAINT0}=new Function(line('PAINT0')+'\n'+line('paintOf')+'\nreturn{paintOf,PAINT0};')();
const src=read('74_online.js');
const Relay=new Function('paintOf',src.slice(src.indexOf('class Relay{'),src.indexOf('// 一条到对方的'))+'return Relay;')(paintOf);
const room=n=>{const r=new Relay(),ps=[];for(let i=0;i<n;i++){const p={got:[],send(m){this.got.push(m);}};r.handle(p,{t:'hi',name:'P'+i});ps.push(p);}return{r,ps};};
const has=(p,t)=>p.got.some(m=>m.t===t);

test('第 9 个人进不来',()=>{const{r,ps}=room(9);assert.equal(r.ps.size,8);assert.ok(has(ps[8],'full'));assert.ok(!has(ps[8],'you'));});
test('只有房主能开跑和改设置，房主走了由下一位接手',()=>{const{r,ps:[a,b]}=room(2);
  r.handle(b,{t:'go'});r.handle(b,{t:'opt',map:5,len:8,diff:2});assert.ok(!has(a,'go'));assert.equal(r.o.map,0);
  r.drop(a);r.handle(b,{t:'go'});assert.ok(has(b,'go'));});
test('坏数据不会传给别人，也不会弄坏房间',()=>{const{r,ps:[a,b]}=room(2);a.got.length=0;
  for(const m of[{t:'s',s:'x'},{t:'s'},{t:'s',s:1e9,x:0,y:0,v:0,a:0,r:0},{t:'fin',time:-1,score:0},{t:'fin',time:NaN,score:1},{t:'??'},{}])r.handle(b,m);
  assert.deepEqual(a.got,[]);r.handle(b,{t:'ink'});assert.ok(has(a,'ink'));});
test('全部人跑完或离开后可以再开一局',()=>{const{r,ps:[a,b]}=room(2);r.handle(a,{t:'go'});assert.ok(r.busy);
  r.handle(a,{t:'fin',time:60,score:10});assert.ok(r.busy);r.drop(b);assert.ok(!r.busy);});
test('车漆只收合法的五位码，其他一律换成默认',()=>{for(const bad of['zzzz0','024b2','024b','024b00','<b>x</b>',''])assert.equal(paintOf(bad),PAINT0);assert.equal(paintOf('66ea0'),'66ea0');
  const r=new Relay(),a={got:[],send(m){this.got.push(m);}},b={got:[],send(m){this.got.push(m);}};r.handle(a,{t:'hi',name:'A',car:0,paint:'<img>'});r.handle(b,{t:'hi',name:'B',car:0,paint:'66ea0'});
  const l=a.got.filter(m=>m.t==='list').pop().p;assert.deepEqual(l.map(q=>q.paint),[PAINT0,'66ea0']);});
test('报废会告诉所有人，全部人报废或跑完就能再开一局',()=>{const{r,ps:[a,b]}=room(2);r.handle(a,{t:'go'});a.got.length=0;
  r.handle(b,{t:'out',s:500.5,score:30});assert.deepEqual(a.got.find(m=>m.t==='out'),{t:'out',from:ps1(r,b),s:500.5,score:30});assert.ok(r.busy);
  r.handle(a,{t:'out',s:'x',score:1});assert.ok(r.busy);r.handle(a,{t:'fin',time:60,score:10});assert.ok(!r.busy);});
const ps1=(r,p)=>p.id;
