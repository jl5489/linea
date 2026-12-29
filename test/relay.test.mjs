// 房间规则的测试。用法: node --test
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/74_online.js',import.meta.url),'utf8');
const Relay=new Function('paintOf',src.slice(src.indexOf('class Relay{'),src.indexOf('// 一条到对方的'))+'return Relay;')(s=>/^[0-9a-j]{4}[01]$/.test(s)?s:'024b0');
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
