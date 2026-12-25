// パンダの見た目。kind='real'（毛の層）/'anime'（ぬりわけ＋りんかく線）。1単位=1m、正面+z、パンダの左が+x
import * as T from 'three';
import {furTexture} from './fur3d.js?v=20261225d';
const {sin,cos,PI,max,min,abs,random}=Math;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};

// 場面の明かり（全パンダ共通）
const c3=(r,g,b)=>({value:new T.Vector3(r,g,b)});
export const LIGHT={uSun:c3(.4,.8,.45),uSunC:c3(1.6,1.45,1.2),uSky:c3(.55,.65,.8),uGnd:c3(.32,.34,.22),uBack:c3(-.4,.4,-.8),uBackC:c3(.5,.5,.5),uShade:c3(.72,.73,.90)};
export const GL={shells:16,uT:{value:0}};

const cache={};
export function loadBody(kind,base='./model/',v=''){return cache[kind]||(cache[kind]=Promise.all([fetch(base+kind+'.json'+v).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}),fetch(base+kind+'.bin'+v).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})]).then(([j,b])=>prep(kind,j,b)).catch(e=>{delete cache[kind];throw e}))}
function prep(kind,j,b){const TY={uint16:Uint16Array,int8:Int8Array,uint8:Uint8Array},a=k=>{const[o,n,t]=j.b[k];return new TY[t](b,o,n)},n=j.n,u=a('pos'),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=j.lo[i%3]+(j.hi[i%3]-j.lo[i%3])*u[i]/65535;
  const D={kind,j,n,pos,nor:a('nor'),ski:a('ski'),skw:a('skw'),fur:a('fur'),flow:a('flow'),pat:a('pat'),idx:a('idx')};
  const fill=G=>{const g=new G();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(D.nor,4,true));g.setAttribute('skinIndex',new T.BufferAttribute(D.ski,4));g.setAttribute('skinWeight',new T.BufferAttribute(D.skw,4,true));g.setAttribute('aFur',new T.BufferAttribute(D.fur,4,true));g.setAttribute('aFlow',new T.BufferAttribute(D.flow,4,true));g.setAttribute('aPat',new T.BufferAttribute(D.pat,4,true));g.setIndex(new T.BufferAttribute(D.idx,1));g.boundingSphere=new T.Sphere(new T.Vector3(0,.6,0),1.8);return g};
  D.geo=fill(T.BufferGeometry);D.fill=fill;
  // さわる・床にのせる計算に使う点：遠い順にえらぶ
  const pick=[];for(let i=0;i<n;i+=kind==='real'?6:4)pick.push(i);D.pick=pick;
  const ok=i=>D.ski[i*4]!==20;const far=[pick[0]],dd=new Float32Array(pick.length).fill(1e9);for(let k=0;k<130;k++){const l=far[far.length-1];let bi=0,bd=-1;for(let q=0;q<pick.length;q++){const i=pick[q],d=(pos[i*3]-pos[l*3])**2+(pos[i*3+1]-pos[l*3+1])**2+(pos[i*3+2]-pos[l*3+2])**2;if(d<dd[q])dd[q]=d;if(dd[q]>bd&&ok(i)){bd=dd[q];bi=q}}far.push(pick[bi])}D.foot=far;
  return D}

