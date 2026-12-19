"""World maps for worlds 2-8: 250x150 pixel art, shown at 1000x600.

Each map follows its world's node layout (the same LAYOUTS as js/worlds.js):
the ground is split into the world's three areas (each pixel belongs to the
nearest battle node's area), every area gets its own ground and props, the
guardian gets a landmark, and a sandy road joins the nodes in order. Props
keep clear of the road and the nodes so the game's circles stay readable."""
import math
import random

from pixel import Palette, Canvas, hue_ramp, shape

MW, MH = 250, 150
LAYOUTS = [
    [[90, 500], [210, 430], [300, 330], [420, 420], [520, 330], [600, 220], [700, 300], [800, 380], [890, 280], [860, 110]],
    [[80, 150], [200, 230], [310, 160], [420, 260], [520, 360], [450, 480], [600, 520], [720, 430], [840, 500], [910, 320]],
    [[100, 320], [220, 420], [330, 330], [430, 200], [540, 130], [650, 220], [720, 360], [820, 450], [910, 370], [870, 170]],
]


def mkpal(name, groups):
    cols, ramps = {'O': '#1d1627', 'W': '#ffffff', 'Q': '#2a1f38'}, {}
    for letters, base in groups.items():
        if isinstance(base, list):
            cols.update(dict(zip(letters, base)))
        else:
            cols.update(dict(zip(letters, hue_ramp(base, 1, len(letters) - 2, 16))))
        ramps[letters] = letters
    # road
    cols.update({'1': '#f5deb3', '2': '#d9b77e', '3': '#a07a4a'})
    return Palette(cols, ramps=ramps, name=name)


def seg_dist(px, py, a, b):
    ax, ay = a; bx, by = b
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy or 1
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


