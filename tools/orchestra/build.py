#!/usr/bin/env python3
"""Builds the game's orchestra: assets/orchestra/*.mp3 (one file per instrument, notes one after another)
and js/audio/orchestra-data.js (where each note starts).

Sources (cloned without their files, only the notes we use are downloaded):
  vsco   VS Chamber Orchestra: Community Edition      CC0
  vcsl   Versilian Community Sample Library            CC0
  vdrums Virtuosity Drums                              CC0
  gm     Fluid (R3) General MIDI SoundFont by Frank Wen, as rendered in gleitz/midi-js-soundfonts   CC BY 3.0 (credited)

  python3 tools/orchestra/build.py SRC_DIR [name ...]     SRC_DIR holds (or gets) the clones
Needs: numpy scipy soundfile, ffmpeg with libmp3lame.
"""
import json, os, re, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'orchestra')
SR = 44100
REPOS = {'vsco': 'sgossner/VSCO-2-CE', 'vcsl': 'sgossner/VCSL', 'vdrums': 'sfzinstruments/virtuosity_drums', 'gm': 'gleitz/midi-js-soundfonts'}
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

Z = 'Chordophones/Zithers/'; ST = 'Idiophones/Struck Idiophones/'; MB = 'Membranophones/Struck Membranophones/'
def gm(name): return ('gm', f'FluidR3_GM/{name}-mp3/', r'\.mp3$')
# src: (repo, folder, pattern). lo..hi: the notes wanted (midi). step: distance between kept notes. len: seconds kept. q: mp3 quality (lower = better)
NOTES = {
  'piano':    dict(src=[('vcsl', Z + 'Grand Piano, Steinway B/Sus/', r'_vl3_rr1')], lo=28, hi=100, step=4, len=4.2, q=4),
  'strings':  dict(src=[('vsco', 'Strings/Cello Section/susvib/', r'_v3_1\.wav'), ('vsco', 'Strings/Viola Section/susvib/', r'_v2_1\.wav'), ('vsco', 'Strings/Violin Section/susVib/', r'_v2\.wav')], split=[55, 62], lo=36, hi=90, step=4, len=4.4, q=6),
  'spic':     dict(src=[('vsco', 'Strings/Cello Section/spic/', r'_v2_RR1'), ('vsco', 'Strings/Violin Section/Spic/', r'_v2_rr1')], split=[55], lo=36, hi=90, step=4, len=.55, q=5),
  'spic2':    dict(src=[('vsco', 'Strings/Cello Section/spic/', r'_v2_RR2'), ('vsco', 'Strings/Violin Section/Spic/', r'_v2_rr2')], split=[55], lo=36, hi=90, step=4, len=.55, q=5),
  'pizz':     dict(src=[('vsco', 'Strings/Cello Section/pizzT/', r'_v2_RR1'), ('vsco', 'Strings/Violin Section/Pizz/', r'_v2_rr1')], split=[57], lo=36, hi=90, step=4, len=1.1, q=5),
  'trem':     dict(src=[('vsco', 'Strings/Cello Section/trem/', r'v[23].*\.wav'), ('vsco', 'Strings/Violin Section/Trem/', r'v2.*\.wav')], split=[57], lo=40, hi=84, step=6, len=3.6, q=6),
  'upright':  dict(src=[('vsco', 'Strings/Solo Contrabass/Pizz/', r'_v[123]_rr1')], lo=26, hi=62, step=3, len=1.7, q=5, loud=True),
  'flute':    dict(src=[('vsco', 'Woodwinds/Flute/susvib/', r'_v1_1')], lo=58, hi=98, step=3, len=3.6, q=6),
  'oboe':     dict(src=[('vsco', 'Woodwinds/Oboe/Vib/', r'_v3_')], lo=56, hi=92, step=3, len=3.2, q=6),
  'clarinet': dict(src=[('vsco', 'Woodwinds/Clarinet/susLong/', r'_v2_')], lo=48, hi=88, step=3, len=3.2, q=6),
  'bassoon':  dict(src=[('vsco', 'Woodwinds/Bassoon/stac/', r'_v[23]_rr1')], lo=34, hi=68, step=4, len=.7, q=6),
  'horn':     dict(src=[gm('french_horn')], lo=40, hi=80, step=4, len=3.2, q=6, exact=True),
  'trumpet':  dict(src=[('vsco', 'Brass/Trumpet/sus/', r'_v3_rr1')], lo=54, hi=86, step=3, len=2.8, q=6),
  'tptstac':  dict(src=[('vsco', 'Brass/Trumpet/stac/', r'_v3_rr1')], lo=54, hi=86, step=3, len=.5, q=6),
  'mute':     dict(src=[('vsco', 'Brass/Trumpet/harmonM-sus/', r'\.wav')], lo=54, hi=86, step=4, len=2.6, q=6),
  'trombone': dict(src=[('vsco', 'Brass/Tenor Trombone/sus/', r'_v3_1')], lo=34, hi=67, step=4, len=2.8, q=6),
  'tuba':     dict(src=[('vsco', 'Brass/Tuba/stac/', r'_v[23]_rr1')], lo=28, hi=55, step=4, len=.7, q=6),
  'harp':     dict(src=[('vsco', 'Strings/Harp/', r'_mf')], lo=36, hi=100, step=4, len=2.4, q=6),
  'glock':    dict(src=[('vcsl', ST + 'Glockenspiel/', r'medium')], lo=72, hi=112, step=4, len=1.8, q=5, exact=True),
  'vibes':    dict(src=[('vcsl', ST + 'Vibraphone/Soft Mallets/', r'_v2_')], lo=50, hi=92, step=3, len=2.6, q=6, exact=True),
  'marimba':  dict(src=[('vcsl', ST + 'Marimba/', r'_med_')], lo=40, hi=98, step=4, len=1.0, q=5, exact=True),
  'xylo':     dict(src=[('vcsl', ST + 'Xylophone/Hard Mallets/', r'_ff_')], lo=60, hi=104, step=4, len=.7, q=5, exact=True),
  'tbell':    dict(src=[('vcsl', ST + 'Tubular Bells 1/', r'_f+_')], lo=55, hi=80, step=2, len=3.6, q=6, exact=True),
  'timpani':  dict(src=[gm('timpani')], lo=36, hi=60, step=4, len=1.9, q=5, exact=True),
  'organ':    dict(src=[('vcsl', 'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud Pedal/', r'\.wav'), ('vcsl', 'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud/', r'\.wav')], split=[48], lo=24, hi=88, step=5, len=3.6, q=6),
  'harpsi':   dict(src=[('vcsl', Z + 'Harpsichord, French/Sustains/', r'_rr1')], lo=36, hi=90, step=4, len=2.0, q=5),
  'recorder': dict(src=[('vcsl', 'Aerophones/Edge-blown Aerophones/Baroque Alto Recorder/SusVib/', r'Main')], lo=62, hi=94, step=3, len=2.8, q=6),
  'koto':     dict(src=[('vcsl', Z + 'Dan Tranh/Normal/', r'_f_1')], lo=45, hi=90, step=3, len=2.0, q=5),
  'sax':      dict(src=[('vcsl', 'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/', r'\.wav')], lo=44, hi=78, step=3, len=3.0, q=6),
  'saxstac':  dict(src=[('vcsl', 'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato/', r'rr1')], lo=44, hi=78, step=3, len=.5, q=6),
  'fm':       dict(src=[('vcsl', 'Electrophones/TX81Z/FM Piano/', r'_vl2')], lo=36, hi=96, step=4, len=2.4, q=6),
  'choir':    dict(src=[gm('choir_aahs')], lo=43, hi=84, step=5, len=4.0, q=6),
  'shaku':    dict(src=[gm('shakuhachi')], lo=57, hi=90, step=4, len=3.0, q=6),
  'shami':    dict(src=[gm('shamisen')], lo=48, hi=86, step=4, len=1.0, q=5),
  'nylon':    dict(src=[gm('acoustic_guitar_nylon')], lo=40, hi=86, step=4, len=1.8, q=5),
  'dist':     dict(src=[gm('distortion_guitar')], lo=36, hi=76, step=4, len=2.6, q=5),
  'odlead':   dict(src=[gm('overdriven_guitar')], lo=48, hi=90, step=4, len=2.6, q=5),
  'mutegtr':  dict(src=[gm('electric_guitar_muted')], lo=36, hi=64, step=4, len=.5, q=5),
  'ebass':    dict(src=[gm('electric_bass_finger')], lo=26, hi=60, step=4, len=1.8, q=5),
  'rockorg':  dict(src=[gm('rock_organ')], lo=40, hi=88, step=6, len=2.8, q=6),
  'steel':    dict(src=[gm('steel_drums')], lo=54, hi=90, step=4, len=1.2, q=5),
  'mbox':     dict(src=[gm('music_box')], lo=60, hi=100, step=5, len=2.0, q=5),
  'celesta':  dict(src=[gm('celesta')], lo=60, hi=104, step=5, len=1.6, q=5),
  'accord':   dict(src=[gm('accordion')], lo=52, hi=88, step=5, len=2.6, q=6),
  'panfl':    dict(src=[gm('pan_flute')], lo=60, hi=92, step=5, len=2.4, q=6),
}
VD = 'Samples/'
# hits: key -> list of (repo, path, gain) mixed together, seconds, level (peak)
HITS = {
  'kit': {
    'kick':   ([('vdrums', VD + 'kickmic/kick/kickmic_kick_snoff_vl3_rr1.flac', 1), ('vdrums', VD + 'oh/kick/oh_kick_snoff_vl3_rr1.flac', .5)], .45, .95),
    'kickH':  ([('vdrums', VD + 'kickmic/kick/kickmic_kick_snoff_vl4_rr1.flac', 1), ('vdrums', VD + 'oh/kick/oh_kick_snoff_vl4_rr1.flac', .6)], .5, .95),
    'kickS':  ([('vdrums', VD + 'kickmic/kick/kickmic_kick_snoff_vl1_rr1.flac', 1), ('vdrums', VD + 'oh/kick/oh_kick_snoff_vl1_rr1.flac', .6)], .4, .8),
    'snare':  ([('vdrums', VD + 'snaremic/snare/snaremic_snare_center_vl13.flac', 1), ('vdrums', VD + 'oh/snare/oh_snare_center_vl13.flac', .7)], .5, .9),
    'snareH': ([('vdrums', VD + 'snaremic/snare/snaremic_snare_rimshot_vl8.flac', 1), ('vdrums', VD + 'oh/snare/oh_snare_rimshot_vl8.flac', .8)], .6, .95),
    'ghost':  ([('vdrums', VD + 'snaremic/snare/snaremic_snare_center_vl3.flac', 1), ('vdrums', VD + 'oh/snare/oh_snare_center_vl3.flac', .7)], .3, .7),
    'side':   ([('vdrums', VD + 'snaremic/snare/snaremic_snare_crossstick_vl6.flac', 1), ('vdrums', VD + 'oh/snare/oh_snare_crossstick_vl6.flac', .7)], .3, .8),
    'hat':    ([('vdrums', VD + 'oh/hh/oh_hh_closed_vl2_rr1.flac', 1)], .22, .7),
    'hat2':   ([('vdrums', VD + 'oh/hh/oh_hh_closed_vl2_rr2.flac', 1)], .22, .7),
    'hatH':   ([('vdrums', VD + 'oh/hh/oh_hh_closed_vl4_rr1.flac', 1)], .25, .8),
    'hatO':   ([('vdrums', VD + 'oh/hh/oh_hh_34_vl3_rr1.flac', 1)], .7, .75),
    'hatP':   ([('vdrums', VD + 'oh/hh/oh_hh_pedal_vl2_rr1.flac', 1)], .25, .7),
    'ride':   ([('vdrums', VD + 'oh/ride/oh_ride_ride_vl2_rr1.flac', 1)], 1.6, .7),
    'ride2':  ([('vdrums', VD + 'oh/ride/oh_ride_ride_vl2_rr2.flac', 1)], 1.6, .7),
    'rideH':  ([('vdrums', VD + 'oh/ride/oh_ride_ride_vl3_rr1.flac', 1)], 1.8, .8),
    'rideB':  ([('vdrums', VD + 'oh/ride/oh_ride_bell_vl2_rr1.flac', 1)], 1.6, .8),
    'crash':  ([('vdrums', VD + 'oh/crash/oh_crash_crash_vl3_rr1.flac', 1)], 2.4, .85),
    'htom':   ([('vdrums', VD + 'oh/htom/oh_htom_center_vl12.flac', 1)], .7, .9),
    'ltom':   ([('vdrums', VD + 'oh/ltom/oh_ltom_center_vl12.flac', 1)], .9, .9),
  },
  'perc': {
    'shakeD': ([('vcsl', ST + 'Shaker, Small/Mid_ShakerHighFaster_Down_rr1.wav', 1)], .2, .7),
    'shakeU': ([('vcsl', ST + 'Shaker, Small/Mid_ShakerHighFaster_Up_rr1.wav', 1)], .2, .6),
    'clave':  ([('vcsl', ST + 'Claves/Claves1_Hit_v2_rr1_Mid.wav', 1)], .25, .8),
    'cow':    ([('vcsl', ST + 'Cowbells/Cowbell1_Muted_v3_rr1_Mid.wav', 1)], .3, .8),
    'congaO': ([('vcsl', MB + 'Conga/Conga_HitN_v3_rr1_Sum.wav', 1)], .5, .9),
    'congaT': ([('vcsl', MB + 'Conga/Conga_HitFM_v2_rr1_Sum.wav', 1)], .25, .8),
    'quinto': ([('vcsl', MB + 'Conga/Quinto_HitN_v3_rr1_Sum.wav', 1)], .45, .9),
    'bongoH': ([('vcsl', MB + 'Bongos/BongoH_Hit1_v3_rr1_Mid.wav', 1)], .3, .85),
    'bongoL': ([('vcsl', MB + 'Bongos/BongoL_Hit1_v3_rr1_Mid.wav', 1)], .35, .85),
    'cabasa': ([('vcsl', ST + 'Cabasa/Cabasa1_Rub_v2_rr1_Mid.wav', 1)], .2, .7),
    'clap':   ([('vcsl', ST + 'Claps/Clap_rr1.wav', 1)], .3, .85),
    'clap2':  ([('vcsl', ST + 'Claps/Clap_rr3.wav', 1)], .3, .85),
    'tamb':   ([('vcsl', ST + 'Tambourine 1/Tamb1_Hit_v2_rr1_Mid.wav', 1)], .4, .8),
    'tambS':  ([('vcsl', ST + 'Tambourine 1/Tamb1_Shake_rr1_Mid.wav', 1)], .25, .6),
    'tri':    ([('vcsl', ST + 'Triangles/Legacy/1/triangle1_hit_mp.wav', 1)], 1.4, .6),
    'triM':   ([('vcsl', ST + 'Triangles/Legacy/1/triangle1_hit_mp_muted1.wav', 1)], .2, .6),
    'sleigh': ([('vcsl', ST + 'Sleigh Bells/Sleighbells_Hit_rr1_Mid.wav', 1)], .4, .7),
    'wood':   ([('vcsl', ST + 'Woodblock/wood_click_f_rr1.wav', 1)], .2, .8),
    'woodL':  ([('vcsl', ST + 'Woodblock/wood_click3_vl2.wav', 1)], .2, .8),
    'frame':  ([('vcsl', MB + 'Frame Drum/HDrumL_Hit_v3_rr1_Sum.wav', 1)], .7, .95),
    'frameS': ([('vcsl', MB + 'Frame Drum/HDrumS_HitMuted_v3_rr1_Sum.wav', 1)], .3, .85),
    'chimes': ([('vcsl', ST + 'Mark Trees/Legacy/windchimes_fastAsc1.wav', 1)], 2.2, .6),
  },
  'orchperc': {
    'bdrum':  ([('vcsl', MB + 'Bass Drum 2/bassdrum_hit_ff.wav', 1)], 1.8, .95),
    'bdrumS': ([('vcsl', MB + 'Bass Drum 2/bassdrum_hit_mf1.wav', 1)], 1.3, .8),
    'msnare': ([('vcsl', MB + 'Snare Drum, Rope Tension/Hi/RopeSnare_hi_sn_Main_vl4_rr1.wav', 1)], .35, .85),
    'msnareS': ([('vcsl', MB + 'Snare Drum, Rope Tension/Hi/RopeSnare_hi_sn_Main_vl2_rr1.wav', 1)], .28, .7),
    'sroll':  ([('vsco', 'Percussion/Snare2-rollSN_v3_rr1_Sum.wav', 1)], 2.0, .7),
    'clash':  ([('vcsl', ST + 'Clash Cymbals 1/cymbal_crash1_ff2.wav', 1)], 2.6, .85),
    'swell':  ([('vcsl', ST + 'Suspended Cymbal 1/susCymb1_cresc_2s.wav', 1)], 3.2, .8),
    'sus':    ([('vcsl', ST + 'Suspended Cymbal 1/susCymb1_hit_mp1.wav', 1)], 2.0, .6),
    'taiko':  ([('gm', 'FluidR3_GM/taiko_drum-mp3/C3.mp3', 1)], 1.2, .95),
    'taikoH': ([('gm', 'FluidR3_GM/taiko_drum-mp3/C4.mp3', 1)], .8, .9),
    'gong':   ([('vsco', 'Percussion/gongHit_mf.wav', 1)], 3.4, .8),
    'anvil':  ([('vsco', 'Percussion/Anvil_Hit1_v2_Sum.wav', 1)], .7, .7),
  },
}


