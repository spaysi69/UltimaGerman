#!/usr/bin/env python3
"""Packs synthesized clips into audio/<pack>.mp3 plus audio/index.json {pack: {clip: [offset, length, seconds, [line starts]]}}.
Usage: encode_audio.py <pcm dir> <jobs.json> <repo> [kbps] [changed]. Clips in fix-* packs replace the originals.
With "changed", only new packs and packs with takes newer than index.json are made again."""
import json, sys, pathlib, lameenc, numpy as np
from concurrent.futures import ProcessPoolExecutor
P, R = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[3]) / 'audio'; KB = int(sys.argv[4]) if len(sys.argv) > 4 else 24
want = {}
for f in sys.argv[2].split(','):
    for p, c, *_ in json.load(open(f)): want.setdefault(p, []).append(c)
def mp3(a):
    e = lameenc.Encoder(); e.set_bit_rate(KB); e.set_in_sample_rate(22050); e.set_out_sample_rate(22050); e.set_channels(1); e.set_quality(2); e.silence()
    return bytes(e.encode(a.tobytes()) + e.flush())
def load(p):
    z = np.load(P / f'{p}.npz'); ids, marks = json.load(open(P / f'{p}.json')); return {c: (z[str(i)], marks[c]) for i, c in enumerate(ids)}
FIX = {}
for f in sorted(P.glob('fix-*.json'), key=lambda f: int(''.join(filter(str.isdigit, f.stem)) or 0)): FIX.update(load(f.stem))  # the newest take wins
def pack(p):
    D = load(p) if (P / f'{p}.npz').exists() else {}
    if not D and not any(k.startswith(p + '|') for k in FIX): return p, None, 0
    out = bytearray(); ix = {}; sec = 0
    for c in want[p]:
        a, m = FIX.get(p + '|' + c) or D.get(c) or (None, None)
        if a is None: continue
        b = mp3(a); s = round(len(a) / 22050, 2); sec += s; ix[c] = [len(out), len(b), s] + ([m] if len(m) > 1 else []); out += b
    (R / f'{p}.mp3').write_bytes(out); return p, ix, sec
if __name__ == '__main__':
    R.mkdir(exist_ok=True); I = {}; T = 0; todo = sorted(want)
    if sys.argv[5:] == ['changed']: I = json.load(open(R / 'index.json')); redo = {k.split('|')[0] for f in P.glob('fix-*.json') if f.stat().st_mtime > (R / 'index.json').stat().st_mtime for k in json.load(open(f))[0]}; todo = [p for p in todo if p in redo or p not in I]
    with ProcessPoolExecutor(2) as ex:
        for p, ix, s in ex.map(pack, todo):
            if ix is None: print('not ready:', p); continue
            I[p] = ix; T += s
    json.dump(I, open(R / 'index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    miss = [(p, c) for p in I for c in want.get(p, []) if c not in I[p]]
    print(len(I), 'packs', sum(map(len, I.values())), 'clips', round(T / 60, 1), 'min', round(sum(f.stat().st_size for f in R.glob('*.mp3')) / 1e6, 1), 'MB; missing', len(miss), miss[:5])
