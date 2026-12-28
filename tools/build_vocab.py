"""Merge content/vocab -> data/vocab-<level>.json + data/verbs.json + data/sentences.json
Usage: python -I tools/build_vocab.py <repo> <data_dir> <tat.pkl>"""
import csv,json,re,sys,pickle,collections,os
R,D,T=sys.argv[1:4]
SEIN=set("""sein bleiben werden gehen kommen fahren fliegen laufen rennen reisen wandern steigen einsteigen aussteigen umsteigen aufstehen einschlafen aufwachen ankommen abfahren abfliegen losfahren mitkommen mitfahren zurückkommen wiederkommen verreisen landen starten passieren geschehen fallen hinfallen stürzen springen klettern schwimmen spazieren reiten umziehen einziehen ausziehen auswandern einwandern zuwandern abwandern zurückkehren aufwachsen wachsen sterben verschwinden auftauchen entstehen gelingen scheitern begegnen folgen fliehen flüchten ausweichen zusammenstoßen platzen explodieren sinken ansteigen steigen zurückgehen aufbrechen eintreten beitreten auftreten zurücktreten ausbrechen einbrechen schmelzen austrocknen vorkommen aussterben erscheinen verlaufen ablaufen erfolgen ausfallen eingehen aufsteigen einfallen schrumpfen altern vereinsamen übersiedeln stolpern abbiegen anreisen abreisen vorbeigehen weggehen fortgehen ausgehen rasen fließen auskommen zurechtkommen entgegenkommen erschrecken erröten kaputtgehen vorgehen umgehen einschlagen dazukommen hinzukommen verblühen eintauchen spazierengehen joggen pendeln bummeln schwinden reifen verfallen anwachsen zunehmen_x""".split())-{'einschlagen','umgehen','verfallen'}
nouns=collections.defaultdict(list)
for r in csv.DictReader(open(D+'/gnx/german_nouns/nouns.csv',encoding='utf8')): nouns[r['lemma']].append(r)
VB=json.load(open(D+'/german-verbs-dict-3.4.0/package/dist/verbs.json'))
# verbs missing from the source dictionary: prefix+known base, or regular (weak) formation
def weak(inf,pp,ins=False):
    st=re.sub(r'e?n$','',inf);e='e' if re.search(r'[td]$',st) else ''
    s2='st'
    if inf.endswith(('eln','ern')): one=(st[:-2]+st[-1] if inf.endswith('eln') else st)+'e'
    else: one=st+'e'
    P={'S':{'1':one,'2':st+e+s2,'3':st+e+'t'},'P':{'1':inf,'2':st+e+'t','3':inf}}
    T={'S':{'1':st+e+'te','2':st+e+'test','3':st+e+'te'},'P':{'1':st+e+'ten','2':st+e+'tet','3':st+e+'ten'}}
    return {'INF':inf,'PA2':pp,'PRÄ':P,'PRT':T,'KJ2':T,'IMP':{'S':one if not inf.endswith('ieren') else st+'e'},'hasPrefix':False}
for i_,p_ in dict(frühstücken='gefrühstückt',surfen='gesurft',chatten='gechattet',klicken='geklickt',vereinbaren='vereinbart',immatrikulieren='immatrikuliert',restaurieren='restauriert',schlussfolgern='geschlussfolgert',unterfordern='unterfordert',recherchieren='recherchiert',streamen='gestreamt',adoptieren='adoptiert',übersiedeln='übersiedelt').items(): VB.setdefault(i_,weak(i_,p_))
def pref(pf,b):
    B=VB[b];mp=lambda t:{n:{k:[v,pf] if isinstance(v,str) else v for k,v in d.items()} for n,d in t.items()}
    bp=B['PA2'][0] if isinstance(B['PA2'],list) else B['PA2'];I=(B.get('IMP') or {}).get('S','')
    if isinstance(I,dict): I=next(iter(I.values()),'')
    return {'INF':pf+b,'PA2':pf+bp,'PRÄ':mp(B['PRÄ']),'PRT':mp(B['PRT']),'KJ2':mp(B['KJ2']),'IMP':{'S':[I,pf]},'hasPrefix':True}
for pf,b in [('mit','kommen'),('an','haben'),('herunter','laden'),('hoch','laden'),('an','klicken'),('weh','tun'),('los','fahren'),('vor','haben'),('wieder','aufbauen'),('fort','gehen'),('wieder','verwerten'),('wohl','fühlen'),('heraus','finden'),('heraus','fordern'),('dazu','gehören')]:
    if b=='aufbauen':
        x=pref('wiederauf','bauen');VB.setdefault('wiederaufbauen',{**x,'PRÄ':{n:{k:[v[0],'wieder auf'] for k,v in d.items()} for n,d in x['PRÄ'].items()},'PRT':{n:{k:[v[0],'wieder auf'] for k,v in d.items()} for n,d in x['PRT'].items()}});continue
    if b in VB: VB.setdefault(pf+b,pref(pf,b))
    else: print('no base',b)
VB['klicken']=VB.get('klicken') or weak('klicken','geklickt')
FQ={}
for i,l in enumerate(open(D+'/de_50k.txt',encoding='utf8')): FQ.setdefault(l.split(' ')[0].lower(),i+1)
IPA={}
for l in open(D+'/open-dict-data_ipa-dict/data/de.txt',encoding='utf8'):
    a,_,b=l.rstrip('\n').partition('\t');IPA.setdefault(a,b.split(',')[0].strip().strip('/'))