const SK=/*glsl*/`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aFur,aFlow,aPat;
uniform float uBreath,uFat;uniform vec4 uTouch,uFloor;uniform vec3 uTouchV;
mat4 skm(){return bindMatrixInverse*(skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y)+skinWeight.z*getBoneMatrix(skinIndex.z)+skinWeight.w*getBoneMatrix(skinIndex.w))*bindMatrix;}
vec4 flo(vec4 w,float h){float d=dot(w.xyz,uFloor.xyz)+uFloor.w-h;if(d<0.)w.xyz-=uFloor.xyz*d;return w;}
vec3 rest(){vec3 q=position-uTouch.xyz;float t=exp(-dot(q,q)/.012)*uTouch.w;return position+normal*(aFur.w*(uBreath+uFat)-t*.022);}
`;
// もよう：目のまわり（1ぴきごとに形がちがう）と肉球は、式で計算してくっきり出す
const PAT=/*glsl*/`
uniform vec3 uHC;uniform vec4 uPatch;uniform vec4 uPatch2;uniform vec4 uSpot;
float spot(vec3 r){if(uSpot.x<.5)return -1.;if(uSpot.x<1.5){if(r.z>-.25)return -1.;vec2 p=vec2(abs(r.x),r.y-uSpot.z)/uSpot.w+vec2(0.,.55);float d=p.x+p.y>1.?length(p-vec2(.25,.75))-.3536:sqrt(min(dot(p-vec2(0.,1.),p-vec2(0.,1.)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);return -d*uSpot.w;}if(r.y<uSpot.w*4.)return -1.;vec2 q=(r.xz-uSpot.yz)*vec2(1.,.82);return uSpot.w-length(q);}
float eyeP(vec3 h){vec2 e=vec2(abs(h.x)-uPatch.x,h.y-uPatch.y);float a=uPatch2.x;e=mat2(cos(a),-sin(a),sin(a),cos(a))*e;float k=1.-e.y*uPatch2.y;return (1.-length(e/(uPatch.zw*vec2(k,1.))))*min(uPatch.z,uPatch.w)-9.*step(h.z,uPatch2.z);}
`;
const FV=/*glsl*/`
uniform float uN,uShell,uWind,uFluff;
varying vec3 vR,vN,vTg,vW;varying vec4 vP,vF;varying float vH;
#include <shadowmap_pars_vertex>
void main(){
 float h=uShell>0.?(float(gl_InstanceID)+1.)/uN:0.;vH=h;
 float L=aFur.x*.08*1.12*uFluff;mat4 m=skm();
 vec3 n=normalize(normal),f=normalize(aFlow.xyz+1e-4);vec3 q=position-uTouch.xyz;float t=exp(-dot(q,q)/.022)*uTouch.w;
 f=normalize(f+uTouchV*t*3.-n*dot(uTouchV,n)*t*3.);
 float lay=mix(aFur.y,.95,t*.8),up=sqrt(max(0.,1.-lay*lay));
 vec3 p=rest()+(n*up*h*1.2+f*lay*h*(.3+.7*h))*L;
 vec4 w=flo(modelMatrix*(m*vec4(p,1.)),h*.006);mat3 mm=mat3(modelMatrix)*mat3(m);
 vec3 wn=normalize(mm*n);
 vR=position;vN=wn;vTg=normalize(mm*(n*up*.7+f*lay));vW=w.xyz;vP=aPat;vF=vec4(L,aFur.y,aFur.z,t);
 #if NUM_DIR_LIGHT_SHADOWS > 0
 vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(w.xyz+wn*(.02+h*.02),1.);
 #endif
 gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FF=/*glsl*/`
