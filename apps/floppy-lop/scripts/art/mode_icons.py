"""Square pictures for the Snuggle and Fluffle mode cards.

The lying rabbit is twice as wide as it is tall, so alone in a square card picture it looks small.
These stack the approved sleeping rabbit (rabbit/flop-asleep.svg) two and three high, one per rabbit
the mode starts with. Run again whenever flop-asleep.svg changes:

    python3 scripts/art/mode_icons.py
"""
import pathlib
import re

RABBIT = pathlib.Path(__file__).resolve().parents[2] / 'static/assets/svg/rabbit'

source = (RABBIT / 'flop-asleep.svg').read_text()
tag = re.search(r'<svg\b[^>]*>', source)
view_box = re.search(r'viewBox="([^"]+)"', tag.group(0)).group(1)
_, _, view_w, view_h = map(float, view_box.split())
body = source[tag.end():source.rfind('</svg>')]


def rabbit(x, y, width, flip=False):
    height = width * view_h / view_w
    use = f'<use href="#r" x="{x}" y="{y}" width="{width}" height="{height:g}"/>'
    return f'<g transform="translate({2 * x + width},0) scale(-1,1)">{use}</g>' if flip else use


def write(name, rabbits):
    (RABBIT / f'{name}.svg').write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">'
        f'<defs><symbol id="r" viewBox="{view_box}">{body}</symbol></defs>'
        + ''.join(rabbits)
        + '</svg>\n'
    )


# back to front; each rabbit faces the other way from the one under it
write('snuggle', [rabbit(2, 24, 196, flip=True), rabbit(2, 80, 196)])
write('fluffle', [rabbit(14, 4, 172), rabbit(14, 52, 172, flip=True), rabbit(7, 98, 186)])
