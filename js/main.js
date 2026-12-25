// ただただパンダ：全体の進行、さわる操作、カメラ、設定
import * as T from 'three';
import {loadBody,GL,LIGHT,clamp,lerp,smooth} from './body.js?v=20261225e';
import {Panda} from './act.js?v=20261225e';
import {Brain} from './brain.js?v=20261225e';
import {Garden} from './garden.js?v=20261225e';
import {Desk} from './desk.js?v=20261225e';
import {Fx} from './fx.js?v=20261225e';
import {CREW} from './crew.js?v=20261225e';
import {wear} from './wear.js?v=20261225e';
import {loadRoom} from './room.js?v=20261225e';
import {Post} from './real.js?v=20261225e';
import {Sound} from './audio.js?v=20261225e';
import {Kit,bambooStick,canvas,tex} from './kit.js?v=20261225e';
const {sin,cos,PI,max,min,abs,random,hypot,exp,atan2}=Math,V3=T.Vector3,Q=T.Quaternion,$=s=>document.querySelector(s),V='?v=20261225e';
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('tadapan.'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('tadapan.'+k,JSON.stringify(v))}catch{}};
const qs=new URLSearchParams(location.search);
const S={place:load('place','garden'),look:load('look','anime'),sky:load('sky','day'),num:load('num',6),wearanime:load('wearanime',false),wearreal:load('wearreal',false),snd:load('snd',true),mus:load('mus',true)};
for(const k of['place','look','sky'])if(qs.get(k))S[k]=qs.get(k);if(qs.get('num'))S.num=+qs.get('num');
if(!['garden','desk'].includes(S.place))S.place='garden';if(!['anime','real'].includes(S.look))S.look='anime';if(!['day','eve','night','snow'].includes(S.sky))S.sky='day';S.num=clamp(S.num|0||6,1,8);

const cv=$('#cv');let R;
try{R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});if(!R.capabilities.isWebGL2)throw 0}catch(e){$('#load').textContent='この端末では 3Dを ひょうじできませんでした';throw e}
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const small=min(screen.width,screen.height)<560,Qy=small?1:2;let pr=min(devicePixelRatio,small?2:1.75);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.08,220);
const sim={brains:[],balls:[],foods:[],camPos:cam.position,scene,snd:new Sound(),world:null,fx:null,auto:false,follow:null};sim.snd.on=S.snd;sim.snd.music=S.mus;sim.fx=new Fx(scene);

