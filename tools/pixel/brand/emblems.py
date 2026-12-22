"""Eight Great Song emblems, 32x32: a glowing note crystal in the land's
colours with the land's own small sign. python3 tools/pixel/brand/emblems.py assets"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pixel import Canvas, Palette, grid

# land -> (song, light, mid, shade, deep, sign colour)
LANDS = {
    'meadow': ('Order', '#e4ffc4', '#8fd062', '#4f9a44', '#2c5f3c', '#ffcf5c'),
    'bamboo': ('Wind', '#d4fff0', '#62d0b0', '#2c8c80', '#1d5260', '#fdf8ec'),
    'neon': ('Swing', '#ffd8f0', '#ff79c0', '#c23f8d', '#6a2a70', '#8ff0ff'),
    'coast': ('Rhythm', '#fff0c0', '#ffb04a', '#e0642c', '#8c2f30', '#7fe3ff'),
    'volcano': ('Fire', '#ffd9a0', '#ff6a3c', '#c02c34', '#66172e', '#ffd24a'),
    'frost': ('Depth', '#ffffff', '#a8dcff', '#5a92d8', '#34508c', '#fdf8ec'),
    'arcade': ('Harmony', '#e8dcff', '#9c7cff', '#5a48c8', '#2e2a72', '#7dffd0'),
    'castle': ('Finale', '#f4ccff', '#c060e0', '#7a2ca8', '#40165e', '#ffcf5c'),
}
SIGN = {                # the simple symbol, lower right
    'meadow': '''
        ....#....
        ...###...
        ...#.##..
        ...##.#..
        ..##.##..
        ..#.###..
        .#######.
        .#######.''',
    'bamboo': '''
        ....###..
        .......#.
        ######.#.
        .....##..
        #######..
        .........
        ####.##..
        ......#..
        ....##...''',
    'neon': '''
        ...####..
        ..###....
        .###.....
        .###.....
        .###.....
        .####..#.
        ..######.
        ...####..''',
    'coast': '''
        #.......#
        .#.....#.
        ..#...#..
        .#######.
        #########
        ##.#.#.##
        #.#.#.#.#
        .#######.''',
    'volcano': '''
        ....#....
        ....##...
        ..#.###..
        ..#####..
        .###.###.
        .##...##.
        .##...##.
        ..#####..''',
    'frost': '''
        ....#....
        .#..#..#.
        ..#.#.#..
        ...###...
        #########
        ...###...
        ..#.#.#..
        .#..#..#.
        ....#....''',
    'arcade': '''
        .##...##.
        ####.####
        #########
        #########
        .#######.
        ..#####..
        ...###...
        ....#....''',
    'castle': '''
        #...#...#
        ##..#..##
        ###.#.###
        #########
        #########
        ##.#.#.##
        #########''',
}
def crystal_note(c):
    """A note cut like a gem: facets 1 (light), 2 (mid), 3 (shade), 4 (deep)."""
    c.poly([(17, 7), (19.5, 3), (22, 7), (22, 22), (17, 22)], '2')      # stem, pointed
    c.rect(17, 7, 18, 21, '1')
    c.rect(21, 8, 21, 21, '3')
    c.poly([(22, 5), (29, 11), (28, 17), (26, 13), (22, 11)], '2')       # flag
    c.poly([(22, 5), (29, 11), (26, 12), (22, 8)], '1')
    c.poly([(3, 22), (8, 16), (17, 16), (22, 20), (17, 28), (8, 28)], '3')   # the gem head
    c.poly([(3, 22), (8, 16), (10, 20), (8, 24)], '2')                   # left facet
    c.poly([(8, 16), (17, 16), (15, 20), (10, 20)], '1')                 # crown
    c.poly([(10, 20), (15, 20), (17, 24), (8, 24)], '2')                 # table
    c.poly([(8, 24), (17, 24), (17, 28), (8, 28)], '4')                  # foot
    c.poly([(3, 22), (8, 24), (8, 28)], '3')
    c.rect(10, 21, 11, 21, 'W')
    c.set(10, 22, 'W')


def draw(land):
    _, a, b, c3, d, s = LANDS[land]
    pal = Palette({'O': '#17122b', '1': a, '2': b, '3': c3, '4': d, 'S': s, 'W': '#ffffff'}, name=land)
    c = Canvas(32, 32)
    crystal_note(c)
    c.outline('O')
    sign = Canvas(32, 32)
    g = grid(SIGN[land]).copy()
    sign.stamp([r.replace('#', 'S') for r in g], 21, 21)
    sign.outline('O', diagonal=True)
    c.stamp(sign, 0, 0)
    body = c.copy()
    for y in range(32):                          # the glow: a broken ring of light
        for x in range(32):
            r = ((x - 15.5) ** 2 + (y - 15.5) ** 2) ** .5
            if not body.filled(x, y) and 13.6 <= r < 15.6 and (x + y) % 2 == 0:
                c.set(x, y, '2' if r < 14.6 else '3')
    for x, y in ((6, 8), (26, 10)):              # sparkles
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            c.set(x + dx, y + dy, 'W' if (dx, dy) == (0, 0) else '1')
    return c, pal


def build(outdir):
    path = os.path.join(outdir, 'manifest.json')
    man = json.load(open(path))
    for land in LANDS:
        c, pal = draw(land)
        rel = f'ui/emblem_{land}.png'
        c.to_image(pal).quantize(colors=16, method=2, dither=0).save(os.path.join(outdir, rel), optimize=True)
        man['images']['emblem_' + land] = rel
    for name in ('logo', 'logo_small'):
        man['images'][name] = f'ui/{name}.png'
    man['image_notes']['emblem_*'] = '32x32 Great Song emblem of a land (meadow ... castle)'
    with open(path, 'w') as f:
        json.dump(man, f, indent=1)


if __name__ == '__main__':
    build(sys.argv[1])
