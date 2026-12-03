"""Contact sheets of a character's animations, to read motion frame by frame: steps the viewer's character at a fixed
time step and lays the frames out in a grid. Serves the viewer itself; needs the character built with build.py --view.

    uv run --no-project --with playwright --with pillow python tools/rigby/frames.py NAME OUT_DIR [anim:step:count[:start[:cols]] ...]

No jobs: every animation, 16 frames each across its first 1.6 s. FIT=0.6 draws the character smaller in its cell, so motion that leaves the cell shows. Set KILARA_CHROME if Playwright has no browser of its own.
What it cannot tell: whether motion feels right. It shows poses, gaps and parts that come loose."""
import functools, http.server, io, os, sys, threading
KIT = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(os.path.dirname(KIT), 'play'))
import browser
from playwright.sync_api import sync_playwright
from PIL import Image
name, out = sys.argv[1], sys.argv[2]; jobs = [a.split(':') for a in sys.argv[3:]]; os.makedirs(out, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(KIT, 'viewer')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = browser.launch(p); ctx = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=3, is_mobile=True)
    page = ctx.new_page(); errs = []; page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(f'http://127.0.0.1:{srv.server_address[1]}/?c={name}' + (f'&fit={os.environ["FIT"]}' if os.environ.get('FIT') else '')); page.wait_for_function('window.__viewer'); page.wait_for_timeout(600)
    jobs = jobs or [[a, '0.1', '16'] for a in page.evaluate('window.__viewer.names')]
    for job in jobs:
        anim, step, count = job[:3]; start = float(job[3]) if len(job) > 3 else 0; cols_ = int(job[4]) if len(job) > 4 else 8
        page.evaluate(f"window.__viewer.hold('{anim}', {start})"); clip = page.evaluate('window.__viewer.cell(0)'); ims = []
        for i in range(int(count)):
            page.wait_for_timeout(40); ims.append(Image.open(io.BytesIO(page.screenshot(clip=clip))))
            page.evaluate(f'window.__viewer.step({step})')
        w, h = ims[0].size; cols = min(len(ims), cols_); rows = (len(ims) + cols - 1) // cols; S = Image.new('RGB', (w * cols, h * rows))
        for i, im in enumerate(ims): S.paste(im, ((i % cols) * w, (i // cols) * h))
        S.thumbnail((1900, 1900)); f = os.path.join(out, f'{name}_{anim}{"_from%g" % start if start else ""}.png'); S.save(f); print(f, S.size)
    print('page errors:', errs); b.close()
