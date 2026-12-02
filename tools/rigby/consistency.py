"""Consistency check across poses: is every pose the same character as the master pose?
Reads a folder of layers (layers.json + one .rgba per layer) and compares each pose's set of layers to the master set:
  colour  - every colour that fills >= 3% of a part group (body, head, ears) must exist in the master's same group (dE <= BAR_DE),
            and every master colour >= 3% must still exist in the pose
  ears    - front ear length, slenderness (length / width) and area against the master
  head    - head area against the master, and outline overlap after the best turn (face shape)
  body    - body size, and how busy its texture is (length of light/shade edges per area), so one pose is not smoother or larger
  sharp   - the head must be as crisp as the master's (a turned copy must not go soft)
  line    - outline colour and thickness
Prints one line per check, writes a sheet, exits 1 if any check fails.
Usage: uv run --with numpy --with scipy --with pillow python consistency.py LAYERS_DIR CONFIG.json [SHEET.png]
CONFIG.json: {"master": "sit", "sets": {"sit": {"body": ["body"], "head": ["head"], "ears": ["ear_front", "ear_back"], "ear": "ear_front"}, "flop": {...}}}
Characters without ears: name any thin part (a tail, a horn) as "ears" / "ear"; the check is about its length and slenderness."""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

BAR_DE, BAR_SHARE = 5.0, 0.03          # colour distance (Lab), smallest share of a group that counts as "a colour of this part"
BAR_SIZE, BAR_SLENDER = 0.10, 0.12     # allowed relative change in ear length / head area, and in ear slenderness
BAR_BODY, BAR_WOOL, BAR_SHARP = 0.25, 0.35, 0.85   # body area, wool business, head crispness (share of the master's)
BAR_HEAD_IOU, BAR_LINE = 0.90, 0.20    # head outline overlap after the best turn, allowed relative change in line thickness
L3 = sys.argv[1].rstrip('/') + '/'; CFG = json.load(open(sys.argv[2])); SHEET = sys.argv[3] if len(sys.argv) > 3 else 'consistency-sheet.png'
META = {l['name']: l for l in json.load(open(L3 + 'layers.json'))['layers']}; SETS = CFG['sets']; MASTER = CFG['master']
def layer(name):
    m = META[name]; return np.frombuffer(open(L3 + name + '.rgba', 'rb').read(), np.uint8).reshape(m['height'], m['width'], 4)

