"""The bard's kitten: a grey tabby with a white bib. Battle size 28x24 (sits beside the bard), map size 16x13 (walks behind).
Build:  python3 tools/pixel/pixel.py build tools/pixel/specs/kitten.py OUT
"""
from pixel import Palette, Canvas, Sheet, grid

PAL = Palette({
    'O': '#1d1627',
    'L': '#c9ccd8', 'G': '#a3a7b8', 'g': '#7a7e92', 'd': '#54576b',   # grey fur, light to dark; d = stripes
    'W': '#fbf6e9', 'w': '#d3cbd6',                                     # white bib and paws
    'P': '#f29bb0', 'E': '#241a38', 'T': '#56bd9c', 'Y': '#f7d15f',     # ears and nose, eyes, eye colour, bell
    'C': '#7fe3ff',
}, ramps={'fur': 'LGgd', 'white': 'Ww'}, name='kitten')
W, H = 28, 24

HEAD = grid('''
    .GG........GG.
    .GPG......GPG.
    .GPPGLddLGPPG.
    .GGGLLddLLGGG.
    GGGLdLddLdLGGg
    GGLLLLLLLLLLGg
    GLLWELLLLWELLg
    dLLEELWWLEELLd
    GLLEEWPPWEELLg
    dGLWWWWWWWWLGd
    .gGWWwEEwWWGg.
    ..ggwwwwwwgg..
''')
def head(eyes='open', mouth='smile'):
    h = [list(r) for r in HEAD]
    if eyes in ('shut', 'happy'):
        for y in (6, 7, 8):
            for x in (3, 4, 9, 10): h[y][x] = 'L'
        y0 = 7 if eyes == 'happy' else 8
        for x, dy in ((2, 1), (3, 0), (4, 1)) if eyes == 'happy' else ((2, 0), (3, 0), (4, 0)):
            h[y0 + dy][x] = 'E'; h[y0 + dy][13 - x] = 'E'
    if mouth == 'meow': h[10][6] = h[10][7] = 'P'; h[11][6] = h[11][7] = 'E'
    return [''.join(r) for r in h]

BODY = grid('''
    ..gGwYYwGg..
    ..GLWYYWLG..
    .dGLWWWWLGd.
    .GGLWWWWLGG.
    .dGLWWWWLGd.
    .GGGWwwWGGG.
    .GLLWggWLLG.
    .WWWwggWWWw.
''')
UPPAW = grid('''
    WW
    LL
    GL
    gG
''')
TAIL = {
    'a': grid('''
        ..Gd
        .GG.
        dG..
        GG..
        dG..
        .GG.
        ..GG'''),
    'b': grid('''
        GG..
        .dG.
        ..GG
        .dG.
        .GG.
        .dG.
        ..GG'''),
}

def pose(dy=0, eyes='open', mouth='smile', tail='a', paws=False, lift=0, glow=0):
    c = Canvas(W, H)
    c.stamp(TAIL[tail], 2, 15 - lift)
    c.stamp(BODY, 7, 15 - lift)
    c.stamp(head(eyes, mouth), 6, 4 + dy - lift)
    if paws:
        c.stamp(UPPAW, 5, 14 - lift); c.stamp(UPPAW, 19, 14 - lift, mirror=True)
    c.outline('O')
    if glow:
        for x, y in ((3, 5), (24, 4), (22, 1), (5, 1)) if glow == 1 else ((2, 2), (25, 7), (24, 1), (3, 8)):
            c.stamp(grid('C'), x, y)
    return c

# battle size, walking to the right: the same head, a long back, the tail up
SIDE_BODY = grid('''
    ..LLLLLLLLLL..
    .LLdLLdLLLLLL.
    GLGdGGdGGLLWWL
    GGGGGGGGGGWWWL
    GGGGGGGGGGWWWG
    .gGWWWWWWWWWg.
''')
TAIL_UP = [grid(t) for t in ('''
    .LL..
    LdG..
    GG...
    dG...
    GG...
    .dG..
    ..GG.
    ...GG''', '''
    LL...
    GdL..
    .GG..
    .dG..
    .GG..
    .dG..
    ..GG.
    ...GG''')]
PAW = {'stand': grid('''
    GG
    GG
    WW'''), 'out': grid('''
    GG.
    .GG
    .WW'''), 'back': grid('''
    .GG
    GG.
    WW.'''), 'up': grid('''
    GG.
    .WW
    ...''')}
