# パンダの体を式（距離関数）で作り、三角形の網・骨の重み・毛の情報にして書き出す
import numpy as np, json, sys, pyvista as pv, pyacvd
from skimage.measure import marching_cubes
V=lambda *a:np.array(a,float)
def ell(p,c,r,rx=0,rz=0,ry=0):
    q=p-V(*c); r=V(*r)
    if rx or rz or ry:
        a=lambda t:(np.cos(t),np.sin(t)); cx,sx=a(rx);cy,sy=a(ry);cz,sz=a(rz)
        R=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]); q=q@R
    k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/(r*r),axis=-1)+1e-9
    return k0*(k0-1)/k1
def cap(p,a,b,ra,rb):
    a=V(*a);b=V(*b);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*h*k/6
def smax(a,b,k): return -smin(-a,-b,k)
def U(l,k):
    r=l[0]
    for x in l[1:]: r=smin(r,x,k)
    return r
def st(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)

REAL=dict(name='real',HC=(0,.77,.62),lo=(-.50,-.03,-.92),hi=(.50,1.16,1.12),res=.0115,n=15000,JO=.24,
 sh=(.20,.50,.27),el=(.235,.27,.25),wr=(.215,.10,.30),pw=(.215,.066,.355),hip=(.175,.42,-.40),kn=(.225,.24,-.32),an=(.215,.10,-.40),ft=(.215,.066,-.345))
ANIM=dict(name='anime',HC=(0,.70,.36),lo=(-.58,-.03,-.62),hi=(.58,1.30,.86),res=.0115,n=9000,JO=0,
 sh=(.185,.37,.15),el=(.225,.21,.16),wr=(.215,.10,.18),pw=(.215,.066,.205),hip=(.150,.27,-.24),kn=(.200,.17,-.19),an=(.190,.09,-.22),ft=(.190,.066,-.185))
sx=lambda t,s:(t[0]*s,t[1],t[2])
def parts(P,p):
    hc=V(*P['HC']);h=p-hc;d={};R=P['name']=='real'
    if R:
        d['hips']=U([ell(p,(0,.50,-.38),(.335,.33,.33)),ell(p,(0,.56,-.60),(.13,.13,.12))],.12)
        d['spine']=ell(p,(0,.465,-.09),(.36,.36,.40))
        d['chest']=U([ell(p,(0,.50,.20),(.315,.32,.29)),ell(p,(0,.66,.20),(.20,.16,.22))],.12)
        d['neck']=ell(p,(0,.665,.42),(.245,.245,.23))
        ah=np.stack([np.abs(h[...,0]),h[...,1],h[...,2]],-1)
        sk=U([ell(h,(0,.045,-.03),(.232,.205,.215)),ell(ah,(.150,-.050,.035),(.125,.140,.135)),ell(h,(0,.05,.10),(.155,.14,.11))],.10)
        mz=U([ell(h,(0,-.070,.185),(.098,.078,.105)),ell(ah,(.034,-.086,.240),(.052,.046,.046)),ell(h,(0,-.045,.255),(.040,.036,.040))],.05)
        jw=ell(h,(0,-.135,.165),(.074,.042,.100))
        H=smin(smin(sk,mz,.07),jw,.030)
        # 目のくぼみ
        H=smax(H,-ell(ah,(.098,.040,.232),(.05,.045,.050)),.05)
        # 口の切れこみ
        t=.115; y=h[...,1]+.110-5*h[...,0]**2; z=h[...,2]-.055
        w=np.maximum(np.abs(y+z*.02)-np.maximum(z,0)*np.tan(t),np.maximum(np.linalg.norm(np.stack([h[...,0]*1.15,(z-.05)*.8],-1),axis=-1)-.088-0*z, -z+.02))
        wf=np.maximum(np.abs(y+z*.02)-np.maximum(z,0)*np.tan(t),np.maximum(np.abs(h[...,0])-.052,-z+.045))
        H=smax(H,-wf,.012)
        d['head']=H; d['jawd']=jw
        for s,n in((1,'L'),(-1,'R')):
            e=ell(h,(.182*s,.198,-.045),(.080,.082,.034),ry=.35*s,rz=-.30*s); e=smax(e,-ell(h,(.194*s,.205,-.005),(.056,.058,.030),ry=.35*s,rz=-.3*s),.02); d['ear'+n]=e
    else:
        d['hips']=ell(p,(0,.33,-.20),(.255,.265,.25)); d['spine']=ell(p,(0,.325,-.05),(.265,.27,.27)); d['chest']=ell(p,(0,.36,.13),(.215,.225,.20)); d['neck']=ell(p,(0,.50,.24),(.15,.15,.15))
        ah=np.stack([np.abs(h[...,0]),h[...,1],h[...,2]],-1)
        sk=U([ell(h,(0,.02,0),(.385,.335,.325)),ell(ah,(.225,-.115,.03),(.185,.165,.225))],.12)
        mz=ell(h,(0,-.125,.275),(.118,.080,.080)); d['head']=smin(sk,mz,.08)
        for s,n in((1,'L'),(-1,'R')):
            e=ell(h,(.285*s,.290,-.03),(.122,.124,.060),ry=.25*s,rz=-.4*s); e=smax(e,-ell(h,(.297*s,.298,.028),(.080,.082,.042),ry=.25*s,rz=-.4*s),.03); d['ear'+n]=e
    k=1 if R else .76
    for s,n in((1,'L'),(-1,'R')):
        a,b,c,q=[sx(P[i],s) for i in('sh','el','wr','pw')]
        d['arm'+n]=cap(p,a,b,.135*k,.118*k); d['fore'+n]=cap(p,b,c,.118*k,.094*k)
        toe=lambda q,z0:U([ell(p,(q[0]+(i-2)*.036*k,q[1]-.008-abs(i-2)*.002,q[2]+z0-abs(i-2)*.010),(.026*k,.036*k,.040*k)) for i in range(5)],.018)
        d['hand'+n]=smin(ell(p,q,(.100*k,.064*k,.115*k)),toe(q,.088*k),.03)
        a,b,c,q=[sx(P[i],s) for i in('hip','kn','an','ft')]
        d['leg'+n]=cap(p,a,b,.175*k,.140*k); d['shin'+n]=cap(p,b,c,.138*k,.100*k)
        d['foot'+n]=smin(ell(p,q,(.098*k,.064*k,.125*k)),toe(q,.096*k),.03)
    d['tail']=ell(p,(0,.53,-.735),(.062,.075,.060)) if R else ell(p,(0,.36,-.455),(.062,.062,.055))
    return d
