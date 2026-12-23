# three recorded pianos as mono float files, one per key: pianos/<name>/<midi>.f32 (44100 Hz)
import subprocess, os, re, glob, sys
import numpy as np
SR=int(sys.argv[1]); N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)$',s); return 12*(int(m[3])+1)+N[m[1]]+(1 if m[2]=='#' else -1 if m[2]=='b' else 0)
def dec(f): 
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout; return np.frombuffer(r,np.float32).copy()
def onset(x):
    a=np.abs(x); p=a[:SR].max(); i=int(np.argmax(a>p*.03)); return max(0,i-int(.001*SR))
S={}
for f in glob.glob('/home/claude/samples_src/vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/*_vl3_rr1.wav'):
    S.setdefault('steinway',{})[midi(re.search(r'Close_([A-G]#?\d)_',f)[1])]=f
for n,d in (('fluid','FluidR3_GM/acoustic_grand_piano-mp3'),('musyng','MusyngKite/acoustic_grand_piano-mp3'),('fatboy','FatBoy/acoustic_grand_piano-mp3'),('bright','FluidR3_GM/bright_acoustic_piano-mp3'),('honky','FluidR3_GM/honkytonk_piano-mp3')):
    for f in glob.glob(f'/home/claude/samples_src/gm/{d}/*.mp3'): S.setdefault(n,{})[midi(os.path.basename(f)[:-4])]=f
for n,d in S.items():
    os.makedirs(f'pianos/{n}',exist_ok=True); raw={m:dec(f) for m,f in d.items() if 30<=m<=92}; raw={m:x[onset(x):][:SR*4] for m,x in raw.items()}
    ref=np.median([np.sqrt(np.mean(x[:SR//2]**2)) for m,x in raw.items() if 48<=m<=72])
    for m in range(34,90):
        k=min(raw,key=lambda q:abs(q-m)); x=raw[k]; r=2**((m-k)/12)
        if k!=m: i=np.arange(0,len(x)-1,r); x=np.interp(i,np.arange(len(x)),x).astype(np.float32)
        (x/ref*.1).astype(np.float32).tofile(f'pianos/{n}/{m}.f32')
    print(n,len(raw),'keys; level',ref)
