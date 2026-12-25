// 毛の1本1本のもとになる、つなぎ目のない立体もよう（r=毛の芯 g=毛ごとの乱数 b=毛たばのむら）
import * as T from 'three';
let made=null;
export function furTexture(S=64,C=13,seed=7){if(made)return made;let s=seed;const R=()=>(s=Math.imul(s,48271)%2147483647,(s&0x7fffffff)/2147483647);
  const N=C*C*C,px=new Float32Array(N*3),ph=new Float32Array(N),id=new Float32Array(N);for(let i=0;i<N;i++){px[i*3]=R();px[i*3+1]=R();px[i*3+2]=R();ph[i]=.35+.65*Math.pow(R(),.8);id[i]=R()}
  const d=new Uint8Array(S*S*S*4),K=C/S;
  for(let z=0,o=0;z<S;z++)for(let y=0;y<S;y++)for(let x=0;x<S;x++,o+=4){const X=(x+.5)*K,Y=(y+.5)*K,Z=(z+.5)*K,a=X|0,b=Y|0,c=Z|0;let m=0,im=0;
    for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=((a+i+C)%C)+((b+j+C)%C)*C+((c+k+C)%C)*C*C,dx=a+i+px[q*3]-X,dy=b+j+px[q*3+1]-Y,dz=c+k+px[q*3+2]-Z,r=Math.sqrt(dx*dx+dy*dy+dz*dz),v=(1-r/.78)*ph[q];if(v>m){m=v;im=id[q]}}
    d[o]=m*255;d[o+1]=im*255;d[o+3]=255}
  const G=8,g=new Float32Array(G*G*G).map(()=>R()),e=t=>t*t*(3-2*t);for(let z=0,o=0;z<S;z++)for(let y=0;y<S;y++)for(let x=0;x<S;x++,o+=4){const X=x*G/S,Y=y*G/S,Z=z*G/S,a=X|0,b=Y|0,c=Z|0,f=e(X-a),h=e(Y-b),k=e(Z-c),q=(i,j,l)=>g[((a+i)%G)+((b+j)%G)*G+((c+l)%G)*G*G],l=(p,r,t)=>p+(r-p)*t;d[o+2]=255*l(l(l(q(0,0,0),q(1,0,0),f),l(q(0,1,0),q(1,1,0),f),h),l(l(q(0,0,1),q(1,0,1),f),l(q(0,1,1),q(1,1,1),f),h),k)}
  const t=new T.Data3DTexture(d,S,S,S);t.format=T.RGBAFormat;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.unpackAlignment=4;t.needsUpdate=true;return made=t}
