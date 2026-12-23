"""The eight App Store pictures of docs/store/listing.md, taken from the running game (store copy, made-up bard "Mia").
   python3 -m http.server 8125   (in the game's folder, or in www/)
   python3 tools/check/shots.py OUT_DIR [ipad|iphone|all] [port] [numbers, for example 1,3]
   Writes OUT_DIR/raw/ (the plain screen) and OUT_DIR/ (with its caption), at the sizes Apple asks for.
   Needs: pip install playwright, and Chrome."""
import os, sys, base64, pathlib
from playwright.sync_api import sync_playwright

OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'shots'); WHAT = sys.argv[2] if len(sys.argv) > 2 else 'all'
PORT = sys.argv[3] if len(sys.argv) > 3 else '8125'; ONLY = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else list(range(1, 9))
ROOT = pathlib.Path(__file__).resolve().parents[2]
DEVICES = {'ipad': (1366, 1024, 2), 'iphone': (874, 402, 3)}   # width, height, pixels per point
SHOTS = [None, ('battle', 'Your real piano casts the spells'), ('hit', 'It listens as you play'), ('hands', 'One hand, then the other, then both'),
  ('map', 'Eight lands, each with its own music'), ('progress', 'See what to practice next'), ('level', 'Starts where you are'),
  ('song', 'Win back the song and play it with the band'), ('practice', 'Choose the hand, the level and the speed')]

SETUP = """() => {
  const p = Profiles.add('Mia', 'girl', 'reader'); Store.load(p.id); const d = Store.d;
  Object.assign(d, { seenIntro: true, level: 14, xp: 60, input: 'keys', keys: 'auto', names: false, read: 2, seen: { fight: true, song: true, wait: true }, song: null });
  const R = (a, b) => a + Math.random() * (b - a); let r = 7; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  WORLDS.forEach((w, k) => { const x = Store.wd(w.id); d.chapters[w.id] = { intro: true, start: true, mid: true, open: true, free: true, end: true };
    w.nodes.forEach((n, i) => { if (k < 3 || k === 3 && i < 5) { x.beaten[n.id] = true; x.stars[n.id] = [3, 3, 2, 3, 2][(i + k) % 5]; } }); });
  Object.keys(MAGIC).forEach(m => { d.learned[m] = true; });
  for (let k = 0; k < 70; k++) { const hand = 'RRLA'[k % 4], ph = Composer.compose({ level: k < 30 ? 1 : 2, hand, key: k % 3 ? 'C' : 'G', bars: k % 3 ? 2 : 1, meter: k % 5 ? 4 : 3, density: .4, style: 'classical' });
    const evs = ph.events.map(e => { const weak = e.midis.includes(65) || e.midis.includes(50), ok = Math.random() < (weak ? .55 : .93); return { midis: e.midis, refs: e.refs, grade: ok ? 'perfect' : 'miss', dt: R(-60, 80), got: ok ? e.midis.slice() : [] }; });
    evs.forEach(e => Skill.judged(e, e.grade, 'auto')); Skill.phrase({ ph, evs }); }
  for (let i = 0; i < 9; i++) { const n = 90 + (i * 37) % 80; d.days[Daily.key(new Date(Date.now() - 864e5 * i * 1.4))] = [300 + (i * 173) % 900, n, Math.round(n * (.93 - i * .02))]; }
  Scene.seen = () => true; Store.save(); UI.closeOverlay();
}"""
BOT = """() => { window.__hits = 0; window.__bot = setInterval(() => { if (!Play.active || !Play.judge) return; const now = performance.now();
  Play.judge.ev.forEach(e => { if (!e._b && !e.grade && now >= e.t) { e._b = 1; e.midis.forEach(m => Play.input(m, now, 'tap')); window.__hits++; window.__at = now; } }); }, 8); }"""
# everything stops, so that a slow screenshot shows one single moment
HOLD = """() => { window.requestAnimationFrame = () => 0; for (let i = 1; i < 200000; i++) { clearTimeout(i); clearInterval(i); }
  const s = document.createElement('style'); s.textContent = '*{animation-play-state:paused!important;transition:none!important}'; document.head.append(s); if (Snd.ctx) Snd.ctx.suspend(); }"""


def until(pg, js, secs=60):
    pg.wait_for_function(js, timeout=secs * 1000, polling=15)


def fight(pg, land, i, reach):
    pg.evaluate("""([l, i]) => { Rules.enemyHp = () => 900; Rules.heroHp = () => 130; UI.closeOverlay(); Battle.start(l, i); }""", [land, i])
    pg.wait_for_timeout(500); pg.evaluate(BOT); until(pg, reach, 90)