// 本物ふうは 奥を ぼかして 描く
let post=null;
function draw(){const w=sim.world;if(w&&w.dof&&R.extensions.has('EXT_color_buffer_float')){if(!post)post=new Post(R);post.render(scene,cam,cam.position.distanceTo(ctl.target),w.dof,w.ao||0,GL.uT.value)}else R.render(scene,cam)}
// ---- 場面をつくる
let env=null,building=0,kit=null;
function envMap(){const p=new T.PMREMGenerator(R),s=new T.Scene(),g=new T.SphereGeometry(10,24,16),m=new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;void main(){vec3 v=normalize(d);vec3 c=mix(vec3(.30,.27,.20),vec3(.75,.85,1.),smoothstep(-.2,.5,v.y));c+=vec3(3.,2.8,2.4)*smoothstep(.80,.92,dot(v,normalize(vec3(.5,.7,.5))));c+=vec3(1.2)*step(abs(v.x+.55),.22)*step(abs(v.y-.35),.25)*step(v.z,0.);gl_FragColor=vec4(c,1.);}'});s.add(new T.Mesh(g,m));const t=p.fromScene(s,.02).texture;p.dispose();return t}
function drop(o){o.traverse(x=>{if(x.geometry)x.geometry.dispose();for(const m of[].concat(x.material||[])){if(m.map)m.map.dispose();m.dispose()}if(x.shadow&&x.shadow.map)x.shadow.map.dispose()})}
async function build(){const my=++building;$('#load').hidden=false;$('#load').textContent='パンダを よんでいます…';let D;
  let A=null;
  try{[D,A]=await Promise.all([loadBody(S.look,'./model/',V),S.look==='real'&&S.place==='desk'?loadRoom(V):null])}catch(e){$('#load').innerHTML='よみこめませんでした。電波をたしかめて、<button onclick="location.reload()">もういちど</button>';return}
  if(my!==building)return;await new Promise(r=>setTimeout(r,30));
  for(const b of sim.brains){b.start(null);b.p.dispose()}sim.brains=[];for(const f of sim.foods)scene.remove(f.o);sim.foods=[];for(const b of sim.balls)scene.remove(b.m);sim.balls=[];sim.follow=null;held=null;
  if(sim.world){scene.remove(sim.world.group);drop(sim.world.group)}
  const real=S.look==='real';R.toneMapping=real?T.ACESFilmicToneMapping:T.NeutralToneMapping;R.toneMappingExposure=real?.84:.88;kit=new Kit(real);if(real&&!env)env=envMap();scene.environment=real?env:null;
  if(A&&!A.pm){const p=new T.PMREMGenerator(R);A.pm=p.fromEquirectangular(A.env).texture;p.dispose()}
  const w=sim.world=new(S.place==='desk'?Desk:Garden)(real,Qy,S.sky,A);scene.add(w.group);scene.fog=w.fog;sim.snd.kind=S.place;sim.snd.sky=S.sky;
  sim.D=D;crew();view(w.view);R.compile(scene,cam);$('#load').hidden=true;G.ready=true}
function crew(){while(sim.brains.length>S.num){const b=sim.brains.pop();if(sim.follow===b)sim.follow=null;b.start(null);b.p.dispose()}
  const w=sim.world,desk=S.place==='desk';for(let i=sim.brains.length;i<S.num;i++){const id=CREW[i],an=S.look==='anime',o={...id,fat:id.fat[an?0:1]};if(desk)o.size=id.desk;if(an){o.head=1;o.size*=1.06}const p=new Panda(sim.D,o);p.wear=wear(p,id.wear,kit);p.wear.visible=S['wear'+S.look];p.H=(x,z)=>w.H(x,z);const b=new Brain(p,sim,id);b.name=id.name;
    let q;const seat=desk?[[-.35,1.25],[-1.75,.55],[1.35,1.3],[2.4,.9],[-2.2,1.6],[.7,.35],[3.2,1.8],[-.9,2.1]]:[[.15,.35],[-1.15,.95],[1.25,1.15],[-2.0,.5],[2.1,.1],[.2,2.0],[-.9,-.9],[-2.5,1.7]];q=seat[i];p.pos.set(q[0],w.H(q[0],q[1]),q[1]);p.yaw=atan2(-q[0]*.25,1)+(random()-.5)*.5;scene.add(p.root);sim.brains.push(b)}}

// ---- たべもの、ボール
sim.ctlTarget=()=>ctl.target;
sim.newStick=()=>bambooStick(kit);
sim.newPen=()=>{const g=new T.Group(),m=kit.mat('#ffc845',{rough:.4});const a=new T.Mesh(new T.CylinderGeometry(.022,.022,.62,6),m);a.position.y=.16;const b=new T.Mesh(new T.CylinderGeometry(.022,.003,.09,10),kit.mat('#ebcb98'));b.position.y=-.195;g.add(a,b);return g};
sim.nearFood=b=>{let r=null,d=99;for(const f of sim.foods)if(!f.want&&!f.gone&&f.air<=0){const e=f.p.distanceTo(b.p.pos);if(e<d){d=e;r=f}}return r};
sim.takeFood=f=>{f.gone=true;scene.remove(f.o);sim.foods=sim.foods.filter(x=>x!==f)};
function addFood(x,z){const w=sim.world,q=w.inside(x,z);if(sim.foods.length>=8){const o=sim.foods.find(f=>!f.want);if(o)sim.takeFood(o);else return}const o=new T.Group();const n=3;for(let i=0;i<n;i++){const s=bambooStick(kit);s.rotation.set(PI/2-.05,0,(i-1)*.22,'YXZ');s.rotation.y=(i-1)*.25;s.scale.setScalar(.95);s.position.set((i-1)*.05,.03+i*.02,-.45);s.traverse(m=>{if(m.isMesh&&m.scale.x<.5)m.scale.multiplyScalar(1.1)});o.add(s)}o.rotation.y=random()*7;const f={o,p:new V3(q[0],w.H(q[0],q[1]),q[1]),air:1.8,v:0,want:null,gone:false,b:0};o.position.copy(f.p);scene.add(o);sim.foods.push(f);
  for(const b of sim.brains)if(['walk','sit','flop',''].includes(b.kind)&&b.free&&!b.p.anchor&&random()<.7&&b.gen&&b.kind!=='eat')b.hurry=.5+random()*.8}
let ballN=0;
function addBall(){const w=sim.world;if(sim.balls.length>=4){const b=sim.balls.find(b=>!b.busy)||sim.balls[0];b.gone=true;scene.remove(b.m);sim.balls.splice(sim.balls.indexOf(b),1)}const cs=[['#ff7a6b','#fff6e4'],['#5db9e8','#fff6e4'],['#ffcb4d','#fff6e4'],['#79cc72','#fff6e4']][ballN++%4];const t=tex(canvas(256,128,(x,W,H)=>{for(let i=0;i<6;i++){x.fillStyle=cs[i%2];x.fillRect(i*W/6,0,W/6+1,H)}x.fillStyle=cs[0];x.fillRect(0,0,W,9);x.fillRect(0,H-9,W,9)}));const r=S.place==='desk'?.26:.30,g=new T.SphereGeometry(r,32,20),m=new T.Mesh(g,kit.mat('#fff',{map:t,rough:.35,env:.8}));m.castShadow=m.receiveShadow=true;if(!kit.real)m.add(kit.outline(g,.010));scene.add(m);
  const f=new V3();cam.getWorldDirection(f);const p=cam.position.clone().addScaledVector(f,1.1).add(new V3(0,-.35,0));const tg=ctl.target;const d=tg.clone().sub(p),T0=.9;sim.balls.push({m,p,v:new V3(d.x/T0,d.y/T0+.5*9*T0,d.z/T0),r,busy:null,gone:false});sim.snd.boing()}

// ---- カメラ
const ctl={target:new V3(0,.5,0),yaw:0,pitch:.3,dist:8,vy:0,vp:0,T:new V3(),Y:0,P:.3,D:8,shot:0,drift:0,lim:null};
function view(v){ctl.v=v;ctl.T.set(...v.target);ctl.Y=v.yaw;ctl.P=v.pitch;ctl.D=fit(v.dist);if(innerWidth<innerHeight){ctl.T.y+=.62;ctl.P-=.03}ctl.target.copy(ctl.T);ctl.yaw=ctl.Y;ctl.pitch=ctl.P;ctl.dist=ctl.D;ctl.vy=ctl.vp=0;sim.follow=null}
const fit=d=>{const a=innerWidth/innerHeight;return a<1?d*(S.place==='desk'?1.25:1.16):a<1.4?d*1.04:d*.98};
function camera(dt){const v=ctl.v,k=1-exp(-dt*(sim.auto?1.5:9));
  if(sim.auto){ctl.shot-=dt;if(ctl.shot<0||(sim.follow&&!sim.brains.includes(sim.follow))){const wide=random()<.16;ctl.shot=wide?6:8+random()*5;if(wide){sim.follow=null;ctl.T.set(...v.target);ctl.D=fit(v.dist)*.86;ctl.P=v.pitch+random()*.1;ctl.Y=v.yaw+(random()-.5)*.9}else{const I={swing:3,slide:4,tree:2.6,eat:2.2,roll:2.5,back:2,mug:3,type:3,sleep:1.4,tackle:2,ball:2,log:2,pet:3};let b=null,m=-1;for(const x of sim.brains){const s=(I[x.kind]||1)*(.4+random())*(x===sim.follow?.35:1);if(s>m){m=s;b=x}}sim.follow=b;const far=['swing','slide','tree','ball','tackle','roll'].includes(b.kind);ctl.D=(far?4.6:2.7+random()*.8)*(innerWidth<innerHeight?1.15:1)*lerp(.8,1,b.p.size);ctl.P=.12+random()*.22;ctl.Y=(b.p.anchor?atan2(...(q=>[q.x,q.z])(new V3(0,0,1).applyQuaternion(b.p.root.quaternion))):b.p.yaw)+(random()-.5)*1.1}ctl.drift=(random()-.5)*.10}ctl.Y+=ctl.drift*dt}
  else if(!ptr.size){ctl.Y+=ctl.vy*dt;ctl.P+=ctl.vp*dt;const f=exp(-dt*4.5);ctl.vy*=f;ctl.vp*=f}
  if(sim.follow){const p=sim.follow.p;p.headPos(tmp).lerp(p.center(tmp2),.45);ctl.T.lerp(tmp,1-exp(-dt*(sim.auto?3:5)))}
  ctl.D=clamp(ctl.D,v.min,v.max*(innerWidth<innerHeight?1.25:1));ctl.P=clamp(ctl.P,v.pitchMin??.03,1.42);if(v.yawLim){let y=ctl.Y;while(y>PI)y-=2*PI;while(y<-PI)y+=2*PI;if(abs(ctl.yaw)>PI)ctl.yaw=y;ctl.Y=clamp(y,-v.yawLim,v.yawLim)}
  let dy=ctl.Y-ctl.yaw;if(sim.auto&&!v.yawLim){while(dy>PI){dy-=2*PI;ctl.Y-=2*PI}while(dy<-PI){dy+=2*PI;ctl.Y+=2*PI}}
  ctl.yaw+=dy*k;ctl.pitch+=(ctl.P-ctl.pitch)*k;ctl.dist+=(ctl.D-ctl.dist)*k;ctl.target.lerp(ctl.T,sim.follow?1-exp(-dt*(sim.auto?2.2:8)):k);
  cam.position.set(sin(ctl.yaw)*cos(ctl.pitch),sin(ctl.pitch),cos(ctl.yaw)*cos(ctl.pitch)).multiplyScalar(ctl.dist).add(ctl.target);const gy=sim.world.H(cam.position.x,cam.position.z)+.18;if(cam.position.y<gy)cam.position.y=gy;cam.lookAt(ctl.target);cam.updateMatrixWorld()}
const tmp=new V3(),tmp2=new V3(),ray=new T.Raycaster(),nd=new T.Vector2();

// ---- さわる
const ptr=new Map();let act=null,held=null,pinch=null;
const rayAt=(x,y)=>{nd.set(x/innerWidth*2-1,1-y/innerHeight*2);cam.updateMatrixWorld();ray.setFromCamera(nd,cam);return ray.ray};
function hitPanda(r,only){let best=null;for(const b of only?[only]:sim.brains){const c=b.p.center(tmp),t=c.clone().sub(r.origin).dot(r.direction);if(t<0||r.origin.clone().addScaledVector(r.direction,t).distanceTo(c)>1.0*b.p.size)continue;const h=b.p.b.pickRay(r.origin,r.direction,.10*b.p.size);if(h&&(!best||h.t<best.t))best={...h,b}}return best}
function hitGround(r){let y=0,p=null;if(r.direction.y>-.02)return null;for(let i=0;i<8;i++){const t=(y-r.origin.y)/r.direction.y;if(t<0)return null;p=r.origin.clone().addScaledVector(r.direction,t);y=sim.world.H(p.x,p.z)}return p}
const scr=(v)=>{const q=v.clone().project(cam);return[(q.x+1)/2*innerWidth,(1-q.y)/2*innerHeight]};
function down(e){if(!G.ready)return;sim.snd.start();try{cv.setPointerCapture(e.pointerId)}catch{}ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});idle=0;
  if(ptr.size===2){release(true);act=null;const[a,b]=[...ptr.values()];pinch={d:hypot(a.x-b.x,a.y-b.y),D:ctl.D,x:(a.x+b.x)/2,y:(a.y+b.y)/2};stopAuto();return}if(ptr.size>2)return;
  const r=rayAt(e.clientX,e.clientY),h=hitPanda(r);act={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),mode:h?'on':'cam',h,n:0,hold:0};ctl.vy=ctl.vp=0;if(h){name(h.b);cv.style.cursor='grabbing'}}
