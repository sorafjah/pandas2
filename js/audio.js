// 音：その場で合成する効果音と環境音。BGMは「BGM集♪」の「ゆったり」
const {random,PI,sin,max,min}=Math;
export class Sound{
  constructor(){this.on=true;this.music=true;this.c=null;this.kind='garden';this.sky='day';this.bt=1;this.pt=0}
  start(){if(this.c){this.c.resume?.();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.c=new A();this.m=c.createGain();this.m.gain.value=this.on?.9:0;const k=c.createDynamicsCompressor();k.threshold.value=-16;this.m.connect(k).connect(c.destination);const n=c.sampleRate*2,b=this.nb=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=random()*2-1;
    // 風
    const s=c.createBufferSource();s.buffer=b;s.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=420;this.wg=c.createGain();this.wg.gain.value=.018;const l=c.createOscillator(),lg=c.createGain();l.frequency.value=.13;lg.gain.value=.010;l.connect(lg).connect(this.wg.gain);l.start();s.connect(f).connect(this.wg).connect(this.m);s.start();this.bgm()}
  bgm(){if(!this.au){const a=this.au=new Audio('https://sorafjah.github.io/bgm/skate/yuttari.mp3');a.loop=true;a.volume=.26;a.preload='auto'}if(this.on&&this.music&&!document.hidden)this.au.play().catch(()=>{});else this.au.pause()}
  setOn(v){this.on=v;if(this.c){this.m.gain.setTargetAtTime(v?.9:0,this.c.currentTime,.05);this.bgm()}}
  setMusic(v){this.music=v;if(this.c)this.bgm()}
  noise(t,f,q,g,d,type='bandpass',f2){const c=this.c;if(!c||!this.on)return;const s=c.createBufferSource();s.buffer=this.nb;const F=c.createBiquadFilter();F.type=type;F.Q.value=q;const a=c.currentTime+t;F.frequency.setValueAtTime(f,a);if(f2)F.frequency.exponentialRampToValueAtTime(f2,a+d);const G=c.createGain();G.gain.setValueAtTime(0,a);G.gain.linearRampToValueAtTime(g,a+.004);G.gain.exponentialRampToValueAtTime(.0004,a+d);s.connect(F).connect(G).connect(this.m);s.start(a,random()*1.5,d+.05)}
  tone(t,f0,f1,g,d,type='sine',att=.01,vib=0){const c=this.c;if(!c||!this.on)return;const o=c.createOscillator(),G=c.createGain(),a=c.currentTime+t;o.type=type;o.frequency.setValueAtTime(f0,a);o.frequency.exponentialRampToValueAtTime(f1,a+d);if(vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=vib;lg.gain.value=f0*.05;l.connect(lg).connect(o.frequency);l.start(a);l.stop(a+d)}G.gain.setValueAtTime(0,a);G.gain.linearRampToValueAtTime(g,a+att);G.gain.exponentialRampToValueAtTime(.0004,a+d);o.connect(G).connect(this.m);o.start(a);o.stop(a+d+.03)}
  crunch(s=1){for(let i=0;i<4;i++)this.noise(i*.028+random()*.012,1700+random()*2200,1.6,.17,.045+random()*.03);this.noise(0,700,1,.12,.08)}
  munch(){this.noise(0,1100+random()*900,1.4,.055,.06);this.noise(.05,700+random()*500,1.2,.04,.06)}
  // 子パンダの「めぇ」：のどを ふるわせた 高めの声
  squeak(s=1){const f=(560+random()*130)/Math.pow(max(.4,s),.55);this.tone(0,f*.86,f*1.18,.075,.10,'triangle',.02,34);this.tone(.09,f*1.18,f*.80,.085,.20,'triangle',.01,30);this.tone(.09,f*2.36,f*1.6,.018,.18,'sine',.01,30)}
  purr(k=1){const f=150+random()*40;this.tone(0,f,f*1.12,.05*k,.34,'triangle',.09,24);this.noise(0,300,1,.02*k,.3)}
  yawn(s=1){const f=330/Math.pow(max(.4,s),.4);this.tone(.35,f*.9,f*1.5,.05,.55,'triangle',.25);this.tone(.85,f*1.5,f*.62,.055,.75,'triangle',.06);this.noise(.3,900,.8,.018,1.2,'bandpass',500)}
  sneeze(s=1){this.noise(0,2600,.8,.24,.20,'bandpass',900);this.tone(0,900/Math.sqrt(s),380,.12,.14,'triangle')}
  thud(k=.5,s=1){this.tone(0,125/Math.sqrt(max(.4,s)),52,.36*k,.17);this.noise(0,300,.8,.14*k,.12,'lowpass')}
  boing(){this.tone(0,240,470,.13,.12,'sine');this.tone(.09,470,300,.09,.16,'sine')}
  slide(){this.noise(0,700,.9,.075,1.1,'bandpass',2200);this.tone(.05,420,1050,.04,.95,'sine',.2)}
  slip(){this.tone(0,980,260,.07,.75,'sine',.05);this.noise(0,1500,1,.05,.6,'bandpass',500)}
  rub(k=1){this.noise(0,2600+random()*900,1.3,.030*k,.09)}
  tap(){this.noise(0,900,1.2,.08,.05);this.tone(0,300,180,.05,.06)}
  key(e){this.noise(0,2700+random()*900,2,e?.13:.075,.025);this.tone(0,e?210:260,140,.045,.04)}
  clink(){this.tone(0,1850,1800,.07,.35);this.tone(0,2790,2760,.035,.25)}
  drop(){this.noise(0,1900,1,.08,.10);this.tone(0,520,390,.05,.08,'triangle')}
  ui(){this.tone(0,620,880,.055,.09,'sine')}
  shutter(){this.noise(0,3200,1,.16,.035);this.noise(.07,2300,1,.13,.05)}
  // 鳥・虫・時計
  update(dt){if(!this.c||!this.on)return;if((this.bt-=dt)<0){const g=this.kind==='garden';if(this.sky==='night'){this.bt=.7+random()*1.4;for(let i=0;i<3;i++)this.tone(i*.055,g?4200:3900,4150,g?.010:.004,.04)}else if(this.sky==='snow'){this.bt=4}else{this.bt=(g?1.8:5)+random()*4;const f=2300+random()*1500,n=2+random()*4|0,v=g?.020:.006;for(let i=0;i<n;i++)this.tone(i*.13+random()*.03,f*(1+random()*.12),f*(.82+random()*.4),v,.10,'sine',.015)}}
    if(this.kind==='desk'&&(this.pt-=dt)<0){this.pt=1;this.noise(0,3600,5,.022,.018)}}
}
