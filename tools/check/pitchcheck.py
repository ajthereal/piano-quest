# plays single notes of every instrument through the game's own sampler and measures pitch, loudness, start time
import asyncio, base64, numpy as np, sys
from playwright.async_api import async_playwright
JS="""async (names)=>{ const sr=32000,out={}; const R={piano:[36,96],strings:[36,96],spic:[36,84],spic2:[36,84],pizz:[34,84],trem:[50,84],upright:[28,60],flute:[60,96],oboe:[58,88],clarinet:[52,88],bassoon:[34,70],horn:[41,77],trumpet:[55,86],tptstac:[55,86],mute:[55,84],trombone:[36,70],tuba:[30,58],harp:[38,98],glock:[80,106],vibes:[55,88],marimba:[45,90],xylo:[65,100],tbell:[60,79],timpani:[38,55],organ:[31,96],harpsi:[36,88],recorder:[65,96],koto:[48,90],sax:[49,81],saxstac:[49,81],fm:[48,84],choir:[48,84],shaku:[57,86],shami:[50,80],nylon:[45,80],dist:[38,76],odlead:[55,91],mutegtr:[38,64],ebass:[28,60],rockorg:[48,84],steel:[55,90],mbox:[70,103],celesta:[60,98],accord:[55,88],panfl:[60,92]};
 for(const n of names){ const [lo,hi]=R[n],ms=[]; for(let k=0;k<6;k++)ms.push(Math.round(lo+(hi-lo)*k/5)); const off=new OfflineAudioContext(1,sr*ms.length*1.2,sr); Snd.wire(off); Snd.music.disconnect();Snd.master.disconnect();Snd.master.connect(off.destination);Snd.newBus();Snd.ensure=()=>off;Orch.bufs={};Orch.shift={};Orch.wait={};Orch.failed={};Orch.last={};Mix.rev=null;Mix.set=null; await Orch.need([n]); INST[n]&&(INST[n].rev=0); ms.forEach((m,k)=>Orch.note(n,m,.1+k*1.2,.8,.9)); const b=await off.startRendering(),x=b.getChannelData(0),o=new Int16Array(x.length);for(let i=0;i<x.length;i++)o[i]=Math.max(-1,Math.min(1,x[i]))*32767;let s='';const u=new Uint8Array(o.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); out[n]=[ms,btoa(s)]; } return out; }"""
def pitch(x,sr,f0):
    # harmonic-product around the expected note: best of -14..+14 semitones by autocorrelation at fine steps
    x=x-x.mean(); n=len(x); X=np.fft.rfft(x*np.hanning(n),4*n); ac=np.fft.irfft(np.abs(X)**2); ac/=ac[0]+1e-12
    best=None
    lag=np.arange(int(sr/(f0*2.6)),int(sr/(f0/2.6)))
    lag=lag[lag<n//2]
    v=ac[lag]; k=lag[np.argmax(v)]; mx=v.max()
    # the smallest lag that is nearly as good (avoid sub-octaves)
    c=[l for l in range(1,len(v)-1) if v[l]>v[l-1] and v[l]>=v[l+1] and v[l]>.86*mx]
    if c: k=lag[c[0]]
    a,b,c_=ac[k-1],ac[k],ac[k+1]; d=(a-c_)/(2*(a-2*b+c_)+1e-12); return sr/(k+d),mx
def pfft(x,sr,f0):
    w=np.hanning(len(x)); N=1<<18; X=np.abs(np.fft.rfft(x*w,N)); df=sr/N; best=[]
    for h in (1,2,3):
        lo,hi=int(f0*h*2**(-90/1200)/df),int(f0*h*2**(90/1200)/df)+1
        if hi>=len(X): break
        i=lo+int(np.argmax(X[lo:hi])); best.append((X[i],1200*np.log2(i*df/(h*f0))))
    top=X[int(25/df):].max(); return best[0][1],20*np.log10(best[0][0]/top+1e-9),[round(b[1]) for b in best]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--mute-audio']); pg=await b.new_page(); await pg.goto('http://localhost:8123/index.html?dev'); await pg.wait_for_timeout(300)
        names=sys.argv[1:] or await pg.evaluate("Object.keys(ORCHESTRA).filter(n=>ORCHESTRA[n].notes)")
        for n in names:
            try: r=await pg.evaluate(JS,[n])
            except Exception as e: print(n,'ERR',str(e)[:120]); continue
            ms,d=r[n]; x=np.frombuffer(base64.b64decode(d),np.int16)/32768.; sr=32000; row=[]
            for k,m in enumerate(ms):
                s=x[int((.1+k*1.2)*sr):int((.1+k*1.2+.55)*sr)]; f0=440*2**((m-69)/12); rms=20*np.log10(np.sqrt((s**2).mean())+1e-6)
                on=np.argmax(np.abs(x[int((k*1.2)*sr):int((k*1.2+1)*sr)])>.12*np.abs(s).max())/sr-.1
                seg=s[int(.06*sr):int(.42*sr)]; f,c=pitch(seg,sr,f0); cents,lev,allh=pfft(seg,sr,f0)
                row.append(f"{m}:{cents:+.0f}c {rms:.0f}dB {on*1000:+.0f}ms"+('' if abs(cents)<12 else ' <<<')+(' weak' if lev<-25 else ''))
            print(n.ljust(9),' | '.join(row),flush=True)
        await b.close()
asyncio.run(main())
