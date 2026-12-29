import { $, html, raw, put, head, icon, badge, levelOf, LV, genderOf, md, inline, on, shuffle, U } from './ui.js';
import { S, save } from './store.js';
import { load, vocab, shown, pluralOf } from './data.js';
import { spk, player, wordPack } from './audio.js';
import { run, result } from './exercise.js';
import { PARTS, setPart, isDone, partsDone, current, unitWords, replan } from './course.js';
import { has, known } from './srs.js';
import { words as tap } from './gloss.js';
import { editor } from './write.js';
import { talkBox } from './speak.js';
import { hero, loadPics, picOf } from './pics.js';
import { HERE } from './ride.js';
import { lektion } from './today.js';
import { go } from './main.js';
import { lesson, tutor, steps, tpack } from './tutor.js';
export const lessonPack = n => ['l-' + (((n - 1) / 6 | 0) + 1), 'l' + n];
export async function topicsOf(n) { const G = await load('grammar'), t = G.filter(x => x.unit === n); return t.length ? t : G.filter(x => x.unit < n).sort((a, b) => (S.gr[a.id]?.best || 0) - (S.gr[b.id]?.best || 0) || b.unit - a.unit).slice(0, 2); }
const lines = (L, attr) => html`<ol class="lines" ${attr} lang="de">${L.map(([w, , t], j) => html`<li><button class="spk" type="button" data-line="${j}" aria-label="Play this line">${icon('play')}</button><span><span class="who">${w}</span>${tap(t)}</span></li>`)}</ol>`;
const paper = B => { let o = '', ul = 0; for (const l of B) { const li = l.startsWith('- '); if (li !== !!ul) { o += li ? '<ul>' : '</ul>'; ul = li; } o += li ? `<li>${tap(l.slice(2))}</li>` : `<p>${tap(l)}</p>`; } return html`<article class="paper txt" lang="de">${raw(o + (ul ? '</ul>' : ''))}</article>`; };
export async function render(box, name, [num, part, step]) {
  const n = Math.min(42, Math.max(1, +num || current())), l = (await load('lessons'))[n - 1], st = S.st[n] || {}, lv = l.level;
  if (!part) {
    const T = await topicsOf(n), R = await load('real'), uw = await unitWords(n), tl = await tutor(n), D = { talk: 'Listen, read along, answer questions', lesson: `${tl.t}. ${steps(tl).length} steps, about ${tl.min} minutes`, words: uw.seen ? `${uw.seen} of ${uw.all} core words started` : `${uw.all} core words${uw.more ? `, ${uw.more} extra` : ''}`, grammar: T.map(t => t.title).join(', '), real: (R[n] || []).map(x => x.t).join(', '), write: 'A short text with correction', speak: 'One to two minutes, recorded' }, nx = PARTS.find(([k]) => !st[k]);
    put(box, html`<div class="${LV[lv]}">${await hero(n, html`<span lang="de">${l.title}</span>`, lektion(l))}
    <div class="home"><div><h2 style="margin:0">${isDone(n) ? partsDone(n) ? 'This station is done' : 'You started after this station' : partsDone(n) ? `${partsDone(n)} of ${PARTS.length} parts done` : 'Seven parts, in this order'}</h2>
    <div class="row">${nx ? html`<a class="btn ${isDone(n) ? '' : 'pri'} xl" href="#station-${n}-${nx[0]}">${partsDone(n) ? 'Continue' : isDone(n) ? 'Do it anyway' : 'Start'}</a>` : ''}</div>
    <ol class="ride">${PARTS.map(([k, t]) => html`<li class="${st[k] ? 'ok' : nx?.[0] === k ? 'next' : ''}"><a href="#station-${n}-${k}"><span class="dot">${st[k] ? icon('check') : nx?.[0] === k ? HERE : ''}</span><span><b>${t}</b><span class="d">${D[k]}</span></span><span class="t">${st[k] ? html`<span class="sr">done</span>` : ''}</span></a></li>`)}</ol></div>
    <aside class="aside"><section class="note"><h2 style="font-size:20px;margin:0 0 8px">After this you can</h2><ul style="padding-left:20px">${l.goal.map(g => html`<li>${inline(g)}</li>`)}</ul></section>${l.book ? html`<section class="note"><h2 style="font-size:20px;margin:0 0 8px">In your book</h2><ol class="abc" lang="de">${l.book.map(b => html`<li>${b}</li>`)}</ol></section>` : ''}${l.note ? html`<section class="note md"><h2 style="font-size:20px;margin:0 0 8px">Good to know</h2>${md(l.note)}</section>` : ''}</aside></div>
    <div class="row end" style="margin-top:36px">${n > 1 ? html`<a class="btn quiet" href="#station-${n - 1}">${icon('back')}Station ${n - 1}</a>` : html`<span></span>`}<span>${!isDone(n) ? html`<button class="btn plain" data-skip-st>Skip this station</button>` : n >= S.set.start && st.skip ? html`<button class="btn plain" data-unskip>Undo skipping</button>` : ''}</span>${n < 42 ? html`<a class="btn quiet" href="#station-${n + 1}">Station ${n + 1}${icon('next')}</a>` : ''}</div></div>`);
    const a = $('[data-skip-st]', box), b = $('[data-unskip]', box);
    if (a) a.onclick = () => { (S.st[n] ??= {}).skip = 1; replan(); save(); go(n < 42 ? `station-${n + 1}` : 'today'); }; if (b) b.onclick = () => { S.st[n].skip = 0; replan(); save(); go(`station-${n}`); render(box, name, [num]); };
    return;
  }
  const back = [`station-${n}`, `Station ${n}`], PN = Object.fromEntries(PARTS), i = PARTS.findIndex(p => p[0] === part), nxt = PARTS[i + 1], foot = html`<div class="row"><a class="btn" href="#station-${n}${nxt ? '-' + nxt[0] : ''}">${nxt ? 'Next: ' + nxt[1].toLowerCase() : 'Back to the station'}</a></div>`;
  if (part === 'lesson') return lesson(box, l, step);
  if (part === 'talk') {
    const [p, id] = lessonPack(n);
    put(box, html`${head('Dialogue', 'Listen once without the text. Then open it, listen again, and tap any word you don’t know.', back)}<div data-pl></div><div class="row"><button class="btn" data-tx aria-expanded="false">Show the text</button><a class="btn quiet" href="#speak-shadow-${n}">Repeat it aloud</a></div>${lines(l.talk, raw('data-ls hidden'))}<h2>Did you understand it?</h2><div data-q><button class="btn pri" data-qs>Answer four questions</button></div>`);
    const ls = $('[data-ls]', box), pl = player($('[data-pl]', box), { pack: p, id, lines: l.talk.map(x => x[2]), listEl: ls });
    $('[data-tx]', box).onclick = e => { ls.hidden = !ls.hidden; e.target.textContent = ls.hidden ? 'Show the text' : 'Hide the text'; e.target.setAttribute('aria-expanded', !ls.hidden); };
    on(ls, 'click', '[data-line]', b => pl.line(+b.dataset.line));
    const q = $('[data-q]', box), start = () => run(q, l.q.map(([t, r, ...w]) => ({ t: 'm', q: t, a: r, w })), { title: 'Did you understand it?', quit: `station-${n}-talk`, retry: false, onDone: r => { setPart(n, 'talk'); put(q, html`<p class="score">${r.right} of ${r.total}</p><p class="lead">${r.right === r.total ? 'You understood everything.' : 'Listen again with the text and find the lines you missed.'}</p>${foot}`); } });
    $('[data-qs]', box).onclick = start;
  } else if (part === 'words') {
    await loadPics(); const w = (await vocab()).unit[n], s = await unitWords(n), li = x => html`<li class="wrow">${spk(wordPack(x), x.id, shown(x))}<span class="grow"><b lang="de" class="g-${genderOf(x)}">${shown(x)}</b><span>${x.en}</span></span>${picOf(x.id)}<span class="small mute hide-s" lang="de">${pluralOf(x) || (x.f ? `${x.f[3]} ${x.f[2]}` : '')}</span>${known('r:' + x.id) ? html`<span class="done-i">${icon('check')}<span class="sr">known</span></span>` : has('r:' + x.id) ? html`<span class="tag">learning</span>` : ''}</li>`;
    put(box, html`${head('Words', s.seen === s.all ? `You’ve started all ${s.all} core words.${s.rest ? ` ${s.rest} extra words are left if you want more.` : ''}` : s.seen ? `${s.all - s.seen} of ${s.all} core words still to learn.` : `${s.all} core words to learn first.${s.more ? ` The ${s.more} extra words can wait.` : ''}`, back)}<div class="row">${s.seen < s.all ? html`<a class="btn pri" href="#words-unit-${n}">Learn the next ${Math.min(12, s.all - s.seen)}</a>` : s.rest ? html`<a class="btn" href="#words-unit-${n}">Learn ${Math.min(12, s.rest)} extra words</a>` : ''}<a class="btn" href="#words-sort-${n}">Mark words I know</a></div>
    <ul class="list">${w.filter(x => !x.m).map(li)}</ul>${s.more ? html`<h2>Extra words</h2><p class="mute">Less common words. Good to recognise, not needed first.</p><ul class="list">${w.filter(x => x.m).map(li)}</ul>` : ''}${foot}`);
    if (s.seen === s.all) setPart(n, 'words');
  } else if (part === 'grammar') {
    const T = await topicsOf(n), G = await load('grammar'); if (T.every(t => (S.gr[t.id]?.best || 0) >= .7)) setPart(n, 'grammar');
    put(box, html`${head('Grammar', 'Read the explanation, then reach 70 % in the exercises of every topic.', back)}<ul class="list">${T.map(t => { const g = S.gr[t.id]; return html`<li><a href="#topic-${t.id}"><span class="grow"><b>${t.title}</b><span>${inline(t.sum)}</span></span>${g ? html`<span class="num">${Math.round(g.best * 100)} %</span>` : html`<span class="tag">new</span>`}${icon('next')}</a></li>`; })}</ul>${foot}`);
  } else if (part === 'real') {
    const R = (await load('real'))[n], ok = i => (S.st[n]?.rl || 0) >> i & 1, ask = i => html`<button class="btn ${ok(i) ? '' : 'pri'}" data-qs="${i}">${ok(i) ? 'Answer the questions again' : 'Answer three questions'}</button>`, sub = R.some(x => x.k === 'talk') ? 'Situations and texts you will meet outside the classroom. Answer the questions under each one.' : 'A text of the kind you will meet at work, in the news and in the exam.';
    put(box, html`${head('Real life', sub, back)}${R.map((x, i) => html`<section class="real"><h2 lang="de">${x.t}</h2>${x.k === 'talk' ? html`<p class="mute">Listen first, then open the text.</p><div data-pl="${i}"></div><div class="row"><button class="btn" data-tx="${i}" aria-expanded="false">Show the text</button><a class="btn quiet" href="#speak-shadow-${n}-${i}">Repeat it aloud</a></div>${lines(x.body, html`data-ls="${i}" hidden`)}` : html`<p class="mute">${x.kind}</p>${paper(x.body)}`}<div data-q="${i}">${ask(i)}</div></section>`)}${foot}`);
    R.forEach((x, i) => { if (x.k !== 'talk') return; const ls = $(`[data-ls="${i}"]`, box), pl = player($(`[data-pl="${i}"]`, box), { pack: lessonPack(n)[0], id: `r${n}-${i}`, lines: x.body.map(y => y[2]), listEl: ls }); on(ls, 'click', '[data-line]', b => pl.line(+b.dataset.line)); });
    on(box, 'click', '[data-tx]', b => { const ls = $(`[data-ls="${b.dataset.tx}"]`, box); ls.hidden = !ls.hidden; b.textContent = ls.hidden ? 'Show the text' : 'Hide the text'; b.setAttribute('aria-expanded', !ls.hidden); });
    let live;
    on(box, 'click', '[data-qs]', b => { const i = +b.dataset.qs, q = $(`[data-q="${i}"]`, box);
      if (live) { live.run.stop(); put(live.q, ask(live.i)); }
      live = { i, q }; live.run = run(q, R[i].q.map(([t, r, ...w]) => ({ t: 'm', q: t, a: r, w })), { retry: false, onDone: r => {
        live = null;
        const a = S.st[n] ??= {}; a.rl = (a.rl || 0) | 1 << i; save(); if (R.every((_, j) => ok(j))) setPart(n, 'real');
        const j = R.findIndex((_, j) => !ok(j)); put(q, html`<p class="score">${r.right} of ${r.total}</p><p class="lead">${r.right === r.total ? 'You understood everything.' : 'Look at the text again and find the lines you missed.'}</p>${j < 0 ? foot : ''}`); } }); });
  } else if (part === 'write') {
    put(box, html`${head('Writing', '', back)}<div data-w></div>${foot}`);
    editor($('[data-w]', box), { id: `st-${n}`, level: lv, title: `Station ${n}: ${l.title}`, prompt: l.write, model: (await tutor(n)).write.m, notes: (await tutor(n)).write.n, words: { A1: 30, A2: 50, B1: 80, B2: 120 }[lv], onDone: () => setPart(n, 'write') });
  } else if (part === 'speak') {
    put(box, html`${head('Speaking', '', back)}<div data-w></div>${foot}`);
    talkBox($('[data-w]', box), { id: `st-${n}`, level: lv, prompt: l.speak, model: (await tutor(n)).speak.m, notes: (await tutor(n)).speak.n, clip: [tpack(n), 's'], seconds: { A1: 60, A2: 60, B1: 90, B2: 120 }[lv], onDone: () => setPart(n, 'speak') });
  } else go(`station-${n}`);
}
