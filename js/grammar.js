// Grammar lessons: examples first, then the rule, the steps, the traps and the exam use. Exercises go from one topic to a mix.
import { askBox } from './tutor.js';
import { $, html, put, head, icon, badge, LV, md, inline, shuffle, plural, levelOf } from './ui.js';
import { S, save } from './store.js';
import { load } from './data.js';
import { run, result } from './exercise.js';
import { grade, has } from './srs.js';
import { spk, preload } from './audio.js';
import { mark, setPart, current } from './course.js';
const NAME = { A1: 'Foundations', A2: 'Building sentences', B1: 'Exam grammar B1', B2: 'Exam grammar B2' };
const best = t => S.gr[t.id]?.best || 0, done = t => best(t) >= .7;
const item = (t, x, j, from) => ({ ...x, j, id: t.id, card: `g:${t.id}:${j}`, e: from ? `${x.e ? x.e + ' ' : ''}From the lesson “${t.title}”.` : x.e });
const onItem = (ex, ok, g, k, first) => { if (first && (!ok || has(ex.card))) grade(ex.card, ok ? 3 : 1); };
export async function render(box, name, a) {
  const G = await load('grammar');
  if (name === 'topic') return topic(box, G, a.join('-'));
  if (a[0] === 'mix') return mix(box, G, a.slice(1).join('-'));
  const lv = levelOf(current()), seen = G.filter(t => S.gr[t.id]), row = t => html`<li data-t="${(t.title + ' ' + t.sum).toLowerCase()}"><a href="#topic-${t.id}"><span class="grow"><b>${t.title}</b><span>${inline(t.sum)}</span></span>${S.gr[t.id] ? html`<span class="num ${done(t) ? 'done-i' : ''}">${Math.round(best(t) * 100)} %</span>` : ''}${icon('next')}</a></li>`;
  put(box, html`${head('Grammar', `${G.length} topics cover everything the exams expect from A1 to B2. Each one has examples to listen to, the rule, the steps and exercises.`)}
  <div class="row"><a class="btn pri" href="#grammar-mix">${seen.length > 1 ? 'Mixed practice' : 'Try mixed practice'}</a><a class="btn" href="#genus">der, die, das</a></div>
  <label class="f" style="margin:22px 0 0">Find a topic<input type="search" data-f autocomplete="off" placeholder="wegen, passive, word order"></label>
  <div data-l>${['A1', 'A2', 'B1', 'B2'].map(l => { const T = G.filter(t => t.level === l), n = T.filter(done).length; return html`<details class="lsec ${LV[l]}" ${l === lv ? 'open' : ''}><summary class="linehead">${badge(l)}<h2>${NAME[l]}</h2><span class="num small mute">${n ? `${n} of ${T.length}` : plural(T.length, 'topic')}</span>${icon('next')}</summary><ul class="list">${T.map(row)}</ul></details>`; })}</div><p class="mute" data-none hidden>No topic matches. Try one word, in English or German.</p>`);
  const D = [...box.querySelectorAll('details')], was = D.map(d => d.open); $('[data-f]', box).oninput = e => {
    const q = e.target.value.trim().toLowerCase(); let any = false;
    D.forEach((d, i) => { let n = 0; for (const li of d.querySelectorAll('li')) { const t = G.find(x => 'topic-' + x.id === li.firstElementChild.hash.slice(1)), hit = !q || li.dataset.t.includes(q) || (q.length > 2 && (t.body + t.how.join(' ')).toLowerCase().includes(q)); li.hidden = !hit; n += hit; } d.hidden = !n; d.open = q ? n > 0 : was[i]; any ||= n > 0; }); $('[data-none]', box).hidden = any;
  };
}
const pack = t => 'e-' + String(t.unit).padStart(2, '0');
async function topic(box, G, id) {
  const t = G.find(x => x.id === id) || G[0], T = G.filter(x => x.unit === t.unit), rel = (t.rel || []).map(i => G.find(x => x.id === i)).filter(Boolean), gen = /^(artikel|genus\d)$/.test(t.id);
  put(box, html`${head(t.title, '', ['grammar', 'Grammar'])}<p class="lead">${inline(t.sum)}</p>
  <h2 class="sr">Examples</h2><ul class="list egs">${t.eg.map(([d, e], i) => html`<li class="wrow">${spk(pack(t), `${t.id}:${i}`, d)}<span class="grow"><b lang="de">${d}</b><span>${e}</span></span></li>`)}</ul>
  <h2>The rule</h2><div class="md txt rule">${md(t.body)}</div>
  ${t.how.length ? html`<h2>Step by step</h2><ol class="how">${t.how.map(h => html`<li><p>${inline(h)}</p></li>`)}</ol>` : ''}
  ${t.more ? html`<h2>In detail</h2><div class="md txt">${md(t.more.replace(/^\*\*(\S.*?[.?!:])\*\*(?!\*) ?/gm, (_, a) => `### ${a.replace(/[.:]$/, '')}\n`).replace(/^\*\*([^*\n]+)\*\*$/gm, '### $1'))}</div>` : ''}
  ${gen ? html`<div class="note"><p><b>Train it.</b> The article course has every rule with its hit rate, listening exercises, memory pictures and a finder for any noun.</p><div class="row" style="margin:12px 0 0"><a class="btn pri" href="#genus">Open der, die, das</a></div></div>` : ''}
  ${t.pit.length ? html`<div class="note warn"><h3>Typical mistakes</h3><ul>${t.pit.map(p => html`<li>${inline(p)}</li>`)}</ul></div>` : ''}
  ${t.tip ? html`<div class="note"><h3>In the exam</h3><p>${inline(t.tip)}</p></div>` : ''}
  <h2>Now you</h2><div data-q><p>${plural(t.ex.length, 'exercise')}. The ones you miss come back in your daily reviews.</p><button class="btn pri xl" data-go>Start</button></div><div data-ask></div>
  ${rel.length ? html`<h2>Goes well with</h2><ul class="list">${rel.map(r => html`<li><a href="#topic-${r.id}"><span class="grow"><b>${r.title}</b><span>${inline(r.sum)}</span></span>${icon('next')}</a></li>`)}</ul>` : ''}`);
  preload(pack(t)); askBox($('[data-ask]', box), { title: `Grammar: ${t.title}`, level: t.level, text: [t.sum, t.body, ...t.how, t.more, ...t.eg.map(x => x.join(' = ')), 'Typical mistakes: ' + t.pit.join(' '), t.tip].join('\n') });
  const q = $('[data-q]', box), start = () => run(q, shuffle(t.ex.map((x, j) => item(t, x, j))), { title: t.title, quit: `topic-${t.id}`, onItem,
    onDone: r => {
      const o = S.gr[t.id] ??= { best: 0, n: 0, last: 0 }, v = r.right / r.total; o.best = Math.max(o.best, v); o.n++; o.last = Date.now(); save(); mark('gr');
      const all = T.every(done), open = T.find(x => !done(x) && x !== t); if (all) setPart(t.unit, 'grammar');
      put(q, html`${result(r, 'Repeat the exercises', open ? `#topic-${open.id}` : all ? `#station-${t.unit}` : '', open ? `Next: ${open.title}` : 'Back to the unit')}${v >= .7 ? html`<p class="mute">Next step: <a href="#grammar-mix-${t.id}">mix it with related topics</a>. Choosing between rules is what the exam asks for.</p>` : ''}`); $('[data-again]', q).onclick = start;
    }
  });
  $('[data-go]', box).onclick = start;
}
// Interleaved practice: one topic with its relatives, or everything seen so far with the weakest topics first
async function mix(box, G, id) {
  const t = G.find(x => x.id === id), cur = current(); let T;
  if (t) T = [...new Set([t, ...(t.rel || []).map(i => G.find(x => x.id === i)), ...G.filter(x => (x.rel || []).includes(t.id))])].filter(x => x && (x === t || x.unit <= Math.max(cur, t.unit)));
  else { T = G.filter(x => S.gr[x.id]); if (T.length < 4) T = G.filter(x => x.unit <= Math.max(2, cur) && x.unit > cur - 6); T = T.map(x => [x, best(x) + Math.random() * .5 - (Date.now() - (S.gr[x.id]?.last || 0)) / 864e5 / 60]).sort((a, b) => a[1] - b[1]).slice(0, 8).map(x => x[0]); }
  const make = () => { const n = 16, o = []; const pool = T.map(x => shuffle(x.ex.map((e, j) => item(x, e, j, true)))); if (t) { o.push(...pool[0].splice(0, T.length > 1 ? 6 : 12)); pool.shift(); } for (let i = 0; o.length < n && pool.some(p => p.length); i++) { const e = pool[i % pool.length].pop(); if (e) o.push(e); } return shuffle(o); };
  put(box, html`${head('Mixed practice', '', t ? [`topic-${t.id}`, t.title] : ['grammar', 'Grammar'])}<div data-q></div>`);
  const q = $('[data-q]', box), start = () => run(q, make(), { title: t ? `Mixed: ${t.title}` : 'Mixed practice', quit: t ? `topic-${t.id}` : 'grammar', onItem, onDone: r => { mark('gr'); put(q, result(r, 'Another mix', t ? `#topic-${t.id}` : '#grammar', t ? 'Back to the lesson' : 'All topics')); $('[data-again]', q).onclick = start; } });
  start();
}
