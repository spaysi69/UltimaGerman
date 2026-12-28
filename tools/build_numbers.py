#!/usr/bin/env python3
"""Items for the number dictation. Usage: build_numbers.py repo jobs.json   -> data/numbers.json and audio jobs for pack n-num"""
import json, random, sys
from num2words import num2words
random.seed(7); W = lambda n: num2words(n, lang='de'); O = []
def year(n): return (W(n) if n >= 2000 else W(n//100) + 'hundert' + (W(n % 100) if n % 100 else ''))
for a, b in [(3, 20), (12, 90), (19, 99), (45, 50), (7, 65), (128, 0), (249, 90), (16, 16), (60, 6), (76, 67), (1350, 0), (89, 98)]:
    s = f'{W(a)} Euro' + (f' {W(b)}' if b else ''); d = f'{a},{b:02d}' if b else str(a)
    O.append(['Price in euros. Write only the number.', f'Das kostet {s}.', d] + ([d.replace(',', '.')] if b else [f'{a},00', f'{a:,}'.replace(',', '.')]) + [d + ' €', d + ' Euro'])
for y in (1918, 1945, 1955, 1989, 1995, 1867, 1791, 2003, 2016, 2024, 1683, 1978): O.append(['A year.', f'Das war im Jahr {year(y)}.', str(y)])
H = ['zwölf', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf']
for h, m, s in [(8, 30, 'um halb neun'), (15, 45, 'um Viertel vor vier am Nachmittag'), (7, 15, 'um Viertel nach sieben in der Früh'), (18, 30, 'um achtzehn Uhr dreißig'), (9, 40, 'um neun Uhr vierzig'), (13, 5, 'um dreizehn Uhr fünf'), (21, 17, 'um einundzwanzig Uhr siebzehn'), (10, 30, 'um halb elf am Vormittag'), (16, 50, 'um zehn vor fünf am Nachmittag'), (11, 20, 'um zwanzig nach elf am Vormittag'), (6, 55, 'um fünf vor sieben in der Früh'), (14, 35, 'um vierzehn Uhr fünfunddreißig')]:
    d = f'{h}.{m:02d}'; alt = [d, f'{h}:{m:02d}', f'{h:02d}.{m:02d}', f'{h:02d}:{m:02d}', d + ' Uhr', f'{h}:{m:02d} Uhr'] + ([f'{h-12}.{m:02d}', f'{h-12}:{m:02d}'] if h > 12 and 'Uhr' not in s else [])
    O.append(['A time, for example 15.45.', f'Wir treffen uns {s}.', *dict.fromkeys(alt)])
for p in ('0664 38 27 419', '0676 90 15 632', '01 713 46 28', '0732 55 81 07', '0699 14 72 836', '0316 82 09 54'):
    say = ', '.join(' '.join(W(int(c)) for c in g) if g.startswith('0') or len(g) != 2 else W(int(g)) for g in p.split())
    O.append(['A phone number, digits only.', f'Meine Nummer ist {say}.', p.replace(' ', ''), p])
for n, u in [(37, 'Prozent'), (73, 'Prozent'), (84, 'Prozent'), (48, 'Prozent')]: O.append(['A percentage. Write only the number.', f'Das sind {W(n)} {u} der Befragten.', str(n), f'{n} %', f'{n}%', f'{n} Prozent'])
for n, s in [(1240, 'Der Ort hat {} Einwohner.'), (8600, 'Der Ort hat {} Einwohner.'), (23000, 'Die Stadt hat {} Einwohner.'), (290000, 'Graz hat ungefähr {} Einwohner.'), (3798, 'Der Großglockner ist {} Meter hoch.'), (415, 'Der See ist {} Meter lang.'), (1500000, 'Das Projekt kostet {} Euro.')]:
    w = {1500000: 'eineinhalb Millionen'}.get(n, W(n)); O.append(['A large number, in digits.', s.format(w), str(n), f'{n:,}'.replace(',', '.'), f'{n:,}'.replace(',', ' ')])
M = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
for d, m in [(3, 1), (13, 5), (30, 9), (17, 7), (7, 6), (21, 12), (28, 2), (16, 10)]:
    o = num2words(d, lang='de', to='ordinal') + 'n'; O.append(['A date, for example 3.5.', f'Der Termin ist am {o} {M[m-1]}.', f'{d}.{m}.', f'{d}.{m}', f'{d:02d}.{m:02d}.', f'{d}. {M[m-1]}', f'{d}. {m}.'])
json.dump(O, open(sys.argv[1] + '/data/numbers.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump([['n-num', f'n{i}', [[(3, 8, 1, 7, 5)[i % 5], x[1]]], 1.0] for i, x in enumerate(O)], open(sys.argv[2], 'w'), ensure_ascii=False)
print(len(O)); [print(x) for x in O[::6]]
