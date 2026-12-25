// 本物ふうの ときだけ 使う道具：質感の絵、遠くの竹林、足元の影、写真のような ぼけ
import * as T from 'three';
import {rng,canvas,tex} from './kit.js?v=20261225e';
const {sin,cos,PI,max,min,abs,hypot,floor,atan2}=Math;

// つなぎ目のない ゆらぎ（0〜1）
function field(n,cell,oct,seed){const R=rng(seed),out=new Float32Array(n*n);let amp=1,tot=0;for(let o=0;o<oct;o++){const c=cell<<o,g=new Float32Array(c*c);for(let i=0;i<g.length;i++)g[i]=R();for(let y=0;y<n;y++){const v=y/n*c,j=floor(v),b=v-j,s=b*b*(3-2*b);for(let x=0;x<n;x++){const u=x/n*c,i=floor(u),a=u-i,t=a*a*(3-2*a),i1=(i+1)%c,j1=(j+1)%c;out[y*n+x]+=amp*((g[j*c+i]*(1-t)+g[j*c+i1]*t)*(1-s)+(g[j1*c+i]*(1-t)+g[j1*c+i1]*t)*s)}}tot+=amp;amp*=.55}for(let i=0;i<out.length;i++)out[i]/=tot;return out}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>{t=t<0?0:t>1?1:t;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
function pixels(n,f){return canvas(n,n,x=>{const d=x.createImageData(n,n);for(let y=0,i=0;y<n;y++)for(let X=0;X<n;X++,i++){const c=f(X,y,i);d.data[i*4]=c[0];d.data[i*4+1]=c[1];d.data[i*4+2]=c[2];d.data[i*4+3]=255}x.putImageData(d,0,0)})}
// はみ出した分を 反対がわにも描く
const tile=(w,X,Y,m,f)=>{for(const ox of[0,w,-w])for(const oy of[0,w,-w])if(X+ox>-m&&X+ox<w+m&&Y+oy>-m&&Y+oy<w+m)f(X+ox,Y+oy)};

// 地面：土と 草の根もと、かれ葉、小石
export function groundTex(){const n=1024,a=field(n,5,5,11),b=field(n,23,4,12),R=rng(13),soil=hex('#5c4a2e'),dk=hex('#34471d'),md=hex('#56702c');
  const c=pixels(n,(x,y,i)=>{let k=mix(dk,md,(b[i]-.3)*2.2);k=mix(k,soil,(a[i]-.52)*5);const g=(R()-.5)*26;return[k[0]+g,k[1]+g,k[2]+g*.6]});
  const x=c.getContext('2d');x.lineCap='round';
  for(let i=0;i<16000;i++){const X=R()*n,Y=R()*n,k=a[(Y|0)*n+(X|0)];if(k>.58&&R()<.8)continue;const an=R()*7,l=5+R()*13;x.strokeStyle=['#6f8a35','#86a044','#47621f','#98a552','#5d7a2b'][R()*5|0];x.globalAlpha=.45+R()*.45;x.lineWidth=1+R()*1.6;tile(n,X,Y,24,(u,v)=>{x.beginPath();x.moveTo(u,v);x.quadraticCurveTo(u+cos(an)*l*.6,v+sin(an)*l*.6,u+cos(an+.4)*l,v+sin(an+.4)*l);x.stroke()})}
  for(let i=0;i<420;i++){const X=R()*n,Y=R()*n,an=R()*7,l=7+R()*11;x.fillStyle=['#b99a58','#9b7a3e','#c7b072','#7d6434'][R()*4|0];x.globalAlpha=.5+R()*.4;tile(n,X,Y,20,(u,v)=>{x.beginPath();x.ellipse(u,v,l,l*.17,an,0,7);x.fill()})}
  for(let i=0;i<700;i++){const X=R()*n,Y=R()*n,r=1+R()*3.5,k=110+R()*80|0;x.globalAlpha=.8;tile(n,X,Y,8,(u,v)=>{x.fillStyle='rgba(20,15,5,.45)';x.beginPath();x.ellipse(u+1,v+1.6,r,r*.75,0,0,7);x.fill();x.fillStyle=`rgb(${k},${k-8},${k-22})`;x.beginPath();x.ellipse(u,v,r,r*.7,0,0,7);x.fill()})}
  return tex(c,1,1)}

// 踏みかためた土（ふちは 草に まぎれる）
export function dirtTex(){const n=512,a=field(n,7,4,21),b=field(n,48,3,22),R=rng(23),c=canvas(n,n,x=>{const d=x.createImageData(n,n);for(let y=0,i=0;y<n;y++)for(let X=0;X<n;X++,i++){const r=hypot(X-n/2,y-n/2)/(n/2),g=(R()-.5)*34,k=mix(hex('#806440'),hex('#b79a6c'),(b[i]-.35)*2.4);let al=1-(r+(a[i]-.5)*1.1-.38)/.52;al=al<0?0:al>1?1:al;d.data[i*4]=k[0]+g;d.data[i*4+1]=k[1]+g;d.data[i*4+2]=k[2]+g;d.data[i*4+3]=al*(r>.98?0:235)}x.putImageData(d,0,0)});return tex(c)}

// 雪
export function snowTex(){const n=512,a=field(n,6,5,31),R=rng(32);return tex(pixels(n,(x,y,i)=>{const k=mix(hex('#d7e0ee'),hex('#fbfdff'),(a[i]-.3)*2.2),g=R()<.004?30:(R()-.5)*7;return[k[0]+g,k[1]+g,k[2]+g]}),1,1)}

// 木の板（木目は よこ向き）
export function woodTex(c0,c1,seed=41,knots=5){const n=512,w=field(n,3,4,seed),f=field(n,64,2,seed+1),R=rng(seed+2),A=hex(c0),B=hex(c1);
  const c=pixels(n,(x,y,i)=>{const v=y/n*26+w[i]*9,g=abs(sin(v*PI)),k=mix(A,B,Math.pow(g,3)*.48+(w[(i*7)%w.length]-.5)*.32),d=(f[i]-.5)*34+(f[((y*9)%n)*n+(x>>3)]-.5)*30+(R()-.5)*10;return[k[0]+d,k[1]+d,k[2]+d*.8]});
  const g=c.getContext('2d');for(let i=0;i<knots;i++){const X=R()*n,Y=R()*n;for(let r=15;r>0;r-=2.5){g.strokeStyle=`rgba(52,30,12,${.5-r*.022})`;g.lineWidth=2;g.beginPath();g.ellipse(X,Y,r*2.1,r*.8,0,0,7);g.stroke()}}
  return tex(c,1,1)}

// 竹の はだ：たてすじと しみ
export function culmTex(){const n=256,a=field(n,8,4,51),b=field(n,32,2,52),R=rng(53),col=[];for(let i=0;i<n;i++)col.push(R());return tex(pixels(n,(x,y,i)=>{let k=205+(col[x]-.5)*42+(b[i]-.5)*40;const s=(a[i]-.55)*4;const c=mix([k,k,k*.93],[k*.93,k*.85,k*.62],s);return c}),1,1)}

// しっくいの かべ
export function plasterTex(){const n=512,a=field(n,4,3,61),b=field(n,128,2,62);return tex(pixels(n,(x,y,i)=>{const k=238+(a[i]-.5)*20+(b[i]-.5)*34;return[k,k,k]}),3,3)}

// 遠くの 竹林（ぐるりと まわりを かこむ絵）
export function forest(){const W=2048,H=640,R=rng(71);const c=canvas(W,H,x=>{
    const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,'rgba(176,204,170,0)');bg.addColorStop(.2,'rgba(160,190,142,.97)');bg.addColorStop(.62,'#8aa765');bg.addColorStop(1,'#4c6634');x.fillStyle=bg;x.fillRect(0,0,W,H);
    // 奥の層ほど 小さく描いて ひきのばす（どの端末でも ぼける）
    for(const[sc,n,cols,leaf,wd,top]of[[.18,420,['#8fae78','#9dbb86','#7f9f66'],900,9,.22],[.3,230,['#77974e','#8dab5e','#66863f'],700,13,.14],[.5,100,['#5f7f35','#779643','#4d6b2a','#8a9c48'],520,17,.05]]){
      const l=canvas(W*sc|0,H*sc|0,g=>{g.scale(sc,sc);const wrap=(X,f)=>{f(X);if(X<120)f(X+W);if(X>W-120)f(X-W)};
        for(let i=0;i<n;i++){const X=R()*W,lean=(R()-.5)*46,w=wd*(.5+R()*.8),y0=H*(top+R()*.3),col=cols[R()*cols.length|0];wrap(X,u=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(u,H);g.quadraticCurveTo(u+lean*.2,H*.55,u+lean,y0);g.stroke();g.lineWidth=w*.22;g.strokeStyle='rgba(235,245,200,.45)';g.beginPath();g.moveTo(u-w*.25,H);g.quadraticCurveTo(u+lean*.2-w*.25,H*.55,u+lean-w*.25,y0);g.stroke();g.strokeStyle='rgba(30,45,15,.5)';g.lineWidth=3/1;for(let y=H-30;y>y0;y-=62){const t=(H-y)/(H-y0);g.beginPath();g.moveTo(u+lean*t*t-w*.6,y);g.lineTo(u+lean*t*t+w*.6,y);g.stroke()}})}
        for(let i=0;i<leaf;i++){const X=R()*W,Y=H*(top+.02+Math.pow(R(),1.5)*.62),an=(R()-.5)*1.8+(R()<.5?.6:2.5),col=cols[R()*cols.length|0];for(let k=0;k<4;k++){const a=an+(k-1.5)*.42,L=wd*1.5+R()*wd*1.6,dx=(R()-.5)*20;wrap(X+dx,u=>{g.fillStyle=col;g.beginPath();g.ellipse(u+cos(a)*L*.5,Y+sin(a)*L*.5,L*.55,L*.11,a,0,7);g.fill()})}}
        for(let i=0;i<n*1.6;i++){const X=R()*W,Y=H*(.86+R()*.14);wrap(X,u=>{g.fillStyle=cols[R()*cols.length|0];g.beginPath();g.ellipse(u,Y,30+R()*50,14+R()*30,0,0,7);g.fill()})}});
      x.imageSmoothingQuality='high';x.drawImage(l,0,0,W,H)}
    // こもれび
    for(let i=0;i<260;i++){const X=R()*W,Y=H*(.2+R()*.55),r=3+R()*13,g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'rgba(245,255,215,.55)');g.addColorStop(.7,'rgba(240,255,200,.28)');g.addColorStop(1,'rgba(240,255,200,0)');x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2)}
    x.globalCompositeOperation='destination-out';const f=x.createLinearGradient(0,0,0,H*.2);f.addColorStop(0,'rgba(0,0,0,1)');f.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=f;x.fillRect(0,0,W,H*.2)});
  const t=tex(c);t.wrapS=T.RepeatWrapping;t.repeat.x=-2;const m=new T.MeshBasicMaterial({map:t,side:T.BackSide,transparent:true,depthWrite:false,fog:false});const e=new T.Mesh(new T.CylinderGeometry(27,27,15,64,1,true),m);e.position.y=5.2;e.renderOrder=-7;return e}

