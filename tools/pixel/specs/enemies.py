"""Piano Quest enemies: 9 Noise monsters (64x64) + the Noise King (96x96).

All face left (the bard stands on the left). Colours come from the game's own
c1/c2 for each monster, turned into hue-shifted ramps. Each monster is drawn
by a function draw(face, t) -> Canvas without outline; shared code makes the
animations: idle, attack, hurt, defeat.
Build:  python3 tools/pixel/pixel.py build tools/pixel/specs/enemies.py OUT
"""
import math

from pixel import Palette, Canvas, Sheet, grid, hue_ramp

S = 64

# id, name, kind, c1, c2 (from js/game.js NODES)
MONSTERS = [
    ('m1', 'static_slime', 'Static Slime', '#7bd389', '#2d6a4f'),
    ('m2', 'buzz_beetle', 'Buzz Beetle', '#d4a373', '#6b4226'),
    ('m3', 'grumble_toad', 'Grumble Toad', '#90be6d', '#f9c74f'),
    ('w1', 'clatter_bat', 'Clatter Bat', '#6c5ce7', '#2d2a55'),
    ('w2', 'mute_moth', 'Mute Moth', '#c8b6ff', '#f1e6ff'),
    ('w3', 'rattle_wolf', 'Rattle Wolf', '#8d99ae', '#2b2d42'),
    ('c1', 'crackle_crab', 'Crackle Crab', '#e76f51', '#f4a261'),
    ('c2', 'echo_golem', 'Echo Golem', '#6c757d', '#adb5bd'),
    ('c3', 'feedback_wyrm', 'Feedback Wyrm', '#2a9d8f', '#e9c46a'),
    ('boss', 'noise_king', 'The Noise King', '#4a1942', '#ff006e'),
]


def palette(c1, c2, name):
    a = hue_ramp(c1, 1, 2)          # a b c d
    e = hue_ramp(c2, 1, 1)          # e f g
    cols = {'O': '#1d1627', 'E': '#ffffff', 'm': '#3a1530', 'p': '#ff7aa2',
            'Y': '#ffe066', 'y': '#e09a2e', 'C': '#8ff0ff'}
    cols.update(dict(zip('abcd', a)))
    cols.update(dict(zip('efg', e)))
    return Palette(cols, ramps={'main': 'abcd', 'acc': 'efg', 'spark': 'Yy'}, name=name)


# ------------------------------------------------------------ shared bits

