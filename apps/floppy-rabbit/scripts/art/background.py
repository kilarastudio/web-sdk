"""Floppy Rabbit background, option 1 "Hammock Kosong" (docs/style.md, Background): one shade tree
with an empty, sagging hammock on the right of the board, open sky on the left. One geometry per
format, two palettes: base (B · Padang, midday) and flop (A · Sore, late afternoon). The world is
kept a step quieter than the symbols (lower saturation, thinner outline).

Layers per mode and format: sky.svg (opaque; the base sun is part of it), land.svg (hills, meadow,
tree, post), hammock.svg (only the hammock). Sprites per mode: sun, moon, cloud-a, cloud-b.
layout.json tells the game where the sprites go.
"""
import json

PAL = {
    'base': dict(ink='#1f2a44', sky='#8fcbea', sky2='#c6e5f2', sun='#fff3c4', cloud='#ffffff', cloud_s='#e2ecf2',
                 far='#a9cf92', mid='#8dbf76', ground='#94c672', ground_s='#7eb15f', tuft='#5f9a48',
                 crown='#579d5c', crown_s='#437f48', trunk='#7c5236', trunk_s='#5f3c26', cloth='#f3e3c3', cloth_s='#d9c49c',
                 rope='#c9a672', post='#9a6a44', post_s='#7b5233', stone='#d8cfbf', stone_s='#b8ad9a', moon='#f6f2e8'),
    'flop': dict(ink='#3a2418', sky='#eda866', sky2='#f4c98f', sun='#ffe6ad', cloud='#f8d5a8', cloud_s='#ecbc8b',
                 far='#b4a85f', mid='#9f9551', ground='#e0bf62', ground_s='#c8a54a', tuft='#a98636',
                 crown='#7b863f', crown_s='#626d31', trunk='#7a4a2c', trunk_s='#5f3820', cloth='#f3dbb2', cloth_s='#d9bb8c',
                 rope='#c39a63', post='#8a5a36', post_s='#6b4428', stone='#c8724a', stone_s='#a65a39', moon='#fff6de'),
}
SW = 5  # world outline, thinner than the symbols'

GEO = {
    # board covers x 23-77% and y 5-82% on desktop; the tree and hammock live in the right strip
    'wide': dict(W=1920, H=1080, band=420, sun=(220, 170, 58), far=630, mid=668, ground=700,
                 trunk=dict(x=1800, w=120, top=300), branch=((1790, 520), (1600, 470)),
                 crown=[(1560, 90, 120), (1700, 40, 140), (1850, 70, 130), (1620, 230, 120), (1780, 220, 140), (1910, 230, 110), (1690, 360, 100), (1850, 370, 110)],
                 post=dict(x=1568, top=650, bottom=860, w=30), hammock=dict(l=(1584, 668), r=(1774, 652), sag=748, belly=792),
                 stone=(1660, 930, 70, 36), tufts=[(120, 820), (300, 930), (90, 1010), (380, 760), (1520, 1010), (1880, 990), (1640, 840)]),
    # board covers the full width from 25% to 60% of the height; the hammock hangs in the band below it
    'tall': dict(W=1080, H=1920, band=640, sun=(300, 220, 52), far=830, mid=868, ground=900,
                 trunk=dict(x=1010, w=150, top=200), branch=((1000, 380), (820, 330)),
                 crown=[(640, 80, 120), (790, 20, 150), (960, 40, 150), (700, 240, 130), (880, 230, 150), (1060, 250, 120), (780, 380, 110), (960, 400, 120)],
                 post=dict(x=258, top=1200, bottom=1440, w=34), hammock=dict(l=(278, 1222), r=(944, 1206), sag=1340, belly=1410),
                 stone=(170, 1520, 80, 40), tufts=[(90, 1250), (560, 1500), (860, 1560), (420, 1220), (120, 1700), (700, 1760)]),
}


def _o(p, w=SW):
    return f'stroke="{p["ink"]}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'