function move(e){const p=ptr.get(e.pointerId);if(!p){if(e.pointerType==='mouse'&&G.ready){const h=hitPanda(rayAt(e.clientX,e.clientY));cv.style.cursor=h?'grab':'default'}return}const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(pinch&&ptr.size>=2){const[a,b]=[...ptr.values()],d=hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;ctl.D=pinch.D*pinch.d/max(20,d);if(!sim.follow){const s=ctl.dist*.0013;const rx=cos(ctl.yaw),rz=-sin(ctl.yaw);ctl.T.x-=(mx-pinch.x)*s*rx;ctl.T.z-=(mx-pinch.x)*s*rz;ctl.T.x-=(my-pinch.y)*s*sin(ctl.yaw);ctl.T.z-=(my-pinch.y)*s*cos(ctl.yaw);const l=hypot(ctl.T.x,ctl.T.z);if(l>4.5){ctl.T.x*=4.5/l;ctl.T.z*=4.5/l}}pinch.x=mx;pinch.y=my;return}
  if(!act||act.id!==e.pointerId)return;const far=hypot(e.clientX-act.x0,e.clientY-act.y0);
  if(act.mode==='on'&&far>9)act.mode='pet';
  if(act.mode==='cam'&&(far>7||act.moved)){act.moved=true;if(sim.auto)stopAuto();const s=.0062;ctl.Y-=dx*s;ctl.P+=dy*s*.8;const dt=max(.008,(performance.now()-act.t)/1000);act.t=performance.now();ctl.vy=lerp(ctl.vy,-dx*s/dt,.35);ctl.vp=lerp(ctl.vp,dy*s*.8/dt,.35)}
  if(act.mode==='pet')pet(e.clientX,e.clientY,dx,dy)}
