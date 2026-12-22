# renders songs offline through the game's own band. usage: render.py out_dir id[:key[:bpm[:level[:bars]]]] ...
import asyncio, sys, base64, wave, os, json
from playwright.async_api import async_playwright
JS="""async ([id,key,bpm,lv,bars])=>{
  const S=BAND_SONGS[id]; key=key||S.key||(S.mode==='minor'?'Am':'C'); bpm=bpm||S.bpm||92; const B=S.meter||4, total=S.form.reduce((a,s)=>a+s.chords.length,0); bars=bars||total;
  const sr=44100,dur=bars*B*60/bpm+2.6,off=new OfflineAudioContext(2,Math.ceil(sr*dur),sr);
  Snd.wire(off); Snd.ensure=()=>off; Orch.bufs={};Orch.shift={};Orch.wait={};Orch.failed={};Mix.rev=null;Mix.set=null;
  await Orch.need(Band.list(S)); const miss=Band.list(S).filter(i=>INST[i]&&!Orch.has(i));
  const si=window.setInterval; window.setInterval=()=>0; const L=Band.LOOK; Band.LOOK=-99; Band.start({song:S,key,bpm,level:lv===undefined?1:lv,delay:.12,plan:b=>b<bars?Band.loopSpec(b):null}); window.setInterval=si; Band.LOOK=L; clearInterval(Band.timer);
  const t0=performance.now(); for(let b=0;b<bars;b++) Band.bar(b); const js=performance.now()-t0; Band.playing=false;
  const b=await off.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1),o=new Int16Array(l.length*2); let pk=0; for(let i=0;i<l.length;i++){pk=Math.max(pk,Math.abs(l[i]),Math.abs(r[i]));o[2*i]=Math.max(-1,Math.min(1,l[i]))*32767;o[2*i+1]=Math.max(-1,Math.min(1,r[i]))*32767}
  let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return [btoa(s),pk,miss,js/bars];
}"""
async def main(out,items):
    os.makedirs(out,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--mute-audio'])
        for it in items:
            a=it.split(':'); a+=['']*(5-len(a)); pg=await b.new_page(); pg.on('console',lambda m:print('  !',m.text[:200]) if m.type in('error','warning') and '404' not in m.text else None); pg.on('pageerror',lambda e:print('  ERR',e))
            await pg.goto('http://localhost:8123/index.html?dev'); await pg.wait_for_timeout(250)
            d,pk,miss,js=await pg.evaluate(JS,[a[0],a[1] or None,float(a[2]) if a[2] else None,int(a[3]) if a[3] else 1,int(a[4]) if a[4] else None])
            f=f'{out}/{a[0]}{"_"+a[3] if a[3] else ""}.wav'; w=wave.open(f,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(base64.b64decode(d)); w.close(); print(f'{os.path.basename(f)} peak {pk:.2f} js {js:.1f} ms/bar',miss or ''); await pg.close()
        await b.close()
asyncio.run(main(sys.argv[1],sys.argv[2:]))
