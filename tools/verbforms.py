"""German verb forms by rule, from a hand-checked table of strong and irregular verbs.
forms(infinitive) -> {'p': [6 present], 't': [6 preterite], 'k': [6 Konjunktiv II], 'i': imperative du, 'pp': participle}"""
import re
# infinitive: er-form, preterite, participle, Konjunktiv II ('-' = like the preterite), imperative (if special)
IRR = {}
for row in """bergen birgt barg geborgen bärge birg|schwellen schwillt schwoll geschwollen schwölle schwill|schleifen schleift schliff geschliffen schliffe|misslingen misslingt misslang misslungen misslänge|backen backt backte gebacken -|befehlen befiehlt befahl befohlen befähle befiehl|beginnen beginnt begann begonnen begänne|beißen beißt biss gebissen bisse|biegen biegt bog gebogen böge|bieten bietet bot geboten böte|binden bindet band gebunden bände|bitten bittet bat gebeten bäte|blasen bläst blies geblasen bliese|bleiben bleibt blieb geblieben bliebe|braten brät briet gebraten briete|brechen bricht brach gebrochen bräche brich|brennen brennt brannte gebrannt brennte|bringen bringt brachte gebracht brächte|denken denkt dachte gedacht dächte|dringen dringt drang gedrungen dränge|empfehlen empfiehlt empfahl empfohlen empfähle empfiehl|erlöschen erlischt erlosch erloschen erlösche erlisch|erschrecken erschrickt erschrak erschrocken erschräke erschrick|essen isst aß gegessen äße iss|fahren fährt fuhr gefahren führe|fallen fällt fiel gefallen fiele|fangen fängt fing gefangen finge|finden findet fand gefunden fände|fliegen fliegt flog geflogen flöge|fliehen flieht floh geflohen flöhe|fließen fließt floss geflossen flösse|fressen frisst fraß gefressen fräße friss|frieren friert fror gefroren fröre|geben gibt gab gegeben gäbe gib|gedeihen gedeiht gedieh gediehen gediehe|gehen geht ging gegangen ginge|gelingen gelingt gelang gelungen gelänge|gelten gilt galt gegolten gälte gilt|genießen genießt genoss genossen genösse|geschehen geschieht geschah geschehen geschähe|gewinnen gewinnt gewann gewonnen gewänne|gießen gießt goss gegossen gösse|gleichen gleicht glich geglichen gliche|gleiten gleitet glitt geglitten glitte|graben gräbt grub gegraben grübe|greifen greift griff gegriffen griffe|halten hält hielt gehalten hielte|hängen hängt hing gehangen hinge|heben hebt hob gehoben höbe|heißen heißt hieß geheißen hieße|helfen hilft half geholfen hülfe hilf|kennen kennt kannte gekannt kennte|klingen klingt klang geklungen klänge|kommen kommt kam gekommen käme|kriechen kriecht kroch gekrochen kröche|laden lädt lud geladen lüde|lassen lässt ließ gelassen ließe|laufen läuft lief gelaufen liefe|leiden leidet litt gelitten litte|leihen leiht lieh geliehen liehe|lesen liest las gelesen läse lies|liegen liegt lag gelegen läge|lügen lügt log gelogen löge|meiden meidet mied gemieden miede|messen misst maß gemessen mäße miss|nehmen nimmt nahm genommen nähme nimm|nennen nennt nannte genannt nennte|pfeifen pfeift pfiff gepfiffen pfiffe|raten rät riet geraten riete|reiben reibt rieb gerieben riebe|reißen reißt riss gerissen risse|reiten reitet ritt geritten ritte|rennen rennt rannte gerannt rennte|riechen riecht roch gerochen röche|ringen ringt rang gerungen ränge|rufen ruft rief gerufen riefe|saufen säuft soff gesoffen söffe|scheiden scheidet schied geschieden schiede|scheinen scheint schien geschienen schiene|schieben schiebt schob geschoben schöbe|schießen schießt schoss geschossen schösse|schlafen schläft schlief geschlafen schliefe|schlagen schlägt schlug geschlagen schlüge|schleichen schleicht schlich geschlichen schliche|schließen schließt schloss geschlossen schlösse|schmeißen schmeißt schmiss geschmissen schmisse|schmelzen schmilzt schmolz geschmolzen schmölze schmilz|schneiden schneidet schnitt geschnitten schnitte|schreiben schreibt schrieb geschrieben schriebe|schreien schreit schrie geschrien schriee|schreiten schreitet schritt geschritten schritte|schweigen schweigt schwieg geschwiegen schwiege|schwimmen schwimmt schwamm geschwommen schwömme|schwinden schwindet schwand geschwunden schwände|schwören schwört schwor geschworen schwöre|sehen sieht sah gesehen sähe sieh|senden sendet sendete gesendet -|singen singt sang gesungen sänge|sinken sinkt sank gesunken sänke|sitzen sitzt saß gesessen säße|sprechen spricht sprach gesprochen spräche sprich|springen springt sprang gesprungen spränge|stechen sticht stach gestochen stäche stich|stehen steht stand gestanden stünde|stehlen stiehlt stahl gestohlen stähle stiehl|steigen steigt stieg gestiegen stiege|sterben stirbt starb gestorben stürbe stirb|stinken stinkt stank gestunken stänke|stoßen stößt stieß gestoßen stieße|streichen streicht strich gestrichen striche|streiten streitet stritt gestritten stritte|tragen trägt trug getragen trüge|treffen trifft traf getroffen träfe triff|treiben treibt trieb getrieben triebe|treten tritt trat getreten träte tritt|trinken trinkt trank getrunken tränke|trügen trügt trog getrogen tröge|verderben verdirbt verdarb verdorben verdürbe verdirb|vergessen vergisst vergaß vergessen vergäße vergiss|verlieren verliert verlor verloren verlöre|wachsen wächst wuchs gewachsen wüchse|wägen wägt wog gewogen wöge|waschen wäscht wusch gewaschen wüsche|weichen weicht wich gewichen wiche|weisen weist wies gewiesen wiese|werben wirbt warb geworben würbe wirb|werfen wirft warf geworfen würfe wirf|wiegen wiegt wog gewogen wöge|winden windet wand gewunden wände|zeihen zeiht zieh geziehen ziehe|ziehen zieht zog gezogen zöge|zwingen zwingt zwang gezwungen zwänge""".split('|'):
    r = row.split(); IRR[r[0]] = r[1:] + [None] * (5 - len(r[1:]))