function pet(x,y,dx,dy){const b=act.h.b,h=hitPanda(rayAt(x,y),b);if(!h)return;const p=b.p;p.touch=.22;p.b.u.uTouch.value.set(h.rest.x,h.rest.y,h.rest.z,p.b.u.uTouch.value.w);const rx=new V3(1,0,0).applyQuaternion(cam.quaternion),uy=new V3(0,1,0).applyQuaternion(cam.quaternion),d=rx.multiplyScalar(dx).addScaledVector(uy,-dy);const bi=p.b.D.ski[h.i*4],bn=p.b.list[bi],q=bn.getWorldQuaternion(new Q()).invert();d.applyQuaternion(q);if(d.lengthSq()>1)p.tv.copy(d.normalize());act.n+=hypot(dx,dy);p.jv+=clamp(dy*.01,-.05,.05);b.pet()}
function up(e){ptr.delete(e.pointerId);if(ptr.size<2)pinch=null;if(!act||act.id!==e.pointerId){if(!ptr.size)act=null;return}const a=act;act=null;cv.style.cursor='default';if(performance.now()-a.t>90){if(a.mode==='cam')ctl.vy=ctl.vp=0}
  if(held){release();return}if(e.type==='pointercancel')return;
  if(a.mode==='on'){a.h.b.poked();return}
  if(a.mode==='cam'&&!a.moved){const r=rayAt(e.clientX,e.clientY);
    for(const b of sim.balls){if(ray.ray.distanceToPoint(b.p)<b.r*1.25&&!b.busy){const f=new V3(r.direction.x,0,r.direction.z).normalize();b.v.set(f.x*2.6,3.4,f.z*2.6);sim.snd.boing();return}}
    for(const s of sim.world.spots)if(s.kick){const q=scr(s.seat(new V3()));if(hypot(q[0]-e.clientX,q[1]-e.clientY)<46){s.kick(1.6);sim.snd.tap();return}}
    const g=hitGround(r);if(g){const q=sim.world.inside(g.x,g.z);if(hypot(q[0]-g.x,q[1]-g.z)<2.2){addFood(g.x,g.z);sim.snd.drop();bye('food')}}}}
