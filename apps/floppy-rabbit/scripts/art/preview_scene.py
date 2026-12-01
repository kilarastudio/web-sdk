"""Lays the SVG art out as the game screens (background layers, a sample 5x4 board, and the real
HUD captured from Pratala when available), to check the art together before and while the game
code uses it. Usage: uv run --no-project --with playwright python scripts/art/preview_scene.py OUT_DIR"""
import json, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', '..', '..', 'tools', 'play'))
os.environ.setdefault('KILARA_CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
from playwright.sync_api import sync_playwright
from browser import launch
ART = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'static', 'assets', 'svg'))
HUD = '/Users/mizu/Workspaces/kilara/stake-engine/output/floppy-rabbit/bg-concept/hud'
L = json.load(open(f'{ART}/bg/layout.json'))
CELLS = {'base': ('#f5fbef', '#e7f4dd', '#fffbe0', '#ffe08a', 'rgba(31,42,68,0.45)'), 'flop': ('#f7e6bf', '#f1dcaa', '#fff3d6', '#cfe0ea', 'rgba(58,36,24,0.55)')}
BOARD = [['H1', 'L2', 'H3', 'L1', 'S'], ['L4', 'H2', 'L1', 'H4', 'L3'], ['H3', 'L3', 'W', 'W', 'L2'], ['L1', 'H4', 'L2', 'H1', 'L4']]
BOARD_FT = [['L3', 'W', 'W', 'H2', 'L1'], ['H1', 'L2', 'H4', 'L4', 'S'], ['L1', 'H3', 'W', 'W', 'W'], ['H2', 'L4', 'L1', 'H3', 'L2']]


def page(mode, fmt, vw, vh, spin=3, total=10):
    g = L[fmt]; bw, bh = g['size']
    s = max(vw / bw, vh / bh)                      # cover, anchored right and bottom
    ox, oy = vw - bw * s, vh - bh * s
    P = lambda x, y: (ox + x * s, oy + y * s)
    def sprite(name, x, y, w):
        cx, cy = P(x, y); ww = w * s
        return f'<img src="file://{ART}/bg/{mode}/{name}.svg" style="position:absolute;left:{cx - ww / 2}px;top:{cy - ww / 2}px;width:{ww}px">'
    layers = [f'<img src="file://{ART}/bg/{mode}/{fmt}/sky.svg" class="full">']
    if mode == 'flop':
        a = L['dusk']['maxAlpha'] * spin / total
        layers.append(f'<div class="full" style="background:{L["dusk"]["tint"]};opacity:{a:.2f}"></div>')
        m0, m1 = g['moon']['flop']['start'], g['moon']['flop']['end']
        t = spin / total
        layers.append(sprite('moon', m0[0] + (m1[0] - m0[0]) * t, m0[1] + (m1[1] - m0[1]) * t, m0[2]))
        layers.append(sprite('sun', *g['sun']['flop']))
    for name, x, y, w in g['clouds']:
        layers.append(sprite(name, x, y, w))
    layers.append(f'<img src="file://{ART}/bg/{mode}/{fmt}/land.svg" class="full">')
    layers.append(f'<img src="file://{ART}/bg/{mode}/{fmt}/hammock.svg" class="full">')
    bgw, bgh = bw * s, bh * s
    for i in (0, 1, 2):
        layers[i] = layers[i].replace('class="full"', f'style="position:absolute;left:{ox}px;top:{oy}px;width:{bgw}px;height:{bgh}px"') if 'class="full"' in layers[i] and 'img' in layers[i] else layers[i]
    layers = [x.replace('class="full"', f'style="position:absolute;left:{ox}px;top:{oy}px;width:{bgw}px;height:{bgh}px"') if 'img' in x and 'class="full"' in x else x.replace('class="full" style="', f'style="position:absolute;left:{ox}px;top:{oy}px;width:{bgw}px;height:{bgh}px;') for x in layers]
    # board
    if fmt == 'wide':
        cell, gap, pad = 128, 6, 10; bwid = 5 * cell + 4 * gap + 2 * pad; bx, by = (vw - bwid) / 2, 40
    else:
        cell, gap, pad = 68, 4, 8; bwid = 5 * cell + 4 * gap + 2 * pad; bx, by = (vw - bwid) / 2, vh * 0.25
    c1, c2, csc, cw, panel = CELLS[mode]
    bd = BOARD if mode == 'base' else BOARD_FT
    bhh = 4 * cell + 3 * gap + 2 * pad
    h = [f'<div style="position:absolute;left:{bx}px;top:{by}px;width:{bwid}px;height:{bhh}px;background:{panel}"></div>']
    for r in range(4):
        for c in range(5):
            x, y = bx + pad + c * (cell + gap), by + pad + r * (cell + gap); k = bd[r][c]
            bg = cw if k == 'W' else csc if k == 'S' else (c1 if (r + c) % 2 == 0 else c2)
            img = '' if k == 'W' else f'<img src="file://{ART}/symbols/{k}.svg" style="position:absolute;inset:3%;width:94%;height:94%">'
            h.append(f'<div style="position:absolute;left:{x}px;top:{y}px;width:{cell}px;height:{cell}px;background:{bg}">{img}</div>')
    rabbits = [(2, 2, 2, 'flop')] if mode == 'base' else [(0, 1, 2, 'flop-asleep'), (2, 2, 3, 'bigflop-asleep')]
    for r, c, n, pose in rabbits:
        x, y = bx + pad + c * (cell + gap), by + pad + r * (cell + gap)
        h.append(f'<img src="file://{ART}/rabbit/{pose}.svg" style="position:absolute;left:{x}px;top:{y}px;width:{n * cell + (n - 1) * gap}px;height:{cell}px">')
    hud = f'{HUD}/hud-{"desk" if fmt == "wide" else "phone"}-{"base" if mode == "base" else "fs"}.png'
    hud_img = f'<img src="file://{hud}" style="position:absolute;left:0;top:0;width:{vw}px;height:{vh}px">' if os.path.exists(hud) else ''
    return f'<!doctype html><html><body style="margin:0"><div style="position:relative;width:{vw}px;height:{vh}px;overflow:hidden">{"".join(layers)}{"".join(h)}{hud_img}</div></body></html>'


out = sys.argv[1]; os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = launch(p)
    for mode in ('base', 'flop'):
        for fmt, (vw, vh) in (('wide', (1280, 720)), ('tall', (390, 844))):
            tmp = os.path.join(out, '_scene.html'); open(tmp, 'w').write(page(mode, fmt, vw, vh))
            ctx = b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2); pg = ctx.new_page()
            pg.goto('file://' + tmp); time.sleep(0.8); pg.screenshot(path=os.path.join(out, f'scene-{mode}-{fmt}.png')); ctx.close()
            print('wrote', f'scene-{mode}-{fmt}.png')
    b.close()