DARK = {'W': 'w', 'G': 'g', 'L': 'G'}
# (near front, near hind, far front, far hind, body bob, tail)
STEPS = [('out', 'back', 'back', 'out', 0, 0), ('stand', 'stand', 'up', 'stand', 1, 0),
         ('back', 'stand', 'out', 'up', 0, 1), ('back', 'out', 'out', 'back', 0, 1),
         ('up', 'stand', 'stand', 'stand', 1, 1), ('out', 'up', 'back', 'stand', 0, 0)]


def side(nf, nh, ff, fh, bob=0, tail=0, lift=0, legs_dy=0, stretch=0, eyes='open'):
    c = Canvas(W, H)
    c.stamp(TAIL_UP[tail], 2, 7 + bob - lift)
    for name, x in ((ff, 17 + stretch), (fh, 9 - stretch)):
        far = [''.join(DARK.get(ch, ch) for ch in r) for r in PAW[name]]
        c.stamp(far, x, 20 - lift + legs_dy)
    c.stamp(SIDE_BODY, 5, 14 + bob - lift)
    for name, x in ((nf, 15 + stretch), (nh, 6 - stretch)):
        c.stamp(PAW[name], x, 20 - lift + legs_dy)
    h = head(eyes)
    c.stamp(h, 13, 5 + bob - lift)
    c.stamp(grid('YY'), 18, 17 + bob - lift)
    c.outline('O')
    return c


# the map size: side view, facing left
MINI = grid('''
    .G..G.......G.
    .GPGG......dG.
    .GLLGG.....G..
    ELLELG.....G..
    WWLLGGGdGdGG..
    .WWGGGdGdGGg..
    ..WGLGGGGGGg..
''')
MLEGS = {'stand': grid('''
    ..WG.g..Gg.g..
    ..WW....Ww....'''), 'a': grid('''
    .WG..g..g.Gg..
    WW.......  Ww..'''.replace(' W', 'W')), 'b': grid('''
    ..gWG..gGg....
    ...WW...Ww....''')}
def mini(legs='stand', dy=0, blink=False):
    c = Canvas(16, 13)
    c.stamp(MLEGS[legs], 1, 9)
    m = [r for r in MINI]
    if blink: m[3] = 'LLLLLG' + m[3][6:]
    c.stamp(m, 1, 2 + dy); c.outline('O')
    return c

def build(outdir):
    s = Sheet('kitten', PAL, (W, H))
    s.add('idle', [(pose(), 700), (pose(1), 420), (pose(tail='b'), 600), (pose(1, tail='b'), 420), (pose(eyes='shut', tail='b'), 130)])
    s.add('cast', [(pose(-1, 'happy', 'meow', 'a', True, 0, 1), 200), (pose(-1, 'happy', 'meow', 'b', True, 1, 2), 200)])
    s.add('hurt', [(pose(1, 'shut', 'meow', 'b'), 260), (pose(0, 'shut', 'smile', 'b'), 200)])
    s.add('cheer', [(pose(0, 'happy', tail='a'), 140), (pose(0, 'happy', 'meow', 'b', True, 2), 170), (pose(0, 'happy', 'meow', 'a', True, 1), 140), (pose(1, 'happy', tail='b'), 140)])
    s.add('walk', [(side(*st), 110) for st in STEPS])
    s.add('sit_blink', [(pose(), 500), (pose(eyes='shut'), 130), (pose(), 160), (pose(eyes='shut', tail='b'), 120), (pose(tail='b'), 500)])
    s.add('jump', [(side('back', 'out', 'back', 'out', 2, 0, 0, 0, 0, 'happy'), 120),
                   (side('out', 'back', 'out', 'back', -1, 1, 3, 0, 2, 'happy'), 220),
                   (side('stand', 'stand', 'stand', 'stand', 1, 0, 0, 0, 1), 120)])
    a = s.export(outdir, scale=8)['lint']
    m = Sheet('kitten_map', PAL, (16, 13))
    st = mini(); m.add('idle', [(st, 800), (mini(dy=1), 500), (st, 600), (mini(blink=True), 130)])
    wl = [(mini('a'), 130), (st, 130), (mini('b'), 130), (st, 130)]
    m.add('walk_left', wl); m.add('walk_right', [(f.mirrored(), d) for f, d in wl])
    m.add('idle_right', [(st.mirrored(), 800), (mini(dy=1).mirrored(), 500)])
    m.export(outdir, scale=8)
    return a