function grab(){const b=act.h.b,p=b.p;act.mode='held';b.start(function*(){while(true)yield}(),'ぶらーん','held');b.free=false;held={b,d:act.h.t+.05,v:new V3(),p:p.center(new V3()),sp:null,q:p.root.quaternion.clone(),t:0};p.set('hang',9);p.bump(-2);sim.snd.squeak(p.vo);navigator.vibrate?.(12)}
function hold(dt){const o=held,b=o.b,p=b.p,c=ptr.get(act?.id);if(!c)return;o.t+=dt;const r=rayAt(c.x,c.y-min(26,o.t*120));const g=r.origin.clone().addScaledVector(r.direction,o.d);const w=sim.world,q=w.inside(g.x,g.z);if(w.kind==='desk')g.set(clamp(g.x,w.B[0]-.2,w.B[1]+.2),g.y,clamp(g.z,w.B[2]-.3,w.B[3]+.3));else{const l=hypot(g.x,g.z);if(l>6){g.x*=6/l;g.z*=6/l}}g.y=clamp(g.y,w.H(g.x,g.z)+.52*p.size,3.6);const f=g.clone().sub(o.p),v0=o.v.clone();o.v.addScaledVector(f,dt*190).multiplyScalar(exp(-dt*19));o.p.addScaledVector(o.v,dt);const right=new V3(1,0,0).applyQuaternion(cam.quaternion),vx=clamp(o.v.dot(right)*.16,-.8,.8);const fy=ctl.yaw;o.lean=(o.lean||0)+(vx-(o.lean||0))*min(1,dt*7);const tq=new Q().setFromAxisAngle(new V3(0,1,0),fy).multiply(new Q().setFromAxisAngle(new V3(0,0,1),-o.lean+.05*sin(o.t*3)));o.q.slerp(tq,min(1,dt*7));p.anchor={p:o.p.clone(),q:o.q,center:true};const s=o.t*7;p.off('legL',12*sin(s),0,0);p.off('legR',-12*sin(s),0,0);p.off('armL',7*sin(s+1),0,0);p.off('armR',-7*sin(s+1),0,0);p.face={open:1.15,mouth:abs(o.lean)>.35?'big':'o',jaw:p.real?8:0};
  o.sp=null;let bd=74;for(const a of w.spots){if(a.busy||a.max<p.size||!['swing','slide','mug','type'].includes(a.type))continue;const t=a.type==='swing'?a.seat(new V3()):a.type==='slide'?a.path.getPointAt(0):new V3(a.x,w.H(a.x,a.z)+(a.h||.1),a.z);t.y+=.3;const z=scr(t),e=scr(o.p),d=hypot(z[0]-e[0],z[1]-e[1]);if(d<bd){bd=d;o.sp=a}}
  tip(o.sp?'はなすと '+({swing:'ブランコ',slide:'すべり台',mug:'マグに すっぽり',type:'おしごと'}[o.sp.type]):'')}
