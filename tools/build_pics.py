#!/usr/bin/env python3
"""Attaches a picture to words that have an obvious one. Usage: build_pics.py repo path/to/fluent-emoji-flat/icons.json
Reads content/vocab/pics.txt, writes data/pics.json: {"svg": {name: markup}, "w": {word id: name}}"""
import json, re, sys, pathlib
R = pathlib.Path(sys.argv[1]).resolve()
src = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8')); I = src['icons']; A = src.get('aliases', {})
V = [x for l in ('a1', 'a2', 'b1', 'b2') for x in json.loads((R/f'data/vocab-{l}.json').read_text(encoding='utf-8'))]
by = {}
for x in V:
    by.setdefault(x['de'].split(' (')[0], []).append(x)
svg, w, no_pic, no_word = {}, {}, [], []
for l in (R/'content/vocab/pics.txt').read_text(encoding='utf-8').splitlines():
    if not l.strip() or l[0] == '#': continue
    k, ws = l.split(': '); body = I.get(k) or I.get(A.get(k, {}).get('parent'))
    if not body: no_pic.append(k); continue
    for d in ws.split(', '):
        if d not in by: no_word.append(d); continue
        for x in by[d]:
            if x['id'] not in w: w[x['id']] = k; svg[k] = re.sub(r'(\d\.\d\d)\d+', r'\1', body['body'])
# pictures the menus use
for k in 'input-latin-letters parrot ear stopwatch handshake puzzle-piece high-voltage headphone pencil speech-balloon books chart-increasing gear open-book studio-microphone memo tropical-fish spiral-shell fire herb potted-plant'.split(): svg[k] = re.sub(r'(\d\.\d\d)\d+', r'\1', I[k]['body'])
(R/'data/pics.json').write_text(json.dumps(dict(svg=svg, w=w), ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(w), 'words,', len(svg), 'pictures,', (R/'data/pics.json').stat().st_size, 'bytes'); print('no picture:', *no_pic); print('not course words:', *no_word, sep=' | ')
