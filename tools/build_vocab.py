"""Merge content/vocab -> data/vocab-<level>.json + data/verbs.json + data/sentences.json
Usage: python -I tools/build_vocab.py <repo> <data_dir> <tat.pkl>"""
import csv,json,re,sys,pickle,collections,os
R,D,T=sys.argv[1:4]
sys.path.insert(0,R+'/tools')
from verbforms import forms
SEIN=set("""sein bleiben werden gehen kommen fahren fliegen laufen rennen reisen wandern steigen einsteigen aussteigen umsteigen aufstehen einschlafen aufwachen ankommen abfahren abfliegen losfahren mitkommen mitfahren zurückkommen wiederkommen verreisen landen starten passieren geschehen fallen hinfallen stürzen springen klettern schwimmen spazieren reiten umziehen einziehen ausziehen auswandern einwandern zuwandern abwandern zurückkehren aufwachsen wachsen sterben verschwinden auftauchen entstehen gelingen scheitern begegnen folgen fliehen flüchten ausweichen zusammenstoßen platzen explodieren sinken ansteigen steigen zurückgehen aufbrechen eintreten beitreten auftreten zurücktreten ausbrechen einbrechen schmelzen austrocknen vorkommen aussterben erscheinen verlaufen ablaufen erfolgen ausfallen eingehen aufsteigen einfallen schrumpfen altern vereinsamen übersiedeln stolpern abbiegen anreisen abreisen vorbeigehen weggehen fortgehen ausgehen rasen fließen auskommen zurechtkommen entgegenkommen erschrecken erröten kaputtgehen vorgehen umgehen auffallen durchfallen zurückfahren abweichen vorbeigehen dazukommen hinzukommen verblühen eintauchen spazierengehen joggen pendeln bummeln eilen schwinden reifen verfallen anwachsen zunehmen_x treten loswerden vorbeikommen vergehen weitergehen hingehen abstürzen kentern ersticken verhungern auslaufen austreten verdunsten einfrieren abschwellen zusammenwachsen schwerfallen leichtfallen hochfahren umfallen eindringen eintreffen untergehen umkehren einspringen schiefgehen wegfallen verbleiben misslingen missglücken aufkommen nachgehen schleichen schlüpfen zusammenbrechen ausklingen herumgehen wegfahren weiterfahren einlaufen gleiten einbiegen einreisen zerbrechen umkommen herumlaufen vorbeifahren weglaufen zukommen emigrieren vertrocknen vorankommen klarkommen""".split())-{'verfallen','ausziehen'}
nouns=collections.defaultdict(list)
for r in csv.DictReader(open(D+'/gnx/german_nouns/nouns.csv',encoding='utf8')): nouns[r['lemma']].append(r)
VB=json.load(open(D+'/german-verbs-dict-3.4.0/package/dist/verbs.json'))
# The source dictionary only tells us which verbs exist. Its forms are unreliable (old spelling, wrong prefixes), so tools/verbforms.py makes them.
KNOWN=set(VB)|set('frühstücken surfen chatten klicken immatrikulieren restaurieren schlussfolgern recherchieren streamen adoptieren'.split())
def F(w): return forms(w,KNOWN)
def sepn(w): p=F(w)['p'][2].split(' ',1);return p[1].replace(' ','') if len(p)>1 else ''
FQ={}
for i,l in enumerate(open(D+'/de_50k.txt',encoding='utf8')): FQ.setdefault(l.split(' ')[0].lower(),i+1)
IPA={}
for l in open(D+'/open-dict-data_ipa-dict/data/de.txt',encoding='utf8'):
    a,_,b=l.rstrip('\n').partition('\t');IPA.setdefault(a,b.split(',')[0].strip().strip('/'))
