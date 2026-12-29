#!/usr/bin/env python3
"""Reading library from Klexikon (CC BY-SA 4.0) and the word-form index for tap-to-look-up.
Usage: build_reading.py repo klexikon_dir/data"""
import json, re, sys, pathlib, statistics
import simplemma
R = pathlib.Path(sys.argv[1]); K = pathlib.Path(sys.argv[2]); D = R/'data'
SEL = {
 'Austria': 'Wien Graz Salzburg Linz Innsbruck Tirol Steiermark Vorarlberg Burgenland Donau Alpen Österreichischer_Staatsvertrag Maria_Theresia Habsburger Österreich-Ungarn Schloss_Schönbrunn Bundespräsident Bundesland',
 'Germany and Switzerland': 'Berlin Dresden Hamburg Berliner_Mauer Deutsche_Demokratische_Republik Zürich Liechtenstein Südtirol Bodensee Kanton',
 'People and culture': 'Wolfgang_Amadeus_Mozart Ludwig_van_Beethoven Joseph_Haydn Franz_Schubert Gustav_Klimt Friedensreich_Hundertwasser Sigmund_Freud Oper Theater Museum Bibliothek Kino Film Musik Hochzeit Weihnachten Karneval',
 'Politics and law': 'Verfassung Wahl Europäische_Union Vereinte_Nationen Gemeinde Gericht Gesetz Strafe Polizei Menschenrechte Gleichberechtigung Demokratie Flüchtling Integration',
 'Money and work': 'Euro Geld Bank Steuer Inflation Aktie Versicherung Streik Arbeitslosigkeit Beruf Werbung Tourismus',
 'Learning and language': 'Berufsschule Abitur Schule Universität Studium Kindergarten Deutsche_Sprache Muttersprache Sprichwort Duden Eszett Freundschaft',
 'Health and food': 'Ernährung Vegetarier Veganer Käse Brot Tee Schokolade Wein Bier Zucker Krankenhaus Arzt Impfung Allergie Depression Schlaf Traum Gehirn Herz Alkohol Scheidung Adoption',
 'Nature and environment': 'Umweltschutz Wasserkraft Gletscher Landwirtschaft Trinkwasser Gewitter Erdbeben Lawine Wetter',
 'Technology and media': 'Fahrrad Eisenbahn U-Bahn Straßenbahn Flugzeug Internet Computer Smartphone Zeitung Radio Fernsehen Journalist Datenschutz',
 'Community': 'Feuerwehr Rotes_Kreuz Notruf Verein Ehrenamt Sport Olympische_Spiele Fußball'}
art = {a['klexikon_url'].rsplit('/', 1)[1]: a for a in json.load(open(K/'articles.json'))}
out = []
FIX = [l.split(' => ') for l in (R/'content/reading-fixes.txt').read_text(encoding='utf-8').splitlines() if l and l[0] != '#']; used = set()
def slips(t):
    """Typing slips in the originals: "mit mit", a space before the full stop."""
    return re.sub(r' +([.?!,;:])(?=\s|$)', r'\1', re.sub(r'\b(mit|sind|und|in|von|zu|auf|ist|war|ein|eine|nicht|auch|für) \1\b', r'\1', t))
def clean(t):
    t = re.sub(r'[ \t]+', ' ', t.replace('\u00ad', '')).strip()
    return t
for topic, names in SEL.items():
    for n in names.split():
        p = K/'raw/klexikon'/f'{n}.txt'
        if not p.exists(): print('missing', n); continue
        ps = []
        for para in clean(p.read_text(encoding='utf-8')).split('\n\n'):
            ls = [l.strip() for l in para.split('\n') if l.strip()]
            ls = [l for l in ls if re.search(r'[.!?:"“)]$', l)]
            if ls: ps.append(' '.join(ls))
        words = 0; keep = []
        for q in ps:
            if words > 420: break
            keep.append(q); words += len(q.split())
        txt = slips('\n'.join(keep))
        for a, b in FIX:
            if a in txt: txt = txt.replace(a, b); used.add(a)
        sents = [s for s in re.split(r'(?<=[.!?])\s+', txt) if s]
        if words < 90: continue
        asl = words/len(sents); long = sum(len(w) > 9 for w in re.findall(r'\w+', txt))/words
        sc = asl*.55 + long*38
        out.append(dict(id=re.sub(r'[^a-z0-9]+', '-', n.lower().replace('ä','ae').replace('ö','oe').replace('ü','ue').replace('ß','ss')).strip('-'), t=art.get(n, {}).get('title', n.replace('_', ' ')), topic=topic, n=words, score=round(sc, 2), url='https://klexikon.zum.de/wiki/'+n, x=txt))
