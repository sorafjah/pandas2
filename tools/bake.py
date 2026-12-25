from pw import *
pg=page(400,300);pg.route('**/fonts.g*/**',lambda r:r.abort());pg.route('**/yuttari.mp3',lambda r:r.abort())
pg.goto(f'http://127.0.0.1:{PORT}/pandas2/?place=desk&look=real&sky=day&num=1');pg.wait_for_function("window.__G&&__G.ready");pg.evaluate("__G.manual=true;__G.close()")
src=open('/home/claude/work/node_modules/three-mesh-bvh/build/index.module.js').read()
pg.route('**/bvh.js',lambda r:r.fulfill(body=src,content_type='text/javascript'))
r=pg.evaluate("""async()=>{const B=await import('/bvh.js');const T=await import('three');const w=__G.sim.world,flat=new Set(w.flat);const P=[];const v=new T.Vector3(),M=new T.Matrix4();w.group.updateMatrixWorld(true);
 const sw=[w.noteG,...w.spots.filter(s=>s.obj).map(s=>s.obj)];
 w.group.traverse(o=>{if(!o.isMesh||!o.castShadow&&!o.isInstancedMesh||o===w.shadows.m)return;for(let q=o;q;q=q.parent)if(sw.includes(q))return;const m=o.material;if(Array.isArray(m)||flat.has(m)||m.isShaderMaterial)return;const p=o.geometry.attributes.position,ix=o.geometry.index;if(o.geometry.type==='PlaneGeometry'&&p.count===289)return;const n=o.isInstancedMesh?0:1;for(let k=0;k<n;k++){const N=ix?ix.count:p.count;for(let i=0;i<N;i++){v.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(o.matrixWorld);P.push(v.x,v.y,v.z)}}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));const bvh=new B.MeshBVH(g);const W=512,H=272,out=new Uint8Array(W*H*2),ray=new T.Ray();let s=1;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 const NA=96,NW=64;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=((x+.5)/W-.5)*13.6,Z=((y+.5)/H-.5)*7.2-.15;let a=0,l=0;ray.origin.set(X,.02,Z);
  for(let i=0;i<NA;i++){const u=(i+R())/NA,t=i*2.39996+x*1.7+y*2.3,r=Math.sqrt(u);ray.direction.set(Math.cos(t)*r,Math.sqrt(1-u),Math.sin(t)*r);const h=bvh.raycastFirst(ray,T.DoubleSide);a+=h?Math.min(1,Math.pow(h.distance/3.2,1.0)):1}
  for(let i=0;i<NW;i++){const px=.8+5.7*((i%8+R())/8),py=1.65+4.65*(((i/8|0)+R())/8),d=v.set(px-X,py-.02,-4.45-Z),L=d.length();ray.direction.copy(d).multiplyScalar(1/L);const h=bvh.raycastFirst(ray,T.DoubleSide);if(!h||h.distance>L-.35)l+=ray.direction.y*-ray.direction.z/(L*L)*5.7*4.65}
  out[(y*W+x)*2]=255*a/NA;out[(y*W+x)*2+1]=255*Math.min(1,l/NW*2)}
 let q='';for(let i=0;i<out.length;i+=8192)q+=String.fromCharCode(...out.subarray(i,i+8192));return [P.length/9,btoa(q)]}""")
import numpy as np,cv2
a=np.frombuffer(base64.b64decode(r[1]),'u1').reshape(272,512,2);print(r[0],a.min((0,1)),a.max((0,1)),a.mean((0,1)))
a=cv2.GaussianBlur(a,(0,0),.9);im=np.dstack([a,np.zeros((272,512),'u1')]);Image.fromarray(im).save('/home/claude/pandas2/real/bake.png',optimize=True);Image.fromarray(np.hstack([a[...,0],a[...,1]])).save('bake_v.png')