def level(u): return 'A1' if u<=8 else 'A2' if u<=18 else 'B1' if u<=30 else 'B2'
def bare(s): return re.sub(r'\s*\([^)]*\)','',s).strip()
out=[];seen=set()
MORE={l.strip() for l in open(R+'/content/vocab/more.txt',encoding='utf8') if l[0]!='#'}
inline={}
for f in ['a1','a2','b1','b2','extra','extra2','extra3','extra4','extra5','extra6','extra7']:
    u=0
    for ln in open(f'{R}/content/vocab/{f}.txt',encoding='utf8'):
        ln=ln.rstrip('\n')
        if not ln.strip(): continue
        if ln[0]=='@': u=int(ln[1:].split(' ')[0]);continue
        x2=None
        if '||' in ln: ln,*x2=ln.split('||')  # extra2 carries its own example
        p=ln.split('|');at=len(p)>2 and p[-1]=='A'
        if at:p=p[:-1]
        h=p[0];m=re.match(r'(der|die|das) (.+)$',h);e={'u':u}
        if h.startswith('v '): e.update(k='v',de=h[2:],en=p[1])
        elif h.startswith('p '): e.update(k='p',de=h[2:],en=p[1])
        elif m and len(p)==3: e.update(k='n',art=m[1],de=m[2],pl=p[1],en=p[2])
        else:
            assert len(p)==2,(f,ln)
            e.update(k='x',de=h,en=p[1])
        if at:e['at']=1
        if h in MORE and f in('extra5','extra6','extra7'):e['m']=1
        key=e['k']+':'+e['de'].lower()+(':'+e['art'] if e['k']=='n' else '')
        # a word met in an earlier unit stays there; identical headword+kind only once
        if key in seen:
            if x2: print('already there:',e['de'])
            continue
        seen.add(key);e['id']=e['k']+':'+e['de']+(':'+e['art'] if e['k']=='n' else '');out.append(e)
        if x2: inline[e['id']]=x2;e['_new']=1
out.sort(key=lambda e:e['u'])
verbs={}
for e in out:
    b=bare(e['de']);w=b
    if e['k']=='v':
        w=re.sub(r'^sich ','',b);w=re.sub(r' (für|von|aus|auf|mit|an|zu)$','',w);last=w.split(' ')[-1];pre=' '.join(w.split(' ')[:-1])
        base=last if pre else w
        if base!='möchten':
            f=F(base);refl=b.startswith('sich ')
            aux='ist' if (base in SEIN or pre=='in Kraft') and not refl else 'hat'
            e['f']=[f['p'][2],f['t'][2],f['pp'],aux]
            if pre: e['f'][0]+=' '+pre;e['f'][1]+=' '+pre;e['f'][2]=pre+' '+e['f'][2]
            if base not in verbs: verbs[base]={**f,'a':'sein' if base in SEIN else 'haben','u':e['u'],'en':e['en']}
        w=last
    elif e['k']=='n': w=b
    if ' ' not in w:
        ip=IPA.get(w) or IPA.get(w.lower())
        if ip:e['ipa']=ip
    r=FQ.get(w.lower())
    if r:e['r']=r
    e['_w']=w
# ---- examples
import pickle
tat=pickle.load(open(T,'rb'))
DROP={l.rstrip('\n') for l in open(R+'/content/vocab/drop.txt',encoding='utf8') if l[0]!='#'}
known={}
for e in out:
    if '_new' in e: continue
    for t in re.findall(r'[A-Za-zÄÖÜäöüß-]+',e['de']): known.setdefault(t.lower(),e['u'])
