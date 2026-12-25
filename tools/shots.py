from pw import *
import sys
OUT='/home/claude/pandas2/'
pg=page(1200,800);pg.route('**/fonts.g*/**',lambda r:r.abort());pg.route('**/yuttari.mp3',lambda r:r.abort())
def scene(place,look,sky,num): pg.goto(f'http://127.0.0.1:{PORT}/pandas2/?place={place}&look={look}&sky={sky}&num={num}');pg.wait_for_function("window.__G&&__G.ready");pg.evaluate("__G.manual=true;__G.close()")
# st: [番号,x,z,yaw,姿勢,顔,動作] 動作は spot名 または null
JS="""([st,cam,n,size])=>{const s=__G.sim,C=__G.cam,V=__G.V3;C.near=.05;for(const o of st){const b=s.brains[o.i],p=b.p;p.anchor=null;b.p.air=0;if(o.spot){const a=s.world.spots.filter(x=>x.type===o.spot)[o.k||0];b.drop=1;if(o.spot==='slide'){b.start(function*(){p.set('slide',9);const u=o.u;const P=a.path,q=new p.root.quaternion.constructor(),e=P.getPointAt(u),t=P.getTangentAt(u);q.setFromEuler(new C.rotation.constructor(-Math.asin(t.y)*1,Math.atan2(t.x,t.z),0,'YXZ'));while(1){p.anchor={p:e,q};p.face=o.f||{};yield}}())}else b.start(b.use(a),'',o.spot)}
 else if(o.act){p.pos.set(o.x,s.world.H(o.x,o.z),o.z);p.yaw=o.yaw;b.start(b[o.act](null),'',o.act)}
 else b.start(function*(){while(1){p.pos.set(o.x,s.world.H(o.x,o.z),o.z);p.yaw=o.yaw;p.set(o.pose,9);p.face=o.f||{};p.tilt=o.tilt||0;p.roll=o.roll||0;if(o.y!==undefined)p.anchor={p:new V(o.x,o.y,o.z),q:new p.root.quaternion.constructor().setFromEuler(new C.rotation.constructor(0,o.yaw,o.lean||0,'YXZ')),center:true};b.focus=o.look?new V(...o.look):s.camPos;if(o.touch){p.touch=1}yield}}())}
 document.querySelector('#cv');const R=__G.R;R.setPixelRatio(1);R.setSize(size[0],size[1],false);C.aspect=size[0]/size[1];C.fov=cam.fov||34;C.updateProjectionMatrix();
 for(let i=0;i<n;i++){__G.step(1/30);C.position.set(...cam.p);C.lookAt(...cam.t);C.updateMatrixWorld()}
 if(cam.shell!==0)for(const b of s.brains)b.p.b.setShells(20);__G.ctl.target.set(...cam.t);__G.render();return R.domElement.toDataURL('image/png')}"""
def shot(st,cam,n,size,name=None,q=88):
    im=img(pg.evaluate(JS,[st,cam,n,[size[0]*2,size[1]*2]])).resize(size,Image.LANCZOS)
    if name: im.save(OUT+name,quality=q,optimize=True,progressive=True)
    return im
ok=sys.argv[1].split(',') if len(sys.argv)>1 else ['how','pick','ogp']
hp={'happy':1,'blush':1}
if 'how' in ok:
    scene('garden','anime','day',3);far=dict(i=2,x=-8,z=-8,yaw=0,pose='sit')
    shot([dict(i=0,x=0,z=.6,yaw=.1,pose='sit',f=hp,tilt=12),dict(i=1,x=-4.5,z=-3,yaw=0,pose='sit'),far],dict(p=[.15,1.0,4.6],t=[0,.62,.6]),30,(360,300),'img/how-pet.jpg')
    shot([dict(i=0,x=-4.5,z=-3,yaw=0,pose='sit'),dict(i=1,x=-1.35,z=-.3,y=1.45,yaw=.15,lean=-.12,pose='hang',f=dict(open=1.1,mouth='o')),far],dict(p=[-1.2,1.35,4.0],t=[-1.35,1.25,-.8]),30,(360,300),'img/how-lift.jpg')
    pg.evaluate("__G.addFood(.95,.75)")
    shot([dict(i=0,x=-4.5,z=-3,yaw=0,pose='sit'),dict(i=1,x=-.15,z=.55,yaw=.9,pose='stand',f=dict(star=1),look=[.95,.1,.75]),far],dict(p=[.45,1.3,4.0],t=[.38,.32,.7]),40,(360,300),'img/how-food.jpg')
    pg.evaluate("for(const f of[...__G.sim.foods])__G.sim.takeFood(f)")
    shot([dict(i=0,x=.5,z=.3,yaw=0,pose='sit',f=hp),dict(i=1,x=-.75,z=.9,yaw=.2,pose='belly'),dict(i=2,spot='swing',k=0)],dict(p=[.2,1.9,7.4],t=[-.1,.75,-.6]),60,(360,300),'img/how-cam.jpg')
if 'pick' in ok:
    scene('garden','anime','day',4)
    shot([dict(i=0,x=.2,z=.4,yaw=.1,pose='sit'),dict(i=1,spot='swing',k=1),dict(i=2,spot='slide',u=.45,f=hp),dict(i=3,x=1.2,z=1.0,yaw=-.2,pose='hug',f=hp)],dict(p=[.3,1.9,7.6],t=[0,.95,-.8]),70,(360,240),'img/p-garden.jpg')
    scene('desk','anime','day',4)
    shot([dict(i=0,x=-.15,z=.55,yaw=0,pose='sit'),dict(i=1,x=-1.3,z=1.1,yaw=.3,pose='belly',f=hp),dict(i=2,spot='slide',u=.5,f=hp),dict(i=3,x=1.4,z=1.3,yaw=-.1,pose='hug',f=hp)],dict(p=[.2,2.8,8.0],t=[.1,.95,-.4]),50,(360,240),'img/p-desk.jpg')
    for l in('anime','real'):
        scene('garden',l,'day',2);shot([dict(i=0,x=-4.5,z=-3,yaw=0,pose='sit'),dict(i=1,x=.2,z=.6,yaw=.15,pose='sit',tilt=6)],dict(p=[.35,.70,2.9],t=[.2,.47,.6]),40,(360,240),f'img/l-{l}.jpg')
if 'ogp' in ok:
    scene('garden','real','day',4)
    a=shot([dict(i=0,x=-.85,z=.25,yaw=.18,act='eat'),dict(i=1,x=.62,z=1.25,yaw=-.25,pose='hug',roll=.15,f=hp),dict(i=2,spot='slide',u=.5,f=hp),dict(i=3,x=-2.1,z=1.3,yaw=.5,pose='belly')],dict(p=[-.5,1.35,5.6],t=[-.35,.82,-.2]),75,(1200,630));a.save('ogpA.png')
    scene('desk','anime','day',5)
    b=shot([dict(i=0,x=.45,z=.75,yaw=-.05,pose='sit',f=hp,tilt=8),dict(i=1,x=-.75,z=.2,yaw=.2,pose='type'),dict(i=2,spot='slide',u=.42,f=hp),dict(i=3,x=1.75,z=1.45,yaw=-.3,pose='belly',f=dict(sleep=1)),dict(i=4,x=2.9,z=1.0,yaw=-.4,pose='hug',f=hp)],dict(p=[.2,2.2,6.0],t=[.55,.80,-.2]),45,(1200,630));b.save('ogpB.png')
