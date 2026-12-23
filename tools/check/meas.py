import sys,subprocess,re,numpy as np,wave
def rd(f): w=wave.open(f); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2)/32768.; return x
print('file'.ljust(26),'LUFS  LRA   TP    dc      <120 120-500 .5-2k 2-6k >6k  width  1s-range')
for f in sys.argv[1:]:
    e=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; s=e[e.rindex('Summary'):]
    I=re.search(r'I:\s+(-?[\d.]+)',s)[1]; L=re.search(r'LRA:\s+(-?[\d.]+)',s)[1]; P=re.search(r'Peak:\s+(-?[\d.]+)',s)[1]
    x=rd(f); m=x.mean(1); d=x[:,0]-x[:,1]; X=np.abs(np.fft.rfft(m))**2; fr=np.fft.rfftfreq(len(m),1/44100); b=[(0,120),(120,500),(500,2000),(2000,6000),(6000,22050)]; t=X[fr>20].sum(); p=[100*X[(fr>=max(20,a))&(fr<c)].sum()/t for a,c in b]
    r=[20*np.log10(np.sqrt((m[i:i+44100]**2).mean())+1e-6) for i in range(0,len(m)-88200,44100)]
    print(f.split('/')[-1].ljust(26),I.rjust(5),L.rjust(4),P.rjust(5),f'{m.mean():7.4f}',' '.join(f'{q:5.1f}' for q in p),f'{np.sqrt((d**2).mean()/(m**2).mean()):5.2f}',f'{max(r)-min(r):5.1f} dB')