for t in 'der die das den dem des ein eine einen einem einer eines kein keine keinen und oder aber ich du er sie es wir ihr mich mir dich dir ihn ihm ihnen uns euch sich sein haben werden können müssen wollen sollen dürfen mögen nicht ja nein in an auf zu mit von für bei nach aus um als wie dass wenn ob weil mein dein sein ihr unser euer wer was wo wann warum hier da dort so auch nur sehr heute jetzt tom maria mary man etwas nichts alles viel mehr dieser jener welcher zum zur im am ins ans vom beim'.split(): known.setdefault(t,1)
BADW=re.compile(r'\b(töt|mord|sex|nackt|hure|scheiß|arsch|fick|selbstmord|umbring|vergewalt|nazi|hitler|idiot|dumm|betrunken|leiche|penis|busen|schwul|neger|verdammt|kotz|furz|pinkel)',re.I)
idx=collections.defaultdict(list);meta=[]
for i,(r,toks) in enumerate(tat):
    de,en,tid,au=r
    if de in DROP: meta.append(None);continue
    if BADW.search(de) or re.search(r'\b(kill|sex|suicide|rape|damn|hell|shit|fuck|gay|nigger|Nazi)',en,re.I): meta.append(None);continue
    n=sum(1 for t in toks if t[2]!='PUNCT');mx=0;unk=0
    for t in toks:
        if t[2] in('PUNCT','NUM','PROPN','SPACE'): continue
        l=t[1].lower();u=known.get(l) or known.get(t[0].lower())
        if u is None:
            rk=FQ.get(t[0].lower(),99999)
            if rk<1500: u=12
            else: unk+=1;continue
        mx=max(mx,u)
    prop=sum(1 for t in toks if t[2]=='PROPN')
    meta.append((n,mx,unk,prop))
    for l in {t[1] for t in toks}|{t[0] for t in toks}: idx[l].append(i)
def verbhit(toks,inf):
    pf=sepn(inf) if ' ' not in inf else ''
    for a,t in enumerate(toks):
        if t[2] in('VERB','AUX') and t[1]==inf: return True
        if pf and t[2]=='VERB' and pf+t[1]==inf and any(x[0]==pf and x[3]=='PTKVZ' and x[6]==a for x in toks): return True
    return False
used=collections.Counter()
def pick(e,k=3):
    w=e['_w'];b=bare(e['de']);c=set()
    if '...' in b: return []
    if e['k']=='p' or ' ' in w:
        first=max(w.strip('!?.').split(' '),key=len)
        c={i for i in idx.get(first,[]) if w.strip('!?.').lower() in tat[i][0][0].lower()}
    elif e['k']=='v':
        c=set(idx.get(w,[]))
        pf=sepn(w)
        if pf: c|=set(idx.get(w[len(pf):],[]))&set(idx.get(pf,[]))
        c={i for i in c if verbhit(tat[i][1],w)}
        if e['de'].startswith('sich '): c={i for i in c if re.search(r'\b(sich|mich|dich|uns|euch|mir|dir)\b',tat[i][0][0])}
    elif e['k']=='n':
        fm={w,e['pl']};c=set().union(*(set(idx.get(x,[])) for x in fm if x not in('-','pl')));
        c={i for i in c if any(t[0] in fm or t[1]==w for t in tat[i][1] if t[2] in('NOUN','PROPN'))}
    else:
        c=set(idx.get(w,[]))|set(idx.get(w.capitalize(),[]))
        c={i for i in c if any((t[1]==w or t[0].lower()==w.lower()) and t[2] not in('NOUN','PROPN') for t in tat[i][1])}
    sc=[]
    for i in c:
        m=meta[i]
        if not m: continue
        n,mx,unk,prop=m
        s=abs(n-(6 if e['u']<=8 else 8 if e['u']<=18 else 10))*0.5+max(0,mx-e['u'])*0.25+unk*2.5+prop*1.2+used[i]*4+(0 if n>3 else 3)
        T4=tat[i][1];tg={t[3] for t in T4};mo=' '.join(t[4] for t in T4);nv=sum(1 for t in T4 if t[3] in('VVFIN','VAFIN','VMFIN'))
        if e['u']<=8: s+=5*bool(tg&{'KOUS','KOUI','PRELS','PRELAT','VVIZU','PTKZU'} or 'Mood=Sub' in mo or nv>1)+2*('Tense=Past' in mo.replace('VerbForm=Part',''))
        elif e['u']<=18: s+=4*bool(tg&{'PRELAT','KOUI'} or 'Mood=Sub' in mo)
        d0=tat[i][0][0]
        if not re.match(r'^[A-ZÄÖÜ].*[.!?]$',d0) or '"' in d0 or '„' in d0: s+=6
        sc.append((s,i))
    sc.sort();res=[]
    for s,i in sc:
        if s>11: break
        de,en,tid,au=tat[i][0]
        ks={t[1] for t in tat[i][1] if t[2] in('NOUN','VERB','ADJ')}
        if any(len(ks&z)>=max(2,len(ks)*0.6) for z in (x[3] for x in res)): continue
        res.append((de,en,tid,ks));used[i]+=1
        if len(res)==k:break
    return [[a,b,c] for a,b,c,_ in res]
