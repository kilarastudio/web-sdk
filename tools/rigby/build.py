"""Builds one character from its folder to the files a game loads (.skel + .atlas + .png).

    python3 tools/rigby/build.py CHARACTER_DIR [--view] [--to DIR] [--webp [QUALITY]]

CHARACTER_DIR holds:
    character.json   {"name": "rabbit", "hide": ["eye_closed"], "fades": {"flop": {"eye_half": [0.2, 0.46]}}}
    layers/          layers.json + one .rgba per part (layers_from_png.py makes it)
    rig.py           bones and meshes   (rigkit.Rig)
    anim.py          animations         (rigkit.Anim)
Everything else is written to CHARACTER_DIR/build; the game files land in build/out.
--view copies them into the viewer (tools/rigby/viewer/assets/<name>), --to DIR into a game's assets.
--webp writes the page a game gets (--to) as WebP, quality 92 unless given, and points the atlas at it:
about a quarter of the PNG's size and not told apart on screen.
"hide": layers hidden in the rig's own pose (an animation shows them). "fades": per animation, layers that fade in between two times.
"""
import json, os, shutil, subprocess, sys, zipfile

KIT = os.path.dirname(os.path.abspath(__file__))
HOME = os.environ.get('RIGBY_HOME') or os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(KIT))), 'tools', 'rigby2d')
ENV = dict(os.environ, RIGBY_HOME=HOME, PYTHONPATH=KIT + os.pathsep + os.environ.get('PYTHONPATH', ''))

def run(*cmd, show=False):
    r = subprocess.run(cmd, env=ENV, capture_output=True, text=True)
    if r.returncode: sys.exit(f"FAILED: {' '.join(cmd)}\n{r.stdout}{r.stderr}")
    if show: print(r.stdout.strip())
    return r.stdout

def rigby(*args, show=False): return run('node', os.path.join(HOME, 'bin', 'rigby.js'), *args, show=show)

def fades(project, spec):
    """Rigby's tools have no colour key, so fades are written into the project file itself (colour, not alpha: .skel export refuses alpha timelines)."""
    tmp = project + '.tmp'; n = 0
    with zipfile.ZipFile(project) as zi, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as zo:
        for it in zi.infolist():
            data = zi.read(it.filename)
            if it.filename == 'project.json':
                d = json.loads(data); names = [s['name'] for s in d['slots']]
                for anim, slots in spec.items():
                    an = next((a for a in d['animations'] if a['name'] == anim), None)
                    if an is None: sys.exit(f"fades: no animation '{anim}'")
                    for tl in an['slots']:
                        win = slots.get(names[tl['slot']])
                        if win: tl['color'] = [dict(time=0, value=[1, 1, 1, 0], curve='linear'), dict(time=round(win[0], 4), value=[1, 1, 1, 0], curve='linear'), dict(time=round(win[1], 4), value=[1, 1, 1, 1], curve='linear')]; n += 1
                data = json.dumps(d).encode()
            zo.writestr(it, data)
    shutil.move(tmp, project); print('fades:', n, 'layers')

def main():
    args = sys.argv[1:]
    if not args or args[0].startswith('-'): sys.exit(__doc__)
    if not os.path.exists(os.path.join(HOME, 'bin', 'rigby.js')): sys.exit(f'Rigby2D not found at {HOME}; run tools/rigby/setup.sh')
    to = os.path.abspath(args[args.index('--to') + 1]) if '--to' in args else None
    webp = None
    if '--webp' in args:
        after = args[args.index('--webp') + 1:]
        webp = after[0] if after and after[0].isdigit() else '92'
    os.chdir(args[0]); c = json.load(open('character.json')); name = c['name']; proj = f'build/{name}.rigby'
    os.makedirs('build/out', exist_ok=True)
    run('node', os.path.join(KIT, 'mkpsd.mjs'), 'layers', f'build/{name}.psd', show=True)
    if os.path.exists(proj): os.remove(proj)
    rigby('import-psd', f'build/{name}.psd', '--out', proj)
    run(sys.executable, 'rig.py', show=True); rigby('call', 'batch_edit', '--args-file', 'build/rig.json')
    for s in c.get('hide', []): rigby('call', 'set_slot', '--path', proj, '--slot', s, '--hide', 'true')
    run(sys.executable, 'anim.py', show=True); rigby('call', 'batch_edit', '--args-file', 'build/anim.json')
    if c.get('fades'): fades(proj, c['fades'])
    print('\n'.join(l.strip() for l in rigby('validate', proj).strip().splitlines()[-2:]))
    rigby('export', proj, '--format', 'skel', '--out', f'build/out/{name}.skel', '--force')
    m = json.load(open('layers/layers.json')); json.dump(dict(name=name, width=m['width'], height=m['height']), open('build/out/meta.json', 'w'))
    dests = []
    if '--view' in args: dests.append(os.path.join(KIT, 'viewer', 'assets', name))
    if to: dests.append(to)
    for d in dests:
        os.makedirs(d, exist_ok=True)
        for f in os.listdir('build/out'): shutil.copy(os.path.join('build/out', f), d)
        if webp and d == to:
            run('node', os.path.join(KIT, 'webp.mjs'), os.path.join(d, f'{name}.png'), os.path.join(d, f'{name}.webp'), webp, show=True)
            os.remove(os.path.join(d, f'{name}.png'))
            atlas = os.path.join(d, f'{name}.atlas')
            text = open(atlas).read()  # read before opening for writing, which empties the file
            open(atlas, 'w').write(text.replace(f'{name}.png', f'{name}.webp', 1))
        print('copied to', d)
    print('built', os.path.abspath('build/out'), sorted(os.listdir('build/out')))

if __name__ == '__main__':
    main()