def sh(args, **k): return subprocess.run(args, check=True, capture_output=True, text=True, **k).stdout
def tree(src, repo):
    d = os.path.join(src, repo)
    if not os.path.isdir(d): sh(['git', 'clone', '--filter=blob:none', '--no-checkout', '--depth', '1', f'https://github.com/{REPOS[repo]}', d])
    c = os.path.join(src, repo + '.txt')
    if not os.path.exists(c): open(c, 'w').write(sh(['git', '-C', d, '-c', 'core.quotepath=off', 'ls-tree', '-r', '--name-only', 'HEAD']))
    return open(c).read().split('\n')
def fetch(src, repo, paths):
    d = os.path.join(src, repo); need = [p for p in paths if not os.path.exists(os.path.join(d, p))]
    for i in range(0, len(need), 60): sh(['git', '-C', d, 'checkout', 'HEAD', '--'] + need[i:i + 60])

def read(path):
    if path.endswith('.mp3'):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout
        return np.frombuffer(raw, np.float32).astype(np.float64)
    x, r = sf.read(path, always_2d=True); x = x.mean(1)
    return x if r == SR else resample_poly(x, SR, r)
def trim(x, thr=.02):
    pk = np.abs(x).max() or 1; i = np.argmax(np.abs(x) > thr * pk); return x[max(0, i - 60):]
