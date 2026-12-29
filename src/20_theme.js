/* ===== 2. 材质编号与六章配色 =====
   几何阶段只写"材质编号", 颜色在合成阶段查表。
   所以换章节时, 颜色可以沿着世界里的一道波面切换, 不用重建任何模型。 */
const MATS='SKY BODY GLASS BLACK TIRE RIM HEAD TAIL PLATE CHROME ROAD LANE CURBA CURBB GROUND GROUND2 WATER FOAM RAIL SHOULDER TRUNK LEAF LEAF2 WALL1 WALL2 WALL3 WALL4 ROOF WINDOW WINLIT DOOR AWNING LAMP POLE CLOUD MTN1 MTN2 SIGN SIGN2 DROP1 DROP2 DROP3 CONE WHITE GATE PAD SMOKE SPARK RED CWHITE BLUE YELLOW GREEN GREY LANTERN BOAT TOWER NEON1 NEON2 ROW WOOD TXV TXH PLUS CROOF CALI AMB COPPER PINK MINT'.split(' ');
const M={};MATS.forEach((k,i)=>M[k]=i);
const BASEPAL={BODY:'#d8303a',GLASS:'#2a3a4a',BLACK:'#1d1f26',TIRE:'#22232a',RIM:'#c9ced4',HEAD:'#fff6d8*.7',TAIL:'#ff2a3c*.8',PLATE:'#f4f1e6',CHROME:'#dfe4e8',
  ROAD:'#5d6470',LANE:'#fbf6e6',CURBA:'#e2483d',CURBB:'#fbf6e6',GROUND:'#8cc06a',GROUND2:'#a5cf78',WATER:'#38b6c4',FOAM:'#e8fbf6',RAIL:'#eef0ea',SHOULDER:'#b9b2a2',
  TRUNK:'#8d6748',LEAF:'#3f9d5b',LEAF2:'#6cbb5a',WALL1:'#f3d9a4',WALL2:'#e98f74',WALL3:'#7fb8b0',WALL4:'#f1ead8',ROOF:'#c4573d',WINDOW:'#40566b',WINLIT:'#ffd98a*.35',DOOR:'#37564f',AWNING:'#e5b23c',
  LAMP:'#fff0b8*.5',POLE:'#4d5560',CLOUD:'#ffffff',MTN1:'#7fb3a8',MTN2:'#a9cfca',SIGN:'#2f7f6b',SIGN2:'#fbf6e6',DROP1:'#ff3d7f*.45',DROP2:'#ffb400*.45',DROP3:'#10b8e8*.45',CONE:'#ff7a1a',WHITE:'#fbf8ee',GATE:'#d8303a',PAD:'#ffc21a*.6',SMOKE:'#ffffff',SPARK:'#ffd23c*1',
  RED:'#e0262f',CWHITE:'#f5f2ea',BLUE:'#2f6fd0',YELLOW:'#f4b81e',GREEN:'#2f9e76',GREY:'#8a94a0',LANTERN:'#e8322f*.45',BOAT:'#f5f2ea',TOWER:'#c9d6dc',NEON1:'#ff3d9a*.9',NEON2:'#2be6ff*.9',PLUS:'#1fbf6b*.5',CROOF:'#1d1f26',COPPER:'#b06a3c',PINK:'#f2a7a0',MINT:'#a9d6b8',CALI:'#d8303a',AMB:'#ff9a2a*.5',ROW:'#4f9c4d',WOOD:'#b57f4e'};
