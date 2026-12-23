// plays microphone recordings through the game's own listener and judge with a virtual clock. usage: node run.cjs [-v] [-d detectorfile] [-m micfile] mix/a mix/b ...
const fs=require('fs'),vm=require('vm'),path=require('path');
const A=process.argv.slice(2);let V=0,D='../../js/audio/detector.js',MF='../../js/audio/mic.js',EF='../../js/battle/engine.js';const list=[];
while(A.length){const x=A.shift();if(x==='-v')V++;else if(x==='-d')D=A.shift();else if(x==='-m')MF=A.shift();else if(x==='-e')EF=A.shift();else list.push(x.replace(/\.(mic|meta)$/,''))}
const f32=f=>{const b=fs.readFileSync(f);return new Float32Array(b.buffer,b.byteOffset,b.length/4)};
const tot={n:0,ok:0};const all={};
function run(o){
  const meta=JSON.parse(fs.readFileSync(o+'.meta')),m=JSON.parse(fs.readFileSync(meta.src+'.json')),x=f32(o+'.mic'),sr=44100;let now=0;
  const ctx={console,Math,performance:{now:()=>now},setTimeout,clearTimeout,setInterval:()=>0,clearInterval(){},location:{search:'',protocol:'https:'},navigator:{},document:{},mod:(a,b)=>((a%b)+b)%b,
    Store:{d:{lat:0,sens:3,gateCal:null}},CONFIG:{},Snd:{ctx:{state:'running',sampleRate:sr},clicks:[],songNotes:[],pitchedUntil:0},UI:undefined};
  ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);[D,D.replace('detector','ear-data'),D.replace('detector','ear'),MF,EF].filter(f=>fs.existsSync(f)).forEach(f=>vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f}));
  const R=s=>vm.runInContext(s,ctx);ctx.__f=(buf)=>{const end=Math.round((now-m.offset)/1000*sr-meta.f0);buf.fill(0);const a=end-buf.length;for(let i=Math.max(0,a);i<Math.min(end,x.length);i++)buf[i-a]=x[i]};
  R(`Mic.an={getFloatTimeDomainData:b=>__f(b)};Mic.buf=new Float32Array(8192);Mic.state='on';Mic.L=new Det.Listener(${sr},{adaptive:true,factor:sensFactor(3),loud:sensLoud(3),gateCal:null,log:Mic.ear});var J=new Judge(100,.62);J.win={perfect:${m.perfect},good:${m.good}};var HEARD=[];if(typeof Ear!=='undefined'&&Mic.forget){Mic.E=new Ear(${sr});Mic.forget();J.grace=190;Mic.due=now=>J.due(now)}`);
  ctx.__ev=meta.truth.map(e=>({id:e[0],t:e[1],midis:e[2].slice(),got:[],oct:0,grade:null,refs:e[2].map((_,i)=>(e[2].length>1&&i===0?'L':'R')+'0')}));R('J.ev=__ev');
  R(`Mic.onNote=(mm,t,src,info)=>{HEARD.push([mm,t,src,src==='ear'?'E':info&&info.why,info&&info.clarity]);J.input(mm,t,src,info)};Mic.onChord=(ms,t)=>{HEARD.push([ms.join('+'),t,'chord']);ms.forEach(q=>J.input(q,t,'chord'))};J.onJudge=(e,g)=>{e.at=performance.now()}`);
  const S=ctx.Snd,t0=m.offset+(meta.f0/sr)*1000+300,t1=t0+x.length/sr*1000-1500;let ni=0,ci=0,pi=0;
  const step=25;for(now=t0;now<t1;now+=step+(Math.random()<.1?12:0)){
    while(ni<m.notes.length&&m.notes[ni][0]<=now){const s=m.notes[ni++];S.songNotes.push({t:s[1],end:s[2],pc:s[3]});if(S.songNotes.length>500)S.songNotes.splice(0,200)}
    while(ci<m.clicks.length&&m.clicks[ci][0]<=now){S.clicks.push(m.clicks[ci++][1]);if(S.clicks.length>64)S.clicks.shift()}
    while(pi<m.pitched.length&&m.pitched[pi][0]<=now)S.pitchedUntil=m.pitched[pi++][1];
    R('J.tick(performance.now());Mic.setExpected(J.expected(performance.now()));Mic.tick()');
  }
  const TR={};meta.truth.forEach(e=>{TR[e[0]]=e[3]});const allE=ctx.__ev.filter(e=>e.t<t1-600&&e.t>t0+300&&TR[e.id].length===e.midis.length),isR=e=>e.midis.every((k,j)=>TR[e.id][j][0]===k),bad=allE.filter(e=>!isR(e)),ev=allE.filter(isR),c={};ev.forEach(e=>{c[e.grade]=(c[e.grade]||0)+1});const ok=ev.filter(e=>e.grade==='perfect'||e.grade==='good'),two=ev.filter(e=>e.midis.length>1),ok2=two.filter(e=>ok.includes(e));
  const dts=ok.map(e=>e.dt).sort((a,b)=>a-b),lag=ok.map(e=>e.at-e.t).sort((a,b)=>a-b);tot.n+=ev.length;tot.ok+=ok.length;tot.b=(tot.b||0)+bad.length;const pass=bad.filter(e=>e.grade==='perfect'||e.grade==='good');tot.p=(tot.p||0)+pass.length;tot.n2=(tot.n2||0)+two.length;tot.ok2=(tot.ok2||0)+ok2.length;Object.keys(c).forEach(k=>all[k]=(all[k]||0)+c[k]);
  const a=meta.args;console.log(`${path.basename(o).padEnd(12)} ${a.piano.padEnd(8)} touch ${a.touch} leak ${a.leak} det ${a.det} jit ${a.jit} sus ${a.sus}: ${(100*ok.length/ev.length).toFixed(0)}% of ${ev.length}`+(two.length?`, two-note ${(100*ok2.length/two.length).toFixed(0)}% of ${two.length}`:'')+`  ${JSON.stringify(c)} dt ${Math.round(dts[dts.length>>1]||0)} (${Math.round(dts[0]||0)}..${Math.round(dts[dts.length-1]||0)}) shown after ${Math.round(lag[lag.length>>1]||0)}`+(bad.length?`  wrong keys passed ${pass.length}/${bad.length}`:''));
  if(V){const H=JSON.parse(R('JSON.stringify(HEARD)'));ev.filter(e=>!ok.includes(e)).forEach(e=>{const i=meta.truth.findIndex(q=>q[0]===e.id),pv=meta.truth[i-1];console.log('    ',e.grade,e.midis.join('+'),'heard',e.heard,'got',e.got.join(','),'played',meta.truth[i][3].map(q=>q[0]+'@'+q[1]).join(' / '),'after',pv?pv[2].join('+')+' '+Math.round(e.t-pv[1])+'ms':'','|',H.filter(h=>h[1]>e.t-300&&h[1]<e.t+400).map(h=>h[0]+'@'+Math.round(h[1]-e.t)+(h[3]?h[3][0]:'c')).join(' '))})}
}
const T=Date.now();list.forEach(run);console.log(`all: ${(100*tot.ok/tot.n).toFixed(1)}% of ${tot.n}, two-note ${(100*tot.ok2/Math.max(1,tot.n2)).toFixed(1)}% of ${tot.n2}, wrong keys passed ${(100*tot.p/Math.max(1,tot.b)).toFixed(0)}% of ${tot.b}`,JSON.stringify(all),((Date.now()-T)/1000).toFixed(0)+' s');
