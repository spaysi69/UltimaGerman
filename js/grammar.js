import { $, html, put, head, icon, badge, LV, md, inline, shuffle } from './ui.js';
import { S, save } from './store.js';
import { load } from './data.js';
import { run, result } from './exercise.js';
import { grade, has } from './srs.js';
import { mark, setPart } from './course.js';
export async function render(box, name, a) {
  const G = await load('grammar');
  if (name === 'topic') return topic(box, G, a.join('-'));
  put(box, html`${head('Grammar', 'Everything the exams expect, one small topic at a time. Each has a short explanation and exercises.')}${['A1', 'A2', 'B1', 'B2'].map(lv => html`<div class="linehead ${LV[lv]}">${badge(lv)}<h2>${{ A1: 'Foundations', A2: 'Building sentences', B1: 'Exam grammar B1', B2: 'Exam grammar B2' }[lv]}</h2></div><ul class="list">${G.filter(t => t.level === lv).map(t => { const g = S.gr[t.id]; return html`<li><a href="#topic-${t.id}"><span class="grow"><b>${t.title}</b><span>${inline(t.sum)}</span></span>${g ? html`<span class="num ${g.best >= .7 ? 'done-i' : ''}">${Math.round(g.best * 100)} %</span>` : ''}${icon('next')}</a></li>`; })}</ul>`)}`);
}
async function topic(box, G, id) {
  const t = G.find(x => x.id === id) || G[0], i = G.indexOf(t), nx = G[i + 1], T = G.filter(x => x.unit === t.unit);
  put(box, html`${head(t.title, '', ['grammar', 'Grammar'])}<p class="lead">${inline(t.sum)}</p><div class="md txt" style="font-size:17px">${md(t.body)}</div>${t.pit.length ? html`<div class="note warn"><p><b>Typical mistakes</b></p><ul>${t.pit.map(p => html`<li>${inline(p)}</li>`)}</ul></div>` : ''}<h2>Now you</h2><div data-q><p>${t.ex.length} short exercises. The ones you miss come back in your daily reviews.</p><button class="btn pri xl" data-go>Start</button></div>`);
  const q = $('[data-q]', box), start = () => run(q, shuffle(t.ex.map((x, j) => ({ ...x, j }))), { title: t.title, quit: `topic-${t.id}`,
    onItem: (ex, ok, g, k, first) => { const c = `g:${t.id}:${ex.j}`; if (first && (!ok || has(c))) grade(c, ok ? 3 : 1); },
    onDone: r => {
      const o = S.gr[t.id] ??= { best: 0, n: 0, last: 0 }, v = r.right / r.total; o.best = Math.max(o.best, v); o.n++; o.last = Date.now(); save(); mark('gr');
      const all = T.every(x => (S.gr[x.id]?.best || 0) >= .7); if (all) setPart(t.unit, 'grammar'); const open = T.find(x => (S.gr[x.id]?.best || 0) < .7 && x !== t);
      put(q, result(r, 'Repeat the exercises', open ? `#topic-${open.id}` : all ? `#station-${t.unit}` : '', open ? `Next: ${open.title}` : 'Back to the station')); $('[data-again]', q).onclick = start;
    }
  });
  $('[data-go]', box).onclick = start;
}