precision highp sampler3D;
varying vec3 vR,vN,vTg,vW;varying vec4 vP,vF;varying float vH;
uniform sampler3D uF3;uniform float uShell,uDirt;uniform vec3 uSun,uSunC,uSky,uGnd,uBack,uBackC,uWhite,uBlack;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${PAT}
void main(){
 vec4 t=texture(uF3,vR*9.5),c=texture(uF3,vR*1.35+.3),c2=texture(uF3,vR*3.6);
 float cl=c.b*.6+c2.b*.4;
 if(uShell>0.){if(vF.x<.0016)discard;float len=.50+cl*.68,H=vH/len,th=.05+.62*H*H;if(H>1.04||t.r<th)discard;}
 vec3 h=vR-uHC;float hd=step(-.2,h.z)*step(0.,vP.w);
 float jit=((t.g-.5)*.020+(cl-.5)*.022)*smoothstep(.0,.03,vF.x)+(t.g-.5)*.004;
 float mk=max(vP.x*.12,spot(vR))+jit;
 float ep=eyeP(h)*hd+(t.g-.5)*.010+(cl-.5)*.006;
 float bl=max(smoothstep(-.006,.008,mk),smoothstep(-.004,.006,ep)*hd);
 // 白い毛：うっすら生成り。よごれは 背中と おしり
 float g=.90+.16*t.g;
 vec3 wh=uWhite*g*mix(vec3(1.),vec3(.93,.86,.74),uDirt*smoothstep(.35,.75,cl)*(1.-.75*hd));
 vec3 bk=uBlack*(.55+1.1*t.g*t.g)*mix(vec3(1.),vec3(1.5,1.15,.95),smoothstep(.5,.8,cl)*.6);
 vec3 base=mix(wh,bk,bl);
 float root=smoothstep(.0,.5,vH+(1.-uShell)*step(vF.x,.005));base*=mix(mix(vec3(.80,.74,.66),vec3(.7),bl),vec3(1.),root);
 // 鼻先のすじ と 口もと
 float ph=(1.-smoothstep(.0015,.005,abs(h.x)))*step(h.y,-.050)*step(-.112,h.y)*step(.20,h.z)*hd;base*=1.-ph*.55;
 float mz=1.-smoothstep(.02,.12,length((h-vec3(0.,-.075,.28))*vec3(1.,1.2,1.)));base=mix(base,base*vec3(.86,.80,.74),mz*.6*(1.-bl)*hd);
 float inm=smoothstep(.0,.6,vP.y);base=mix(base,vec3(.26,.055,.05),inm);
 // 肉球
 vec3 n=normalize(vN);float pad=0.;
 if(vR.y<.075&&uShell<.5){vec2 q=vec2(abs(vR.x)-.215,vR.z-(vR.z>0.?.355:-.345));float a=1.-length((q-vec2(0.,.012))/vec2(.066,.036));float b=-9.;for(int i=0;i<5;i++){float k=float(i)-2.;b=max(b,1.-length((q-vec2(k*.035,(vR.z>0.?.084:.092)-abs(k)*.012))/vec2(.0165,.021)));}
  pad=smoothstep(-.06,.08,max(a,b));base=mix(base,vec3(.115,.072,.066)*(.85+.3*cl),pad);}
 vec3 T=normalize(vTg),V=normalize(cameraPosition-vW);float sh=1.;
 #if NUM_DIR_LIGHT_SHADOWS > 0
 sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
 #endif
 float tl=dot(T,uSun),nl=dot(n,uSun),dif=clamp((nl+.38)/1.38,0.,1.);dif=mix(dif,dif*sqrt(max(0.,1.-tl*tl))*1.15,.4);
 float ao=mix(.5,1.,vF.z)*mix(mix(.72,.5,bl),1.,uShell>0.?smoothstep(-.1,.7,vH/(.5+.5*cl)):step(vF.x,.005));
 vec3 amb=mix(uGnd,uSky,n.y*.5+.5);
 vec3 L=amb*ao+uSunC*dif*sh*mix(.72,1.,ao);
 float tv=dot(T,V),sp=pow(max(0.,sqrt(max(0.,1.-tl*tl))*sqrt(max(0.,1.-tv*tv))-tl*tv),mix(16.,26.,bl));
 float fr=pow(1.-clamp(dot(n,V),0.,1.),2.5);
 vec3 col=base*L+uSunC*sp*mix(.035,.085,bl)*sh*(.3+.7*vH)*smoothstep(-.1,.4,nl)+(base*.8+.03*bl)*uBackC*fr*(.35+.65*vH)*(.35+.65*smoothstep(-.4,.6,dot(n,uBack)));
 col+=pad*.04*uSky*pow(max(0.,dot(reflect(-V,n),normalize(uSun+vec3(0.,.3,0.)))),8.);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const AV=/*glsl*/`
uniform float uOut;varying vec3 vR,vN,vW;varying vec4 vP;varying float vAo;
#include <shadowmap_pars_vertex>
void main(){mat4 m=skm();vec3 n=normalize(normal);vec4 w=flo(modelMatrix*(m*vec4(rest(),1.)),0.);vec3 wn=normalize(mat3(modelMatrix)*mat3(m)*n);
 vR=position;vN=wn;vP=aPat;vAo=aFur.z;
 #if NUM_DIR_LIGHT_SHADOWS > 0
 vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(w.xyz+wn*.03,1.);
 #endif
 if(uOut>0.){float d=length(cameraPosition-w.xyz);w.xyz+=wn*uOut*(.35+.65*clamp(d*.25,.3,3.));}
 vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const AF=/*glsl*/`
varying vec3 vR,vN,vW;varying vec4 vP;varying float vAo;uniform float uOut;uniform vec3 uSun,uSunC,uSky,uBackC,uWhite,uBlack,uShade,uLine;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${PAT}
void main(){vec3 h=vR-uHC;float hd=step(-.05,h.z)*step(0.,vP.w);
 float mk=max(vP.x*.12,spot(vR)),ep=eyeP(h)*hd,w1=fwidth(mk)*.7+1e-4,w2=min(fwidth(ep)*.7,.006)+1e-4;float bl=max(smoothstep(-w1,w1,mk),smoothstep(-w2,w2,ep)*hd);
 if(uOut>0.){gl_FragColor=vec4(mix(uLine,uLine*.45,bl)*(uSky*.45+uSunC*.35),1.);}
 else{
 vec3 n=normalize(vN),V=normalize(cameraPosition-vW);float sh=1.;
 #if NUM_DIR_LIGHT_SHADOWS > 0
 sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
 #endif
 float nl=dot(n,uSun)*.5+.5;float lit=smoothstep(.47,.53,nl*mix(.75,1.,vAo))*smoothstep(.35,.65,sh);float hi=smoothstep(.90,.93,nl)*lit;
 vec3 lc=uSunC*.62+uSky*.42,sc=(uSunC*.28+uSky*.62)*uShade;
 vec3 base=mix(uWhite,uBlack,bl);
 if(vR.y<.10&&vP.w<0.){vec2 q=vec2(abs(vR.x)-(vR.z>0.?.215:.190),vR.z-(vR.z>0.?.205:-.185));float a=1.-length((q-vec2(0.,.004))/vec2(.047,.034));float b=-9.;for(int i=0;i<4;i++){float k=float(i)-1.5;b=max(b,1.-length((q-vec2(k*.033,.062-abs(k)*.012))/vec2(.0165,.019)));}
  float pd=max(a,b);pd=smoothstep(-.06,.06,pd)*step(vR.y,.055)*smoothstep(.0,-.4,dot(n,n)-1.+vR.y*8.-.42);base=mix(base,vec3(.93,.50,.50),pd);}
 vec3 col=base*mix(sc,lc,lit);col+=mix(vec3(.02),vec3(.055,.05,.075),bl)*hi;
 float fr=1.-max(dot(n,V),0.);col+=uBackC*smoothstep(.66,.72,fr)*mix(.10,.16,bl)*(.4+.6*lit);
 gl_FragColor=vec4(col,1.);}
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// ---- アニメ版の顔の絵
let faceTex=null;
export const EYES=['open','half','sleep','happy','gyu','star'],MOUTHS=['w','chew','big','o','smile','mm'];
function faceAtlas(){if(faceTex)return faceTex;const S=256,c=document.createElement('canvas');c.width=S*6;c.height=S*2;const x=c.getContext('2d');
  const cell=(i,r,f)=>{x.save();x.beginPath();x.rect(i*S,r*S,S,S);x.clip();x.translate(i*S+S/2,r*S+S/2);x.lineCap=x.lineJoin='round';f();x.restore()};
  const ellipse=(a,b,rx,ry,col)=>{x.fillStyle=col;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()};
  const ball=(cut)=>{x.save();if(cut){x.beginPath();x.rect(-128,cut,256,200);x.clip()}ellipse(0,0,66,78,'#fff');ellipse(0,0,60,72,'#2a1712');const g=x.createLinearGradient(0,-70,0,74);g.addColorStop(0,'#1a0d0c');g.addColorStop(.55,'#4a2a1e');g.addColorStop(1,'#a8693f');ellipse(0,3,53,64,g);ellipse(0,0,31,40,'#120908');ellipse(-20,-30,21,25,'#fff');ellipse(24,30,11,12,'rgba(255,255,255,.92)');ellipse(0,52,24,9,'rgba(255,214,170,.55)');x.restore()};
  const line=(w,col,f)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();f();x.stroke()},W='#fff6ee';
  cell(0,0,()=>ball());cell(1,0,()=>{x.save();x.beginPath();x.moveTo(-90,30);x.quadraticCurveTo(0,-24,90,30);x.lineTo(90,128);x.lineTo(-90,128);x.closePath();x.clip();ellipse(0,10,66,72,'#fff');ellipse(0,10,60,66,'#2a1712');const g=x.createLinearGradient(0,-20,0,74);g.addColorStop(0,'#2a1712');g.addColorStop(1,'#a8693f');ellipse(0,12,53,59,g);ellipse(0,12,31,38,'#120908');ellipse(-22,16,13,11,'#fff');ellipse(22,44,9,8,'rgba(255,255,255,.9)');x.restore();line(15,W,()=>{x.moveTo(-72,20);x.quadraticCurveTo(0,-14,72,20)})});
  cell(2,0,()=>line(15,W,()=>{x.moveTo(-54,-4);x.quadraticCurveTo(0,46,54,-4)}));cell(3,0,()=>line(17,W,()=>{x.moveTo(-54,26);x.quadraticCurveTo(0,-54,54,26)}));
  cell(4,0,()=>line(16,W,()=>{x.moveTo(44,-44);x.lineTo(-36,0);x.lineTo(44,44)}));
  cell(5,0,()=>{ball();for(const[a,b,r]of[[-22,-28,30],[26,28,17]]){x.fillStyle='#fff';x.beginPath();for(let i=0;i<10;i++){const q=i*PI/5-PI/2,l=i%2?r*.5:r;x.lineTo(a+cos(q)*l,b+sin(q)*l)}x.fill()}});
  const K='#4b3a44',M='#b8434e',P='#f58f8c';
  cell(0,1,()=>line(11,K,()=>{x.moveTo(0,-46);x.lineTo(0,-18);x.moveTo(-58,-22);x.quadraticCurveTo(-34,22,0,-18);x.quadraticCurveTo(34,22,58,-22)}));
  const op=(rx,ry)=>{x.fillStyle=M;x.strokeStyle=K;x.lineWidth=9;x.beginPath();x.moveTo(-rx,-20);x.quadraticCurveTo(-rx*.5,-2,0,-20);x.quadraticCurveTo(rx*.5,-2,rx,-20);x.bezierCurveTo(rx*.95,ry*1.25,-rx*.95,ry*1.25,-rx,-20);x.closePath();x.fill();x.save();x.clip();ellipse(0,ry*.86,rx*.62,ry*.42,P);x.restore();x.stroke();line(10,K,()=>{x.moveTo(0,-46);x.lineTo(0,-20)})};
  cell(1,1,()=>op(36,28));cell(2,1,()=>op(56,78));cell(3,1,()=>{ellipse(0,16,22,27,M);x.strokeStyle=K;x.lineWidth=9;x.stroke();line(10,K,()=>{x.moveTo(0,-46);x.lineTo(0,-24)})});
  cell(4,1,()=>op(52,44));cell(5,1,()=>line(11,K,()=>{x.moveTo(0,-46);x.lineTo(0,-10);x.moveTo(-34,-2);x.quadraticCurveTo(-16,-18,0,-6);x.quadraticCurveTo(18,8,34,-6)}));
  faceTex=new T.CanvasTexture(c);faceTex.colorSpace=T.SRGBColorSpace;faceTex.anisotropy=4;return faceTex}
const dV='varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z-=.0004*gl_Position.w;}';
const dF='varying vec2 vU;uniform sampler2D uM;uniform vec2 uCell,uOff;uniform vec3 uSunC,uSky,uCol;uniform float uA,uMir,uBl;void main(){vec4 c;if(uBl>.5){vec2 q=vU*2.-1.;float r=length(q);c=vec4(uCol,smoothstep(1.,.35,r)*.62);}else{vec2 q=vU;if(uMir>.5)q.x=1.-q.x;q=(q-.5)-uOff+.5;if(q.x<.01||q.x>.99||q.y<.01||q.y>.99)discard;q.y=1.-q.y;vec2 z=(uCell+q)/vec2(6.,2.);z.y=1.-z.y;c=texture2D(uM,z);if(c.a>0.)c.rgb/=max(c.a,.001)>1.?1.:1.;}if(c.a<.02)discard;gl_FragColor=vec4(c.rgb*(uSunC*.5+uSky*.5),c.a*uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
function decal(d,cell,o={}){const N=d.N,g=new T.BufferGeometry(),uv=[],ix=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){uv.push(i/(N-1),j/(N-1));if(i<N-1&&j<N-1){const a=j*N+i;ix.push(a,a+1,a+N,a+1,a+N+1,a+N)}}g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  const m=new T.ShaderMaterial({uniforms:{uM:{value:faceAtlas()},uCell:{value:new T.Vector2(...cell)},uOff:{value:new T.Vector2()},uSunC:LIGHT.uSunC,uSky:LIGHT.uSky,uCol:{value:new T.Color('#ff7f86')},uA:{value:1},uMir:{value:o.mir?1:0},uBl:{value:o.bl?1:0}},vertexShader:dV,fragmentShader:dF,transparent:true,depthWrite:false});const e=new T.Mesh(g,m);e.renderOrder=3;return e}

