// The course plan: four levels, 42 units, what each one teaches and which exam task it trains.
import { html, badge, LV, icon, head, inline } from './ui.js';
import { S } from './store.js';
import { load } from './data.js';
import { isDone, current, partsDone, last, HOURS, PARTS } from './course.js';
const G = { A1: [1, 8, 'First conversations', 'You can introduce yourself, shop, make appointments, ask the way and describe where you live.'], A2: [9, 18, 'Everyday life', 'You can handle a move, the doctor, the bank, travel and work, give reasons and talk about the past.'], B1: [19, 30, 'Study, work, society', 'You can tell a story, defend an opinion, give a short talk and write formal and personal emails.'], B2: [31, 42, 'Argue, analyse, nuance', 'You can argue in writing, complain with effect, understand reports and official letters, and lead a discussion.'] };
export async function render(box) {
  const [L, T] = await Promise.all([load('lessons'), load('grammar')]), cur = current(), lvs = Object.entries(G).filter(([lv]) => lv !== 'B2' || last() > 30);
  box.innerHTML = String(html`${head('Course plan', `${last()} units in ${lvs.length} levels. Every unit is taught step by step and prepares one part of the exam.`)}
  ${lvs.map(([lv, [a, b, t, can]]) => { const U = L.slice(a - 1, b), k = U.filter(l => isDone(l.n)).length, id = lv.toLowerCase(); return html`<details class="lsec ${LV[lv]}" ${cur >= a && cur <= b ? 'open' : ''}><summary class="linehead">${badge(lv)}<h2>${t}</h2><span class="mute num">${k === U.length ? 'done' : k ? `${k} of ${U.length} done` : `${U.length} units`}</span>${icon('next')}</summary>
  <p class="can">${can} <span class="mute">Plan about ${HOURS[lv] * U.length} hours.</span></p>
  <ol class="units">${U.map(l => { const g = T.filter(x => x.unit === l.n).map(x => x.title), p = partsDone(l.n), ok = isDone(l.n); return html`<li class="${ok ? 'dn' : ''} ${l.n === cur ? 'cur' : ''}"><a href="#station-${l.n}"><span class="no">${ok ? icon('check') : l.n}</span><img src="img/t${l.n}.jpg" alt="" loading="lazy" width="84" height="64"><span><b>${inline(l.tt)}</b><span class="de" lang="de">${l.title}</span>${g.length ? html`<span class="d">${g.join('; ')}</span>` : ''}${l.n === cur || p && !ok ? html`<span class="now">${[l.n === cur && 'You are here', p && `${p} of ${PARTS.length} parts done`].filter(Boolean).join(', ')}</span>` : ''}</span></a>${l.xw ? html`<a class="xw" href="#station-${l.n}-lesson-${l.xw[0]}">${icon('exam')}<span>${inline(l.xw[1])}</span></a>` : ''}</li>`; })}</ol>
  <a class="btn" href="#mock-${id}-1">${icon('exam')}${lv === 'A1' || lv === 'A2' ? `Checkpoint ${lv}: a short exam` : `Mock exams ${lv}`}</a></details>`; })}
  <p class="mute small">Units 1 to 30 follow the 30 lessons of DaF kompakt neu, so you can use the book next to this course. The book ends at B1. Units 31 to 42 are this course’s own B2 programme.</p>`);
}
