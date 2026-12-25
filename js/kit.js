// 場面づくりの道具：材質（本物ふう／ぬりわけ）、りんかく線、もよう、空と明かり
import * as T from 'three';
import {RoundedBoxGeometry} from '../lib/RoundedBoxGeometry.js';
import {LIGHT} from './body.js?v=20261225e';
const {sin,cos,PI,max,min,random}=Math;
export const V3=T.Vector3;
export function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647}
export function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
export function tex(c,rx,ry){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry??rx)}return t}
let grad=null;const gradient=()=>{if(grad)return grad;const d=new Uint8Array([150,150,150,255,205,205,205,255,255,255,255,255,255,255,255,255]);grad=new T.DataTexture(d,4,1);grad.minFilter=grad.magFilter=T.NearestFilter;grad.needsUpdate=true;return grad};
export class Kit{
  constructor(real){this.real=real;this.lines=[];this.junk=[]}
  mat(color,o={}){let m;if(this.real)m=new T.MeshStandardMaterial({color,roughness:o.rough??.75,metalness:o.metal??0,map:o.map||null,envMapIntensity:o.env??.5});else m=new T.MeshToonMaterial({color,map:o.map||null,gradientMap:gradient()});if(o.side)m.side=o.side;if(o.emi){m.emissive=new T.Color(o.emi);m.emissiveIntensity=o.ei??1}if(o.op!==undefined){m.transparent=true;m.opacity=o.op}return m}
  // 形をひとつ置く。line=りんかくの太さ
  add(par,geo,mat,p=[0,0,0],r=[0,0,0],o={}){const m=new T.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);m.castShadow=o.cast??true;m.receiveShadow=o.recv??true;par.add(m);if(!this.real&&(o.line??.012)>0)m.add(this.outline(geo,o.line??.012));return m}
  outline(geo,w){if(!this.lm)this.lm={};const k=w.toFixed(4);const m=this.lm[k]||(this.lm[k]=new T.ShaderMaterial({side:T.BackSide,uniforms:{w:{value:w},uSunC:LIGHT.uSunC,uSky:LIGHT.uSky},vertexShader:'uniform float w;void main(){vec3 n=normalize(normal);vec4 p=modelMatrix*vec4(position,1.);\n#ifdef USE_INSTANCING\np=modelMatrix*instanceMatrix*vec4(position,1.);\n#endif\nvec3 wn=normalize(mat3(modelMatrix)*n);float d=length(cameraPosition-p.xyz);p.xyz+=wn*w*clamp(d*.22,.5,2.2);gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'uniform vec3 uSunC,uSky;void main(){gl_FragColor=vec4(vec3(.20,.13,.13)*(uSky*.45+uSunC*.35),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));const o=new T.Mesh(geo,m);o.raycast=()=>{};return o}
  box(w,h,d,r=.03,s=3){return new RoundedBoxGeometry(w,h,d,s,Math.min(r,w*.49,h*.49,d*.49))}
  cyl(a,b,h,n=20,open=false){return new T.CylinderGeometry(a,b,h,n,1,open)}
  // 木目
  wood(a,b,c,w=512,h=512,n=60,seed=3){const R=rng(seed),real=this.real;return canvas(w,h,x=>{x.fillStyle=a;x.fillRect(0,0,w,h);for(let i=0;i<(real?n*3:n*.35);i++){const y=R()*h;x.strokeStyle=R()<.5?b:c;x.globalAlpha=real?.05+R()*.22:.35;x.lineWidth=real?.5+R()*2.2:2+R()*3;x.beginPath();const p=R()*7,am=2+R()*7;for(let q=0;q<=w;q+=16){const yy=y+Math.sin(q/w*PI*2*(1+(i%2))+p)*am;q?x.lineTo(q,yy):x.moveTo(q,yy)}x.stroke()}x.globalAlpha=1;if(real)for(let i=0;i<2600;i++){x.fillStyle=R()<.5?'rgba(40,20,5,.07)':'rgba(255,235,200,.06)';x.fillRect(R()*w,R()*h,4+R()*22,1)}})}
}

// ---- 空の時間
const C=h=>new T.Color(h);
export const SKIES={
  day:{name:'ひる',sun:[.45,.80,.42],sc:'#fff1d6',si:3.3,sky:'#cfe3ff',gnd:'#8a8a55',hi:1.75,top:'#3f8fe0',hor:'#cfe8f7',cl:'#ffffff',cs:'#b9c9de',back:[.55,.55,.5],shade:[.74,.76,.93],fog:'#cfe6f2',star:0},
  eve:{name:'ゆうがた',sun:[-.72,.36,.42],sc:'#ffcb9a',si:2.9,sky:'#e9d0d6',gnd:'#8c7462',hi:1.5,top:'#5a62a8',hor:'#ffc58e',cl:'#ffdcb8',cs:'#c9798b',back:[.85,.5,.35],shade:[.70,.62,.86],fog:'#f0b894',star:0},
  night:{name:'よる',sun:[-.35,.80,.45],sc:'#c2d3ff',si:1.5,sky:'#8f9dce',gnd:'#3a4052',hi:1.15,top:'#0b1434',hor:'#2f4377',cl:'#56689c',cs:'#26335f',back:[.35,.42,.75],shade:[.66,.70,1.0],fog:'#24345f',star:1},
  snow:{name:'ゆき',sun:[.40,.75,.50],sc:'#fff4e8',si:2.1,sky:'#dce8f8',gnd:'#b9c4d6',hi:2.0,top:'#94b3d1',hor:'#e6eef5',cl:'#f6f9fc',cs:'#c3cfdd',back:[.55,.58,.65],shade:[.78,.82,.96],fog:'#dfe9f2',star:0}};
const FB=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n1(p);p=p*2.03+7.1;a*=.5;}return s;}`;
export function skyMat(real){return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{uTop:{value:C('#fff')},uHor:{value:C('#fff')},uCl:{value:C('#fff')},uCs:{value:C('#fff')},uSunD:{value:new V3()},uSunK:{value:C('#fff')},uStar:{value:0},uT:{value:0},uReal:{value:real?1:0},uAmt:{value:1}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:FB+`varying vec3 d;uniform vec3 uTop,uHor,uCl,uCs,uSunD,uSunK;uniform float uStar,uT,uReal,uAmt;void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uHor,uTop,pow(clamp(y*1.25,0.,1.),.62));float s=max(dot(v,uSunD),0.);c+=uSunK*(pow(s,mix(900.,500.,uReal))*3.*(1.-uStar*.3)+pow(s,14.)*.16);
   if(uStar>.5){vec2 g=vec2(atan(v.x,v.z)*38.,v.y*46.);vec2 i=floor(g);float r=h1(i);vec2 o=fract(g)-.5-(vec2(h1(i+3.1),h1(i+7.7))-.5)*.7;c+=step(.80,r)*smoothstep(.12,.0,length(o))*(.6+.4*sin(uT*2.+r*90.))*smoothstep(.02,.25,v.y);}
   vec2 q=v.xz/(v.y+.20)*1.15+vec2(uT*.006,0.);float f=fb(q*1.25),f2=fb(q*1.25+uSunD.xz*.28);
   if(uReal>.5){float a=smoothstep(.50,.78,f)*smoothstep(.0,.16,v.y);vec3 k=mix(uCs,uCl,clamp(.55+(f-f2)*3.6,0.,1.));c=mix(c,k,a*.92*uAmt);}
   else{float a=smoothstep(.525,.540,f)*smoothstep(.02,.05,v.y);float l=smoothstep(-.012,.0,f-f2);vec3 k=mix(uCs,uCl,l);k=mix(k,uCl*1.04,smoothstep(.62,.63,f)*.7);c=mix(c,k,a*uAmt);}
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})}
// 空・太陽・パンダの明かりを まとめて切りかえる
export function applySky(w,key,k={}){const s=SKIES[key],u=w.skyM.uniforms;u.uTop.value.set(s.top);u.uHor.value.set(s.hor);u.uCl.value.set(s.cl);u.uCs.value.set(s.cs);u.uStar.value=s.star;u.uSunK.value.set(s.sc);u.uAmt.value=key==='night'?.55:1;
  const sd=new V3(...(k.sun||s.sun)).normalize();u.uSunD.value.copy(new V3(...s.sun).normalize());const si=(k.si??s.si)*(w.real?1.12:1),hi=(k.hi??s.hi)*(w.real?.80:1),sc=C(k.sc||s.sc),sk=C(k.sky||s.sky),gd=C(k.gnd||s.gnd);
  w.sunDir=sd;w.sun.color.copy(sc);w.sun.intensity=si;w.hemi.color.copy(sk);w.hemi.groundColor.copy(gd);w.hemi.intensity=hi;
  const L=LIGHT,v=(a,c,m)=>a.value.set(c.r*m,c.g*m,c.b*m);L.uSun.value.copy(sd);v(L.uSunC,sc,si*.46);v(L.uSky,sk,hi*.46);v(L.uGnd,gd,hi*.46);L.uBack.value.set(-sd.x,.35,-sd.z).normalize();L.uBackC.value.set(...s.back);L.uShade.value.set(...s.shade);
  if(k.panda){const q=k.panda;L.uSun.value.set(...q.dir).normalize();v(L.uSunC,C(q.sc),q.si);v(L.uSky,C(q.sky),q.hi);v(L.uGnd,C(q.gnd),q.hi)}
  if(w.fog)w.fog.color.set(s.fog)}
