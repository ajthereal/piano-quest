# Measures how big the music is in every fight: css px between two staff lines.
#   python3 tools/staff_gap.py [port] [reading levels, e.g. 1,2,6] [sizes, e.g. 375x667,390x844]
import sys
from playwright.sync_api import sync_playwright
PORT=sys.argv[1] if len(sys.argv)>1 else '8136'
READS=[int(x) for x in (sys.argv[2] if len(sys.argv)>2 else '1,2,3,4,5,6').split(',')]
SIZES=[tuple(map(int,x.split('x'))) for x in (sys.argv[3] if len(sys.argv)>3 else '375x667,390x844').split(',')]
JS="""async ([inp, read]) => {
  Object.assign(Store.d, { input: inp, read, level: 20, seenIntro: true, seen: { fight: true, song: true, wait: true } }); Scene.seen = () => true; Object.keys(MAGIC).forEach(m => Store.d.learned[m] = true);
  Mic.state = inp === 'mic' ? 'on' : 'off';
  const out = [], frame = () => new Promise(r => requestAnimationFrame(() => r()));
  for (const w of WORLDS) for (let i = 0; i < w.nodes.length; i++) {
    UI.closeOverlay(); Battle.start(w.id, i); for (let f = 0; f < 4; f++) await frame();
    Play.plan.ensure(14);
    let min = 1e9;
    for (const rec of Play.plan.phrases.slice(0, 5)) {
      if (Play.view === 'page') Play.showPage(rec, true);
      else { Play.scrollWin = -1; Play.scrollRender(rec.start); for (let k = 0; k < 12; k++) Play.scrollMove(rec.start); }
      const sv = document.querySelector('#staffBox svg.strip') || document.querySelector('#staffBox svg.staff');
      const a = sv.querySelector('.sl[y1="0"]:not(.bar)'), b = sv.querySelector('.sl[y1="14"]');
      min = Math.min(min, b.getBoundingClientRect().top - a.getBoundingClientRect().top);
    }
    const msg = document.querySelector('#bMsg').getBoundingClientRect(), k = document.querySelector('#keysBox').getBoundingClientRect(), s = document.querySelector('#spell').getBoundingClientRect();
    const head = document.querySelector('#arena').getBoundingClientRect().bottom - (Battle.mon.tall + 4) * Stage.px;
    out.push({ id: w.id + ' ' + i, gap: +min.toFixed(2), grand: Play.clef === 'grand', view: Play.view, under: Math.round(msg.bottom - head), cut: Math.round(Math.max(k.bottom, s.bottom) - innerHeight) });
    Play.stop();
  }
  return out;
}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--mute-audio','--autoplay-policy=no-user-gesture-required'])
    for W,H in SIZES:
        for inp in ['keys','mic']:
            for read in READS:
                pg=b.new_page(viewport={'width':W,'height':H},has_touch=True,device_scale_factor=3)
                pg.on('pageerror',lambda e:print('PAGE',str(e)[:200]))
                pg.goto(f'http://localhost:{PORT}/index.html?dev'); pg.wait_for_timeout(900); pg.mouse.click(W/2,H*.6); pg.wait_for_timeout(300)
                pg.evaluate("Store.load('jayden')")
                r=pg.evaluate(JS,[inp,read]); pg.close()
                two=[x for x in r if x['grand']]; one=[x for x in r if not x['grand']]
                need=7 if W<390 else 8
                low=[x for x in r if x['gap']<need-0.05]
                f=lambda l:f"{min(x['gap'] for x in l):.1f} ({len(l)})" if l else '-'
                worst=max(r,key=lambda x:x['under'])
                print(f"{W}x{H} {inp:4} read {read}: {len(r)} fights, smallest one hand {f(one)}, two hands {f(two)}, under {need}px: {len(low)} {[x['id'] for x in low][:4]}, head under message {worst['under']}px ({worst['id']}), cut off {max(x['cut'] for x in r)}",flush=True)
    b.close()
