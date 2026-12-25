// パンダの動き：姿勢（骨の角度）をなめらかにまぜ、床にのせ、顔とぽよぽよを足す
import * as T from 'three';
import {Body,clamp,lerp,smooth} from './body.js?v=20261225d';
const {sin,cos,PI,max,min,abs,random,exp,hypot,atan2}=Math,DG=PI/180,V3=T.Vector3,Q=T.Quaternion;
// 姿勢：[x,y,z]度。x＋=前にたおす（足は後ろへ）。arm/fore/hand/leg/shin/foot は左の値で、右は左右反対になる
const P=(o,sq=1)=>(o.sq=sq,o);
export const POSE={
  stand:P({neck:[4,0,0],head:[8,0,0]}),
  sit:P({hips:[-66,0,0],spine:[6,0,0],chest:[12,0,0],neck:[22,0,0],head:[22,0,0],arm:[14,0,8],fore:[-26,0,-16],hand:[14,0,0],leg:[-2,-12,30],shin:[-2,0,-8],foot:[-10,0,0],tail:[90,0,0]},.66),
  eat:P({hips:[-68,0,0],spine:[6,0,0],chest:[12,0,0],neck:[22,0,0],head:[24,0,0],arm:[-14,0,8],fore:[-72,0,-42],hand:[-24,0,-10],leg:[-2,-12,32],shin:[-6,0,-10],foot:[-8,0,0],tail:[90,0,0]},.66),
  lean:P({hips:[-98,0,0],spine:[16,0,0],chest:[16,0,0],neck:[26,0,0],head:[34,0,0],arm:[-6,0,14],fore:[-70,0,-40],hand:[-20,0,0],leg:[10,-10,36],shin:[4,0,-10],foot:[-6,0,0],tail:[90,0,0]},.72),
  curl:P({hips:[0,0,0],spine:[30,0,0],chest:[34,0,0],neck:[40,0,0],head:[44,0,0],arm:[8,0,-8],fore:[-60,0,0],hand:[20,0,0],leg:[-58,0,8],shin:[52,0,0],foot:[10,0,0],tail:[20,0,0]}),
  back:P({hips:[-170,0,0],spine:[10,0,0],chest:[14,0,0],neck:[30,0,0],head:[36,0,0],arm:[-14,0,20],fore:[-40,0,-20],hand:[-20,0,0],leg:[-14,0,28],shin:[20,0,-14],foot:[-10,0,0],tail:[80,0,0]},.8),
  belly:P({hips:[4,0,0],spine:[-4,0,0],chest:[-2,0,0],neck:[8,0,0],head:[6,0,0],arm:[-72,0,42],fore:[-8,0,-16],hand:[70,0,0],leg:[66,0,40],shin:[16,0,-8],foot:[76,0,0],tail:[0,0,0]}),
  side:P({hips:[-14,0,-84],spine:[14,0,0],chest:[12,0,0],neck:[20,0,0],head:[20,0,8],arm:[-26,0,4],fore:[-44,0,0],hand:[10,0,0],leg:[-34,0,6],shin:[34,0,0],foot:[0,0,0]}),
  hang:P({hips:[-66,0,0],spine:[6,0,0],chest:[6,0,0],neck:[22,0,0],head:[22,0,0],arm:[12,0,24],fore:[-26,0,-6],hand:[30,0,0],leg:[24,0,16],shin:[-14,0,0],foot:[22,0,0],tail:[60,0,0]},.86),
  up:P({hips:[-76,0,0],spine:[4,0,0],chest:[2,0,0],neck:[28,0,0],head:[32,0,0],arm:[-54,0,20],fore:[-26,0,-10],hand:[-10,0,0],leg:[64,0,8],shin:[12,0,0],foot:[-2,0,0],tail:[60,0,0]},.8),
  shy:P({hips:[-62,0,0],spine:[10,0,0],chest:[18,0,0],neck:[30,0,0],head:[40,0,0],arm:[-40,0,2],fore:[-86,0,-34],hand:[-20,0,0],leg:[-6,-12,26],shin:[-4,0,-8],foot:[-8,0,0],tail:[90,0,0]},.64),
  swing:P({hips:[-76,0,0],spine:[6,0,0],chest:[12,0,0],neck:[22,0,0],head:[30,0,0],arm:[-72,0,34],fore:[-52,0,-4],hand:[-10,0,0],leg:[-2,0,14],shin:[18,0,0],foot:[-6,0,0],tail:[90,0,0]},.68),
  slide:P({hips:[-80,0,0],spine:[6,0,0],chest:[10,0,0],neck:[24,0,0],head:[32,0,0],arm:[-74,0,46],fore:[-34,0,0],hand:[-10,0,0],leg:[-4,0,24],shin:[2,0,0],foot:[-14,0,0],tail:[90,0,0]},.68),
  climb:P({hips:[-86,0,0],spine:[4,0,0],chest:[4,0,0],neck:[8,0,0],head:[8,0,0],arm:[-46,0,24],fore:[-14,0,-36],hand:[4,0,0],leg:[-14,0,34],shin:[34,0,-30],foot:[0,0,0],tail:[70,0,0]},.75),
  hug:P({hips:[-146,0,0],spine:[20,0,0],chest:[22,0,0],neck:[26,0,0],head:[32,0,0],arm:[-22,0,22],fore:[-34,0,-46],hand:[0,0,0],leg:[-30,0,28],shin:[-18,0,-40],foot:[-6,0,0],tail:[80,0,0]},.75),
  type:P({hips:[-60,0,0],spine:[8,0,0],chest:[16,0,0],neck:[22,0,0],head:[24,0,0],arm:[-14,0,2],fore:[-26,0,-10],hand:[30,0,0],leg:[-2,-12,36],shin:[-4,0,-8],foot:[-10,0,0],tail:[90,0,0]},.68),
  flop:P({hips:[2,0,0],spine:[0,0,0],chest:[4,0,0],neck:[16,0,0],head:[12,0,0],arm:[24,0,30],fore:[10,0,-10],hand:[56,0,0],leg:[72,0,34],shin:[12,0,0],foot:[70,0,0]}),
  peek:P({hips:[-76,0,0],spine:[6,0,0],chest:[8,0,0],neck:[24,0,0],head:[26,0,0],arm:[-72,0,14],fore:[-40,0,-8],hand:[70,0,0],leg:[10,0,10],shin:[0,0,0],foot:[0,0,0],tail:[90,0,0]},.75)
};
const PAIR=['arm','fore','hand','leg','shin','foot'],NAMES=['hips','spine','chest','neck','head','tail',...PAIR.flatMap(k=>[k+'L',k+'R']),'earL','earR'];
const eu=new T.Euler(0,0,0,'YXZ'),qe=(x,y,z,o=new Q())=>o.setFromEuler(eu.set(x*DG,y*DG,z*DG,'YXZ'));
const get=(p,n)=>{if(p[n])return p[n];const b=n.slice(0,-1),s=n[n.length-1];if((s==='L'||s==='R')&&p[b]){const a=p[b];return s==='L'?a:[a[0],-a[1],-a[2]]}return[0,0,0]};
// アニメ版は手足がみじかいので、上げすぎないようにする
const table=lim=>{const R={};for(const k in POSE){const o=R[k]={};for(const n of NAMES){const a=[...get(POSE[k],n)];if(lim){if(n.startsWith('arm')&&a[0]<-44)a[0]=-44+(a[0]+44)*.3;if(n.startsWith('leg')&&a[0]>40)a[0]=40+(a[0]-40)*.5}o[n]=qe(...a)}o.sq=lim?lerp(1,POSE[k].sq,.35):POSE[k].sq}return R};
const POSEQS={real:table(0),anime:table(1)};
const q1=new Q(),q2=new Q(),v1=new V3(),v2=new V3(),X=new V3(1,0,0),Y=new V3(0,1,0),Z=new V3(0,0,1);