SPECIAL = {
 'sein': ('bin bist ist sind seid sind', 'war warst war waren wart waren', 'wäre wärst wäre wären wärt wären', 'sei', 'gewesen'),
 'haben': ('habe hast hat haben habt haben', 'hatte hattest hatte hatten hattet hatten', 'hätte hättest hätte hätten hättet hätten', 'hab', 'gehabt'),
 'werden': ('werde wirst wird werden werdet werden', 'wurde wurdest wurde wurden wurdet wurden', 'würde würdest würde würden würdet würden', 'werde', 'geworden'),
 'tun': ('tue tust tut tun tut tun', 'tat tatest tat taten tatet taten', 'täte tätest täte täten tätet täten', 'tu', 'getan'),
 'wissen': ('weiß weißt weiß wissen wisst wissen', 'wusste wusstest wusste wussten wusstet wussten', 'wüsste wüsstest wüsste wüssten wüsstet wüssten', 'wisse', 'gewusst'),
 'müssen': ('muss musst muss müssen müsst müssen', 'musste musstest musste mussten musstet mussten', 'müsste müsstest müsste müssten müsstet müssten', '', 'gemusst'),
 'können': ('kann kannst kann können könnt können', 'konnte konntest konnte konnten konntet konnten', 'könnte könntest könnte könnten könntet könnten', '', 'gekonnt'),
 'dürfen': ('darf darfst darf dürfen dürft dürfen', 'durfte durftest durfte durften durftet durften', 'dürfte dürftest dürfte dürften dürftet dürften', '', 'gedurft'),
 'wollen': ('will willst will wollen wollt wollen', 'wollte wolltest wollte wollten wolltet wollten', 'wollte wolltest wollte wollten wolltet wollten', '', 'gewollt'),
 'sollen': ('soll sollst soll sollen sollt sollen', 'sollte solltest sollte sollten solltet sollten', 'sollte solltest sollte sollten solltet sollten', '', 'gesollt'),
 'mögen': ('mag magst mag mögen mögt mögen', 'mochte mochtest mochte mochten mochtet mochten', 'möchte möchtest möchte möchten möchtet möchten', '', 'gemocht')}
INSEP = 'be er ver zer ent emp ge miss über unter hinter wider voll'.split()
SEP = 'wiederauf herum herab dabei fertig schwer leicht raus klar wert gut sicher auseinander entgegen zusammen herunter herüber überein hervor heraus hinaus hinein herein hinzu voraus voran vorbei vorher vorwärts zurecht zurück nieder kennen weiter kaputt gleich wieder preis statt durch dazu fern fest fort hoch teil wahr wohl weg weh leid nach auf aus bei dar ein her hin los mit vor ab an um zu'.split()
FORCE_INSEP = set('wiederholen umarmen umgeben umwerben umfassen durchsuchen durchqueren umkreisen umschreiben durchdenken'.split())
NOPREF = set('bellen beugen beuten beten betteln beben ernten erben entern'.split())
WEAK = set('gehorchen recyceln beantragen beauftragen veranlassen begleiten erschaffen_x bereiten bewegen beinhalten vereinbaren'.split())
SPLIT = {'wiederauf': 'wieder auf'}
def e_(st): return 'e' if re.search(r'[td]$|chn$|[^aeiouäöülrmnh][mn]$', st) else ''
def weak(inf, ge=True):
    st = re.sub(r'(?<=e[lr])n$|en$', '', inf); e = e_(st); s = 't' if re.search(r'[sßxz]$', st) else e + 'st'
    ich = (st[:-2] + 'l' if inf.endswith('eln') else st) + 'e'; t = st + e + 'te'
    return dict(p=[ich, st + s, st + e + 't', inf, st + e + 't', inf], t=[t, t + 'st', t, t + 'n', t + 't', t + 'n'], k=[t, t + 'st', t, t + 'n', t + 't', t + 'n'], i=ich if e or inf.endswith(('eln', 'ern', 'igen')) else st, pp=('ge' if ge and not inf.endswith('ieren') else '') + st + e + 't')
