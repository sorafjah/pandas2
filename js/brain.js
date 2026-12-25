// パンダの気まま：1ぴきずつ、したいことを自分で決めて動く。動作は function* で上から順に書いてある（yield で1コマ待つ）
import * as T from 'three';
import {clamp,lerp,smooth} from './body.js?v=20261225d';
const {sin,cos,PI,max,min,abs,random,hypot,atan2,exp}=Math,V3=T.Vector3,Q=T.Quaternion;
const rnd=(a,b)=>a+(b-a)*random(),one=a=>a[random()*a.length|0],wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
const va=new V3(),vb=new V3(),Y=new V3(0,1,0),X=new V3(1,0,0);

export class Brain{
  constructor(p,sim,id){this.p=p;this.sim=sim;this.id=id;this.gen=null;this.name='';this.like=id.like||{};this.label='';this.next=null;this.last='';this.petT=0;this.hunger=rnd(.2,.9);this.sleepy=rnd(0,.6);this.lookT=0;this.vel=new V3();this.free=true;this.poke=0;this.tempo=id.tempo||1;p.rateK=Math.sqrt(this.tempo);p.vo=p.size*(id.voice||1);p.openD=id.open;p.blushD=id.blush;p.sway=id.sway}
  get w(){return this.sim.world}
  start(g,label,kind){if(this.gen){const o=this.gen;this.gen=null;o.return()}const p=this.p;p.face={};p.v=0;p.run=0;p.tilt=0;p.flip=0;p.roll=0;p.kSink=.035;p.breath=1;p.lookK=1;p.kb=0;this.kind=kind||'';this.label=label||'';this.free=true;this.gen=g}
  update(dt){const p=this.p;this.rdt=dt;this.dt=dt=dt*this.tempo;this.hunger=min(1,this.hunger+dt*.012);this.sleepy=min(1,this.sleepy+dt*.008);this.poke=max(0,this.poke-dt*.4);
    if(!this.gen)this.choose();
    const g=this.gen;const r=g.next();if(r.done&&this.gen===g){this.gen=null;p.anchor=null}
    // きょろきょろ
    if((this.lookT-=dt)<0){this.lookT=rnd(1.4,4.5);const r=random();this.lookAt=r<.38?'cam':r<.75?one(this.sim.brains):null}
    let L=null;if(this.focus)L=this.focus;else if(this.lookAt==='cam')L=this.sim.camPos;else if(this.lookAt&&this.lookAt!==this&&this.lookAt.p)L=this.lookAt.p.headPos(this._l||(this._l=new V3()));p.look=L}
  // つぎに何をするか
  choose(){const s=this.sim,k=this.like,c=[],add=(n,w,g,l)=>{if(w>0)c.push([n,w*(this.last===n?.25:1)*(k[n]??1),g,l])};
    const food=s.nearFood(this);
    if(food)add('eat',1.2+this.hunger*4,()=>this.eat(food),'もぐもぐ');else add('eat',this.hunger*1.6,()=>this.eat(null),'もぐもぐ');
    add('roll',1.3,()=>this.somersault(1+random()*2.4|0),'でんぐりがえり');add('log',.9,()=>this.log(),'ごろごろ');add('back',1.0,()=>this.backPlay(),'あおむけ');
    add('sleep',this.sleepy*2.0,()=>this.sleep(),'おひるね');add('walk',.9,()=>this.stroll(),'おさんぽ');add('sit',.6,()=>this.idle(),'のんびり');
    add('sneeze',.22,()=>this.sneeze(),'くしゅん');add('flop',.5,()=>this.flop(),'ぺったんこ');
    if(s.brains.length>1)add('tackle',.75,()=>this.tackle(),'じゃれあい');if(s.balls.length)add('ball',1.1,()=>this.ball(),'ボールあそび');
    for(const a of this.w.spots)if(!a.busy&&!(a.max&&a.max<p_size(this)))add(a.type,a.w??1,()=>this.use(a),a.label);
    if(this.id.sig)add('sig',this.id.sig==='steal'&&s.brains.some(b=>b!==this&&b.hold&&b.free)?9:2.1,()=>this['sig_'+this.id.sig](),SIG[this.id.sig]);
    let t=0;for(const x of c)t+=x[1];t*=random();for(const x of c){if((t-=x[1])<=0){this.last=x[0];this.start(x[2](),x[3],x[0]);return}}
    this.start(this.idle(),'のんびり','sit')}
  // ---- 部品
  *wait(t){while(t>0){t-=this.dt;yield}}
  face(o){this.p.face=o}
  turn(yaw,rate=5){const p=this.p,d=wrap(yaw-p.yaw);p.yaw+=clamp(d,-rate*this.dt,rate*this.dt);return abs(d)}
  *faceTo(x,z){let t=1.2;while(t>0&&this.turn(atan2(x-this.p.pos.x,z-this.p.pos.z))>.08){t-=this.dt;yield}}
  *goto(x,z,run=0,near=.12,tmax=14){const p=this.p,w=this.w;p.set('stand',7);const q=w.inside(x,z);x=q[0];z=q[1];let t=0,stuck=0,ld=1e9;
    while(t<tmax){const dt=this.dt;t+=dt;let dx=x-p.pos.x,dz=z-p.pos.z;const d=hypot(dx,dz);if(d<near+.02)break;dx/=d;dz/=d;
      for(const o of w.obstacles){const ox=p.pos.x-o.x,oz=p.pos.z-o.z,r=hypot(ox,oz),R=o.r+.42*p.size;if(r<R+.35&&hypot(x-o.x,z-o.z)>R*.8){const k=(R+.35-r)/.35*1.3,s=(dx*oz-dz*ox)>0?1:-1;dx+=(-oz/r*-s*.9+ox/r*.6)*k;dz+=(ox/r*-s*.9+oz/r*.6)*k}}
      const a=this.turn(atan2(dx,dz),run?6:3.6),sp=lerp(p.real?.52:.44,p.real?1.75:1.35,run)*(.55+.45*p.size)*clamp(1.25-a,.12,1)*clamp(d*3,.35,1);
      p.v=sp*(this.rdt?this.dt/this.rdt:1);p.run+=(run-p.run)*min(1,dt*5);p.pos.x+=sin(p.yaw)*sp*dt;p.pos.z+=cos(p.yaw)*sp*dt;
      if(run&&random()<dt*5)this.sim.fx.dust(p.pos,.5*p.size);
      stuck+=dt;if(stuck>1.6){if(ld-d<.12){p.v=0;return false}ld=d;stuck=0}yield}
    p.v=0;return hypot(x-p.pos.x,z-p.pos.z)<near+.5}
  // ---- しぐさ
  *idle(){const p=this.p;p.set('sit',5);yield*this.wait(rnd(1.5,3));const r=random();
    if(r<.3){this.label='ぽりぽり';p.set('lean',5);let t=2.4;while(t>0){t-=this.dt;const s=sin(t*17)*10;p.off('foreL',s,0,0);p.off('handL',s,0,0);p.off('armL',22,0,-8);p.face={happy:1};if(random()<this.dt*3)this.sim.snd.rub();yield}}
    else if(r<.55){yield*this.yawn()}
    else if(r<.8){this.label='のびー';p.set('up',4.5);p.face={open:.6};yield*this.wait(1.7);p.set('sit',3);p.bump(1.6);this.sim.snd.thud(.3,p.size)}
    else{let t=2.5;p.tilt=one([-16,16]);while(t>0){t-=this.dt;yield}p.tilt=0}
    yield*this.wait(rnd(.8,2.4))}
  *yawn(){const p=this.p;this.label='ふわぁ';let t=0;this.sim.snd.yawn(p.vo);while(t<1.9){t+=this.dt;const k=sin(PI*clamp(t/1.9));p.face={open:1-k*1.1,jaw:30*k,tongue:k*.6,mouth:'big'};p.off('head',-16*k,0,0);yield}p.face={}}
  *stroll(){const p=this.p;for(let i=0;i<1+random()*2;i++){const q=this.w.random();yield*this.goto(q[0],q[1],random()<.22?1:0,.15,9);p.set('stand',6);yield*this.wait(rnd(.3,1.4));if(random()<.35){let t=1.4;this.label='くんくん';while(t>0){t-=this.dt;p.off('neck',16,0,0);p.off('head',12+4*sin(t*22),0,0);yield}}}
    if(random()<.5){p.set('sit',4);p.bump(1.2);yield*this.wait(rnd(1,2.5))}}
  *flop(){const p=this.p;p.set('belly',3.2);p.bump(1.5);this.sim.snd.thud(.35,p.size);let t=rnd(3,6);while(t>0){t-=this.dt;p.off('legL',12*sin(t*2.6),0,0);p.off('legR',-12*sin(t*2.6),0,0);p.face={open:.75};yield}}
  *eat(f){const p=this.p,s=this.sim;
    if(f){f.want=this;try{if(!(yield*this.goto(f.p.x,f.p.z,hypot(f.p.x-p.pos.x,f.p.z-p.pos.z)>2.2?1:0,.34*p.size+.08))&&hypot(f.p.x-p.pos.x,f.p.z-p.pos.z)>1)return;if(f.gone)return;let t=.35;while(t>0){t-=this.dt;p.off('neck',22,0,0);p.off('head',18,0,0);p.off('chest',10,0,0);yield}if(f.gone)return;s.takeFood(f)}finally{f.want=null}}
    const b=s.newStick();p.set('eat',5.5);p.bump(1.1);s.snd.thud(.25,p.size);this.hold=b;b.visible=true;s.scene.add(b);let len=1,t=0,bite=0,chew=0;const side=one(['L','R']);
    try{while(len>.16){const dt=this.dt;t+=dt;bite-=dt;chew-=dt;
        const up=smooth(0,.25,bite>0?.0:.0)+(chew>0?0:1);this.ku=(this.ku||0)+(((chew>0?0:1))-(this.ku||0))*(1-exp(-dt*9));const k=this.ku;
        for(const h of['L','R']){const m=h===side?1:.7,g=h==='L'?1:-1;p.off('arm'+h,-13*k*m,0,0);p.off('fore'+h,-14*k*m,0,-6*g*k)}p.off('head',9*k,0,0);
        if(chew<=0&&k>.9){len-=.075;chew=rnd(1.0,1.9);p.jv+=.35;s.snd.crunch(p.size);s.fx.crumbs(p.mouth(va),p.size)}
        const j=chew>0?6+7*sin(t*15):13*k;p.face={jaw:j,mouth:'w',happy:chew>0&&(t%7>3.2)?1:0,open:.95};if(chew>0){p.off('head',2*sin(t*15),0,2.4*sin(t*7.5));p.earF=max(p.earF,.35);if(random()<dt*2.6)s.snd.munch(p.size)}
        // 笹：手から口へ
        p.paw('L',va);p.paw('R',vb);const mo=p.mouth(new V3()),hd=side==='L'?va:vb;const fw=new V3(0,0,1).applyQuaternion(p.root.quaternion),base=va.clone().add(vb).multiplyScalar(.5).lerp(hd,1.15).addScaledVector(fw,.20*p.size);base.y-=.10*p.size;const dir=mo.clone().sub(base);dir.y+=.02;const dl=dir.length();dir.normalize();const L0=.95*p.size*len;
        // 口の先に笹の先がくるように
        const tip=chew>0?base.clone().addScaledVector(dir,dl*.66):mo;b.quaternion.setFromUnitVectors(Y,dir);b.position.copy(tip).addScaledVector(dir,-L0);b.scale.set(p.size,L0,p.size);b.userData.leaf(len);
        yield}
      this.hunger=max(0,this.hunger-.75);p.face={happy:1};p.bump(.8);s.fx.heart(p.headPos(va),p.size,2);yield*this.wait(1.4)}finally{s.scene.remove(b);this.hold=null}}
  *somersault(n=1,fast=0){const p=this.p,s=this.sim;p.set('stand',9);let yaw=p.yaw;const c=this.w.center;
    // はしのほうなら 中へむかって
    {const q=this.w.inside(p.pos.x+sin(yaw)*1.5*n,p.pos.z+cos(yaw)*1.5*n);if(hypot(q[0]-p.pos.x-sin(yaw)*1.5*n,q[1]-p.pos.z-cos(yaw)*1.5*n)>.3)yaw=atan2(c[0]-p.pos.x,c[1]-p.pos.z)}
    let t0=.9;while(t0>0&&this.turn(yaw,6)>.1){t0-=this.dt;yield}
    let t=0;while(t<.38){t+=this.dt;p.off('neck',34*t/.38,0,0);p.off('head',34*t/.38,0,0);p.off('hips',12*t/.38,0,0);yield}
    for(let i=0;i<n;i++){p.set('curl',11);p.lookK=0;let u=0;const T0=(fast?.72:1.0)*(.7+.3*p.size),D=1.75*p.size*(p.real?1:.72);p.face={gyu:p.real?0:1,open:.2};
      while(u<1){const du=this.dt/T0*(.55+.9*sin(PI*clamp(u*.9+.05)));u=min(1,u+du);p.flip=u*PI*2;const sp=D*du;p.pos.x+=sin(yaw)*sp;p.pos.z+=cos(yaw)*sp;if(u>.42&&u-du<=.42){s.snd.thud(.5,p.size);p.bump(1.6);s.fx.dust(p.pos,p.size)}if(u>.82)p.set('sit',8);yield}
      p.flip=0}
    p.lookK=1;p.set('sit',8);p.bump(2.6);s.snd.thud(.6,p.size);const r=random();
    if(r<.4){p.face={star:1};s.fx.star(p.headPos(va),p.size);let q=1.8;while(q>0){q-=this.dt;p.off('head',5*sin(q*6),0,9*cos(q*6));p.off('chest',0,0,4*cos(q*6));yield}}else if(r<.7){this.label='こてん';p.set('back',4);p.bump(1.5);p.face={happy:1};yield*this.wait(1.8)}else{p.face={happy:1};s.snd.squeak(p.vo);yield*this.wait(1.2)}}
  *log(){const p=this.p,s=this.sim;p.set('hug',5);p.lookK=0;s.snd.thud(.3,p.size);yield*this.wait(.8);const dir=one([-1,1]),n=1+(random()*2|0);p.set('back',5);let u=0;const T0=1.9*n,r=(p.real?.36:.30)*p.size;p.face={happy:1};
    while(u<1){const du=this.dt/T0;u=min(1,u+du);const e=u*u*(3-2*u),de=(6*u-6*u*u)*du;p.roll=-dir*e*n*2*PI;const mv=dir*de*n*2*PI*r;const q=this.w.inside(p.pos.x+cos(p.yaw)*mv,p.pos.z-sin(p.yaw)*mv);p.pos.x=q[0];p.pos.z=q[1];if(random()<this.dt*3)s.snd.rub();yield}
    p.roll=0;p.bump(1);yield*this.wait(rnd(.8,2))}
  *backPlay(){const p=this.p,s=this.sim;p.set('hug',4);p.bump(1.4);s.snd.thud(.35,p.size);let T0=rnd(4,7),t=0;p.lookK=.6;const ball=s.balls.find(b=>!b.busy&&hypot(b.p.x-p.pos.x,b.p.z-p.pos.z)<1.2);
    if(ball)ball.busy=this;try{while(t<T0){t+=this.dt;const e=sin(PI*t/T0);p.roll=.42*sin(t*2.1)*e;p.off('legL',16*sin(t*4.1),0,0);p.off('legR',-16*sin(t*4.1),0,0);p.off('armL',10*sin(t*3.3),0,0);p.off('armR',-10*sin(t*3.3),0,0);p.face={happy:t%3>1.4?1:0,open:1};if(random()<this.dt*.5)s.snd.squeak(p.vo*.9);
      if(ball){p.center(va);ball.p.lerp(va.addScaledVector(Y,(p.real?.52:.44)*p.size+ball.r*.6),min(1,this.dt*8));ball.v.set(0,0,0);ball.m.rotation.x+=this.dt*4*cos(t*4.1)}yield}}finally{if(ball){ball.busy=null;ball.v.set(rnd(-1,1),2,rnd(.3,1.2))}}p.roll=0}
  *sleep(){const p=this.p,s=this.sim;
    // だれかの となりで ねる
    const m=s.brains.filter(b=>b!==this&&b.kind==='sleep'&&b.free!==false);if(m.length&&random()<.75){const o=(m.find(b=>b.id.sig==='mama')||one(m)).p,a=random()*7;yield*this.goto(o.pos.x+sin(a)*.62*(p.size+o.size)*.7,o.pos.z+cos(a)*.62*(p.size+o.size)*.7,0,.1,8);yield*this.faceTo(o.pos.x,o.pos.z)}
    p.set('sit',4);yield*this.yawn();this.label='おひるね';const how=one(['belly','side','back','flop','sit']);p.set(how,2.2);p.bump(1);s.snd.thud(.25,p.size);let t=rnd(9,18),z=1;p.lookK=0;p.breath=2.4;
    while(t>0){t-=this.dt;p.face={sleep:1,jaw:3+3*sin(t*1.5),blush:.7};if(how==='sit'){const n=(1-abs(sin(t*.55)))**3;p.off('head',14+22*n,0,6);if(n>.985)p.jv+=.05}if((z-=this.dt)<0){z=2.6;s.fx.zzz(p.headPos(va),p.size)}if(random()<this.dt*.25)p.earF=1;if(random()<this.dt*.06)p.off(one(['armL','legL','legR']),-30,0,0);yield}
    this.sleepy=0;p.lookK=1;p.breath=1;p.set('sit',3);p.face={open:.45};yield*this.wait(1.6)}
  *sneeze(){const p=this.p,s=this.sim;p.set('sit',6);yield*this.wait(.5);let t=0;while(t<1.0){t+=this.dt;const k=smooth(0,1,t);p.off('head',-20*k,0,0);p.off('chest',-10*k,0,0);p.face={open:1-k*.8,jaw:14*k,mouth:'chew'};yield}
    s.snd.sneeze(p.vo);p.jv+=5;p.earF=2;s.fx.puff(p.mouth(va),p.size);t=0;while(t<.5){t+=this.dt;const k=exp(-t*7);p.off('head',40*k,0,0);p.off('chest',22*k,0,0);p.face={gyu:1,open:0,jaw:22*k};yield}
    for(const b of s.brains)if(b!==this&&hypot(b.p.pos.x-p.pos.x,b.p.pos.z-p.pos.z)<2.6)b.startle(p.pos);p.face={open:1};yield*this.wait(1.5)}
  startle(from){const p=this.p;if(!this.free||p.anchor)return;
    // のんびりやと ねぼすけは、おどろかない
    if(this.id.sig==='mama'||(this.id.sig==='doze'&&this.kind==='sleep')){p.earF=2;p.jv+=1;return}if(this.id.sig==='shy'){this.start(this._shy(4),'びくびく','startle');return}if(this.kind==='eat'){p.jv+=3;p.earF=2;return}this.start(this._startle(from),'びくっ','startle')}
  *_startle(from){const p=this.p,s=this.sim;const was=this.last==='sleep';p.set(was?'stand':'sit',12);let v=2.1,h=.001;p.earF=2;p.face={open:1.2,star:0,mouth:'o'};this.focus=from.clone().add(new V3(0,.4,0));try{while(h>0){v-=9*this.dt;h+=v*this.dt;p.air=max(0,h);yield}p.air=0;p.bump(2.5);s.snd.thud(.4,p.size);yield*this.wait(1.3)}finally{this.focus=null;p.air=0}}
  *tackle(){const p=this.p,s=this.sim,o=one(s.brains.filter(b=>b!==this&&b.free&&!b.p.anchor&&b.kind!=='sleep'));if(!o){yield*this.idle();return}
    let t=0;p.set('stand',8);while(t<5){const d=hypot(o.p.pos.x-p.pos.x,o.p.pos.z-p.pos.z),R=.46*(p.size+o.p.size)*(p.real?1:.82);if(d<R+.1)break;if(!o.free||o.p.anchor)return;t+=this.dt;this.turn(atan2(o.p.pos.x-p.pos.x,o.p.pos.z-p.pos.z),6);const sp=(p.real?1.6:1.25)*(.55+.45*p.size);p.v=sp*(this.rdt?this.dt/this.rdt:1);p.run+=(1-p.run)*min(1,this.dt*5);p.pos.x+=sin(p.yaw)*sp*this.dt;p.pos.z+=cos(p.yaw)*sp*this.dt;yield}
    p.v=0;if(t>=5||!o.free||o.p.anchor)return;p.bump(2);o.p.bump(3);s.snd.thud(.6,p.size);s.snd.squeak(o.p.vo);s.fx.dust(o.p.pos,o.p.size);const a=p.yaw;
    if(random()<.55){o.p.yaw=a;o.start(o.somersault(1,1),'ころりん','roll')}else o.start(o._knock(a),'わちゃわちゃ','knock');
    if(random()<.5){yield*this.wait(.25);yield*this.somersault(1,1)}else{p.set('belly',7);p.face={happy:1};yield*this.wait(1.6);p.set('sit',4);yield*this.wait(.8)}}
  *_knock(a){const p=this.p,s=this.sim;p.set('hug',7);p.face={happy:1};let t=2.6;while(t>0){t-=this.dt;p.off('legL',26*sin(t*15),0,0);p.off('legR',-26*sin(t*15),0,0);p.off('armL',20*sin(t*13),0,0);p.off('armR',20*sin(t*13+1),0,0);p.roll=.25*sin(t*6);if(random()<this.dt*1.4)s.snd.squeak(p.vo);yield}p.roll=0;p.set('sit',4);yield*this.wait(1)}
  *ball(){const p=this.p,s=this.sim;const b=s.balls.filter(b=>!b.busy).sort((a,c)=>a.p.distanceToSquared(p.pos)-c.p.distanceToSquared(p.pos))[0];if(!b){yield*this.idle();return}let n=2+random()*3|0,t=0;p.set('stand',7);this.focus=b.p;
    try{while(n>0&&t<11&&!b.gone){t+=this.dt;const dx=b.p.x-p.pos.x,dz=b.p.z-p.pos.z,d=hypot(dx,dz);this.turn(atan2(dx,dz),6);const sp=(p.real?1.35:1.1)*(.55+.45*p.size);p.v=sp*(this.rdt?this.dt/this.rdt:1);p.run+=(.7-p.run)*min(1,this.dt*5);p.pos.x+=sin(p.yaw)*sp*this.dt;p.pos.z+=cos(p.yaw)*sp*this.dt;
      if(d<b.r+.52*p.size&&b.p.y<this.w.H(b.p.x,b.p.z)+1){n--;const c=this.w.center,a=random()<.4?atan2(c[0]-b.p.x,c[1]-b.p.z):p.yaw+rnd(-.5,.5);b.v.set(sin(a)*rnd(1.6,2.8),rnd(1.4,2.8),cos(a)*rnd(1.6,2.8));p.bump(1.6);s.snd.boing(b.r);let u=.5;p.v=0;p.set('up',12);while(u>0){u-=this.dt;yield}p.set('stand',8)}yield}
      p.v=0;if(!b.gone&&!b.busy&&hypot(b.p.x-p.pos.x,b.p.z-p.pos.z)<1.3){this.focus=null;yield*this.backPlay()}}finally{this.focus=null;p.v=0}}
  // ---- あそび場
  *use(a){if(a.busy)return;a.busy=this;try{yield*this['on_'+a.type](a)}finally{if(a.busy===this)a.busy=null}}
  leave(x,z,yaw){const p=this.p;p.anchor=null;const q=this.w.inside(x,z);p.pos.set(q[0],this.w.H(q[0],q[1]),q[1]);if(yaw!==undefined)p.yaw=yaw}
  // 体を なめらかに 移す
  *hop(fn,T0=.55,h=.45){const p=this.p,f=p.center(new V3()),q0=p.root.quaternion.clone();const o=fn();const cen=!!o.center;let u=0;p.bump(1.2);const start=p.root.position.clone();while(u<1){u=min(1,u+this.dt/T0);const o=fn();const pp=(cen?f:start).clone().lerp(o.p,u);pp.y+=h*4*u*(1-u);p.anchor={p:pp,q:q0.clone().slerp(o.q,u),center:cen};yield}}
  *on_swing(a){const p=this.p,s=this.sim;if(!this.drop){const ap=a.approach();if(!(yield*this.goto(ap.x,ap.z,0,.15))){return}yield*this.faceTo(ap.x+sin(a.yaw)*1,ap.z+cos(a.yaw))}this.drop=0;p.set('swing',7);const seat=()=>({p:a.seat(new V3()),q:a.quat(new Q())});yield*this.hop(seat,.5,.3);a.kick(1.1);let t=rnd(12,20);this.free=false;let ph=0;
    while(t>0){t-=this.dt;const o=seat();p.anchor=o;a.pump=min(1,t);const w=a.angV;p.off('legL',-34*clamp(w*.8,-1,1)+6,0,0);p.off('legR',-34*clamp(w*.8,-1,1)+6,0,0);p.off('chest',-12*clamp(w*.6,-1,1),0,0);p.off('head',-6*w,0,0);p.face={happy:abs(a.ang)>.32?1:0,open:1,mouth:abs(a.ang)>.32?'smile':'w',jaw:p.real&&abs(a.ang)>.35?10:0};if(random()<this.dt*.25)s.snd.squeak(p.vo);if(random()<this.dt*.35)s.fx.note(p.headPos(va),p.size);yield}
    // とびおりる
    const c=p.root.position.clone(),d=new V3(sin(a.yaw),0,cos(a.yaw));this.leave(c.x+d.x*.3,c.z+d.z*.3,a.yaw);p.air=max(.02,c.y-p.pos.y);this.vel.set(d.x*(.9+a.angV*.6),1.2,d.z*(.9+a.angV*.6));yield*this.fall();if(random()<.45)yield*this.somersault(1)}
  *on_slide(a){const p=this.p,s=this.sim;const st=a.stairs;if(!this.drop){if(!(yield*this.goto(st[0].x,st[0].z,0,.16)))return;this.free=false;yield*this.faceTo(st[1].x,st[1].z);
      if(a.ladder){p.set('climb',7);const q=new Q().setFromAxisAngle(Y,atan2(st[1].x-st[0].x,st[1].z-st[0].z));const A=st[0].clone(),B=st[1].clone();const out=new V3(sin(atan2(B.x-A.x,B.z-A.z)),0,cos(atan2(B.x-A.x,B.z-A.z)));const at=u=>({p:A.clone().lerp(B,u).addScaledVector(out,-.22*p.size).add(new V3(0,.42*p.size,0)),q,center:true});yield*this.hop(()=>at(0),.4,.05);let u=0;while(u<1){u+=this.dt/2.6*(.35+.65*abs(sin(u*22)));const w=u*22;p.anchor=at(u);p.off('armL',22*sin(w),0,0);p.off('armR',-22*sin(w),0,0);p.off('legL',-18*sin(w),0,0);p.off('legR',18*sin(w),0,0);p.off('hips',0,0,5*sin(w));if(sin(w)*sin(w-this.dt*8)<0)s.snd.tap(p.size);yield}}
      else{for(let i=1;i<st.length;i++){const A=st[i-1],B=st[i];p.set('stand',8);const yaw=atan2(B.x-A.x,B.z-A.z);const n=B.y-A.y>.05;const f0=p.pos.clone();if(p.anchor)f0.copy(p.anchor.p);const q=new Q().setFromAxisAngle(Y,yaw);let u=0;const q0=p.root.quaternion.clone(),T0=n?.62:.5;while(u<1){u=min(1,u+this.dt/T0);const e=u*u*(3-2*u);const v=f0.clone().lerp(B,e);v.y=lerp(f0.y,B.y,clamp(e*1.6))+(n?.10*sin(PI*u):0);p.anchor={p:v,q:q0.clone().slerp(q,min(1,u*1.6)),stand:1};p.off('armL',-40*sin(PI*u),0,0);p.off('legR',-26*sin(PI*u),0,0);p.off('hips',-14*sin(PI*u)*n,0,0);yield}p.bump(1.2);s.snd.tap(p.size);yield*this.wait(.1)}}}
    this.drop=0;this.free=false;p.set('slide',7);const P=a.path,q=new Q(),at=u=>{const o=P.getPointAt(clamp(u)),t=P.getTangentAt(clamp(u));const yaw=atan2(t.x,t.z),pi=-Math.asin(clamp(t.y,-1,1));return{p:o,q:new Q().setFromAxisAngle(Y,yaw).multiply(q.setFromAxisAngle(X,pi).clone())}};yield*this.hop(()=>at(0),.5,.22);let wt=rnd(.5,1.4);while(wt>0){wt-=this.dt;p.anchor=at(0);p.off('chest',4*sin(wt*7),0,0);yield}
    let u=0,v=.35;const L=P.getLength();s.snd.slide(L);p.face={happy:1,mouth:'big',jaw:16};while(u<1){const t=P.getTangentAt(clamp(u));v+=(-t.y*8.5-v*.9)*this.dt;v=max(v,.5);u+=v*this.dt/L;p.anchor=at(u);p.off('armL',14*sin(u*30),0,0);p.off('armR',14*sin(u*30+2),0,0);yield}
    const e=P.getPointAt(1),t=P.getTangentAt(1);this.leave(e.x+t.x*.2,e.z+t.z*.2,atan2(t.x,t.z));p.air=max(.02,e.y-p.pos.y);this.vel.set(t.x*v*.8,.8,t.z*v*.8);p.face={happy:1};yield*this.fall();s.fx.dust(p.pos,p.size);yield*this.somersault(1,1)}
  *on_tree(a){const p=this.p,s=this.sim;if(!(yield*this.goto(a.x+sin(a.yaw)*(a.r+.55*p.size),a.z+cos(a.yaw)*(a.r+.55*p.size),0,.15)))return;yield*this.faceTo(a.x,a.z);this.free=false;p.set('climb',6);const yaw=a.yaw+PI,q=new Q().setFromAxisAngle(Y,yaw),R=a.r+(p.real?.27:.22)*p.size,g=this.w.H(a.x,a.z),at=h=>({p:new V3(a.x+sin(a.yaw)*R,g+h,a.z+cos(a.yaw)*R),q,center:true});const h0=.42*p.size;yield*this.hop(()=>at(h0),.4,.1);let h=h0;const top=a.h*rnd(.75,1);
    while(h<top){const w=h*11;h+=this.dt*.42*(.3+.7*abs(sin(w)));p.anchor=at(h);p.off('armL',20*sin(w),0,0);p.off('armR',-20*sin(w),0,0);p.off('legL',-20*sin(w),0,0);p.off('legR',20*sin(w),0,0);p.off('hips',0,0,6*sin(w));p.face={open:1};if(random()<this.dt*1.5)s.snd.rub();yield}
    this.label='きのうえ';let t=rnd(3,6);while(t>0){t-=this.dt;p.anchor=at(h+.015*sin(t*2));p.off('head',0,50*sin(t*.9),0);p.face={open:t<1.2?.4:1};yield}
    this.label='ずるずる';p.face={open:1.1,mouth:'o'};s.snd.slip();let v=0;while(h>h0*.9){v=min(3.2,v+4*this.dt);h-=v*this.dt;p.anchor=at(h);p.off('armL',8*sin(h*60),0,0);yield}
    this.leave(p.anchor.p.x+sin(a.yaw)*.12,p.anchor.p.z+cos(a.yaw)*.12,a.yaw+PI);p.set('back',8);p.bump(4);s.snd.thud(.8,p.size);s.fx.dust(p.pos,p.size);s.fx.star(p.headPos(va),p.size);p.face={star:1};yield*this.wait(2.2)}
  *on_type(a){const p=this.p,s=this.sim;if(this.drop){p.pos.set(a.x,this.w.H(a.x,a.z),a.z);p.anchor=null;p.set('type',9);p.bump(3);s.snd.tap()}if(!this.drop&&!(yield*this.goto(a.x,a.z,0,.12)))return;this.drop=0;yield*this.faceTo(a.x+sin(a.yaw),a.z+cos(a.yaw));p.set('type',6);let t=rnd(8,14),k=0;this.focus=a.look;p.lookK=.5;
    try{while(t>0){t-=this.dt;k-=this.dt;const w=t*13;p.off('armL',16*max(0,sin(w)),0,0);p.off('armR',16*max(0,-sin(w)),0,0);p.off('foreL',14*max(0,sin(w)),0,0);p.off('foreR',14*max(0,-sin(w)),0,0);p.face={open:.95,happy:t<1.2?1:0,star:t%5<.8?1:0};if(k<0){k=rnd(.10,.24);s.snd.key();this.w.typed()}yield}this.w.enter();s.snd.key(1);s.fx.note(p.headPos(va),p.size);p.bump(1.5);yield*this.wait(1)}finally{this.focus=null}}
  *on_mug(a){const p=this.p,s=this.sim;if(!this.drop&&!(yield*this.goto(a.x+sin(a.yaw)*(a.r+.5*p.size),a.z+cos(a.yaw)*(a.r+.5*p.size),0,.15)))return;this.drop=0;this.free=false;p.set('peek',7);const q=new Q().setFromAxisAngle(Y,a.yaw),g=this.w.H(a.x,a.z);const at=h=>({p:new V3(a.x,g+h,a.z),q,stand:1});const hi=a.h-.80*p.size*(p.real?1:.62);yield*this.hop(()=>at(hi),.75,.7);p.bump(2);s.snd.clink();let t=rnd(9,15);const sleepy=random()<.45;this.label=sleepy?'すっぽり すやすや':'すっぽり';let z=1;
    while(t>0){t-=this.dt;const d=!sleepy&&t%5<1.1?sin(PI*(t%5)/1.1):0;p.anchor=at(hi-.42*p.size*d);p.off('chest',0,4*sin(t*1.7),0);if(sleepy&&t>1.5){p.lookK=0;p.off('head',16,0,12);p.face={sleep:1,blush:.8};if((z-=this.dt)<0){z=2.6;s.fx.zzz(p.headPos(va),p.size)}}else{p.lookK=1;p.face={happy:t%4<1.5?1:0}}yield}
    this.leave(a.x+sin(a.yaw)*(a.r+.55*p.size),a.z+cos(a.yaw)*(a.r+.55*p.size),a.yaw);p.air=.5;this.vel.set(sin(a.yaw)*.4,1.2,cos(a.yaw)*.4);yield*this.fall()}
  *on_bed(a){const p=this.p;if(!(yield*this.goto(a.x+rnd(-.5,.5)*a.sx,a.z+rnd(-.5,.5)*a.sz,0,.15)))return;p.yaw+=0;yield*this.faceTo(a.x+sin(a.yaw)*3,a.z+cos(a.yaw)*3);if(random()<.5&&a.pen)yield*this.write(a);else yield*this.sleep()}
  *write(){const p=this.p,s=this.sim;this.label='なにか かいてる';p.set('belly',4);let t=rnd(5,8);const b=s.newPen();b.visible=true;s.scene.add(b);try{while(t>0){t-=this.dt;p.off('armR',10*sin(t*9),12*sin(t*3),0);p.off('foreR',-16+8*sin(t*11),0,0);p.off('head',10,-14,-8);p.face={open:.7};p.paw('R',va);b.position.copy(va);b.quaternion.setFromEuler(new T.Euler(-.5,p.yaw,.35+.12*sin(t*9)));b.scale.setScalar(p.size);if(random()<this.dt*3)s.snd.rub(.6);yield}p.face={happy:1};yield*this.wait(1)}finally{s.scene.remove(b)}}
  // ---- 空中と着地
  *fall(){const p=this.p,s=this.sim,v=this.vel;while(p.air>0){v.y-=9.5*this.rdt;p.air+=v.y*this.rdt;const q=this.w.inside(p.pos.x+v.x*this.rdt,p.pos.z+v.z*this.rdt);const g0=p.pos.y;p.pos.x=q[0];p.pos.z=q[1];p.pos.y=this.w.H(q[0],q[1]);p.air+=g0-p.pos.y;p.off('armL',-20*sin(p.t*22),0,18);p.off('armR',-20*sin(p.t*22+1),0,-18);p.off('legL',14*sin(p.t*20),0,0);p.off('legR',-14*sin(p.t*20),0,0);yield}
    const k=min(1,-v.y/6);p.air=0;p.bump(2+5*k);s.snd.thud(.35+.6*k,p.size);if(k>.35)s.fx.dust(p.pos,p.size)}
  // ---- さわられた
  *dropped(){const p=this.p,v=this.vel,sp=hypot(v.x,v.z);p.set('hang',8);p.face={open:1.15,mouth:'o'};yield*this.fall();if(sp>1.4){p.yaw=atan2(v.x,v.z);yield*this.somersault(min(3,1+sp/2|0),1)}else{p.set('sit',9);p.face={happy:1};this.sim.snd.squeak(p.vo);yield*this.wait(1.6)}}
  poked(n){const p=this.p,s=this.sim;p.bump(3.4);p.earF=1.5;s.snd.squeak(p.vo);this.poke+=1;s.fx.heart(p.headPos(va),p.size,1);
    if(p.anchor||!this.free){if(this.kind==='swing')for(const a of this.w.spots)if(a.busy===this)a.kick(a.angV>=0?1.2:-1.2);return}
    if(this.kind==='sleep'&&random()<.6){this.sleepy=.8;return}
    if(this.kind==='eat'&&this.poke<2.6)return;
    if(this.poke>2.6&&this.id.sig!=='mama'){this.start(this._tired(),'やられた〜','poke');return}
    const q=REACT[this.id.sig];if(q&&random()<.75)this.start(this[q[0]](),q[1],'poke');else this.start(this._poke(),'つんつん','poke')}
  *_poke(){const p=this.p;this.focus=this.sim.camPos;try{const r=random();if(r<.35){p.set('sit',9);p.face={gyu:1,open:.1};yield*this.wait(.5);p.face={happy:1};p.tilt=one([-18,18]);yield*this.wait(1.6)}else if(r<.6){p.set('up',10);p.face={happy:1,mouth:'big',jaw:10};let t=1.5;while(t>0){t-=this.dt;p.off('hips',0,0,8*sin(t*12));yield}p.set('sit',5);p.bump(2);yield*this.wait(.8)}else if(r<.8){this.focus=null;yield*this.somersault(1,1)}else{p.set('hug',8);p.face={happy:1};let t=2.2;while(t>0){t-=this.dt;p.off('legL',20*sin(t*14),0,0);p.off('legR',-20*sin(t*14),0,0);yield}}}finally{this.focus=null}}
  *_tired(){const p=this.p;this.poke=0;p.face={star:1,mouth:'o'};p.set('up',8);yield*this.wait(.5);p.set('back',6);p.bump(4);this.sim.snd.thud(.8,p.size);this.sim.fx.star(p.headPos(va),p.size);p.face={sleep:1,tongue:1,jaw:12};yield*this.wait(2.4);p.set('sit',4);p.face={happy:1};yield*this.wait(1)}
  // ---- その子だけの くせ
  others(f=()=>true){return this.sim.brains.filter(b=>b!==this&&f(b))}
  *beside(o,ang,gap=1){const p=this.p,q=o.p,R=.46*(p.size+q.size)*gap;return yield*this.goto(q.pos.x+sin(ang)*R,q.pos.z+cos(ang)*R,0,.14,9)}
  camYaw(){const c=this.sim.camPos,p=this.p.pos;return atan2(c.x-p.x,c.z-p.z)}
  // だいふく：ちいさい子の そばにすわって、なでてあげる
  *sig_mama(){const p=this.p,s=this.sim,o=one(this.others(b=>b.free&&!b.p.anchor));if(!o){yield*this.idle();return}yield*this.beside(o,atan2(p.pos.x-o.p.pos.x,p.pos.z-o.p.pos.z),1.05);p.set('sit',4);p.bump(2.4);s.snd.thud(.6,p.size);this.focus=o.p.headPos(new V3());try{let t=5,h=.5;const side=()=>wrap(atan2(o.p.pos.x-p.pos.x,o.p.pos.z-p.pos.z)-p.yaw)>0?'L':'R';while(t>0){t-=this.dt;h-=this.dt;const d=wrap(atan2(o.p.pos.x-p.pos.x,o.p.pos.z-p.pos.z)-p.yaw);if(abs(d)>.7)this.turn(p.yaw+d,1.6);o.p.headPos(this.focus);const near=hypot(o.p.pos.x-p.pos.x,o.p.pos.z-p.pos.z)<1.3;if(near){const k=side();p.off('arm'+k,-42,0,k==='L'?16:-16);p.off('fore'+k,-10+16*sin(t*5),0,0);if(h<0){h=1.3;s.fx.heart(o.p.headPos(va),o.p.size,1);o.p.jv+=.5}}p.face={happy:1};yield}}finally{this.focus=null}}
  *_slow(){const p=this.p,s=this.sim;p.set('sit',3);yield*this.wait(1.1);p.face={open:1.1,mouth:'o'};this.focus=s.camPos;try{let t=2.2;while(t>0){t-=this.dt;p.tilt=14;yield}p.tilt=0;p.face={happy:1};s.snd.squeak(p.vo);yield*this.wait(1.6)}finally{this.focus=null}}
  // ころまる：ひろばを ぐるぐる走って、つづけて でんぐりがえり
  *sig_zoom(){const p=this.p,c=this.w.center,R=(this.w.R||3.4)*.62,a0=atan2(p.pos.x-c[0],p.pos.z-c[1]),d=one([-1,1]);p.face={happy:1};for(let i=1;i<=9;i++){const a=a0+d*i*.75;if(!(yield*this.goto(c[0]+sin(a)*R,c[1]+cos(a)*R*(this.w.B?.5:1),1,.45,3)))break;p.face={happy:1}}yield*this.somersault(3,1)}
  *_boing(){const p=this.p;p.set('up',12);p.face={happy:1,mouth:'big',jaw:12};for(let i=0;i<3;i++){this.vel.set(0,2.6,0);p.air=.03;yield*this.fall();p.set('up',12);yield*this.wait(.08)}yield*this.somersault(1,1)}
  // きなこ：画面のこちらまで来て、手をふる
  *sig_cling(){const p=this.p,s=this.sim,t=s.ctlTarget?.()||new V3(),c=s.camPos,a=atan2(c.x-t.x,c.z-t.z);yield*this.goto(t.x+sin(a)*1.9,t.z+cos(a)*1.9,1,.3,7);yield*this._wave()}
  *_wave(){const p=this.p,s=this.sim;this.focus=s.camPos;try{let t=.8;while(t>0&&this.turn(this.camYaw(),6)>.1){t-=this.dt;yield}p.set('up',8);p.bump(1.5);s.snd.squeak(p.vo);t=2.6;while(t>0){t-=this.dt;p.off('armR',-16+20*sin(t*13),0,-18+14*sin(t*13));p.off('hips',0,0,6*sin(t*6.5));p.face={happy:1,mouth:'big',jaw:12,blush:1};if(random()<this.dt*1.2)s.fx.heart(p.headPos(va),p.size,1);yield}p.set('sit',5);p.bump(2);p.tilt=16;p.face={star:1,blush:1};yield*this.wait(1.6);p.tilt=0}finally{this.focus=null}}
  // もちこ：だいふく（いなければ だれか）の うしろに かくれて、ちらっと見る
  *sig_shy(){const p=this.p,o=this.others(b=>!b.p.anchor&&b.free).sort((a,b)=>b.p.size-a.p.size)[0];if(o){const c=this.sim.camPos,a=atan2(o.p.pos.x-c.x,o.p.pos.z-c.z);yield*this.beside(o,a+.85,1.0)}yield*this._shy(5)}
  *_shy(n=3.4){const p=this.p,s=this.sim;p.set('shy',8);p.earF=1.5;let t=0;this.focus=s.camPos;p.lookK=.2;try{while(t<n){t+=this.dt;const peek=t%2.2>1.5;p.face=peek?{open:1.1,blush:1}:{sleep:1,blush:1};const k=peek?1:0;this.pk=(this.pk||0)+(k-(this.pk||0))*min(1,this.dt*9);for(const h of['L','R']){p.off('arm'+h,16*this.pk,0,0);p.off('fore'+h,22*this.pk,0,0)}p.off('head',-20*this.pk,0,8*this.pk);p.off('chest',0,0,1.6*sin(t*24)*(1-this.pk));yield}p.set('sit',4);p.face={blush:1};yield*this.wait(.8)}finally{this.focus=null}}
  // ごまお：あるきながら ねてしまう
  *sig_doze(){const p=this.p,s=this.sim,q=this.w.random();yield*this.goto(q[0],q[1],0,.2,rnd(1.6,3));p.set('stand',4);p.lookK=0;let t=0;while(t<2.6){t+=this.dt;const n=t%1.3/1.3;p.off('neck',26*n*n,0,0);p.off('head',22*n*n,0,5);p.face={open:1-n,sleep:n>.6?1:0};yield}yield*this._plop()}
  *_plop(){const p=this.p,s=this.sim;p.lookK=0;p.set('flop',3.4);p.bump(3);s.snd.thud(.6,p.size);let t=rnd(5,8),z=.8;p.breath=2.4;while(t>0){t-=this.dt;p.face={sleep:1,jaw:4+3*sin(t*1.5),blush:.7};if((z-=this.dt)<0){z=2;s.fx.zzz(p.headPos(va),p.size)}yield}}
  // ささみ：たべている子の ささを もらってしまう
  *sig_steal(){const p=this.p,s=this.sim,o=one(this.others(b=>b.hold&&b.free&&!b.p.anchor));if(!o){const f=s.nearFood(this);this.label='もぐもぐ';yield*this.eat(f);return}yield*this.beside(o,atan2(p.pos.x-o.p.pos.x,p.pos.z-o.p.pos.z),1);if(!o.hold||!o.free)return;yield*this.faceTo(o.p.pos.x,o.p.pos.z);p.set('up',10);yield*this.wait(.35);if(!o.hold)return;s.snd.slip();o.start(o._robbed(this),'とられた','robbed');yield*this.eat(null)}
  *_robbed(by){const p=this.p;p.set('sit',9);p.earF=2;this.focus=by.p.headPos(new V3());try{let t=2.8;while(t>0){t-=this.dt;by.p.headPos(this.focus);p.face={open:1.2,mouth:'mm'};p.tilt=t<1.6?-14:0;yield}}finally{this.focus=null;p.tilt=0}this.hunger=1}
  *_beg(){const p=this.p,s=this.sim;this.focus=s.camPos;try{p.set('eat',7);let t=2.8;while(t>0){t-=this.dt;const k=.5+.5*sin(t*9);p.face={star:1,jaw:8+16*k,mouth:'big'};p.off('head',-14,0,0);p.off('armL',-20*k,0,0);p.off('armR',-20*k,0,0);if(s.nearFood(this))break;yield}}finally{this.focus=null}this.hunger=1;const f=s.nearFood(this);if(f){this.label='もぐもぐ';yield*this.eat(f)}}
  // あずき：そっと近づいて「わっ」
  *sig_prank(){const p=this.p,s=this.sim,o=one(this.others(b=>b.free&&!b.p.anchor));if(!o){yield*this.idle();return}this.label='そろり そろり';const k=this.tempo;this.tempo=.6;try{yield*this.beside(o,o.p.yaw+PI,1.0)}finally{this.tempo=k}if(!o.free||o.p.anchor)return;yield*this.faceTo(o.p.pos.x,o.p.pos.z);this.label='わっ！';p.set('up',14);p.bump(3);p.face={open:1.2,mouth:'big',jaw:26};s.snd.sneeze(p.vo*.9);o.startle(p.pos);yield*this.wait(.8);this.label='けらけら';p.set('hug',7);let t=2.4;while(t>0){t-=this.dt;p.face={happy:1,jaw:8+8*sin(t*18),mouth:'big'};p.off('legL',22*sin(t*14),0,0);p.off('legR',-22*sin(t*14),0,0);p.off('chest',3*sin(t*18),0,0);if(random()<this.dt*2.4)s.snd.squeak(p.vo);yield}}
  *_back(){const p=this.p,s=this.sim;this.focus=s.camPos;try{let t=.7;while(t>0&&this.turn(this.camYaw(),7)>.1){t-=this.dt;yield}p.face={gyu:p.real?0:1,open:.4};const y=this.camYaw();p.set('up',12);this.vel.set(sin(y)*1.6,3.2,cos(y)*1.6);p.air=.03;s.snd.squeak(p.vo*.9);yield*this.fall();p.set('belly',9);p.bump(3);yield*this.wait(.9);p.set('sit',6);p.face={happy:1};yield*this.wait(1)}finally{this.focus=null}}
  // おはぎ：おどる。近くの子に うつることも
  *sig_dance(){yield*this._dance(7);yield*this.wait(.5)}
  *_dance(n=3.4){const p=this.p,s=this.sim;{let q=.9;while(q>0&&this.turn(this.camYaw(),5)>.1){q-=this.dt;yield}}p.set('up',7);let t=0,b=0;while(t<n){t+=this.dt;const w=t*7.4;p.off('hips',0,14*sin(w*.5),11*sin(w));p.off('chest',0,-9*sin(w*.5),-13*sin(w));p.off('head',0,0,11*sin(w));p.off('armL',16*sin(w),0,14*sin(w));p.off('armR',-16*sin(w),0,14*sin(w));p.kb=.05*abs(sin(w));this.turn(p.yaw+1,1.1*(sin(t*.9)>0?1:-1));p.face={happy:1,mouth:'smile'};if((b-=this.dt)<0){b=.85;s.fx.note(p.headPos(va),p.size);s.snd.tap(p.size)}
      if(n>5&&random()<this.dt*.35){const o=one(this.others(b=>b.free&&!b.p.anchor&&['sit','walk','flop'].includes(b.kind)&&hypot(b.p.pos.x-p.pos.x,b.p.pos.z-p.pos.z)<2.6));if(o)o.start(o._dance(4),'つられて おどる','dance')}yield}p.kb=0;p.set('sit',5);p.bump(2)}
  pet(){this.petT=.7;if(this.kind==='pet'||this.p.anchor||!this.free)return;if(this.kind==='sleep')return;const lay=['back','hug','belly','side','flop'].includes(this.p.pose);this.start(this._pet(lay?this.p.pose:null),'うっとり','pet')}
  *_pet(keep){const p=this.p,s=this.sim;p.set(keep||'sit',4);let t=0,h=.6;p.lookK=.25;while(this.petT>0){this.petT-=this.dt;t+=this.dt;h-=this.dt;const k=smooth(0,1,t);p.face={happy:t>.5?1:0,open:.6,blush:1,jaw:p.real?6*k:0,mouth:t>1.2?'smile':'w',tongue:.3*k};p.off('head',-10*k,0,9*sin(t*1.6)*k);p.off('chest',0,0,3*sin(t*1.6)*k);p.tilt=10*k;if(h<0){h=.75;s.fx.heart(p.headPos(va),p.size,1)}s.snd.purr(k);yield}
    p.tilt=0;this.hunger=max(0,this.hunger-.05);p.face={happy:1};yield*this.wait(.9);if(!keep&&t>4&&random()<.6){this.label='とろん';p.set('back',3);p.bump(1);p.face={happy:1};yield*this.wait(2.5)}}
}
const REACT={mama:['_slow','……ん？'],zoom:['_boing','わーい'],cling:['_wave','えへへ'],shy:['_shy','はずかしい'],doze:['_plop','ぐー'],steal:['_beg','ささ、ある？'],prank:['_back','おかえしだ'],dance:['_dance','ふりふり']};
const SIG={mama:'みまもり',zoom:'だいばくそう',cling:'かまって',shy:'かくれんぼ',doze:'ねおち',steal:'ぬすみぐい',prank:'いたずら',dance:'おどる'};
const p_size=b=>b.p.size;