const CH=[
 {key:'coast',num:'壹',name:'海岸',en:'COAST',len:1700,mode:'chase',bg:'hills',
  top:'#3fa9dc',bot:'#fdeccb',fog:'#d9ecdf',fogD:620,sun:'#fff3c4',sunYaw:.32,sunEl:.24,sunR:.085,light:[.62,.55,-.4],ink:'#23303f',shade:'#7d86b8',paper:'#f7f3e8',pencil:'#2a2c33',neon:0,glow:.15,
  pal:{GROUND2:'#f2dda6',MTN1:'#6fb5b4',MTN2:'#a7d6d2'}},
 {key:'town',num:'贰',name:'新山老街',beam:.4,en:'JALAN TAN HIOK NEE · JB',len:1700,mode:'chase',bg:'hills',
  top:'#e8745a',bot:'#ffe1a0',fog:'#f6c793',fogD:520,sun:'#fff0c0',sunYaw:-.2,sunEl:.13,sunR:.13,light:[-.45,.62,-.25],ink:'#4a2330',shade:'#b87f96',paper:'#f6ead6',pencil:'#4a3027',neon:0,glow:.3,
  pal:{ROAD:'#7a6470',GROUND:'#d9b48a',GROUND2:'#c99f7c',SHOULDER:'#c9a98d',LEAF:'#6f9a55',LEAF2:'#94ad58',MTN1:'#c9707a',MTN2:'#e59b84',CLOUD:'#ffd9b0',WINDOW:'#5b4058',GLASS:'#4a3348',WALL1:'#f6cf8c',WALL2:'#e67a62',WALL3:'#6aa7a2',WALL4:'#fbe9cc',WINLIT:'#ffe28c*.5'}},
 {key:'map',num:'叁',name:'地图',en:'THE MAP · 2D',len:1040,mode:'top',bg:'hills',
  top:'#ffd9a0',bot:'#ffd9a0',fog:'#f4e2bd',fogD:2600,sun:'#ffffff',sunYaw:0,sunEl:1,sunR:.02,light:[.5,.72,.42],ink:'#2b2440',shade:'#7f7ab0',paper:'#1f4a86',pencil:'#e9f2ff',neon:0,glow:.1,flat:1,
  pal:{ROAD:'#3b3a55',GROUND:'#f3c767',GROUND2:'#f7dc93',ROW:'#7ac08a',WATER:'#45b4c9',LEAF:'#2f9b76',LEAF2:'#59b981',ROOF:'#ee6a4c',WALL1:'#ee6a4c',WALL2:'#f7f0dc',WALL3:'#4b6cc0',WALL4:'#ef8f3f',SHOULDER:'#e6b355'}},
 {key:'tea',num:'肆',name:'茶山',en:'HIGHLANDS',len:1700,mode:'chase',bg:'mountains',
  top:'#8fc7c4',bot:'#f4f6df',fog:'#dfeede',fogD:430,sun:'#ffffee',sunYaw:-.45,sunEl:.3,sunR:.07,light:[-.55,.55,-.5],ink:'#1d3b36',shade:'#5b8c93',paper:'#eef2e2',pencil:'#26443a',neon:0,glow:.12,
  pal:{ROAD:'#66706e',GROUND:'#a8cf62',ROW:'#3f9450',GROUND2:'#7fb850',LEAF:'#2c7f55',LEAF2:'#4ea35a',MTN1:'#5fa394',MTN2:'#9ccabb',WALL1:'#fbf3df',WALL2:'#c9704c',ROOF:'#a8453b'}},
 {key:'shadow',num:'伍',name:'皮影',en:'SHADOW PLAY · 2D',len:952,mode:'side',bg:'hills',
  top:'#c22c3e',bot:'#ffb340',fog:'#ff8f42',fogD:620,sun:'#fff2b0',sunYaw:-PI/2,sunEl:.03,sunR:.03,light:[.3,.8,.5],ink:'#2a0c1f',shade:'#5a1a3a',paper:'#f3dfb8',pencil:'#3a1a16',neon:0,glow:.55,flat:1,
  pal:{ROAD:'#3a1228',LANE:'#ffcf6a',CURBA:'#7a1f38',CURBB:'#ffcf6a',GROUND:'#4a1530',GROUND2:'#8f2440',RAIL:'#6a1c36',SHOULDER:'#5a1932',TRUNK:'#35102a',LEAF:'#35102a',LEAF2:'#4a1530',POLE:'#35102a',WALL1:'#4a1530',WALL2:'#3f1230',WALL3:'#5a1932',WALL4:'#4a1530',ROOF:'#35102a',WINDOW:'#ffb23e*.6',WINLIT:'#ffd05a*.8',DOOR:'#ffb23e*.4',AWNING:'#7a1f38',MTN1:'#b0303f',MTN2:'#dd5a3c',CLOUD:'#ff9a52',WOOD:'#ffcf6a',LAMP:'#fff0a0*1',BLACK:'#2a0c1f'}},
 {key:'night',num:'陆',name:'霓虹',beam:1.6,en:'NEON CITY',len:1800,mode:'chase',bg:'city',
  top:'#0a0b26',bot:'#4a1f6e',fog:'#2c1a55',fogD:480,sun:'#ffd9f0',sunYaw:.3,sunEl:.34,sunR:.06,light:[.4,.8,-.3],ink:'#07081a',shade:'#2a2a78',paper:'#13151f',pencil:'#e8e6dc',neon:1,glow:1,
  pal:{ROAD:'#1c1d3a',LANE:'#7ef0ff*.4',CURBA:'#ff3d9a*.55',CURBB:'#3a2f6e',GROUND:'#1a1838',GROUND2:'#232050',RAIL:'#2be6ff*.6',SHOULDER:'#2a2752',LEAF:'#1f6a6a',LEAF2:'#2a8a80',TRUNK:'#3a2a58',WALL1:'#2b2760',WALL2:'#3a2468',WALL3:'#1f3466',WALL4:'#34305f',ROOF:'#3f2a70',WINDOW:'#19183c',WINLIT:'#ffcf73*.75',MTN1:'#2a1f5c',MTN2:'#3c2a78',CLOUD:'#4a3480',TOWER:'#a9c4ff*.35',SIGN:'#ff3d9a*.7',SIGN2:'#fff2fb*.5',POLE:'#4a4688',LAMP:'#fff0b8*1',GLASS:'#141a38',GATE:'#ff3d9a*.8',DOOR:'#2be6ff*.5',AWNING:'#ff3d9a*.5',SMOKE:'#b9b4ff',HEAD:'#ffffff*1',TAIL:'#ff2a4c*1'}},
 {key:'cause',num:'柒',name:'新柔长堤',beam:.35,en:'JOHOR CAUSEWAY',len:1600,mode:'chase',bg:'city',
  top:'#5d6fc4',bot:'#ffc9a8',fog:'#e9c3c4',fogD:640,sun:'#fff0d0',sunYaw:.12,sunEl:.1,sunR:.1,light:[.55,.5,-.5],ink:'#262549',shade:'#7a6fb4',paper:'#eef0f4',pencil:'#2c3050',neon:0,glow:.3,
  pal:{ROAD:'#666a86',GROUND:'#a9a7b8',GROUND2:'#c9b9b4',WATER:'#6f8fd0',FOAM:'#ffe6dc',MTN1:'#8a83bd',MTN2:'#c3a4c4',CLOUD:'#ffe3dc',POLE:'#4a4c70',RAIL:'#f1e9ea',WALL4:'#8fb0c9',SHOULDER:'#b7b0bd'}},
 {key:'strait',num:'捌',name:'柔佛海峡',en:'STRAITS OF JOHOR',len:1700,mode:'chase',bg:'hills',
  top:'#3b8fe0',bot:'#e9f6ee',fog:'#d3e9ee',fogD:640,sun:'#fffbe6',sunYaw:-.3,sunEl:.3,sunR:.075,light:[.5,.58,-.38],ink:'#1f2e4a',shade:'#7f93c8',paper:'#f5f3ea',pencil:'#22304a',neon:0,glow:.12,
  pal:{ROAD:'#5f6b7c',GROUND:'#7cc068',GROUND2:'#d9cfb4',WATER:'#2f9ed0',SHOULDER:'#d8c9ae',MTN1:'#6aa7b8',MTN2:'#a4cdd8',WALL4:'#fbf7ea',WALL1:'#efe0bd',ROOF:'#2d62a8'}},
];
// 一圈的顺序: 编号是场景样式, 顺序另排
const ORDER=[1,7,0,2,3,4,6,5],NCH=ORDER.length;
const hex=h=>{const n=parseInt(h.slice(1,7),16);return[n>>16&255,n>>8&255,n&255];};
const hex1=h=>hex(h).map(v=>v/255);
// 车漆。每位玩家占调色板 4 格 (从 PSLOT 起): 车身 / 车顶 / 轮圈 / 卡钳
const COL=[['新山红','#e0262f'],['珍珠白','#f4f1ea'],['曜石黑','#1b1d24'],['水泥灰','#6d747d'],['液态银','#cdd5de'],['电光蓝','#1f6bff'],['霓虹紫','#7b3cff'],['酸性绿','#b4ec2e'],['熔岩橙','#ff6a1f'],['热粉','#ff4fa0'],['冰川青','#2be6ff'],['柠檬黄','#ffd23c'],['深海蓝','#0f2f5c'],['赛车绿','#1f6a4e'],['古铜','#c98a5a'],['沙丘','#d9c9a8'],['酒红','#7a1226'],['雾霾蓝','#8fa3b8'],['松石','#2a9d8f'],['丁香紫','#b9a7e6']];
const PARTS=['车身','车顶','轮圈','卡钳'],PSLOT=96,PAINT0='024b0';
// 一键配色: 四个部位 + 是否哑光, 每位是 COL 的 36 进制序号
const COMBO=[['新山红','024b0'],['隐形战机','32301'],['液态银','42270'],['电光','512a0'],['霓虹夜','66ea0'],['酸性','72280'],['古铜黑','22ea1'],['冰川','a2190'],['沙丘','f2281'],['赛车绿','ddeb0']];
const paintOf=s=>/^[0-9a-j]{4}[01]$/.test(s)?s:PAINT0,paintC=(s,i)=>COL[parseInt(s[i],36)][1];
function buildPalette(){
  const d=new Uint8Array(128*8*4);
  CH.forEach((c,t)=>{for(const k in M){const v=(c.pal[k]||BASEPAL[k]||'#ff00ff'),e=v.split('*')[1],o=(t*128+M[k])*4;d.set(hex(v),o);d[o+3]=e?Math.round(sat(+e)*255):0;}});
  return d;
}