// まどの外の まち（night=あかり）
export function cityTex(night){const W=1024,H=640,R=rng(81);return tex(canvas(W,H,x=>{const g=x.createLinearGradient(0,0,0,H);if(night){g.addColorStop(0,'#0c1533');g.addColorStop(1,'#2c3b6c')}else{g.addColorStop(0,'#8db8e4');g.addColorStop(.7,'#dbeaf6');g.addColorStop(1,'#eef1ee')}x.fillStyle=g;x.fillRect(0,0,W,H);
    if(!night)for(let i=0;i<60;i++){const X=R()*W,Y=R()*H*.4,r=20+R()*70,q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(X-r,Y-r,r*2,r*2)}
    for(const[base,hs,cols]of[[.42,.20,['#a9bccd','#b7c6d4','#9db0c4']],[.56,.22,['#cfc6b6','#9fa9b4','#c2b7a8','#8e99a6','#d8d4ca']]]){for(let X=-20;X<W;){const w=50+R()*110,h=H*(base-R()*hs),col=night?'#141c38':cols[R()*cols.length|0];x.fillStyle=col;x.fillRect(X,h,w,H-h);x.fillStyle='rgba(0,0,0,.16)';x.fillRect(X+w*.8,h,w*.2,H-h);const lit=R();for(let y=h+10;y<H;y+=22)for(let u=X+8;u<X+w-14;u+=17){if(night){if(R()<.22){x.fillStyle=R()<.7?'#ffd98a':'#cfe4ff';x.fillRect(u,y,9,11)}}else{x.fillStyle=lit<.5?'rgba(52,70,92,.55)':'rgba(120,150,180,.55)';x.fillRect(u,y,9,12)}}X+=w+4}}
    for(let i=0;i<520;i++){const X=R()*W,Y=H*(.80+R()*.22),r=10+R()*30;x.fillStyle=night?'#0b1622':['#4d6b38','#668543','#3b552c','#7a9650'][R()*4|0];x.beginPath();x.arc(X,Y,r,0,7);x.fill()}}))}

