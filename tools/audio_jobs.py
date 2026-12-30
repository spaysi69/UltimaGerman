#!/usr/bin/env python3
"""Lists every clip the app needs: [pack, clip id, [[voice, text], ...], speed]. Usage: audio_jobs.py repo out.json"""
import json, re, sys, pathlib
from num2words import num2words
R = pathlib.Path(sys.argv[1])/'data'
V = dict(f1=4, f2=3, f3=1, m1=8, m2=7, m3=9, n=2)
SP = dict(A1=.88, A2=.94, B1=1.0, B2=1.08)
def year(n):
    return num2words(n//100, lang='de') + 'hundert' + (num2words(n % 100, lang='de') if n % 100 else '')
def norm(t):
    t = re.sub(r'[*`„“”"»«]', '', t).replace('’', "'").replace('…', '...')
    t = re.sub(r'\s[–—]\s', ', ', t)
    for a, b in (('z. B.', 'zum Beispiel'), ('Mag.', 'Magister'), ('Dr.', 'Doktor'), ('Nr.', 'Nummer'), ('usw.', 'und so weiter'), ('€', 'Euro'), ('%', ' Prozent'), ('m²', 'Quadratmeter')): t = t.replace(a, b)
    t = re.sub(r'\bca\.', 'circa', t)
    mon = 'Jänner|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember'
    t = re.sub(r'\b(\d{1,2})\. (?=(' + mon + r')\b)', lambda m: num2words(int(m[1]), lang='de', to='ordinal') + ('n ' if re.search(r'(am|den|dem|vom|zum|bis) $', m.string[:m.start()].lower()[-5:]) else ' '), t)
    t = re.sub(r'\b(\d{1,3})\.(\d{3})\b', r'\1\2', t)
    t = re.sub(r'(\d+),(\d)0?\b', lambda m: num2words(int(m[1]), lang='de') + ' Komma ' + num2words(int(m[2]), lang='de'), t)
    t = re.sub(r'\b(1[1-9]\d\d)(er)?\b', lambda m: year(int(m[1])) + (m[2] or ''), t)
    t = re.sub(r'\d+', lambda m: num2words(int(m[0]), lang='de'), t)
    return re.sub(r'\s+', ' ', t.replace(' / ', ', ')).strip()
J = []
def add(pack, cid, parts, sp): J.append([pack, cid, [[v, norm(t)] for v, t in parts], sp])
ref = json.load(open(R/'ref.json'))
for L in json.load(open(R/'lessons.json')):
    add(f'l-{(L["n"]-1)//6+1}', f'l{L["n"]}', [[V[v], t] for _, v, t in L['talk']], SP[L['level']])
for n, its in json.load(open(R/'real.json')).items():
    for i, x in enumerate(its):
        if x['k'] == 'talk': add(f'l-{(int(n)-1)//6+1}', f'r{n}-{i}', [[V[v], t] for _, v, t in x['body']], SP['A1' if int(n) < 9 else 'A2' if int(n) < 19 else 'B1'])
for p in sorted(R.glob('exam-*.json')):
    e = json.load(open(p))
    for i, s in enumerate(e['hoeren'], 1):
        au = [(f'{i}', s['audio'])] if 'audio' in s else [(f'{i}-{k}', t['audio']) for k, t in enumerate(s['texts'], 1)]
        for k, a in au: add('x-' + e['id'], k, [[V[v], t] for _, v, t in a], SP[e['level']])
GV = {'der': 8, 'die': 1, 'das': 4}
def say(t): return re.sub(r'\s*\([^)]*\)', '', t).rstrip('-')   # dictionary notes are for the eye only
# Foreign words the voice gets wrong, written the way they sound
SOUNDS = {'Couch': 'Kautsch', 'Croissant': 'Kroassan', 'Stewardess': 'Stjuardess', 'Steward': 'Stjuard', 'Lkw': 'Elkawee', 'Dirndl': 'Dirndel', 'quer': 'kwer', 'Vignette': 'Winjette', 'Annonce': 'Anongse', 'Zivilcourage': 'Zivilkurasche', 'PIN': 'Pinn', 'Jazz': 'Dschäss', 'Coiffeur': 'Koaför', 'Fauteuil': 'Fotöj', 'Puzzle': 'Passel', 'camp': 'kämp', 'gecamp': 'gekämp', 'mail': 'mehl', 'gemail': 'gemehl', 'her(?=\\.$)': 'hehr', 'Fax': 'Facks', 'check': 'tscheck', 'gecheck': 'getscheck'}
def word(x):
    v, t = plain(x)
    for a, b in SOUNDS.items(): t = re.sub(r'\b' + a, b, t)
    return v, t
def plain(x):
    if x['k'] == 'n':
        pl = x.get('pl') or ''
        if pl == 'pl': pl = ''   # plural only: die Leute
        a = x.get('art') or ''
        t = f"{a} {say(x['de'])}".strip()
        if a in GV and pl and not pl.startswith('-') and pl != x['de'] or (a in GV and pl == x['de']): t += f', die {pl}'
        return GV.get(a.split('/')[0], 3), t + '.'
    if x['k'] == 'v' and x.get('f') and len(x['f']) == 4 and x['f'][2]:
        f = x['f']; return 5, f"{say(x['de'].split('|')[0])}, {f[0]}, {f[1]}, {f[3]} {f[2]}."
    return 3, say(x['de']).rstrip('.!?') + ('?' if x['de'].endswith('?') else '.')
for lv in ('a1', 'a2', 'b1', 'b2'):
    for x in json.load(open(R/f'vocab-{lv}.json')):
        v, t = word(x); add(f'w-{x["u"]:02d}', x['id'], [[v, t]], .92)
S = json.load(open(R/'sentences.json')); n = {}
for s in S:
    k = n[s[0]] = n.get(s[0], 0) + 1
    if k <= 250: add(f's-{s[0].lower()}', f's{s[3]}', [[(3, 8, 1, 5, 4, 7)[k % 6], s[1]]], SP[s[0]])
for i, (lv, t) in enumerate(ref['dict']): add('r-dict', f'd{i}', [[(3, 8)[i % 2], t]], SP[lv])
for k, c in (('verbprep', 4), ('nvv', 3), ('adjprep', 4), ('conn', 4), ('idioms', 2)):
    for i, r in enumerate(ref[k]): add('r-' + k, f'{k}{i}', [[(3, 8, 1, 5)[i % 4], r[c]]], 1.0)
for g in ref['pron']:
    for i, p in enumerate(g['pairs']):
        for w in (0, 1):
            for v in (1, 3, 5, 8): add('p-' + g['id'], f'{i}{"ab"[w]}{v}', [[v, p[w].rstrip('!') + '.']], .9)
# Examples of the grammar lessons, one pack per station
n = 0
for t in json.load(open(R/'grammar.json')):
    for i, (de, _) in enumerate(t['eg']): n += 1; add(f'e-{t["unit"]:02d}', f'{t["id"]}:{i}', [[(3, 8, 1, 5, 4, 7)[n % 6], de]], SP[t['level']])
# Taught lessons: examples (b<step>:<i>), the conversation (r<line>, learner in a voice of the other kind) and the spoken model answer (s)
LV = {L['n']: L['level'] for L in json.load(open(R/'lessons.json'))}
def spoken(t): return re.sub(r'\s+', ' ', re.sub(r'(?<=[.!?]) [–…] ', ' ', re.sub(r'(?<=[a-zäöüß,]) … (wie sagt man) …', r', \1,', t)))
WOMAN = {1, 5, 8, 10, 14, 16, 19, 20, 22, 23, 26, 27, 30, 31, 33, 36, 38, 39, 40, 42}   # who speaks the model answer
SELF = {22: 7, 30: 4, 42: 1}   # the learner's part has a name or a job that fits only one voice
for f in sorted(R.glob('tutor-*.json')):
    for T in json.load(open(f)):
        p, sp, m = f't-{T["n"]:02d}', SP[LV[T['n']]], 0
        for b, B in enumerate(T['blocks']):
            for i, (de, _) in enumerate(B['eg']): m += 1; add(p, f'b{b}:{i}', [[(3, 8, 1, 5, 4, 7)[m % 6], de]], sp)
        me = SELF.get(T['n']) or (3 if T['role']['v'][0] == 'm' else 8)
        for j, t in enumerate(T['role']['turns']): add(p, f'r{j}', [[me, spoken(t['a'][0])] if j % 2 else [V[T['role']['v']], t[0]]], sp)
        who = ((1, 4) if T['n'] in WOMAN else (7, 9))[T['n'] // 2 % 2]
        add(p, 's', [[who, x] for x in re.split(r'(?<=[.!?“]) (?=[A-ZÄÖÜ„])', spoken(T['speak']['m'].replace('\n', ' ')))], sp)
# Articles, pronouns and endings that tell you the gender of the next noun
for i, (st, tx, g) in enumerate(json.load(open(R/'why.json'))['cues']): add('r-genus', f'c{i}', [[(3, 8, 1, 5)[i % 4], re.sub(r' ?…(?=[?!]?$)', '...', tx).replace(' … ', ' ')]], .95)
json.dump(J, open(sys.argv[2], 'w'), ensure_ascii=False)
from collections import Counter
c = Counter(j[0].split('-')[0] for j in J); ch = Counter()
for j in J: ch[j[0].split('-')[0]] += sum(len(t) for _, t in j[2])
print(c, ch, 'est min', sum(ch.values())/13.5/60)