function release(){if(!held)return;const o=held,b=o.b,p=b.p,w=sim.world;held=null;tip('');bye('lift');if(o.sp){const a=o.sp;b.drop=1;b.start(b.use(a),a.label,a.type);b.last=a.type;return}p.anchor=null;const q=w.inside(o.p.x,o.p.z);p.pos.set(q[0],w.H(q[0],q[1]),q[1]);p.yaw=ctl.yaw;p.air=max(.03,o.p.y-.42*p.size-p.pos.y);b.vel.copy(o.v).multiplyScalar(.55);b.vel.y=clamp(b.vel.y,-2,3);const l=hypot(b.vel.x,b.vel.z);if(l>4){b.vel.x*=4/l;b.vel.z*=4/l}b.start(b.dropped(),'すとん','drop')}
cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('wheel',e=>{e.preventDefault();ctl.D*=exp(clamp(e.deltaY,-120,120)*.0014);if(sim.auto)stopAuto()},{passive:false});
for(const n of['gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(e.target===cv)e.preventDefault()},{passive:false});

// ---- 文字と ボタン
const chip=$('#chip');let chipT=0,chipB=null,idle=0;
function name(b){chipB=b;chipT=6}
function tip(s){const e=$('#tip');if(e.textContent!==s){e.textContent=s;e.classList.toggle('on',!!s)}}
const hints={food:'じめんを タップすると ささを あげられます',lift:'パンダを ながおしすると もちあげられます'};let hintT=0;
function bye(k){if(hints[k]){delete hints[k]}}
function stopAuto(){if(!sim.auto)return;sim.auto=false;$('#bAuto').setAttribute('aria-pressed',false);document.body.classList.remove('auto');ctl.Y=ctl.yaw;ctl.P=ctl.pitch;ctl.D=ctl.dist;ctl.T.copy(ctl.target)}
$('#bFood').onclick=()=>{sim.snd.start();const c=sim.world.center,a=random()*7,r=random()*1.8;addFood(ctl.T.x*.6+c[0]*.4+cos(a)*r,ctl.T.z*.6+c[1]*.4+sin(a)*r);sim.snd.drop()};
$('#bBall').onclick=()=>{sim.snd.start();addBall()};
$('#bAuto').onclick=()=>{sim.snd.start();if(sim.auto){stopAuto();sim.follow=null}else{sim.auto=true;ctl.shot=0;$('#bAuto').setAttribute('aria-pressed',true);document.body.classList.add('auto')}sim.snd.ui()};
$('#bCam').onclick=()=>{sim.snd.start();sim.snd.shutter();draw();cv.toBlob(async b=>{const n='tadatada-panda.jpg',f=new File([b],n,{type:'image/jpeg'});$('#flash').classList.remove('go');void $('#flash').offsetWidth;$('#flash').classList.add('go');if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)},'image/jpeg',.93)};
$('#bSnd').onclick=()=>{S.snd=!S.snd;save('snd',S.snd);sim.snd.start();sim.snd.setOn(S.snd);sync()};
chip.onclick=()=>{if(!chipB)return;if(sim.follow===chipB&&!sim.auto){sim.follow=null;ctl.D=fit(ctl.v.dist);ctl.T.set(...ctl.v.target);if(innerWidth<innerHeight)ctl.T.y+=.62}else{stopAuto();sim.follow=chipB;ctl.D=min(ctl.D,3.1*lerp(.8,1,chipB.p.size)*(innerWidth<innerHeight?1.15:1));ctl.P=min(ctl.P,.32)}chipT=6;sim.snd.ui()};
const sheet=$('#sheet');let page=0;
function open(p){page=p;sheet.hidden=false;$('#how').hidden=p!==0;$('#pick').hidden=p!==1;$('#crew').hidden=p!==2;if(p===2)album();sheet.scrollTop=0;document.body.classList.add('sheet')}
function close(){sheet.hidden=true;document.body.classList.remove('sheet');save('seen',1);first=false;sim.snd.start();sync()}
let first=true;
$('#toPick').onclick=()=>{sim.snd.start();if(first)open(1);else close()};$('#go').onclick=()=>{close();sim.snd.squeak(.6)};$('#bHow').onclick=()=>open(0);$('#bSet').onclick=()=>open(1);$('#bCrew').onclick=()=>open(2);$('#wear').onclick=()=>{const k='wear'+S.look;S[k]=!S[k];save(k,S[k]);for(const b of sim.brains)b.p.wear.visible=S[k];sync();sim.snd.ui()};
function album(){const L=$('#cards');L.textContent='';CREW.forEach((c,i)=>{const b=document.createElement('button'),m=document.createElement('img'),n=document.createElement('b'),k=document.createElement('span'),a=document.createElement('small');m.src='img/c-'+S.look+'-'+c.key+'.jpg?v=3';m.alt='';m.width=300;m.height=260;n.textContent=c.name;k.textContent=c.kind;a.textContent=c.about;const d=document.createElement('div');d.append(n,k,a);b.append(m,d);b.onclick=()=>{if(S.num<=i){S.num=i+1;save('num',S.num);crew()}close();meet(sim.brains[i])};L.append(b)})}
function meet(b){if(!b)return;stopAuto();chipB=b;chipT=6;sim.follow=b;ctl.D=3.0*lerp(.8,1,b.p.size)*(innerWidth<innerHeight?1.15:1);ctl.P=.2;if(!b.p.anchor){const y=b.p.yaw+.2;let d=y-ctl.Y;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;ctl.Y+=d}sim.snd.squeak(b.p.vo);b.p.bump(1.5)}$('#x').onclick=close;sheet.addEventListener('click',e=>{if(e.target===sheet&&!first)close()});
function sync(){for(const b of document.querySelectorAll('[data-set]'))b.setAttribute('aria-pressed',String(S[b.dataset.set])===b.dataset.val);$('#num').textContent=S.num+'ひき';$('#mus').setAttribute('aria-pressed',S.mus);$('#wear').setAttribute('aria-pressed',S['wear'+S.look]);$('#bSnd').setAttribute('aria-pressed',S.snd);$('#toPick').textContent=first?'つぎへ':'とじる';$('#go').textContent=first?'めでる':'とじる';$('#x').hidden=first;$('#bSnd').setAttribute('aria-label',S.snd?'音をけす':'音をだす')}
for(const b of document.querySelectorAll('[data-set]'))b.onclick=()=>{const k=b.dataset.set,v=b.dataset.val;if(S[k]===v)return;S[k]=v;save(k,v);sync();sim.snd.ui();if(k==='sky'){sim.world.setSky(v);sim.snd.sky=v}else build()};
$('#less').onclick=()=>{S.num=max(1,S.num-1);save('num',S.num);sync();if(G.ready)crew()};$('#more').onclick=()=>{S.num=min(8,S.num+1);save('num',S.num);sync();if(G.ready)crew()};$('#mus').onclick=()=>{S.mus=!S.mus;save('mus',S.mus);sim.snd.start();sim.snd.setMusic(S.mus);sync()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!first&&!sheet.hidden)close()});