class Map:
    def __init__(self, layout, seed):
        self.c = Canvas(MW, MH)
        self.r = random.Random(seed)
        self.nodes = [(x / 4, y / 4) for x, y in LAYOUTS[layout]]
        self.road = list(zip(self.nodes, self.nodes[1:]))
        self.taken = set()

    def area_of(self, x, y):
        """0-2 for the areas, 3 for the guardian's lair."""
        wob = 5 * math.sin(x / 9.0 + y / 13.0) + 3 * math.sin(y / 5.0 - x / 17.0)
        best, bi = 1e9, 0
        for i, (nx, ny) in enumerate(self.nodes):
            d = math.hypot(x - nx, y - ny) - (8 if i == 9 else 0)
            if d < best:
                best, bi = d + 0, i
        d2 = math.hypot(x + wob - self.nodes[bi][0], y - wob - self.nodes[bi][1])
        return 3 if bi == 9 and d2 < 26 else min(2, bi // 3) if bi < 9 else 2

    def road_d(self, x, y):
        return min(seg_dist(x, y, a, b) for a, b in self.road)

    def free(self, x, y, rr=4, road=5):
        if self.road_d(x, y) < road:
            return False
        if any(math.hypot(x - nx, y - ny) < 9 for nx, ny in self.nodes):
            return False
        return not any((x + dx, y + dy) in self.taken for dx in range(-rr, rr + 1) for dy in range(-rr, rr + 1))

    def claim(self, x, y, rr=3):
        for dx in range(-rr, rr + 1):
            for dy in range(-rr, rr + 1):
                self.taken.add((x + dx, y + dy))

    def fill(self, grounds):
        """grounds[area] = (base, speck1, speck2, density)."""
        r, c = self.r, self.c
        self.area = [[self.area_of(x, y) for x in range(MW)] for y in range(MH)]
        for y in range(MH):
            for x in range(MW):
                a = self.area[y][x]
                base, s1, s2, dens = grounds[a][:4]
                v = r.random()
                c.set(x, y, s1 if v < dens else s2 if v < dens * 1.6 else base)
        # area borders: a dark 1px line where areas meet
        for y in range(1, MH - 1):
            for x in range(1, MW - 1):
                a = min(2, self.area[y][x])
                if min(2, self.area[y + 1][x]) != a or min(2, self.area[y][x + 1]) != a:
                    c.set(x, y, grounds[a][4] if len(grounds[a]) > 4 else 'Q')

    def water(self, pts, deep='k', mid='l', light='m', shore='n'):
        m = shape(MW, MH, pts=pts, smooth_n=2).mask()
        c, r = self.c, self.r
        for (x, y) in m:
            edge = any((x + dx, y + dy) not in m for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)))
            c.set(x, y, light if edge else (mid if (x // 3 + y // 2) % 7 == 0 else deep))
            self.taken.add((x, y))
        for (x, y) in m:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + dx, y + dy) not in m:
                    c.set(x + dx, y + dy, shore)
        for _ in range(len(m) // 40):
            x, y = r.choice(list(m))
            if all((x + k, y) in m for k in range(4)):
                c.line(x, y, x + 3, y, light)

    def draw_road(self):
        c = self.c
        for y in range(MH):
            for x in range(MW):
                d = self.road_d(x, y)
                if d < 1.6:
                    c.set(x, y, '1' if (x + y) % 5 else '2')
                elif d < 2.6:
                    c.set(x, y, '3')

    def scatter(self, area, n, fn, rr=4, tries=4000):
        r, placed = self.r, 0
        for _ in range(tries):
            if placed >= n:
                break
            x, y = r.randrange(4, MW - 4), r.randrange(6, MH - 3)
            if self.area[y][x] != area or not self.free(x, y, rr):
                continue
            fn(self.c, x, y, r)
            self.claim(x, y, rr)
            placed += 1

    def image(self, pal):
        return self.c.to_image(pal).resize((MW * 4, MH * 4), 0)

    def keep_clear(self, x, y, rr):
        self.claim(int(x), int(y), rr)


# ---------------------------------------------------------------- props
def pine(c, x, y, r, ramp='EFGH'):
    for k, w in enumerate((1, 2, 3, 4)):
        c.rect(x - w, y - 8 + k * 2, x + w, y - 7 + k * 2, ramp[min(3, k)])
    c.set(x - 1, y - 8, ramp[0]); c.rect(x, y - 1, x, y, 'Q')


def bamboo_tuft(c, x, y, r):
    for k in range(-2, 3):
        h = 8 + r.randrange(4)
        col = 'EFG'[(k + 2) % 3]
        c.line(x + k * 2, y, x + k * 2, y - h, col)
        c.set(x + k * 2, y - h // 2, 'H')
        c.set(x + k * 2 + 1, y - h + 1, 'F'); c.set(x + k * 2 - 1, y - h + 2, 'F')


def mini_torii(c, x, y, r):
    c.rect(x - 3, y - 6, x + 3, y - 6, 'T'); c.rect(x - 4, y - 7, x + 4, y - 7, 'O')
    c.line(x - 2, y - 5, x - 2, y, 'U'); c.line(x + 2, y - 5, x + 2, y, 'U'); c.rect(x - 2, y - 4, x + 2, y - 4, 'V')


def stone_lantern(c, x, y, r):
    c.rect(x - 1, y - 2, x + 1, y, 'w'); c.rect(x - 2, y - 5, x + 2, y - 3, 'v'); c.set(x, y - 4, 's')
    c.poly([(x - 3, y - 5), (x + 3, y - 5), (x, y - 8)], 'v')


def pagoda(c, x, y):
    for t in range(4):
        w = 9 - t * 2
        yy = y - t * 7
        c.rect(x - w + 2, yy - 4, x + w - 2, yy, 'Y')
        c.rect(x - w + 3, yy - 3, x - w + 3, yy - 2, 's'); c.rect(x + w - 3, yy - 3, x + w - 3, yy - 2, 's')
        c.poly([(x - w - 2, yy - 4), (x + w + 2, yy - 4), (x + w - 1, yy - 7), (x - w + 1, yy - 7)], 'T')
        c.set(x - w - 3, yy - 5, 'T'); c.set(x + w + 3, yy - 5, 'T')
    c.line(x, y - 28, x, y - 33, 'O')


def sakura(c, x, y, r):
    c.rect(x, y - 2, x, y, 'Q')
    c.ellipse(x, y - 5, 3, 3, 'p', under=False); c.set(x - 1, y - 6, 'q'); c.set(x + 1, y - 4, 'r')


# ---------------------------------------------------------------- worlds
def map_bamboo():
    P = mkpal('map_bamboo', {
        'abcd': '#f0d39a',      # sand
        'efgh': '#6cc06a',      # grove grass
        'ijj': '#2f6a5a',       # shrine moss
        'klmn': ['#2f5f9e', '#3d78b8', '#7cc0e8', '#f7e7b8'],   # sea
        'EFGH': '#4aa65a',      # bamboo / pines
        'TUV': ['#e0453a', '#c0392b', '#8a2a22'],
        'Y': ['#2a2440'], 's': ['#ffd97a'], 'vw': ['#d8d2f0', '#9a96b8'],
        'pqr': ['#ffb7d0', '#ffffff', '#e889aa'],
    })
    m = Map(1, 21)
    m.fill([('a', 'b', 'c', .12, 'd'), ('e', 'f', 'g', .16, 'h'), ('i', 'j', 'h', .14, 'Q'), ('i', 'j', 'j', .14, 'Q')])
    # the sea along the top-left and bottom edges
    m.water([(-5, -5), (70, -5), (58, 14), (30, 22), (-5, 30)])
    m.water([(-5, 150), (-5, 112), (40, 104), (80, 118), (96, 155)])
    m.draw_road()
    m.keep_clear(m.nodes[9][0], m.nodes[9][1] - 20, 14)
    m.scatter(0, 18, pine, rr=4)
    m.scatter(0, 4, mini_torii, rr=5)
    m.scatter(1, 70, bamboo_tuft, rr=3)
    m.scatter(2, 14, stone_lantern, rr=4)
    m.scatter(2, 10, sakura, rr=4)
    bx, by = m.nodes[9]
    pagoda(m.c, int(bx), int(by) - 9)
    return m.image(P)


def tower_block(c, x, y, r, ramp='EFG', lit='s'):
    w, h = r.randrange(3, 6), r.randrange(6, 14)
    c.rect(x - w, y - h, x + w, y, ramp[1]); c.rect(x + w - 1, y - h, x + w, y, ramp[2]); c.rect(x - w, y - h, x + w, y - h, ramp[0])
    for yy in range(y - h + 2, y - 1, 2):
        for xx in range(x - w + 1, x + w - 1, 2):
            if r.random() < .45:
                c.set(xx, yy, lit)


def lamp(c, x, y, r):
    c.line(x, y - 6, x, y, 'Q'); c.rect(x - 1, y - 7, x + 1, y - 7, 's'); c.set(x, y - 8, 't')


def club(c, x, y, r):
    col = r.choice('vy')
    c.rect(x - 5, y - 7, x + 5, y, 'I'); c.rect(x + 4, y - 7, x + 5, y, 'J'); c.rect(x - 5, y - 7, x + 5, y - 7, 'H')
    c.rect(x - 4, y - 5, x + 4, y - 4, col); c.rect(x - 1, y - 2, x + 1, y, 'Q')


def water_tank(c, x, y, r):
    c.rect(x - 2, y - 6, x + 2, y - 2, 'L'); c.rect(x + 1, y - 6, x + 2, y - 2, 'M')
    c.poly([(x - 3, y - 6), (x + 3, y - 6), (x, y - 9)], 'K'); c.line(x - 2, y - 1, x - 2, y, 'Q'); c.line(x + 2, y - 1, x + 2, y, 'Q')


def moon_tower(c, x, y):
    c.rect(x - 4, y - 30, x + 4, y, 'E'); c.rect(x + 2, y - 30, x + 4, y, 'G'); c.rect(x - 4, y - 30, x + 4, y - 30, 'H')
    for yy in range(y - 27, y - 2, 3):
        c.set(x - 2, yy, 's'); c.set(x, yy, 's')
    c.line(x, y - 31, x, y - 38, 'Q')
    c.ellipse(x - 14, y - 22, 6, 6, 'u', under=False)
    for px in range(x - 21, x - 6):
        for py in range(y - 29, y - 14):
            if (px - x + 11) ** 2 + (py - y + 24) ** 2 <= 22 and c.get(px, py) == 'u':
                c.set(px, py, 'k')


def map_neon():
    P = mkpal('map_neon', {
        'abcd': '#3a3456',      # asphalt
        'efgh': '#5a3a7a',      # club plaza
        'ijkl': '#6a5a8a',      # roof tiles
        'opqr': ['#1f3a6e', '#2c5698', '#5ec8f0', '#8a86b0'],   # canal
        'EFGH': '#4a4680',      # towers
        'IJ': ['#3a2850', '#24183a'], 'H': ['#7a5aa8'],
        'KLM': '#9a96b8',
        's': ['#ffd97a'], 't': ['#fff3c0'], 'u': ['#fff6dc'], 'Z': ['#2a2450'],
        'vy': ['#ff5ec4', '#5ef0ff'],
    })
    m = Map(2, 33)
    m.fill([('a', 'b', 'c', .1, 'd'), ('e', 'f', 'g', .14, 'h'), ('i', 'j', 'k', .14, 'l'), ('i', 'j', 'k', .14, 'l')])
    m.water([(-5, 112), (60, 118), (120, 132), (150, 155), (-5, 155)], 'o', 'p', 'q', 'r')
    m.draw_road()
    m.keep_clear(m.nodes[9][0], m.nodes[9][1] - 20, 14)
    m.scatter(0, 40, tower_block, rr=4)
    m.scatter(0, 16, lamp, rr=3)
    m.scatter(1, 22, club, rr=6)
    m.scatter(1, 14, lamp, rr=3)
    m.scatter(2, 30, water_tank, rr=4)
    m.scatter(2, 14, tower_block, rr=4)
    bx, by = m.nodes[9]
    moon_tower(m.c, int(bx) + 2, int(by) - 9)
    return m.image(P)


def palm_tree(c, x, y, r):
    c.line(x, y, x + 1, y - 6, 'K'); c.set(x, y - 3, 'L')
    for dx, dy in ((-3, 1), (-2, -1), (0, -2), (2, -1), (3, 1)):
        c.line(x + 1, y - 7, x + 1 + dx, y - 7 + dy, 'E')
    c.set(x + 1, y - 7, 'F')


def stall(c, x, y, r):
    a, b = r.choice((('T', 'U'), ('V', 'U'), ('T', 'V')))
    for k in range(-4, 5):
        c.line(x + k, y - 6, x + k, y - 5, a if (k + 4) // 2 % 2 == 0 else b)
    c.rect(x - 4, y - 4, x + 4, y, 'K'); c.rect(x - 3, y - 4, x + 3, y - 4, 'L')
    c.set(x - 2, y - 5, 'W')


def house(c, x, y, r):
    ramp = r.choice(('EFG', 'TUV'))
    col = r.choice('gTV')
    c.rect(x - 3, y - 5, x + 3, y, col); c.rect(x + 2, y - 5, x + 3, y, 'Q')
    c.poly([(x - 4, y - 5), (x + 4, y - 5), (x, y - 9)], 'U'); c.set(x, y - 2, 'Q'); c.set(x, y - 1, 'Q')


def reef_coral(c, x, y, r):
    col = r.choice('pqT')
    c.line(x, y, x, y - 4, col); c.line(x, y - 2, x - 2, y - 4, col); c.line(x, y - 3, x + 2, y - 6, col)
    c.set(x - 2, y - 5, 'W')


def coral_isle(c, x, y):
    c.ellipse(x, y, 14, 6, 'a', under=False); c.ellipse(x, y - 1, 12, 4, 'b', under=False)
    for k, (dx, h) in enumerate(((-7, 10), (-2, 16), (4, 12), (8, 8))):
        col = 'pq'[k % 2]
        c.rect(x + dx, y - h, x + dx + 1, y - 1, col)
        c.line(x + dx, y - h // 2, x + dx - 3, y - h // 2 - 4, col); c.line(x + dx + 1, y - h + 3, x + dx + 4, y - h - 1, col)


def map_coast():
    P = mkpal('map_coast', {
        'abcd': '#f7d98a',      # sand
        'efgh': '#d8946a',      # plaza tiles
        'ij': ['#5ad0c8', '#3fb8b8'],    # shallows / reef
        'klmn': ['#2f6fb8', '#3d88cc', '#8fe0ff', '#fff0c8'],   # sea
        'EF': ['#2f9a5a', '#5ac46a'], 'KL': ['#8a5a3a', '#b07a4a'],
        'TUV': ['#ff4d6d', '#ffffff', '#3a7fe0'], 'g': ['#ffcf6a'],
        'pq': ['#ff7aa8', '#ffb04a'],
    })
    m = Map(0, 44)
    m.fill([('a', 'b', 'c', .12, 'd'), ('e', 'f', 'g', .1, 'h'), ('i', 'j', 'm', .1, 'j'), ('i', 'j', 'm', .1, 'j')])
    m.water([(140, 155), (150, 136), (200, 128), (255, 120), (255, 155)])
    m.water([(-5, -5), (90, -5), (76, 14), (40, 24), (-5, 20)])
    m.draw_road()
    m.keep_clear(m.nodes[9][0], m.nodes[9][1] - 16, 12)
    m.scatter(0, 22, palm_tree, rr=4)
    m.scatter(1, 14, stall, rr=5)
    m.scatter(1, 14, house, rr=5)
    m.scatter(2, 50, reef_coral, rr=3)
    bx, by = m.nodes[9]
    coral_isle(m.c, int(bx), int(by) - 8)
    return m.image(P)


def rock(c, x, y, r):
    w = r.randrange(2, 5)
    c.ellipse(x, y - w + 1, w + 1, w, 'Q', under=False)
    c.ellipse(x, y - w + 1, w, w - 1, 'F', under=False)
    c.ellipse(x - 1, y - w, max(1, w - 2), max(1, w - 2), 'E', under=False); c.set(x - w // 2, y - w - 1 + 1, 'G')


def dead_tree(c, x, y, r):
    c.line(x, y, x, y - 6, 'Q'); c.line(x, y - 4, x - 2, y - 6, 'Q'); c.line(x, y - 3, x + 2, y - 5, 'Q')


def amp_stack(c, x, y, r):
    c.rect(x - 2, y - 7, x + 2, y, 'K'); c.rect(x + 1, y - 7, x + 2, y, 'Q')
    c.set(x - 1, y - 5, 'L'); c.set(x - 1, y - 2, 'L')


def vent(c, x, y, r):
    c.ellipse(x, y - 1, 2, 1, 'Q', under=False); c.set(x, y - 1, 'T'); c.set(x, y - 3, 'g'); c.set(x + 1, y - 5, 'g')


def volcano_cone(c, x, y):
    c.poly([(x - 24, y), (x - 5, y - 30), (x + 5, y - 30), (x + 24, y)], 'E')
    c.poly([(x, y), (x - 5, y - 30), (x + 5, y - 30), (x + 24, y)], 'F')
    c.rect(x - 5, y - 31, x + 5, y - 30, 'T')
    for k in (-3, -1, 1, 3):
        c.line(x + k, y - 30, x + k * 3, y - 4, 'TU'[k % 2])
    for k in range(4):
        c.ellipse(x + k * 2, y - 29 - k * 4, 2 + k // 2, 2, 'g', under=False)


def map_volcano():
    P = mkpal('map_volcano', {
        'abcd': '#6a5a58',      # ash
        'efgh': '#3a2c32',      # black rock
        'ijkl': '#7a3a36',      # crater red earth
        'opqr': ['#ff6a2a', '#ffb347', '#fff0a0', '#2a1a1a'],   # lava
        'EFG': ['#5a4a4a', '#3a2e2e', '#8a7a76'],
        'KL': ['#2a2a32', '#8a8a96'], 'TU': ['#ffcf5a', '#ff8a3a'], 'g': ['#9a8a8e'],
    })
    m = Map(1, 55)
    m.fill([('a', 'b', 'c', .12, 'd'), ('e', 'f', 'g', .12, 'h'), ('i', 'j', 'k', .12, 'l'), ('i', 'j', 'k', .12, 'l')])
    m.water([(150, 30), (190, 14), (220, 26), (204, 52), (170, 50)], 'o', 'p', 'q', 'r')
    m.water([(-5, 70), (30, 76), (44, 100), (20, 120), (-5, 118)], 'o', 'p', 'q', 'r')
    # lava rivers through the black rock
    for x0 in (112, 140):
        for y in range(0, MH):
            x = int(x0 + 6 * math.sin(y / 11.0))
            if m.road_d(x, y) > 3:
                m.c.rect(x, y, x + 1, y, 'op'[(y // 4) % 2]); m.taken.update({(x, y), (x + 1, y)})
    m.draw_road()
    m.keep_clear(m.nodes[9][0], m.nodes[9][1] - 16, 14)
    m.scatter(0, 34, rock, rr=5)
    m.scatter(0, 14, dead_tree, rr=4)
    m.scatter(1, 22, vent, rr=4)
    m.scatter(1, 20, rock, rr=5)
    m.scatter(2, 18, amp_stack, rr=5)
    m.scatter(2, 10, vent, rr=4)
    bx, by = m.nodes[9]
    volcano_cone(m.c, int(bx), int(by) - 8)
    return m.image(P)


def snowy_pine(c, x, y, r):
    for k, w in enumerate((1, 2, 3, 4)):
        c.rect(x - w, y - 8 + k * 2, x + w, y - 7 + k * 2, 'E' if k % 2 else 'F')
        c.rect(x - w, y - 8 + k * 2, x - w + 1, y - 8 + k * 2, 'W')
    c.set(x, y - 9, 'W'); c.rect(x, y - 1, x, y, 'Q')


def ice_spire(c, x, y, r):
    h = r.randrange(5, 9)
    c.poly([(x - 3, y), (x, y - h - 1), (x + 3, y)], 'o')
    c.poly([(x - 2, y), (x, y - h), (x + 2, y)], 'p'); c.line(x - 1, y - 1, x, y - h + 1, 'q'); c.set(x - 1, y - 2, 'W')


def bell_tower(c, x, y, r):
    c.rect(x - 2, y - 9, x + 2, y, 'G'); c.rect(x + 1, y - 9, x + 2, y, 'H'); c.poly([(x - 3, y - 9), (x + 3, y - 9), (x, y - 13)], 'H')
    c.set(x, y - 6, 'T'); c.set(x, y - 5, 'T')


def cathedral(c, x, y):
    c.rect(x - 14, y - 14, x + 14, y, 'G'); c.rect(x + 10, y - 14, x + 14, y, 'H')
    c.poly([(x - 16, y - 14), (x, y - 22), (x + 16, y - 14)], 'H')
    for tx in (x - 12, x + 12):
        c.rect(tx - 3, y - 26, tx + 3, y - 14, 'G'); c.poly([(tx - 4, y - 26), (tx, y - 34), (tx + 4, y - 26)], 'H'); c.set(tx, y - 35, 'W')
    c.ellipse(x, y - 9, 3, 3, 'K', under=False); c.rect(x - 2, y - 4, x + 2, y, 'Q')
    for wx in (x - 8, x + 6):
        c.rect(wx, y - 10, wx + 1, y - 5, 'K')


def map_frost():
    P = mkpal('map_frost', {
        'abcd': '#eef6ff',      # snow
        'efgh': '#bcd6ee',      # ice field
        'ijkl': '#8a96b8',      # stone court
        'opqr': ['#4a7ab8', '#6a9ad4', '#e8f8ff', '#ffffff'],   # frozen lake
        'EF': ['#2f6a6a', '#3f8a7a'], 'GH': ['#8a9ab8', '#5a6a8a'], 'KL': ['#9fd6ff', '#e8f8ff'], 'T': ['#e0a84a'],
    })
    m = Map(2, 66)
    m.fill([('a', 'b', 'c', .1, 'd'), ('e', 'f', 'g', .1, 'h'), ('i', 'j', 'k', .12, 'l'), ('i', 'j', 'k', .12, 'l')])
    m.water([(-5, 100), (40, 106), (70, 130), (60, 155), (-5, 155)], 'o', 'p', 'q', 'r')
    m.water([(176, 120), (220, 110), (255, 116), (255, 155), (190, 155)], 'o', 'p', 'q', 'r')
    m.draw_road()
    m.keep_clear(m.nodes[9][0], m.nodes[9][1] - 18, 16)
    m.scatter(0, 50, snowy_pine, rr=4)
    m.scatter(1, 34, ice_spire, rr=4)
    m.scatter(1, 8, snowy_pine, rr=4)
    m.scatter(2, 12, bell_tower, rr=6)
    m.scatter(2, 14, ice_spire, rr=4)
    bx, by = m.nodes[9]
    cathedral(m.c, int(bx), int(by) - 9)
    return m.image(P)


def block_tree(c, x, y, r):
    c.rect(x, y - 3, x, y, 'Q'); c.rect(x - 3, y - 8, x + 3, y - 4, 'E'); c.rect(x - 3, y - 8, x - 1, y - 7, 'F')


def chip(c, x, y, r):
    c.rect(x - 3, y - 4, x + 3, y, 'G'); c.rect(x - 3, y - 4, x + 3, y - 4, 'H')
    for k in range(-2, 3, 2):
        c.set(x + k, y - 5, 'K'); c.set(x + k, y + 1, 'K')
    c.set(x - 2, y - 2, r.choice('TP'))


def tower(c, x, y, r):
    h = r.randrange(7, 13)
    c.rect(x - 2, y - h, x + 2, y, 'G'); c.rect(x + 1, y - h, x + 2, y, 'Q')
    for yy in range(y - h + 2, y - 1, 2):
        c.set(x - 1, yy, r.choice('TPK'))


def star_pad(c, x, y, r):
    c.set(x, y - 2, 'T'); c.set(x - 1, y - 2, 'U'); c.set(x + 1, y - 2, 'U'); c.set(x, y - 3, 'U'); c.set(x, y - 1, 'U')


def mecha_tower(c, x, y):
    c.rect(x - 8, y - 22, x + 8, y, 'G'); c.rect(x + 5, y - 22, x + 8, y, 'Q')
    c.rect(x - 6, y - 18, x + 6, y - 12, 'Q'); c.rect(x - 5, y - 16, x + 5, y - 15, 'K')
    c.rect(x - 4, y - 28, x + 4, y - 22, 'H'); c.line(x, y - 28, x, y - 34, 'K'); c.set(x, y - 35, 'P')
    for k in range(-6, 7, 4):
        c.rect(x + k, y - 9, x + k + 1, y - 4, 'T')


def map_arcade():
    P = mkpal('map_arcade', {
        'abcd': '#5ac46a',      # pixel plains
        'efgh': '#1a3a4a',      # circuit board
        'ijkl': '#3a3a6a',      # starship deck
        'opqr': ['#140e3a', '#241a5a', '#7a8aff', '#3a3a6a'],   # space void
        'EF': ['#2f8a4a', '#7aff8a'], 'GH': ['#3a4a6a', '#5a6a8a'],
        'K': ['#2ee6a6'], 'T': ['#ffe14d'], 'U': ['#fff6c8'], 'P': ['#ff5ec4'],
    })
    m = Map(0, 77)
    m.fill([('a', 'b', 'c', .1, 'd'), ('e', 'f', 'g', .08, 'h'), ('i', 'j', 'k', .08, 'l'), ('i', 'j', 'k', .08, 'l')])
    # plains get a tile grid, the board gets traces
    for y in range(MH):
        for x in range(MW):
            a = m.area[y][x]
            if a == 0 and (x % 8 == 0 or y % 8 == 0):
                m.c.set(x, y, 'c')
            if a == 1 and ((y % 10 == 0 and (x // 7) % 3) or (x % 14 == 0 and (y // 5) % 2)):
                m.c.set(x, y, 'K')
    m.water([(150, 155), (170, 128), (210, 120), (255, 130), (255, 155)], 'o', 'p', 'q', 'r')
    m.water([(-5, -5), (60, -5), (40, 18), (-5, 24)], 'o', 'p', 'q', 'r')
    m.draw_road()
    m.keep_clear(m.nodes[9][0] + 19, m.nodes[9][1] + 2, 12)
    m.scatter(0, 34, block_tree, rr=4)
    m.scatter(1, 26, chip, rr=5)
    m.scatter(1, 10, tower, rr=4)
    m.scatter(2, 20, tower, rr=4)
    m.scatter(2, 24, star_pad, rr=3)
    bx, by = m.nodes[9]
    mecha_tower(m.c, int(bx) + 19, int(by) + 10)
    return m.image(P)


def spike_rock(c, x, y, r):
    h = r.randrange(5, 9)
    c.poly([(x - 3, y), (x, y - h), (x + 3, y)], 'E'); c.line(x, y - h, x + 2, y, 'F')


def dead_tree2(c, x, y, r):
    c.line(x, y, x, y - 7, 'Q'); c.line(x, y - 5, x - 3, y - 8, 'Q'); c.line(x, y - 4, x + 3, y - 7, 'Q')


def statue(c, x, y, r):
    c.rect(x - 2, y - 2, x + 2, y, 'F'); c.rect(x - 1, y - 7, x + 1, y - 3, 'E'); c.set(x, y - 8, 'E'); c.set(x, y - 5, 'P')


def torch(c, x, y, r):
    c.line(x, y - 4, x, y, 'Q'); c.rect(x - 1, y - 6, x + 1, y - 5, 'T'); c.set(x, y - 7, 'U')


def noise_castle(c, x, y):
    c.rect(x - 20, y - 18, x + 20, y, 'E'); c.rect(x + 14, y - 18, x + 20, y, 'F')
    for k in range(-20, 21, 5):
        c.rect(x + k, y - 21, x + k + 2, y - 18, 'E')
    for tx, h in ((x - 18, 30), (x, 38), (x + 18, 30)):
        c.rect(tx - 4, y - h, tx + 4, y - 18, 'E'); c.rect(tx + 2, y - h, tx + 4, y - 18, 'F')
        c.poly([(tx - 5, y - h), (tx, y - h - 8), (tx + 5, y - h)], 'P')
        c.rect(tx - 1, y - h + 4, tx, y - h + 7, 'T')
    c.rect(x - 5, y - 10, x + 5, y, 'Q')


def map_castle():
    P = mkpal('map_castle', {
        'abcd': '#4a3a5a',      # blasted heath
        'efgh': '#5a4a6a',      # courtyard stone
        'ijkl': '#3a2a48',      # throne grounds
        'opqr': ['#2a0a2a', '#4a1a4a', '#ff4f9a', '#6a3a6a'],   # noise moat
        'EF': ['#7a6a9a', '#4a3a6a'], 'P': ['#ff006e'], 'T': ['#ffcf4a'], 'U': ['#fff6c8'],
    })
    m = Map(2, 88)
    m.fill([('a', 'b', 'c', .1, 'd'), ('e', 'f', 'g', .1, 'h'), ('i', 'j', 'k', .1, 'l'), ('i', 'j', 'k', .1, 'l')])
    # courtyard paving lines
    for y in range(MH):
        for x in range(MW):
            if m.area[y][x] == 1 and (y % 6 == 0 or (x + (y // 6) * 4) % 10 == 0):
                m.c.set(x, y, 'g')
    m.water([(-5, 110), (50, 104), (80, 126), (70, 155), (-5, 155)], 'o', 'p', 'q', 'r')
    m.water([(168, 155), (190, 128), (230, 124), (255, 130), (255, 155)], 'o', 'p', 'q', 'r')
    m.draw_road()
    m.keep_clear(m.nodes[9][0], m.nodes[9][1] - 18, 18)
    m.scatter(0, 26, spike_rock, rr=4)
    m.scatter(0, 14, dead_tree2, rr=4)
    m.scatter(1, 16, statue, rr=5)
    m.scatter(1, 12, torch, rr=4)
    m.scatter(2, 20, torch, rr=4)
    m.scatter(2, 14, spike_rock, rr=4)
    bx, by = m.nodes[9]
    noise_castle(m.c, int(bx), int(by) - 9)
    return m.image(P)


MAPS = {'map_bamboo': map_bamboo, 'map_neon': map_neon, 'map_coast': map_coast, 'map_volcano': map_volcano, 'map_frost': map_frost, 'map_arcade': map_arcade, 'map_castle': map_castle}
IMAGES = {k: (f, f'map/{k}.png') for k, f in MAPS.items()}