// 足元の影：体の各部の真下に 落とす
const PARTS=[['hips',.46,.80],['chest',.42,.66],['head',.34,.46],['handL',.17,.78],['handR',.17,.78],['footL',.20,.82],['footR',.20,.82]];
export class Shadows{
  constructor(statics=[]){const N=this.N=8*(PARTS.length+2)+statics.length;const g=new T.PlaneGeometry(2,2);g.rotateX(-PI/2);this.a=new T.InstancedBufferAttribute(new Float32Array(N*2),2);g.setAttribute('aA',this.a);
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'attribute vec2 aA;varying vec2 q;varying vec2 a;void main(){q=uv*2.-1.;a=aA;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;varying vec2 a;void main(){float r=mix(length(q),max(abs(q.x),abs(q.y)),a.y);float k=1.-smoothstep(mix(.28,.62,a.y),1.,r);gl_FragColor=vec4(.010,.007,.004,min(.93,a.x*k*(1.3-.3*a.y)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
    this.m=new T.InstancedMesh(g,m,N);this.m.frustumCulled=false;this.m.renderOrder=1;this.M=new T.Matrix4();this.q=new T.Quaternion();this.v=new T.Vector3();this.s=new T.Vector3();this.p=new T.Vector3();this.Y=new T.Vector3(0,1,0);
    this.base=N-statics.length;statics.forEach(([x,y,z,rx,rz,ry,al],i)=>this.put(this.base+i,x,y,z,rx,rz,ry,al,1))}
  put(i,x,y,z,rx,rz,ry,al,box=0){this.M.compose(this.p.set(x,y,z),this.q.setFromAxisAngle(this.Y,ry),this.s.set(rx,1,rz));this.m.setMatrixAt(i,this.M);this.a.array[i*2]=al;this.a.array[i*2+1]=box;this.m.instanceMatrix.needsUpdate=this.a.needsUpdate=true}
  update(brains,w){const v=this.v,sd=w.sunDir,ang=atan2(sd.x,sd.z),lx=-sd.x/max(.45,sd.y),lz=-sd.z/max(.45,sd.y),night=(w.skyKey==='night'?.75:1)*(w.shK||1),n=PARTS.length+2;
    for(let i=0;i<8;i++){const b=brains[i];if(!b){for(let k=0;k<n;k++)this.put(i*n+k,0,-9,0,0,0,0,0);continue}const p=b.p,sz=p.size,B=p.b.bones;
      PARTS.forEach(([name,r,al],k)=>{B[name].getWorldPosition(v);const g=w.H(v.x,v.z),h=max(0,v.y-g-r*sz*1.1),f=max(0,1-h/1.4),R=r*sz*(1.1+h*.9);this.put(i*n+k,v.x,g+.028+k*.0005,v.z,R,R,0,al*f*f*night)});
      B.chest.getWorldPosition(v);const g=w.H(v.x,v.z),h=max(0,v.y-g-.35*sz),f=max(0,1-h/2.2);
      // ひろがる うすい影と、日と反対がわへ のびる影
      this.put(i*n+n-2,v.x,g+.025,v.z,1.0*sz*(1+h*.4),1.0*sz*(1+h*.4),0,.55*f*night);
      const d=(.62*sz+h*.6),x=v.x+lx*d,z=v.z+lz*d;this.put(i*n+n-1,x,w.H(x,z)+.02,z,.55*sz,1.05*sz*(1+h*.2),ang,.70*f*night)}}
}