def total(P,p):
    d=parts(P,p);R=P['name']=='real'
    b=U([d['hips'],d['spine'],d['chest']],.16);b=smin(b,d['neck'],.14);b=smin(b,d['head'],.10 if R else .06)
    for n in 'LR':
        l=smin(smin(d['arm'+n],d['fore'+n],.05),d['hand'+n],.05);b=smin(b,l,.085 if R else .05)
        l=smin(smin(d['leg'+n],d['shin'+n],.05),d['foot'+n],.05);b=smin(b,l,.085 if R else .05); b=smin(b,d['ear'+n],.025)
    b=smin(b,d['tail'],.04)
    return smax(b,-p[...,1]+.0,.02)   # 足のうらは平ら
def grid(P,f):
    lo,hi,r=V(*P['lo']),V(*P['hi']),P['res'];ax=[np.arange(lo[i],hi[i],r) for i in range(3)]
    out=np.empty([len(a) for a in ax],np.float32)
    for i,x in enumerate(ax[0]):
        Y,Z=np.meshgrid(ax[1],ax[2],indexing='ij');out[i]=f(np.stack([np.full_like(Y,x),Y,Z],-1))
    return out,lo,r
def normals(P,v,e=.004):
    g=np.stack([total(P,v+V(*(e if j==i else 0 for j in range(3))))-total(P,v-V(*(e if j==i else 0 for j in range(3)))) for i in range(3)],-1);return g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)
BN=['hips','spine','chest','neck','head','jaw','earL','earR','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','tail']
PAR=[-1,0,1,2,3,4,4,4,2,8,9,2,11,12,0,14,15,0,17,18,0]
def bones(P):
    R=P['name']=='real';hc=P['HC'];h={}
    if R: h.update(hips=(0,.52,-.40),spine=(0,.53,-.16),chest=(0,.54,.08),neck=(0,.60,.32),head=(0,.70,.48),jaw=(0,hc[1]-.108,hc[2]+.055),earL=(.15,hc[1]+.15,hc[2]-.03),tail=(0,.55,-.66))
    else: h.update(hips=(0,.33,-.20),spine=(0,.34,-.06),chest=(0,.36,.07),neck=(0,.42,.19),head=(0,.49,.26),jaw=(0,hc[1]-.15,hc[2]+.1),earL=(.24,hc[1]+.22,hc[2]-.02),tail=(0,.36,-.40))
    h['earR']=sx(h['earL'],-1)
    for s,n in((1,'L'),(-1,'R')):
        for b,k in(('arm','sh'),('fore','el'),('hand','wr'),('leg','hip'),('shin','kn'),('foot','an')): h[b+n]=sx(P[k],s)
    return [list(map(float,h[b])) for b in BN]
