/* ===== 4. 渲染器 (WebGL2, 无依赖) =====
   阴影 -> 几何缓冲(材质/明暗/部件/法线/深度) -> 合成(描边+纸+上色) -> 辉光 -> 输出 */
// 噪声全部预先烘焙进一张可平铺贴图: 集显上比逐像素算哈希快得多
const NOISE=`
uniform sampler2D uN;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){return textureLod(uN,p*.03125,0.).r;}
float fbm(vec2 p){return textureLod(uN,p*.03125,0.).g;}
vec2 vn2(vec2 p){return textureLod(uN,p*.03125,0.).ba;}`;
function noiseTex(){const N=512,C=32,v=new Float32Array(C*4*C*4),rg=mulberry(77),d=new Uint8Array(N*N*4);for(let i=0;i<v.length;i++)v[i]=rg();
  const oct=(x,y,c)=>{const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*(3-2*fx),w=fy*fy*(3-2*fy),g=(a,b)=>v[((b%c)*131+(a%c)*17+c*7)%v.length];return lerp(lerp(g(X,Y),g(X+1,Y),u),lerp(g(X,Y+1),g(X+1,Y+1),u),w);};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=x/N*C,b=y/N*C,n=oct(a,b,C),o=(y*N+x)*4;d[o]=n*255;d[o+1]=(n*.55+oct(a*2,b*2,C*2)*.28+oct(a*4,b*4,C*4)*.17)*255;const n2=oct(((x+197)%N)/N*C,((y+91)%N)/N*C,C),n3=oct(((x+53)%N)/N*C,((y+301)%N)/N*C,C);d[o+2]=n2*255;d[o+3]=n3*255;}return d;}
