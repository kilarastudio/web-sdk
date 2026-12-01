"""Floppy Rabbit guide art: the reel symbols, the pillow scatter and the rabbit poses, as flat SVG.

Colours and tiers follow docs/style.md (Symbols). Every shape has one dark navy outline and one
shadow tone, lit from the upper left. Run make_art.py to write the files.
"""

INK = '#1f2a44'
CREAM, CREAM_S = '#fff1d6', '#ecdcbc'
W = 7  # outline width in a 200-unit cell


def svg(body, w=200, h=200):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{body}</svg>\n'


def o(extra=''):
    return f'stroke="{INK}" stroke-width="{W}" stroke-linejoin="round" stroke-linecap="round" {extra}'


# H1 folding deck chair: striped canvas between wooden posts, seen from the front
def h1():
    red, red_s, wood, wood_s = '#d93339', '#b0242c', '#9a6a44', '#7b5233'
    canvas = 'M62 30 L138 30 L152 128 L48 128 Z'
    stripes = ''.join(f'<rect x="{x}" y="20" width="15" height="120" fill="{CREAM}"/>' for x in (66, 96, 126))
    stripes_s = ''.join(f'<rect x="{x}" y="20" width="15" height="120" fill="{CREAM_S}"/>' for x in (66, 96, 126))
    return svg(f'''
<defs><clipPath id="c"><path d="{canvas}"/></clipPath><clipPath id="sh"><path d="M128 20 L170 20 L170 140 L40 140 L40 116 L132 116 Z"/></clipPath></defs>
<path d="M54 18 L66 18 L46 188 L34 188 Z" fill="{wood_s}" {o()}/>
<path d="M134 18 L146 18 L166 188 L154 188 Z" fill="{wood_s}" {o()}/>
<g clip-path="url(#c)"><rect x="40" y="20" width="130" height="120" fill="{red}"/>{stripes}
<g clip-path="url(#sh)"><rect x="40" y="20" width="130" height="120" fill="{red_s}"/>{stripes_s}</g></g>
<path d="{canvas}" fill="none" {o()}/>
<rect x="46" y="14" width="108" height="16" fill="{wood}" {o()}/>
<path d="M40 132 L54 132 L42 190 L28 190 Z" fill="{wood}" {o()}/>
<path d="M146 132 L160 132 L172 190 L158 190 Z" fill="{wood_s}" {o()}/>
<rect x="30" y="122" width="140" height="16" fill="{wood}" {o()}/>
<rect x="30" y="131" width="140" height="7" fill="{wood_s}"/>
<rect x="30" y="122" width="140" height="16" fill="none" {o()}/>
''')


