# records what comes out of the speaker in a real battle, with the exact times of the notes to play. usage: fixture.py land idx seconds name [level hand]
import sys, json, base64, struct
from playwright.sync_api import sync_playwright
a=sys.argv; land,idx,sec,name=a[1],int(a[2]),float(a[3]),a[4]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--mute-audio','--autoplay-policy=no-user-gesture-required']); pg=b.new_page(viewport={'width':1000,'height':700}); L=[]
    pg.on('pageerror',lambda e:L.append('PAGE '+str(e)[:300])); pg.on('console',lambda m:m.type in('error',) and L.append(m.type+' '+m.text[:240]))
    pg.add_init_script("""(()=>{const con=AudioNode.prototype.connect;window.__taps=[];AudioNode.prototype.connect=function(x,...r){const q=con.call(this,x,...r);if(x instanceof AudioDestinationNode&&!(this.context instanceof OfflineAudioContext)&&!this.__rec)window.__taps.push(this);return q}})()""")
    pg.goto('http://localhost:8123/index.html?dev'); pg.wait_for_timeout(1500); pg.mouse.click(500,400); pg.wait_for_timeout(700)
    pg.evaluate("""async([l,i])=>{Store.load('jayden');Store.d.seenIntro=true;Store.d.seen=Object.assign(Store.d.seen||{},{fight:true});Store.d.lat=0;Rules.enemyHp=()=>1e7;Rules.heroHp=()=>99999;Store.d.level=Rules.levelAt(WORLDS,WORLDS.findIndex(w=>w.id===l),i);Object.keys(MAGIC).forEach(k=>Store.d.learned[k]=true);
      const c=Snd.ctx;navigator.mediaDevices.getUserMedia=async()=>c.createMediaStreamDestination().stream;Mic.start();
      const src=`class T extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0;this.f=0}process(i){const x=i[0];if(this.n===0)this.f=currentFrame;const l=x[0],r=x[1]||x[0];for(let k=0;k<128;k++)this.b[this.n++]=l?(l[k]+r[k])/2:0;if(this.n>=4096){this.port.postMessage([this.f,this.b.slice()]);this.n=0}return true}}registerProcessor('tapx',T)`;
      await c.audioWorklet.addModule(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
      const w=new AudioWorkletNode(c,'tapx');window.__pcm=[];w.port.onmessage=e=>window.__pcm.push(e.data);const z=c.createGain();z.gain.value=0;z.__rec=true;w.connect(z);z.connect(c.destination);
      window.__taps.forEach(n=>{if(n!==z)n.connect(w)});window.__w=w;
      const oc=AudioNode.prototype.connect;AudioNode.prototype.connect=function(x,...r){const q=oc.call(this,x,...r);if(x instanceof AudioDestinationNode&&this!==z&&this.context===c)oc.call(this,w);return q};
      window.__m={notes:[],clicks:[],pitched:[],off:[],ev:[]};
      const oh=Snd.heard;Snd.heard=function(t,d,m){oh.call(this,t,d,m);const s=this.songNotes[this.songNotes.length-1];window.__m.notes.push([performance.now(),s.t,s.end,s.pc])};
      const ok=Snd.click;Snd.click=function(t){ok.call(this,t);window.__m.clicks.push([performance.now(),this.clicks[this.clicks.length-1]])};
      const op=Snd.markPitched;Snd.markPitched=function(t,d){op.call(this,t,d);window.__m.pitched.push([performance.now(),this.pitchedUntil])};
      setInterval(()=>window.__m.off.push(performance.now()-c.currentTime*1000+Snd.outLat()),50);
      setInterval(()=>{if(!Play.active||!Play.judge)return;const now=performance.now();window.__m.good=Play.judge.win.good;window.__m.perfect=Play.judge.win.perfect;Play.judge.ev.forEach(e=>{if(!e._l){e._l=1;window.__m.ev.push({id:e.id,t:e.t,midis:e.midis.slice()})}if(!e._b&&!e.grade&&now>=e.t){e._b=1;e.midis.forEach(m=>Play.input(m,e.t,'mic',{clarity:.95,why:'attack'}))}})},12)}""",[land,idx]); pg.wait_for_timeout(500)
    print('mic',pg.evaluate("Mic.state"),'level',pg.evaluate("Store.d.level"))
    pg.evaluate("([w,i])=>{UI.closeOverlay();Battle.start(w,i)}",[land,idx]); pg.wait_for_timeout(int(sec*1000))
    m=json.loads(pg.evaluate("JSON.stringify(window.__m)")); m['sr']=pg.evaluate("Snd.ctx.sampleRate"); m['bpm']=pg.evaluate("Play.bpm||0"); n=pg.evaluate("window.__pcm.length"); m['f0']=pg.evaluate("window.__pcm[0][0]")
    raw=b''
    for i in range(0,n,60):
        s=pg.evaluate("([i,n])=>{const ch=window.__pcm.slice(i,i+n),o=new Float32Array(ch.length*4096);ch.forEach((x,k)=>o.set(x[1],k*4096));const u=new Uint8Array(o.buffer);let s='';for(let j=0;j<u.length;j+=32768)s+=String.fromCharCode.apply(null,u.subarray(j,j+32768));return btoa(s)}",[i,60]); raw+=base64.b64decode(s)
    fr=pg.evaluate("window.__pcm.map(x=>x[0])"); gaps=sum(1 for i in range(1,len(fr)) if fr[i]-fr[i-1]!=4096)
    m['fr']=fr; open(name+'.f32','wb').write(raw); o=sorted(m['off']); m['offset']=o[len(o)//2]; print('offset spread',round(o[-1]-o[0],1),'gaps',gaps,'events',len(m['ev']),'two-note',sum(1 for e in m['ev'] if len(e['midis'])>1),'dropped',pg.evaluate("Play.judge&&JSON.stringify(Play.judge.stats().g)")); m.pop('off'); json.dump(m,open(name+'.json','w'))
    print('\n'.join(L)); b.close()
