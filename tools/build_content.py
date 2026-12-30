#!/usr/bin/env python3
"""Turns the authored files in content/ into the JSON the app loads. Usage: build_content.py [repo]"""
import json, re, sys, yaml, pathlib
R = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
C, D = R/'content', R/'data'
errs = []
def quotes(o):
    """Texts are typed with straight quotes. German gets „…“, English gets “…”."""
    if isinstance(o, str): return re.sub(r'(?<![\w=])"([^"“”„\n]+)"(?!\w)', r'“\1”', re.sub(r'„([^"“”„]*)"', r'„\1“', o))
    if isinstance(o, list): return [quotes(x) for x in o]
    return {k: quotes(v) for k, v in o.items()} if isinstance(o, dict) else o
def bad(*a): errs.append(' '.join(map(str, a)))
def dump(name, o):
    p = D/name; p.parent.mkdir(exist_ok=True, parents=True)
    p.write_text(json.dumps(quotes(o), ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
def rows(path, n=None):
    out = []
    for i, l in enumerate((C/path).read_text(encoding='utf-8').splitlines(), 1):
        if not l.strip() or l.startswith('#'): continue
        c = [x.strip() for x in l.split('|')]
        if n and len(c) != n: bad(path, i, 'columns', len(c), l[:60])
        out.append(c)
    return out

def tables(b):
    # A first row of labels is a header: no German in it, or its first cell is empty. Everything else starts with data.
    o = []
    for i, l in enumerate(b):
        if l.startswith('|') and not (i and b[i-1].startswith('|')):
            c = [x.strip() for x in l.strip().strip('|').split('|')]
            if not (l.startswith('| |') or '*' not in l or c[0].startswith('Putting')) or c[0] in ('A ah', 'Nom.', 'Lesen'): o.append('|~~|' if len(c) > 3 else '|~|')
        o.append(l)
    return o

# ---------- grammar
topics = []
for lv in ('a1', 'a2', 'b1', 'b2'):
    t = None
    for i, l in enumerate((C/f'grammar/{lv}.txt').read_text(encoding='utf-8').splitlines(), 1):
        w = f'grammar/{lv}:{i}'
        if l.startswith('# '):
            c = [x.strip() for x in l[2:].split('|')]
            if len(c) != 4: bad(w, 'header', l)
            t = dict(id=c[0], level=c[1], unit=int(c[2]), title=c[3], sum='', body=[], how=[], eg=[], pit=[], tip='', rel=[], ex=[]); topics.append(t); continue
        if t is None or not l.strip():
            if t is not None and t['body'] and t['body'][-1] != '': t['body'].append('')
            continue
        m, why = l[:2], ''
        if m in ('= ', '? ', '~ ') or m == '> ' and '=>' in l:
            l, _, why = l.partition(' // ')
        k = len(t['ex'])
        if m == '@ ': t['how'].append(l[2:].strip())
        elif m == '+ ':
            de, _, en = l[2:].partition(' // ')
            if not en: bad(w, 'example without English', l)
            t['eg'].append([de.strip(), en.strip()])
        elif m == '% ': t['tip'] += (' ' if t['tip'] else '') + l[2:].strip()
        elif m == '& ': t['rel'] += l[2:].split()
        elif m == '> ' and '=>' not in l: t['sum'] += (' ' if t['sum'] else '') + l[2:].strip()
        elif m == '> ':
            q, a = l[2:].split('=>', 1)
            t['ex'].append(dict(t='x', q=q.strip(), a=[x.strip() for x in a.split('||')]))
        elif m == '! ': t['pit'].append(l[2:].strip())
        elif m == '= ':
            g = re.findall(r'\{([^}]*)\}', l)
            if not g: bad(w, 'no gap', l)
            t['ex'].append(dict(t='g', q=re.sub(r'\{[^}]*\}', '{}', l[2:].strip()), a=[[y.strip() for y in x.split('/')] for x in g]))
        elif m == '? ':
            c = [x.strip() for x in l[2:].split(' | ')]
            if len(c) < 3 : bad(w, 'mc', l)
            t['ex'].append(dict(t='m', q=c[0], a=c[1], w=c[2:]))
            if len(set(c[1:])) != len(c[1:]): bad(w, 'dup options', l)
        elif m == '~ ':
            s = l[2:].strip()
            t['ex'].append(dict(t='o', q=[x.strip() for x in s.split('|')]))
        else: t['body'].append(l.rstrip())
        if why and len(t['ex']) > k: t['ex'][-1]['e'] = why.strip()
more = dict(x.split('\n', 1) for x in re.split(r'^# ', (C/'grammar/more.txt').read_text(encoding='utf-8'), flags=re.M)[1:])   # longer explanations
for x in more:
    if x not in {t['id'] for t in topics}: bad('grammar/more', 'unknown topic', x)
gids = {t['id'] for t in topics}
for t in topics:
    while t['body'] and not t['body'][-1]: t['body'].pop()
    t['body'] = '\n'.join(t['body'])
    if not t['sum'] or not t['body'] or len(t['ex']) < 5: bad('grammar', t['id'], 'incomplete', len(t['ex']))
    if not t['how'] or len(t['eg']) < 3: bad('grammar', t['id'], 'needs steps and examples')
    for x in t['rel']:
        if x not in gids or x == t['id']: bad('grammar', t['id'], 'unknown related topic', x)
    if t['id'] in more: t['more'] = '\n'.join(tables(more[t['id']].strip().split('\n')))
    for x in ('tip', 'rel'):
        if not t[x]: del t[x]
if len({t['id'] for t in topics}) != len(topics): bad('dup grammar ids')

# ---------- lessons
lessons, cur = [], None
for f in ('a', 'b1', 'b2'):
    for i, l in enumerate((C/f'lessons/{f}.txt').read_text(encoding='utf-8').splitlines(), 1):
        w = f'lessons/{f}:{i}'
        if not l.strip(): continue
        if l.startswith('@'):
            n, title, flag = (l[1:].split('|') + [''])[:3]
            n = int(n)
            cur = dict(n=n, title=title, level='A1' if n < 9 else 'A2' if n < 19 else 'B1' if n < 31 else 'B2', goal=[], talk=[], q=[], note='', write='', speak='')
            if flag == 'own': cur['own'] = 1
            lessons.append(cur); continue
        k, _, v = l.partition(': ')
        if k in ('goal', 'book'): cur[k] = v.split('|')
        elif k in ('note', 'write', 'speak'): cur[k] = v
        elif k == 'q':
            c = [x.strip() for x in v.split('||')]
            if len(c) != 4: bad(w, 'q', l)
            cur['q'].append(c)
        elif re.match(r'^[^@]+@[nfm]\d?$', k):
            who, vo = k.split('@'); cur['talk'].append([who, vo, v])
        else: bad(w, 'unparsed', l[:80])
for L in lessons:
    if not (len(L['q']) == 4 and len(L['talk']) >= 4 and L['note'] and L['write'] and L['speak'] and len(L['goal']) >= 2): bad('lesson', L['n'], 'incomplete')
if [L['n'] for L in lessons] != list(range(1, 43)): bad('lesson numbers')

# ---------- taught lessons: the dialogue explained, the language step by step, a conversation, a test and model answers
def item(l, w):
    """One exercise line: "= gap", "? choice", "~ order", "> rewrite => answer"; a digit after the sign names the step it belongs to."""
    m = re.match(r'^([=?~>])(\d?) (.+)$', l)
    if not m: bad(w, 'exercise', l[:80]); return None
    k, st, x = m.groups(); x, _, why = x.partition(' // ')
    if k == '=':
        g = re.findall(r'\{([^}]*)\}', x)
        if not g: bad(w, 'no gap', l)
        o = dict(t='g', q=re.sub(r'\{[^}]*\}', '{}', x.strip()), a=[[y.strip() for y in z.split('/')] for z in g])
    elif k == '?':
        c = [y.strip() for y in x.split(' | ')]
        if len(c) < 3 or len(set(c[1:])) != len(c[1:]): bad(w, 'choice', l)
        o = dict(t='m', q=c[0], a=c[1], w=c[2:])
    elif k == '~': o = dict(t='o', q=[y.strip() for y in x.split('|')])
    else:
        q, sep, a = x.partition('=>')
        if not sep: bad(w, 'rewrite without answer', l)
        o = dict(t='x', q=q.strip(), a=[y.strip() for y in a.split('||')])
    if why: o['e'] = why.strip()
    if st: o['b'] = int(st)
    return o
tutor = []
for f in sorted((C/'tutor').glob('[0-9]*.txt')):
    L = None; sec = None
    for i, l in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
        w = f'tutor/{f.name}:{i}'
        if l.startswith('@'):
            n, mn, t = l[1:].split('|')
            L = dict(n=int(n), min=int(mn), t=t, intro=[], lines=[], blocks=[], bad=[], role=None, test=[], write=dict(m=[], n=[]), speak=dict(m=[], n=[]), home=[]); sec = 'intro'; tutor.append(L); continue
        if l.startswith('== '):
            h = l[3:].strip(); k, _, rest = h.partition(' ')
            if h in ('lines', 'mistakes', 'test', 'write', 'speak', 'home'): sec = h
            elif k == 'role':
                a = [y.strip() for y in rest.split('|')]
                if len(a) != 3 or a[1] not in ('f1','f2','f3','m1','m2','m3'): bad(w, 'role header', l)
                L['role'] = dict(t=a[0], v=a[1], s=a[2], turns=[]); sec = 'role'
            else:
                kind = k if k in ('say', 'learn', 'exam') and rest else ''
                L['blocks'].append(dict(k=kind, t=rest if kind else h, body=[], eg=[], ex=[])); sec = 'block'
            continue
        if sec in ('write', 'speak'):
            if l.startswith('-- '): L[sec]['n'].append(l[3:].strip())
            elif not L[sec]['n']: L[sec]['m'].append(l)
            elif l.strip(): bad(w, 'text after the notes', l[:60])
            continue
        if not l.strip():
            if sec == 'block' and L['blocks'][-1]['body'] and L['blocks'][-1]['body'][-1]: L['blocks'][-1]['body'].append('')
            continue
        if sec == 'intro': L['intro'].append(l.strip())
        elif sec == 'lines':
            k, _, t = l.partition(' '); L['lines'].append([int(k), t.strip()])
        elif sec == 'mistakes':
            x, _, why = l.partition(' // '); q, sep, a = x.partition('=>')
            if not sep or not why: bad(w, 'mistake', l[:80])
            L['bad'].append(dict(t='x', q=q.strip(), a=[y.strip() for y in a.split('||')], e=why.strip()))
        elif sec == 'role':
            if l.startswith('< '):
                de, sep, en = l[2:].partition(' // ')
                if not sep: bad(w, 'role line without English', l[:80])
                L['role']['turns'].append([de.strip(), en.strip()])
            elif l.startswith('> '):
                q, sep, a = l[2:].partition('=>')
                if not sep: bad(w, 'role reply', l[:80])
                L['role']['turns'].append(dict(q=q.strip(), a=[y.strip() for y in a.split('||')]))
            else: bad(w, 'role', l[:80])
        elif sec == 'test': L['test'].append(item(l, w))
        elif sec == 'home': L['home'].append(l.removeprefix('- ').strip())
        else:
            B = L['blocks'][-1]
            if l.startswith('+ '):
                de, sep, en = l[2:].partition(' // ')
                if not sep: bad(w, 'example without English', l[:80])
                B['eg'].append([de.strip(), en.strip()])
            elif re.match(r'^[=?~>] ', l): B['ex'].append(item(l, w))
            else: B['body'].append(l.rstrip())
for L in tutor:
    n = L['n']; T = lessons[n - 1]; T['tt'] = L['t']; T['min'] = L['min']
    xw = next((i for i, B in enumerate(L['blocks']) if B['k'] == 'exam'), None)
    if xw is not None: T['xw'] = [xw + 2, L['blocks'][xw]['t']]   # its step in the lesson
    for B in L['blocks']:
        while B['body'] and not B['body'][-1]: B['body'].pop()
        B['body'] = '\n'.join(tables(B['body']))
        if not B['k']: del B['k']
        if not B['body']: bad('tutor', n, 'empty step', B['t'])
        if 'k' not in B and (len(B['eg']) < 2 or len(B['ex']) < 3): bad('tutor', n, 'step needs examples and exercises', B['t'])
    for x in ('write', 'speak'): L[x]['m'] = '\n'.join(L[x]['m']).strip()
    nb = len(L['blocks'])
    if [k for k, _ in L['lines'] if not 0 < k <= len(T['talk'])]: bad('tutor', n, 'line number')
    if len(L['lines']) < min(4, len(T['talk'])) or nb < 4 or len(L['bad']) < 4 or not L['role'] or len(L['role']['turns']) < 6 or len(L['test']) < 8 or len(L['home']) < 2: bad('tutor', n, 'incomplete')
    if not L['write']['m'] or not L['speak']['m'] or len(L['write']['n']) < 2 or len(L['speak']['n']) < 2: bad('tutor', n, 'model answers')
    if any(not 0 < x.get('b', 0) <= nb for x in L['test'] if x): bad('tutor', n, 'test item without a step')
    if len(L['role']['turns']) % 2 or any(isinstance(x, dict) != (i % 2 == 1) for i, x in enumerate(L['role']['turns'])): bad('tutor', n, 'role turns must alternate')
if [L['n'] for L in tutor] != list(range(1, len(tutor) + 1)): bad('tutor numbers')

# A second dialogue and an everyday text for each station
real, it = {}, None
for i, l in enumerate((C/'lessons/more.txt').read_text(encoding='utf-8').splitlines(), 1):
    w = f'lessons/more:{i}'
    if not l.strip() or l.startswith('#'): continue
    if l.startswith('@'):
        c = l[1:].split('|')
        if len(c) != (4 if c[1] == 'text' else 3): bad(w, 'header', l)
        it = dict(k=c[1], t=c[2], body=[], q=[]); real.setdefault(c[0], []).append(it)
        if c[1] == 'text': it['kind'] = c[3]
    elif l.startswith('q: '):
        c = [x.strip() for x in l[3:].split('||')]
        if len(c) != 4 or len(set(c)) != 4: bad(w, 'q', l)
        it['q'].append(c)
    elif it['k'] == 'talk':
        m = re.match(r'^([^@:]+)@([fm][123]|n): (.+)$', l)
        if m: it['body'].append(list(m.groups()))
        else: bad(w, 'unparsed', l[:80])
    else: it['body'].append(l)
for n in range(1, 43):
    v = real.get(str(n), [])
    if not any(x['k'] == 'text' for x in v) or n < 31 and not any(x['k'] == 'talk' for x in v) or any(len(x['q']) != 3 for x in v): bad('real life', n, 'incomplete')

# ---------- exams
INTRO = {
 ('B1','lesen',0):'Lesen Sie den Text und die Aufgaben. Sind die Aussagen richtig oder falsch?',
 ('B1','lesen',1):'Lesen Sie die Texte aus der Presse und die Aufgaben. Wählen Sie bei jeder Aufgabe die richtige Lösung.',
 ('B1','lesen',2):'Lesen Sie die Situationen und die Anzeigen. Welche Anzeige passt zu welcher Situation? Für eine Situation gibt es keine passende Anzeige. Wählen Sie dann 0.',
 ('B1','lesen',3):'Lesen Sie die Texte. Ist die Person dafür?',
 ('B1','lesen',4):'Lesen Sie die Aufgaben und den Text. Wählen Sie bei jeder Aufgabe die richtige Lösung.',
 ('B1','hoeren',0):'Sie hören fünf kurze Texte. Sie hören jeden Text zweimal. Zu jedem Text lösen Sie zwei Aufgaben.',
 ('B1','hoeren',1):'Sie hören einen Text einmal. Wählen Sie bei jeder Aufgabe die richtige Lösung.',
 ('B1','hoeren',2):'Sie hören ein Gespräch einmal. Sind die Aussagen richtig oder falsch?',
 ('B1','hoeren',3):'Sie hören eine Diskussion zweimal. Wer sagt was?',
 ('B2','lesen',0):'Lesen Sie den Text und die Aufgaben. Wählen Sie die richtige Antwort.',
 ('B2','lesen',1):'Lesen Sie die fünf Texte und die zehn Überschriften. Welche Überschrift passt zu welchem Text? Zu jedem Text passt nur eine Überschrift.',
 ('B2','lesen',2):'Bei der Kopie dieses Zeitungsartikels ist der rechte Rand abgeschnitten worden. Rekonstruieren Sie die fehlenden Wörter oder Wortteile.',
 ('B2','lesen',3):'Lesen Sie den Brief und ergänzen Sie die fehlenden Wörter. In jede Lücke passt nur ein Wort.',
 ('B2','hoeren',0):'Sie hören eine Radiosendung. Sie hören den Text zweimal. Kreuzen Sie an, ob die Aussagen richtig oder falsch sind.',
 ('B2','hoeren',1):'Sie hören ein Gespräch zwischen zwei Personen, die Informationen austauschen. Sie hören den Text einmal. Ergänzen Sie die fehlenden Zahlen und kreuzen Sie die passenden Kästchen an.',
 ('A1','lesen',1):'Lesen Sie den Text und die Aufgaben. Ja oder nein?',
 ('A2','lesen',1):'Lesen Sie den Text und wählen Sie die richtige Antwort.',
}
# points per section: (raw items -> points)
PTS = {'B1': {'lesen': None, 'hoeren': None}, 'B2': {'lesen': [5,5,5,5], 'hoeren': [10,10]}}
TIME = {'A1': (25,10,20), 'A2': (30,15,30), 'B1': (65,40,60), 'B2': (90,30,90)}
def script(txt, w):
    out = []
    for l in txt.strip().splitlines():
        m = re.match(r'^([^@:]+)@([nfm]\d?): (.+)$', l.strip())
        if not m: bad(w, 'audio line', l[:80]); continue
        out.append(list(m.groups()))
    return out
def split(txt): return [[c.strip() for c in l.split('||')] for l in txt.strip().splitlines() if l.strip()]
def rfitems(txt, w, ok=('R','F')):
    r = []
    for c in split(txt):
        if len(c) < 2 or c[1] not in ok: bad(w, 'rf', c)
        r.append(dict(q=c[0], a=c[1], **({'e': c[2]} if len(c) > 2 else {})))
    return r
def mcitems(txt, w, n=(3,)):
    r = []
    for c in split(txt):
        if len(c)-1 not in n: bad(w, 'mc options', len(c)-1, c[0][:50])
        if len(set(c[1:])) != len(c)-1: bad(w, 'dup options', c)
        r.append(dict(q=c[0], a=c[1], w=c[2:]))
    return r
def section(ex, mod, i, s):
    w = f'{ex["id"]}/{mod}{i+1}'; lv = ex['level']; o = dict(type=s['type'])
    o['intro'] = s.get('intro') or INTRO.get((lv, mod, i)) or bad(w, 'no intro') or ''
    for k in ('title', 'lead', 'question', 'pts', 'plays', 'rflabels', 'who', 'cols'):
        if k in s: o[k] = s[k]
    if 'text' in s and s['type'] not in ('cut', 'gaps'): o['text'] = s['text'].strip()
    if 'audio' in s: o['audio'] = script(s['audio'], w)
    t = s['type']; n = 0
    if t == 'rf': o['items'] = rfitems(s['items'], w); n = len(o['items'])
    elif t == 'mc':
        if 'parts' in s:
            o['parts'] = [dict(title=p.get('title', ''), text=p['text'].strip(), items=mcitems(p['items'], w)) for p in s['parts']]
            n = sum(len(p['items']) for p in o['parts'])
        else: o['items'] = mcitems(s['items'], w); n = len(o['items'])
    elif t == 'match':
        ads = []
        for l in s['ads'].strip().splitlines():
            m = re.match(r'^(\w)\) (.+?) :: (.+)$', l.strip())
            if not m: bad(w, 'ad', l[:60]); continue
            ads.append(list(m.groups()))
        o['ads'] = ads; o['items'] = [dict(q=c[0], a=c[1], **({'e': c[2]} if len(c) > 2 else {})) for c in split(s['items'])]
        ids = {a[0] for a in ads} | {'0'}
        for it in o['items']:
            if it['a'] not in ids: bad(w, 'answer', it)
        used = [it['a'] for it in o['items']]
        if len(set(used)) != len(used): bad(w, 'letter used twice', used)
        n = len(o['items'])
    elif t == 'jn':
        o['items'] = []
        for c in split(s['items']):
            who, tx = c[0].split(' :: ')
            if c[1] not in 'JN': bad(w, c)
            o['items'].append(dict(who=who, q=tx, a=c[1], **({'e': c[2]} if len(c) > 2 else {})))
        n = len(o['items'])
    elif t == 'h1':
        o['texts'] = []
        for tx in s['texts']:
            its = []
            for l in tx['items'].strip().splitlines():
                k, _, v = l.strip().partition(': ')
                if k == 'rf': its += [dict(k='rf', **x) for x in rfitems(v, w)]
                elif k == 'mc': its += [dict(k='mc', **x) for x in mcitems(v, w)]
                else: bad(w, 'h1', l)
            o['texts'].append(dict(audio=script(tx['audio'], w), items=its)); n += len(its)
    elif t == 'who':
        o['items'] = rfitems(s['items'], w, ('a', 'b', 'c')); n = len(o['items'])
    elif t == 'head':
        o['heads'] = [list(re.match(r'^(\w)\) (.+)$', l.strip()).groups()) for l in s['heads'].strip().splitlines()]
        o['items'] = [dict(q=c[0], a=c[1]) for c in split(s['items'])]
        if len(o['heads']) != 10: bad(w, 'heads', len(o['heads']))
        for it in o['items']:
            if it['a'] not in {h[0] for h in o['heads']}: bad(w, it)
        n = len(o['items'])
    elif t == 'cut':
        ls = s['text'].strip().splitlines(); o['lines'] = []
        for l in ls:
            m = re.search(r'\{([^}]*)\}(\S*)$', l)
            if m:
                v, _, miss = m.group(1).rpartition('|')
                o['lines'].append([l[:m.start()] + v, miss, m.group(2)]); n += 1
            else: o['lines'].append([l])
        if '{' in ''.join(x[0] for x in o['lines']): bad(w, 'stray brace')
    elif t == 'gaps':
        o['text'] = re.sub(r'\{[^}]*\}', '{}', s['text'].strip())
        o['a'] = [g.split('/') for g in re.findall(r'\{([^}]*)\}', s['text'])]; n = len(o['a'])
    elif t == 'table':
        o['rows'] = []
        for c in split(s['rows']):
            vals = [x.strip() for x in c[2].split('|')]
            if len(vals) != 3: bad(w, 'row', c)
            if c[1] == 'num': o['rows'].append(dict(q=c[0], a=[int(x) for x in vals])); n += 3
            else:
                opt = [x.strip() for x in c[1].split(',')]; a = []
                for v in vals:
                    got = [] if v == '-' else [x.strip() for x in v.split(',')]
                    if any(g not in opt for g in got): bad(w, 'box', got, opt)
                    a.append([int(x in got) for x in opt])
                o['rows'].append(dict(q=c[0], opt=opt, a=a)); n += 6
    elif t == 'notes':
        o['items'] = [dict(q=c[0], a=[x.strip() for x in c[1].split(' / ')]) for c in split(s['items'])]; n = len(o['items'])
    else: bad(w, 'type', t)
    if 'audio' in o and 'plays' not in o: bad(w, 'plays missing')
    o['n'] = n
    if 'pts' not in o and lv == 'B2': o['pts'] = PTS['B2'][mod][i]
    if 'rflabels' in o: pass
    return o
WANT = {'B1': dict(lesen=[6,6,7,7,4], hoeren=[10,5,7,8]), 'B2': dict(lesen=[5,5,10,10], hoeren=[10,45]), 'A1': dict(lesen=[5,5,5], hoeren=[5,5,5]), 'A2': dict(lesen=[5,5], hoeren=[5,5,5])}
exams = []
for p in sorted((C/'exams').glob('*.yaml')):
    e = yaml.safe_load(p.read_text(encoding='utf-8'))
    o = dict(id=e['id'], level=e['level'], title=e['title'], time=TIME[e['level']])
    for mod in ('lesen', 'hoeren'):
        o[mod] = [section(e, mod, i, s) for i, s in enumerate(e[mod])]
        got = [s['n'] for s in o[mod]]
        if got != WANT[e['level']][mod]: bad(e['id'], mod, 'items', got, 'want', WANT[e['level']][mod])
    o['schreiben'] = []
    for s in e['schreiben']:
        x = {k: (v.strip() if isinstance(v, str) else v) for k, v in s.items()}
        if 'points' in x: x['points'] = x['points'].splitlines()
        if 'form' in x: x['items'] = [dict(q=c[0], a=[y.strip() for y in c[1].split(' / ')]) for c in split(s['items'])]
        else:
            n = len(x['model'].split())
            if n < x['words'] * .9: bad(e['id'], x['title'], 'model short', n, x['words'])
            x['modelWords'] = n
        o['schreiben'].append(x)
    o['sprechen'] = []
    for s in e['sprechen']:
        x = {k: (v.strip() if isinstance(v, str) else v) for k, v in s.items()}
        x['points'] = x['points'].splitlines()
        for im in x.get('images', []):
            if not (R/f'img/{im}.jpg').exists(): bad(e['id'], 'img', im)
        o['sprechen'].append(x)
    want = {'B1': 100, 'B2': 30, 'A1': 15, 'A2': 15}[e['level']]
    if sum(x['pts'] for x in o['schreiben']) != want: bad(e['id'], 'schreiben pts')
    exams.append(o); dump(f'exam-{e["id"]}.json', o)
dump('exams.json', [dict(id=e['id'], level=e['level'], title=e['title'], time=e['time']) for e in exams])

# ---------- reference lists
ref = {}
ref['verbprep'] = rows('ref/verbprep.txt', 5); ref['nvv'] = rows('ref/nvv.txt', 4); ref['adjprep'] = rows('ref/adjprep.txt', 5)
ref['dach'] = rows('ref/dach.txt', 4); ref['idioms'] = rows('ref/idioms.txt', 3); ref['conn'] = rows('ref/connectors.txt', 5); ref['dict'] = rows('ref/ortho.txt', 2)
ph = []
for l in (C/'ref/phrases.txt').read_text(encoding='utf-8').splitlines():
    if l.startswith('@'): a = l[1:].split('|'); ph.append(dict(k=a[0], title=a[1], lv=a[2].upper().split(), g=[]))
    elif l.strip(): c = l.split('|'); ph[-1]['g'].append([c[0], c[1:]])
ref['phrases'] = ph
pr = []
for l in (C/'ref/pron.txt').read_text(encoding='utf-8').splitlines():
    if l.startswith('@'): a = l[1:].split('|'); pr.append(dict(id=a[0], title=a[1], tip=a[2], pairs=[]))
    elif l.strip():
        c = l.split('|')
        if len(c) != 4: bad('pron', l)
        pr[-1]['pairs'].append(c)
ref['pron'] = pr
for name in ('verbprep', 'adjprep'):
    for r in ref[name]:
        if r[2] not in 'AD': bad(name, r)
dump('ref.json', ref)

# Tap dictionary: function words, names, inflected and rare words. Equal counts of forms and meanings pair up one to one.
gl = {}; names = []
for l in (R/'content/ref/gloss.txt').read_text(encoding='utf-8').splitlines():
    if not l.strip() or l[0] == '#': continue
    if l[0] == '@': names += l[1:].split(); continue
    if l[0] == '=': # a part without its own "word: " belongs to the meaning before it
        for q in l[1:].split('; '):
            m = re.match(r"([\wÀ-ÿ’'-]+): (.+)", q)
            if not m: gl[last][0] += '; ' + q; continue
            last = m[1].lower()
            if last in gl: bad('gloss twice', last); last = '#'; gl['#'] = ['']; continue
            gl[last] = [m[2]]
        gl.pop('#', 0); continue
    c = l.split('|'); w = c[0].lower().split(); m = c[1]
    if len(c) > 2 and c[2] != '!' and c[2] not in {t['id'] for t in topics}: bad('gloss topic', l)
    ms = m.split('; ') if len(w) > 1 and len(m.split('; ')) == len(w) else m.split(', ') if len(w) > 1 and '(' not in m and len(m.split(', ')) == len(w) else [m] * len(w)
    if len(set(w)) < len(w): bad('gloss twice in line', l)
    for a, b in zip(w, ms):
        if a in gl: bad('gloss twice', a); continue
        gl[a] = [b] + c[2:]
dump('gloss.json', {'w': gl, 'names': ' '.join(sorted(set(names)))})
g = dict(info=yaml.safe_load((C/'examinfo.yaml').read_text(encoding='utf-8')), res=yaml.safe_load((C/'resources.yaml').read_text(encoding='utf-8')), method=[])
for l in (C/'method.txt').read_text(encoding='utf-8').splitlines():
    if l.startswith('@'): g['method'].append([l[1:], ''])
    else: g['method'][-1][1] += l + '\n'
dump('guide.json', g); dump('grammar.json', topics); dump('lessons.json', lessons); dump('real.json', real)
for k in range(0, len(tutor), 6): dump(f'tutor-{k//6+1}.json', tutor[k:k+6])
print(len(topics), 'topics', sum(len(t['ex']) for t in topics), 'exercises |', len(lessons), 'lessons |', len(exams), 'exams |', {k: len(v) for k, v in ref.items()})
if errs: print(len(errs), 'PROBLEMS'); print('\n'.join(errs[:200])); sys.exit(1)
