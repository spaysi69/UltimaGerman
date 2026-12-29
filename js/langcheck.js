// Extra checks on top of the LanguageTool rules: spelling, agreement, preposition case, verb position, auxiliary, commas, register.
// Works on the tagger's output: tokens [text, start, end, [[lemma, tag], ...]] per sentence.
const CASES = ['NOM', 'AKK', 'DAT', 'GEN'], CN = { NOM: 'nominative', AKK: 'accusative', DAT: 'dative', GEN: 'genitive' }, GN = { MAS: 'masculine', FEM: 'feminine', NEU: 'neuter' };
const DEF = /^(der|die|das|den|dem|des|dies(e|er|es|en|em)|jed(e|er|es|en|em)|jen(e|er|es|en|em)|welch(e|er|es|en|em)|alle[rnm]?)$/i, IND = /^((k?ein|mein|dein|sein|ihr|unser|eur|euer)(e|er|es|en|em)?|unsre[rsnm]?)$/i;
const FIX = { durch: 'AKK', für: 'AKK', gegen: 'AKK', ohne: 'AKK', um: 'AKK', aus: 'DAT', bei: 'DAT', mit: 'DAT', nach: 'DAT', seit: 'DAT', von: 'DAT', zu: 'DAT', gegenüber: 'DAT', trotz: 'GEN', wegen: 'GEN', innerhalb: 'GEN', außerhalb: 'GEN', aufgrund: 'GEN', an: 'AKK DAT', auf: 'AKK DAT', in: 'AKK DAT', über: 'AKK DAT', unter: 'AKK DAT', vor: 'AKK DAT', hinter: 'AKK DAT', neben: 'AKK DAT', zwischen: 'AKK DAT' };
const SUBJ = /^(weil|dass|obwohl|wenn|ob|damit|bevor|nachdem|falls|sobald|solange|sodass|obgleich)$/i, PRON = /^(ich|du|er|sie|es|wir|ihr|man)$/i;
const FRONT = /^(gestern|heute|morgen|vorgestern|dann|danach|deshalb|deswegen|darum|daher|trotzdem|außerdem|leider|manchmal|oft|jetzt|hier|dort|normalerweise|zuerst|später|vielleicht|zum Beispiel|natürlich|meistens|abends|morgens|früher|letztens|endlich|plötzlich|jedoch|allerdings)$/i;
const SEIN = /^(gegangen|gekommen|geblieben|gewesen|geworden|angekommen|aufgestanden|eingeschlafen|gestorben|passiert|gereist|gewandert|zurückgekommen|mitgekommen|weggegangen|ausgegangen|geflogen|gefahren|aufgewacht|verreist)$/;
const ART = { DEF: { SIN: { MAS: 'der den dem des', FEM: 'die die der der', NEU: 'das das dem des' }, PLU: 'die die den der' }, IND: { SIN: { MAS: ' en em es', FEM: 'e e er er', NEU: '  em es' }, PLU: 'e e en er' } };
const ENDS = { DEF: { SIN: { MAS: 'e en en en', FEM: 'e e en en', NEU: 'e e en en' }, PLU: 'en en en en' }, IND: { SIN: { MAS: 'er en en en', FEM: 'e e en en', NEU: 'es es en en' }, PLU: 'en en en en' } };
const at = (o, n, g, c) => (n === 'PLU' ? o.PLU : o.SIN[g]).split(' ')[CASES.indexOf(c)];
const NUM = /^(ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|zwan|drei|sech|sieb|hundert|tausend|und|zig|ßig|zehnt|te[nrsm]?|ste[nrsm]?)+$/;
const COP = /^(bin|bist|ist|sind|seid|war|warst|waren|wart|wäre|wären|sei|sein|gewesen|werde|wirst|wird|werden|wurde|wurden|würde|geworden|bleibe|bleibt|bleiben|blieb|heiße|heißt|heißen|als|wie)$/;
const isWord = t => /^\p{L}[\p{L}-]*$/u.test(t), cap = s => s[0].toUpperCase() + s.slice(1), low = s => s[0].toLowerCase() + s.slice(1);
export function langcheck(sents, known, own) {
  const out = [], cache = new Map(), K = w => { if (!cache.has(w)) cache.set(w, known(w).split(' ').filter(Boolean)); return cache.get(w); };
  const push = (a, b, msg, rep = []) => out.push({ from: a, to: b, msg, rep, own: 1 });
  const cgn = (w, kind) => { // possible case/number/gender readings
    const r = new Set(); for (const x of [w, low(w)].filter((x, i, a) => a.indexOf(x) === i && (kind !== 'SUB' || i === 0))) for (const t of K(x)) {
      const p = t.split(':'); if (kind === 'SUB' ? p[0] !== 'SUB' && p[0] !== 'EIG' : kind === 'ADJ' ? !/^(ADJ|PA1|PA2)$/.test(p[0]) : !/^(ART|PRO)$/.test(p[0]) || p[1] === 'PER') continue;
      const c = CASES.find(k => p.includes(k)), n = p.includes('PLU') ? 'PLU' : p.includes('SIN') ? 'SIN' : null, g = ['MAS', 'FEM', 'NEU'].filter(k => p.includes(k)), d = kind === 'ADJ' ? ['DEF', 'IND', 'SOL'].find(k => p.includes(k)) || '' : ''; if (!c || !n) continue;
      if (n === 'PLU') r.add([c, n, '', d].join()); else for (const y of g.length ? g : ['MAS', 'FEM', 'NEU']) r.add([c, n, y, d].join()); } return r; };
  const inter = (a, b) => new Set([...a].filter(x => b.has(x))), strip = s => new Set([...s].map(x => x.split(',').slice(0, 3).join() + ','));
  let du = null, sie = null;
  for (const S of sents) {
    const T = S.map(([w, a, b, g]) => ({ w, a, b, l: w.toLowerCase(), g: g.map(x => x[1]).filter(Boolean), word: isWord(w) })), first = T.findIndex(t => t.word);
    const fin = t => t.g.some(x => /^VER:(AUX:|MOD:)?[123]:/.test(x)) && (!/^\p{Lu}/u.test(t.w)), noun = t => /^\p{Lu}/u.test(t.w) && cgn(t.w, 'SUB').size;
    T.forEach((t, i) => {
      if (!t.word) return; const nx = T[i + 1], pv = T[i - 1];
      if (/^(du|dir|dich|dein(e|er|es|en|em)?)$/.test(t.l)) du ??= t; if (i !== first && /^(Ihnen|Ihr(e|er|es|en|em)?|Sie)$/.test(t.w) && pv?.w !== '„' && pv?.w !== ':') sie ??= t;
      // 1 spelling
      if (t.w.length > 2 && !K(t.w).length && !(i === first && K(low(t.w)).length) && !own.has(t.l)) {
        const lc = /^\p{Ll}/u.test(t.w);
        if (lc && !NUM.test(t.w) && t.w.length > 3 && own.has(t.l + '|n')) push(t.a, t.b, 'Nouns start with a capital letter.', [cap(t.w)]);
        else if (!lc && K(low(t.w)).length && i !== first) { if (!/^\p{Lu}+$/u.test(t.w) && pv?.word && !DEF.test(pv.w) && !IND.test(pv.w) && K(low(t.w)).every(x => /^(ADJ|VER|ADV)/.test(x)) && own.has(low(t.w))) push(t.a, t.b, 'Only nouns and names have a capital letter inside a sentence.', [low(t.w)]); }
        else if (lc) { if (!NUM.test(t.w)) push(t.a, t.b, 'Check the spelling.', suggest(t.w, K, own)); }
        else if (t.w.length > 4 && !/^\p{Lu}+$/u.test(t.w)) { const s = suggest(t.w, K, own).filter(x => own.has(x.toLowerCase())); if (s.length) push(t.a, t.b, 'Check the spelling, unless this is a name.', s); }
        return;
      }
      if (/^\p{Ll}/u.test(t.w) && own.has(t.l + '|n') && !own.has(t.l + '|x') && pv?.word && (DEF.test(pv.w) || IND.test(pv.w)) && !(nx?.word && (noun(nx) || /^\p{Ll}/u.test(nx.w) && cgn(nx.w, 'ADJ').size)) && !t.g.some(x => /^(ADJ|PA|ADV|ZAL|PRO|KON|PRP|NEG)/.test(x))) { push(t.a, t.b, 'Nouns start with a capital letter.', [cap(t.w)]); return; }
      // 2 article + adjectives + noun, and the case after a preposition
      const D = DEF.test(t.w) ? 'DEF' : IND.test(t.w) ? 'IND' : null;
      if (D) {
        let j = i + 1; const adj = []; while (T[j]?.word && /^\p{Ll}/u.test(T[j].w) && /e[nrsm]?$/.test(T[j].w) && cgn(T[j].w, 'ADJ').size && T[j].g.every(x => !/^(ADV|KON|PRP|ZUS$)/.test(x) || x === 'ZUS')) adj.push(T[j++]);
        if (T[j]?.word && /^\p{Ll}/u.test(T[j].w) && T[j + 1]?.word && noun(T[j + 1]) && K(T[j].w).some(x => x.startsWith('ADJ:PRD')) && !/^(ganz|viel|wenig|halb|mehr|lila|rosa|prima|etwas|original|online)$/.test(T[j].l) && !T[j].g.some(x => /^(ADV|PRO|ART|ZAL)/.test(x)) && !(T[j].l.endsWith('er') && /^\p{Lu}/u.test(T[j].w))) { push(T[j].a, T[j].b, 'An adjective before a noun needs an ending.', ['e', 'en', 'er', 'es'].map(e => T[j].w + e).filter(x => K(x).length).slice(0, 4)); return; }
        const N = T[j]; if (N?.word && noun(N) && !/^(Sie|Ihnen|Ihr)$/.test(N.w)) {
          const d = cgn(t.w, 'DET'), n = strip(cgn(N.w, 'SUB')), genOk = pv?.word && (noun(pv) || /^\p{Lu}/u.test(pv.w) || FIX[pv.l] === 'GEN' || /^(anhand|anstatt|statt|während|bezüglich|mithilfe|infolge|einer|eine|eines|einem|einen|viele|einige|beide|zwei|drei|keiner|und|oder)$/.test(pv.l)) || T.some(x => /^(bedürf|gedenk)/.test(x.l)); let dn = inter(strip(d), n); if (!genOk && t.l === 'der') dn = new Set([...dn].filter(x => !x.startsWith('GEN'))); let rel = pv?.w === ',' || (T[i - 2]?.w === ',' && FIX[pv?.l]); const more = T[j + 1]?.word && noun(T[j + 1]) && /^\p{Lu}/u.test(T[j + 1].w);
          let ok = dn; if (d.size && n.size && !more) {
            const pr = pv?.word && FIX[pv.l] && !(pv.l === 'um' && T.slice(j).some(x => x.l === 'zu')) && !(pv.l === 'seit' && T.slice(j).some(fin) && T.filter(fin).length > 1) ? pv.l : null;
            const cl = clause(T, i), only = [...dn].every(x => x.startsWith('NOM')) || (D === 'IND' && t.l.endsWith('ein') && adj.length && [...dn].some(x => x === 'NOM,SIN,MAS,') && /er$/.test(adj[0].w));
            if (dn.size && only && !pr && cl.some(x => /^(ich|du|er|wir|man)$/.test(x.l)) && !cl.some(x => COP.test(x.l)) && cl.some(fin)) { push(t.a, N.b, `“${N.w}” is the object here, so it needs the accusative.`, fix(D, t.w, adj, N.w, new Set([...n].filter(x => x.startsWith('AKK'))), 'für')); return; }
            if (!dn.size && own.has(N.l + '|austrian')) return;
            if (!dn.size) { if (!rel && t.l !== 'das' || t.l === 'das' && pv && !rel && n.size && [...n].every(x => x.includes('SIN'))) { const g = [...new Set([...n].map(x => x.split(',')[2]).filter(Boolean))], pl = [...n].every(x => x.includes('PLU')); push(t.a, N.b, pl ? `“${N.w}” is plural here, and “${t.w}” doesn’t fit.` : g.length === 1 ? `“${N.w}” is ${GN[g[0]]}. “${t.w}” doesn’t fit.` : `“${t.w}” and “${N.w}” don’t fit together.`, fix(D, t.w, adj, N.w, n, pr)); } }
            else {
              if (pr) { const cs = FIX[pr].split(' '), f = new Set([...dn].filter(x => cs.includes(x.slice(0, 3)))); if (!f.size && !(rel && j === i + 1)) { push(t.a, N.b, cs.length > 1 ? `After “${pr}” you need the accusative (where to?) or the dative (where?).` : `“${pr}” takes the ${CN[cs[0]]}.`, fix(D, t.w, adj, N.w, n, pr)); return; } ok = f.size ? f : dn; }
              for (const a of adj) { const A = cgn(a.w, 'ADJ'), good = [...ok].some(x => A.has(x + D) || (D === 'DEF' ? false : x.includes('PLU') && A.has(x + 'DEF'))); if (!good) { const e = [...new Set([...ok].map(x => { const [c, m, g] = x.split(','); return at(ENDS[D], m, g, c); }))], stem = a.w.replace(/e[nrsm]?$/, ''); push(a.a, a.b, `Adjective ending: ${D === 'DEF' ? 'after der/die/das words' : 'after ein, kein, mein'}, ${[...new Set([...ok].map(x => CN[x.slice(0, 3)]))].slice(0, 2).join(' or ')}.`, e.map(y => stem + y)); break; } }
            }
          }
        }
      }
      // preposition + adjective + noun without an article
      if (/^(mit|von|bei|nach|seit|aus|zu|für|ohne|gegen|durch)$/.test(t.l) && nx?.word && /^\p{Ll}/u.test(nx.w) && /e[nrsm]$/.test(nx.w) && !D && !DEF.test(nx.w) && !IND.test(nx.w) && T[i + 2]?.word && noun(T[i + 2]) && K(nx.w).length && K(nx.w).every(x => x.startsWith('ADJ'))) { const N = T[i + 2], c = FIX[t.l], n = cgn(N.w, 'SUB'); if (n.size && ![...n].some(x => x.startsWith(c)) && K(N.w + 'n').some(x => x.includes(c + ':PLU'))) push(N.a, N.b, `“${t.l}” takes the ${CN[c]}. Plural nouns add -n.`, [N.w + 'n']); }
      // preposition + personal pronoun
      if (/^(mit|von|bei|zu|gegenüber)$/.test(t.l) && /^(mich|dich|ihn)$/.test(nx?.w)) push(t.a, nx.b, `“${t.l}” takes the dative.`, [`${t.w} ${{ mich: 'mir', dich: 'dir', ihn: 'ihm' }[nx.w]}`]);
      if (/^(für|gegen|durch|ohne)$/.test(t.l) && /^(mir|dir|ihm)$/.test(nx?.w) && !T.slice(i + 2).some(x => x.l === 'zu' || x.g.some(y => /EIZ/.test(y)))) push(t.a, nx.b, `“${t.l}” takes the accusative.`, [`${t.w} ${{ mir: 'mich', dir: 'dich', ihm: 'ihn' }[nx.w]}`]);
      // 3 verb position in subordinate clauses
      if (SUBJ.test(t.w) && !(t.l === 'damit' && nx && fin(nx)) && !(t.l === 'wenn' && pv?.l === 'als')) {
        let e = i + 1; while (T[e] && !/^[,.;:!?–()„“”"]$/.test(T[e].w)) e++; const C = T.slice(i + 1, e), v = C.findLastIndex(fin), R = C.slice(v + 1);
        if (v > 0 && v <= 3 && R.length && !R.some(fin) && !C.slice(v + 1).some(x => x.l === 'von' ) && !/^(als|wie|und|oder|aber|sondern|denn|bzw)$/.test(R[0].l) && !R.some(x => x.l === 'zu' || /^zu|.zu./.test(x.l) && x.g.some(y => /EIZ/.test(y))) && !R.every(x => x.g.some(y => /^VER:.*INF|^VER:MOD:INF/.test(y))) && C.slice(0, v).some(x => PRON.test(x.w) || noun(x))) push(C[v].a, C[v].b, `After “${t.l}” the verb goes to the end: … ${R.map(x => x.w).join(' ')} ${C[v].w}.`);
      }
      // 4 comma before the clause
      if (/^(dass|weil|obwohl|sodass)$/.test(t.w) && pv?.word && i !== first && !/^(und|oder|aber|als|so|nur|auch|sondern|besonders|außer|statt|ohne|anstatt|vor|eben|gerade|allem|vielleicht|sowie|kaum|bis|weder|noch)$/i.test(pv.l)) push(t.a, t.b, `There is a comma before “${t.w}”.`, [', ' + t.w]);
      // 5 haben instead of sein
      if (SEIN.test(t.w) && !(nx?.word && /^\p{Lu}/u.test(nx.w))) { let s = i; while (s > 0 && !/^[,.;:!?]$/.test(T[s - 1].w)) s--; const h = T.slice(s, i + 2).find(x => /^(habe|hast|hat|haben|habt|hatte|hattest|hatten|hattet)$/.test(x.l)), z = T.slice(s, i + 2).some(x => /^(bin|bist|ist|sind|seid|war|warst|waren|wäre|sein|wurde|worden)$/.test(x.l)), C = T.slice(s, i), hi = C.indexOf(h), sj = C.findIndex((x, k) => /^(ich|du|er|sie|es|wir|ihr|man)$/.test(x.l) && Math.abs(k - hi) === 1), afterPrep = k => /^(nach|zu|in|an|mit|von|auf|für|durch|über|aus|bei|seit|um)$/.test(C[k - 1]?.l), obj = /gefahren|geflogen/.test(t.w) && (!C.some((x, k) => /^(nach|zu|zum|zur|in|ins|ans|mit|von|vom)$/.test(x.l) && C[k + 1]?.word) || C.some((x, k) => k !== sj && !afterPrep(k) && (/^(mich|dich|ihn|uns|euch|den|(k?ein|mein|dein|sein|ihr|unser|eur)en)$/.test(x.l) || /^(es|sie|der|die|das|(k?ein|mein|dein|sein|ihr|unser|eur|euer)e?|alle|kinder|leute)$/.test(x.l) && (sj >= 0 || k > hi + 1)))); if (h && !z && !obj) push(h.a, h.b, `The perfect of this verb uses “sein”: … ${t.w}.`, [({ habe: 'bin', hast: 'bist', hat: 'ist', haben: 'sind', habt: 'seid', hatte: 'war', hattest: 'warst', hatten: 'waren', hattet: 'wart' })[h.l]]); }
    });
    // 6 verb second
    const A = T[first], B = T[first + 1], V = T[first + 2]; if (A && B?.word && V?.word && FRONT.test(A.w) && PRON.test(B.w) && fin(V) && T.at(-1).w !== '?') push(B.a, V.b, `The verb comes second: ${A.w} ${V.w} ${B.l === 'sie' ? B.w : B.l} …`, [`${V.w} ${B.w}`]);
    if (T[first]?.g.some(x => /^PRP/.test(x))) { let j = first + 1; while (T[j]?.word && !noun(T[j]) && j < first + 4) j++; const P = T[j + 1], W = T[j + 2]; if (T[j]?.word && noun(T[j]) && P?.word && /^(ich|du|er|wir|man)$/.test(P.w) && W?.word && fin(W)) push(P.a, W.b, `The verb comes second: ${W.w} ${P.w} …`, [`${W.w} ${P.w}`]); }
  }
  if (du && sie) push(sie.a, sie.b, `The text uses both “${du.w}” and “${sie.w}”. Choose du or Sie and keep it.`);
  return out;
  function fix(D, det, adj, noun, n, pr) { const cs = pr ? FIX[pr].split(' ') : null, r = [], b = D === 'IND' ? det.replace(/(e|er|es|en|em)$/i, m => /^(uns|eu)$/i.test(det.slice(0, -2)) || /^(unser|euer|ihr|ein|kein|mein|dein|sein)$/i.test(det) ? m : '') : ''; for (const x of n) { const [c, m, g] = x.split(','); if (cs && !cs.includes(c) || !pr && c !== 'NOM' && c !== 'AKK') continue; if (D === 'DEF' && !/^(der|die|das|den|dem|des)$/i.test(det)) return []; if (D === 'IND' && /^ein/i.test(det) && m === 'PLU') continue; let d = D === 'DEF' ? at(ART.DEF, m, g, c) : b + at(ART.IND, m, g, c); if (/^\p{Lu}/u.test(det)) d = cap(d); r.push([d, ...adj.map(a => a.w.replace(/e[nrsm]?$/, '') + at(ENDS[D], m, g, c)), noun].join(' ')); } return [...new Set(r)].slice(0, 3); }
}
function clause(T, i) { let a = i, b = i; while (a > 0 && !/^[,.;:!?–]$/.test(T[a - 1].w) && !/^(und|oder|aber|denn)$/.test(T[a - 1].l)) a--; while (b < T.length - 1 && !/^[,.;:!?–]$/.test(T[b + 1].w) && !/^(und|oder|aber|denn)$/.test(T[b + 1].l)) b++; return T.slice(a, b + 1); }
const AB = 'abcdefghijklmnopqrstuvwxyzäöüß';
export function suggest(w, K, own) { // edit distance one, common confusions first
  const lc = /^\p{Ll}/u.test(w), s = w.toLowerCase(), c = new Set(); const S = [[/ei/, 'ie'], [/ie/, 'ei'], [/i(?!e)/, 'ie'], [/s/, 'ß'], [/ss/, 'ß'], [/ß/, 'ss'], [/a/, 'ä'], [/o/, 'ö'], [/u/, 'ü'], [/ae/, 'ä'], [/oe/, 'ö'], [/ue/, 'ü'], [/v/, 'f'], [/f/, 'v'], [/([bdfgklmnprst])/, '$1$1'], [/k/, 'ck'], [/z/, 'tz'], [/sch/, 'ch'], [/ch/, 'sch'], [/e/, 'ä']];
  for (const [r, t] of S) for (let i = 0; i < s.length; i++) { const m = s.slice(i).match(r); if (m && m.index === 0) c.add(s.slice(0, i) + s.slice(i).replace(r, t)); }
  for (let i = 0; i < s.length - 1; i++) c.add(s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2)); for (let i = 0; i < s.length; i++) c.add(s.slice(0, i) + s.slice(i + 1));
  for (let i = 0; i <= s.length; i++) for (const a of AB) { c.add(s.slice(0, i) + a + s.slice(i)); if (i < s.length) c.add(s.slice(0, i) + a + s.slice(i + 1)); }
  const o = [], good = x => own.has(x) || K(lc ? x : cap(x)).length; for (const x of c) { if (x.length > 1 && x !== s && good(x)) o.push([own.has(x) ? 0 : 1, lc ? x : cap(x)]); else if (lc && x !== s && !lc) break; if (o.length > 40) break; }
  if (lc && !o.length) for (const x of c) if (K(cap(x)).some(t => t.startsWith('SUB')) && own.has(x)) o.push([0, cap(x)]);
  const best = o.filter(x => !x[0]); return (best.length ? best : o).map(x => x[1]).slice(0, 3);
}
// Course words as a lookup: "word", plus "word|n" for nouns and "word|x" for everything else.
export function ownWords(vocab, forms) {
  const own = new Set(), add = (w, n) => { w = w.toLowerCase(); own.add(w).add(w + (n ? '|n' : '|x')); };
  for (const x of vocab) { if (x.at && x.k === 'n') own.add(x.de.toLowerCase() + '|austrian'); if (x.k === 'n') { for (const w of [x.de, x.pl || '']) if (/^\p{Lu}[\p{L}-]+$/u.test(w)) add(w, 1); else for (const p of w.split(/[\s,|/]+/)) if (p) add(p, /^\p{Lu}/u.test(p)); } else for (const w of [x.de, ...(x.f || [])]) for (const p of String(w).split(/[\s,|/()]+/)) if (/^[\p{L}-]+$/u.test(p)) add(p, /^\p{Lu}/u.test(p)); }
  for (const [w, id] of Object.entries(forms)) add(w, id.startsWith('n:')); return own;
}