const MDEF=Object.keys(M).map(k=>`#define M_${k} ${M[k]}`).join('\n');
const SRC={
instV:`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aM;layout(location=3)in vec2 aUV;
layout(location=4)in vec4 iA;layout(location=5)in vec4 iB;layout(location=6)in vec4 iC;
uniform mat4 uVP;uniform vec3 uO;uniform float uFold;
out vec3 vN,vP;out vec2 vUV;flat out vec4 vM;
void main(){vec3 s=iB.xyz,p=aP*s,n=aN/max(s,vec3(1e-4));
 float cp=cos(iB.w),sp=sin(iB.w),cr=cos(iC.x),sr=sin(iC.x),cy=cos(iA.w),sy=sin(iA.w);
 p.yz=vec2(p.y*cp+p.z*sp,p.z*cp-p.y*sp);n.yz=vec2(n.y*cp+n.z*sp,n.z*cp-n.y*sp);
 p.xy=vec2(p.x*cr-p.y*sr,p.y*cr+p.x*sr);n.xy=vec2(n.x*cr-n.y*sr,n.y*cr+n.x*sr);
 float fold=(iC.w>.5&&iC.w<1.5)?1.-uFold:1.;p.y*=fold;
 vec3 w=vec3(p.x*cy+p.z*sy,p.y,p.x*sy-p.z*cy);vN=vec3(n.x*cy+n.z*sy,n.y,n.x*sy-n.z*cy);
 vP=w+(iA.xyz-uO);vUV=aUV*(aM.x==1.&&s.y>4.?vec2(abs(aN.x)>.5?s.z:s.x,s.y):vec2(1));
 vM=vec4(aM.x==1.?iC.y:iC.y>95.5&&(aM.x==${M.CROOF}.||aM.x==${M.RIM}.||aM.x==${M.CALI}.)?iC.y+(aM.x==${M.CROOF}.?1.:aM.x==${M.RIM}.?2.:3.):aM.x,aM.y,iC.z,iC.w);
 gl_Position=uVP*vec4(vP,1);if(fold<.02)gl_Position=vec4(2,2,2,1);}`,
gndV:`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aM;layout(location=3)in vec2 aUV;
uniform mat4 uVP;uniform vec3 uO;out vec3 vN,vP;out vec2 vUV;flat out vec4 vM;
void main(){vN=aN;vP=aP-uO;vUV=aUV;vM=vec4(aM,0,0);gl_Position=uVP*vec4(vP,1);}`,
depF:`#version 300 es
precision mediump float;void main(){}`,
geoF:`#version 300 es
precision highp float;precision highp sampler2DShadow;
//Q
in vec3 vN,vP;in vec2 vUV;flat in vec4 vM;
layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
uniform sampler2DShadow uSh;uniform sampler2D uTx;uniform mat4 uLVP;uniform vec3 uL,uEye,uO;uniform float uGround,uT;
${MDEF}
${NOISE}
float band(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
void main(){
 vec3 N=normalize(vN),V=normalize(uEye-vP);if(dot(N,V)<0.)N=-N;
 int m=int(vM.x+.5);float id=vM.y*.137+vM.z*.61803,extra=0.;
 vec2 fw=fwidth(vUV);
 if(uGround>.5){
  float x=vUV.x,s=vUV.y,ax=abs(x);int st=int(vM.x+.5);id=.05;float near=1.-smoothstep(.25,.9,fw.y);
  if(ax<7.4){m=M_ROAD;
   float w=max(.075,fw.x*.6);bool dash=mod(s,12.)<4.6;
   if((abs(ax-3.6)<w||ax<w)&&dash){m=M_LANE;id+=near>.5?.3:0.;}
   if(abs(ax-7.05)<w){m=M_LANE;id+=near>.5?.3:0.;}
  }else if(ax<8.15){bool a=mod(s,4.)<2.;m=a?M_CURBA:M_CURBB;id=near>.3?(a?.22:.41):.22;}
  else{m=M_GROUND;id=.6;
   if(ax<9.6){m=M_SHOULDER;id=.52;}
   else if(st==0){
    if(x>0.){float shore=x-31.-3.*sin(s*.03)-1.6*sin(s*.081);
     if(shore>0.){m=M_WATER;id=.8;float f=sin(shore*.55-uT*1.1+2.*vn(vec2(s*.05,shore*.1)));if(shore<1.2+.7*sin(uT*.9+s*.05))m=M_FOAM;else if(f>.93&&vn(vec2(s*.09,shore*.35+uT*.1))>.52){m=M_FOAM;id=.83;}}
     else if(x>15.+2.*sin(s*.045))m=M_GROUND2;}
    else if(vn(vUV*.07)>.6)m=M_LEAF2;
   }else if(st==1){m=M_GROUND2;if(ax<15.){vec2 c=vUV/vec2(1.6,1.6);m=M_SHOULDER;id=.52;if(fw.y<.12&&mod(floor(c.x)+floor(c.y),2.)<1.)id=.55;}}
   else if(st==2){vec2 c=floor(vec2(x/46.+.13*sin(floor(s/38.)*2.),s/38.));float r=h21(c+3.);id=.3+r*.5;
     m=r<.3?M_GROUND2:r<.5?M_ROW:r<.62?M_LEAF2:M_GROUND;
     if(m==M_ROW&&mod(x,5.)<1.7&&fw.x<.8){m=M_LEAF;}
     float rv=x-60.-34.*sin(s*.012)-9.*sin(s*.04);if(abs(rv)<9.){m=M_WATER;id=.93;}else if(abs(rv)<12.){m=M_GROUND2;id=.97;}}
   else if(st==3){float t=(ax-9.6)/3.4+.35*sin(s*.021)+.2*sin(s*.057);float f=fract(t);
     if(ax>12.){float vis=1.-smoothstep(.12,.3,fwidth(t));m=M_ROW;if(f<.27){m=M_GROUND;if(vis>.3)id=.7;}if(vn(vec2(floor(t),s*.02))>.72){m=M_GROUND2;}}}
   else if(st==6||st==7){float w=st==6?ax:x,sh0=st==6?17.:19.+sin(s*.02);
     if(w>sh0){float sr=w-sh0;m=M_WATER;id=.8;float f=sin(sr*.5-uT+2.*vn(vec2(s*.05,sr*.1)));if(sr<.9)m=M_FOAM;else if(f>.93&&vn(vec2(s*.09,sr*.35+uT*.1))>.52){m=M_FOAM;id=.83;}}
     else if(st==6)m=ax>11.4?M_GROUND2:M_GROUND;
     else if(x>0.||ax<12.5){m=M_GROUND2;vec2 c=vUV/vec2(2.4);if(fw.y<.15&&mod(floor(c.x)+floor(c.y),2.)<1.)id=.63;}
     else if(vn(vUV*.06)>.62)m=M_LEAF2;}
   else if(st==4){m=x<-26.?M_GROUND2:M_GROUND;id=x<-26.?.7:.6;}
   else{m=ax<16.?M_SHOULDER:M_GROUND;vec2 c=vUV/vec2(6.,8.);if(ax>16.&&fw.y<1.){vec2 q=abs(fract(c)-.5);if(max(q.x,q.y)>.485)m=M_GROUND2;}
     // 人行道上的光带: 沿路流动的脉冲
     if(abs(ax-11.6)<max(.09,fw.x*.6))m=fract(s/36.-uT*.55)<.3?M_NEON2:M_GROUND2;if(abs(ax-14.6)<max(.07,fw.x*.6))m=fract(s/52.+uT*.4)<.2?M_NEON1:M_GROUND2;}
  }
 }else if(m==M_TXV||m==M_TXH){float k=floor(vM.z+.5);vec2 q=m==M_TXV?(vec2(mod(k,8.),floor(k/8.))+vUV)*vec2(.125,.125):(vec2(mod(k,2.),floor(k/2.))+vUV)*vec2(.5,.0625)+vec2(0,.25);
  bool on=texture(uTx,q).a>.5;float c=mod(k,3.);m=on?M_SIGN2:c<.5?M_GATE:c<1.5?M_SIGN:M_BLUE;id=.4;
 }else if(vM.w>2.5&&vM.w<3.5&&abs(N.y)<.5&&m!=M_ROOF){
  // 程序化窗格: 不同的窗 = 不同的部件号, 描边会自动勾出来
  vec2 c=vUV/vec2(2.6,3.3);float vis=1.-smoothstep(.16,.42,max(fw.x/2.6,fw.y/3.3));vec2 f=fract(c),q=floor(c);
  float r=h21(q+vM.z*7.);
  if(f.x>.2&&f.x<.8&&f.y>.26&&f.y<.8&&vUV.y>1.){m=r>.58?M_WINLIT:M_WINDOW;if(vis>.3)id+=.31+r*.2;}
 }

 // 叶丛: 近处用噪声分出深浅两层叶子, 描边会顺着勾出叶形
 if((m==M_LEAF||m==M_LEAF2)&&uGround<.5){vec3 w=vP+uO;float q=vn(w.xz*1.9+w.y*vec2(1.3,-1.7));if(q>.6&&length(vP-uEye)<75.){m=m==M_LEAF?M_LEAF2:M_LEAF;id+=.21;}}
 float sh=1.;{vec4 l=uLVP*vec4(vP+N*.05,1);vec3 q=l.xyz*.5+.5;if(all(greaterThan(q,vec3(.01)))&&all(lessThan(q,vec3(.99)))){float a=0.;vec2 t=vec2(.0005);
   
#if Q<1
   sh=texture(uSh,vec3(q.xy,q.z-.0014));
#else
   a=texture(uSh,vec3(q.xy+t*vec2(-1,-.4),q.z-.0009))+texture(uSh,vec3(q.xy+t*vec2(.4,-1),q.z-.0009))+texture(uSh,vec3(q.xy+t*vec2(1,.4),q.z-.0009))+texture(uSh,vec3(q.xy+t*vec2(-.4,1),q.z-.0009));sh=a*.25;
#endif
   }}
 float d=dot(N,uL),shade=min(smoothstep(-.12,.5,d),sh*.94+.06);
 if(m==M_GLASS){float r=smoothstep(.1,.9,N.y*.7+.3*vP.y);extra=.35*step(.55,fract((vP.x+vP.y*1.6+vP.z*.4)*.55))*step(.2,d);}
 if(m==M_TAIL&&vM.w<2.5)extra=1.;
 // 车漆: 天空和地平线的分层反光
 if(fract(vM.w)>.2&&m!=M_GLASS&&m!=M_BLACK&&m!=M_TIRE&&m!=M_HEAD&&m!=M_TAIL&&m!=M_PLATE){vec3 R=reflect(-V,N);float a=smoothstep(.30,.34,R.y)*(1.-smoothstep(.62,.66,R.y))*.38+smoothstep(.93,.95,dot(R,uL))*.9;extra=a*step(.1,sh);shade*=.8+.2*smoothstep(-.35,.25,N.y);}
 if(m>=96&&fract(vM.w)<.2)shade*=.86+.14*smoothstep(-.35,.25,N.y);
 // 车身轮廓光: 逆着光看时边缘亮一圈
 if(m>=96)extra=max(extra,smoothstep(.62,.8,1.-abs(dot(N,V)))*smoothstep(-.1,.4,dot(-V,uL)+.35)*.55*step(.05,N.y));
 o0=vec4(float(m)/255.,shade,extra,fract(id)*.96+.03);o1=vec4(N*.5+.5,1);
}`,
quadV:`#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`,
compF:`#version 300 es
precision highp float;in vec2 uv;out vec4 o;
//Q
uniform vec3 uR0,uR1,uR2;uniform vec2 uZ;
uniform sampler2D u0,u1,uD,uPal;uniform mat4 uVP;uniform float uWet;uniform vec3 uEye,uFwd,uO,uCol,uGate;uniform vec2 uRes;
uniform vec2 uCF;uniform vec4 uJet;uniform float uBeam,uPx,uT,uColR,uGateR,uScale,uBoil,uSpan,uWash;uniform vec4 T[24];
${MDEF}
${NOISE}
float lz(float d){return uZ.y/(d*2.-1.+uZ.x);}
vec3 wp(vec2 q,float d){return uEye+(uR0+q.x*uR1+q.y*uR2)*lz(d);}
float hatch(vec2 p,float a,float w,float n){float c=cos(a),s=sin(a);vec2 q=vec2(p.x*c-p.y*s,p.x*s+p.y*c);q.y+=(vn(q*.018)-.5)*9.;float l=abs(fract(q.y/n)-.5)*n;return(1.-smoothstep(w*.4,w*1.3,l))*smoothstep(.2,.5,vn(q*vec2(.03,.35)));}
void main(){
 vec2 fc=uv*uRes;float S=uScale;
 // 手绘抖动: 低频扰动取样位置, 每秒换几张"原画"
 vec2 wob=vn2(fc/(70.*S)+uBoil)-.5;
#if Q>0
 wob+=.45*(vn2(fc/(19.*S)+uBoil*1.7)-.5);
#endif
 float d0=textureLod(uD,uv,0.).r;vec3 p0=wp(uv,d0);
 bool sky=d0>=.99999;
 vec3 ray=normalize(p0-uEye);
 // --- 上色范围: 以车为圆心, 边缘像水彩一样渗开 ---
 int m9=int(textureLod(u0,uv,0.).r*255.+.5);bool farm=m9==M_MTN1||m9==M_MTN2;
 vec3 pw=(sky||farm)?uCol+vec3(ray.x,0,ray.z)*(uSpan>30.?300.:(420.+900.*max(ray.y,0.))):p0;
 vec2 np=(pw.xz+uO.xz)*.045+pw.y*.05;float nz=fbm(np)*.72+vn(np*5.)*.28;
 float dc=length((pw-uCol)*vec3(1,.75,1)),cr=uColR*(.62+.76*nz);
 float col=smoothstep(cr,cr-max(.35,uColR*.035),dc);
 float rim=col*(1.-smoothstep(0.,max(.8,uColR*.07),cr-dc))*step(uColR,1200.);
 float dg=length(pw-uGate),gr=uGateR*(.8+.4*nz);bool nw=dg<gr;int t=nw?8:0;
 float grim=smoothstep(max(2.,uGateR*.05),0.,abs(gr-dg))*step(.1,uGateR)*step(uGateR,2400.);
 vec3 paper=T[t+5].rgb,pencil=T[t+6].rgb,ink=T[t+3].rgb;float flat_=T[t+4].w,neon=T[t+3].w;
 // --- 描边 ---
 float dist=length(p0-uCol),z=max(dot(p0-uEye,uFwd),.01),ppw=z*uPx;
 float depthFade=1.-smoothstep(.35,1.,dist/max(T[t+2].w,1.));
 float r=S*mix(1.25,.75,smoothstep(12.,160.,uSpan>30.?0.:dist))*mix(1.12,1.,col)*(uSpan>30.?.95:1.);
 vec2 e=wob*2.6*S*mix(1.,.35,col)/uRes,o1=r/uRes;vec2 c=uv+e;
 vec4 g0=textureLod(u0,c,0.);float dc0=textureLod(uD,c,0.).r;bool csky=dc0>=.99999;vec3 pc=wp(c,dc0),n0=normalize(textureLod(u1,c,0.).xyz*2.-1.);
 bool cl0=int(g0.r*255.+.5)==M_CLOUD;float ed=0.,ne=0.;vec2 nearC=c;float nearZ=dc0;
 const vec2 DR[8]=vec2[8](vec2(.707,.707),vec2(-.707,-.707),vec2(-.707,.707),vec2(.707,-.707),vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1));
#if Q<1
 const int TAPS=4;
#else
 const int TAPS=8;
#endif
 float th=ppw*r*2.2+.025;
 for(int k=0;k<TAPS;k++){vec2 q=c+DR[k]*o1;float dq=textureLod(uD,q,0.).r;bool qs=dq>=.99999;
  if(dq<nearZ){nearZ=dq;nearC=q;}
  if(qs&&csky)continue;if(qs!=csky){ed=1.;continue;}
  vec4 g=textureLod(u0,q,0.);if(cl0&&int(g.r*255.+.5)==M_CLOUD)continue;
  float idd=abs(g.a-g0.a);vec3 df=wp(q,dq)-pc;
#if Q<1
  float mp=abs(dot(n0,df))*.6;vec3 nq=n0;
#else
  vec3 nq=normalize(textureLod(u1,q,0.).xyz*2.-1.);float mp=min(abs(dot(n0,df)),abs(dot(nq,df)));
#endif
  
  if(idd>.006)ed=max(ed,min(1.,.35+mp/th+idd*4.));
  ed=max(ed,smoothstep(th,th*2.2,mp));
  ne=max(ne,smoothstep(.5,.95,1.-dot(n0,nq))*(idd<.006?.75:1.));}
 float line=max(ed,ne*(1.-smoothstep(25.,120.,uSpan>30.?0.:dist)))*(sky&&csky?0.:1.);
 int nm=int(textureLod(u0,nearC,0.).r*255.+.5);
 bool far_=nm==M_MTN1||nm==M_MTN2||nm==M_CLOUD;
 line*=far_?.55:mix(.3,1.,depthFade);
 line*=.72+.5*vn(fc/(26.*S)+uBoil);                              // 墨线有轻重
 vec4 m0=textureLod(u0,uv,0.);int m=sky?0:int(m0.r*255.+.5);float sh=m0.g;
 vec4 pal=texelFetch(uPal,ivec2(m,int(T[t+7].x+.5)),0);
 bool fm=m==M_MTN1||m==M_MTN2||m==M_CLOUD;
 // --- 天空 ---
 vec3 sun=T[t+7].yzw;float ang=9.,sr=T[t+1].w,up=0.;vec3 skyc=T[t+2].rgb;
 if(sky){ang=acos(clamp(dot(ray,sun),-1.,1.));
 up=clamp(uSpan>30.?uv.y*.9:ray.y*1.9,0.,1.);
 skyc=mix(T[t+1].rgb,T[t].rgb,smoothstep(0.,.75,up+(fbm(vec2(atan(ray.x,-ray.z)*2.,ray.y*9.))-.5)*.12));
 vec3 sunc=T[t].w>.5?vec3(1,.9,.96):vec3(1,.96,.8);
 float halo=0.;if(flat_<.5||uSpan<30.||sun.y<.5){halo=step(ang,sr*1.55)*.22+step(ang,sr*2.3)*.14+step(ang,sr*3.4)*.09;skyc=mix(skyc,sunc,halo);skyc=mix(skyc,sunc,smoothstep(sr,sr*.985,ang));}
 if(neon>.5&&ray.y>.02){vec2 q=vec2(atan(ray.x,-ray.z)*90.,ray.y*110.);float st=h21(floor(q));skyc+=step(.985,st)*smoothstep(.45,.0,length(fract(q)-.5))*vec3(.8,.85,1);}
 }
 // --- 彩色版本 ---
 float mott=fbm((pw.xz+uO.xz)*.21+pw.y*.3);
 float sc=sh;if(!sky&&!fm&&flat_<.5&&neon<.5)sc*=1.-.5*smoothstep(.55,.63,vn((p0.xz+uO.xz)*.0234375+uT*vec2(.05,.03)));   // 云影
 float q=smoothstep(.36,.44,sc+.05*(mott-.5))*.72+smoothstep(.74,.82,sc)*.28;q=mix(q,1.,flat_*.35);
 vec3 base=pal.rgb;vec3 cc=base*mix(T[t+4].rgb*1.05,vec3(1.06,1.04,1.),q);
 cc*=mix(1.,.93+.14*mott,1.-flat_*.5);cc=mix(cc,vec3(1),m0.b*(m==M_GLASS?.55:m==M_TAIL?0.:.6));
 float em=pal.a*(m==M_TAIL?(m0.b>.5?1.:.45):1.);cc=mix(cc,base*1.12,min(1.,em*1.6));
 // 湿路面: 沿反射方向在屏幕里步进, 取命中物体的颜色
 float rg=0.;

#if Q>1
 if(uWet>.5&&nw==(uGateR>0.?true:nw)&&(m==M_ROAD||m==M_SHOULDER||m==M_GROUND)&&!sky&&dist<130.){vec3 rn=normalize(vec3((vn(p0.xz*2.3+uO.xz*2.3)-.5)*.07,1.,(vn(p0.zx*2.3+uO.zx*2.3+9.)-.5)*.07));vec3 rd=reflect(ray,rn);vec3 rc=T[t+1].rgb*.35;float tt=.35+.4*h21(fc);float fd=1.;
  for(int k=0;k<18;k++){vec4 cp=uVP*vec4(p0+rd*tt,1.);vec2 su=cp.xy/cp.w*.5+.5;if(cp.w<=0.||any(lessThan(su,vec2(.002)))||any(greaterThan(su,vec2(.998)))){break;}
   float dd=textureLod(uD,su,0.).r;if(dd<.99999){vec3 hp2=wp(su,dd);float dz=length(p0+rd*tt-uEye)-length(hp2-uEye);if(dz>0.&&dz<tt*.45+1.){int hm=int(textureLod(u0,su,0.).r*255.+.5);if(hm!=M_ROAD&&hm!=M_SHOULDER&&hm!=M_GROUND){vec4 hc=texelFetch(uPal,ivec2(hm,int(T[t+7].x+.5)),0);rc=hc.rgb*(.55+hc.a*.9);rg=hc.a;}break;}}tt*=1.38;}
  float fr=mix(.3,.85,pow(1.-clamp(dot(-ray,rn),0.,1.),2.))*smoothstep(.2,.6,fbm((p0.xz+uO.xz)*.13)+.25);cc=mix(cc,rc,fr*uWet);rg*=fr*.55;}
#endif

 // 车灯照路, 喷口把周围照亮
 if(!sky&&dist<70.&&uSpan<30.){vec2 cq=p0.xz-uCol.xz;float cf=dot(cq,uCF),cs=abs(dot(cq,vec2(-uCF.y,uCF.x)));
  float cw=1.+cf*.2,bm=uBeam*smoothstep(1.8,8.,cf)*exp(-max(cf-6.,0.)*.05)*(.55*(1.-smoothstep(cw*.9,cw,cs))+.45*(1.-smoothstep(cw*.5,cw*.6,cs)));if(m<96||dist>4.){cc=mix(cc,cc*1.45+vec3(.2,.17,.1),bm*(1.-em));rg=max(rg,bm*.1);}
  float jd=length(vec3(cq+uCF*2.6,p0.y-uCol.y+.4).xzy);float jl=uJet.w*(1.-smoothstep(1.,6.5,jd));cc+=(base*.8+.1)*uJet.rgb*jl*jl*(m<96?.55:.12);}
 // 海面波光
 if(m==M_WATER&&flat_<.5){vec2 hv=normalize(ray.xz),sv=normalize(sun.xz);float al=max(dot(hv,sv),0.);float sp=vn(vec2((p0.x+uO.x)*1.1+uT*.7,(p0.z+uO.z)*1.1))*vn(vec2((p0.x+uO.x)*.7-uT*.5,(p0.z+uO.z)*2.1));float gl2=smoothstep(.42,.5,sp+pow(al,14.)*.24-.06)*(.25+.75*pow(al,5.));cc=mix(cc,vec3(1.,.98,.9),gl2);rg=max(rg,gl2*.5);}
 float fog=1.-exp(-pow(dist/T[t+2].w,1.7));if(fm)fog=m==M_CLOUD?.25:m==M_MTN2?.5:.28;if(uSpan>30.&&!fm)fog*=.35;
 cc=mix(cc,mix(T[t+2].rgb,skyc,fm?0.:.35),clamp(fog,0.,1.)*(1.-em*.6));
 if(sky)cc=skyc;
 vec4 np4=texelFetch(uPal,ivec2(nm,int(T[t+7].x+.5)),0);
 vec3 lc=mix(ink,mix(np4.rgb*1.35+.12,vec3(.55,.75,1.),.25),neon*.8);
 cc=mix(cc,mix(lc,T[t+2].rgb,far_?.5:fog*.65*(1.-neon*.5)),clamp(line,0.,1.)*mix(.88,.8,neon));
 float glow=(sky?smoothstep(sr*1.02,sr*.9,ang)*.5:em)+line*neon*.42*np4.a+rg*(1.-line);
 // --- 线稿版本 ---
 float lum=dot(base,vec3(.3,.59,.11));float dark=dot(paper,vec3(.33))<.5?1.:0.;
 vec3 sk=cc;bool keep=m==M_PLUS||m>=96||m==M_DROP1||m==M_DROP2||m==M_DROP3||m==M_RED||m==M_TAIL||m==M_PAD||m==M_SPARK||(m==M_HEAD&&dist<4.);
 if(col<.998){
 vec3 pc2=paper*(.985+.03*vn(fc/(2.2*S))+.02*vn(fc/(90.*S)));
 float hd=0.;vec2 hp=fc/S;
 if(!sky&&!fm){float tone=(1.-sh)*.9+(1.-lum)*.22;hd=max(hatch(hp,.72,.75,7.)*smoothstep(.42,.62,tone),hatch(hp,-.62,.75,8.)*smoothstep(.86,1.02,tone));hd*=.5*(1.-smoothstep(.2,.8,fog));}
 if(sky){hd=hatch(hp,.12,.7,mix(26.,9.,up))*smoothstep(.12,.8,up)*.22;for(int k=0;k<4;k++){float rr=sr*(1.+float(k)*.55);hd=max(hd,(1.-smoothstep(.0,1.3,abs(ang-rr*(1.+.02*(vn(vec2(atan(ray.y-sun.y,ray.x-sun.x)*3.,uBoil+float(k)))-.5)))/uPx/max(1.,1.)))*(k==0?.8:.38));}}
 sk=mix(pc2,pencil,hd);
 sk=mix(sk,pencil,(1.-lum)*(fm?.05:.09)*(1.-dark));
 sk=mix(sk,mix(pencil,paper,clamp(fog*.75,0.,.8)),clamp(line,0.,1.)*.93);
 // 只有颜料和你的车始终带颜色
 if(keep){vec3 k=base*mix(.72,1.04,q);k=mix(k,mix(pencil,ink,1.-dark),clamp(line,0.,1.)*.9);sk=k;glow=max(glow*col,em*.5);}else glow*=col;
 }
 vec3 r_=mix(sk,cc,col);
 r_=mix(r_,r_*mix(vec3(.72,.66,.8),vec3(1.3),neon),rim*.55*(1.-line));   // 水彩边缘积色
 r_=mix(r_,vec3(1,.98,.92),grim*.75);glow=max(glow,grim*.35);
 r_=mix(r_,paper,uWash*.6*smoothstep(26.,0.,dist));
 r_*=.985+.03*h21(floor(fc/S)+.5);
 o=vec4(r_,clamp(glow*T[t+5].w,0.,1.));
}`,
brF:`#version 300 es
precision mediump float;in vec2 uv;out vec4 o;uniform sampler2D uA;uniform vec2 uD;uniform float uMode;
void main(){if(uMode<.5){vec4 s=vec4(0);for(int i=0;i<4;i++){vec4 c=texture(uA,uv+uD*(vec2(i&1,i>>1)-.5)*2.);s+=vec4(c.rgb*c.a,1);}o=vec4(s.rgb*.25,1);}
else{vec3 s=texture(uA,uv).rgb*.227;float w[4]=float[4](.194,.121,.054,.016);for(int i=1;i<5;i++){s+=(texture(uA,uv+uD*float(i)*1.4).rgb+texture(uA,uv-uD*float(i)*1.4).rgb)*w[i-1];}o=vec4(s,1);}}`,
outF:`#version 300 es
precision highp float;
//Q
in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform vec2 uR,uOut;uniform float uT,uSpeed,uHit,uDark,uAsp,uFade;uniform vec4 uSplat[8];uniform vec3 uInk;
${NOISE}
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec2 p=1./uR;vec2 q=uv+(vec2(vn(vec2(uT*40.,1.)),vn(vec2(uT*40.,9.)))-.5)*uHit*.02;
 vec3 c=texture(uA,q).rgb,a=texture(uA,q+p*vec2(-1,-1)).rgb,b=texture(uA,q+p*vec2(1,-1)).rgb,d=texture(uA,q+p*vec2(-1,1)).rgb,e=texture(uA,q+p).rgb;
 float lc=L(c),la=L(a),lb=L(b),ld=L(d),le=L(e),mn=min(lc,min(min(la,lb),min(ld,le))),mx=max(lc,max(max(la,lb),max(ld,le)));
 if(mx-mn>.06){vec2 g=vec2(-((la+lb)-(ld+le)),((la+ld)-(lb+le)));float rd=1./(min(abs(g.x),abs(g.y))+max((la+lb+ld+le)*.03,.008));g=clamp(g*rd,-6.,6.)*p;
  vec3 r1=.5*(texture(uA,q+g*(1./3.-.5)).rgb+texture(uA,q+g*(2./3.-.5)).rgb),r2=r1*.5+.25*(texture(uA,q-g*.5).rgb+texture(uA,q+g*.5).rgb);float l2=L(r2);c=(l2<mn||l2>mx)?r1:r2;}
 c+=texture(uB,q).rgb*1.5;
 vec2 v=(uv-vec2(.5,.52))*vec2(uAsp,1);float r=length(v),an=atan(v.y,v.x);
 // 速度线
 float k=floor(an*46.),rr=h21(vec2(k,floor(uT*16.)));float ln=step(1.-.30*uSpeed,rr)*smoothstep(.44+.22*h21(vec2(k,3.)),.98,r)*smoothstep(.5,.1,abs(fract(an*46.)-.5));
 c=mix(c,uDark>.5?vec3(1):uInk,ln*uSpeed*.75);
 // 撞击时溅在镜头上的墨
 for(int i=0;i<8;i++){if(uSplat[i].w<=0.)continue;vec2 w=(uv-uSplat[i].xy)*vec2(uAsp,1);float R=uSplat[i].z*.62,mb=R*R/dot(w,w);for(int j=0;j<7;j++){float jf=float(i*7+j),an2=jf*2.4+h21(vec2(jf,1.)),ds=R*(.95+1.15*h21(vec2(jf,2.))),rr2=R*(.16+.3*h21(vec2(jf,3.)));vec2 q2=w-vec2(cos(an2),sin(an2))*ds;mb+=rr2*rr2/dot(q2,q2);}
  float drip=smoothstep(uSplat[i].z*.12,0.,abs(w.x-uSplat[i].z*.2))*step(w.y,0.)*step(-uSplat[i].z*2.2*(1.4-uSplat[i].w),w.y);c=mix(c,uInk,max(smoothstep(.97,1.05,mb),drip)*smoothstep(0.,.5,uSplat[i].w)*.93);}
 c*=1.-.24*smoothstep(.55,1.15,r);
 c=mix(c,vec3(.965,.95,.91),uFade);
 o=vec4(c,1);}`};

