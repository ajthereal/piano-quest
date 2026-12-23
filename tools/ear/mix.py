# makes microphone recordings: piano (recorded notes) + room echo + room noise + the band leaking from the speaker, then the game's own filter and limiter in Chrome.
import json, sys, os, threading, http.server
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from playwright.sync_api import sync_playwright
SR=44100
def rms(x): return float(np.sqrt(np.mean(x*x)+1e-18))
def ir(rt=.35,seed=3):
    r=np.random.default_rng(seed); n=int(SR*rt*1.2); t=np.arange(n)/SR; x=r.standard_normal(n)*10**(-3*t/rt); x[:int(.004*SR)]=0
    sos=butter(1,5000,output='sos',fs=SR); x=sosfilt(sos,x); x/=np.sqrt(np.sum(x*x)); return x.astype(np.float32)
IR=ir()
def band(name,m):
    raw=np.fromfile(name+'.f32',np.float32); fr=m.get('fr'); fr=fr and fr[:len(raw)//4096]
    if fr:
        o=np.zeros(fr[-1]-fr[0]+4096,np.float32)
        for i,f in enumerate(fr): o[f-fr[0]:f-fr[0]+4096]=raw[i*4096:(i+1)*4096]
        return o,fr[0]
    return raw,m['f0']
def make(name,piano,touch,leak,det=0,jit=12,sus=0,seed=1,room=.5,wrong=0,out=None,eq=0,rt=.35,rs=3):
    m=json.load(open(name+'.json')); B,f0=band(m.get('audio',name),m); r=np.random.default_rng(seed); n=len(B); P=np.zeros(n+SR*6,np.float32)
    A=lambda t:(t-m['offset'])/1000*SR-f0          # game clock (ms) -> sample
    ev=sorted(m['ev'],key=lambda e:e['t']); truth=[]
    for i,e in enumerate(ev):
        a=A(e['t'])
        if a<SR*.3 or a>n-SR*1.5: continue
        nx=ev[i+1]['t'] if i+1<len(ev) else e['t']+1500; gap=(nx-e['t'])/1000; dur=min(1.8,gap*.96 if gap<2.5 else .9); ts=[]
        for want in e['midis']:
            off=r.normal(0,jit)/1000; k=want
            if r.random()<wrong:   # a slip: a neighbour, a skip, an octave, or the note is left out
                z=r.random(); k=None if z<.22 else want+int(r.choice([-1,1]))*int(1 if z<.36 else 2 if z<.66 else r.integers(3,5) if z<.8 else r.choice([5,7]) if z<.9 else 12)
                if k is not None and (k<34 or k>89): k=None
            if k is None: ts.append([None,0]); continue
            x=np.fromfile(f'pianos/{piano}/{k}.f32',np.float32); q=2**(det/1200)
            if det: x=np.interp(np.arange(0,len(x)-1,q),np.arange(len(x)),x).astype(np.float32)
            v=touch*(.75+.5*r.random()); d=int((min(dur,gap-.085) if i+1<len(ev) and k in ev[i+1]['midis'] and gap>.2 else dur)*SR); env=np.ones(len(x),np.float32); rel=int(SR*(1.0 if sus else .12))
            if d<len(x): env[d:]=np.exp(-np.arange(len(x)-d)/rel*3.5)
            s=int(a+off*SR); y=x*env*v
            if s<0: continue
            P[s:s+len(y)]+=y[:max(0,len(P)-s)]; ts.append([k,round(off*1000,1)])
        truth.append([e['id'],e['t'],e['midis'],ts])
    P=P[:n]; IRx=ir(rt,int(rs)); wet=fftconvolve(P,IRx)[:n]; P=P+wet*room
    sos=butter(2,120,'high',output='sos',fs=SR); L=sosfilt(sos,B).astype(np.float32); d=int(.003*SR); L=np.concatenate([np.zeros(d,np.float32),L[:-d]]); L=L+fftconvolve(L,IR)[:n]*.4
    ref=.1*.4; bl=rms(L[int(2*SR):]); L=L*(ref*10**(leak/20)/bl)     # leak: band loudness against a normal piano touch (.4)
    w=r.standard_normal(n).astype(np.float32); w=sosfilt(butter(1,900,output='sos',fs=SR),w); w=w/rms(w)*10**(-62/20)
    y=P+L+w
    # the colour of the microphone and the room
    if eq==1: y=sosfilt(butter(1,190,'high',output='sos',fs=SR),y); y=y+.8*sosfilt(butter(2,[2200,4200],'band',output='sos',fs=SR),y)          # a tablet: little bass, sharp
    if eq==2: y=.25*y+.9*sosfilt(butter(1,1800,output='sos',fs=SR),y)                                                                           # dull: behind the piano, a carpet
    if eq==3: y=y+1.6*sosfilt(butter(2,[95,135],'band',output='sos',fs=SR),y)-.6*sosfilt(butter(2,[240,330],'band',output='sos',fs=SR),y)       # a small room that booms
    if eq==4: y=sosfilt(butter(2,260,'high',output='sos',fs=SR),y)*1.2                                                                          # a phone
    y=y.astype(np.float32); y.tofile(out+'.raw'); json.dump(dict(src=name,f0=f0,truth=truth,args=dict(piano=piano,touch=touch,leak=leak,det=det,jit=jit,sus=sus,wrong=wrong,eq=eq,rt=rt)),open(out+'.meta','w'))
class H(http.server.SimpleHTTPRequestHandler):
    def do_PUT(s):
        n=int(s.headers['Content-Length']); open('.'+s.path,'wb').write(s.rfile.read(n)); s.send_response(200); s.send_header('Content-Length','0'); s.end_headers()
    def log_message(s,*a): pass
def chain(outs):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',8201),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_page(); pg.goto('http://127.0.0.1:8201/blank.html')
        for o in outs:
            pg.evaluate("""async(o)=>{const x=new Float32Array(await(await fetch('/'+o+'.raw')).arrayBuffer()),c=new OfflineAudioContext(1,x.length,44100),b=c.createBuffer(1,x.length,44100);b.copyToChannel(x,0);const s=c.createBufferSource();s.buffer=b;
              const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=70;hp.Q.value=.707;const gn=c.createGain();gn.gain.value=4;const l=c.createDynamicsCompressor();l.threshold.value=-8;l.knee.value=4;l.ratio.value=12;l.attack.value=.002;l.release.value=.12;
              s.connect(hp);hp.connect(gn);gn.connect(l);l.connect(c.destination);s.start();const r=await c.startRendering();await fetch('/'+o+'.mic',{method:'PUT',body:r.getChannelData(0).buffer})}""",o); os.remove(o+'.raw')
        b.close()
    srv.shutdown()
if __name__=='__main__':
    open('blank.html','w').write('<!doctype html>'); os.makedirs('mix',exist_ok=True); outs=[]
    for line in open(sys.argv[1]):
        line=line.split('#')[0].split()
        if not line: continue
        o='mix/'+line[0]; kw={k:(v if k in('name','piano') else float(v)) for k,v in (z.split('=') for z in line[1:])}; kw["seed"]=int(kw.get("seed",1)); make(out=o,**kw); outs.append(o)
    chain(outs); print(len(outs),'recordings')