def strong(inf):
    er, pt, pp, k, im = IRR[inf]; w = weak(inf); st = inf[:-2]
    if er == 'lädt': du = 'lädst'
    elif not re.search(r'[^t]t$', er) or er in ('hält', 'gilt', 'brät', 'rät'): du = er + 'st'
    elif re.search(r'[sßxz]t$', er): du = er
    elif er == st + 'et': du = st + 'est'
    else: du = er[:-1] + 'st'
    p = [st + 'e', du, er, inf, w['p'][4], inf]
    if pt.endswith('te'): t = [pt, pt + 'st', pt, pt + 'n', pt + 't', pt + 'n']
    else:
        pl = pt + ('n' if pt.endswith('ie') else 'en'); t = [pt, pt + ('est' if re.search(r'[td]$', pt) else 't' if re.search(r'[sß]$', pt) else 'st'), pt, pl, pt + ('et' if re.search(r'[td]$', pt) else 't'), pl]
    k = t if k == '-' else [k, k + 'st', k, k + 'n', k + 't', k + 'n']
    return dict(p=p, t=t, k=k, i=im or (st + ('e' if e_(st) else '')), pp=pp)
def forms(w, known):
    if w in SPECIAL: a = SPECIAL[w]; return dict(p=a[0].split(), t=a[1].split(), k=a[2].split(), i=a[3], pp=a[4])
    if w in WEAK: return weak(w, False)
    if w == 'aufhängen': f = weak('hängen'); return sepf(f, 'auf')
    if w == 'widerspiegeln': return sepf(weak('spiegeln'), 'wider')
    if w == 'zurückmailen': return sepf(weak('mailen'), 'zurück')
    if w == 'schaffen': return weak(w)
    if w == 'erschaffen': return dict(p=['erschaffe', 'erschaffst', 'erschafft', 'erschaffen', 'erschafft', 'erschaffen'], t=['erschuf', 'erschufst', 'erschuf', 'erschufen', 'erschuft', 'erschufen'], k=['erschüfe', 'erschüfest', 'erschüfe', 'erschüfen', 'erschüfet', 'erschüfen'], i='erschaff', pp='erschaffen')
    if w in IRR: return strong(w)
    base = lambda b: b in SPECIAL or b in IRR or b in known or b in WEAK or any(b.startswith(q) and (b[len(q):] in IRR or b[len(q):] in known) for q in INSEP)
    if w not in FORCE_INSEP:
        for q in SEP:
            if w.startswith(q) and (len(w) > len(q) + 3 or w[len(q):] in SPECIAL) and base(w[len(q):]): return sepf(forms(w[len(q):], known), q)
    for q in ['wieder', 'um', 'durch'] if w in FORCE_INSEP else INSEP:
        b = w[len(q):]
        if w.startswith(q) and len(b) > 3 and (b in IRR or b in SPECIAL or any(b.startswith(z) and b[len(z):] in IRR for z in ('ver', 'be', 'er'))) and w not in NOPREF:
            f = forms(b, known); return dict(p=[q + x for x in f['p']], t=[q + x for x in f['t']], k=[q + x for x in f['k']], i=q + f['i'], pp=q + (f['pp'][2:] if f['pp'].startswith('ge') else f['pp']))
        if w.startswith(q) and len(b) > 3 and w not in NOPREF and not (q == 'ge' and w not in ('gehören', 'gefährden', 'gestalten', 'gewöhnen', 'genehmigen', 'gebrauchen', 'gelangen', 'gewährleisten', 'gestehen', 'genügen', 'gestatten', 'gelingen', 'geschehen', 'gedeihen')): return weak(w, False)
    return weak(w)
def sepf(f, q):
    s = ' ' + SPLIT.get(q, q); pp = f['pp']; return dict(p=[x + s for x in f['p']], t=[x + s for x in f['t']], k=[x + s for x in f['k']], i=(f['i'] + s) if f['i'] else '', pp=q + pp)
