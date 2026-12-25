// ハート・星・ほこり・音符など、ふわっと出て消えるもの
import * as T from 'three';
import {canvas} from './kit.js?v=20261225b';
const {sin,cos,PI,random}=Math,V3=T.Vector3;
const draw={
  heart:x=>{x.fillStyle='#ff7d92';x.beginPath();x.moveTo(32,54);x.bezierCurveTo(-6,30,8,6,24,10);x.quadraticCurveTo(31,12,32,20);x.quadraticCurveTo(33,12,40,10);x.bezierCurveTo(56,6,70,30,32,54);x.fill();x.fillStyle='rgba(255,255,255,.65)';x.beginPath();x.ellipse(20,21,5,7,.6,0,7);x.fill()},
  star:x=>{x.fillStyle='#ffd34d';x.beginPath();for(let i=0;i<10;i++){const a=i*PI/5-PI/2,r=i%2?12:27;x.lineTo(32+cos(a)*r,33+sin(a)*r)}x.closePath();x.lineJoin='round';x.lineWidth=5;x.strokeStyle='#ffd34d';x.stroke();x.fill()},
  z:x=>{x.strokeStyle='#fff';x.lineWidth=13;x.lineCap=x.lineJoin='round';const f=()=>{x.beginPath();x.moveTo(18,16);x.lineTo(46,16);x.lineTo(18,48);x.lineTo(46,48);x.stroke()};f();x.strokeStyle='#7f93c9';x.lineWidth=7;f()},
  dust:x=>{const g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'rgba(238,226,200,.85)');g.addColorStop(1,'rgba(238,226,200,0)');x.fillStyle=g;x.fillRect(0,0,64,64)},
  puff:x=>{const g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)},
  note:x=>{x.fillStyle=x.strokeStyle='#5fae7c';x.lineWidth=6;x.beginPath();x.ellipse(22,48,11,8,-.3,0,7);x.fill();x.beginPath();x.moveTo(31,47);x.lineTo(31,12);x.quadraticCurveTo(48,18,47,32);x.stroke()},
  leaf:x=>{x.fillStyle='#6fb04a';x.beginPath();x.moveTo(8,50);x.quadraticCurveTo(12,14,56,10);x.quadraticCurveTo(48,48,8,50);x.fill()}};
export class Fx{
  constructor(scene){this.g=new T.Group();scene.add(this.g);this.tx={};for(const k in draw){const t=new T.CanvasTexture(canvas(64,64,draw[k]));t.colorSpace=T.SRGBColorSpace;this.tx[k]=t}this.P=[];for(let i=0;i<90;i++){const m=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,toneMapped:false}));m.visible=false;m.renderOrder=20;this.g.add(m);this.P.push({m,t:0})}this.i=0}
  emit(k,p,v,o){const q=this.P[this.i=(this.i+1)%this.P.length];q.m.visible=true;q.m.material.map=this.tx[k];q.m.material.opacity=1;q.m.material.needsUpdate=true;q.m.position.copy(p);q.v=v;q.g=o.g||0;q.T=q.t=o.t||1.2;q.s=o.s||.2;q.gr=o.gr||0;q.w=o.w||0;q.r=o.r||0;q.m.material.rotation=o.r0||0;q.ph=random()*7}
  heart(p,s,n=1){for(let i=0;i<n;i++)this.emit('heart',new V3(p.x+(random()-.5)*.5*s,p.y+.42*s,p.z+(random()-.5)*.3*s),new V3((random()-.5)*.25,.55+random()*.25,0),{t:1.4,s:.19*s+.05,w:.12})}
  star(p,s){for(let i=0;i<5;i++){const a=i/5*7;this.emit('star',new V3(p.x+cos(a)*.35*s,p.y+.48*s,p.z+sin(a)*.35*s),new V3(cos(a)*.5,.35,sin(a)*.5),{t:1.2,s:.15*s+.03,r:3})}}
  zzz(p,s){this.emit('z',new V3(p.x+.15*s,p.y+.45*s,p.z),new V3(.13,.28,0),{t:2.6,s:.15*s+.04,gr:.10,w:.1})}
  dust(p,s){for(let i=0;i<4;i++){const a=random()*7;this.emit('dust',new V3(p.x+cos(a)*.3*s,p.y+.08,p.z+sin(a)*.3*s),new V3(cos(a)*.7*s,.25,sin(a)*.7*s),{t:.7,s:.24*s,gr:.5})}}
  puff(p,s){for(let i=0;i<5;i++)this.emit('puff',p.clone(),new V3((random()-.5)*1.2,(random()-.4)*.6,(random()-.5)*1.2),{t:.6,s:.10*s,gr:.5})}
  note(p,s){this.emit('note',new V3(p.x+(random()-.5)*.5*s,p.y+.45*s,p.z),new V3((random()-.5)*.3,.5,0),{t:1.6,s:.18*s+.05,w:.15})}
  crumbs(p,s){for(let i=0;i<3;i++)this.emit('leaf',p.clone(),new V3((random()-.5)*.9,.5+random()*.6,(random()-.5)*.9),{t:.8,s:.055*s+.012,g:3.4,r:8,r0:random()*7})}
  steam(p){this.emit('puff',new V3(p.x+(random()-.5)*.3,p.y,p.z+(random()-.5)*.3),new V3(0,.30,0),{t:2.6,s:.22,gr:.22,w:.1});this.P[this.i].o=.28}
  update(dt){for(const q of this.P){if(q.t<=0)continue;q.t-=dt;if(q.t<=0){q.m.visible=false;q.o=0;continue}const u=1-q.t/q.T;q.v.y-=q.g*dt;q.m.position.addScaledVector(q.v,dt);q.m.position.x+=sin(q.t*5+q.ph)*q.w*dt*2;const s=q.s*(1+q.gr*u*3)*Math.min(1,u*7+.2);q.m.scale.set(s,s,s);q.m.material.opacity=Math.min(1,(1-u)*2.4)*(q.o||1);q.m.material.rotation+=q.r*dt}}
}
