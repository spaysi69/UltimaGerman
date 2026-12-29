// Works out why each noun is der, die or das. Usage: node tools/build_gender.mjs [nouns.json]
// nouns.json (optional): {N: {Noun: ['m']}, fr: {noun: rank}} made from github.com/gambolputty/german-nouns (Wiktionary, CC BY-SA 4.0).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { ENDS, ART, ending, tail, Genus } from '../js/genus.js';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = f => JSON.parse(fs.readFileSync(f === f + '' && path.isAbsolute(f) ? f : path.join(R, f))), G = { der: 'm', die: 'f', das: 'n' };
const V = ['a1', 'a2', 'b1', 'b2'].flatMap(l => J(`data/vocab-${l}.json`)), verbs = Object.keys(J('data/verbs.json'));
const A = new Map(V.filter(x => x.k === 'n' && G[x.art] && x.pl !== 'pl' && !x.de.includes(' ')).map(x => [x.de, G[x.art]])), X = process.argv[2] ? J(path.resolve(process.argv[2])) : null;
const errs = [], groups = [], fam = {}, tails = {}, notail = new Set(); let cur = null;
for (const l of fs.readFileSync(path.join(R, 'content/gender/groups.txt'), 'utf8').split('\n')) {
  if (!l.trim() || l[0] === '#') continue; const c = l.slice(1).split('|').map(x => x.trim());
  if (l[0] === '@' || l[0] === '%') groups.push(cur = { id: c[0], art: c[1], t: c[2], x: c[3], exc: (c[4] || '').split(',').map(x => x.trim()).filter(Boolean), w: l[0] === '@' ? [] : {} });
  else if (l[0] === '~') cur = c[0];
  else for (const w of l.trim().split(/\s+/)) { const [a, b] = w.split('='); if (cur === 'tail') b && (tails[a] = b); else if (cur === 'notail') notail.add(a); else if (Array.isArray(cur.w)) { if (!cur.w.includes(a)) cur.w.push(a); } else if (b) cur.w[a] = b; }
}
const N = X?.N || {}, fr = X?.fr || {}, rank = w => fr[w.toLowerCase()] || 1e9, gen = w => A.get(w) || (N[w] || []).join('');
const words = new Set(['haupt', 'neben', 'vor', 'nach', 'über', 'unter', 'ein', 'aus', 'ab', 'an', 'auf', 'mit', 'zu', 'rück', 'wieder', 'selbst', 'sonder', 'gegen', 'ober', 'innen', 'außen', 'erd', 'fach', 'mitt', 'zwischen', 'durch', 'um', 'bei', 'hoch', 'nah', 'fern', 'kern']);
for (const x of V) for (const t of x.de.match(/[A-Za-zÄÖÜäöüß]+/g) || []) words.add(t.toLowerCase());
for (const v of verbs) words.add(v.replace(/e?n$/, '')); for (const w in N) if (rank(w) < 5e4) words.add(w.toLowerCase());
const isNoun = t => A.has(t) && t.length > 2 || N[t]?.length === 1 && t.length > 3 && rank(t) < 3e4, known = p => words.has(p);
const why = {}, cnt = {}, vset = new Set(verbs), grp = g => groups.filter(x => Array.isArray(x.w) && G[x.art] === g), f1 = id => groups.find(x => x.id === id).w;
for (const [w, g] of A) {
  const e = ending(w); if (e) { const c = cnt[e[0]] ??= [0, 0, []]; c[1]++; e[1] === g ? c[0]++ : c[2].push(w); }
  let q = grp(g).find(x => x.w.includes(w)) || groups.find(x => x.id === 'adj' && x.w.includes(w)), t = tails[w] || (notail.has(w) || /schaft$/.test(w) ? '' : tail(w, isNoun, known));
  if (t && !tails[w] && gen(t) !== g) t = '';
  why[w] = q ? 'g:' + q.id : e?.[3] && e[1] === g ? 'e:' + e[0] : g === 'f' && /in$/.test(w) && w.length > 5 ? 'e:in' : g === 'm' && f1('stem')[w] ? 's:' + f1('stem')[w] : g === 'f' && f1('tverb')[w] ? 't:' + f1('tverb')[w]
    : t ? 'c:' + t : g === 'n' && vset.has(w.toLowerCase()) ? 'i:' : f1('loan')[w] ? 'l:' + f1('loan')[w] : e && e[1] === g ? 'e:' + e[0] : e ? 'x:' + e[0] : '0:';
}
for (const x of groups) for (const w of Array.isArray(x.w) ? x.w : Object.keys(x.w)) if (A.has(w) && x.id !== 'adj' && x.art && G[x.art] !== A.get(w)) errs.push(`${x.id}: ${w} is ${ART[A.get(w)]} in the word list`);
for (const [w, c] of Object.entries(why)) if (c[0] === 'c' && c !== 'c:Teil' && gen(c.slice(2)) && !gen(c.slice(2)).includes(A.get(w))) errs.push(`${w} (${A.get(w)}) → ${c}`);
const kinds = {}; for (const c of Object.values(why)) kinds[c[0]] = (kinds[c[0]] || 0) + 1;
const ends = ENDS.map(([s, g]) => ({ s, g, n: cnt[s]?.slice(0, 2) || [0, 0], x: cnt[s]?.[2] || [] })), inN = [...A].filter(([w]) => why[w] === 'e:in').length;
ends.push({ s: 'in', g: 'f', n: [inN, inN], x: [] });
if (X) { // reliability in the big dictionary as well
  for (const w in N) { const e = ending(w); if (!e) continue; const r = ends.find(x => x.s === e[0]); r.a ??= [0, 0]; r.a[1]++; if (N[w].includes(e[1])) r.a[0]++; }
  const o = { m: [], f: [], n: [], b: [] }; const seen = new Set();
  for (const w of [...A.keys(), ...Object.keys(N).filter(w => rank(w) < 5e4 || w.length < 8 && rank(w) < 1e5)].sort((a, b) => a.localeCompare(b, 'de'))) { if (seen.has(w)) continue; seen.add(w); const g = N[w]?.length > 1 ? N[w] : A.has(w) ? [A.get(w)] : N[w]; g.length > 1 ? o.b.push(w + ':' + g.join('')) : o[g[0]].push(w); }
  // Every other noun of the dictionary is left out if the rules already find its gender, and added if they don't.
  const S = () => new Genus({ ...Object.fromEntries('mfn'.split('').map(k => [k, o[k].join(' ')])), b: o.b.join(' ') }); let Z = S(), miss = 0, n = 0;
  for (const w of Object.keys(N).filter(w => !seen.has(w) && /^[A-ZÄÖÜ][a-zäöüß]{2,}$/.test(w) && w.length < 16).sort((a, b) => a.length - b.length)) { n++; const q = Z.guess(w); if (q.g && [...q.g].some(g => N[w].includes(g))) continue; miss++; const g = N[w]; g.length > 1 ? o.b.push(w + ':' + g.join('')) : o[g[0]].push(w); Z.add(w, g.join('')); }
  console.log('checked', n, 'rarer nouns, rules miss', miss, Math.round(miss / n * 1000) / 10 + ' %');
  for (const k in o) o[k] = o[k].join(' '); fs.writeFileSync(path.join(R, 'data/genus.json'), JSON.stringify(o)); console.log('genus.json', seen.size, 'nouns', Math.round(fs.statSync(path.join(R, 'data/genus.json')).size / 1024), 'KB');
  fs.writeFileSync(path.join(R, 'content/gender/ends.json'), JSON.stringify(Object.fromEntries(ends.filter(e => e.a).map(e => [e.s, e.a]))));
} else { const a = J('content/gender/ends.json'); for (const e of ends) if (a[e.s]) e.a = a[e.s]; }
const tot = A.size, ruled = tot - (kinds[0] || 0) - (kinds.x || 0);
fs.writeFileSync(path.join(R, 'data/why.json'), JSON.stringify({ total: tot, ruled, exc: kinds.x || 0, none: kinds[0] || 0, kinds, by: Object.fromEntries(['m', 'f', 'n'].map(g => [g, [...A.values()].filter(x => x === g).length])), ends, groups: groups.map(({ w, ...x }) => ({ ...x, w: Array.isArray(w) ? w.filter(y => A.has(y)) : Object.fromEntries(Object.entries(w).filter(([y]) => A.has(y))) })), w: why }));
console.log(tot, 'nouns,', ruled, 'with a reason', Math.round(ruled / tot * 1000) / 10 + ' %', kinds); if (errs.length) { console.log(errs.join('\n')); process.exitCode = 1; }