no=collections.Counter();tot=collections.Counter()
own={}
for f in ('examples1.txt','examples2.txt','examples3.txt'):
    for l in open(R+'/content/vocab/'+f,encoding='utf8'):
        if l.strip(): a=l.rstrip('\n').split('|');assert len(a)==3,l;own[a[0]]=a[1:]
miss_own=set(own)
for e in out:
    if '_new' in e: e['ex']=[[*inline[e['id']],'']];tot[level(e['u'])]+=1;continue
    x=pick(e);tot[level(e['u'])]+=1
    if e['de'] in own: miss_own.discard(e['de']);x=[[*own[e['de']],'']]+(x[:2] if x else [])
    if x:e['ex']=x
    else:no[level(e['u'])]+=1
os.makedirs(R+'/data',exist_ok=True)
# Second entries of a word that is already taught with the same meaning. Filtered here, so units and ids of the others stay as they are.
TWICE={'x:jeder','x:dieser','x:nächster','x:letzter','x:besonderer','x:mittlerer','x:eigener','x:solcher','x:derselbe','v:ausruhen','v:ansiedeln (sich)','v:auseinandersetzen','v:beschweren'}
for lv in ['A1','A2','B1','B2']:
    L=[{k:v for k,v in e.items() if k[0]!='_'} for e in out if level(e['u'])==lv]
    L=[x for x in L if x['id'] not in TWICE]
    json.dump(L,open(f'{R}/data/vocab-{lv.lower()}.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
json.dump(verbs,open(R+'/data/verbs.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
# ---- graded sentence bank (dictation / word order / cloze / translation)
bank=[]
qs=collections.Counter();heads=collections.Counter()
order=sorted(range(len(tat)),key=lambda i:(int(tat[i][0][2] or 0)*2654435761)%(1<<32))
for i in order:
    m=meta[i]
    if not m or m[3] or m[2]>(1 if m[1]>30 or m[0]>=12 else 0): continue
    n,mx,uk,_=m;lv='B2' if uk else level(max(1,mx))
    lo,hi={'A1':(3,8),'A2':(5,11),'B1':(7,14),'B2':(9,17)}[lv]
    if not lo<=n<=hi or qs[lv]>=900: continue
    ks=[t[1] for t in tat[i][1] if t[2] in('NOUN','VERB','ADJ')]
    if any(heads[k]>=14 for k in ks): continue
    tg={t[3] for t in tat[i][1]};mo=' '.join(t[4] for t in tat[i][1]);nv=sum(1 for t in tat[i][1] if t[3] in('VVFIN','VAFIN','VMFIN'))
    if lv=='A1' and (tg&{'KOUS','KOUI','PRELS','PRELAT','VVIZU','PTKZU'} or 'Mood=Sub' in mo or nv>1 or 'Tense=Past' in mo.replace('VerbForm=Part','')): continue
    if lv=='A2' and (tg&{'PRELAT','KOUI'} or 'Mood=Sub' in mo): continue
    if not re.match(r'^[A-ZÄÖÜ].*[.!?]$',tat[i][0][0]) or '"' in tat[i][0][0] or '„' in tat[i][0][0]: continue
    for k in ks: heads[k]+=1
    qs[lv]+=1;bank.append([lv,tat[i][0][0],tat[i][0][1],tat[i][0][2]])
json.dump(bank,open(R+'/data/sentences.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
miss=[e['de'] for e in out if e['k']=='v' and 'f' not in e]
print('entries',len(out),dict(tot),'no example',dict(no),'verbs',len(verbs),'ipa',sum('ipa' in e for e in out),'bank',dict(qs))
print('unused own examples',sorted(miss_own));0;print('no ex:',[e['de'] for e in out if 'ex' not in e][:400])