def weights(P,v,nb):
    d=parts(P,v);R=P['name']=='real';W=np.zeros((len(v),len(BN)));s=.030 if R else .026
    for i,b in enumerate(BN):
        if b=='jaw':continue
        W[:,i]=np.exp(-np.maximum(d[b],-.06)/s)
    # 左右がまざらないように
    for i,b in enumerate(BN):
        if b!='jaw' and b[-1] in'LR' and b[:-1] in('arm','fore','hand','leg','shin','foot'): W[:,i]*=st(-.03,.05,v[:,0]*(1 if b[-1]=='L' else -1))
    ht=v-V(*P['HC'])
    hd=st(.0,.10,ht[:,2]+(.05 if R else .10)) * st(-.30 if R else -.36,-.2,ht[:,1])
    W[:,4]+=hd*50
    W/=W.sum(1,keepdims=True)
    for _ in range(14 if R else 10):
        A=np.zeros_like(W);
        for a in range(3): 
            q=W[nb[1][:,a]]; np.add.at(A,nb[0],q) if False else None
        break
    return W
def tri(m):
    from vtkmodules.util.numpy_support import vtk_to_numpy
    ca=m.GetPolys();off=vtk_to_numpy(ca.GetOffsetsArray());con=vtk_to_numpy(ca.GetConnectivityArray());k=np.diff(off)==3;st_=off[:-1][k];F=np.stack([con[st_],con[st_+1],con[st_+2]],1);F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    return pv.PolyData(np.asarray(m.points),np.c_[np.full(len(F),3),F].ravel())
