"""Two small fixes applied after a monster is drawn.

RIM: a light 1px rim just inside the outline (top and sides) for monsters that
drown in their scene (dark purple on the castle, blue on the frost tower...).
LIFE: a soft four-frame breathing idle, plus a small part that moves, for the
monsters whose idle barely changed.
"""
from pixel import Palette

RIM = {                       # monster -> rim colour (a light tone of its own hue)
    'knight': '#b89ae8', 'wyvern': '#c27ad8', 'specter': '#d8ccf4', 'noise_king': '#c064b0',
    'organist': '#a8d4f0', 'drake': '#ff9a60',
}
# monster -> (row where the chest sinks, row where the legs bend, moving part x0, y0, x1, y1, moves per frame)
LIFE = {
    'grumble_toad': (42, 52, None, None),
    'crackle_crab': (30, 46, (0, 0, 22, 34), [(0, 0), (0, -1), (0, -2), (0, -1)]),
    'rattle_wolf': (30, 46, (42, 0, 63, 30), [(0, 0), (1, 0), (2, 1), (1, 0)]),
    'knight': (28, 46, None, None),
    'echo_golem': (26, 44, None, None),
}


def with_rim(name, pal):
    if name not in RIM:
        return pal
    cols = dict(pal.hexes)
    cols['%'] = RIM[name]
    return Palette(cols, ramps=dict(pal.ramps, rim='%'), name=pal.name)


def rim(name, c):
    """c is an outlined frame: light the first pixel inside the line."""
    if name not in RIM:
        return c
    src, out = c, c.copy()

    def line(x, y):           # an outline pixel: it touches empty space
        return src.filled(x, y) and any(not src.filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    for y in range(c.h):
        for x in range(c.w):
            if not src.filled(x, y) or line(x, y):
                continue
            if any(line(x + a, y + b) and not src.filled(x + 2 * a, y + 2 * b) for a, b in ((0, -1), (-1, 0), (1, 0))):
                out.set(x, y, '%')
    return out


def breathe(name, c, i):
    """Frame i (0..3) of the drawing c, before the outline is added."""
    if name not in LIFE:
        return c
    chest, knees, box, moves = LIFE[name]
    if box:
        dx, dy = moves[i % 4]
        part = c.copy()
        x0, y0, x1, y1 = box
        if dx or dy:
            c = c.shifted(dx, dy, region=box)
            for y in range(y0, y1 + 1):          # close the seam the part left behind
                for x in range(x0, x1 + 1):
                    near = sum(c.filled(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                    if not c.filled(x, y) and part.filled(x, y) and near >= 3:
                        c.set(x, y, part.get(x, y))
    for at, when in ((chest, (1, 2)), (knees, (2, 3))):
        if i % 4 in when:
            c = squash(c, at)
    return c


def squash(c, at):
    """Everything above row `at` sinks one pixel; what is below stays put."""
    out = c.copy()
    for y in range(at, 0, -1):
        out.px[y] = c.px[y - 1][:]
    out.px[0] = [None] * c.w
    return out