# H2 sleep mask with wide-awake eyes printed on it
def h2():
    v, v_s = '#5a3fb0', '#45308c'
    body = ('M14 102 C14 72 40 62 70 66 C86 68 94 75 100 75 C106 75 114 68 130 66 C160 62 186 72 186 102 '
            'C186 130 166 144 136 142 C118 141 108 130 100 130 C92 130 82 141 64 142 C34 144 14 130 14 102 Z')
    eye = lambda cx, px: (f'<ellipse cx="{cx}" cy="102" rx="27" ry="21" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
                          f'<circle cx="{px}" cy="104" r="10.5" fill="{INK}"/>'
                          f'<path d="M{cx-22} 84 L{cx-27} 76 M{cx} 80 L{cx} 71 M{cx+22} 84 L{cx+27} 76" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
    return svg(f'''
<path d="M22 100 C26 34 174 34 178 100" fill="none" stroke="{INK}" stroke-width="22" stroke-linecap="round"/>
<path d="M22 100 C26 34 174 34 178 100" fill="none" stroke="{v_s}" stroke-width="9" stroke-linecap="round"/>
<path d="{body}" fill="{v}"/>
<path d="M186 104 C184 130 166 144 136 142 C118 141 108 130 100 130 C92 130 82 141 64 142 C44 143 28 137 20 124 C46 132 80 124 100 118 C120 112 160 126 186 104 Z" fill="{v_s}"/>
<path d="{body}" fill="none" {o()}/>
{eye(62, 66)}{eye(138, 134)}
''')


# H3 alarm clock gagged with a sock
def h3():
    t, t_s = '#1fb5a6', '#158f83'
    return svg(f'''
<path d="M64 168 L52 190 M136 168 L148 190" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>
<path d="M64 168 L52 190 M136 168 L148 190" stroke="{t_s}" stroke-width="5" stroke-linecap="round"/>
<path d="M30 66 A30 30 0 0 1 78 34 Z" fill="{t}" {o()} transform="rotate(-8 54 50)"/>
<path d="M122 34 A30 30 0 0 1 170 66 Z" fill="{t_s}" {o()} transform="rotate(8 146 50)"/>
<circle cx="100" cy="114" r="66" fill="{t}"/>
<path d="M160 86 A66 66 0 0 1 72 174 A72 72 0 0 0 160 86 Z" fill="{t_s}"/>
<circle cx="100" cy="114" r="66" fill="none" {o()}/>
<circle cx="100" cy="114" r="46" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>
<path d="M100 74 V82 M140 114 H132 M100 154 V146 M60 114 H68" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
<path d="M100 114 L100 86 M100 114 L82 130" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>
<circle cx="100" cy="114" r="5" fill="{INK}"/>
<defs><clipPath id="sk"><path d="M44 40 C50 24 72 20 96 22 C122 24 150 30 164 44 C174 54 178 70 176 88 C175 98 180 108 174 116 C166 124 150 120 150 108 C150 92 148 76 138 66 C124 54 100 50 76 54 C60 57 40 54 44 40 Z"/></clipPath></defs>
<path d="M44 40 C50 24 72 20 96 22 C122 24 150 30 164 44 C174 54 178 70 176 88 C175 98 180 108 174 116 C166 124 150 120 150 108 C150 92 148 76 138 66 C124 54 100 50 76 54 C60 57 40 54 44 40 Z" fill="{CREAM}"/>
<g clip-path="url(#sk)">
<path d="M138 66 C148 76 150 92 150 108 C150 116 158 120 166 118 C158 114 158 104 158 96 C158 80 152 70 138 66 Z" fill="{CREAM_S}"/>
<path d="M136 20 C160 26 186 40 186 70 L160 66 C156 56 148 48 134 44 Z" fill="#6f7f9e"/>
<path d="M140 96 L190 96 L190 130 L140 130 Z" fill="#6f7f9e"/>
<path d="M30 10 L58 10 L66 70 L38 70 Z" fill="#e7d3ad"/>
</g>
<path d="M54 24 L60 56 M68 21 L74 54" stroke="{INK}" stroke-width="4"/>
<path d="M44 40 C50 24 72 20 96 22 C122 24 150 30 164 44 C174 54 178 70 176 88 C175 98 180 108 174 116 C166 124 150 120 150 108 C150 92 148 76 138 66 C124 54 100 50 76 54 C60 57 40 54 44 40 Z" fill="none" {o()}/>
<path d="M96 22 L100 52" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
''')


# H4 book lying face down, open like a roof
def h4():
    y, y_s = '#ffe03d', '#d9c72a'
    return svg(f'''
<path d="M100 76 L28 140 L172 140 Z" fill="{CREAM}" {o()}/>
<path d="M100 76 L172 140 L136 140 Z" fill="{CREAM_S}"/>
<path d="M100 76 L28 140 L172 140 Z" fill="none" {o()}/>
<path d="M96 140 L96 170 L104 162 L112 170 L112 140 Z" fill="#d93339" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
<path d="M100 44 L6 128 L16 148 L104 70 Z" fill="{y}" {o()}/>
<path d="M100 44 L194 128 L184 148 L96 70 Z" fill="{y_s}" {o()}/>
<path d="M86 56 L100 44 L114 56 L100 70 Z" fill="{INK}"/>
<path d="M34 112 L50 126 M150 112 L166 126" stroke="{INK}" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
''')


def holes(points, r):
    return ''.join(f'M{x - r} {y} a{r} {r} 0 1 0 {2 * r} 0 a{r} {r} 0 1 0 {-2 * r} 0 Z ' for x, y in points)


# Lows: A K Q J (decided by the user 2026-12-01: royals, as many top Engine games use, but with an
# identity). Each letter is cut from thick felt: a shadow layer below and to the right, a cream
# running stitch down the middle of every stroke, and one small button sewn on: the buttons that
# pop off the pillow when the rabbit flops.
FELT = 32          # felt stroke width
THREAD = '#fff1d6'


def felt_letter(strokes, c, c_s, button):
    ds = ' '.join(strokes)
    layer = lambda fill, dx, dy: (f'<g transform="translate({dx} {dy})" fill="none" stroke-linecap="round" stroke-linejoin="round">'
                                  f'<path d="{ds}" stroke="{INK}" stroke-width="{FELT + 2 * W}"/>'
                                  f'<path d="{ds}" stroke="{fill}" stroke-width="{FELT}"/></g>')
    bx, by = button
    return svg(f'''
{layer(c_s, 6, 7)}
{layer(c, 0, 0)}
<path d="{ds}" fill="none" stroke="{THREAD}" stroke-width="4" stroke-dasharray="9 9" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="{bx}" cy="{by}" r="13" fill="{THREAD}" stroke="{INK}" stroke-width="5"/>
<circle cx="{bx - 4.5}" cy="{by}" r="2.6" fill="{INK}"/><circle cx="{bx + 4.5}" cy="{by}" r="2.6" fill="{INK}"/>
''')


def l1():  # A
    return felt_letter(['M 56 162 L 100 42 L 144 162', 'M 76 120 L 124 120'], '#f5821f', '#d0661a', (100, 120))


def l2():  # K
    return felt_letter(['M 66 42 L 66 162', 'M 138 42 L 70 108', 'M 92 88 L 142 162'], '#e8559a', '#c63f7f', (66, 102))


def l3():  # Q
    return felt_letter(['M 100 46 A 50 52 0 1 1 99.9 46 Z', 'M 112 124 L 150 164'], '#2d63d8', '#2149ac', (100, 46))


def l4():  # J
    return felt_letter(['M 96 42 L 144 42', 'M 128 42 L 128 122 Q 128 162 94 162 Q 64 162 58 134'], '#b9c1c9', '#939ca6', (128, 42))


# Scatter: the pillow with the crescent moon, the only pure white on the board
def scatter():
    shape = 'M22 44 C60 32 140 32 178 44 C188 76 188 124 178 156 C140 168 60 168 22 156 C12 124 12 76 22 44 Z'
    return svg(f'''
<path d="{shape}" fill="#ffffff"/>
<path d="M66 40 C62 80 62 120 66 162 M134 40 C138 80 138 120 134 162" stroke="#c9dcef" stroke-width="12" fill="none"/>
<path d="M182 80 C186 108 184 134 178 156 C140 168 60 168 22 156 C80 160 152 146 182 80 Z" fill="#dbe5ee"/>
<path d="{shape}" fill="none" {o()}/>
<path d="M22 44 L10 32 M178 44 L190 32 M22 156 L10 168 M178 156 L190 168" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>
<path d="M98 62 A36 36 0 1 0 134 112 A29 29 0 0 1 98 62 Z" fill="#3b82f6" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>
<circle cx="44" cy="70" r="6" fill="#dbe5ee" stroke="{INK}" stroke-width="4"/>
<circle cx="156" cy="132" r="6" fill="#dbe5ee" stroke="{INK}" stroke-width="4"/>
''')


# The rabbit, from the art-direction mock (B colours). Lying poses: head on the right.
FUR = {'--fur': '#cf9460', '--fur-s': '#ab7442', '--ear': '#b9804d', '--nose': '#6f4426', '--ink': INK}


def rabbit(symbol_svg, vw, asleep):
    body = symbol_svg
    for k, v in FUR.items():
        body = body.replace(f'var({k})', v)
    if not asleep:
        # half-open, bored eye: the lid line plus a pupil under it
        body = body.replace('d="M166 58 Q172.5 63.5 179 58"/>', 'd="M166 58 Q172.5 52.5 179 58"/><circle cx="172.5" cy="60.5" r="2.6" style="fill:#1f2a44"/>')
        body = body.replace('d="M254 58 Q260.5 63.5 267 58"/>', 'd="M254 58 Q260.5 52.5 267 58"/><circle cx="260.5" cy="60.5" r="2.6" style="fill:#1f2a44"/>')
    else:
        body = body.replace('d="M71 38 Q76.5 34.5 82 38"/>', 'd="M71 39 Q76.5 43.5 82 39"/>').replace('<circle cx="76.5" cy="40.5" r="2.4" style="fill:var(--ink)"/>', '').replace('<circle cx="76.5" cy="40.5" r="2.4" style="fill:#1f2a44"/>', '')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw * 2} 200"><g transform="scale(2)">{body}</g></svg>\n'
