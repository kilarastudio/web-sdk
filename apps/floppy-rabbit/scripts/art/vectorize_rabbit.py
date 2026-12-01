"""Turns the generated fuzzy lop poses (GPT Image 2.6, transparent PNGs) into the game's rabbit
SVGs. The poses were generated on 2026-12-01 after the user's reference photo, because the
code-drawn rabbit did not read as a cute fuzzy lop; their sources and prompts are in
output/floppy-rabbit/svg-game/rabbit (stake-engine workspace, gitignored).

Each pose is cropped to the rabbit, padded to its cell span (1x1, 2x1, 3x1) standing on the
bottom edge, vectorised with vtracer and written with the viewBox the game expects.
Usage: uv run --no-project --with vtracer --with pillow python scripts/art/vectorize_rabbit.py SRC_DIR
"""
import os, re, sys, tempfile
from PIL import Image
import vtracer

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'static', 'assets', 'svg', 'rabbit')
POSES = [('land', 'sit', 1), ('flop', 'flop', 2), ('bigflop', 'bigflop', 3)]
H = 400  # working height in pixels for the tracer

for name, src, span in POSES:
    for suffix, tag in (('', '-1'), ('-asleep', '-asleep-1')):
        im = Image.open(os.path.join(SRC, f'{src}{tag}.png')).convert('RGBA')
        a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
        im = im.crop(a.getbbox())
        tw, th = H * span, H
        margin = 0.04
        k = min(tw * (1 - 2 * margin) / im.width, th * (1 - margin) / im.height)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        canvas = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
        canvas.alpha_composite(im, ((tw - im.width) // 2, th - im.height - round(th * 0.015)))
        # flatten soft alpha so the tracer sees clean edges
        r, g, b, al = canvas.split()
        canvas = Image.merge('RGBA', (r, g, b, al.point(lambda v: 255 if v > 110 else 0)))
        with tempfile.TemporaryDirectory() as tmp:
            src_png, out_svg = os.path.join(tmp, 'in.png'), os.path.join(tmp, 'out.svg')
            canvas.save(src_png)
            cfg = vtracer.Config(hierarchical='stacked', mode='spline', filter_speckle=6, color_precision=6,
                                 layer_difference=18, corner_threshold=60, length_threshold=4.0, max_iterations=10,
                                 splice_threshold=45, path_precision=2)
            vtracer.convert_file(src_png, out_svg, cfg)
            body = open(out_svg).read()
        body = re.sub(r'<\?xml[^>]*>|<!--.*?-->', '', body, flags=re.S)
        inner = re.sub(r'^\s*<svg[^>]*>|</svg>\s*$', '', body.strip(), flags=re.S)
        vw = 200 * span
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw} 200"><g transform="scale({200 / H})">{inner}</g></svg>\n'
        open(os.path.join(OUT, f'{name}{suffix}.svg'), 'w').write(svg)
        print(f'{name}{suffix}.svg', f'{len(svg) / 1024:.0f} KB')