export class Panda{
  constructor(D,o={}){this.b=new Body(D,o);this.o=o;this.root=new T.Group();this.sq=new T.Group();this.root.add(this.sq);this.sq.add(this.b.root);this.size=o.size??1;this.root.scale.setScalar(this.size);
    this.real=D.kind==='real';this.PQ=POSEQS[D.kind];this.q={};for(const n of NAMES)this.q[n]=this.PQ.sit[n].clone();this.sp=.66;this.kSink=.035;this.pose='sit';this.rate=7;this.add={};this.flip=0;this.roll=0;this.yaw=random()*7;this.pos=new V3();this.air=0;this.groundY=0;this.H=null;this.up=new V3(0,1,0);
    this.t=random()*50;this.jx=0;this.jv=0;this.bx=0;this.bv=0;this.look=null;this.hy=0;this.hp=0;this.hr=0;this.blinkT=1+random()*3;this.bl=0;this.F={open:1,happy:0,sleep:0,gyu:0,star:0,jaw:0,tongue:0,blush:.5};this.face={};this.gait=0;this.cyc=random();this.v=0;this.run=0;this.touch=0;this.tv=new V3();this.anchor=null;this.tilt=0;this.low=0;this.fp=new Float32Array(D.foot.length*3);this.hold=null;this.breath=1;this.earF=0;this.first=true;this.ph=random()*9;this.lookK=1}
  // ぽよん
  bump(v){this.jv+=v;this.bv+=v*.05}
  set(p,rate=7){this.pose=p;this.rate=rate}
  off(n,x,y,z){const a=this.add[n]||(this.add[n]=[0,0,0]);a[0]+=x;a[1]+=y;a[2]+=z;if(PAIR.includes(n.slice(0,-1)));}
  both(n,x,y,z){this.off(n+'L',x,y,z);this.off(n+'R',x,-y,-z)}
  update(dt){const t=this.t+=dt,b=this.b,B=b.bones,A=this.add,real=this.real;
    // ---- よちよち歩き・走り
    const mv=this.v>.05,gk=1-exp(-dt*8);this.gait+=((mv?1:0)-this.gait)*gk;const g=this.gait;
    if(g>.01){const st=(real?.80:.46)*this.size*(1+this.run*.75);if(mv)this.cyc+=dt*this.v/st;const w=this.cyc*PI*2,r=this.run,am=lerp(25,40,r);
      const leg=(n,m,s,ph)=>{const p=w+ph,sw=sin(p),lf=max(0,cos(p));this.off(n+s,-sw*am*g*(n==='leg'?1:.92),0,0);this.off(m+s,lf*(n==='leg'?44:-40)*g*(1+r*.3),0,0);this.off((n==='leg'?'foot':'hand')+s,(sw*am*.8+(n==='leg'?-lf*30:lf*46))*g,0,0)};
      const o=r>.5?[0,.4,PI,PI+.4]:[0,PI,PI*.5,PI*1.5];leg('leg','shin','L',o[0]);leg('leg','shin','R',o[1]);leg('arm','fore','L',o[2]);leg('arm','fore','R',o[3]);
      const wd=(1-r)*(this.sway||1);this.off('hips',r*9*sin(w+.6)*g,wd*7*sin(w)*g,wd*7*cos(w)*g);this.off('chest',-r*16*sin(w)*g,-wd*9*sin(w)*g,-wd*5*cos(w)*g);this.off('head',r*7*sin(w)*g+3*sin(w*2)*g*wd,0,-wd*5*cos(w+.4)*g)}
    // ---- 息
    const br=sin(t*(this.F.sleep>.5?1.5:2.3)+this.ph);this.off('chest',-1.3*br*(this.brK??1),0,0);
    // ---- 見る
    const hb=B.head;let ty=0,tp=0;const L=this.look;if(L&&this.lookK>0){hb.parent.getWorldQuaternion(q1);q1.multiply(this.PQ[this.pose].head);v1.copy(L).sub(hb.getWorldPosition(v2)).applyQuaternion(q1.invert());ty=clamp(atan2(v1.x,v1.z)/DG,-90,90);tp=clamp(-atan2(v1.y,hypot(v1.x,v1.z))/DG,-50,45)}
    const kl=1-exp(-dt*5),ly=clamp(ty,-58,58)*.85*this.lookK,lp=tp*.8*this.lookK;this.hy+=(ly-this.hy)*kl;this.hp+=(lp-this.hp)*kl;this.hr+=(this.tilt-this.hr)*kl;
    // ---- 姿勢をまぜる
    const k=this.first?1:1-exp(-dt*this.rate*(this.rateK||1)),PQ=this.PQ[this.pose];this.first=false;
    for(const n of NAMES){this.q[n].slerp(PQ[n],k);B[n].quaternion.copy(this.q[n]);const a=A[n];if(a)B[n].quaternion.multiply(qe(a[0],a[1],a[2],q1))}
    q1.setFromAxisAngle(Y,this.hy*DG*.35);q2.setFromAxisAngle(X,this.hp*DG*.3);B.neck.quaternion.multiply(q1).multiply(q2);qe(this.hp*.7,this.hy*.65,this.hr,q1);B.head.quaternion.multiply(q1);
    this.sp+=(PQ.sq-this.sp)*k;for(const n of['spine','chest','neck'])B[n].position.copy(B[n].userData.r).multiplyScalar(n==='neck'?lerp(1,this.sp,.5):this.sp);
    this.earF*=exp(-dt*5);const ef=this.earF*sin(t*38);B.earL.quaternion.setFromAxisAngle(Z,ef*.3);B.earR.quaternion.setFromAxisAngle(Z,-ef*.3);
    if(this.flip||this.roll){q1.setFromAxisAngle(X,this.flip);q2.setFromAxisAngle(Z,this.roll);B.hips.quaternion.premultiply(q2).premultiply(q1)}
    this.add={};
    // ---- ばね（ぽよん）
    this.jv+=(-210*this.jx-9*this.jv)*dt;this.jx=clamp(this.jx+this.jv*dt,-.26,.24);this.bv+=(-260*this.bx-7*this.bv)*dt;this.bx=clamp(this.bx+this.bv*dt,-.03,.035);
    this.sq.scale.set(1+this.jx*.55,1-this.jx,1+this.jx*.55);b.u.uBreath.value=(real?.010:.007)*br*this.breath+this.bx+(b.o_fat||0);
    // ---- 位置：からだの中心を原点にのせ、いちばん低い点を床に合わせる
    const h=B.hips;h.position.set(0,0,0);this.root.position.set(0,0,0);this.root.rotation.set(0,0,0);this.root.scale.setScalar(1);const sx=this.sq.scale.x,sy=this.sq.scale.y;this.sq.scale.set(1,1,1);this.root.updateMatrixWorld(true);b.skel.update();
    const c=v1.setFromMatrixPosition(B.chest.matrixWorld).multiplyScalar(.5);let ox=-c.x,oz=-c.z,oy;const N=b.D.foot.length;b.points(b.D.foot,this.fp);
    q2.setFromUnitVectors(Y,this.up);q1.setFromAxisAngle(Y,this.yaw);q2.multiply(q1);
    if(this.anchor){oy=0;if(this.anchor.center){oy=-c.y}else if(this.anchor.stand){let m=1e9;for(let i=0;i<N;i++)m=min(m,this.fp[i*3+1]);oy=-m}else{ox=0;oz=0;let m=1e9;for(let i=0;i<N;i++){const x=this.fp[i*3],y=this.fp[i*3+1],z=this.fp[i*3+2];if(hypot(x,z)<.26&&y<m)m=y}oy=-m}}
    else if(this.H&&this.air<.02){let m=-1e9;const s=this.size;for(let i=0;i<N;i++){v2.set((this.fp[i*3]+ox)*s,this.fp[i*3+1]*s*sy,(this.fp[i*3+2]+oz)*s).applyQuaternion(q2);const gy=this.H(this.pos.x+v2.x,this.pos.z+v2.z)-this.pos.y;m=max(m,gy-v2.y)}oy=m/s/sy-this.kSink}
    else{let m=1e9;for(let i=0;i<N;i++)m=min(m,this.fp[i*3+1]);oy=-m}
    if(this.kb){oy+=this.kb}
    h.position.set(ox,oy,oz);this.sq.scale.set(sx,sy,sx);this.root.scale.setScalar(this.size);this.root.position.copy(this.pos);this.root.position.y+=this.air;this.root.quaternion.copy(q2);
    {const f=b.u.uFloor.value;if(this.anchor||this.air>.02||!this.H)f.set(0,1,0,99);else f.set(this.up.x,this.up.y,this.up.z,-(this.up.x*this.pos.x+this.up.y*this.pos.y+this.up.z*this.pos.z)-.004)}
    if(this.anchor){this.root.position.copy(this.anchor.p);this.root.quaternion.copy(this.anchor.q)}
    this.root.updateMatrixWorld(true);b.skel.update();
    // ---- 顔
    const F=this.F,f=this.face,kf=1-exp(-dt*16);for(const n of['open','happy','sleep','gyu','star','jaw','tongue','blush']){const d=n==='open'?1:n==='blush'?(this.blushD??.45):0;F[n]+=((f[n]??d)*(n==='open'?(this.openD||1):1)-F[n])*(n==='jaw'?1-exp(-dt*26):kf)}
    this.blinkT-=dt;if(this.blinkT<0){this.blinkT=1.8+random()*3.6;this.bl=.17}this.bl-=dt;const bk=this.bl>0?1-sin(PI*clamp(this.bl/.17)):1;
    const rx=clamp((ty-this.hy)/45,-1,1),ry=clamp(-(tp-this.hp)/40,-1,1);Object.assign(b.f,F,{open:F.open*bk,gx:L?rx:0,gy:L?ry:0,mouth:f.mouth||'w'});b.drawFace();
    // さわったところの毛
    const u=b.u.uTouch.value;u.w+=((this.touch>0?1:0)-u.w)*(1-exp(-dt*(this.touch>0?14:2.2)));this.touch-=dt;b.u.uTouchV.value.lerp(this.tv,1-exp(-dt*10))}
  bone(n,x=0,y=0,z=0,o=new V3()){const i=this.b.D.j.bones.findIndex(q=>q.n===n),h=this.b.D.j.bones[i].h;return o.set(x,y,z).applyMatrix4(this.b.bones[n].matrixWorld)}
  mouth(o=new V3()){const j=this.b.D.j,h=j.bones[4].h;return o.set(j.nose[0]-h[0],j.nose[1]-h[1]-(this.real?.055:.06),j.nose[2]-h[2]-.01).applyMatrix4(this.b.bones.head.matrixWorld)}
  headPos(o=new V3()){const j=this.b.D.j,h=j.bones[4].h;return o.set(j.HC[0]-h[0],j.HC[1]-h[1],j.HC[2]-h[2]).applyMatrix4(this.b.bones.head.matrixWorld)}
  paw(s,o=new V3()){const r=this.real;return o.set(0,r?-.05:-.04,r?.10:.06).applyMatrix4(this.b.bones['hand'+s].matrixWorld)}
  center(o=new V3()){return o.setFromMatrixPosition(this.b.bones.spine.matrixWorld)}
  dispose(){this.root.removeFromParent();this.b.dispose()}
}
