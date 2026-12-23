import sys,asyncio
from playwright.async_api import async_playwright
async def main(url,w,h,out):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--mute-audio']); pg=await b.new_page(viewport={'width':w,'height':h}); await pg.goto(url); await pg.wait_for_timeout(600); await pg.screenshot(path=out); await b.close()
asyncio.run(main(sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]))
