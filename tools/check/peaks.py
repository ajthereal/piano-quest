# strongest partials of each recorded note, straight from the sample files
import json,re,subprocess,numpy as np,sys
src=open('/home/claude/piano-quest/js/audio/orchestra-data.js').read()
import subprocess
data=json.loads(subprocess.run(['node','-e',"const vm=require('vm'),fs=require('fs');const c={};vm.createContext(c);vm.runInContext(fs.readFileSync('/home/claude/piano-quest/js/audio/orchestra-data.js','utf8')+';this.O=ORCHESTRA',c);console.log(JSON.stringify(c.O))"],capture_output=True,text=True).stdout)
nn=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']
for n in sys.argv[1:]:
    raw=subprocess.run(['ffmpeg','-v','error','-i',f'/home/claude/piano-quest/assets/orchestra/{n}.mp3','-f','f32le','-ac','1','-ar','44100','-'],capture_output=True).stdout; x=np.frombuffer(raw,np.float32); k=int(np.argmax(np.abs(x[:4800]))); sh=k/44100-.0203
    print('==',n)
    for m,st,ln,sp in data[n]['notes']:
        a=int((st+sh+.05)*44100); s=x[a:a+int(min(ln-.06,1.2)*44100)]; w=np.hanning(len(s)); X=np.abs(np.fft.rfft(s*w,1<<18)); f=np.fft.rfftfreq(1<<18,1/44100); X[f<25]=0; pk=[]
        Y=X.copy()
        for _ in range(5):
            i=int(np.argmax(Y)); pk.append((f[i],Y[i])); Y[(f>f[i]*.96)&(f<f[i]*1.04)]=0
        t=pk[0][1]; f0=440*2**((m-69)/12)
        print(f'{m:6.2f} {nn[int(round(m))%12]}{int(round(m))//12-1}  f0 {f0:7.1f}  '+'  '.join(f'{p:7.1f} (x{p/f0:4.2f}, {1200*np.log2(p/f0):+5.0f}c, {20*np.log10(v/t):4.0f}dB)' for p,v in pk[:4]))
