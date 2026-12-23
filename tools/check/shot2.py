import sys, asyncio
from playwright.async_api import async_playwright
W,H,tag=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
fights=[('meadow',1,14),('meadow',9,16),('neon',4,16),('volcano',5,14),('frost',5,14),('arcade',6,14)]
if len(sys.argv)>4: fights=[tuple([a.split(':')[0],int(a.split(':')[1]),float(a.split(':')[2])]) for a in sys.argv[4].split(',')]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required','--no-sandbox','--mute-audio'])
        c=await b.new_context(viewport={'width':W,'height':H},device_scale_factor=1)
        pg=await c.new_page(); logs=[]
        pg.on('console',lambda m:logs.append(m.type+': '+m.text) if m.type in('error','warning') else None); pg.on('pageerror',lambda e:logs.append('ERR '+str(e)))
        await pg.goto('http://localhost:8123/index.html?dev'); await pg.wait_for_timeout(1200)
        await pg.click('#gate'); await pg.wait_for_timeout(400)
        await pg.evaluate("Store.load('jayden');Store.d.seenIntro=true;Store.d.level=8;Object.keys(MAGIC).forEach(k=>Store.d.learned[k]=true)")
        # a bot that plays the right notes with small errors
        await pg.evaluate("""()=>{window.__bot=setInterval(()=>{if(!Play.active)return;const now=performance.now();Play.judge.ev.forEach(e=>{if(e.grade||e._b)return;if(now>=e.t-8){e._b=1;if(Math.random()<0.85)e.midis.forEach(m=>Play.input(m,e.t+(Math.random()-0.5)*120,'tap'));else Play.input(e.midis[0]+1,e.t,'tap')}})},8)}""")
        for w,i,sec in fights:
            await pg.evaluate("([w,i])=>{UI.closeOverlay();Battle.start(w,i)}",[w,i])
            t=0
            await pg.wait_for_timeout(int(sec*1000*0.6)); await pg.screenshot(path=f'{tag}_b_{w}{i}_1.png')
            await pg.wait_for_timeout(int(sec*1000*0.4)); await pg.screenshot(path=f'{tag}_b_{w}{i}_2.png')
        print('\n'.join(logs[:20])); await b.close()
asyncio.run(main())