for a, _ in FIX:
    if a not in used: print('fix not used:', a)
sc = sorted(a['score'] for a in out); lo, hi = sc[len(sc)//3], sc[len(sc)*2//3]
for a in out: a['lv'] = 'A2' if a['score'] < lo else 'B1' if a['score'] < hi else 'B2'; del a['score']
(D/'reading.json').write_text('[\n' + ',\n'.join(json.dumps(a, ensure_ascii=False, separators=(',', ':')) for a in out) + '\n]', encoding='utf-8')
print(len(out), 'articles', sum(a['n'] for a in out), 'words', statistics.mean(a['n'] for a in out))
# word forms: nouns and other words separately, because "Teile" (parts) and "teile" (I share) differ only in the capital letter
nb = {}; ob = {}; nf = {}; vf = {}
for lv in ('a1', 'a2', 'b1', 'b2'):
    for x in json.load(open(D/f'vocab-{lv}.json')):
        if x['k'] == 'p': continue
        w = re.sub(r' \(.*', '', x['de'].split(',')[0].split('|')[0]).strip()
        (nb if x['k'] == 'n' else ob).setdefault(w.removeprefix('sich ').lower(), x['id'])
        if x['k'] == 'n' and x.get('pl'):
            for f in {x['pl'], x['pl'] + 'n', w + 's', w + 'es', w + 'n'}: nf.setdefault(f.lower(), x['id'])
vb = json.load(open(D/'verbs.json')); vb = vb if isinstance(vb, list) else [dict(v, de=k) for k, v in vb.items()]
for v in vb:
    i = ob.get((v.get('de') or v.get('v') or '').lower())
    if not i: continue
    for f in list(v['p']) + list(v['t']) + list(v['k']) + [v['i'], v['pp']]:
        if f and ' ' not in f: vf.setdefault(f.lower(), i)
txt = [a['x'] for a in out]
for L in json.load(open(D/'lessons.json')): txt += [t[2] for t in L['talk']]
for v in json.load(open(D/'real.json')).values(): txt += [b if isinstance(b, str) else b[2] for x in v for b in x['body']]
for p in D.glob('exam-*.json'):
    txt.append(re.sub(r'"[a-z]+":', ' ', p.read_text(encoding='utf-8')))
for s in json.load(open(D/'sentences.json')): txt.append(s[1])
for p in D.glob('vocab-*.json'): txt += [e if isinstance(e, str) else e[0] for x in json.load(open(p)) for e in x.get('ex') or []]
for t in json.load(open(D/'grammar.json')): txt += [e[0] for e in t['eg']]
toks = {t for x in txt for t in re.findall(r"[A-Za-zÄÖÜäöüß]+(?:-[A-Za-zÄÖÜäöüß]+)*", x)}
def find(t, noun):
    l = t.lower(); A = [nb, nf, ob, vf] if noun else [ob, vf, nb, nf]
    for m in A:
        if l in m: return m[l]
    for c in (simplemma.lemmatize(t, lang='de'), simplemma.lemmatize(l, lang='de')):
        for m in A[::2]:
            if c.lower() in m: return m[c.lower()]
idx = {}; n = 0
for l in {t.lower() for t in toks}:
    lo = find(l, False); up = find(l.capitalize(), True); n += bool(lo or up)
    if lo and ob.get(l) != lo and not (l not in ob and l in nb and nb[l] == lo): idx[l] = lo
    if up and up != lo and nb.get(l) != up: idx[l.capitalize()] = up
(D/'forms.json').write_text(json.dumps(idx, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(toks), 'tokens', n, 'covered', len(idx), 'forms')
