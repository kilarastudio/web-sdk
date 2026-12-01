"""Writes Floppy Rabbit's SVG guide art into static/assets/svg.
Usage: python3 scripts/art/make_art.py   (from apps/floppy-rabbit)"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import symbols as S
import background as B

OUT = os.path.join(HERE, '..', '..', 'static', 'assets', 'svg')


def write(rel, text):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w').write(text)


for k, f in (('H1', S.h1), ('H2', S.h2), ('H3', S.h3), ('H4', S.h4), ('L1', S.l1), ('L2', S.l2), ('L3', S.l3), ('L4', S.l4), ('S', S.scatter)):
    write(f'symbols/{k}.svg', f())

# the rabbit poses come from vectorize_rabbit.py
B.write_all(write)
print('art written to', os.path.normpath(OUT))