def battle(pg): fight(pg, 'bamboo', 5, "window.__hits >= 9 && Play.judge && Play.judge.ev.some(e => e.grade) && Play.judge.ev.some(e => !e.grade) && performance.now() - __at > 60")
def hit(pg): fight(pg, 'meadow', 4, "window.__hits >= 6 && performance.now() - __at > 90 && performance.now() - __at < 200")
def hands(pg): pg.evaluate("Store.d.read = 1"); fight(pg, 'frost', 4, "window.__hits >= 6 && Play.judge && Play.judge.ev.filter(e => e.grade).length >= 2 && performance.now() - __at > 60")
def land_map(pg): pg.evaluate("Store.d.at = { w: 'coast', n: 5 }; MapScreen.open('coast')"); pg.wait_for_timeout(1800)
def progress(pg): pg.evaluate("Report.open()"); pg.wait_for_timeout(1500)


def level(pg):
    pg.evaluate("""() => { Check.open({}); Check.got = [['R', 2, .9], ['R', 3, .92], ['R', 4, .6], ['R', 4, .55], ['R', 3, .9], ['L', 3, .7], ['L', 3, .75], ['B', 3, .6]].map(([hand, level, acc]) => ({ hand, level, acc })); Check.level = 3; }""")
    pg.wait_for_timeout(900); pg.evaluate("() => { $$('#ckPath i').forEach(i => { i.className = 'on'; }); Check.result(); }"); pg.wait_for_timeout(1600)


def song(pg):
    pg.evaluate("() => { UI.closeOverlay(); Store.d.read = 2; Songbook.perform('coast'); }"); pg.wait_for_timeout(1500); pg.click('#coGo')
    pg.evaluate(BOT); until(pg, "window.__hits >= 14 && performance.now() - __at > 60", 90)


def practice(pg):
    pg.evaluate("Practice.open(); Practice.readDesk()"); pg.wait_for_timeout(800); pg.locator('button:visible', has_text='Play').last.click()
    pg.evaluate(BOT); until(pg, "window.__hits >= 4 && performance.now() - __at > 60", 60)
    pg.locator('button:visible', has_text='Stop').first.click(); pg.wait_for_timeout(700)   # the desk comes back, the music stays


def b64(p): return base64.b64encode(p.read_bytes()).decode()


def framed(b, raw, out, W, H, text):
    """the screenshot on a soft, dark copy of itself, under its caption"""
    wide = W / H > 1.6; k = .8 if wide else .835; w, h = round(W * k), round(H * k); top = H - h - round(H * (.05 if wide else .042))
    font = b64(ROOT / 'assets/fonts/jersey-15-latin-400-normal.woff2'); shot = f'data:image/png;base64,{b64(raw)}'
    pg = b.new_page(viewport={'width': W, 'height': H})
    pg.set_content(f"""<style>@font-face{{font-family:J;src:url(data:font/woff2;base64,{font})}}body{{margin:0;width:{W}px;height:{H}px;overflow:hidden;background:#241a3a;position:relative}}
      .b{{position:absolute;inset:-60px;background:url({shot}) center/cover;filter:blur({round(H * .03)}px) saturate(1.2) brightness(.55)}}
      .v{{position:absolute;inset:0;background:linear-gradient(#1a1230cc,#1a123000 45%)}}
      h1{{position:absolute;left:0;right:0;top:0;height:{top}px;margin:0;display:flex;align-items:center;justify-content:center;font:400 {round(H * (.115 if wide else .072))}px J,sans-serif;color:#fff4d6;letter-spacing:.01em;text-shadow:0 .06em 0 #1a1230}}
      img{{position:absolute;left:{(W - w) // 2}px;top:{top}px;width:{w}px;height:{h}px;border-radius:{round(H * .022)}px;box-shadow:0 0 0 {round(H * .005)}px #f2c14e,0 {round(H * .02)}px {round(H * .05)}px #0009}}</style>
      <div class="b"></div><div class="v"></div><h1>{text}</h1><img src="{shot}">""")
    pg.wait_for_timeout(500); pg.screenshot(path=str(out)); pg.close()


with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    for dev, (W, H, S) in DEVICES.items():
        if WHAT not in ('all', dev): continue
        (OUT / 'raw').mkdir(parents=True, exist_ok=True)
        for n in ONLY:
            if dev == 'iphone' and n > 5: continue
            name, text = SHOTS[n]; fn = [None, battle, hit, hands, land_map, progress, level, song, practice][n]
            cx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=S, has_touch=True); pg = cx.new_page()
            pg.on('pageerror', lambda e: print('  PAGE', str(e)[:200])); pg.goto(f'http://localhost:{PORT}/index.html?store'); pg.wait_for_timeout(1800)
            pg.mouse.click(W / 2, H * .6); pg.wait_for_timeout(600); pg.evaluate(SETUP)
            fn(pg); pg.evaluate(HOLD); raw = OUT / 'raw' / f'{dev}_{n}_{name}.png'; pg.screenshot(path=str(raw)); cx.close()
            framed(b, raw, OUT / f'{dev}_{n}_{name}.png', W * S, H * S, text); print(dev, n, name)
    b.close()