def yin(x, f_lo, f_hi):
    """fundamental between f_lo and f_hi, in Hz (0 when unclear)"""
    n = min(len(x), 16384); w = x[:n] - x[:n].mean(); tmax = int(SR / f_lo) + 2; tmin = max(2, int(SR / f_hi)); W = n - tmax
    if W < tmax: return 0
    F = np.fft.rfft(w, 2 * n); a = np.fft.rfft(w[:W], 2 * n); r = np.fft.irfft(F * np.conj(a), 2 * n)[:tmax]
    cs = np.concatenate([[0], np.cumsum(w * w)]); e = cs[W:W + tmax] - cs[:tmax]; d = e[0] + e - 2 * r
    c = np.ones(tmax); c[1:] = d[1:] * np.arange(1, tmax) / np.maximum(1e-12, np.cumsum(d[1:]))
    s = c[tmin:]; t = tmin + int(np.argmin(s)); b = c[t]
    for k in range(tmin + 1, tmax - 1):
        if c[k] < max(.12, b * 1.6) and c[k] <= c[k - 1] and c[k] <= c[k + 1]: t = k; break
    if c[t] > .5: return 0
    if 1 <= t < tmax - 1:
        p, q, u = c[t - 1], c[t], c[t + 1]; den = p - 2 * q + u
        if den: t = t + .5 * (p - u) / den
    return SR / t