def level(u): return 'A1' if u<=8 else 'A2' if u<=18 else 'B1' if u<=30 else 'B2'
def bare(s): return re.sub(r'\s*\([^)]*\)','',s).strip()
out=[];seen=set()
for f in ['a1','a2','b1','b2','extra']:
    u=0
    for ln in open(f'{R}/content/vocab/{f}.txt',encoding='utf8'):
        ln=ln.rstrip('\n')
        if not ln.strip(): continue
        if ln[0]=='@': u=int(ln[1:].split(' ')[0]);continue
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
        key=e['k']+':'+e['de'].lower()+(':'+e['art'] if e['k']=='n' else '')
        # a word met in an earlier unit stays there; identical headword+kind only once
        if key in seen: continue
        seen.add(key);e['id']=e['k']+':'+e['de']+(':'+e['art'] if e['k']=='n' else '');out.append(e)
out.sort(key=lambda e:e['u'])
def j(x): return ' '.join(x) if isinstance(x,list) else x
def imp(V):
    I=V.get('IMP') or {};x=I.get('S','')
    if isinstance(x,dict): x=next(iter(x.values()),'')
    if not x and V.get('hasPrefix'):
        f=V['PRÄ'].get('S',{}).get('3')
        if isinstance(f,list):
            b=VB.get(V['INF'][len(f[1]):]) if V.get('INF','').startswith(f[1]) else None
            if b:
                y=(b.get('IMP') or {}).get('S','');y=next(iter(y.values()),'') if isinstance(y,dict) else y
                if y: x=[j(y),f[1]]
    return j(x) or ''
verbs={}
for e in out:
    b=bare(e['de']);w=b
    if e['k']=='v':
        w=re.sub(r'^sich ','',b);w=re.sub(r' (für|von|aus|auf|mit|an|zu)$','',w);last=w.split(' ')[-1];pre=' '.join(w.split(' ')[:-1])
        V=VB.get(w) or VB.get(last)
        if V and w not in VB and pre: e['_multi']=pre
        if V:
            prs=V['PRÄ'].get('S',{});pr=V['PRT'].get('S',{});pp=V['PA2']
            pp=pp[0] if isinstance(pp,list) else pp
            base=w if w in VB else last
            aux='sein' if base in SEIN or last in SEIN else 'haben'
            refl=b.startswith('sich ');
            e['f']=[j(prs.get('3','')),j(pr.get('3','')),pp,'ist' if aux=='sein' else 'hat']
            if pre and w not in VB: e['f'][0]+=' '+pre;e['f'][1]+=' '+pre;e['f'][2]=pre+' '+e['f'][2]
            if base not in verbs:
                g=lambda t,n:[j(V.get(t,{}).get(n,{}).get(k,'')) for k in '123']
                verbs[base]={'p':g('PRÄ','S')+g('PRÄ','P'),'t':g('PRT','S')+g('PRT','P'),'k':g('KJ2','S')+g('KJ2','P'),'i':imp(V),'pp':pp,'a':aux,'u':e['u'],'en':e['en']}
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
known={}
for e in out:
    for t in re.findall(r'[A-Za-zÄÖÜäöüß-]+',e['de']): known.setdefault(t.lower(),e['u'])
for t in 'der die das den dem des ein eine einen einem einer eines kein keine keinen und oder aber ich du er sie es wir ihr mich mir dich dir ihn ihm ihnen uns euch sich sein haben werden können müssen wollen sollen dürfen mögen nicht ja nein in an auf zu mit von für bei nach aus um als wie dass wenn ob weil mein dein sein ihr unser euer wer was wo wann warum hier da dort so auch nur sehr heute jetzt tom maria mary man etwas nichts alles viel mehr dieser jener welcher zum zur im am ins ans vom beim'.split(): known.setdefault(t,1)
BADW=re.compile(r'\b(töt|mord|sex|nackt|hure|scheiß|arsch|fick|selbstmord|umbring|vergewalt|nazi|hitler|idiot|dumm|betrunken|leiche|penis|busen|schwul|neger|verdammt|kotz|furz|pinkel)',re.I)
idx=collections.defaultdict(list);meta=[]
for i,(r,toks) in enumerate(tat):
    de,en,tid,au=r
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
    V=VB.get(inf);
    for a,t in enumerate(toks):
        if t[2] in('VERB','AUX') and t[1]==inf: return True
        if V and V.get('hasPrefix') and t[2]=='VERB' and inf.endswith(t[1]):
            pf=inf[:-len(t[1])]
            if pf and any(x[0]==pf and x[6]==a for x in toks): return True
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
        V=VB.get(w)
        if V and V.get('hasPrefix'):
            f=V['PRÄ'].get('S',{}).get('3');pf=f[1] if isinstance(f,list) else None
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
for f in ('examples1.txt','examples2.txt'):
    for l in open(R+'/content/vocab/'+f,encoding='utf8'):
        if l.strip(): a=l.rstrip('\n').split('|');assert len(a)==3,l;own[a[0]]=a[1:]
miss_own=set(own)
for e in out:
    x=pick(e);tot[level(e['u'])]+=1
    if e['de'] in own: miss_own.discard(e['de']);x=[[*own[e['de']],'']]+(x[:2] if x else [])
    if x:e['ex']=x
    else:no[level(e['u'])]+=1
os.makedirs(R+'/data',exist_ok=True)
for lv in ['A1','A2','B1','B2']:
    L=[{k:v for k,v in e.items() if k[0]!='_'} for e in out if level(e['u'])==lv]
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
print('unused own examples',sorted(miss_own));print('verbs without forms',miss);print('no ex:',[e['de'] for e in out if 'ex' not in e][:400])
