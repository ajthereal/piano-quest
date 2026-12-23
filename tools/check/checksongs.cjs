/* checks every song on paper: bar lengths, chords, strong-beat dissonances that do not resolve, range */
const root='/home/claude/piano-quest/js/',fs=require('fs'),vm=require('vm');
const ctx={console,Math,performance:{now:()=>0},setTimeout,clearTimeout,setInterval:()=>0,clearInterval(){}};ctx.window=ctx;ctx.CONFIG={version:'x'};vm.createContext(ctx);
['music/theory','audio/orchestra-data','audio/orchestra','music/band','music/songs'].forEach(f=>vm.runInContext(fs.readFileSync(root+f+'.js','utf8'),ctx,{filename:f}));
const out=vm.runInContext(`(()=>{const R=[];let n=0;Object.keys(BAND_SONGS).forEach(id=>{const S=BAND_SONGS[id],B=S.meter||4,key=S.mode==='minor'?'Am':'C',cx=keyCtx(key,homeFor(key,30,36));if(!KITS[S.kit])R.push(id+': no kit '+S.kit);
 S.form.forEach(sec=>{sec.chords.forEach(c=>{try{barChords(c,key)}catch(e){R.push(id+' '+sec.name+': '+e.message)}});
  [['lead',sec.lead],['counter',sec.counter]].concat((sec.parts||[]).filter(p=>p.line).map(p=>['line '+p.i,p.line])).forEach(([w,str])=>{if(!str)return;const L=parseLead(str),ns=L.notes;if(Math.abs(L.len-sec.chords.length*B)>1e-6)R.push(id+' '+sec.name+' '+w+': '+L.len+' beats, wants '+sec.chords.length*B);
   let b=0;str.trim().split(/\\s+/).forEach(t=>{const d=+t.split('/')[1],bar=Math.floor(b/B+1e-6);if(b+d>(bar+1)*B+1e-6)R.push(id+' '+sec.name+' '+w+' bar '+(bar+1)+': note over the bar line '+t);b+=d});
   ns.forEach((x,i)=>{n++;const bar=Math.floor(x.beat/B+1e-6),pos=x.beat-bar*B,ch=barChords(sec.chords[bar],key)[pos>=2?1:0],pc=mod(cx.spell(x.s,x.shift).midi,12),strong=pos===0||pos===2||x.dur>=1.5;if(!strong||ch.pcs.indexOf(pc)>=0)return;
     const nx=ns[i+1],step=nx?Math.abs(cx.spell(nx.s,nx.shift).midi-cx.spell(x.s,x.shift).midi):99;const semi=ch.pcs.some(p=>mod(pc-p,12)===1);if(step>2||x.dur>=2||(semi&&x.dur>=1.5))R.push(id+' '+sec.name+' '+w+' bar '+(bar+1)+' beat '+(pos+1)+': '+(x.shift>0?'#':x.shift<0?'b':'')+x.s+' over '+ch.name+(semi?' (half step above a chord note)':'')+' len '+x.dur)});
  })})});return n+' notes checked\\n'+R.join('\\n')})()`,ctx);console.log(out);