def eye(c, x, y, r=3, face='idle', look=-1, brow=True):
    """Round eye looking left. x,y = centre."""
    if face == 'hurt':
        # squeezed shut: a > shape (enemy faces left, so near eye)
        for i in range(-r + 1, r):
            c.set(x + abs(i) - 1, y + i, 'O')
        return
    c.ellipse(x, y, r, r, 'E', under=False)
    if face == 'attack':
        c.rect(x - r, y - r, x + r, y - r + 1, 'O')       # narrowed lid
    pr = max(1, r // 2)
    c.ellipse(x + look * (r - pr), y + (1 if face == 'attack' else 0), pr, pr, 'O', under=False)
    if brow and face == 'attack':
        c.line(x - r - 1, y - r - 2, x + r, y - r, 'O')    # angry brow slants down to the front


def mouth(c, x, y, w, face, teeth=True):
    """Mouth whose left end is at x (front)."""
    if face == 'idle':
        c.line(x, y, x + w, y + 1, 'm')
    elif face == 'attack':
        c.ellipse(x + w // 2, y + 1, w // 2, 3, 'm', under=False)
        if teeth:
            for i in range(x + 1, x + w, 3):
                c.set(i, y - 1, 'E')
                c.set(i + 1, y + 3, 'E')
    else:
        c.line(x, y + 1, x + w // 2, y, 'm')
        c.line(x + w // 2, y, x + w, y + 1, 'm')


def zig(c, pts, ch='Y'):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        c.line(x0, y0, x1, y1, ch)


# ------------------------------------------------------------ the monsters

def static_slime(face, t=0):
    c = Canvas(S, S)
    # dome body, flat base
    c.ball(32, 42, 20, 17, 'abcd', cut=lambda x, y: y > 56)
    c.ball(32, 57, 18, 3, 'cdd', cut=lambda x, y: y < 55)   # squashed foot
    c.ball(24, 33, 4, 3, 'a')                      # shine blob
    c.set(22, 31, 'E'); c.set(23, 31, 'E'); c.set(22, 32, 'E')
    # drips
    # static antenna
    zig(c, [(33, 25), (30, 20), (35, 17), (31, 11)], 'Y')
    c.set(31, 10, 'E')
    if t % 2:
        c.set(28, 13, 'Y'); c.set(37, 15, 'Y')
    eye(c, 24, 41, 4, face)
    eye(c, 37, 41, 3, face)
    mouth(c, 22, 49, 12, face)
    return c


def buzz_beetle(face, t=0):
    c = Canvas(S, S)
    # legs
    for x in (26, 36, 46):
        c.line(x, 48, x - 3, 56, 'g'); c.line(x - 3, 56, x - 5, 57, 'g')
    # wings buzzing (translucent look: light lines)
    if t % 2 == 0:
        c.poly([(34, 22), (54, 8), (58, 16), (44, 28)], 'C')
        c.line(36, 22, 55, 10, 'E')
    else:
        c.poly([(36, 24), (60, 20), (58, 28), (44, 30)], 'C')
        c.line(38, 25, 58, 22, 'E')
    c.ball(40, 38, 16, 12, 'abcd')                  # shell
    c.line(40, 27, 40, 50, 'c')                    # shell split
    for x, y in ((34, 33), (46, 35), (35, 43)):
        c.set(x, y, 'c'); c.set(x + 1, y, 'c')
    c.ball(20, 41, 9, 8, 'efg')                     # head
    # horn + mandibles
    c.poly([(14, 34), (6, 26), (9, 25), (17, 33)], 'f')
    if face == 'attack':
        c.line(13, 46, 5, 43, 'g'); c.line(13, 48, 6, 52, 'g')
    else:
        c.line(13, 46, 8, 47, 'g'); c.line(13, 48, 9, 50, 'g')
    eye(c, 17, 39, 3, face)
    return c


def grumble_toad(face, t=0):
    c = Canvas(S, S)
    c.ball(34, 44, 22, 14, 'abcd')                  # body
    c.ball(30, 49, 14, 8, 'efg')                    # belly
    c.ball(22, 30, 7, 6, 'abcd')                    # eye bumps
    c.ball(40, 29, 6, 6, 'abcd')
    eye(c, 21, 30, 4, face)
    eye(c, 40, 29, 3, face)
    # warts
    for x, y in ((46, 38), (50, 44), (40, 36)):
        c.set(x, y, 'c'); c.set(x + 1, y + 1, 'c')
    # feet
    c.ball(16, 56, 6, 3, 'bcd'); c.ball(48, 56, 7, 3, 'bcd')
    if face == 'attack':
        c.ellipse(20, 42, 9, 4, 'm', under=False)
        c.rect(2, 41, 14, 42, 'p')                 # tongue lash
        c.ball(4, 41, 3, 3, 'p')
    elif face == 'hurt':
        mouth(c, 13, 42, 16, face)
    else:
        c.line(12, 41, 30, 43, 'm')
        c.line(12, 41, 13, 40, 'm')
    return c


def clatter_bat(face, t=0):
    c = Canvas(S, S)
    up = (t % 2 == 0)
    wy = -10 if up else 8
    for side in (-1, 1):
        x0 = 32 + side * 6
        tip = (32 + side * 30, 26 + wy)
        pts = [(x0, 26), tip, (32 + side * 24, 34 + wy // 2), (32 + side * 16, 32), (32 + side * 10, 40)]
        c.poly(pts, 'f')
        c.line(x0, 26, tip[0], tip[1], 'g')
    c.ball(32, 34, 10, 10, 'abcd')
    # ears
    c.poly([(24, 28), (22, 16), (29, 25)], 'b'); c.poly([(36, 25), (40, 15), (41, 27)], 'c')
    eye(c, 27, 33, 3, face)
    eye(c, 36, 33, 2, face, brow=False)
    if face == 'attack':
        c.ellipse(30, 40, 4, 2, 'm', under=False)
    else:
        c.line(26, 39, 34, 39, 'm')
    c.set(27, 40, 'E'); c.set(32, 40, 'E')          # fangs
    # feet
    c.set(29, 45, 'g'); c.set(35, 45, 'g')
    return c


def mute_moth(face, t=0):
    c = Canvas(S, S)
    open_ = (t % 2 == 0)
    sp = 24 if open_ else 15
    for side in (-1, 1):
        x0 = 32 + side * 4
        c.poly([(x0, 22), (32 + side * (sp + 8), 12), (32 + side * (sp + 6), 30), (x0, 36)], 'f')
        c.poly([(x0, 34), (32 + side * (sp + 2), 40), (32 + side * (sp - 2), 50), (x0, 46)], 'f')
        c.line(32 + side * (sp + 8), 12, 32 + side * (sp + 6), 30, 'g')
        c.line(32 + side * (sp + 2), 40, 32 + side * (sp - 2), 50, 'g')
        c.line(x0, 24, 32 + side * (sp + 6), 14, 'e')
        cx = 32 + side * (sp // 2 + 6)
        c.ellipse(cx, 24, 3, 3, 'c', under=False)       # eye spots
        c.set(cx, 24, 'd')
        c.set(32 + side * (sp // 2 + 4), 43, 'g')
    c.ball(32, 36, 6, 13, 'abcd')                         # fuzzy body
    for y in range(26, 48, 4):
        c.set(30, y, 'a'); c.set(34, y + 2, 'c')
    # antennae
    c.line(30, 23, 24, 12, 'd'); c.line(34, 23, 39, 12, 'd')
    c.set(23, 11, 'b'); c.set(40, 11, 'b')
    eye(c, 29, 29, 2, face, brow=False)
    eye(c, 35, 29, 2, face, brow=False)
    if face == 'attack':
        for x, y in ((14, 30), (10, 38), (18, 44), (8, 24)):   # silencing dust
            c.set(x, y, 'E'); c.set(x + 1, y, 'e'); c.set(x, y + 1, 'e')
    return c


def rattle_wolf(face, t=0):
    c = Canvas(S, S)
    # tail with rattle beads
    c.poly([(50, 34), (60, 22), (62, 26), (53, 38)], 'c')
    for i, (x, y) in enumerate(((60, 20), (62, 16), (63, 12))):
        c.ball(x, y, 2, 2, 'efg' if i % 2 else 'abcd')
    # back legs, body, front legs
    c.poly([(44, 44), (50, 58), (46, 58), (40, 46)], 'd')
    c.poly([(22, 44), (24, 58), (20, 58), (17, 46)], 'd')
    c.ball(36, 38, 16, 9, 'abcd')
    c.poly([(46, 42), (52, 57), (47, 57), (42, 45)], 'c')
    c.poly([(26, 42), (28, 57), (23, 57), (21, 44)], 'c')
    for x in (23, 47):
        c.rect(x - 1, 57, x + 3, 58, 'g')
    # mane
    c.ball(24, 33, 8, 9, 'efg')
    # head + snout
    c.ball(17, 30, 8, 7, 'abcd')
    jaw = 3 if face == 'attack' else 0
    c.poly([(12, 27), (2, 31), (3, 34), (13, 35)], 'b')
    c.poly([(12, 35), (3, 35 + jaw), (4, 37 + jaw), (14, 38)], 'c')
    if jaw:
        c.poly([(12, 35), (4, 35), (4, 36 + jaw), (12, 37)], 'm')
        c.set(5, 35, 'E'); c.set(8, 35, 'E'); c.set(6, 36 + jaw, 'E')
    c.set(2, 31, 'O'); c.set(3, 31, 'O')            # nose
    # ears
    c.poly([(18, 24), (20, 14), (24, 25)], 'b'); c.poly([(14, 24), (14, 16), (18, 23)], 'c')
    eye(c, 14, 28, 2, face, brow=True)
    return c


def crackle_crab(face, t=0):
    c = Canvas(S, S)
    for i, x in enumerate((18, 24, 40, 46)):        # legs
        d = -1 if x < 32 else 1
        c.line(x, 48, x + d * 5, 54, 'c'); c.line(x + d * 5, 54, x + d * 6, 58, 'c')
    c.ball(32, 44, 18, 10, 'abcd')                  # shell
    for x in range(20, 46, 5):
        c.set(x, 38 + (x % 3), 'e')
    # eyestalks
    c.rect(26, 26, 27, 35, 'b'); c.rect(36, 27, 37, 35, 'c')
    c.ball(26, 25, 3, 3, 'abc'); c.ball(37, 26, 3, 3, 'abc')
    eye(c, 26, 25, 3, face, brow=False)
    eye(c, 37, 26, 3, face, brow=False)
    # claws (front claw snaps forward on attack)
    fx = -6 if face == 'attack' else 0
    for cx, cy, r in ((10 + fx, 34, 7), (54, 34, 6)):
        c.line(cx + (6 if cx < 32 else -6), cy + 4, 32 + (-12 if cx < 32 else 12), 44, 'c')
        c.ball(cx, cy, r, r - 1, 'abcd')
        c.poly([(cx - r, cy - 1), (cx - r - 3, cy - 6), (cx - 1, cy - 3)], 'e')
        c.line(cx - r, cy, cx - 1, cy, 'd')          # pincer gap
    # crackle sparks
    if face == 'attack' or t % 2:
        zig(c, [(4 + fx, 24), (7 + fx, 21), (5 + fx, 18)], 'Y')
    mouth(c, 28, 48, 7, face, teeth=False)
    return c


def echo_golem(face, t=0):
    c = Canvas(S, S)
    raise_ = face == 'attack'
    # back arm
    c.ball(50, 38, 6, 8, 'bcd')
    c.ball(51, 50, 6, 5, 'bcd')
    # legs
    c.ball(24, 55, 7, 5, 'abcd'); c.ball(42, 55, 7, 5, 'abcd')
    # body
    c.ball(33, 40, 16, 13, 'abcd')
    for x, y in ((28, 34), (38, 44), (24, 46)):     # cracks
        c.line(x, y, x + 3, y + 2, 'd')
    # head
    c.ball(30, 21, 10, 8, 'efg')
    c.poly([(30, 13), (33, 4), (36, 13)], 'C')      # crystal
    c.line(33, 6, 33, 12, 'E')
    # glowing eyes
    c.rect(23, 20, 25, 21, 'C' if face != 'hurt' else 'g')
    c.rect(31, 20, 33, 21, 'C' if face != 'hurt' else 'g')
    if face == 'attack':
        c.line(22, 18, 26, 19, 'O'); c.line(30, 19, 34, 18, 'O')
    c.line(24, 26, 32, 26, 'd')                      # mouth slit
    # front arm (raised for the slam)
    if raise_:
        c.ball(16, 28, 6, 7, 'abcd'); c.ball(12, 14, 8, 7, 'abcd')
    else:
        c.ball(16, 38, 6, 8, 'abcd'); c.ball(13, 51, 8, 6, 'abcd')
    return c


def feedback_wyrm(face, t=0):
    c = Canvas(S, S)
    # tail-to-neck chain of segments (S curve), sways with t
    sw = (0, 1, 0, -1)[t % 4]
    segs = [(56, 54, 4), (52, 50, 5), (47, 50, 6), (42, 53, 7), (35, 54, 8),
            (28, 50, 8), (25, 43, 7), (26, 36, 7), (28, 30, 6)]
    for i, (x, y, r) in enumerate(segs):
        c.ball(x, y + (sw if i < 5 else 0), r, r, 'abcd')
        if i in (3, 5, 7):
            c.poly([(x, y - r + 1), (x + 3, y - r - 5), (x + 5, y - r + 2)], 'f')   # fins
    for x, y, r in segs[4:8]:                          # belly plates
        c.ball(x - r // 2, y + 1, r // 2, r // 2 + 1, 'efg')
    # head
    hx, hy = (20, 24) if face != 'attack' else (15, 26)
    c.ball(hx + 4, hy, 9, 7, 'abcd')
    c.poly([(hx + 6, hy - 6), (hx + 16, hy - 14), (hx + 11, hy - 4)], 'e')     # horn
    jaw = 4 if face == 'attack' else 1
    c.poly([(hx - 1, hy - 2), (hx - 9, hy + 1), (hx - 8, hy + 3), (hx + 2, hy + 3)], 'b')
    c.poly([(hx + 1, hy + 4), (hx - 8, hy + 3 + jaw), (hx - 7, hy + 5 + jaw), (hx + 4, hy + 7)], 'c')
    if face == 'attack':
        c.poly([(hx + 1, hy + 3), (hx - 7, hy + 3), (hx - 7, hy + 3 + jaw), (hx + 1, hy + 5)], 'm')
        for r in (5, 9):                             # feedback rings
            for a in range(-50, 51, 12):
                rad = math.radians(180 + a)
                c.set(int(hx - 10 + r * math.cos(rad)), int(hy + 4 + r * math.sin(rad)), 'Y')
    eye(c, hx + 2, hy - 2, 2, face)
    return c


def noise_king(face, t=0):
    K = 96
    c = Canvas(K, K)
    # cape
    c.poly([(48, 30), (86, 92), (10, 92)], 'c')
    c.poly([(48, 30), (70, 92), (26, 92)], 'b')
    c.line(48, 34, 48, 92, 'd')
    # sceptre: a speaker horn on a pole (front hand)
    up = face == 'attack'
    px, py = (14, 22) if up else (12, 44)
    c.rect(px, py + 6, px + 1, py + 46, 'y')
    c.poly([(px - 7, py - 6), (px + 8, py - 6), (px + 3, py + 6), (px - 2, py + 6)], 'Y')
    c.ellipse(px, py - 6, 7, 2, 'm', under=False)
    c.ball(px + 2, py + 22 if not up else py + 14, 5, 4, 'abcd')     # hand
    # head / hood
    c.ball(48, 38, 20, 18, 'abcd')
    c.ball(48, 42, 15, 12, 'cdd')                    # dark face hollow
    # crown
    c.poly([(30, 26), (32, 8), (39, 18), (48, 4), (57, 18), (64, 8), (66, 26)], 'Y')
    c.rect(30, 22, 66, 26, 'y')
    for x in (32, 48, 64):
        c.ball(x, 9 if x != 48 else 5, 2, 2, 'eef')
    c.ball(48, 24, 2, 2, 'eff')
    # eyes glow pink
    if face == 'hurt':
        c.line(38, 37, 43, 40, 'e'); c.line(38, 41, 43, 38, 'e')
        c.line(53, 37, 58, 40, 'e'); c.line(53, 41, 58, 38, 'e')
    else:
        c.ellipse(40, 39, 3, 2, 'e', under=False); c.ellipse(56, 39, 3, 2, 'e', under=False)
        c.set(39, 39, 'E'); c.set(55, 39, 'E')
        if face == 'attack':
            c.line(35, 34, 44, 37, 'O'); c.line(52, 37, 61, 34, 'O')
    # speaker-grill mouth
    my = 47
    c.rect(38, my, 58, my + (8 if face == 'attack' else 6), 'O')
    for i, x in enumerate(range(40, 58, 3)):
        h = (2, 4, 6, 3, 5, 2)[(i + t) % 6]
        c.rect(x, my + 7 - h if face != 'attack' else my + 1, x + 1, my + 6, 'f')
    # back hand
    c.ball(80, 66, 5, 4, 'bcd')
    if face == 'attack':
        for r in (12, 18, 24):                       # noise waves
            for a in range(-40, 41, 8):
                rad = math.radians(180 + a)
                c.set(int(px - 2 + r * math.cos(rad) * 0.6), int(py - 6 + r * math.sin(rad)), 'e')
    return c


DRAW = {k: globals()[k] for k in ('static_slime', 'buzz_beetle', 'grumble_toad', 'clatter_bat',
                                 'mute_moth', 'rattle_wolf', 'crackle_crab', 'echo_golem',
                                 'feedback_wyrm', 'noise_king')}
FLYERS = {'clatter_bat', 'mute_moth'}


# ------------------------------------------------------------ animations

def ol(c):
    return c.outline('O')


def monster_sheet(key, name, c1, c2):
    draw = DRAW[key]
    pal = palette(c1, c2, key)
    size = 96 if key == 'noise_king' else S
    f = lambda face='idle', t=0: draw(face, t)
    s = Sheet(key, pal, (size, size))
    if key in FLYERS:
        idle = [(ol(f('idle', 0).shifted(0, -2)), 160), (ol(f('idle', 1)), 160),
                (ol(f('idle', 0).shifted(0, 1)), 160), (ol(f('idle', 1)), 160)]
    else:
        idle = [(ol(f('idle', 0)), 260), (ol(f('idle', 1).squashed(1)), 220),
                (ol(f('idle', 2).squashed(2)), 260), (ol(f('idle', 3).squashed(1)), 220)]
    s.add('idle', idle)
    k = size // 64
    s.add('attack', [
        (ol(f('attack', 0).shifted(3 * k, 0).squashed(2 * k)), 180),   # wind-up
        (ol(f('attack', 1).shifted(-5 * k, 0)), 90),                   # lunge
        (ol(f('attack', 2).shifted(-4 * k, 0)), 160),                  # hit
        (ol(f('idle', 3).shifted(-2 * k, 0)), 140),                    # recover
    ])
    hurt = f('hurt', 0)
    s.add('hurt', [
        (ol(hurt.flashed('E')), 70),
        (ol(hurt.shifted(4 * k, 0)), 160),
        (ol(hurt.shifted(2 * k, 0)), 160),
    ])
    s.add('defeat', [
        (ol(hurt.flashed('E')), 80),
        (ol(hurt.copy()), 120),
        (ol(hurt.flashed('e')), 80),
    ] + [(ol(hurt.dissolve(t2)), 100) for t2 in (0.25, 0.5, 0.75, 0.94)])
    return s


def sheets():
    return [monster_sheet(key, name, c1, c2) for _, key, name, c1, c2 in MONSTERS]


def build(outdir):
    out = {}
    for s in sheets():
        out[s.name] = s.export(outdir, scale=4 if s.size[0] > 64 else 5)['lint']['colors_used']
    return out