// 写真のような ぼけ：手前の パンダに ピントを合わせ、奥を やわらかく する
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COC=`uniform sampler2D tD;uniform float uNear,uFar,uFocus,uMargin,uRange;
float coc(vec2 u){float d=texture2D(tD,u).x;float z=uNear*uFar/(uFar-d*(uFar-uNear));float f=clamp((z-uFocus-uMargin)/uRange,0.,1.);float n=clamp((uFocus*.55-z)/(uFocus*.4),0.,1.)*.6;return max(f,n);}`;
export class Post{
  constructor(R){this.R=R;const u={tC:{value:null},tD:{value:null},tB:{value:null},uNear:{value:.1},uFar:{value:100},uFocus:{value:5},uMargin:{value:1},uRange:{value:5},uPx:{value:new T.Vector2()}};this.u=u;
    this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});this.rt.depthTexture=new T.DepthTexture(4,4);this.half=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false});
    this.blur=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:COC+`varying vec2 vU;uniform sampler2D tC;uniform vec2 uPx;
void main(){float c=coc(vU);vec3 s=texture2D(tC,vU).rgb;float w=1.;float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832;
 for(int i=1;i<28;i++){float r=sqrt(float(i)/28.),t=float(i)*2.39996+a*.15;vec2 u=vU+vec2(cos(t),sin(t))*r*c*uPx;float k=coc(u);float q=smoothstep(0.,.25,k)+.001;s+=texture2D(tC,u).rgb*q;w+=q;}
 gl_FragColor=vec4(s/w,c);}`});
    this.comp=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:COC+`varying vec2 vU;uniform sampler2D tC,tB,tA;uniform vec2 uPx;uniform float uAo,uTm;
void main(){float c=coc(vU);vec3 s=texture2D(tC,vU).rgb;vec2 h=uPx*.09;vec3 b=(texture2D(tB,vU+vec2(h.x,h.y)).rgb+texture2D(tB,vU-h).rgb+texture2D(tB,vU+vec2(-h.x,h.y)).rgb+texture2D(tB,vU+vec2(h.x,-h.y)).rgb)*.25;
 vec3 col=mix(s,b,smoothstep(.04,.30,c));float l=dot(col,vec3(.2126,.7152,.0722));col=max(vec3(0.),mix(vec3(l),col,1.07));vec2 q=vU-.5;col*=1.-dot(q,q)*.42;
 if(uAo>0.){vec2 t=1.6/vec2(textureSize(tA,0));float a=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)a+=texture2D(tA,vU+vec2(i,j)*t).r;a/=9.;col*=mix(1.,a,uAo*(1.-c*.6));col*=1.+(fract(sin(dot(gl_FragCoord.xy+fract(uTm)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.055;}
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
    u.tA={value:null};u.uAo={value:0};u.uK={value:new T.Vector2()};u.uTm={value:0};this.ar=new T.WebGLRenderTarget(4,4,{depthBuffer:false});
    this.aom=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:`varying vec2 vU;uniform sampler2D tD;uniform float uNear,uFar;uniform vec2 uK;
