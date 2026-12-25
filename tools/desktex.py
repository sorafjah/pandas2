import numpy as np,cv2
O='/home/claude/pandas2/real/'
# 部屋の光：窓(u=.625)を場面の窓の向き(右おく)へ回す
a=np.load('apartment.npy');a=cv2.resize(a,(256,128),interpolation=cv2.INTER_AREA);t=np.arctan2(-.75,.6)/(2*np.pi)+.5
a=np.roll(a,int(round((t-.625)*256)),1);a=a/a.mean()
m=a.max(-1);e=np.ceil(np.log2(np.maximum(m,1e-6)));r=np.clip(a/np.exp2(e)[...,None]*255,0,255)
np.concatenate([r,(e+128)[...,None]],-1).round().astype('u1').tofile(O+'room.bin')
# 窓の外
c=np.load('city.npy')[40:150,235:425];c=np.clip(c/np.percentile(c,75)*.86,0,1)**(1/2.2);c=cv2.resize(c,(760,440),interpolation=cv2.INTER_CUBIC);cv2.imwrite(O+'city.jpg',(np.clip(c,0,1)[...,::-1]*255),[1,84])
# 机の板：はぎ合わせた オーク材
rs=np.random.RandomState(5)
def nz(h,w,sy,sx,s):
    g=np.random.RandomState(s).rand(max(3,int(h/sy)+3),max(3,int(w/sx)+3)).astype('f4');return cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC)
W,H=2048,1088;img=np.zeros((H,W,3),'f4');px=W/13.6
y=0;k=0
while y<H:
    h=int(px*(1.0+rs.rand()*.45));h=min(h,H-y)
    if H-(y+h)<60:h=H-y
    X,Y=np.meshgrid(np.arange(W)/px,np.arange(h)/px)
    cy=h/px*(rs.rand()*1.6-.3);dep=.25+rs.rand()*.9
    warp=(nz(h,W,90,700,k*9+1)-.5)*.55+(nz(h,W,30,260,k*9+2)-.5)*.13
    # 円すい状の年輪を 平らに切った もよう
    rr=np.sqrt((Y-cy+warp*.5)**2+(dep+(X-6.8)*(rs.rand()-.5)*.11+warp)**2)
    ph=rr*13;f=ph-np.floor(ph);ring=np.clip(f*1.25,0,1)**2.2*(1-np.clip((f-.86)/.14,0,1))
    ring*=.55+.6*nz(h,W,50,400,k*9+3)
    fib=nz(h,W,1.3,60,k*9+4)*.6+nz(h,W,2.6,150,k*9+5)*.4-.5
    pore=(nz(h,W,1.05,16,k*9+6)>.86)*(.35+.65*ring)
    tone=1+(rs.rand()-.5)*.17;hue=(rs.rand()-.5)*.05
    base=np.array([.70+hue,.525,.345-hue])*tone;dark=np.array([.50,.335,.19])*tone
    q=np.clip(ring*.62+fib*.30+(nz(h,W,60,300,k*9+7)-.5)*.35,0,1)[...,None]
    z=base*(1-q)+dark*q;z*=(1+fib*.16)[...,None];z*=(1-pore*.30)[...,None]
    z[0]*=.62;z[1]*=.85;img[y:y+h]=z;y+=h;k+=1
# つかった あと：カップの輪、すり傷
lay=np.zeros((H,W),'f4')
for(cx,cz,r,al)in[(8.95,2.2,.40,.10),(9.2,2.42,.40,.06),(2.2,5.7,.40,.07)]:
    cv2.circle(lay,(int(cx*px),int(cz*px)),int(r*px),al,2,cv2.LINE_AA)
lay=cv2.GaussianBlur(lay,(0,0),1.2)*(.4+nz(H,W,25,25,900));img*=(1-lay)[...,None]
sc=np.zeros((H,W),'f4')
for i in range(150):
    x0,y0=rs.rand()*W,rs.rand()*H;an=rs.rand()*6.3;l=20+rs.rand()*130;cv2.line(sc,(int(x0),int(y0)),(int(x0+np.cos(an)*l),int(y0+np.sin(an)*l)),float(rs.rand()*.10),1,cv2.LINE_AA)
img*=(1+sc)[...,None]
cv2.imwrite(O+'desk.jpg',np.clip(img,0,1)[...,::-1]*255,[1,80])
