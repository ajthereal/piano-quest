# measures the true pitch of every recorded note (harmonic fit) and prints corrections
import json,subprocess,numpy as np,sys
data=json.loads(subprocess.run(['node','-e',"const vm=require('vm'),fs=require('fs');const c={};vm.createContext(c);vm.runInContext(fs.readFileSync('/home/claude/piano-quest/js/audio/orchestra-data.js','utf8')+';this.O=ORCHESTRA',c);console.log(JSON.stringify(c.O))"],capture_output=True,text=True).stdout)
out={}
for n in data:
    if 'notes' not in data[n] or n in('tbell',): continue
    raw=subprocess.run(['ffmpeg','-v','error','-i',f'/home/claude/piano-quest/assets/orchestra/{n}.mp3','-f','f32le','-ac','1','-ar','44100','-'],capture_output=True).stdout; x=np.frombuffer(raw,np.float32); sh=int(np.argmax(np.abs(x[:4800])))/44100-.0203
    fix={}
    for m,st,ln,sp in data[n]['notes']:
        base=m+12 if n=='glock' else m
        a=int((st+sh+max(.04,sp/1000))*44100); L=int(min(ln-.06-sp/1000,1.0)*44100)
        if L<3000: a=int((st+sh+.01)*44100); L=int((ln-.02)*44100)
        s=x[a:a+L]; w=np.hanning(len(s)); N=1<<18; X=np.abs(np.fft.rfft(s*w,N)); df=44100/N; f0=440*2**((base-69)/12); acc=[]; 
        H=[1] if n in('glock','xylo','vibes','marimba','timpani','celesta','mbox','steel') else [1,2,3,4,5]
        for h in H:
            lo,hi=int(f0*h*2**(-70/1200)/df),int(f0*h*2**(70/1200)/df)+1
            if hi>=len(X): break
            i=lo+int(np.argmax(X[lo:hi])); 
            if i in(lo,hi-1): continue
            y0,y1,y2=np.log(X[i-1]+1e-9),np.log(X[i]+1e-9),np.log(X[i+1]+1e-9); d=(y0-y2)/(2*(y0-2*y1+y2)+1e-12); f=(i+d)*df; acc.append((1200*np.log2(f/(h*f0)),X[i],h))
        if not acc: print(n,m,'no peak'); continue
        c=np.array([q[0] for q in acc]); wt=np.array([q[1] for q in acc]); med=np.average(c,weights=np.sqrt(wt)); med=np.median(c) if len(c)>=3 and np.std(c)>12 else med
        fix[m]=round(base+med/100,2); 
        if abs(med)>7 or n=='glock': print(f'{n:9s} {m:6.2f} -> {fix[m]:6.2f}  ({med:+.0f}c)  '+' '.join(f'h{q[2]}:{q[0]:+.0f}' for q in acc))
    out[n]=fix
json.dump(out,open('tune.json','w'))