def name_midi(f):
    m = re.search(r'(?:^|_)([A-G])(#|b)?(-?\d)(?:_|\.|$)', os.path.basename(f))
    return None if not m else 12 * (int(m[3]) + 1) + PC[m[1]] + (1 if m[2] == '#' else -1 if m[2] == 'b' else 0)
def finish(x, sec, level=None, rms=None):
    x = x[:int(sec * SR)].copy(); n = len(x); f = min(n, int(max(.03, min(.6, sec * .3)) * SR))
    x[n - f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 1.5; x[:40] *= np.linspace(0, 1, 40)
    if rms:
        w = int(.12 * SR); p = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same').max()) or 1; x *= rms / p
        pk = np.abs(x).max(); x = x * (.97 / pk) if pk > .97 else x
    else: x *= level / (np.abs(x).max() or 1)
    return x
def speak(x, want):
    """cut a slow start so the note reaches its body after `want` ms at most. Returns (samples, ms until it speaks)"""
    w = int(.01 * SR); y = x[:int(1.2 * SR)]; e = np.sqrt(np.convolve(y * y, np.ones(w) / w, 'same')); i = int(np.argmax(e > .45 * e.max())); cut = max(0, i - int(want * SR / 1000)); return x[cut:], int((i - cut) / SR * 1000)
def pack(name, parts, q):
    """parts: [(info, samples)]. A click marks time 0, so the game can find where the decoder really starts."""
    gap = np.zeros(int(.05 * SR)); head = np.zeros(int(.12 * SR)); head[int(.02 * SR):int(.02 * SR) + 24] = .9
    buf, t, idx = [head], len(head), []
    for info, x in parts: idx.append(dict(info, o=round(t / SR, 4), d=round(len(x) / SR, 3))); buf += [x, gap]; t += len(x) + len(gap)
    os.makedirs(OUT, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name, np.concatenate(buf).astype(np.float32), SR, subtype='FLOAT')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-ac', '1', '-c:a', 'libmp3lame', '-q:a', str(q), os.path.join(OUT, name + '.mp3')], check=True)
    return idx, os.path.getsize(os.path.join(OUT, name + '.mp3')), t / SR

def notes(args):
    name, s, src, files = args; got = []
    for grp, fs in enumerate(files):
        det = []
        for f in fs:
            x = trim(read(f)); nm = name_midi(f); seg = x[int(.08 * SR):int(.08 * SR) + 20000] if len(x) > .5 * SR else x[int(.02 * SR):]
            f0 = 0 if s.get('exact') and s['src'][0][0] == 'gm' else yin(seg, 26, 2400) if len(seg) > 6000 else yin(np.pad(seg, (0, 6000)), 40, 2400)
            det.append([f, x, nm, 69 + 12 * np.log2(f0 / 440) if f0 else None])
        if not s.get('free'):
            off = [round((m - nm) / 12) * 12 for _, _, nm, m in det if nm is not None and m is not None and abs(((m - nm + 6) % 12) - 6) < 1]
            off = max(set(off), key=off.count) if off else 0
        for f, x, nm, m in det:
            if s.get('free'): mid = m
            else:
                if nm is None: continue
                mid = nm + off; hz = 440 * 2 ** ((mid - 69) / 12); seg = x[int(.1 * SR):int(.1 * SR) + 24000] if len(x) > .7 * SR else x
                r = yin(seg if len(seg) > 9000 else np.pad(seg, (0, 9000)), hz * .92, hz * 1.09); c = 69 + 12 * np.log2(r / 440) if r else mid
                mid = c if abs(c - mid) < .7 and not s.get('exact') and s['src'][grp][0] != 'gm' else mid
            if mid is not None: got.append((mid, grp, x, os.path.basename(f)))
    if s.get('split'):   # which section plays which part of the range
        b = [-1] + s['split'] + [999]; got = [g for g in got if b[g[1]] <= g[0] < b[g[1] + 1]]
    if s.get('loud'):
        best = {}
        for g in got:
            v = int(re.search(r'_v(\d)', g[3])[1]); k = round(g[0])
            if k not in best or v > best[k][0]: best[k] = (v, g)
        got = [g for _, g in best.values()]
    got.sort(key=lambda g: g[0]); got = [g for g in got if s['lo'] - 3 <= g[0] <= s['hi'] + 3]
    keep = []
    for g in got:
        if not keep or g[0] - keep[-1][0] >= s['step'] - .6: keep.append(g)
    want = s.get('speak', 22 if s['len'] <= 1.3 else 60); parts = []
    for g in keep: x, ms = speak(g[2], want); parts.append(({'m': round(g[0], 2), 'a': ms}, finish(x, s['len'], rms=.16)))
    idx, size, sec = pack(name, parts, s['q'])
    return name, {'notes': [[i['m'], i['o'], i['d'], i['a']] for i in idx]}, size, sec, ' '.join(f"{g[0]:.1f}" for g in keep)
def hits(args):
    name, s, src = args; parts = []
    for key, (mix, sec, level) in s.items():
        xs = [(read(os.path.join(src, r, p)), g) for r, p, g in mix]; n = max(len(x) for x, _ in xs); m = np.zeros(n)
        for x, g in xs: m[:len(x)] += x / (np.abs(xs[0][0]).max() or 1) * g
        m = m if key in ('swell', 'chimes') else trim(m, .03)
        if key.startswith(('hat', 'ride', 'shake', 'tamb', 'cabasa')): m = sosfilt(butter(2, 180, 'high', fs=SR, output='sos'), m)
        parts.append(({'k': key}, finish(m, sec, level=level)))
    idx, size, sec = pack(name, parts, 4)
    return name, {'hits': {i['k']: [i['o'], i['d']] for i in idx}}, size, sec, ' '.join(s)

def main():
    src = os.path.abspath(sys.argv[1]); only = set(sys.argv[2:]); os.makedirs(src, exist_ok=True)
    jobs, want = [], {}
    for n, s in NOTES.items():
        if only and n not in only: continue
        fs = []
        for repo, d, pat in s['src']:
            g = [p for p in tree(src, repo) if p.startswith(d) and re.search(pat, p) and not re.search(r'[Rr]el(ease)?[_.]', p)]
            if repo == 'gm':
                keep = []; g = sorted((name_midi(p), p) for p in g if name_midi(p) is not None)
                for m, p in g:
                    if s['lo'] <= m <= s['hi'] + 2 and (not keep or m - keep[-1][0] >= s['step']): keep.append((m, p))
                g = [p for _, p in keep]
            if not g: raise SystemExit(f'{n}: no files for {d} {pat}')
            want.setdefault(repo, []).extend(g); fs.append([os.path.join(src, repo, p) for p in g])
        jobs.append((n, s, src, fs))
    hj = [(n, s, src) for n, s in HITS.items() if not only or n in only]
    for n, s, _ in hj:
        for key, (mix, _, _) in s.items():
            for r, p, _g in mix:
                if p not in tree(src, r): raise SystemExit(f'{n}.{key}: no file {p}')
                want.setdefault(r, []).append(p)
    for r, ps in want.items(): fetch(src, r, sorted(set(ps)))
    data_file = os.path.join(ROOT, 'js', 'audio', 'orchestra-data.js'); data = {}
    if os.path.exists(data_file): data = json.loads(re.search(r'const ORCHESTRA = ([\s\S]*);', open(data_file).read())[1])
    tot = 0
    with ProcessPoolExecutor(2) as ex:
        for name, d, size, sec, note in list(ex.map(notes, jobs)) + list(ex.map(hits, hj)):
            data[name] = d; tot += size; print(f'{name:10} {size / 1024:6.0f} KB {sec:5.1f}s  {note[:150]}')
    # true pitches, measured from the finished samples (tools/check/tune.py): some libraries label their notes wrongly or play a little sharp
    fix = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tune.json')))
    for n, t in fix.items():
        for row in data.get(n, {}).get('notes', []):
            k = f'{row[0]:g}'
            if k in t: row[0] = t[k]
    body = ',\n'.join(f' {json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in sorted(data.items()))
    open(data_file, 'w').write('/* ==== ORCHESTRA DATA: made by tools/orchestra/build.py, do not edit by hand ====\n   notes: [midi, start, length, ms until it speaks]. hits: key: [start, length] (seconds in assets/orchestra/<name>.mp3) */\n\'use strict\';\nconst ORCHESTRA = {\n' + body + '\n};\n')
    print(f'{tot / 1e6:.1f} MB')

if __name__ == '__main__': main()