def _svg(W, H, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">{body}</svg>\n'


def _hill(W, H, y, amp, n):
    pts = ' '.join(f'Q {W * (i + 0.5) / n:.0f} {y - amp * (1 if i % 2 == 0 else -0.4):.0f} {W * (i + 1) / n:.0f} {y:.0f}' for i in range(n))
    return f'M -20 {y} {pts} L {W + 20} {y} L {W + 20} {H + 20} L -20 {H + 20} Z'


def sky(mode, f):
    p, g = PAL[mode], GEO[f]
    W, H = g['W'], g['H']
    body = f'<rect width="{W}" height="{H}" fill="{p["sky"]}"/><rect y="{g["band"]}" width="{W}" height="{H - g["band"]}" fill="{p["sky2"]}"/>'
    if mode == 'base':
        x, y, r = g['sun']
        body += f'<circle cx="{x}" cy="{y}" r="{r}" fill="{p["sun"]}" {_o(p)}/>'
    return _svg(W, H, body)


def _tuft(p, x, y, k=1.0):
    blades = f'M {x - 12 * k} {y} Q {x - 14 * k} {y - 18 * k} {x - 24 * k} {y - 30 * k} M {x} {y} Q {x - 2 * k} {y - 22 * k} {x + 2 * k} {y - 40 * k} M {x + 12 * k} {y} Q {x + 14 * k} {y - 16 * k} {x + 24 * k} {y - 26 * k}'
    return (f'<path d="{blades}" fill="none" stroke="{p["ink"]}" stroke-width="{12 * k}" stroke-linecap="round"/>'
            f'<path d="{blades}" fill="none" stroke="{p["tuft"]}" stroke-width="{5 * k}" stroke-linecap="round"/>')


def land(mode, f):
    p, g = PAL[mode], GEO[f]
    W, H = g['W'], g['H']
    b = [f'<path d="{_hill(W, H, g["far"], 56, 3)}" fill="{p["far"]}" {_o(p)}/>',
         f'<path d="{_hill(W, H, g["mid"], 34, 2)}" fill="{p["mid"]}" {_o(p)}/>',
         f'<path d="{_hill(W, H, g["ground"], 14, 1)}" fill="{p["ground"]}" {_o(p)}/>',
         # the tree's shade on the grass, to the right of the trunk (light from the upper left)
         f'<ellipse cx="{g["trunk"]["x"] + 40}" cy="{H - (60 if f == "wide" else 400)}" rx="{220 if f == "wide" else 260}" ry="{40 if f == "wide" else 50}" fill="{p["ground_s"]}"/>']
    b += [_tuft(p, x, y, 1.0 if f == 'wide' else 1.2) for x, y in g['tufts']]
    sx, sy, rx, ry = g['stone']
    b.append(f'<path d="M {sx - rx} {sy} Q {sx - rx} {sy - 2 * ry} {sx} {sy - 2 * ry} Q {sx + rx} {sy - 2 * ry} {sx + rx} {sy} Z" fill="{p["stone"]}" {_o(p)}/>')
    b.append(f'<path d="M {sx + rx * 0.2} {sy} Q {sx + rx * 0.9} {sy - ry * 0.6} {sx + rx * 0.55} {sy - ry * 1.7} Q {sx + rx} {sy - ry * 1.2} {sx + rx} {sy} Z" fill="{p["stone_s"]}"/>')
    # post
    po = g['post']
    b.append(f'<rect x="{po["x"] - po["w"] / 2}" y="{po["top"]}" width="{po["w"]}" height="{po["bottom"] - po["top"]}" fill="{p["post"]}" {_o(p)}/>')
    b.append(f'<rect x="{po["x"] + po["w"] * 0.1}" y="{po["top"] + 4}" width="{po["w"] * 0.4 - 2}" height="{po["bottom"] - po["top"] - 8}" fill="{p["post_s"]}"/>')
    # trunk with a root flare, and the branch the crown sits on
    t = g['trunk']; x, w = t['x'], t['w']
    trunk = f'M {x - w / 2 - 40} {H + 20} Q {x - w / 2} {H - 60} {x - w / 2 + 6} {H * 0.7} Q {x - w / 2 - 10} {t["top"] + 200} {x - w / 2 + 10} {t["top"]} L {x + w / 2 + 30} {t["top"]} L {x + w / 2 + 60} {H + 20} Z'
    b.append(f'<path d="{trunk}" fill="{p["trunk"]}" {_o(p)}/>')
    b.append(f'<path d="M {x + w * 0.15} {H + 20} Q {x + w * 0.1} {H * 0.6} {x + w * 0.2} {t["top"] + 10} L {x + w / 2 + 28} {t["top"] + 10} L {x + w / 2 + 56} {H + 20} Z" fill="{p["trunk_s"]}"/>')
    # crown: big clumps, a shadow clump lower right of each, one outline around the lot
    crown = ''.join(f'<circle cx="{cx}" cy="{cy}" r="{r}"/>' for cx, cy, r in g['crown'])
    shade = ''.join(f'<circle cx="{cx + r * 0.25}" cy="{cy + r * 0.3}" r="{r * 0.82}"/>' for cx, cy, r in g['crown'])
    lit = ''.join(f'<circle cx="{cx - r * 0.12}" cy="{cy - r * 0.15}" r="{r * 0.8}"/>' for cx, cy, r in g['crown'])
    b.append(f'<g fill="{p["ink"]}">' + ''.join(f'<circle cx="{cx}" cy="{cy}" r="{r + SW}"/>' for cx, cy, r in g['crown']) + '</g>')
    b.append(f'<g fill="{p["crown_s"]}">{crown}</g><g fill="{p["crown"]}">{lit}</g>')
    return _svg(W, H, ''.join(b))


def hammock(mode, f):
    p, g = PAL[mode], GEO[f]
    W, H = g['W'], g['H']
    hm, po, t = g['hammock'], g['post'], g['trunk']
    (lx, ly), (rx, ry) = hm['l'], hm['r']
    mx, end_y = (lx + rx) / 2, (ly + ry) / 2
    top_c = 2 * hm['sag'] - end_y        # a quadratic through the ends whose middle sits at `sag`
    bot_c = 2 * hm['belly'] - end_y
    shade_c = 2 * (hm['belly'] - (hm['belly'] - hm['sag']) * 0.45) - end_y
    cloth = f'M {lx} {ly} Q {mx} {top_c} {rx} {ry} Q {mx} {bot_c} {lx} {ly} Z'
    shade = f'M {lx + (rx - lx) * 0.12} {ly + 14} Q {mx} {shade_c} {rx} {ry} Q {mx} {bot_c} {lx + (rx - lx) * 0.12} {ly + 14} Z'
    trunk_x = t['x'] - t['w'] / 2 + 6
    rope = lambda a, b: (f'<path d="M {a[0]} {a[1]} L {b[0]} {b[1]}" stroke="{p["ink"]}" stroke-width="13" stroke-linecap="round"/>'
                         f'<path d="M {a[0]} {a[1]} L {b[0]} {b[1]}" stroke="{p["rope"]}" stroke-width="5" stroke-linecap="round"/>')
    b = [rope((po['x'], po['top'] + 14), (lx, ly)), rope((trunk_x, ry - 18), (rx, ry)),
         f'<rect x="{trunk_x - 8}" y="{ry - 34}" width="{t["w"] * 0.5}" height="14" fill="{p["rope"]}" {_o(p, 4)}/>',
         f'<path d="{cloth}" fill="{p["cloth"]}"/>', f'<path d="{shade}" fill="{p["cloth_s"]}"/>',
         f'<path d="{cloth}" fill="none" {_o(p)}/>',
         f'<rect x="{po["x"] - po["w"] / 2 - 6}" y="{po["top"] + 6}" width="{po["w"] + 12}" height="14" fill="{p["rope"]}" {_o(p, 4)}/>']
    return _svg(W, H, ''.join(b))


def sprite_sun(mode):
    p = PAL[mode]
    return _svg(200, 200, f'<circle cx="100" cy="100" r="92" fill="{p["sun"]}" {_o(p, 6)}/>')


def sprite_moon(mode):
    p = PAL[mode]
    return _svg(200, 200, f'<path d="M92 14 A88 88 0 1 0 186 120 A70 70 0 0 1 92 14 Z" fill="{p["moon"]}" {_o(p, 7)}/>')


def sprite_cloud(mode, k):
    p = PAL[mode]
    d = {'a': 'M40 160 C10 160 10 116 44 112 C40 74 90 62 112 90 C124 50 196 46 210 92 C236 70 290 80 290 118 C330 112 344 160 304 160 Z',
         'b': 'M36 156 C8 154 14 118 46 118 C52 84 100 84 116 104 C134 72 196 76 204 114 C232 104 262 124 252 156 Z'}[k]
    w = 360 if k == 'a' else 290
    return _svg(w, 180, f'<path d="{d}" fill="{p["cloud"]}"/><path d="M40 160 L304 160 C320 150 318 138 300 136 C250 150 120 150 40 146 Z" fill="{p["cloud_s"]}" transform="scale({w / 360} 1)"/><path d="{d}" fill="none" {_o(p, 6)}/>')


LAYOUT = {
    '_note': 'Coordinates are in the background\'s own space (wide 1920x1080, tall 1080x1920); [x, y] is the sprite centre, w its width (height from the sprite\'s aspect). The base sun is drawn into the base sky. The background covers the screen anchored to the right and bottom edges, so on narrow screens the left part is cut first: keep sprites away from the left edge.',
    'wide': {'size': [1920, 1080], 'sun': {'base': None, 'flop': [250, 640, 190]},
             'moon': {'flop': {'start': [330, 330, 80], 'end': [330, 120, 80]}},
             'clouds': [['cloud-a', 230, 400, 300], ['cloud-b', 980, 30, 240]],
             'hammockPivot': [1679, 655], 'sunRetriggerStep': 30},
    'tall': {'size': [1080, 1920], 'sun': {'base': None, 'flop': [300, 450, 130]},
             'moon': {'flop': {'start': [480, 340, 56], 'end': [480, 170, 56]}},
             'clouds': [['cloud-a', 300, 300, 240], ['cloud-b', 520, 470, 200]],
             'hammockPivot': [611, 1210], 'sunRetriggerStep': 30},
    'dusk': {'tint': '#6b2f4f', 'maxAlpha': 0.4, '_note': 'Flop Time: alpha over the sky layer grows from 0 to maxAlpha across the free spins'},
}


def write_all(write):
    for mode in PAL:
        for f in GEO:
            write(f'bg/{mode}/{f}/sky.svg', sky(mode, f))
            write(f'bg/{mode}/{f}/land.svg', land(mode, f))
            write(f'bg/{mode}/{f}/hammock.svg', hammock(mode, f))
        write(f'bg/{mode}/sun.svg', sprite_sun(mode))
        write(f'bg/{mode}/moon.svg', sprite_moon(mode))
        write(f'bg/{mode}/cloud-a.svg', sprite_cloud(mode, 'a'))
        write(f'bg/{mode}/cloud-b.svg', sprite_cloud(mode, 'b'))
    write('bg/layout.json', json.dumps(LAYOUT, indent=1) + '\n')