float Z(vec2 u){float d=texture2D(tD,u).x;return uNear*uFar/(uFar-d*(uFar-uNear));}vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.)*uK*z,-z);}
void main(){vec3 p=P(vU);vec2 e=vec2(dFdx(vU.x),dFdy(vU.y));vec3 a=P(vU+vec2(e.x,0.))-p,b=p-P(vU-vec2(e.x,0.)),c=P(vU+vec2(0.,e.y))-p,d=p-P(vU-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float r0=.42,s=0.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;vec2 k=r0/(uK*-p.z*2.);k=min(k,vec2(.12));
 for(int i=0;i<12;i++){float q=(float(i)+.5)/12.,t=float(i)*2.39996+j;vec3 v=P(vU+vec2(cos(t),sin(t))*q*k)-p;float l=dot(v,v);float f=max(0.,1.-l/(r0*r0));s+=f*max(0.,dot(v,n)-.012*-p.z*.25)/(sqrt(l)+.02);}
 gl_FragColor=vec4(clamp(1.-s/12.*2.6,0.,1.));}`});
    this.scene=new T.Scene();this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.comp);this.quad.frustumCulled=false;this.scene.add(this.quad);this.sz=new T.Vector2()}
  render(scene,cam,focus,o,ao=0,t=0){const R=this.R,u=this.u;R.getDrawingBufferSize(this.sz);const w=this.sz.x|0,h=this.sz.y|0;if(this.rt.width!==w||this.rt.height!==h){this.rt.setSize(w,h);this.half.setSize(max(1,w>>1),max(1,h>>1));this.ar.setSize(max(1,w>>1),max(1,h>>1))}
    u.uNear.value=cam.near;u.uFar.value=cam.far;u.uFocus.value=focus;u.uMargin.value=focus*o[0]+o[1];u.uRange.value=focus*o[2]+o[3];const px=h*.013;u.uPx.value.set(px/w,px/h);
    R.setRenderTarget(this.rt);R.render(scene,cam);u.tC.value=this.rt.texture;u.tD.value=this.rt.depthTexture;u.tB.value=u.tA.value=null;u.uAo.value=ao;u.uTm.value=t;if(ao){u.uK.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5]);this.quad.material=this.aom;R.setRenderTarget(this.ar);R.render(this.scene,this.cam)}
    this.quad.material=this.blur;R.setRenderTarget(this.half);R.render(this.scene,this.cam);u.tB.value=this.half.texture;u.tA.value=this.ar.texture;this.quad.material=this.comp;R.setRenderTarget(null);R.render(this.scene,this.cam)}
}
