"""python3 tools/check/www_start.py [www] : starts the store copy in Chrome. Fails on a missing file or a console error.
Skips itself (exit 0) when Playwright or Chrome is not installed. CHROME=/path/to/chrome picks another browser."""
import functools, http.server, os, sys, threading

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('Start test skipped: Playwright is not installed.')
    sys.exit(0)

CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
if not os.path.exists(CHROME):
    print('Start test skipped: Chrome is not here.')
    sys.exit(0)

www = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'www'))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=www))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = 'http://127.0.0.1:%d/' % server.server_address[1]
bad = []

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
    page = browser.new_page(viewport={'width': 1180, 'height': 820})
    unasked = base + 'favicon.ico'   # Chrome asks for this by itself; the app never does
    page.on('console', lambda m: m.type in ('error', 'warning') and m.location.get('url') != unasked and bad.append('console %s: %s %s' % (m.type, m.text, m.location.get('url', ''))))
    page.on('pageerror', lambda e: bad.append('script error: %s' % e))
    page.on('requestfailed', lambda r: bad.append('request failed: %s' % r.url))
    page.on('response', lambda r: r.status >= 400 and r.url != unasked and bad.append('%d: %s' % (r.status, r.url)))
    page.on('request', lambda r: r.url.startswith('http') and not r.url.startswith(base) and bad.append('goes outside: %s' % r.url))

    page.goto(base + 'index.html', wait_until='networkidle')
    page.wait_for_function('typeof Assets !== "undefined" && Assets.ready', timeout=20000)
    if page.evaluate('Profiles.list().length'):
        bad.append('a new player already finds a bard')
    if not page.evaluate('document.querySelector("#app").innerText.trim().length'):
        bad.append('the first screen is empty')
    shot = os.environ.get('SHOT')
    if shot:
        page.wait_for_timeout(1500)
        page.screenshot(path=shot)
    # every painted place and every instrument, so a broken picture or sound shows up here
    page.evaluate('Object.keys(SCENE_ART).forEach(id => Assets.scene(id))')
    page.evaluate('Orch.need(Object.keys(ORCHESTRA))')
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(1000)
    broken = page.evaluate('Object.keys(Orch.failed)')
    if broken:
        bad.append('sounds that did not load: %s' % ', '.join(broken))
    for other in ('privacy.html', 'credits.html'):
        page.goto(base + other, wait_until='networkidle')
    browser.close()

server.shutdown()
if bad:
    print('\n'.join(bad))
    sys.exit(1)
print('The store copy starts in Chrome with no missing file and no error.')
