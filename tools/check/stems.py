# balance check: renders the tune alone and the rest alone and compares loudness (A-weighted). usage: stems.py id[:level[:bars]] ...
import asyncio, sys, json
from playwright.async_api import async_playwright
JS="""async ([id,lv,bars])=>{
  const S=BAND_SONGS[id],key=S.key||(S.mode==='minor'?'Am':'C'),bpm=S.bpm||LV_BPM(id),B=S.meter||4,total=S.form.reduce((a,s)=>a+s.chords.length,0);bars=bars||total;
  const sr=32000,res={};
  const aw=(x,sr)=>{ /* simple A-like weighting: high-pass 500 Hz (one pole twice), low-pass 8k */ let y=new Float32Array(x.length),a=Math.exp(-2*Math.PI*300/sr),p=0,q=0,p2=0,q2=0;for(let i=0;i<x.length;i++){const h=a*(q+x[i]-p);p=x[i];q=h;const h2=a*(q2+h-p2);p2=h;q2=h2;y[i]=h2}return y};
  const run=async(what)=>{ const dur=bars*B*60/bpm+1.2,off=new OfflineAudioContext(1,Math.ceil(sr*dur),sr);Snd.wire(off);
    /* measure before the compressors */ Snd.music.disconnect();Snd.master.disconnect();Snd.master.connect(off.destination);Snd.newBus();
    Snd.ensure=()=>off;Orch.bufs={};Orch.shift={};Orch.wait={};Orch.failed={};Mix.rev=null;Mix.set=null;
    const kit=KITS[S.kit],keepP=kit.parts,keepS=S.form.map(s=>s.parts),dr=Band.drums; const isLead=p=>p.r==='lead'||p.r==='line'; const F=what==='lead'?p=>isLead(p):what==='low'?p=>p.r==='bass':what==='drums'?p=>false:p=>!isLead(p); kit.parts=kit.parts.filter(F);S.form.forEach(s=>{if(s.parts)s.parts=s.parts.filter(F)}); if(what!=='drums'&&what!=='rest')Band.drums=()=>{};
    await Orch.need(Band.list(S).concat(keepP.map(p=>p.i)));const si=window.setInterval;window.setInterval=()=>0;const L=Band.LOOK;Band.LOOK=-99;Band.start({song:S,key,bpm,level:lv,delay:.1,plan:b=>b<bars?Band.loopSpec(b):null});window.setInterval=si;Band.LOOK=L;
    for(let b=0;b<bars;b++)Band.bar(b);Band.playing=false;kit.parts=keepP;S.form.forEach((s,i)=>{s.parts=keepS[i]});Band.drums=dr;
    const buf=await off.startRendering(),x=buf.getChannelData(0);let raw=0;for(let i=0;i<x.length;i++)raw+=x[i]*x[i];const y=aw(x,sr);let w=0;for(let i=0;i<y.length;i++)w+=y[i]*y[i];return [10*Math.log10(w/y.length+1e-12),10*Math.log10(raw/x.length+1e-12)]};
  for(const k of ['lead','rest','low','drums'])res[k]=await run(k);return res;}"""
async def main(items):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--mute-audio'])
        print('song'.ljust(20),'lv  lead-vs-rest(A)   lead   rest    bass(raw)  drums(raw)  all raw')
        for it in items:
            a=it.split(':'); a+=['']*(3-len(a)); pg=await b.new_page(); pg.on('pageerror',lambda e:print('  ERR',e))
            await pg.goto('http://localhost:8123/index.html?dev'); await pg.wait_for_timeout(200); await pg.evaluate("()=>{window.LV_BPM=id=>({meadow_battle:84,meadow_boss:88,bamboo_battle:88,jazz_battle:100,jazz_boss:104,latin_battle:92,latin_boss:100,rock_battle:104,rock_boss:112,baroque_battle:92,baroque_boss:76,chip_battle:112,chip_boss:116,castle_battle:92,castle_boss:88,crystal_waltz:100,rooftop_waltz:108,bamboo_boss:92}[id]||92)}")
            r=await pg.evaluate(JS,[a[0],int(a[1] or 1),int(a[2]) if a[2] else 16]); print(a[0].ljust(20),a[1] or 1,f"{r['lead'][0]-r['rest'][0]:10.1f} dB      {r['lead'][0]:6.1f} {r['rest'][0]:6.1f}   {r['low'][1]:6.1f}     {r['drums'][1]:6.1f}     {r['rest'][1]:6.1f}",flush=True); await pg.close()
        await b.close()
asyncio.run(main(sys.argv[1:]))