def lab(rgb):
    c = rgb.astype(np.float64) / 255; c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    xyz = c @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]]) / np.array([0.9505, 1, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def pixels(names):   # solid pixels away from edges (edge pixels are blends of two colours, not colours of their own)
    out = []
    for n in names:
        a = layer(n); solid = ndi.binary_erosion(a[..., 3] > 250, iterations=2)
        g = a[..., :3].astype(np.float32); flat = ndi.maximum_filter(g, (5, 5, 1)) - ndi.minimum_filter(g, (5, 5, 1))
        out.append(a[..., :3][solid & (flat.max(2) < 14)])
    return np.concatenate(out)
def palette(names):  # the flat colours of a part group, with their share: [(rgb, lab, share)], largest first
    p = pixels(names); q = (p // 6).astype(np.int32); key = q[:, 0] * 10000 + q[:, 1] * 100 + q[:, 2]
    u, inv, cnt = np.unique(key, return_inverse=True, return_counts=True)
    cent = np.stack([np.bincount(inv, p[:, i], len(u)) / cnt for i in range(3)], 1); cl = lab(cent); order = np.argsort(-cnt)
    groups = []      # merge bins closer than dE 5 into the bigger one
    for i in order:
        for g in groups:
            if np.linalg.norm(cl[i] - g['lab']) < 5: g['n'] += cnt[i]; break
        else: groups.append(dict(rgb=cent[i], lab=cl[i], n=cnt[i]))
    return [(g['rgb'], g['lab'], g['n'] / len(p)) for g in sorted(groups, key=lambda g: -g['n'])]
def ear_shape(name):
    m = layer(name)[..., 3] > 127; ys, xs = np.nonzero(m); pts = np.stack([xs, ys], 1) - [xs.mean(), ys.mean()]
    w, v = np.linalg.eigh(np.cov(pts.T)); along = pts @ v[:, 1]; across = pts @ v[:, 0]
    return dict(length=np.ptp(along), slender=np.ptp(along) / np.ptp(across), area=m.sum())
def head_fit(name, ref):   # best overlap of this head's outline with the master's, over turn and small size change
    def norm(n):
        m = Image.fromarray(((layer(n)[..., 3] > 127) * 255).astype('uint8')); return m
    a, b = norm(ref), norm(name); A = np.asarray(a) > 0; s0 = (A.sum() / (np.asarray(b) > 0).sum()) ** 0.5; S = 420
    def centred(im):
        m = np.asarray(im) > 0; ys, xs = np.nonzero(m); out = np.zeros((S, S), bool)
        ox, oy = S // 2 - int(xs.mean()), S // 2 - int(ys.mean()); yy, xx = ys + oy, xs + ox; k = (yy >= 0) & (yy < S) & (xx >= 0) & (xx < S); out[yy[k], xx[k]] = True; return out
    ca = centred(a); best = (0, 0, 0, None)
    for deg in range(-90, 91, 3):
        for s in (0.94, 1.0, 1.06):
            r = b.resize((round(b.width * s0 * s), round(b.height * s0 * s))).rotate(deg, expand=True); cb = centred(r)
            iou = (ca & cb).sum() / (ca | cb).sum()
            if iou > best[0]: best = (iou, deg, s0 * s, cb)
    return best, ca
def line(names):   # outline: the darkest flat colour, and its usual thickness
    cols, widths = [], []
    for n in names:
        a = layer(n); dark = (a[..., 3] > 200) & (a[..., :3].astype(int).sum(2) < 240)
        if dark.sum() < 50: continue
        cols.append(a[..., :3][ndi.binary_erosion(dark)]); d = ndi.distance_transform_edt(dark); ridge = d[(d == ndi.maximum_filter(d, 3)) & dark]; widths.append(ridge * 2)
    return lab(np.median(np.concatenate(cols), 0)), np.median(np.concatenate(widths))

def wool(name):   # light/shade edge length inside the body per unit of area: dense tufts score high, smooth painting low
    a = layer(name); op = ndi.binary_erosion(a[..., 3] > 250, iterations=6); l = a[..., :3].astype(np.float32).mean(2); light = l > (np.percentile(l[op], 95) + np.percentile(l[op], 8)) / 2
    edge = (light != np.roll(light, 1, 0)) | (light != np.roll(light, 1, 1)); return (edge & op & (l > 110)).sum() / op.sum() ** 0.5, (a[..., 3] > 127).sum()
def crisp(name):
    a = layer(name); l = a[..., :3].astype(np.float32).mean(2); g = np.hypot(ndi.sobel(l, 0), ndi.sobel(l, 1)); return np.percentile(g[ndi.binary_erosion(a[..., 3] > 250, iterations=3)], 97)
res = {k: dict(pal={g: palette(v[g]) for g in ('body', 'head', 'ears')}, ear=ear_shape(v['ear']), head_area=(layer(v['head'][0])[..., 3] > 127).sum(),
               line=line(v['body'] + v['head']), wool=wool(v['body'][0]), crisp=crisp(v['head'][0])) for k, v in SETS.items()}
M = res[MASTER]; ok = True; fits = {}
def say(pose, what, text, good):
    global ok; ok &= good; print(f'{pose:8s} {what:22s} {text:58s} {"PASS" if good else "FAIL"}')
print(f'master = {MASTER}; bars: colour dE <= {BAR_DE}, size +-{BAR_SIZE:.0%}, ear slenderness +-{BAR_SLENDER:.0%}, head overlap >= {BAR_HEAD_IOU}, line +-{BAR_LINE:.0%}')
for pose, r in res.items():
    if pose == MASTER: continue
    for g in ('body', 'head', 'ears'):
        mp = [c for c in M['pal'][g] if c[2] >= BAR_SHARE / 2]; pp = [c for c in r['pal'][g] if c[2] >= BAR_SHARE / 2]
        for rgb, l, share in [c for c in r['pal'][g] if c[2] >= BAR_SHARE]:
            d = min(np.linalg.norm(l - c[1]) for c in mp)
            say(pose, f'colour {g}', f'#{int(rgb[0]):02x}{int(rgb[1]):02x}{int(rgb[2]):02x} ({share:.0%} of part): nearest master colour dE {d:.1f}', d <= BAR_DE)
        for rgb, l, share in [c for c in M['pal'][g] if c[2] >= BAR_SHARE]:
            d = min(np.linalg.norm(l - c[1]) for c in pp)
            if d > BAR_DE: say(pose, f'colour {g}', f'master colour #{int(rgb[0]):02x}{int(rgb[1]):02x}{int(rgb[2]):02x} ({share:.0%}) is missing, nearest dE {d:.1f}', False)
    e, me = r['ear'], M['ear']
    say(pose, 'ear length', f'{e["length"]:.0f} px vs {me["length"]:.0f} ({e["length"] / me["length"] - 1:+.0%})', abs(e['length'] / me['length'] - 1) <= BAR_SIZE)
    say(pose, 'ear slenderness', f'{e["slender"]:.2f} vs {me["slender"]:.2f} ({e["slender"] / me["slender"] - 1:+.0%})', abs(e['slender'] / me['slender'] - 1) <= BAR_SLENDER)
    say(pose, 'head size', f'{r["head_area"]} px2 vs {M["head_area"]} ({r["head_area"] / M["head_area"] - 1:+.0%})', abs(r['head_area'] / M['head_area'] - 1) <= 2 * BAR_SIZE)
    (iou, deg, s, cb), ca = head_fit(SETS[pose]['head'][0], SETS[MASTER]['head'][0]); fits[pose] = (ca, cb, iou, deg)
    say(pose, 'head shape', f'outline overlap {iou:.3f} after turning {deg} deg', iou >= BAR_HEAD_IOU)
    (wd, ba), (mw, ma) = r['wool'], M['wool']
    say(pose, 'body size', f'{ba} px2 vs {ma} ({ba / ma - 1:+.0%})', abs(ba / ma - 1) <= BAR_BODY)
    say(pose, 'texture business', f'{wd:.1f} vs {mw:.1f} ({wd / mw - 1:+.0%})', abs(wd / mw - 1) <= BAR_WOOL)
    say(pose, 'head crispness', f'{r["crisp"]:.0f} vs {M["crisp"]:.0f} ({r["crisp"] / M["crisp"]:.0%} of master)', r['crisp'] / M['crisp'] >= BAR_SHARP)
    dl = np.linalg.norm(r['line'][0] - M['line'][0]); say(pose, 'line colour', f'dE {dl:.1f}', dl <= BAR_DE)
    say(pose, 'line thickness', f'{r["line"][1]:.1f} px vs {M["line"][1]:.1f} ({r["line"][1] / M["line"][1] - 1:+.0%})', abs(r['line'][1] / M['line'][1] - 1) <= BAR_LINE)

# sheet: palettes per part and pose, then head outlines over the master's (grey = both, red = pose only, blue = master only)
Wd, Hd = max(1180, 24 + 440 * (len(SETS) - 1)), 34 + 3 * (34 * len(SETS) + 8) + 460; sheet = Image.new('RGB', (Wd, Hd), (250, 250, 248)); d = ImageDraw.Draw(sheet); y = 12
d.text((12, y), 'colours of each part (width = share); a pose row must repeat the master row', fill=(0, 0, 0)); y += 22
for g in ('body', 'head', 'ears'):
    for pose in SETS:
        d.text((12, y + 10), f'{g} {pose}', fill=(0, 0, 0)); x = 110
        for rgb, _, share in [c for c in res[pose]['pal'][g] if c[2] >= BAR_SHARE / 2]:
            w = max(6, round(share * 300)); d.rectangle((x, y, x + w, y + 30), fill=tuple(int(v) for v in rgb)); x += w + 2
        y += 34
    y += 8
x = 12
for pose, (ca, cb, iou, deg) in fits.items():
    v = np.full((420, 420, 3), 250, 'uint8'); v[ca & cb] = (200, 200, 200); v[cb & ~ca] = (230, 60, 50); v[ca & ~cb] = (50, 100, 230)
    sheet.paste(Image.fromarray(v), (x, y + 18)); d.text((x, y), f'head {pose} over master: overlap {iou:.3f}, turned {deg} deg', fill=(0, 0, 0)); x += 440
sheet.save(SHEET); print('ALL PASS' if ok else 'FAIL: this pose set is not one consistent character'); sys.exit(0 if ok else 1)