export function lights(w,ext=6){const s=new T.DirectionalLight('#fff',3);s.castShadow=true;s.shadow.mapSize.set(w.q>1?2048:1536,w.q>1?2048:1536);Object.assign(s.shadow.camera,{left:-ext,right:ext,top:ext,bottom:-ext,near:1,far:40});s.shadow.bias=-.0006;s.shadow.normalBias=.022;s.shadow.radius=w.real?3.2:1.6;w.sun=s;w.hemi=new T.HemisphereLight('#fff','#888',1.5);w.group.add(s,s.target,w.hemi)}
// ブランコのゆれ
export class Swing{constructor(o){Object.assign(this,{type:'swing',label:'ブランコ',w:1.5,ang:0,angV:0,pump:0,busy:null},o)}
  kick(v){this.angV+=v}
  update(dt){const g=9.2/this.len;this.angV+=(-g*sin(this.ang)-this.angV*(this.busy?.10:.55))*dt;if(this.busy&&this.pump>0&&Math.abs(this.ang)<.12&&Math.abs(this.angV)<1.55)this.angV+=Math.sign(this.angV||1)*2.2*dt*this.pump;this.ang+=this.angV*dt;this.ang=max(-1,min(1,this.ang));this.obj.rotation.x=-this.ang}
  seat(o){return o.set(this.x,this.y-this.len*cos(this.ang),0).add(new V3(0,0,this.len*sin(this.ang))).sub(new V3(this.x,0,0)).applyAxisAngle(new V3(0,1,0),this.yaw).add(new V3(this.x,0,this.z))}
  quat(q){return q.setFromAxisAngle(new V3(0,1,0),this.yaw).multiply(new T.Quaternion().setFromAxisAngle(new V3(1,0,0),-this.ang))}
  approach(){return new V3(this.x+sin(this.yaw)*.75,0,this.z+cos(this.yaw)*.75)}}