const V3=T.Vector3,_v=new V3(),_m=new T.Matrix4();
export class Body{
  constructor(D,o={}){this.D=D;this.kind=D.kind;const j=D.j,real=D.kind==='real';const r=o.rnd||random;
    this.bones={};this.list=[];const inv=[];j.bones.forEach((b,i)=>{const n=new T.Bone();n.name=b.n;const p=b.p<0?[0,0,0]:j.bones[b.p].h;n.position.set(b.h[0]-p[0],b.h[1]-p[1],b.h[2]-p[2]);n.userData.r=n.position.clone();if(b.p>=0)this.list[b.p].add(n);this.list.push(n);this.bones[b.n]=n;inv.push(new T.Matrix4().makeTranslation(-b.h[0],-b.h[1],-b.h[2]))});
    this.skel=new T.Skeleton(this.list,inv);this.root=new T.Group();this.root.add(this.list[0]);
    const q=(a,b)=>lerp(a,b,r());
    // 目のまわりの形：1ぴきずつちがう
    const pt=real?[q(.101,.108),q(.010,.020),q(.047,.056),q(.066,.080),q(.45,.85),q(1.5,4.5),.03]:[q(.158,.168),q(-.032,-.018),q(.100,.114),q(.124,.142),q(.35,.80),q(.4,1.5),.0];
    // 決まった顔がある子：[横,たて,はば倍,たかさ倍,かたむき,とがり]
    if(o.patch){const m=o.patch,k=real?[.104,.016,.051,.073,3]:[.163,-.025,.106,.132,.9];pt[0]=k[0]+m[0]*(real?.6:1);pt[1]=k[1]+m[1]*(real?.6:1);pt[2]=k[2]*m[2];pt[3]=k[3]*m[3];pt[4]=m[4];pt[5]=k[4]*m[5]}
    this.u={uFluff:{value:o.fluff||1},uSpot:{value:new T.Vector4(...(o.spot==='heart'?(real?[1,0,.665,.085]:[1,0,.455,.062]):o.spot==='dot'?(real?[2,.03,-.24,.125]:[2,.02,-.17,.085]):[0,0,0,1]))},uBreath:{value:0},uFat:{value:o.fat??0},uTouch:{value:new T.Vector4(0,0,0,0)},uTouchV:{value:new V3()},uFloor:{value:new T.Vector4(0,1,0,99)},uHC:{value:new V3(...j.HC)},uPatch:{value:new T.Vector4(...pt.slice(0,4))},uPatch2:{value:new V3(...pt.slice(4))},
      uWhite:{value:new T.Color(o.white?.[real?1:0]||(real?'#f6f0e6':'#fffdf8'))},uBlack:{value:new T.Color(o.black?.[real?1:0]||(real?'#332b29':'#463f4e'))},uDirt:{value:o.dirt??q(.1,.8)},uLine:{value:new T.Color('#6a5560')},uN:{value:GL.shells},uWind:{value:0}};
    this.u.uPatch2.value=new T.Vector4(pt[4],pt[5],pt[6],0);
    const mk=(vs,fs,x,extra={})=>new T.ShaderMaterial({lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...LIGHT,...this.u,...x},vertexShader:SK+vs,fragmentShader:fs,...extra});
    this.mats=[];const add=(g,m)=>{const s=new T.SkinnedMesh(g,m);s.frustumCulled=false;s.bind(this.skel,new T.Matrix4());this.root.add(s);this.mats.push(m);return s};
    if(real){const F3=furTexture();this.base=add(D.geo,mk(FV,FF,{uShell:{value:0},uF3:{value:F3}}));const g=D.fill(T.InstancedBufferGeometry);g.instanceCount=GL.shells;this.sg=g;this.shell=add(g,mk(FV,FF,{uShell:{value:1},uF3:{value:F3}}));this.shell.receiveShadow=true}
    else{this.base=add(D.geo,mk(AV,AF,{uOut:{value:0}}));this.line=add(D.geo,mk(AV,AF,{uOut:{value:.0062}},{side:T.BackSide}))}
    this.base.castShadow=true;this.base.receiveShadow=true;
    this.base.customDepthMaterial=new T.ShaderMaterial({uniforms:this.u,vertexShader:SK+'void main(){gl_Position=projectionMatrix*viewMatrix*(modelMatrix*(skm()*vec4(rest()+normal*aFur.x*.05,1.)));}',fragmentShader:'#include <common>\n#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}'});
    this.face(j,real);this.pp=new Float32Array(D.pick.length*3);
    const hs=o.head||1;this.bones.head.scale.setScalar(hs);for(const s of'LR')this.bones['ear'+s].scale.setScalar(o.ear||1);this.f={open:1,happy:0,sleep:0,gyu:0,star:0,gx:0,gy:0,mouth:'w',jaw:0,blush:.5,tongue:0}}
  setShells(n){if(this.sg&&this.sg.instanceCount!==n){this.sg.instanceCount=n;this.u.uN.value=n;this.shell.visible=n>0}}
  face(j,real){const hd=this.bones.head,hh=j.bones[4].h,off=new T.Group();off.position.set(-hh[0],-hh[1],-hh[2]);hd.add(off);this.off=off;
    if(!real){const d=j.dec;this.eL=decal(d.eyeL,[0,0]);this.eR=decal(d.eyeR,[0,0],{mir:1});this.mo=decal(d.mouth,[0,1]);this.bl=[decal(d.blushL,[0,0],{bl:1}),decal(d.blushR,[0,0],{bl:1})];off.add(this.eL,this.eR,this.mo,...this.bl);
      const g=new T.SphereGeometry(1,24,16),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*.042*(1+y*.28),y*.028,p.getZ(i)*.024)}g.computeVertexNormals();
      const m=new T.ShaderMaterial({uniforms:{uSunC:LIGHT.uSunC,uSky:LIGHT.uSky},vertexShader:'varying vec3 n,q;void main(){q=position;n=normalize(normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n,q;uniform vec3 uSunC,uSky;void main(){float s=1.-smoothstep(.75,1.,length((q.xy-vec2(-.012,.011))/vec2(.012,.0065)));gl_FragColor=vec4(mix(vec3(.050,.034,.045),vec3(1.),s*.85)*(uSunC*.5+uSky*.5),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
      this.nose=new T.Mesh(g,m);this.nose.position.set(j.nose[0],j.nose[1]+.004,j.nose[2]-.002);off.add(this.nose);return}
    // 本物より：小さな目、まぶた、しめった鼻、舌
    const R=.0285,sg=new T.SphereGeometry(R,24,18),em=new T.ShaderMaterial({uniforms:{...LIGHT,uGz:{value:new T.Vector2()}},vertexShader:'varying vec3 p,wn,wp;void main(){p=normalize(position);vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;wn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:'varying vec3 p,wn,wp;uniform vec3 uSun,uSunC,uSky;uniform vec2 uGz;void main(){vec3 g=normalize(vec3(uGz,1.));float r=length(p-g);vec3 c=mix(vec3(.010,.006,.005),mix(vec3(.085,.036,.016),vec3(.030,.013,.008),smoothstep(.5,.80,r)),smoothstep(.40,.50,r));c=mix(c,vec3(.30,.24,.21),smoothstep(.86,.92,r));c*=1.+.9*smoothstep(.2,-.6,p.y);vec3 n=normalize(wn),v=normalize(cameraPosition-wp),R=reflect(-v,n);float f=.04+.5*pow(1.-max(dot(n,v),0.),4.);vec3 o=c*(uSky+uSunC*.5)+uSky*f*smoothstep(-.1,.7,R.y);o+=(uSunC*.5+uSky*.5)*(1.-smoothstep(.13,.19,length(p.xy-vec2(-.26,.34))))*1.2+uSky*(1.-smoothstep(.07,.11,length(p.xy-vec2(.28,-.28))))*.55;gl_FragColor=vec4(o,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
    this.eye=[];const lid=new T.MeshStandardMaterial({color:'#1d1615',roughness:.75,side:T.DoubleSide}),half=new T.SphereGeometry(R*1.10,22,10,0,PI*2,0,PI/2);
    j.dec.eye.forEach((e,i)=>{const s=i?-1:1,g=new T.Group();g.position.set(e[0],e[1],e[2]);g.rotation.set(-.05,s*.36,0,'YXZ');g.translateZ(-R*.42);const b=new T.Mesh(sg,em),u=new T.Mesh(half,lid),l=new T.Mesh(half,lid);l.scale.y=-1;g.add(b,u,l);off.add(g);this.eye.push({g,u,l,s})});this.em=em;
    const g=new T.SphereGeometry(1,28,20),p=g.attributes.position,col=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),no=Math.exp(-(((abs(x)-.50)/.20)**2+((y+.22)/.26)**2))*(z>0?1:0),mid=Math.exp(-((x/.07)**2))*(y<.05?1:0);p.setXYZ(i,x*.041*(1+y*.22),y*.027-(1-abs(x))*.002*(y<0?1:0),z*.026-no*.010-mid*.002);const k=.030*(1-no*.75)*(1-mid*.4);col.push(k*1.15,k,k)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
    this.nose=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.32}));this.nose.position.set(j.nose[0],j.nose[1]+.004,j.nose[2]-.010);this.nose.rotation.x=-.25;off.add(this.nose);
    const jh=j.bones[5].h,jo=new T.Group();jo.position.set(-jh[0],-jh[1],-jh[2]);this.bones.jaw.add(jo);const tg=new T.SphereGeometry(1,16,10);tg.scale(.043,.011,.085);this.tongue=new T.Mesh(tg,new T.MeshStandardMaterial({color:'#c9646a',roughness:.5}));this.tongue.position.set(0,jh[1]-.030,jh[2]+.115);this.tongue.rotation.x=j.JO*.55;jo.add(this.tongue);this.tz=this.tongue.position.z;
    [this.nose,this.tongue].forEach(m=>{m.receiveShadow=true})}
  // 顔つき
  drawFace(){const f=this.f;
    if(this.kind==='anime'){const e=f.gyu>.5?4:f.happy>.5?3:f.sleep>.5||f.open<.22?2:f.open<.62?1:f.star>.5?5:0;for(const d of[this.eL,this.eR]){d.material.uniforms.uCell.value.x=e;const m=d===this.eR?-1:1;d.material.uniforms.uOff.value.set(e<2||e===5?f.gx*.10*m:0,e<2||e===5?f.gy*.09:0)}
      let m=MOUTHS.indexOf(f.mouth);if(f.jaw>14)m=2;else if(f.jaw>5)m=1;this.mo.material.uniforms.uCell.value.x=max(0,m);for(const b of this.bl)b.material.uniforms.uA.value=f.blush+.35;return}
    const op=clamp(max(0,f.open*(1-f.sleep)*(1-f.happy*.72)*(1-f.gyu)));for(const e of this.eye){e.u.rotation.x=lerp(1.15,-.52,op);e.l.rotation.x=lerp(-.45,.72,op)-f.happy*.5}
    this.em.uniforms.uGz.value.set(f.gx*.5,f.gy*.4);this.bones.jaw.rotation.x=-this.D.j.JO-.03+clamp(f.jaw,0,34)*PI/180;this.tongue.position.z=this.tz+f.tongue*.05}
  // 骨の計算のあとの、点の世界での位置
  points(ids,out,M){const{pos,ski,skw}=this.D,B=this.skel.boneMatrices;for(let q=0;q<ids.length;q++){const i=ids[q],x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];let X=0,Y=0,Z=0;for(let k=0;k<4;k++){const w=skw[i*4+k]/255;if(!w)continue;const b=ski[i*4+k]*16;X+=w*(B[b]*x+B[b+4]*y+B[b+8]*z+B[b+12]);Y+=w*(B[b+1]*x+B[b+5]*y+B[b+9]*z+B[b+13]);Z+=w*(B[b+2]*x+B[b+6]*y+B[b+10]*z+B[b+14])}out[q*3]=X;out[q*3+1]=Y;out[q*3+2]=Z}return out}
  // 指の線にいちばん近い体の点
  pickRay(o,d,rad=.09){const ids=this.D.pick,P=this.points(ids,this.pp);let bt=1e9,b=-1;const rr=rad*rad;for(let q=0;q<ids.length;q++){const x=P[q*3]-o.x,y=P[q*3+1]-o.y,z=P[q*3+2]-o.z,s=x*d.x+y*d.y+z*d.z;if(s<0)continue;const r2=x*x+y*y+z*z-s*s;if(r2<rr){const c=s+Math.sqrt(r2)*2.2;if(c<bt){bt=c;b=q}}}if(b<0)return null;const i=ids[b];return{t:bt,i,p:new V3(P[b*3],P[b*3+1],P[b*3+2]),rest:new V3(this.D.pos[i*3],this.D.pos[i*3+1],this.D.pos[i*3+2])}}
  // 頭の表面の点（かざりを つける場所）。d=頭の中心からの向き
  headSpot(d){const D=this.D,HC=D.j.HC,l=Math.hypot(...d);let b=-9,bi=0;for(const i of D.pick){if(D.ski[i*4]!==4)continue;const x=D.pos[i*3]-HC[0],y=D.pos[i*3+1]-HC[1],z=D.pos[i*3+2]-HC[2],k=(x*d[0]+y*d[1]+z*d[2])/l/Math.hypot(x,y,z);if(k>b){b=k;bi=i}}const n=new V3(D.nor[bi*4],D.nor[bi*4+1],D.nor[bi*4+2]).normalize();return{p:new V3(D.pos[bi*3],D.pos[bi*3+1],D.pos[bi*3+2]),n}}
  dispose(){this.root.removeFromParent();this.mats.forEach(m=>m.dispose());if(this.sg)this.sg.dispose();this.skel.dispose()}
}
