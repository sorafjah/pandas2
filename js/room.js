// 本物ふうの デスクだけで使う：実写の部屋の光、焼きこんだ陰、使いこんだ質感、手書きの字
import * as T from 'three';
let got=null;
const img=u=>new Promise((ok,ng)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ng;i.src=u});
const tx=(i,srgb)=>{const t=new T.Texture(i);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t};
export const HAND='"PandaHand","Hiragino Maru Gothic ProN",sans-serif',MIN='"PandaMin","Hiragino Mincho ProN",serif';
export function loadRoom(v=''){return got||(got=(async()=>{const b='./real/';const[room,city,desk,bake]=await Promise.all([fetch(b+'room.bin'+v).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}),img(b+'city.jpg'+v),img(b+'desk.jpg'+v),img(b+'bake.png'+v)]);
    await Promise.all([['PandaHand','hand'],['PandaMin','mincho']].map(async([n,f])=>{try{const x=new FontFace(n,`url(${b+f}.woff2${v})`);document.fonts.add(await x.load())}catch{}}));
    const s=new Uint8Array(room),n=s.length/4,d=new Float32Array(n*4),W=256,H=n/W;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,o=((H-1-y)*W+x)*4,k=Math.pow(2,s[i+3]-128)/255;d[o]=s[i]*k;d[o+1]=s[i+1]*k;d[o+2]=s[i+2]*k;d[o+3]=1}
    const env=new T.DataTexture(d,W,H,T.RGBAFormat,T.FloatType);env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
    const B=tx(bake);B.generateMipmaps=false;B.minFilter=T.LinearFilter;return{env,city:tx(city,true),desk:tx(desk,true),bake:B}})().catch(e=>{got=null;throw e}))}

// むら・こすれ・ほこり。R=大きなむら G=こまかい粒 B=すり傷
let gr=null;
function grime(){if(gr)return gr;const n=256,d=new Uint8Array(n*n*4);let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;const lay=c=>{const g=Array.from({length:c*c},R);return(x,y)=>{const u=x/n*c,v=y/n*c,i=u|0,j=v|0,a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b),i1=(i+1)%c,j1=(j+1)%c;return(g[j*c+i]*(1-p)+g[j*c+i1]*p)*(1-q)+(g[j1*c+i]*(1-p)+g[j1*c+i1]*p)*q}};const L=[4,8,16,32].map(lay),F=[64,128].map(lay);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;d[i]=255*(L[0](x,y)*.45+L[1](x,y)*.28+L[2](x,y)*.17+L[3](x,y)*.10);d[i+1]=255*(F[0](x,y)*.5+F[1](x,y)*.5);d[i+2]=0;d[i+3]=255}
  for(let k=0;k<70;k++){let x=R()*n,y=R()*n;const a=R()*6.3,l=10+R()*60,w=60+R()*190;for(let t=0;t<l;t++){const X=((x+Math.cos(a)*t)|0)+n*4,Y=((y+Math.sin(a)*t)|0)+n*4;d[((Y%n)*n+X%n)*4+2]=Math.max(d[((Y%n)*n+X%n)*4+2],w*Math.sin(t/l*Math.PI))}}
  gr=new T.DataTexture(d,n,n,T.RGBAFormat);gr.wrapS=gr.wrapT=T.RepeatWrapping;gr.magFilter=T.LinearFilter;gr.minFilter=T.LinearMipmapLinearFilter;gr.generateMipmaps=true;gr.anisotropy=4;gr.needsUpdate=true;return gr}
export const WIN={value:new T.Color('#fff')};
// flat=つくえの面の高さにある物（焼きこみの陰と、窓のやわらかい光を受ける）
export function worn(m,o={}){const k=o.k??1,bake=o.bake;m.onBeforeCompile=s=>{s.uniforms.uGr={value:grime()};if(bake){s.uniforms.uBk={value:bake};s.uniforms.uWin=WIN}
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOb,vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOb=position;vWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOb,vWp;uniform sampler2D uGr;'+(bake?'uniform sampler2D uBk;uniform vec3 uWin;':'')+'vec3 tri(vec3 p,vec3 n){return texture2D(uGr,p.yz).rgb*n.x+texture2D(uGr,p.xz+.37).rgb*n.y+texture2D(uGr,p.xy+.71).rgb*n.z;}')
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
vec3 gN=abs(normalize(cross(dFdx(vOb),dFdy(vOb))));gN/=gN.x+gN.y+gN.z;vec3 g1=tri(vOb*.55,gN),g2=tri(vOb*2.3+.2,gN);
roughnessFactor=clamp(roughnessFactor+((g1.r-.5)*.42+(g2.r-.5)*.22+(g2.g-.5)*.16-g1.b*.12)*${k.toFixed(2)},.05,1.);
diffuseColor.rgb*=1.+((g1.r-.5)*.22+(g2.g-.5)*.10)*${(k<.8?.12:k).toFixed(2)};`);
    if(bake)s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`vec3 bk=texture2D(uBk,vec2(vWp.x/13.6+.5,.5-(vWp.z+.15)/7.2)).rgb;float bf=clamp(normalize(cross(dFdx(vWp),dFdy(vWp))).y,0.,1.);bk=mix(vec3(1.,0.,0.),bk,bf);
reflectedLight.indirectDiffuse*=bk.r;reflectedLight.indirectSpecular*=mix(.35,1.,bk.r);reflectedLight.directDiffuse+=uWin*bk.g*BRDF_Lambert(material.diffuseColor);`)};
  m.customProgramCacheKey=()=>'worn'+k+(bake?'b':'');return m}