// 笹のえだ（たべもの）：高さ1、根もとが原点
export function bambooStick(kit){const g=new T.Group(),sg=new T.CylinderGeometry(.017,.022,1,8);sg.translate(0,.5,0);const sm=kit.mat(kit.real?'#7f9a45':'#8fc04e',{rough:.5});const st=new T.Mesh(sg,sm);st.castShadow=true;g.add(st);
  const lm=kit.mat(kit.real?'#4f7a30':'#5fb548',{rough:.6,side:T.DoubleSide});const lg=leafGeo();const ls=[];for(let i=0;i<9;i++){const l=new T.Mesh(lg,lm);l.position.set(0,.34+i*.076,0);l.rotation.set(-.75-(i%3)*.12,i*2.3,0,'YXZ');l.scale.set(.36,.36,.36);l.castShadow=true;l.userData.h=.34+i*.076;g.add(l);ls.push(l)}
  g.userData.leaf=len=>{for(const l of ls){l.visible=(1-l.userData.h)<=len;l.scale.set(.36,.36/Math.max(.3,len),.36)}};return g}
export function leafGeo(){const g=new T.BufferGeometry(),w=.13,P=[0,0,0, w,.0,.28, 0,-.03,.30, -w,.0,.28, w*.75,-.03,.62, 0,-.07,.64, -w*.75,-.03,.62, 0,-.16,1];g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex([0,2,1,0,3,2,1,2,5,1,5,4,2,3,6,2,6,5,4,5,7,5,6,7]);g.computeVertexNormals();return g}
