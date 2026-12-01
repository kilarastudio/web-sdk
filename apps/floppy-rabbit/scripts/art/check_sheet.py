"""Readability check for the symbol set (studio rule, docs/kilara/style-kilara.md): every symbol on
both modes' cells at phone cell size, plain, grayscale, spin blur, deuteranopia and protanopia.
Usage: uv run --no-project --with playwright python scripts/art/check_sheet.py OUT.png [cell_px]"""
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', '..', '..', 'tools', 'play'))
os.environ.setdefault('KILARA_CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
from playwright.sync_api import sync_playwright
from browser import launch
ART = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'static', 'assets', 'svg'))
out = sys.argv[1]; cell = int(sys.argv[2]) if len(sys.argv) > 2 else 68
syms = ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4', 'S']
cells = {'base': ('#f5fbef', '#e7f4dd', '#fffbe0', 'rgba(31,42,68,0.45)', '#9bd47f'), 'flop': ('#f7e6bf', '#f1dcaa', '#fff3d6', 'rgba(58,36,24,0.55)', '#e7c35b')}
# Machado et al. 2009 matrices, severity 1.0
CVD = {'deut': '0.367 0.861 -0.228 0 0 0.280 0.673 0.047 0 0 -0.012 0.043 0.969 0 0 0 0 0 1 0',
       'prot': '0.152 1.053 -0.205 0 0 0.115 0.786 0.099 0 0 -0.004 -0.048 1.052 0 0 0 0 0 1 0'}
rows = [('plain', ''), ('grayscale', 'grayscale(1)'), ('spin blur', 'url(#blur)'), ('deuteranopia', 'url(#deut)'), ('protanopia', 'url(#prot)')]
html = ['<!doctype html><html><body style="margin:0;background:#1b1d22;font:600 13px system-ui;color:#c3c8d2">',
        '<svg width="0" height="0" style="position:absolute"><filter id="blur"><feGaussianBlur stdDeviation="0 %.1f"/></filter>' % (cell * 0.09),
        ''.join(f'<filter id="{k}"><feColorMatrix type="matrix" values="{v}"/></filter>' for k, v in CVD.items()), '</svg>']
for mode, (c1, c2, csc, panel, world) in cells.items():
    html.append(f'<div style="padding:12px 16px 4px">{mode} cells</div>')
    for label, flt in rows:
        html.append(f'<div style="display:flex;align-items:center;gap:12px;padding:4px 16px"><div style="width:110px">{label}</div>'
                    f'<div style="display:flex;gap:4px;padding:6px;background:{panel};filter:{flt or "none"}">')
        for i, s in enumerate(syms):
            bg = csc if s == 'S' else (c1 if i % 2 == 0 else c2)
            html.append(f'<div style="width:{cell}px;height:{cell}px;background:{bg};position:relative"><img src="file://{ART}/symbols/{s}.svg" style="position:absolute;inset:3%;width:94%;height:94%"></div>')
        html.append('</div></div>')
html.append(f'<div style="padding:12px 16px">large</div><div style="display:flex;gap:8px;padding:0 16px 16px">')
for i, s in enumerate(syms):
    html.append(f'<div style="width:200px;height:200px;background:{cells["base"][0] if i % 2 == 0 else cells["base"][1]}"><img src="file://{ART}/symbols/{s}.svg" style="width:200px;height:200px"></div>')
html.append('</div><div style="display:flex;gap:8px;padding:0 16px 16px;align-items:flex-end">')
for r, w in (('land', 1), ('flop', 2), ('bigflop', 3), ('flop-asleep', 2), ('land-asleep', 1)):
    html.append(f'<div style="height:{cell * 2}px;width:{cell * 2 * w}px;background:#ffe08a"><img src="file://{ART}/rabbit/{r}.svg" style="width:100%;height:100%"></div>')
html.append('</div></body></html>')
tmp = os.path.join(os.path.dirname(out), '_sheet.html'); open(tmp, 'w').write(''.join(html))
with sync_playwright() as p:
    b = launch(p); pg = b.new_page(viewport={'width': 1100, 'height': 400}, device_scale_factor=2)
    pg.goto('file://' + tmp); time.sleep(0.8); pg.screenshot(path=out, full_page=True); b.close()
print('wrote', out)
