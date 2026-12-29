// Fast, unlimited drills. Most items are generated from the course data.
import { $, html, raw, put, head, icon, esc, badge, LV, levelOf, shuffle, sample, pick, inline, on, plural } from './ui.js';
import { S, logDrill, save } from './store.js';
import { load, vocab, shown } from './data.js';
import { run, result, norm, loose, judge } from './exercise.js';
import { play, spk, preload, hasClip, wordPack } from './audio.js';
import { current, mark, DRILL_NAME } from './course.js';
import { grade, has } from './srs.js';
import { FRAMES, ADJ, RELS } from './frames.js';
import { artItem } from './words.js';
import { loadWhy } from './why.js';
import { loadPics } from './pics.js';
const GROUPS = [['Articles and verbs', ['articles', 'plurals', 'present', 'perfect', 'preterite', 'subjunctive']], ['Cases and endings', ['cases', 'endings', 'relative']], ['Fixed combinations', ['verbprep', 'adjprep', 'nvv', 'connectors']], ['ÖSD B2 exam skills', ['cut', 'gaps']], ['By ear', ['sounds', 'stress', 'numbers', 'dictation']], ['Sentences', ['translate']]];
const DESC = { articles: 'Gender of every noun, with the rule behind it', plurals: 'Type the plural', present: 'Verb forms with every pronoun', perfect: 'haben or sein, plus the participle', preterite: 'Written past forms', subjunctive: 'wäre, hätte, könnte, würde', cases: 'der, den or dem after prepositions', endings: 'ein neues Auto, dem alten Mann', relative: 'der Mann, den ich kenne', verbprep: 'warten auf, sich freuen über', adjprep: 'stolz auf, abhängig von', nvv: 'eine Entscheidung treffen', connectors: 'obwohl, trotzdem, dennoch, indem', cut: 'Rebuild the cut-off right margin', gaps: 'One missing word per gap', stress: 'Which syllable is loud? With the rule', sounds: 'Hear the difference: Hüte or Hütte', numbers: 'Prices, years, times and phone numbers', dictation: 'Write what you hear', translate: 'From English to German word order' };
const PR = ['ich', 'du', 'er', 'wir', 'ihr', 'sie (Pl.)'], PV = ['ich', 'du', pick(['er', 'sie', 'es']), 'wir', 'ihr', 'sie'];
export async function render(box, name, a) {
  if (name === 'drills' || !DRILL_NAME[a[0]]) {
    put(box, html`${head('Quick practice', 'Short and fast. Ten minutes a day makes articles and endings automatic, so you can think about what you want to say.')}${GROUPS.map(([t, ks]) => html`<h2>${t}</h2><ul class="list">${ks.map(k => { const d = S.dr[k]; return html`<li><a href="#drill-${k}"><span class="grow"><b>${DRILL_NAME[k]}</b><span>${DESC[k]}</span></span>${d ? html`<span class="num mute">${Math.round(d[0] / d[1] * 100)} %<span class="sr"> correct</span></span>` : ''}${icon('next')}</a></li>`; })}</ul>`)}`); return;
  }
  const k = a[0]; put(box, html`${head(DRILL_NAME[k], '', ['drills', 'Quick practice'])}<div data-o></div><div data-q></div>`); const q = $('[data-q]', box);
  if (k === 'sounds') return sounds($('[data-o]', box), q, a[1]);
  const go = async () => {
    const items = await GEN[k](a[1]); if (!items.length) { put(q, html`<p class="lead">This exercise needs material that hasn’t loaded. Reload the page and try again.</p>`); return; }
    run(q, items, { title: DRILL_NAME[k], quit: S.plan?.items?.some(i => i.href === 'drill-' + k) ? 'today' : 'drills',
      before: (ex, slot) => ex.play && setTimeout(ex.play, 60),
      onItem: (ex, ok, g, i, first) => { if (!first) return; logDrill(k, ok); if (ex.card && (ex.x ? !ok || has(ex.card) : !has(ex.card) || !ok)) grade(ex.card, ok ? 3 : 1); if (ex.after) ex.after(); },
      onFix: () => { S.dr[k][0]++; save(); },
      onDone: r => { mark('drill'); put(q, html`${result(r, 'Another round', '#drills', 'Something else')}`); $('[data-again]', q).onclick = go; }
    });
  };
  await go();
}
const cap = s => s[0].toUpperCase() + s.slice(1);
async function pool(kind) { const v = await vocab(), c = Math.max(6, current()); const all = v.all.filter(x => x.k === kind && x.u <= c); const near = all.filter(x => x.u > c - 6); return shuffle([...sample(near, 40), ...sample(all, 60)]).filter((x, i, a) => a.indexOf(x) === i); }
const verbs = async () => { const V = await load('verbs'), c = Math.max(6, current()); return Object.entries(V).filter(([k, v]) => v.u <= c && v.p[0] && v.pp && !/^(regnen|schneien|passieren|stattfinden|geschehen|gelingen|betragen)$/.test(k)); };
const PREP = /\b(an|am|ans|auf|aufs|aus|bei|beim|durch|für|gegen|hinter|in|im|ins|mit|nach|neben|ohne|über|um|unter|von|vom|vor|zu|zum|zur|zwischen|als)\b/i;
const contr = { an: ['an', 'am', 'ans'], in: ['in', 'im', 'ins'], von: ['von', 'vom'], zu: ['zu', 'zum', 'zur'], bei: ['bei', 'beim'], auf: ['auf', 'aufs'], für: ['für', 'fürs'], um: ['um', 'ums'], über: ['über', 'übers'] };
const prepItems = async (src, code) => { const R = (await load('ref'))[src]; return sample(R.map((r, i) => ({ r, i })), 40).map(({ r, i }) => { const c = contr[r[1]] || [r[1]], m = [...r[4].matchAll(new RegExp(`(?<![\\p{L}])(${c.join('|')}|(?:da|dar|wo|wor)${r[1]})(?![\\p{L}])`, 'giu'))]; if (m.length !== 1) return null; const at = m[0].index, w = m[0][0]; return { t: 'g', q: r[4].slice(0, at) + '{}' + r[4].slice(at + w.length), a: [[w]], e: `**${r[0]} ${r[1]}** + ${r[2] === 'A' ? 'accusative' : r[2] === 'D' ? 'dative' : r[2]}: ${r[3]}`, card: `${code}:${i}`, after: () => play('r-' + src, src + i, { text: r[4] }) }; }).filter(Boolean).slice(0, 15); };
const ART = { N: ['der', 'die', 'das'], A: ['den', 'die', 'das'], D: ['dem', 'der', 'dem'], G: ['des', 'der', 'des'] }, GI = { der: 0, die: 1, das: 2 };
const FN = new Set('der die das den dem des ein eine einen einem einer eines und oder aber denn sondern dass weil wenn als ob obwohl damit während bevor nachdem in im an am auf aus bei beim mit nach seit von vom vor zu zum zur für gegen ohne um durch über unter zwischen neben hinter wegen trotz nicht kein keine keinen keiner sich er sie es wir man ihr ihre ihren ihrem sein seine seinen ist sind war waren wird werden wurde wurden hat haben hatte hatten kann können muss müssen soll sollen darf dürfen will wollen auch noch nur schon sehr mehr so wie was wer wo dort hier dann deshalb trotzdem jedoch allerdings außerdem zwar sowohl weder entweder viele vielen alle allen diese dieser dieses diesen diesem andere anderen gibt heute immer etwa'.split(' '));
async function passage(lo = 'B1') { const R = await load('reading'), c = levelOf(current()), pref = R.filter(r => c === 'B2' ? r.lv !== 'A2' : r.lv !== 'B2'); const t = pick(pref), ps = t.x.split('\n').filter(p => p.length > 250); return ps.length ? { t, p: pick(ps) } : passage(); }
// data/stress.json: [word id, unit, syllables, stressed syllable, rule]
const STRESS = {
  end: 'Words from Latin, Greek or French that end in *-ent, -ist, -ur, -ik, -ie, -tät, -iv, -al* or *-ell*, and words in *-ei*, are stressed at the end.',
  ieren: 'Verbs in *-ieren* are always stressed on *-ier-*.',
  pre: '*be-, ge-, er-, ver-, zer-, ent-* and *emp-* are never stressed. The stress comes right after them.',
  sep: 'A separable prefix always carries the stress, also when it stands at the end: *ich rufe dich **an***.',
  comp: 'German nouns are stressed at the front. In a compound, the first word carries the main stress.',
  first: 'Most German words are stressed on the first syllable.',
  loan: 'No simple rule here. Many words from other languages, and words with *zu-, her-* or *hin-* in front, are stressed later. Listen and repeat it aloud.'
};
const GEN = {
  stress: async () => { const v = await vocab(), c = Math.max(6, current()), L = (await load('stress')).filter(x => x[1] <= c && v.by.has(x[0])), up = (s, k) => s.map((y, i) => i === k ? y.toUpperCase() : y).join('·');
    return sample(L, 15).map(([id, , s, k, r]) => { const x = v.by.get(id), p = [wordPack(x), id], o = s.map((_, i) => up(s, i)); return { t: 'm', q: x.de, big: 1, sub: x.en, a: o[k], w: shuffle(o.filter((_, i) => i !== k)).slice(0, 3), keep: o, sol: `**${o[k]}**`, e: STRESS[r], after: () => play(...p, { text: shown(x) }) }; }); },
  articles: async () => (await Promise.all([loadWhy(), loadPics()]), await pool('n')).filter(x => /^(der|die|das)$/.test(x.art) && x.pl !== 'pl').slice(0, 20).map(artItem),
  plurals: async () => (await pool('n')).filter(x => x.pl && !x.pl.startsWith('-') && x.pl !== 'pl' && /^(der|die|das)$/.test(x.art)).slice(0, 15).map(x => ({ t: 'g', q: `${x.art} ${x.de} → die {}`, a: [[x.pl]], sub: x.en })),
  present: async () => sample(await verbs(), 15).map(([v, f]) => { const i = pick([0, 1, 1, 2, 2, 3, 4, 5]); const [h, ...t] = f.p[i].split(' '); return { t: 'g', q: `${PV[i]} {}${t.length ? ' … ' + t.join(' ') : ''} (*${v}*)`, a: [[h]], e: f.en }; }),
  preterite: async () => { const V = await verbs(), irr = V.filter(([, f]) => !/te$/.test(f.t[0].split(' ')[0])); return shuffle([...sample(irr, 11), ...sample(V, 4)]).map(([v, f]) => { const i = pick([0, 2, 2, 3, 5]); const [h, ...t] = f.t[i].split(' '); return { t: 'g', q: `${PV[i]} {}${t.length ? ' … ' + t.join(' ') : ''} (*${v}*)`, a: [[h]], e: `${v} – ${f.t[2]} – ${f.a === 'sein' ? 'ist' : 'hat'} ${f.pp}: ${f.en}` }; }); },
  perfect: async () => { const V = (await verbs()).filter(([k]) => !/^(können|müssen|dürfen|sollen|wollen|mögen|möchten)$/.test(k)); const z = V.filter(([, f]) => f.a === 'sein'); return shuffle([...sample(z, 5), ...sample(V, 10)]).filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i).map(([v, f]) => ({ t: 'g', q: `er {} … {} (*${v}*)`, a: [f.a === 'sein' ? ['ist'] : f.a === 'haben' ? ['hat'] : ['hat', 'ist'], [f.pp]], e: `${v} – ${f.t[2]} – ${f.a === 'sein' ? 'ist' : 'hat'} ${f.pp}: ${f.en}` })); },
  subjunctive: async () => { const V = await load('verbs'), S2 = ['sein', 'haben', 'werden', 'können', 'müssen', 'dürfen', 'wissen', 'kommen', 'gehen', 'geben', 'lassen', 'bleiben', 'finden', 'brauchen', 'sollen'].filter(k => V[k]); return Array.from({ length: 12 }, () => { const k = pick([...S2.slice(0, 7), ...S2]), i = pick([0, 1, 2, 3, 4, 5]); return { t: 'g', q: `Wenn ${PV[i]} … {} (*${k}*, Konjunktiv II)`, a: [[V[k].k[i], ...(k === 'brauchen' ? [V[k].k[i].replace('brauch', 'bräuch')] : []), ...(k === 'sein' && (i === 1 || i === 4) ? [['', 'wärest', '', '', 'wäret'][i]] : [])]], e: V[k].en }; }).concat(sample(FRAMES.k2, 4).map(([q, x, e]) => ({ t: 'g', q, a: [x.split('/')], e }))); },
  cases: async () => { const c = current(); return sample(FRAMES.prep, 18).map(([q, art, cas, why]) => { const a = ART[cas][GI[art]], bare = q.split('{}'), o = ['den', 'dem', 'der', 'das', 'die', 'des']; return { t: 'm', q: `${bare[0]}___${bare[1]}`, a, w: sample(o.filter(x => x !== a && (cas === 'G' || x !== 'des')), 3), e: `${art === a ? `*${art}* stays **${a}**` : `*${art}* becomes **${a}**`}. ${why.replace(/\.?$/, '.')}` }; }); },
  endings: async () => { const n = current(), cs = n < 14 ? ['N', 'A'] : n < 21 ? ['N', 'A', 'D'] : ['N', 'A', 'D', 'G', 'D']; return Array.from({ length: 15 }, () => ending(pick(cs))); },
  relative: async () => sample(RELS, 14).map(([q, a, e]) => ({ t: 'm', q: q.replace('{}', '___'), a, w: sample(['der', 'die', 'das', 'den', 'dem', 'denen', 'deren', 'dessen'].filter(x => x !== a), 3), e })),
  verbprep: () => prepItems('verbprep', 'vp'), adjprep: () => prepItems('adjprep', 'ap'),
  nvv: async () => { const R = (await load('ref')).nvv; return sample(R.map((r, i) => ({ r, i })), 14).map(({ r, i }) => { const v = r[0].split(' ').at(-1), n = r[0].split(' ').slice(0, -1).join(' '), o = [...new Set(R.map(y => y[0].split(' ').at(-1)))].filter(y => y !== v && !R.some(z => z[0] === n + ' ' + y)); return { t: 'm', q: `${n} ___`, a: v, w: sample(o, 3), e: `The same as *${r[1]}*. Example: ${r[3]}`, card: `nv:${i}`, after: () => play('r-nvv', 'nvv' + i, { text: r[3] }) }; }); },
  connectors: async () => { const R = (await load('ref')).conn.map((r, i) => ({ r, i })).filter(({ r }) => !r[1].includes('…')); const lv = ['A1', 'A2', 'B1', 'B2'], c = Math.max(1, lv.indexOf(levelOf(current()))); return sample(R.filter(({ r }) => lv.indexOf(r[3]) <= c), 14).map(({ r, i }) => { const m = r[4].match(new RegExp(`(?<![\\p{L}])${r[1]}(?![\\p{L}])`, 'iu')); if (!m) return null; const up = /^[A-ZÄÖÜ]/.test(m[0]), o = sample([...new Set(R.filter(x => x.r[0] !== r[0] && x.r[2] !== 'p' === (r[2] !== 'p')).map(x => x.r[1]))], 3); return { t: 'm', q: r[4].slice(0, m.index) + '___' + r[4].slice(m.index + m[0].length), a: m[0], w: o.map(x => up ? cap(x) : x), e: `**${r[1]}**: ${r[0]}. ${{ v: 'The verb goes to the end.', 0: 'Normal word order follows.', 1: 'The verb comes right after it.', p: 'A preposition, so a noun follows.', 2: '' }[r[2]] || ''}`, after: () => play('r-conn', 'conn' + i, { text: r[4] }) }; }).filter(Boolean); },
  gaps: async () => {
    const { t, p } = await passage(), W = p.split(/(\s+)/), o = []; let last = -8, w = 0;
    for (let i = 0; i < W.length; i += 2) { w++; const m = W[i].match(/^(\p{L}+)([.,;:!?]*)$/u); if (m && w > 5 && w - last > 6 && FN.has(m[1]) && Math.random() < .6 && o.length < 10) { o.push([i, m[1], m[2]]); last = w; } }
    return o.map(([i, a, tail]) => { let s = i, e = i; while (s > 0 && !/[.!?]$/.test(W[s - 2] || '.')) s -= 2; while (e < W.length - 1 && !/[.!?]$/.test(W[e])) e += 2; const pre = s >= 2 ? '' : ''; return { t: 'g', q: W.slice(s, i).join('') + '{}' + tail + W.slice(i + 1, e + 1).join(''), a: [[a]], soft: 1, e: `From the article “${t.t}”.` }; });
  },
  cut: async () => { const { t } = await passage(), ps = t.x.split('\n'), i = Math.random() * Math.max(1, ps.length - 3) | 0; return cutItems(ps.slice(i).join(' ').slice(0, 1100)).map(([v, a, tail, nx]) => ({ t: 'g', q: `${v}{}${tail}\n${nx || ''}`, a: [[a]], soft: 1, html: 0, e: `From the article “${t.t}”.` })); },
  numbers: async () => { if (!await hasClip('n-num', 'n0')) return []; const N = await load('numbers'); return sample(N.map((x, i) => ({ x, i })), 12).map(({ x, i }) => aud('n-num', 'n' + i, x[1], { t: 't', a: x.slice(2), hint: x[0] })); },
  dictation: async () => { const R = await load('ref'), lv = levelOf(current()), lo = { A1: ['A1'], A2: ['A1', 'A2'], B1: ['A2', 'B1'], B2: ['B1', 'B2'] }[lv], B = await load('sentences'), n = {}; const bank = B.filter(s => { const k = n[s[0]] = (n[s[0]] || 0) + 1; return k <= 250 && lo.includes(s[0]) && s[1].length < 80; }); return shuffle([...sample(R.dict.map((d, i) => ({ d, i })).filter(({ d }) => lo.includes(d[0])), 3).map(({ d, i }) => aud('r-dict', 'd' + i, d[1], { t: 't', a: [d[1]] })), ...sample(bank, 5).map(s => aud('s-' + s[0].toLowerCase(), 's' + s[3], s[1], { t: 't', a: [s[1]], e: s[2] }))]); },
  translate: async () => { const lv = levelOf(current()), B = (await load('sentences')).filter(s => s[0] === lv && s[1].split(' ').length > 3 && s[1].split(' ').length < 12); return sample(B, 10).map(s => ({ t: 'o', p: s[2], q: [s[1]], soft: 1 })); }
};
const aud = (pack, id, text, ex) => ({ ...ex, q: '', html: `<button class="btn" type="button" data-spk="${esc(pack)}|${esc(id)}" data-txt="${esc(text)}">Play again</button>`, play: () => play(pack, id, { text }) });
export function cutItems(p, max = 10) {
  const W = p.replace(/\s+/g, ' ').split(' '), out = []; let line = [];
  const lines = []; for (const w of W) { line.push(w); const L = line.join(' ').length, m = w.match(/^([\p{L}]{2,})([.,;:!?]?)$/u); if (L > 48 && m && (FN.has(m[1]) || L > 62) || L > 74) { lines.push(line); line = []; } } if (line.length) lines.push(line);
  for (let i = 0; i < lines.length - 1 && out.length < max; i++) { const l = lines[i], w = l.at(-1), m = w.match(/^([\p{L}]{2,})([.,;:!?]?)$/u); if (!m) continue; const len = m[1].length, keep = len <= 3 ? (Math.random() < .5 ? 0 : 1) : Math.max(1, Math.min(len - 2, Math.round(len * .5))); out.push([[...l.slice(0, -1), ''].join(' ') + m[1].slice(0, keep), m[1].slice(keep), m[2], lines[i + 1].join(' ')]); }
  return out;
}
const EE = { der: { N: ['e', 'e', 'e', 'en'], A: ['en', 'e', 'e', 'en'], D: ['en', 'en', 'en', 'en'], G: ['en', 'en', 'en', 'en'] }, ein: { N: ['er', 'e', 'es', 'en'], A: ['en', 'e', 'es', 'en'], D: ['en', 'en', 'en', 'en'], G: ['en', 'en', 'en', 'en'] }, no: { N: ['er', 'e', 'es', 'e'], A: ['en', 'e', 'es', 'e'], D: ['em', 'er', 'em', 'en'], G: ['en', 'er', 'en', 'er'] } };
const DT = { der: { N: ['der', 'die', 'das', 'die'], A: ['den', 'die', 'das', 'die'], D: ['dem', 'der', 'dem', 'den'], G: ['des', 'der', 'des', 'der'] }, ein: { N: ['ein', 'eine', 'ein', 'keine'], A: ['einen', 'eine', 'ein', 'keine'], D: ['einem', 'einer', 'einem', 'keinen'], G: ['eines', 'einer', 'eines', 'keiner'] } };
function ending(cas) {
  const [adj, noun, g, pl, gen, dpl, kind] = pick(ADJ), plr = pl && Math.random() < .25 && cas !== 'G', gi = plr ? 3 : g, typ = kind === 'mass' ? pick(['no', 'der']) : pick(plr ? ['der', 'ein', 'no'] : ['der', 'ein', 'ein']);
  const N = plr ? (cas === 'D' ? dpl : pl) : cas === 'G' ? gen : noun, det = typ === 'no' ? '' : DT[typ][cas][gi] + ' ', en = EE[typ][cas][gi];
  const fr = { N: ['Hier ist ', 'Das ist '], A: ['Ich sehe ', 'Wir haben ', 'Ich suche '], D: ['Ich bin zufrieden mit ', 'Er erzählt von '], G: ['Trotz ', 'Wegen '] }[cas], f = pick(fr), tail = cas === 'G' ? ' bleiben wir hier.' : '.';
  const head = plr && cas === 'N' ? 'Hier sind ' : f;
  return { t: 'g', q: `${head}${det}${adj}{} ${N}${tail}`, a: [[en]], e: `${{ N: 'Nominative', A: 'Accusative', D: 'Dative', G: 'Genitive' }[cas]}, ${plr ? 'plural' : ['masculine', 'feminine', 'neuter'][g]}, ${typ === 'der' ? 'after *der/die/das*' : typ === 'ein' ? (plr ? 'after *kein*' : 'after *ein*') : 'no article, so the adjective carries the case ending'}.` };
}
// Minimal pairs with several voices (high-variability training)
async function sounds(opt, q, id) {
  const P = (await load('ref')).pron, p = P.find(x => x.id === id) || [...P].sort((a, b) => (S.dr['s-' + a.id]?.[1] || 0) - (S.dr['s-' + b.id]?.[1] || 0))[0]; preload('p-' + p.id);
  put(opt, html`<div class="row"><label class="f" style="margin:0">Contrast<select>${P.map(x => html`<option value="${x.id}" ${x === p ? 'selected' : ''}>${x.title}</option>`)}</select></label></div><p>${inline(p.tip)}</p><p class="small mute">Four different voices, changing at random. That variety is what makes the training carry over to real speech.</p>`);
  $('select', opt).onchange = e => sounds(opt, q, e.target.value);
  // Only clips that a speech recogniser understood are recorded, so not every word has all four voices.
  const all = p.pairs.flatMap((x, i) => [0, 1].flatMap(w => [1, 3, 5, 8].map(v => ({ i, w, v, x })))), have = await Promise.all(all.map(c => hasClip('p-' + p.id, `${c.i}${'ab'[c.w]}${c.v}`))), pool = have.some(Boolean) ? all.filter((c, n) => have[n]) : all;
  const items = () => Array.from({ length: 20 }, () => { const i = Math.random() * p.pairs.length | 0, w = Math.random() < .5 ? 0 : 1, { v, x } = pick(pool.filter(c => c.i === i && c.w === w)); return { ...aud('p-' + p.id, `${i}${'ab'[w]}${v}`, x[w], { t: 'm', a: x[w], w: [x[1 - w]], keep: [x[0], x[1]], e: `${x[w]}: ${x[2 + w]}, ${x[1 - w]}: ${x[3 - w]}` }) }; });
  put(q, html`<button class="btn pri">Start listening</button>`); const go = () => run(q, items(), { title: 'Which word do you hear?', quit: 'drills', retry: false, before: ex => setTimeout(ex.play, 60), onItem: (ex, r) => { logDrill('sounds', r); logDrill('s-' + p.id, r); }, onDone: r => { mark('drill'); put(q, result(r, 'Another round', '#speak-sounds-' + p.id, 'Now say them yourself')); $('[data-again]', q).onclick = () => sounds(opt, q, p.id); } }); $('button', q).onclick = go;
}
