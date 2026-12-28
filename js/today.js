import { html, icon, badge, levelOf, LV, fmtDate, plural, head } from './ui.js';
import { S, today as T, streak } from './store.js';
import { load } from './data.js';
import { plan, didToday, current, last, pace, daysTo, finished } from './course.js';
import { due } from './srs.js';
export async function render(box, name) {
  if (name === 'practice') return practice(box); if (name === 'more') return more(box);
  const L = await load('lessons'), n = current(), lv = levelOf(n); await plan(); const p = didToday();
  const from = Math.min(Math.max(1, n - 2), Math.max(1, last() - 4)), st = L.slice(from - 1, from + 4), d = T(), mins = Math.round(d.sec / 60), left = S.set.date ? daysTo(S.set.date) : null, all = p.items.every(i => p.did[i.k]), pc = pace();
  const total = p.items.filter(i => !p.did[i.k]).reduce((a, i) => a + i.min, 0);
  box.innerHTML = String(html`<header class="sign ${LV[lv]}"><p>${finished() ? 'Every station done. Exam practice from here.' : `Station ${n} · ${lv}`}</p><h1><a href="#station-${n}" style="text-decoration:none" lang="de">${L[n - 1].title}</a></h1>
  <ol class="strip" aria-label="Neighbouring stations" lang="de">${st.map(s => html`<li class="${s.n === n ? 'now' : ''}"><a href="#station-${s.n}">${s.n} ${s.title}</a></li>`)}</ol></header>
  <div class="row end" style="margin-top:0"><h2 style="margin:0">${all ? 'Today’s plan is done' : 'Today’s plan'}</h2><span class="mute num">${all ? plural(mins, 'minute') + ' studied' : `about ${total} min left`}</span></div>
  <ol class="board">${p.items.map(i => html`<li class="${p.did[i.k] ? 'ok' : ''} ${LV[i.line]}"><a href="#${i.href}">${i.line === 'X' ? html`<span class="badge">${S.set.target}</span>` : badge(i.line)}<span><b>${i.t}</b><span class="d">${i.s}</span></span><span class="t">${p.did[i.k] ? '' : i.min}${p.did[i.k] ? '' : html` <small>min</small>`}</span>${p.did[i.k] ? html`<span class="done-i">${icon('check')}<span class="sr">Done</span></span>` : icon('next')}</a></li>`)}</ol>
  ${all ? html`<div class="note ok"><p><b>Good place to stop.</b> If you have energy left, read or listen to something you enjoy. Extra new words would only grow tomorrow’s reviews.</p></div>` : ''}
  <ul class="facts num"><li><b>${mins} / ${S.set.minutes}</b><span>minutes today</span></li><li><b>${streak()}</b><span>${streak() === 1 ? 'day' : 'days'} in a row</span></li><li><b>${due().length}</b><span>reviews due</span></li>${left != null ? html`<li><b>${left < 0 ? 'Past' : left}</b><span>${left < 0 ? 'exam date, update it' : `days to ${S.set.target}`}</span></li>` : ''}</ul>
  ${left > 0 && pc.need > S.set.minutes * 1.1 ? html`<div class="note warn"><p><b>Your pace is too slow for ${fmtDate(S.set.date)}.</b> About ${pc.hours} hours of work remain. That takes ${pc.need} minutes a day, and you planned ${S.set.minutes}. <a href="#setup">Change the plan</a></p></div>` : ''}`);
}
const PR = [['words', 'Words', 'Reviews, new words, word lists'], ['grammar', 'Grammar', '66 topics with exercises'], ['drills', 'Drills', 'Articles, endings, verbs, exam gaps'], ['input', 'Read and listen', '135 articles, dialogues, dictation'], ['write', 'Write', 'Exam texts with correction'], ['speak', 'Speak', 'Shadowing, sounds, free speaking']];
const MO = [['library', 'Library', 'Reference tables, phrases, best free resources'], ['progress', 'Progress', 'Time, words known, exam readiness'], ['setup', 'Set-up', 'Goal, pace, backup']];
const list = (box, t, a) => { box.innerHTML = String(html`${head(t)}<ul class="list" style="margin-top:16px">${a.map(([k, l, s]) => html`<li><a href="#${k}">${icon(k)}<span class="grow"><b>${l}</b><span>${s}</span></span>${icon('next')}</a></li>`)}</ul>`); };
const practice = b => list(b, 'Practice', PR), more = b => list(b, 'More', MO);
