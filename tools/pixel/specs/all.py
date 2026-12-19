"""Build every Piano Quest art asset into one folder, plus manifest.json and a
combined preview.

    python3 tools/pixel/pixel.py build tools/pixel/specs/all.py assets

Manifest: sprites (sheets: one row per animation, frames left to right, with
frame size, frame counts, per-frame ms and fps) and stills (single images).
Every PNG is 1x; scale it up in the game with image-rendering: pixelated.
"""
import json
import os

from PIL import Image, ImageDraw

from pixel import board, manifest_entry, _font

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name):
    ns = {'__file__': os.path.join(HERE, name), '__name__': name}
    with open(os.path.join(HERE, name)) as f:
        exec(compile(f.read(), name, 'exec'), ns)
    return ns


def build(outdir):
    root = outdir
    man = {'note': 'All PNGs are 1x pixel art. Draw with image-rendering: pixelated '
                   '(CSS) or imageSmoothingEnabled = false (canvas). Sheets: one row '
                   'per animation, frames left to right. Enemies and the boss face '
                   'left; the bard battle sprite faces right.',
           'sprites': {}, 'stills': {}}
    lint = {}
    previews = []

    def add(sheet, sub, scale, meta_extra=None):
        d = os.path.join(root, sub)
        meta = sheet.export(d, scale=scale)
        e = manifest_entry(sheet, meta, d, root)
        if meta_extra:
            e.update(meta_extra)
        man['sprites'][sheet.name] = e
        lint[sheet.name] = {k: meta['lint'][k] for k in ('colors_used', 'stray_pixels_per_frame', 'outline_2x2_blocks')}
        return sheet

    ow, bt, en, wd = _load('bard_overworld.py'), _load('bard_battle.py'), _load('enemies.py'), _load('world.py')
    s1 = add(ow['sheet'](), 'sprites/bard', 8, {'facing': 'animations per direction'})
    s2 = add(bt['sheet'](), 'sprites/bard', 6, {'facing': 'right', 'loop_on_beat': 'cast (4 frames), then cast_release'})
    previews.append(s1.preview(6, 'Bard overworld 16x24'))
    previews.append(s2.preview(4, 'Bard battle 48x48'))
    # Jasmine, the girl bard (character select)
    g1 = add(_load('girl_overworld.py')['sheet'](), 'sprites/girl', 8, {'facing': 'animations per direction'})
    g2 = add(_load('girl_battle.py')['sheet'](), 'sprites/girl', 6, {'facing': 'right', 'loop_on_beat': 'cast (4 frames), then cast_release'})
    previews.append(g1.preview(6, 'Girl bard overworld 16x24'))
    previews.append(g2.preview(4, 'Girl bard battle 48x48'))
    ids = {key: (mid, name) for mid, key, name, _, _ in en['MONSTERS']}
    mons = []
    for s in en['sheets']():
        mid, name = ids[s.name]
        add(s, 'sprites/enemies', 3 if s.size[0] > 64 else 5,
            {'game_id': mid, 'name': name, 'facing': 'left'})
        mons.append(s)
    for s in wd['sheets']():
        sub = 'tiles' if s.name.startswith(('tiles', 'props')) else ('fx' if s.name.startswith('fx') else 'ui')
        add(s, sub, 8)
    for name, (c, spal) in wd['stills']().items():
        path = os.path.join(root, name)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        c.to_image(spal).save(path + '.png')
        man['stills'][os.path.basename(name)] = {'file': name + '.png', 'w': c.w, 'h': c.h}
    man['stills']['world_map']['note'] = ('250x150, shown at 4x it matches the game map '
                                         'viewBox 0 0 1000 600; node and path positions match NODES.')
    for k in ('bg_meadow', 'bg_woods', 'bg_caves', 'bg_castle'):
        man['stills'][k]['note'] = 'battle background 256x144 (16:9); fighters stand on rows 100-143'
    man['areas'] = {'Whispering Meadow': 'bg_meadow', 'Echo Woods': 'bg_woods',
                    'Crystal Caverns': 'bg_caves', 'Noise Castle': 'bg_castle'}
    # ---- the shape the game loads: sprites by game id with "anims", images by id
    game_ids = {'hero_battle': 'bard_battle', 'hero_map': 'bard_overworld',
                'hero2_battle': 'girl_battle', 'hero2_map': 'girl_overworld',
                'slime': 'static_slime', 'beetle': 'buzz_beetle', 'toad': 'grumble_toad',
                'bat': 'clatter_bat', 'moth': 'mute_moth', 'wolf': 'rattle_wolf',
                'crab': 'crackle_crab', 'golem': 'echo_golem', 'wyrm': 'feedback_wyrm',
                'king': 'noise_king', 'note_bolt': 'fx_note_bolt', 'hit_spark': 'fx_spell_hit',
                'noise_hit': 'fx_noise_hit', 'sparkle': 'fx_sparkle', 'heart': 'heart'}
    sprites = {}
    for gid, src in game_ids.items():
        e = dict(man['sprites'][src])
        e['anims'] = e.pop('animations')
        e['source'] = src
        sprites[gid] = e
    # extras keep their own names
    for src, e in man['sprites'].items():
        if src not in game_ids.values():
            e = dict(e)
            e['anims'] = e.pop('animations')
            sprites[src] = e
    # map at the game's 1000x600 layout, and single-frame Songstones
    wm = Image.open(os.path.join(root, 'map/world_map.png'))
    wm.resize((1000, 600), Image.NEAREST).save(os.path.join(root, 'map/world_map_1000x600.png'))
    os.makedirs(os.path.join(root, 'ui'), exist_ok=True)
    images = {'map': 'map/world_map_1000x600.png', 'map_1x': 'map/world_map.png'}
    for k in ('bg_meadow', 'bg_woods', 'bg_caves', 'bg_castle'):
        images[k] = man['stills'][k]['file']
    for k in ('melody', 'rhythm', 'harmony', 'empty'):
        sh = Image.open(os.path.join(root, f'ui/songstone_{k}_sheet.png'))
        sh.crop((0, 0, 16, 16)).save(os.path.join(root, f'ui/stone_{k}.png'))
        images['stone_' + k] = f'ui/stone_{k}.png'
    for k in ('bar_frame', 'bar_fill_hp', 'bar_fill_enemy', 'bar_fill_xp', 'castle', 'tower'):
        images[k] = man['stills'][k]['file']
    out = {'note': man['note'], 'sprites': sprites, 'images': images, 'areas': man['areas'],
           'image_notes': {'map': 'world map 250x150 drawn at 4x = 1000x600, matches NODES',
                           'bg_*': '256x144 battle backdrops; ground (where fighters stand) is rows 100-143'}}
    with open(os.path.join(root, 'manifest.json'), 'w') as f:
        json.dump(out, f, indent=2)

    # ---- combined preview board (one image for a quick look)
    pal = wd['PAL']
    W = 1600
    tiles = []
    im = Image.new('RGBA', (W, 2400), (16, 14, 24, 255))
    d = ImageDraw.Draw(im)
    y = 12
    d.text((16, y), 'Piano Quest - all pixel art', fill=(255, 236, 170, 255), font=_font(26))
    y += 44
    # map + backgrounds
    wm = Image.open(os.path.join(root, 'map/world_map.png')).resize((750, 450), Image.NEAREST)
    im.alpha_composite(wm, (16, y))
    bx = 786
    for i, k in enumerate(('meadow', 'woods', 'caves', 'castle')):
        b = Image.open(os.path.join(root, f'backgrounds/bg_{k}.png')).resize((384, 216), Image.NEAREST)
        im.alpha_composite(b, (bx + (i % 2) * 396, y + (i // 2) * 228))
    y += 470
    # bard: idle, cast and hurt frames over the meadow background
    d.text((16, y), 'Bard: overworld walk, battle idle / cast / hurt', fill=(220, 214, 240, 255), font=_font(16))
    y += 26
    x = 16
    for anim in ('walk_down', 'walk_left', 'walk_up'):
        for c, _ in s1.anims[anim][:3:2]:
            im.alpha_composite(c.to_image(s1.pal, 5), (x, y + 60)); x += 86
    x += 10
    for anim, idx in (('idle', 0), ('cast', 0), ('cast_release', 0), ('hurt', 1)):
        c = s2.anims[anim][idx][0]
        im.alpha_composite(c.to_image(s2.pal, 4), (x, y)); x += 198
    y += 210
    # enemies: idle, attack, hurt frames
    d.text((16, y), 'Enemies (idle / attack / hurt) and the Noise King', fill=(220, 214, 240, 255), font=_font(16))
    y += 26
    x, row_h = 16, 0
    for s in mons:
        sc = 2 if s.size[0] > 64 else 3
        frames = [s.anims['idle'][0][0], s.anims['attack'][1][0], s.anims['hurt'][1][0]]
        w = s.size[0] * sc
        if x + 3 * w > W - 16:
            x, y = 16, y + row_h + 10
            row_h = 0
        for c in frames:
            im.alpha_composite(c.to_image(s.pal, sc), (x, y))
            x += w
        x += 18
        row_h = max(row_h, s.size[1] * sc)
    y += row_h + 20
    d.text((16, y), 'Tiles, props, Songstones, hearts, bar, effects', fill=(220, 214, 240, 255), font=_font(16))
    y += 26
    x = 16
    for s in wd['sheets']():
        for anim in s.anims.values():
            for c, _ in anim:
                img = c.to_image(s.pal, 4)
                if x + img.width > W - 16:
                    x, y = 16, y + 110
                im.alpha_composite(img, (x, y)); x += img.width + 8
    for name in ('ui/bar_frame',):
        img = Image.open(os.path.join(root, name + '.png'))
        img = img.resize((img.width * 4, img.height * 4), Image.NEAREST)
        im.alpha_composite(img, (x, y)); x += img.width + 8
    y += 120
    im = im.crop((0, 0, W, y))
    im.save(os.path.join(root, 'preview_all.png'))
    return lint