def run(P):
    R=P['name']=='real'
    g,lo,r=grid(P,lambda p:total(P,p));vv,ff,_,_=marching_cubes(g,0,spacing=(r,)*3);vv+=lo
    m=pv.PolyData(vv,np.c_[np.full(len(ff),3),ff[:,::-1] if False else ff].ravel()).connectivity('largest').triangulate().clean()
    m=tri(m)
    hc=V(*P['HC'])
    c=pyacvd.Clustering(m);
    p=np.asarray(m.points);h=p-hc
    dens=np.ones(len(p));dens+=3.0*st(.02 if R else .1,.12 if R else .2,h[:,2])*st(-.26 if R else -.4,-.15,h[:,1])*(np.abs(h[:,0])<(.16 if R else .3))
    if R: dens+=5*st(.12,.2,h[:,2])*(np.abs(h[:,0])<.12)*st(-.22,-.18,h[:,1])*st(.03,-.03,h[:,1])
    dens+=1.5*(p[:,1]<.13)
    for s in(1,-1): dens+=2*(np.linalg.norm(h-(V(.182*s,.2,-.03) if R else V(.285*s,.29,-.02)),axis=1)<(.1 if R else .14))
    c=pyacvd.Clustering(m,weights=dens) if True else c
    c.cluster(P['n']);o=tri(c.create_mesh().triangulate().clean())
    v=np.asarray(o.points,float);f=o.faces.reshape(-1,4)[:,1:].copy()
    for _ in range(4):
        n=normals(P,v);v-=n*np.clip(total(P,v),-.01,.01)[:,None]
    n=normals(P,v,.003)
    a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); 
    if (a*n[f[:,0]]).sum()<0:f=f[:,::-1].copy()
    # 重み（網の上でならす）
    import scipy.sparse as sp
    E=np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]];E=np.r_[E,E[:,::-1]];A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(len(v),)*2).tocsr();A.data[:]=1
    A=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
    d=parts(P,v);W=np.zeros((len(v),len(BN)));s=.030 if R else .026
    for i,b in enumerate(BN):
        if b=='jaw':continue
        x=np.exp(-np.maximum(d[b],-.05)/s)
        if b[:-1] in('arm','fore','hand','leg','shin','foot'): x=x*st(*((.02,.11) if R else (.05,.125)),v[:,0]*(1 if b[-1]=='L' else -1))*(1 if R else np.exp(-np.maximum(0,-d['spine' if b[:-1] in('leg','shin','foot') else 'chest']-.012)/.02))
        W[:,i]=x
    h=v-hc
    W/=W.sum(1,keepdims=True)
    for _ in range(16 if R else 18): W=.4*W+.6*(A@W)
    # 顔は頭の骨だけ、手足の先は先の骨だけ
    fk=(st(-.12,.02,h[:,2])*st(-.26,-.17,h[:,1]-.0) if R else st(-.22,-.02,h[:,2])*st(-.36,-.25,h[:,1]))*(1-np.minimum(1,W[:,6]+W[:,7]))
    e=np.zeros(len(BN));e[4]=1;ew=W[:,6:8].copy();W=W*(1-fk[:,None])+fk[:,None]*e
    for bi,fr in((10,'arm'),(13,'arm'),(16,'leg'),(19,'leg')):
        q=P['wr'] if fr=='arm' else P['an']; k=st(.085,.045,v[:,1])*(np.sign(v[:,0])==(1 if BN[bi][-1]=='L' else -1))*st(.022,.004,d[BN[bi]])
        ee=np.zeros(len(BN));ee[bi]=1;W=W*(1-k[:,None])+k[:,None]*ee
    inm=np.zeros(len(v))
    if R:
        y=h[:,1]+.110-5*h[:,0]**2;z=h[:,2]-.055;low=(y+z*.02<0)&(z>-.02)&(np.abs(h[:,0])<.10)&(h[:,1]>-.215)
        ang=np.arctan2(-(y+z*.02),np.maximum(z,1e-3));wj=np.where((z>0)&(np.abs(h[:,0])<.11),st(.0,.10,ang)*st(1.35,.85,ang)*st(.10,.075,np.abs(h[:,0]))*st(.0,.06,z),0)
        W=W*(1-wj[:,None]);W[:,5]+=wj
        sl=np.abs(y+z*.02)-np.maximum(z,0)*np.tan(.115);  # 口の中
        up=(n[:,1]*np.sign(y+z*.02))<-.15
        inm=((np.abs(sl)<.006)&up&(np.abs(h[:,0])<.075)&(z>.03)).astype(float)
    # 上位4つ
    ix=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,ix,1);ww/=ww.sum(1,keepdims=True)
    q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1)
    # 毛の長さと向き、黒いところ
    x,y,z=v.T;ax=np.abs(x);arm=np.minimum.reduce([d[k+n_] for k in('arm','fore','hand') for n_ in'LR']);leg=np.minimum.reduce([d[k+n_] for k in('leg','shin','foot') for n_ in'LR']);ear=np.minimum(d['earL'],d['earR'])
    isH=st(-.02,.05,np.minimum(d['neck'],d['chest'])-d['head']+.02) if R else (d['head']<np.minimum(d['chest'],d['neck'])).astype(float)
    if R:
        band=np.minimum(z-.10+.10*st(.45,.8,y)*0, .38-z+.20*st(.60,.44,y));band=np.minimum(band,.60-.0*y+0*z-np.maximum(0,z-.33)*2-y*.0)
        mk=np.maximum(band,.03-arm-.0)
        lg=np.minimum(.030-leg, np.minimum(.34-y, ax-.085));mk=np.maximum(mk,np.where(z<.0,lg,-1))
        mk=np.where(d['head']<np.minimum(d['chest'],arm)-.0,np.minimum(mk,-.03+0*z),mk)
    else:
        mk=np.maximum(np.minimum(z-.065+.135*st(.36,.50,y),.19-z+.2*st(.44,.34,y)),np.where(z>0,.020-arm,-1));lg=np.minimum(.025-leg,np.minimum(.205-y,ax-.055));mk=np.maximum(mk,np.where(z<.0,lg,-1))
        mk=np.where(d['head']<np.minimum(d['chest'],arm)+.0,-.05,mk)
    earm=.012-ear if R else .014-ear
    earm=np.where(ear<d['head']+.0,np.maximum(earm,.0)+.02,d['head']*0-(ear-d['head'])*.8);mk=np.where(h[:,1]>.08,np.maximum(np.where(h[:,1]>.05,-.05,mk),earm),mk)
    for _ in range(2): mk=.5*mk+.5*(A@mk)
    L=np.full(len(v),.050)
    if R:
        L=np.where(arm<.02,.036,L);L=np.where(leg<.02,.034,L);L=L*(1-isH)+.036*isH
        nz=np.linalg.norm((h-V(0,-.06,.27))*V(1,1,.8),axis=1);L=np.where(h[:,2]>.02,np.minimum(L,.004+.034*st(.03,.24,nz)),L)
        ey=np.sqrt((ax-.098)**2+(h[:,1]-.03)**2);L=np.where((h[:,2]>.08),np.minimum(L,.003+.03*st(.022,.09,ey)),L)
        L=np.where(ear<.012,.020,L);L*=st(.0,.10,y)*.8+.2;L=np.where((y<.09)&(n[:,1]<-.5),.0,L);L*=1-inm
        for _ in range(3):L=np.minimum(L,.5*L+.5*(A@L))
    fl=np.tile(V(0,-.35,-1),(len(v),1));lm=st(.04,-.02,np.minimum(arm,leg))[:,None];fl=fl*(1-lm)+lm*V(0,-1,-.15)
    hf=h-V(0,-.05,.33 if R else .4);hf/=np.linalg.norm(hf,axis=1,keepdims=True);hf[:,1]-=.15;isH_=isH[:,None];fl=fl*(1-isH_)+hf*isH_
    fl-=n*(fl*n).sum(1,keepdims=True);fl/=np.linalg.norm(fl,axis=1,keepdims=True)+1e-9
    # へこんだ所の暗さ：少し外の距離を見る
    ao=np.clip(np.mean([total(P,v+n*t)/t for t in(.03,.07,.13)],0),0,1)
    breath=st(.12,-.05,np.minimum(d['spine'],d['chest']))*st(.05,.0,-np.minimum(arm,leg)+.03)
    nb=len(v);lo_,hi_=v.min(0),v.max(0)
    B=lambda a:np.clip(np.round(a*255),0,255).astype(np.uint8)
    arr=dict(pos=np.round((v-lo_)/(hi_-lo_)*65535).astype(np.uint16),nor=np.round(np.c_[n,np.zeros(nb)]*127).astype(np.int8),ski=ix.astype(np.uint8),skw=q.astype(np.uint8),
      fur=np.c_[B(L/.08),B(np.where(isH>.5,.72,.62)),B(ao),B(np.clip(breath,0,1))],flow=np.round(np.c_[fl,np.zeros(nb)]*127).astype(np.int8),
      pat=np.clip(np.round(np.c_[mk/.12,2*inm-1,np.where(ear<.006,1,-1)*np.ones(nb),2*isH-1]*127),-127,127).astype(np.int8),idx=f.astype(np.uint16).ravel())
    # 平らな絵をはる場所（アニメの目・口・ほっぺ）
    dec={}
    if not R:
        def patch(cx,cy,w,hh,yaw,N=14):
            u=np.linspace(-1,1,N);UU,VV=np.meshgrid(u,u);cy_,sy_=np.cos(yaw),np.sin(yaw);dirv=V(sy_,0,cy_);rt=V(cy_,0,-sy_)
            o0=hc+V(cx,cy,0)-dirv*0; o1=o0+UU[...,None]*w*rt+VV[...,None]*V(0,hh,0);t=np.full(UU.shape,.9)
            for _ in range(90): t-=total(P,o1+dirv*t[...,None])*.8
            pt=o1+dirv*(t[...,None]);nn=normals(P,pt.reshape(-1,3),.01).reshape(pt.shape);return dict(N=N,p=np.round((pt+nn*.004),4).ravel().tolist(),n=np.round(nn,3).ravel().tolist())
        dec=dict(eyeL=patch(.040,-.012,.096,.116,.36),eyeR=patch(-.040,-.012,.096,.116,-.36),mouth=patch(0,-.165,.105,.080,0),blushL=patch(.095,-.150,.066,.046,.62),blushR=patch(-.095,-.150,.066,.046,-.62))
        q=np.array(patch(0,-.085,.01,.01,0,2)['p']).reshape(-1,3).mean(0);nose=q.tolist()
    else:
        t=np.array([.6]);o0=hc+V(0,-.040,0)
        for _ in range(90): t-=total(P,(o0+V(0,0,1)*t[:,None]))
        nose=(o0+V(0,0,t[0])).tolist()
        eye=[]
        for s in(1,-1):
            dv=V(.30*s,0,1);dv/=np.linalg.norm(dv);o1=hc+V(.050*s,.034,0);t=np.array([.6])
            for _ in range(90): t-=total(P,o1+dv*t[:,None])*.8
            eye.append((o1+dv*t[0]).tolist())
        dec=dict(eye=eye)
    b=bytearray();bi={}
    for k,a_ in arr.items():
        while len(b)%4:b.append(0)
        bi[k]=[len(b),int(a_.size),a_.dtype.name];b+=a_.tobytes()
    open(f"out/{P['name']}.bin",'wb').write(b)
    json.dump(dict(n=nb,lo=lo_.tolist(),hi=hi_.tolist(),b=bi,HC=P['HC'],JO=P['JO'],bones=[dict(n=a,p=c_,h=h_) for a,c_,h_ in zip(BN,PAR,bones(P))],nose=nose,dec=dec),open(f"out/{P['name']}.json",'w'),separators=(',',':'))
    print(P['name'],nb,len(f),len(b)//1024,'KB nose',nose,dec.get('eye'),'mouth',inm.sum())
for P in(REAL,ANIM):
    if len(sys.argv)<2 or sys.argv[1]==P['name']: run(P)