const WORDV=['咖啡','面包','茶室','药行','布庄','理发','洗衣','金饰','香料','杂货','裁缝','书局','甜品','肉骨茶','酒家','旅社'];
const WORDH=['陈旭年文化街','JALAN TAN HIOK NEE','JALAN DHOBY','JALAN TRUS','KOPITIAM','柔佛古庙','WOODLANDS  1 KM','JOHOR BAHRU','↖ PINTAS 0.8 KM','1928','RTS LINK','PINTAS 0.8 KM ↗','PASAR MALAM','TEH TARIK','↖ UTAMA 0.9 KM','JB SENTRAL','24 JAM','UTAMA 0.9 KM ↗','LADANG TEH','LINEA // 2050','柔佛新山','CHENDOL','IKAN BAKAR','KEDAI KOPI'];
class Renderer{
  constructor(cv){
    const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
    if(!gl)throw new Error('no-webgl2');
    this.cv=cv;this.scale=1.25;this.quality='auto';
    const P=(v,f,at)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
      gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
      const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k);}return{p,u};};
    this.mk=P;this.noise=this.tex(gl.RGBA8,512,512,gl.LINEAR,noiseTex());for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.REPEAT);this.P={instD:P(SRC.instV,SRC.depF),gndD:P(SRC.gndV,SRC.depF),br:P(SRC.quadV,SRC.brF)};
    this.empty=gl.createVertexArray();this.mesh={};this.inst={};
    for(const k in MESH)if(!/^[nw]_/.test(k))this.make(k);   // 车库的车造起来慢, 用到哪台才造哪台
    this.words=this.atlas();this.pal=this.tex(gl.RGBA8,128,8,gl.NEAREST,buildPalette());
    const ei=gl.getExtension('WEBGL_debug_renderer_info');this.gpu=ei?gl.getParameter(ei.UNMASKED_RENDERER_WEBGL):'';
    // 集成显卡和手机从低档起步, 独显从高档起步; 之后按实测帧率自动调
    this.soft=/swiftshader|llvmpipe|basic render|software/i.test(this.gpu);this.weak=this.soft||/intel|uhd|iris|mali|adreno|powervr|apple gpu|radeon\(tm\) graphics|vega/i.test(this.gpu)&&!/arc|rtx|gtx/i.test(this.gpu);
    this.progs={};this.setTier(this.weak?0:2);this.splats=new Float32Array(32);
  }
  // -1 极速 / 0 流畅 / 1 清晰 / 2 华丽。极速与流畅共用着色器, 切换时不用现场编译
  setTier(q){const gl=this.gl,sq=Math.max(0,q);this.tier=q;const d=x=>x.replace('//Q','#define Q '+sq);const c=this.progs[sq]||(this.progs[sq]={inst:this.mk(SRC.instV,d(SRC.geoF)),gnd:this.mk(SRC.gndV,d(SRC.geoF)),comp:this.mk(SRC.quadV,d(SRC.compF)),out:this.mk(SRC.quadV,d(SRC.outF))});Object.assign(this.P,c);
    const z=[768,1024,1536,2048][q+1];if(z!==this.shZ){this.shZ=z;if(this.sh){gl.deleteTexture(this.sh);gl.deleteFramebuffer(this.fSh);}this.sh=this.tex(gl.DEPTH_COMPONENT24,z,z,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);this.fSh=this.fbo([],this.sh);}
    this.maxPx=[.46e6,.68e6,1.9e6,3.3e6][q+1];this.scale=[1,1,1,1.25][q+1];}
  tex(f,w,h,flt,data){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);if(data)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
    for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,flt);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t;}
  // 街招字库: 用系统字体画进一张贴图
  atlas(){const c=document.createElement('canvas');c.width=1024;c.height=2048;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';
    WORDV.forEach((w,i)=>{const X=i%8*128+64,Y=(i>>3)*256;[...w].forEach((q,k)=>{x.font=`700 ${w.length>2?78:104}px "KaiTi","STKaiti","Microsoft YaHei",serif`;x.fillText(q,X,Y+256*(k+.5)/w.length);});});
    WORDH.forEach((w,i)=>{let z=92;const f=()=>x.font=`700 ${z}px "KaiTi","Bahnschrift","Microsoft YaHei",sans-serif`;f();while(x.measureText(w).width>480){z-=4;f();}x.fillText(w,i%2*512+256,512+(i>>1)*128+66);});
    const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t;}
  fbo(c,d){const gl=this.gl,f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);c.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));if(d)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);gl.drawBuffers(c.length?c.map((_,i)=>gl.COLOR_ATTACHMENT0+i):[gl.NONE]);return f;}
  upload(v,i,inst){const gl=this.gl,o={vao:gl.createVertexArray(),n:i.length,b:[gl.createBuffer(),gl.createBuffer()]};
    gl.bindVertexArray(o.vao);gl.bindBuffer(gl.ARRAY_BUFFER,o.b[0]);gl.bufferData(gl.ARRAY_BUFFER,v instanceof Float32Array?v:new Float32Array(v),gl.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,2,24],[3,2,32]].forEach(([l,s,of])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,40,of);});
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.b[1]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(i),gl.STATIC_DRAW);
    if(inst){o.ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,o.ib);for(let k=0;k<3;k++){gl.enableVertexAttribArray(4+k);gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,48,k*16);gl.vertexAttribDivisor(4+k,1);}}
    gl.bindVertexArray(null);return o;}
  free(o){const gl=this.gl;gl.deleteVertexArray(o.vao);o.b.forEach(b=>gl.deleteBuffer(b));}
  resize(){const cw=this.cv.clientWidth,ch=this.cv.clientHeight;if(!cw||!ch)return false;
    const dpr=Math.min(devicePixelRatio||1,2),W=Math.round(cw*dpr),H=Math.round(ch*dpr);
    // 内部渲染高度封顶, 4K 屏也跑得动
    const s=Math.min(this.scale,Math.sqrt(this.maxPx/(W*H))*Math.min(1,this.scale)),w=Math.max(64,Math.round(W*s)),h=Math.max(64,Math.round(H*s));
    const cW=this.tier>0?W:w,cH=this.tier>0?H:h;if(cW!==this.W||cH!==this.H){this.cv.width=this.W=cW;this.cv.height=this.H=cH;}
    if(w===this.w&&h===this.h)return true;this.w=w;this.h=h;const gl=this.gl;
    (this.t||[]).forEach(t=>gl.deleteTexture(t));(this.f||[]).forEach(f=>gl.deleteFramebuffer(f));
    const N=gl.NEAREST,Li=gl.LINEAR,R=gl.RGBA8,bw=Math.max(8,w>>2),bh=Math.max(8,h>>2);this.bw=bw;this.bh=bh;
    const t=this.t=[this.tex(R,w,h,N),this.tex(R,w,h,N),this.tex(gl.DEPTH_COMPONENT24,w,h,N),this.tex(R,w,h,Li),this.tex(R,bw,bh,Li),this.tex(R,bw,bh,Li)];
    this.f=[this.fbo([t[0],t[1]],t[2]),this.fbo([t[3]]),this.fbo([t[4]]),this.fbo([t[5]])];return true;}
  // 把一位玩家的车漆写进调色板第 n 组
  paint(n,s){const c=this.pc||(this.pc=[]);if(c[n]===s)return;c[n]=s;const gl=this.gl,d=new Uint8Array(4*8*4);for(let t=0;t<8;t++)for(let i=0;i<4;i++)d.set([...hex(paintC(s,i)),0],(t*4+i)*4);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.pal);gl.texSubImage2D(gl.TEXTURE_2D,0,PSLOT+n*4,0,4,8,gl.RGBA,gl.UNSIGNED_BYTE,d);}
  make(k){if(this.mesh[k])return;const g=MESH[k]();this.mesh[k]=this.upload(g.v,g.i,true);this.inst[k]={a:new Float32Array(12*64),n:0,ns:0};}
  begin(){for(const k in this.inst)this.inst[k].n=this.inst[k].ns=0;}
  shadowMark(){for(const k in this.inst)this.inst[k].ns=this.inst[k].n;}      // 之后加入的物件不投影子
  add(k,x,y,z,yaw,sx,sy,sz,pitch,roll,mat,id,ex){if(!this.inst[k])this.make(k);const q=this.inst[k];if((q.n+1)*12>q.a.length){const b=new Float32Array(q.a.length*2);b.set(q.a);q.a=b;}const a=q.a;let o=q.n++*12;
    a[o++]=x;a[o++]=y;a[o++]=z;a[o++]=yaw;a[o++]=sx;a[o++]=sy;a[o++]=sz;a[o++]=pitch;a[o++]=roll;a[o++]=mat;a[o++]=id;a[o]=ex;}
  addMany(k,arr){const q=this.inst[k],need=q.n*12+arr.length;if(need>q.a.length){let l=q.a.length;while(l<need)l*=2;const b=new Float32Array(l);b.set(q.a);q.a=b;}q.a.set(arr,q.n*12);q.n+=arr.length/12;}
  bind(p,texs){const gl=this.gl;gl.useProgram(p.p);texs&&texs.forEach(([n,t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u[n],i);});return p.u;}
  scene(pi,pg,chunks,vp,O,fold,extra,shadow){const gl=this.gl;
    let u=this.bind(pi,extra);gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform3fv(u.uO,O);gl.uniform1f(u.uFold,fold);if(!shadow)this.lit(u,0);
    for(const k in this.inst){const q=this.inst[k],cnt=shadow?q.ns:q.n;if(!cnt||(shadow&&NOSH[k]))continue;const m=this.mesh[k];gl.bindVertexArray(m.vao);gl.drawElementsInstanced(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0,cnt);}
    u=this.bind(pg,extra);gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform3fv(u.uO,O);if(!shadow)this.lit(u,1);
    for(const c of chunks){gl.bindVertexArray(c.vao);gl.drawElements(gl.TRIANGLES,c.n,gl.UNSIGNED_INT,0);}}
  lit(u,g){const gl=this.gl,s=this.st;gl.uniformMatrix4fv(u.uLVP,false,s.lvp);gl.uniform3fv(u.uL,s.L);gl.uniform3fv(u.uEye,s.eye);gl.uniform1f(u.uGround,g);gl.uniform1f(u.uT,s.time);}
  render(s,chunks){const gl=this.gl;this.st=s;if(!this.resize())return;
    for(const k in this.inst){const q=this.inst[k];if(q.n){gl.bindBuffer(gl.ARRAY_BUFFER,this.mesh[k].ib);const m=this.mesh[k];if(!(m.cap>=q.a.length)){m.cap=q.a.length;gl.bufferData(gl.ARRAY_BUFFER,m.cap*4,gl.DYNAMIC_DRAW);}gl.bufferSubData(gl.ARRAY_BUFFER,0,q.a,0,q.n*12);}}
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fSh);gl.viewport(0,0,this.shZ,this.shZ);gl.clear(gl.DEPTH_BUFFER_BIT);this.scene(this.P.instD,this.P.gndD,[],s.lvp,s.O,s.fold,null,true);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.f[0]);gl.viewport(0,0,this.w,this.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.scene(this.P.inst,this.P.gnd,chunks,s.vp,s.O,s.fold,[['uSh',this.sh],['uTx',this.words],['uN',this.noise]],false);
    gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(this.empty);
    const tri=()=>gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.f[1]);let u=this.bind(this.P.comp,[['u0',this.t[0]],['u1',this.t[1]],['uD',this.t[2]],['uPal',this.pal],['uN',this.noise]]);
    gl.uniform3fv(u.uR0,s.r0);gl.uniform3fv(u.uR1,s.r1);gl.uniform3fv(u.uR2,s.r2);gl.uniform2fv(u.uZ,s.z);gl.uniformMatrix4fv(u.uVP,false,s.vp);gl.uniform1f(u.uWet,s.wet);gl.uniform3fv(u.uEye,s.eye);gl.uniform3fv(u.uFwd,s.fwd);gl.uniform3fv(u.uO,[s.O[0]%4096,0,s.O[2]%4096]);gl.uniform3fv(u.uCol,s.col);gl.uniform3fv(u.uGate,s.gate);gl.uniform2f(u.uRes,this.w,this.h);
    gl.uniform1f(u.uPx,2*Math.tan(s.fov/2)/this.h);gl.uniform1f(u.uT,s.time);gl.uniform1f(u.uColR,s.colR);gl.uniform1f(u.uGateR,s.gateR);gl.uniform1f(u.uScale,this.h/900);gl.uniform1f(u.uBoil,s.boil);gl.uniform1f(u.uSpan,s.dist);gl.uniform1f(u.uWash,s.wash);gl.uniform2fv(u.uCF,s.cf);gl.uniform4fv(u.uJet,s.jet);gl.uniform1f(u.uBeam,s.beam);gl.uniform4fv(u.T,s.themes);tri();
    gl.viewport(0,0,this.bw,this.bh);u=this.bind(this.P.br,[['uA',this.t[3]]]);gl.bindFramebuffer(gl.FRAMEBUFFER,this.f[2]);gl.uniform1f(u.uMode,0);gl.uniform2f(u.uD,1/this.bw,1/this.bh);tri();
    gl.uniform1f(u.uMode,1);for(let k=0;k<(this.tier<0?1:2);k++){const w=1+k*1.6;gl.bindTexture(gl.TEXTURE_2D,this.t[4]);gl.bindFramebuffer(gl.FRAMEBUFFER,this.f[3]);gl.uniform2f(u.uD,w/this.bw,0);tri();gl.bindTexture(gl.TEXTURE_2D,this.t[5]);gl.bindFramebuffer(gl.FRAMEBUFFER,this.f[2]);gl.uniform2f(u.uD,0,w/this.bh);tri();}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.W,this.H);u=this.bind(this.P.out,[['uA',this.t[3]],['uB',this.t[4]],['uN',this.noise]]);
    gl.uniform2f(u.uR,this.w,this.h);gl.uniform1f(u.uT,s.time%100);gl.uniform1f(u.uSpeed,s.speedFx);gl.uniform1f(u.uHit,s.hit);gl.uniform1f(u.uDark,s.dark);gl.uniform1f(u.uAsp,this.W/this.H);gl.uniform1f(u.uFade,s.fade);gl.uniform4fv(u.uSplat,this.splats);gl.uniform3fv(u.uInk,s.ink);tri();
    gl.bindVertexArray(null);}
}
const NOSH={hole:1,halo:1,under:1,flame:1,ringH:1,ringM:1,ringC:1,blob:1,pad:1,bird:1};
// 一章的配色 -> 着色器用的 8 个 vec4
function themeVec(i,yaw){const c=CH[i],y=c.sunYaw+(c.mode==='side'?yaw:0),ce=Math.cos(c.sunEl);
  const s=[Math.sin(y)*ce,Math.sin(c.sunEl),-Math.cos(y)*ce];
  return[...hex1(c.top),c.neon,...hex1(c.bot),c.sunR,...hex1(c.fog),c.fogD,...hex1(c.ink),c.neon,...hex1(c.shade),c.flat||0,...hex1(c.paper),c.glow+.35,...hex1(c.pencil),0,i,...s];}