// ---- 1コマ
function step(dt){const w=sim.world;if(!w)return;GL.uT.value+=dt;idle+=dt;
  if(act&&act.mode==='on'&&performance.now()-act.t>330)grab();
  for(const b of sim.brains){if(b.hurry!==undefined&&(b.hurry-=dt)<0){b.hurry=undefined;const f=sim.nearFood(b);if(f&&b.free&&!b.p.anchor&&['walk','sit','flop',''].includes(b.kind)){b.last='eat';b.start(b.eat(f),'もぐもぐ','eat')}}b.update(dt)}
  if(held)hold(dt);
  // おしあいへしあい
  const B=sim.brains,rr=S.look==='real'?.37:.34,ln=S.look==='real'?.34:.14,lie={stand:1,belly:1,flop:1,back:.8,hug:.6};for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i].p,c=B[j].p;if(a.anchor||c.anchor||a.air>.3||c.air>.3||hypot(c.pos.x-a.pos.x,c.pos.z-a.pos.z)>2.4)continue;const la=(lie[a.pose]||0)*ln*a.size,lc=(lie[c.pose]||0)*ln*c.size,m=rr*(a.size+c.size),wa=c.size/(a.size+c.size);for(const u of la?[-1,1]:[0])for(const w of lc?[-1,1]:[0]){const dx=c.pos.x+sin(c.yaw)*lc*w-a.pos.x-sin(a.yaw)*la*u,dz=c.pos.z+cos(c.yaw)*lc*w-a.pos.z-cos(a.yaw)*la*u,d=hypot(dx,dz)||.01;if(d<m){const k=min(1,dt*7)*(m-d)/d;a.pos.x-=dx*k*wa;a.pos.z-=dz*k*wa;c.pos.x+=dx*k*(1-wa);c.pos.z+=dz*k*(1-wa)}}}
  for(const b of B){const p=b.p;if(!p.anchor){const q=w.inside(p.pos.x,p.pos.z);p.pos.x=lerp(p.pos.x,q[0],min(1,dt*9));p.pos.z=lerp(p.pos.z,q[1],min(1,dt*9));const h=w.H(p.pos.x,p.pos.z);p.pos.y=p.air>.02?h:lerp(p.pos.y,h,min(1,dt*14));if(w.kind==='garden'){const e=.25;p.up.set(w.H(p.pos.x-e,p.pos.z)-w.H(p.pos.x+e,p.pos.z),2*e,w.H(p.pos.x,p.pos.z-e)-w.H(p.pos.x,p.pos.z+e)).normalize()}else p.up.set(0,1,0)}p.update(dt)}
  for(const f of sim.foods){if(f.air>0){f.v-=9*dt;f.air+=f.v*dt;if(f.air<=0){if(f.b++<2&&f.v<-1.2){f.air=.01;f.v*=-.32}else f.air=0;if(f.b===1)sim.snd.rub(1.6)}f.o.position.set(f.p.x,f.p.y+max(0,f.air),f.p.z)}}
  for(const b of sim.balls){if(!b.busy){b.v.y-=9*dt;b.p.addScaledVector(b.v,dt);const h=w.H(b.p.x,b.p.z)+b.r;if(b.p.y<h){b.p.y=h;if(b.v.y<-.7)sim.snd.noise(0,420,1,min(.12,-b.v.y*.03),.07,'lowpass');b.v.y=b.v.y<-.5?-b.v.y*.56:0;const f=exp(-dt*(w.kind==='desk'?.8:1.3));b.v.x*=f;b.v.z*=f}const q=w.inside(b.p.x,b.p.z);if(hypot(q[0]-b.p.x,q[1]-b.p.z)>.02&&b.p.y<1.4){const nx=q[0]-b.p.x,nz=q[1]-b.p.z,l=hypot(nx,nz),d=(b.v.x*nx+b.v.z*nz)/l;if(d<0){b.v.x-=1.6*d*nx/l;b.v.z-=1.6*d*nz/l}b.p.x=lerp(b.p.x,q[0],.3);b.p.z=lerp(b.p.z,q[1],.3)}const ax=new V3(b.v.z,0,-b.v.x),s=ax.length();if(s>.01)b.m.quaternion.premultiply(new Q().setFromAxisAngle(ax.multiplyScalar(1/s),s*dt/b.r))}b.m.position.copy(b.p)}
  camera(dt);w.update(dt,ctl.target,sim.brains);sim.fx.update(dt);sim.snd.update(dt);if(w.steam&&(w.sT=(w.sT||0)-dt)<0){w.sT=.45;sim.fx.steam(w.steam)}
  if(S.look==='real')for(const b of B){const d=b.p.center(tmp).distanceTo(cam.position);b.p.b.setShells(clamp(Math.round(5+shellK*34*b.p.size/d),6,GL.shells))}
  // 名ふだ
  chipT-=dt;const cb=sim.auto?sim.follow:chipT>0||(sim.follow&&sim.follow===chipB)?chipB:null;if(sim.auto)chipB=cb;const on=!!cb&&sheet.hidden&&!held;chip.classList.toggle('on',on);if(on){const t=cb.name+'|'+cb.label+'|'+(sim.follow===cb&&!sim.auto);if(chip.dataset.t!==t){chip.dataset.t=t;chip.innerHTML='<b></b><span></span><i></i>';chip.children[0].textContent=cb.name;chip.children[1].textContent=cb.label;chip.children[2].textContent=sim.follow===cb&&!sim.auto?'はなれる':'ちかくで見る'}}
  // さいしょだけの ひとこと
  if(sheet.hidden&&!held&&!sim.auto){hintT+=dt;const k=hintT>4&&hintT<11?'food':hintT>22&&hintT<29?'lift':'';tip(k&&hints[k]?hints[k]:'')}}
