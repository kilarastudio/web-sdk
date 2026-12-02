"""Helpers for a character's rig.py and anim.py. Both run inside the character's folder (build.py does that) and
write the list of edits that `rigby call batch_edit` applies to the project.

Positions are given in canvas pixels, as measured on the drawing (x right, y down). The rig's origin is the bottom
centre of the canvas, y up; the helpers convert. Angles are in degrees, + is counterclockwise; 90 points up.

    from rigkit import Rig, Anim
    R = Rig()                                          # reads layers/layers.json (canvas size, layers, pivots)
    R.bone('hips', 'root', (245, 500), 90, 200)        # name, parent, where, direction, length
    R.chain('ear', 'head', R.pivots['ear'], (190, 338))    # ear1 + ear2 from base to tip
    R.mesh('torso', ['hips', 'chest'], points=40, interior='medium', smooth=3)
    R.save()

    A = Anim()
    A.add('idle'); A.show('idle', 0, body=1, eye_closed=0)
    A.rot('idle', 'head', [(0, 0), (1.5, 4), (3, 0)])   # keys are offsets from the rig's own pose
    A.sampled('flop', 0.0, 0.8, lambda t, q: {('sit', 'scale'): (1 + 0.36 * q, 1 - 0.23 * q), ('hd', 'rotate'): -4 * q})
    A.save()
"""
import json, math, os

IO, OUT, LIN, STEP = 'easeInOut', 'easeOut', 'linear', 'stepped'

def character():
    return json.load(open('character.json'))

def project():
    return f"build/{character()['name']}.rigby"

class Rig:
    def __init__(self, layers='layers/layers.json'):
        m = json.load(open(layers)); self.W, self.H = m['width'], m['height']
        self.layers = {l['name']: l for l in m['layers']}; self.pivots = m.get('pivots', {})
        self.world = {'root': (0, 0, 0)}; self.ops = []

    def w(self, p):
        """Canvas pixels to rig coordinates."""
        return p[0] - self.W / 2, self.H - p[1]

    def bone(self, name, parent, at, rot=0, length=0, world=False):
        """A bone at a canvas point, pointing along `rot`. `world=True`: `at` is already in rig coordinates."""
        x, y = at if world else self.w(at); px, py, pr = self.world[parent]; dx, dy = x - px, y - py
        c, s = math.cos(math.radians(-pr)), math.sin(math.radians(-pr))
        self.ops.append(dict(op='add_bone', name=name, parent=parent, x=round(dx * c - dy * s, 2), y=round(dx * s + dy * c, 2), rotation=round(rot - pr, 2), length=round(length, 1)))
        self.world[name] = (x, y, rot)

    def chain(self, name, parent, base, tip, n=2):
        """n bones in a row from base to tip (name1, name2, ...): for anything that bends or stretches along its length."""
        (bx, by), (tx, ty) = self.w(base), self.w(tip); a = math.degrees(math.atan2(ty - by, tx - bx)); L = math.hypot(tx - bx, ty - by) / n
        for i in range(n):
            self.bone(f'{name}{i + 1}', parent if i == 0 else f'{name}{i}', (bx + (tx - bx) * i / n, by + (ty - by) * i / n), a, L, world=True)

    def mesh(self, slot, bones, mode='outline', smooth=0, **kw):
        """Gives a layer a mesh and binds it to bones. mode 'outline' (points=, interior=) or 'grid' (spacing=)."""
        self.ops.append(dict(op='make_mesh', slot=slot, attachment=slot, mode=mode, **kw)); self.ops.append(dict(op='auto_weight', slot=slot, attachment=slot, bones=bones))
        if smooth: self.ops.append(dict(op='smooth_weights', slot=slot, attachment=slot, iterations=smooth))

    def save(self, out='build/rig.json'):
        json.dump(dict(path=project(), operations=self.ops), open(out, 'w'), indent=1); print('rig:', len(self.ops), 'edits')

class Anim:
    def __init__(self): self.ops = []

    def add(self, name): self.ops.append(dict(op='add_animation', name=name))

    def rot(self, a, bone, keys, curve=IO):
        """keys: (time, degrees[, curve])"""
        for k in keys: self.ops.append(dict(op='set_bone_key', animation=a, bone=bone, channel='rotate', time=k[0], value=k[1], curve=k[2] if len(k) > 2 else curve))

    def xy(self, a, bone, channel, keys, curve=IO):
        """channel 'translate' or 'scale'; keys: (time, x, y[, curve]). A bone's x runs along the bone."""
        for k in keys: self.ops.append(dict(op='set_bone_key', animation=a, bone=bone, channel=channel, time=k[0], x=k[1], y=k[2], curve=k[3] if len(k) > 3 else curve))

    def show(self, a, t, **slots):
        """Shows (1) or hides (0) layers from time t on."""
        for s, v in slots.items(): self.ops.append(dict(op='set_attachment_key', animation=a, slot=s, time=t, **(dict(attachment=s) if v else dict(hide=True))))

    def sampled(self, a, t0, t1, pose, ease=None, fps=30):
        """The recipe for one smooth move: every channel follows ONE progress q (0 at t0, 1 at t1) and is keyed every 1/fps s
        with straight keys, so nothing moves on its own curve. pose(t, q) returns {(bone, 'rotate'): deg, (bone, 'translate' or 'scale'): (x, y)}."""
        ease = ease or (lambda u: 0.5 - 0.5 * math.cos(math.pi * u)); n = max(1, round((t1 - t0) * fps)); rows = {}
        for i in range(n + 1):
            t = round(t0 + (t1 - t0) * i / n, 4)
            for key, v in pose(t, ease(i / n)).items(): rows.setdefault(key, []).append((t, v))
        for (bone, ch), ks in rows.items():
            if ch == 'rotate': self.rot(a, bone, [(t, v) for t, v in ks], LIN)
            else: self.xy(a, bone, ch, [(t, v[0], v[1]) for t, v in ks], LIN)

    def save(self, out='build/anim.json'):
        json.dump(dict(path=project(), operations=self.ops), open(out, 'w')); print('anim:', len(self.ops), 'edits')

def pinned_scale(pin_x, origin_x, sx):
    """How far to move a scaled bone so that the canvas point pin_x stays where it is while the bone at origin_x scales by sx."""
    return (pin_x - origin_x) * (1 - sx)
