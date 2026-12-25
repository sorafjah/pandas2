from pw import *
import sys
pg=page(1200,800);pg.route('**/fonts.g*/**',lambda r:r.abort());pg.route('**/yuttari.mp3',lambda r:r.abort())
src=open("shots.py").read();exec(src[src.index("def scene"):src.index("ok=sys.argv")])
keys="daifuku koromaru kinako mochiko gomao sasami azuki ohagi".split()
P=[('sit',{}),('up',dict(happy=1)),('up',dict(happy=1,blush=1)),('shy',dict(open=1,blush=1)),('sit',{}),('eat',dict(star=1)),('type',{}),('up',dict(happy=1))]
OUT='/home/claude/pandas2/'
save='save' in sys.argv
allim=[]
for l in('anime','real'):
    scene('garden',l,'day',8)
    if not save: pg.evaluate("for(const b of __G.sim.brains)b.p.wear.visible=true")
    for i,k in enumerate(keys):
        z=pg.evaluate("i=>__G.sim.brains[i].p.size",i);st=[dict(i=j,x=-4.6+j*.1,z=-3.5,yaw=0,pose='sit') for j in range(8) if j!=i]
        pose,f=P[i];tall=1.0 if pose!='up' else 1.12
        st.append(dict(i=i,x=.2,z=.7,yaw=.12,pose=pose,f=f,tilt=[0,0,0,0,10,0,-8,8][i]))
        H=z*((1.62 if l=='real' else 1.42) if pose=='up' else (1.30 if l=='real' else 1.26))+.09*(k in('gomao','azuki'))+.13*(k=='sasami')
        a=shot(st,dict(p=[.2+.25*H,H*.72,.7+1.95*H],t=[.2,H*.52,.7]),34,(300,260),f'img/c-{l}-{k}.jpg' if save else None,84);allim.append(a)
    if not save:
        for i in(4,6,2,0):
            z=pg.evaluate("i=>__G.sim.brains[i].p.size",i);st=[dict(i=j,x=-4.6+j*.1,z=-3.5,yaw=0,pose='sit') for j in range(8) if j!=i]+[dict(i=i,x=.2,z=.7,yaw=2.5,pose='stand',f={})]
            allim.append(shot(st,dict(p=[.6,1.1*z+.3,3.0],t=[.2,.42*z,.7]),34,(300,260)))
o=sheet(allim,4);o=o.resize((o.width*3//2,o.height*3//2)) if 0 else o;o.save('c1.png')
