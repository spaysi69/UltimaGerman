import { $, html, put, head, icon, badge, levelOf, LV, genderOf, md, inline, on, shuffle, U } from './ui.js';
import { S, save } from './store.js';
import { load, vocab, shown, pluralOf } from './data.js';
import { spk, player, wordPack } from './audio.js';
import { run, result } from './exercise.js';
import { PARTS, setPart, isDone, partsDone, current, unitWords, replan } from './course.js';
import { has, known } from './srs.js';
import { words as tap } from './gloss.js';
import { editor } from './write.js';
import { talkBox } from './speak.js';
import { go } from './main.js';
export const lessonPack = n => ['l-' + (((n - 1) / 6 | 0) + 1), 'l' + n];
export async function topicsOf(n) { const G = await load('grammar'), t = G.filter(x => x.unit === n); return t.length ? t : G.filter(x => x.unit < n).sort((a, b) => (S.gr[a.id]?.best || 0) - (S.gr[b.id]?.best || 0) || b.unit - a.unit).slice(0, 2); }
export async function render(box, name, [num, part]) {
  const n = Math.min(42, Math.max(1, +num || current())), l = (await load('lessons'))[n - 1], st = S.st[n] || {}, lv = l.level;
  if (!part) {
    const T = await topicsOf(n), uw = await unitWords(n), D = { talk: 'Listen, read along, answer questions', words: `${uw.all} words, ${uw.seen} started`, grammar: T.map(t => t.title).join(' · '), write: 'A short text with correction', speak: 'One to two minutes, recorded' }, nx = PARTS.find(([k]) => !st[k]);
    put(box, html`<header class="sign ${LV[lv]}"><p><a href="#map">Course map</a> · ${l.own ? 'B2 programme' : `DaF kompakt neu, Lektion ${n}`}</p><h1 lang="de">${l.title}</h1><div class="row end" style="margin:0"><span>${isDone(n) ? 'Done' : `${partsDone(n)} of 5 parts done`}</span><span style="display:flex;gap:4px">${n > 1 ? html`<a class="btn plain" href="#station-${n - 1}">${icon('back')}Station ${n - 1}</a>` : ''}${n < 42 ? html`<a class="btn plain" href="#station-${n + 1}">Station ${n + 1}${icon('next')}</a>` : ''}</span></div></header>
    <h2 style="margin-top:0">After this station you can</h2><ul>${l.goal.map(g => html`<li>${inline(g)}</li>`)}</ul>
    <ol class="board ${LV[lv]}">${PARTS.map(([k, t]) => html`<li class="${st[k] ? 'ok' : ''}"><a href="#station-${n}-${k}" style="grid-template-columns:28px minmax(0,1fr) 24px">${st[k] ? html`<span class="done-i">${icon('check')}<span class="sr">Done</span></span>` : icon({ talk: 'input', words: 'words', grammar: 'grammar', write: 'write', speak: 'speak' }[k])}<span><b>${t}</b><span class="d">${D[k]}</span></span>${icon('next')}</a></li>`)}</ol>
    ${l.note ? html`<div class="note md"><p><b>Good to know</b></p>${md(l.note)}</div>` : ''}
    <div class="row">${nx ? html`<a class="btn pri" href="#station-${n}-${nx[0]}">${partsDone(n) ? 'Continue' : 'Start'}: ${nx[1].toLowerCase()}</a>` : ''}${!isDone(n) ? html`<button class="btn plain" data-skip-st>Skip this station</button>` : n >= S.set.start && st.skip ? html`<button class="btn plain" data-unskip>Undo skipping</button>` : ''}</div>`);
    const a = $('[data-skip-st]', box), b = $('[data-unskip]', box);
    if (a) a.onclick = () => { (S.st[n] ??= {}).skip = 1; replan(); save(); go(n < 42 ? `station-${n + 1}` : 'today'); }; if (b) b.onclick = () => { S.st[n].skip = 0; replan(); save(); go(`station-${n}`); render(box, name, [num]); };
    return;
  }
  const back = [`station-${n}`, `Station ${n}`], PN = Object.fromEntries(PARTS), i = PARTS.findIndex(p => p[0] === part), nxt = PARTS[i + 1], foot = html`<div class="row"><a class="btn" href="#station-${n}${nxt ? '-' + nxt[0] : ''}">${nxt ? 'Next: ' + nxt[1].toLowerCase() : 'Back to the station'}</a></div>`;
  if (part === 'talk') {
    const [p, id] = lessonPack(n);
    put(box, html`${head('Dialogue', 'Listen once without the text. Then open it, listen again, and tap any word you don’t know.', back)}<div data-pl></div><div class="row"><button class="btn" data-tx aria-expanded="false">Show the text</button><a class="btn quiet" href="#speak-shadow-${n}">Shadow this dialogue</a></div><ol class="lines" data-ls hidden lang="de">${l.talk.map(([w, , t], j) => html`<li><button class="spk" type="button" data-line="${j}" aria-label="Play this line" style="border-color:transparent">${icon('play')}</button><span><span class="who">${w}</span>${tap(t)}</span></li>`)}</ol><h2>Did you understand it?</h2><div data-q><button class="btn pri" data-qs>Answer four questions</button></div>`);
    const ls = $('[data-ls]', box), pl = player($('[data-pl]', box), { pack: p, id, lines: l.talk.map(x => x[2]), listEl: ls });
    $('[data-tx]', box).onclick = e => { ls.hidden = !ls.hidden; e.target.textContent = ls.hidden ? 'Show the text' : 'Hide the text'; e.target.setAttribute('aria-expanded', !ls.hidden); };
    on(ls, 'click', '[data-line]', b => pl.line(+b.dataset.line));
    const q = $('[data-q]', box), start = () => run(q, l.q.map(([t, r, ...w]) => ({ t: 'm', q: t, a: r, w })), { retry: false, onDone: r => { setPart(n, 'talk'); put(q, html`<p class="big num">${r.right} / ${r.total}</p><p class="lead">${r.right === r.total ? 'You understood everything.' : 'Listen again with the text and find the lines you missed.'}</p>${foot}`); } });
    $('[data-qs]', box).onclick = start;
  } else if (part === 'words') {
    const w = (await vocab()).unit[n], s = await unitWords(n);
    put(box, html`${head('Words', `${s.all} words. ${s.seen === s.all ? 'You’ve started all of them.' : `${s.all - s.seen} still to learn.`}`, back)}<div class="row">${s.seen < s.all ? html`<a class="btn pri" href="#words-unit-${n}">Learn the next ${Math.min(12, s.all - s.seen)}</a>` : ''}<a class="btn" href="#words-sort-${n}">Mark words I know</a></div>
    <ul class="list">${w.map(x => html`<li style="display:flex;gap:12px;align-items:center;padding:8px 0">${spk(wordPack(x), x.id, shown(x))}<span class="grow"><b lang="de" class="g-${genderOf(x)}">${shown(x)}</b><span>${x.en}</span></span><span class="small mute hide-s" lang="de">${pluralOf(x) || (x.f ? `${x.f[3]} ${x.f[2]}` : '')}</span>${known('r:' + x.id) ? html`<span class="done-i">${icon('check')}<span class="sr">known</span></span>` : has('r:' + x.id) ? html`<span class="tag">learning</span>` : ''}</li>`)}</ul>${foot}`);
    if (s.seen === s.all) setPart(n, 'words');
  } else if (part === 'grammar') {
    const T = await topicsOf(n), G = await load('grammar'); if (T.every(t => (S.gr[t.id]?.best || 0) >= .7)) setPart(n, 'grammar');
    put(box, html`${head('Grammar', 'Read the explanation, then reach 70 % in the exercises of every topic.', back)}<ul class="list">${T.map(t => { const g = S.gr[t.id]; return html`<li><a href="#topic-${t.id}"><span class="grow"><b>${t.title}</b><span>${inline(t.sum)}</span></span>${g ? html`<span class="num">${Math.round(g.best * 100)} %</span>` : html`<span class="tag">new</span>`}${icon('next')}</a></li>`; })}</ul>${foot}`);
  } else if (part === 'write') {
    put(box, html`${head('Writing', '', back)}<div data-w></div>${foot}`);
    editor($('[data-w]', box), { id: `st-${n}`, level: lv, title: `Station ${n}: ${l.title}`, prompt: l.write, words: { A1: 30, A2: 50, B1: 80, B2: 120 }[lv], onDone: () => setPart(n, 'write') });
  } else if (part === 'speak') {
    put(box, html`${head('Speaking', '', back)}<div data-w></div>${foot}`);
    talkBox($('[data-w]', box), { id: `st-${n}`, level: lv, prompt: l.speak, seconds: { A1: 60, A2: 60, B1: 90, B2: 120 }[lv], onDone: () => setPart(n, 'speak') });
  } else go(`station-${n}`);
}
