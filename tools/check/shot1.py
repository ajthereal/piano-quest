import sys, asyncio, json
from playwright.async_api import async_playwright
W,H,tag=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
SAVE={"v":2,"level":6,"xp":30,"name":"Mia","hero":"boy","tempo":1,"names":False,"seenIntro":True,"at":{"w":"meadow","n":5},"worlds":{"meadow":{"beaten":{k:True for k in ["m1","m2","m3","w1","w2","w3","c1"]},"stars":{"m1":3,"m2":2,"m3":3,"w1":1,"w2":2,"w3":3,"c1":2}}},"chapters":{},"arcade":{"high":0,"best":{}},"notes":{"60":[20,19],"62":[22,20],"64":[25,17],"65":[12,6],"67":[30,28],"69":[8,5],"71":[9,8]},"days":{"2026-12-21":[240,80,60],"2026-12-20":[400,120,100],"2026-12-22":[120,30,27]}}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required','--no-sandbox'])
        c=await b.new_context(viewport={'width':W,'height':H},device_scale_factor=1)
        pg=await c.new_page()
        logs=[]
        pg.on('console',lambda m:logs.append(m.type+': '+m.text)); pg.on('pageerror',lambda e:logs.append('ERR '+str(e)))
        await pg.goto('http://localhost:8123/index.html?dev')
        await pg.evaluate("s=>{localStorage.setItem('pianoQuest.bard.guest',JSON.stringify(s))}",SAVE)
        await pg.reload(); await pg.wait_for_timeout(1200)
        async def s(n): await pg.screenshot(path=f'{tag}_{n}.png')
        await s('00gate')
        await pg.click('#gate'); await pg.wait_for_timeout(700); await s('01select')
        await pg.click('.hero-card'); await pg.wait_for_timeout(1000); await s('02title')
        await pg.evaluate("Story.open(0)"); await pg.wait_for_timeout(300); await s('03story')
        await pg.evaluate("Worlds.open()"); await pg.wait_for_timeout(400); await s('04worlds')
        await pg.evaluate("Store.d.learned={heal:1,shield:1,steady:1};MapScreen.open('meadow')"); await pg.wait_for_timeout(700); await s('05map'); 
        for w in ['bamboo','neon','coast','volcano','frost','arcade','castle']:
            await pg.evaluate("w=>{UI.closeOverlay();Scene.mark(w,'arrive');['heal','shield','steady','breeze','swing','splash','power','bassline','chord','finale'].forEach(k=>Store.d.learned[k]=true);MapScreen.open(w)}",w); await pg.wait_for_timeout(500); await s('06map_'+w)
        await pg.evaluate("Friends.open()"); await pg.wait_for_timeout(600); await s('07choir')
        await pg.evaluate("Report.open()"); await pg.wait_for_timeout(400); await s('08report')
        await pg.evaluate("Practice.open()"); await pg.wait_for_timeout(400); await s('09practice')
        await pg.evaluate("Title.open();Settings.open()"); await pg.wait_for_timeout(300); await s('10settings')
        await pg.evaluate("MagicBook.open()"); await pg.wait_for_timeout(300); await s('11magic')
        print('\n'.join(logs[:20]))
        await b.close()
asyncio.run(main())
