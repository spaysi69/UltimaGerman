// der, die, das: the method, the rules with their hit rates, trainers for each step and a finder for any noun.
import { $, html, raw, put, head, icon, inline, shuffle, sample, pick, plural, genderOf, on } from './ui.js';
import { S, C, save, logDrill } from './store.js';
import { load, vocab, shown, pluralOf } from './data.js';
import { run, result } from './exercise.js';
import { grade, has } from './srs.js';
import { play, spk, wordPack, preload } from './audio.js';
import { current, mark } from './course.js';
import { artItem } from './words.js';
import { loadPics, picOf, pic } from './pics.js';
import { loadWhy, why, whyData, whyGuess, whyLine, trick, endText, twoText, GT, G1, ARTS } from './why.js';
import { Genus, ART, cap } from './genus.js';
import { onLeave, go } from './main.js';
let D, N; // rules, course nouns with one article
async function init() {
  const [v, d] = await Promise.all([vocab(), loadWhy(), loadPics()]); if (!d) throw new Error('why: missing'); D = d;
  N ??= v.all.filter(x => x.k === 'n' && G1[x.art] && x.pl !== 'pl' && D.w[x.de]);
}
const code = x => D.w[x.de], reach = () => Math.max(8, current()), near = () => N.filter(x => x.u <= reach()), sg = x => !/ /.test(x.de);
const PEOPLE = /^g:(male|female|adj|young)$/;
export const weakOnes = () => N.filter(x => C['a:' + x.id] && (C['a:' + x.id][7] !== 2 || C['a:' + x.id][1] < 21));
const TR = {
  mix: ['All rules mixed', 'Twenty nouns. The answer always comes with its reason.'], hear: ['Hear the article, choose the noun', 'You hear “Hier ist der …” and choose the picture that can follow.'], pics: ['Nouns without a rule', 'Eight at a time, each with a picture you won’t forget.'],
  exc: ['Exceptions', 'The nouns that break the rules, such as *der Käse*.'], sent: ['In the sentence', '*den*, *dem*, *er*, *sie*, *es*: use the gender, don’t only name it.'], speed: ['Sixty seconds', 'As many as you can. In the exam there’s no time to think about articles.'], weak: ['Your difficult nouns', 'The ones you got wrong, until they stick.']
};
export async function render(box, name, a) {
  await init(); const k = a[0];
  if (k === 'rule') return rule(box, a.slice(1).join('-')); if (k === 'speed') return speed(box); if (k === 'pics') return pictures(box);
  if (TR[k]) return train(box, TR[k][0], MAKE[k], k);
  hub(box);
}
/* ---- overview ---- */
const eg = (art, w) => html`<span class="chipn g-${G1[art]}" lang="de"><i>${art}</i> ${w}</span>`;
const STEPS = [
  ['Is it a long word? Look only at the last part.', html`${eg('der', 'Hand|schuh')}${eg('die', 'Haus|tür')}${eg('das', 'Wörter|buch')}`],
  ['Does it have an ending you know?', html`${eg('der', 'Früh|ling')}${eg('die', 'Wohn|ung')}${eg('das', 'Bröt|chen')}`],
  ['What does it mean?', html`${eg('der', 'Montag')}${eg('die', 'Tochter')}${eg('das', 'Gold')}`],
  ['Is there a verb inside?', html`${eg('der', 'Kauf')}${eg('die', 'Fahrt')}${eg('das', 'Essen')}`]
];
const nice = s => String(s).replace(/\|/g, '<span class="cutm"></span>');
const conf = e => e.a?.[1] ? e.a[0] / e.a[1] : e.n[0] / e.n[1];
function rulesOf(g) {
  const E = D.ends.filter(e => e.g === g && (e.n[1] || e.a?.[1] > 80)).map(e => ({ id: 'e:' + e.s, t: '-' + e.s, r: conf(e), c: N.filter(x => code(x) === 'e:' + e.s).length, x: words('e:' + e.s).slice(0, 3) }));
  const G = D.groups.filter(q => q.art === ART[g] || q.id === 'adj' && g === 'm').map(q => ({ id: 'g:' + q.id, t: q.t, c: words('g:' + q.id).length, x: words('g:' + q.id).slice(0, 3) }));
  if (g === 'n') G.push({ id: 'g:inf', t: 'Verbs used as nouns', c: words('g:inf').length, x: words('g:inf').slice(0, 3) });
  return [G.filter(q => q.c), E.filter(q => q.c || q.r > .9).sort((a, b) => b.r - a.r || b.c - a.c)];
}
const codesOf = id => id === 'g:stem' ? /^s:/ : id === 'g:tverb' ? /^t:/ : id === 'g:inf' ? /^i:/ : id === 'g:loan' ? /^l:/ : null;
const words = id => { const r = codesOf(id); return N.filter(x => r ? r.test(code(x)) : code(x) === id); };
const row = q => html`<li><a href="#genus-rule-${q.id}"><span class="grow"><b lang="${q.t[0] === '-' ? 'de' : 'en'}">${q.t}</b><span lang="de">${q.x.map(x => x.de).join(', ')}</span></span>${q.r ? html`<span class="num small mute">${Math.floor(q.r * 100)} %</span>` : ''}${icon('next')}</a></li>`;
function hub(box) {
  const pc = Math.round(D.ruled / D.total * 100), wk = weakOnes().length, best = S.gx?.best || 0, demo = g => { const p = near().filter(x => code(x)[0] === '0' && picOf(x.id) && G1[x.art] === g && x.u < 9); return pick(p); };
  put(box, html`${head('der, die, das', '', ['practice', 'Practice'])}<p class="lead">You don’t have to guess. Of the ${D.total.toLocaleString('en')} nouns in this course, ${pc} % show you their article. The others you learn with a picture.</p>
  <form class="find gfind" data-find role="search"><label class="f" style="margin:0;max-width:none">Which article? Type any German noun<span class="findrow"><input id="gq" lang="de" type="search" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false"><button class="btn pri">Find</button></span></label></form>
  <div data-res aria-live="polite"><p class="row try"><span class="mute small">For example</span>${['Handschuh', 'Verspätung', 'Käse', 'Schmetterling'].map(w => html`<button class="btn sm" type="button" data-try="${w}" lang="de">${w}</button>`)}</p></div>
  <h2>Four questions, always in this order</h2>
  <ol class="steps">${STEPS.map(([t, e]) => html`<li><b>${t}</b><div class="chips">${raw(nice(e))}</div></li>`)}</ol>
  <h3>Four times no? Then picture it.</h3><p>Give every article its own world. Picture <b class="g-m">der</b> nouns under water, <b class="g-f">die</b> nouns on fire and <b class="g-n">das</b> nouns overgrown with plants. The stranger the picture, the better it sticks.</p>
  <div class="scenes">${['m', 'f', 'n'].map(g => { const x = demo(g); return x ? scene(x) : ''; })}</div>
  <h2>All the rules</h2><p class="mute">Open one, read it, practise it. The safest rules come first. The percentages were counted in a dictionary of 75,000 nouns.</p>
  ${['m', 'f', 'n'].map(g => { const [G, E] = rulesOf(g); return html`<details class="lsec gsec g-${g}"><summary class="linehead"><span class="badge">${ART[g]}</span><h2>${{ m: 'Men, days, weather, -\u2060er, -\u2060ling', f: 'Women, -\u2060ung, -\u2060heit, -\u2060ion, -\u2060e', n: 'Materials, Ge-, -\u2060chen, -\u2060um' }[g]}</h2>${icon('next')}</summary><h3>The ending</h3><ul class="list">${E.map(row)}</ul><h3>The meaning or the form</h3><ul class="list">${G.map(row)}</ul></details>`; })}
  <p class="mute">When nothing fits and you have to guess: a noun with one syllable is <b>der</b> in more than half of all cases. A noun with several syllables that ends in <b lang="de">-⁠e</b> is usually <b>die</b>.</p>
  <h2>Train it</h2><p class="mute">Once you know a few rules, mix them. Mixing is harder than practising one rule at a time, and it’s what makes them stay. Every noun you miss comes back in your daily reviews.</p>
  <ul class="list">${['mix', 'hear', 'pics', 'exc', 'sent', 'speed', ...(wk ? ['weak'] : [])].map(k => html`<li><a href="#genus-${k}"><span class="grow"><b>${TR[k][0]}</b><span>${inline(TR[k][1])}</span></span>${k === 'weak' ? html`<span class="num mute">${wk}</span>` : k === 'speed' && best ? html`<span class="num mute">Best: ${best}</span>` : ''}${icon('next')}</a></li>`)}</ul>
  <p>In the grammar lessons: <a href="#topic-artikel">how to know which one</a>, <a href="#topic-genus2">more endings</a>, <a href="#topic-genus3">more patterns</a>, <a href="#topic-genus4">nouns with two genders</a>.</p>
  <p class="small mute">Nouns: <a href="https://github.com/gambolputty/german-nouns" target="_blank" rel="noopener">german-nouns</a>, from Wiktionary, CC BY-SA 4.0.</p>`);
  const inp = $('#gq', box), res = $('[data-res]', box); $('[data-find]', box).onsubmit = e => { e.preventDefault(); find(res, inp.value); };
  on(box, 'click', '[data-try]', b => { inp.value = b.dataset.try; find(res, inp.value); });
}
/* ---- any noun ---- */
let Z; const sureOf = r => { const e = r.how === 'end' && D.ends.find(x => x.s === r.x); return e ? conf(e) : 0; };
async function find(host, q) {
  let w = q.trim().replace(/^(der|die|das|ein|eine)\s+/i, ''); if (!w) return; w = cap(w);
  if (!/^[A-ZÄÖÜa-zäöüß-]{2,40}$/.test(w)) { put(host, html`<div class="note"><p>Type one noun, without spaces.</p></div>`); return; }
  Z ??= new Genus(await load('genus')); const V = (await vocab()).all, same = N.filter(x => x.de.toLowerCase() === w.toLowerCase()), link = html`<a href="https://www.dwds.de/wb/${encodeURIComponent(w)}" target="_blank" rel="noopener">Check it in DWDS</a>`;
  const card = (art, de, body) => html`<div class="note found g-${G1[art]}"><p class="fw" lang="de"><span class="art">${art}</span>${de}</p>${body}</div>`;
  if (same.length) { put(host, html`${same.map(x => card(x.art, x.de, html`<div class="face"><p>${x.en}${pluralOf(x) ? html`, <span class="mute" lang="de">${pluralOf(x)}</span>` : ''}</p>${spk(wordPack(x), x.id, shown(x))}</div>${whyLine(x)}`))}`); return; }
  const g = Z.gen(w), r = Z.guess(w, true), t = r.g ? whyGuess(r) : '', known = g || r.g;
  const pl = !g && V.find(x => x.k === 'n' && x.pl && x.pl.toLowerCase() === w.toLowerCase() && x.pl !== x.de);
  if (pl) { put(host, card('die', w, html`<p>This is the plural of <b lang="de" class="g-${genderOf(pl)}">${shown(pl)}</b>. In the plural every noun is <b>die</b>.</p>${whyLine(pl)}`)); return; }
  if (!known) { put(host, html`<div class="note"><p><b lang="de">${w}</b> follows no rule and isn’t in the word list. Is it spelled correctly? ${link}</p></div>`); return; }
  const two = twoText(w); if (two) { put(host, html`<div class="note found"><p class="fw" lang="de">${D.two[w].slice(1).map(([k]) => html`<span class="g-${G1[k]}"><span class="art">${k}</span></span>`)}${w}</p><p>${inline(two)}</p></div>`); return; }
  if (known.length > 1) { put(host, html`<div class="note found"><p class="fw" lang="de">${[...known].map(k => html`<span class="g-${k}"><span class="art">${ART[k]}</span></span>`)}${w}</p><p>Both exist. The meaning or the region decides. ${link}</p></div>`); return; }
  const a = ART[known], fits = r.g === known, x = { art: a, de: w };
  put(host, card(a, w, html`<p class="why g-${known}">${inline(fits && t ? t : r.how === 'end' && t ? `An exception. ${t.replace(/\.$/, '')}, but this one is *${a}*. ${trick(x)}` : `No rule helps here. ${trick(x)}`)}</p>${g ? '' : html`<p class="small mute">${/^(chen|lein)$/.test(r.x) ? '' : sureOf(r) >= .95 ? `This rule holds for ${Math.floor(sureOf(r) * 100)} % of all nouns in the big word list.` : 'This comes from the rule. For rare nouns, rules are right about four times out of five.'} ${link}</p>`}`));
}
/* ---- one rule ---- */
function rule(box, id) {
  const e = id[0] === 'e' && D.ends.find(x => 'e:' + x.s === id), q = id[0] === 'g' && (id === 'g:inf' ? { t: 'Verbs used as nouns', art: 'das', exc: [], x: 'Any verb can become a noun: write it with a capital letter. *essen → das Essen, leben → das Leben, beim Lernen*.' } : D.groups.find(x => 'g:' + x.id === id));
  if (!e && !q) return hub(box);
  const L = words(id), art = e ? ART[e.g] : q.art, x = e ? N.filter(n => code(n) === 'x:' + e.s) : q.exc, g = G1[art];
  let all = false; const draw = () => put(box, html`${head(e ? `-${e.s}` : q.t, '', ['genus', 'der, die, das'])}<p class="lead">${inline(e ? endText(e.s) : GT[id.slice(2)] || q.x)}</p>${!e && GT[id.slice(2)] && q.x[0] === '*' ? html`<p>For example ${inline(q.x)}</p>` : ''}
  ${e ? html`<ul class="facts"><li><b class="num">${Math.floor(conf(e) * 100)} %</b><span>are ${art}${e.a ? `, of ${e.a[1].toLocaleString('en')} nouns in the big word list` : ''}</span></li>${e.n[1] ? html`<li><b class="num">${e.n[0]} of ${e.n[1]}</b><span>nouns in this course</span></li>` : ''}</ul>` : ''}
  <div class="row"><button class="btn pri" data-go>Practise this rule</button></div><div data-q></div>
  ${x.length ? html`<h2>Exceptions</h2><p lang="de" class="excl">${x.map(y => typeof y === 'string' ? html`<b class="g-${G1[y.split(' ')[0]] || ''}">${y}</b>` : html`<b class="g-${genderOf(y)}">${shown(y)}</b>`)}</p>` : ''}
  ${L.length ? html`<h2>${plural(L.length, 'noun')} from the course</h2><ul class="list">${L.slice(0, all ? 999 : 20).map(y => html`<li class="wrow">${spk(wordPack(y), y.id, shown(y))}<span class="grow"><b lang="de" class="g-${genderOf(y)}">${shown(y)}</b><span>${y.en}</span></span>${picOf(y.id)}</li>`)}</ul>${L.length > 20 && !all ? html`<button class="btn" data-all>Show all ${L.length}</button>` : ''}` : ''}`);
  draw(); on(box, 'click', '[data-all]', () => { all = true; draw(); });
  on(box, 'click', '[data-go]', () => { const c = near(), own = shuffle(L.filter(y => y.u <= reach())).concat(shuffle(L.filter(y => y.u > reach()))).slice(0, 7), ex = shuffle(e ? x : []).slice(0, 3), ot = sample(c.filter(y => y.art !== art && !/^[x0]/.test(code(y))), 12 - own.length - ex.length); start($('[data-q]', box), e ? `-${e.s}` : q.t, () => shuffle([...own, ...ex, ...ot]).map(artItem), 'genus-rule-' + id); });
}
/* ---- trainers ---- */
function start(q, title, make, quit) {
  const list = make(); if (!list.length) { put(q, html`<p class="lead">Nothing to train here yet. Learn a few words first.</p>`); return; }
  run(q, list, { title: title[0] === '-' ? `Nouns in ${title}` : title, quit, before: ex => ex.play && setTimeout(ex.play, 80),
    onItem: (ex, ok, g, i, first) => { ex.after?.(); if (!first) return; logDrill('articles', ok); if (ex.card && (!ok || has(ex.card))) grade(ex.card, ok ? 3 : 1); },
    onDone: r => { mark('gen'); mark('drill'); put(q, result(r, 'Another round', '#genus', 'Back to der, die, das')); $('[data-again]', q).onclick = () => start(q, title, make, quit); } });
}
function train(box, title, make, k) { put(box, html`${head(title, '', ['genus', 'der, die, das'])}<div data-q></div>`); if (k === 'hear') preload('r-genus'); start($('[data-q]', box), title, make, S.plan?.items?.some(i => i.href === 'genus-' + k) ? 'today' : 'genus'); }
// Weak nouns first, then an even mix of the three articles and of rule types
function even(L, n) { const o = [], by = ARTS.map(a => shuffle(L.filter(x => x.art === a))); for (let i = 0; o.length < n && by.some(b => b.length); i++) { const x = by[i % 3].pop(); if (x) o.push(x); } return shuffle(o); }
const countable = x => x.pl && x.pl[0] !== '-' && sg(x), weakM = x => x.art === 'der' && (/en$/.test(x.pl) && x.pl !== x.de && !/or$/.test(x.de) && /(e|t|r|h|f)$/.test(x.de) && x.pl === x.de + 'en' && PEOPLE.test(code(x)) || /e$/.test(x.de) && x.pl === x.de + 'n');
const things = () => near().filter(x => picOf(x.id) && !PEOPLE.test(code(x)) && !/^g:(time|weather|compass|money)$/.test(code(x)) && countable(x) && !weakM(x));
const cue = (c, i) => { // one listening item
  const T = things(), A = c[2].length > 1 ? T.filter(x => c[2].includes(G1[x.art])) : T.filter(x => G1[x.art] === c[2]), a = pick(A), W2 = c[2].length > 1 ? sample(T.filter(x => x.art === 'die' && x !== a), 2) : ARTS.filter(y => G1[y] !== c[2]).map(y => pick(T.filter(x => x.art === y)));
  if (!a || W2.some(x => !x)) return null; const tell = c[1].match(/\b(der|die|das|den|dem|einen|eine|keinen|keine|[Ee]r|[Ss]ie|[Ee]s|ihn|[Ww]elche[rs]?|[Dd]iese[rs]?|schöne[rs]?|neue[rs]?|große[rs]?)(?=\s(?:…|ist|gefällt)|[.\s]|$)/g) || [], h = tell.filter(y => !/^eine$/.test(y) || tell.length === 1).at(-1) || '';
  const t = c[1].includes('…') ? c[1].replace('…', a.de).replace(/([a-zäöüß])$/, '$1.') : `${shown(a)}: ${c[1]}`, s = c[1].includes('…') && h ? t.replace(new RegExp(`${h}(?= ${a.de})`), `**${h}**`) : t;
  return { t: 'p', cue: c[1], a, w: W2, x: a, play: () => play('r-genus', 'c' + i, { text: c[1].replace(/ ?…/, '') }), sol: s, e: `${c[2].length > 1 ? 'After *mit* and *von*, *dem* belongs to **der** and **das**, never to **die**.' : /von der|mit der/.test(c[1]) ? 'After *mit* and *von*, **die** changes to *der*. So this *der* belongs to a die-noun.' : `It has to be a **${ART[c[2]]}** noun: *${shown(a)}*.`}`, after: () => play(wordPack(a), a.id, { text: shown(a) }) };
};
const SENT = [ // [from station, sentence, der, die, das]
  [1, 'Wo ist §? – ___ ist hier.', 'Er', 'Sie', 'Es'], [1, 'Das ist ___ #.', 'ein', 'eine', 'ein'], [3, 'Ich sehe ___ #.', 'den', 'die', 'das'], [3, 'Siehst du § dort? – Nein, ich sehe ___ nicht.', 'ihn', 'sie', 'es'], [3, 'Hier gibt es ___ #.', 'einen', 'eine', 'ein'],
  [9, 'Wir sprechen von ___ #.', 'dem', 'der', 'dem'], [9, 'Was machst du mit ___ #?', 'dem', 'der', 'dem'], [14, 'Das ist ein schön___ #.', 'er', 'e', 'es'], [14, 'Ich habe ein groß___ # gesehen.', 'en', 'e', 'es'], [20, 'Das ist §, ___ ich gestern gesehen habe.', 'den', 'die', 'das']
];
const MAKE = {
  mix: () => { const c = near(), w = sample(weakOnes(), 6), L = c.filter(x => code(x)[0] !== '0' && !w.includes(x)); return shuffle([...w, ...even(L, 20 - w.length)]).map(artItem); },
  weak: () => shuffle(weakOnes()).slice(0, 20).map(artItem), exc: () => { const c = N.filter(x => code(x)[0] === 'x'), a = c.filter(x => x.u <= reach()); return shuffle([...sample(a, 14), ...sample(c.filter(x => !a.includes(x)), Math.max(2, 16 - a.length))]).map(artItem); },
  hear: () => { const n = current(), top = n < 4 ? 2 : n < 14 ? 3 : 4, K = D.cues.map((c, i) => [c, i]).filter(([c]) => c[0] <= top && (n >= 9 || !/von de|mit de/.test(c[1]))), S1 = K.filter(([c]) => c[0] < 3), S2 = K.filter(([c]) => c[0] > 2); return [...sample(S1, S2.length ? 6 : 12), ...sample(S2, 8)].map(([c, i]) => cue(c, i)).filter(Boolean); },
  sent: () => { const n = Math.max(3, current()), P = SENT.filter(s => s[0] <= n), T = even(things(), 14); return T.map(x => { const [, q, ...o] = pick(P), g = ARTS.indexOf(x.art), a = o[g], bare = q.replace('#', x.de).replace('§', shown(x)), all = [...new Set([...o, ...(o.length > new Set(o).size ? ['den', 'das'].slice(0, /^de/.test(o[0]) ? 1 : 0) : [])])]; return { t: 'm', q: bare, a, w: all.filter(y => y !== a), keep: all, pic: x.id, sub: x.en, x, card: 'a:' + x.id, sol: bare.replace('___', `**${a}**`), e: `*${shown(x)}*. ${why(x)?.t || ''}`, after: () => play(wordPack(x), x.id, { text: shown(x) }) }; }); }
};
/* ---- memory pictures ---- */
const BG = {
  m: '<path d="M0 46q20-16 40 0t40 0 40 0 40 0 40 0 40 0V200H0z" opacity=".16"/><path d="M0 72q25-14 50 0t50 0 50 0 50 0 50 0V200H0z" opacity=".16"/><g opacity=".4"><circle cx="38" cy="112" r="5"/><circle cx="50" cy="92" r="3"/><circle cx="196" cy="124" r="6"/><circle cx="206" cy="102" r="3.5"/><circle cx="188" cy="90" r="2.5"/></g>',
  f: '<path d="M0 200V120C14 104 8 74 26 48c4 26 22 34 26 56 10-22 2-52 28-86 4 38 30 48 34 82 12-20 14-40 24-52 6 22 24 34 28 58 10-16 8-34 20-50 6 24 28 40 54 44v100z" opacity=".14"/><path d="M0 200v-40c12-10 14-26 22-38 6 16 22 20 26 36 10-14 12-30 26-46 6 22 26 26 32 44 10-10 14-22 24-32 6 16 20 20 26 34 10-10 14-20 22-28 8 18 30 24 62 30v40z" opacity=".2"/>',
  n: '<path d="M0 200v-34c20-18 34 6 50-8s28-12 44 2 30-14 48-2 30 14 46-2 32 0 52 6v38z" opacity=".22"/><g opacity=".3"><path d="M16 170C6 120 30 90 14 40c22 40 8 80 14 130z"/><path d="M20 120c-22-4-24-20-18-28 16 4 22 14 18 28zM22 90c20-4 26-18 22-28-18 2-26 12-22 28zM18 66C2 62-2 48 4 40c12 4 18 14 14 26z"/><path d="M222 172c12-48-12-84 2-128-22 38-10 82-14 128z"/><path d="M220 126c22-4 24-20 18-28-16 4-22 14-18 28zM216 96c-20-4-26-18-22-28 18 2 26 12 22 28zM222 70c16-4 18-18 14-26-12 4-18 14-14 26z"/></g>'
};
const DECO = { m: ['tropical-fish', 'spiral-shell'], f: ['fire', 'fire'], n: ['herb', 'potted-plant'] };
export const scene = (x, big) => { const g = G1[x.art]; return html`<figure class="scene g-${g} ${big ? 'lg' : ''}"><div class="sc"><svg viewBox="0 0 240 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${raw(BG[g])}</svg>${picOf(x.id) || html`<span class="scw" lang="de">${x.de}</span>`}<span class="d1">${pic(DECO[g][0])}</span><span class="d2">${pic(DECO[g][1])}</span></div><figcaption><b lang="de"><span class="art">${x.art}</span>${x.de}</b><span>${x.en}</span></figcaption></figure>`; };
function pictures(box) {
  const c = N.filter(x => /^[0x]/.test(code(x)) && x.u <= reach() && sg(x)), fresh = c.filter(x => !has('a:' + x.id)), L = even(fresh.filter(x => picOf(x.id)).length > 7 ? fresh.filter(x => picOf(x.id)) : fresh.length > 7 ? fresh : c, 8); let i = 0;
  const quit = S.plan?.items?.some(j => j.href === 'genus-pics') ? 'today' : 'genus'; onLeave(() => removeEventListener('keydown', key));
  document.body.classList.add('focus', 'narrow');
  const show = () => { const x = L[i]; put(box, html`<div class="stage"><div class="top"><button class="btn plain sq" type="button" data-quit aria-label="Stop">${icon('cross')}</button><span class="bar"><i style="width:${i / L.length * 50}%"></i></span><span class="num small mute">${i + 1} of ${L.length}</span></div><h1 class="fh">Look at the picture for three seconds, then say the word aloud</h1>${scene(x, 1)}<p class="trick">${inline(trick(x))}</p><div class="row act"><button class="btn pri" type="button" data-n>${i + 1 < L.length ? 'Next picture' : 'Test me'}</button></div></div>`); $('[data-n]', box).focus({ preventScroll: true }); play(wordPack(x), x.id, { text: shown(x) }); };
  const next = () => { if (++i < L.length) return show(); removeEventListener('keydown', key); put(box, html`<div data-q></div>`); quiz(); };
  const quiz = () => run($('[data-q]', box), shuffle(L).map(artItem), { title: 'And now without the picture', quit, onItem: (ex, ok, g, j, first) => { ex.after(); if (first) { logDrill('articles', ok); grade(ex.card, ok ? 3 : 1); } }, onDone: r => { mark('gen'); mark('drill'); const q = $('[data-q]', box); put(q, html`<p class="score">${r.right} of ${r.total}</p><p class="lead">${r.right === r.total ? 'Every picture stuck.' : 'Good start.'} All eight come back in your reviews, so they stay.</p><div class="row"><button class="btn pri" data-again>Eight more</button><a class="btn" href="#${quit}">${quit === 'today' ? 'Back to Today' : 'Back to der, die, das'}</a></div>`); $('[data-again]', q).onclick = () => go('genus-pics'); } });
  function key(e) { if (e.key === ' ' && !e.target.matches('button,a')) { e.preventDefault(); next(); } }
  on(box, 'click', '[data-n]', next); on(box, 'click', '[data-quit]', () => go(quit)); addEventListener('keydown', key); show();
}
/* ---- sixty seconds ---- */
function speed(box) {
  let t, end, n = 0, ok = 0, cur, lock = false, miss = [], live = false; const L = () => { const c = near().filter(sg); return shuffle([...even(c.filter(x => code(x)[0] !== '0'), 60), ...even(c.filter(x => code(x)[0] === '0'), 20)]); }; let q = [];
  const stop = () => { live = false; clearInterval(t); removeEventListener('keydown', key); document.body.classList.remove('focus', 'narrow'); }; onLeave(stop);
  const intro = () => put(box, html`${head('Sixty seconds', '', ['genus', 'der, die, das'])}<p class="lead">Name the article of as many nouns as you can. On a keyboard, press 1 for der, 2 for die, 3 for das.</p>${S.gx?.best ? html`<p>Your best: <b class="num">${S.gx.best}</b></p>` : ''}<div class="row"><button class="btn pri xl" data-s>Start</button></div>`);
  const ask = () => { cur = q.pop() || (q = L()).pop(); lock = false; const w = $('[data-w]', box); w.className = 'spw'; w.textContent = cur.de; box.querySelectorAll('[data-a]').forEach(b => b.className = 'btn'); };
  const begin = () => {
    n = ok = 0; miss = []; q = L(); live = true; document.body.classList.add('focus', 'narrow');
    put(box, html`<div class="stage"><div class="top"><button class="btn plain sq" type="button" data-quit aria-label="Stop">${icon('cross')}</button><span class="bar"><i data-bar style="width:100%"></i></span><span class="num small mute" data-t role="timer">60 s</span></div><h1 class="sr">Sixty seconds</h1><p class="spn num"><b data-ok>0</b> right</p><p class="spw" lang="de" data-w></p><div class="opts three spb" lang="de">${ARTS.map(a => html`<button class="btn" type="button" data-a="${a}">${a}</button>`)}</div></div>`);
    ask(); end = Date.now() + 6e4; addEventListener('keydown', key); t = setInterval(() => { const l = end - Date.now(); if (!box.isConnected) return stop(); if (l <= 0) return finish(); $('[data-bar]', box).style.width = l / 600 + '%'; $('[data-t]', box).textContent = Math.ceil(l / 1000) + ' s'; }, 200);
  };
  const say = a => { if (lock || !live) return; lock = true; n++; const x = cur, good = a === x.art; logDrill('articles', good); if (good) { ok++; $('[data-ok]', box).textContent = ok; } else { miss.push(x); grade('a:' + x.id, 1); } const w = $('[data-w]', box); w.className = `spw g-${G1[x.art]} ${good ? '' : 'bad'}`; w.textContent = shown(x); $(`[data-a="${a}"]`, box).classList.add(good ? 'okb' : 'nob'); setTimeout(() => live && ask(), good ? 260 : 1100); };
  function key(e) { if (/^[123]$/.test(e.key)) say(ARTS[e.key - 1]); }
  const finish = () => {
    stop(); mark('gen'); mark('drill'); const old = S.gx?.best || 0, rec = ok > old; S.gx = { ...S.gx, best: Math.max(old, ok) }; save();
    put(box, html`${head('Time’s up', '', ['genus', 'der, die, das'])}<p class="score">${ok} right</p><p class="lead">${rec && old ? `A new best. Before it was ${old}.` : `Out of ${n}.`}${miss.length ? ' The ones you missed come back in your reviews.' : ''}</p><div class="row"><button class="btn pri" data-s>Again</button><a class="btn" href="#genus">Back to der, die, das</a></div>${miss.length ? html`<h2>Look at these again</h2><ul class="list">${[...new Set(miss)].map(x => html`<li class="wrow">${spk(wordPack(x), x.id, shown(x))}<span class="grow"><b lang="de" class="g-${genderOf(x)}">${shown(x)}</b><span>${inline(why(x)?.t || x.en)}</span></span></li>`)}</ul>` : ''}`);
  };
  on(box, 'click', '[data-s]', begin); on(box, 'click', '[data-a]', b => say(b.dataset.a)); on(box, 'click', '[data-quit]', () => { stop(); go('genus'); }); intro();
}
