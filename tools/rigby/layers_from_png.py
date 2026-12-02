"""Turns drawings into the layer folder the build reads: one PNG per part, every PNG the size of the whole canvas
with its part where it belongs. Each part is trimmed to its own box; layers.json records where it sits.
Usage: uv run --with pillow python layers_from_png.py OUT_DIR back.png ... front.png      (draw order, back to front)
The layer's name is the file's name. Pivots (joints, ground points) can be added by hand under "pivots" in layers.json."""
import json, os, sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]; os.makedirs(out, exist_ok=True); meta = []; size = None
for f in files:
    im = Image.open(f).convert('RGBA'); size = size or im.size
    if im.size != size: sys.exit(f'{f}: {im.size}, but the canvas is {size}')
    box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if not box: sys.exit(f'{f}: empty')
    part = im.crop(box); name = os.path.splitext(os.path.basename(f))[0]
    open(f'{out}/{name}.rgba', 'wb').write(part.tobytes()); meta.append(dict(name=name, left=box[0], top=box[1], width=part.width, height=part.height))
keep = {}
if os.path.exists(f'{out}/layers.json'): keep = json.load(open(f'{out}/layers.json')).get('pivots', {})
json.dump(dict(width=size[0], height=size[1], pivots=keep, layers=meta), open(f'{out}/layers.json', 'w'), indent=1); print(len(meta), 'layers', size)