let shellK=1;
function size(){R.setPixelRatio(pr);R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=innerWidth<innerHeight?42:34;cam.updateProjectionMatrix()}
addEventListener('resize',()=>{size();if(G.ready&&!sim.follow&&!sim.auto)ctl.D=fit(ctl.v.dist)});
document.addEventListener('visibilitychange',()=>{const c=sim.snd.c;if(c){document.hidden?c.suspend():c.resume();sim.snd.bgm()}});
let last=0,ft=16,ftN=0;
function loop(t){requestAnimationFrame(loop);if(G.manual||!G.ready||document.hidden){last=t;return}const raw=t-last;last=t;if(raw<=0)return;const dt=min(raw/1000,1/20);step(dt);draw();
  // おもい端末では きれいさを 少しさげる
  if(raw<250){ft+=(raw-ft)*.04;if(++ftN>110){ftN=0;if(ft>29&&(pr>.85||shellK>.55)){pr=max(.8,pr*.85);shellK=max(.5,shellK*.82);size()}else if(ft<14&&pr<min(devicePixelRatio,small?2:1.75)&&!load('slow',0)){pr=min(pr*1.08,min(devicePixelRatio,small?2:1.75));size()}if(pr<1)save('slow',1)}}}
const G=window.__G={S,sim,ctl,cam,R,scene,step,manual:false,ready:false,build,crew,addFood,addBall,open,close,render:()=>draw(),V3};
size();open(load('seen',0)?1:0);sync();GL.shells=small?14:18;build();requestAnimationFrame(loop);
