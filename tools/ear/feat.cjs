// one line of numbers per (frame, due note), from the game's own ear. usage: node feat.cjs out.csv mix/a mix/b...
const fs=require('fs'),path=require('path');const Det=require('../../js/audio/detector.js'),Ear=require('../../js/audio/ear.js');
const out=process.argv[2],list=process.argv.slice(3).map(x=>x.replace(/\.(mic|meta)$/,''));const f32=f=>{const b=fs.readFileSync(f);return new Float32Array(b.buffer,b.byteOffset,b.length/4)};const W=[];let te=0,tf=0,nf=0;
list.forEach(o=>{const meta=JSON.parse(fs.readFileSync(o+'.meta')),m=JSON.parse(fs.readFileSync(meta.src+'.json')),x=f32(o+'.mic'),sr=44100,ear=new Ear(sr),nm=path.basename(o);
  const T0=m.offset+meta.f0/sr*1000,A=t=>Math.round((t-T0)/1000*sr);const ev=meta.truth.map(e=>({id:e[0],t:e[1],midis:e[2],pl:e[3]})).filter(e=>e.pl.length===e.midis.length);
  const struck=[];ev.forEach(e=>e.pl.forEach(p=>{if(p&&p[0]!==null)struck.push([p[0],e.t+p[1]])}));
  for(let now=T0+400;now<T0+x.length/sr*1000-1500;now+=25){
    if(!ev.some(e=>now>e.t-m.good-700&&now<e.t+m.good+200))continue;const end=A(now);if(end<8192)continue;
    const buf=x.subarray(end-8192,end);let c=process.hrtime.bigint();const sp=Det.spectrum(buf,sr,8192,16384);te+=Number(process.hrtime.bigint()-c);c=process.hrtime.bigint();ear.push(sp.mag,now,Det.rms(buf,1024));nf++;
    const due=ev.filter(e=>now>e.t-m.good&&now<e.t+m.good+170);
    due.forEach(e=>e.midis.forEach((k,j)=>{const f=ear.feat(k,e.midis.filter(q=>q!==k));if(!f)return;const s=struck.filter(q=>q[0]===k&&q[1]<=now&&q[1]>now-420).map(q=>now-q[1]),age=s.length?Math.min(...s):-1,lab=age>=0?(age>=75&&age<=265?1:-1):0;
      W.push([nm,e.id,j,k,e.midis.length===2?Math.abs(e.midis[0]-e.midis[1]):0,k===Math.max(...e.midis)?1:0,Math.round(now-e.t),lab,Math.round(age),e.pl[j][0]===k?1:0,f.hid?1:0,...f.x.map(v=>+v.toFixed(2))].join(','))}));tf+=Number(process.hrtime.bigint()-c);
  }});
fs.writeFileSync(out,'f,id,j,k,iv,top,dt,lab,age,right,hid,'+Ear.NAMES.join(',')+'\n'+W.join('\n')+'\n');console.log(W.length,'rows; per frame: spectrum',(te/nf/1e6).toFixed(2),'ms, ear',(tf/nf/1e6).toFixed(2),'ms');
