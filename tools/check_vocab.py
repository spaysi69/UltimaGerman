"""Cross-check content/vocab against german-nouns + german-verbs-dict; report duplicates and coverage.
Usage: python tools/check_vocab.py <data_dir>"""
import csv,json,re,sys,glob,collections
D=sys.argv[1]
def load():
    out=[];unit=None
    for lv in ['a1','a2','b1','b2']:
        for ln in open(f'content/vocab/{lv}.txt',encoding='utf8'):
            ln=ln.rstrip('\n')
            if not ln: continue
            if ln[0]=='@': unit=int(ln[1:].split(' ')[0]);continue
            p=ln.split('|');at=p[-1]=='A' and len(p)>2
            if at:p=p[:-1]
            h=p[0];e=dict(lv=lv.upper(),u=unit,at=at,raw=ln)
            m=re.match(r'(der|die|das) (.+)$',h)
            if h.startswith('v '): e.update(k='v',de=h[2:],en=p[1])
            elif h.startswith('p '): e.update(k='p',de=h[2:],en=p[1])
            elif m and len(p)==3: e.update(k='n',art=m[1],de=m[2],pl=p[1],en=p[2])
            else: e.update(k='x',de=h,en=p[1])
            if len(p)>3 or 'en' not in e: print('BAD',ln)
            out.append(e)
    return out
if __name__=='__main__':
    V=load()
    G=collections.defaultdict(lambda:[set(),set()])
    for r in csv.DictReader(open(D+'/gnx/german_nouns/nouns.csv',encoding='utf8')):
        g=G[r['lemma']]
        for k in ['genus','genus 1','genus 2','genus 3','genus 4']:
            if r[k]: g[0].add({'m':'der','f':'die','n':'das'}.get(r[k],r[k]))
        for k,v in r.items():
            if k.startswith('nominativ plural') and v: g[1].add(v)
    vb=json.load(open(D+'/german-verbs-dict-3.4.0/package/dist/verbs.json'))
    seen={};dup=[];bad=[];nof=[]
    for e in V:
        key=(e['k'],re.sub(r'^sich ','',re.sub(r' \(.*','',e['de'])))
        if key in seen: dup.append((e['de'],e['u'],seen[key]))
        else: seen[key]=e['u']
        if e['k']=='n':
            w=e['de'];g=G.get(w)
            if not g or not g[0]: nof.append(w);continue
            if e['pl']=='pl':
                continue
            if e['art'] not in g[0]: bad.append(('GENDER',e['raw'],g[0]))
            if e['pl']!='-' and g[1] and e['pl'] not in g[1]: bad.append(('PLURAL',e['raw'],g[1]))
        if e['k']=='v':
            w=key[1]
            if w not in vb: nof.append('v '+w)
    print('entries',len(V));print('DUP',len(dup),dup)
    print('BAD',len(bad));[print(*b) for b in bad]
    print('NOTFOUND',len(nof),nof)
    heads={k[1].lower() for k in seen}
    ref=collections.defaultdict(set)
    for lv in ['a1','a2','b1']:
        for f in glob.glob(D+f'/ilkermeliksitki_goethe-institute-wordlist/{lv}/*.tsv'):
            for ln in list(open(f,encoding='utf8'))[1:]:
                w=re.sub(r'\(\d+\)','',ln.split('\t')[0]).strip()
                w=re.split(r'[,/]',w)[0];w=re.sub(r'^(der|die|das|sich) ','',w).strip().lower()
                w=re.sub(r'\(.*?\)','',w).strip('- ')
                if w: ref[lv].add(w)
    allref=set().union(*ref.values());miss=sorted(w for w in allref if w not in heads)
    print('REF',{k:len(v) for k,v in ref.items()},'missing',len(miss),'/',len(allref));print(' '.join(m.replace(' ','_') for m in miss))
