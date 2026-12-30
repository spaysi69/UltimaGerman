// Home: today's plan, the week and the exam. Also the Practice and More menus.
import { html, inline, LV, fmtDate, plural, head, dayKey, hm } from './ui.js';
import { S, today as T } from './store.js';
import { load } from './data.js';
import { plan, didToday, current, pace, daysTo, finished } from './course.js';
import { hero, loadPics, pic } from './pics.js';
import { agenda } from './agenda.js';
const hello = () => { const h = new Date().getHours(); return h > 4 && h < 11 ? 'Guten Morgen!' : h > 4 && h < 18 ? 'Guten Tag!' : 'Guten Abend!'; };
export const sub = l => html`${inline(l.tt)}`;
export async function render(box, name) {
  if (name === 'practice') return practice(box); if (name === 'more') return more(box);
  const l = (await load('lessons'))[current() - 1]; await plan(); const p = didToday(), open = p.items.filter(i => !p.did[i.k]), next = open[0], begun = open.length < p.items.length, left = open.reduce((a, i) => a + i.min, 0), d = T();
  box.innerHTML = String(html`<div class="${LV[l.level]}">${await hero(l.n, html`<a href="#station-${l.n}" lang="de">${l.title}</a>`, finished() ? 'Every unit done, exam practice from here' : sub(l))}
  <div class="home"><div><div class="hello"><h2 lang="de">${next ? hello() : 'Fertig für heute'}</h2><p>${next ? `${begun ? 'Still to do' : 'Your plan for today'}: ${plural(open.length, 'step')}, about ${plural(left, 'minute')}.` : `You finished all ${p.items.length} steps in ${hm(Math.max(60, d.sec))}. Stop here: more new words today would only make tomorrow heavier.`}</p></div>
  ${next ? html`<a class="btn pri xl" href="#${next.href}">${begun ? 'Continue' : 'Start'}</a>` : html`<a class="btn" href="#input">Read or listen for fun</a>`}
  ${agenda(p.items.map(i => ({ ...i, ok: p.did[i.k], side: `${i.min} min` })), 'Plan for today')}</div>
  <aside class="aside">${week()}${exam()}</aside></div></div>`);
}
function week() {
  const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - (now.getDay() + 6) % 7); let sum = 0;
  const D = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((l, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); const k = dayKey(x), s = S.days[k]?.sec || 0; sum += s; return [l, k === dayKey(), Math.round(s / 60)]; }), top = Math.max(S.set.minutes, ...D.map(d => d[2]));
  return html`<section class="note"><h2 style="font-size:20px;margin:0">This week</h2><p class="mute" style="margin:2px 0 0">${hm(sum)} of ${hm(S.set.minutes * 420)} planned</p><ol class="week" lang="de">${D.map(([l, t, m]) => html`<li class="${t ? 'td' : ''}"><i><i style="height:${m ? Math.max(8, m / top * 100) : 0}%"></i></i>${l}<span class="sr" lang="en">${m} minutes</span></li>`)}</ol></section>`;
}
function exam() {
  const p = pace(), left = S.set.date ? daysTo(S.set.date) : null, late = left > 0 && p.need > S.set.minutes * 1.1;
  if (left == null) return html`<section class="note"><h2 style="font-size:20px;margin:0 0 6px">Ready around ${fmtDate(p.finish)}</h2><p>That is when you reach the ${S.set.target} exam at ${S.set.minutes} minutes a day. <a href="#setup">Set your exam date</a></p></section>`;
  if (left < 0) return html`<section class="note"><h2 style="font-size:20px;margin:0 0 6px">How did the exam go?</h2><p>Your exam date has passed. <a href="#setup">Set a new date</a></p></section>`;
  return html`<section class="note ${late ? 'warn' : ''}"><div class="count"><strong>${left}</strong><span>${left === 1 ? 'day' : 'days'} until your ${S.set.target} exam on ${fmtDate(S.set.date)}</span></div>${late ? html`<p style="margin-top:12px">To be ready in time you need about ${p.need} minutes a day. You planned ${S.set.minutes}. <a href="#setup">Change the plan</a></p>` : html`<p class="mute" style="margin-top:12px">You’re on course. At this pace you’re ready around ${fmtDate(p.finish)}.</p>`}</section>`;
}
const tiles = a => html`<ul class="tilesc ${a.some(x => x[1] === 'trio') ? 'sk' : ''}">${a.map(([k, p, t, s]) => html`<li class="${p === 'trio' ? 'wide' : ''}"><a class="tilec" href="#${k}">${p === 'trio' ? html`<span class="trio" aria-hidden="true"><i class="g-m">der</i><i class="g-f">die</i><i class="g-n">das</i></span>` : pic(p)}<span style="color:inherit"><b>${t}</b><span>${s}</span></span></a></li>`)}</ul>`;
async function practice(box) {
  await loadPics();
  box.innerHTML = String(html`${head('Practice', 'Your daily plan already includes all of this. Come here when you want more of one thing.')}${tiles([['words', 'input-latin-letters', 'Words', 'Review, learn new ones, look one up'], ['grammar', 'puzzle-piece', 'Grammar', 'Every topic explained, with exercises'], ['genus', 'trio', 'der, die, das', 'Know the article of any noun, and why'], ['drills', 'high-voltage', 'Quick practice', 'Endings, cases and verbs until they’re automatic'], ['input', 'headphone', 'Read and listen', 'Articles, dialogues and dictation'], ['write', 'pencil', 'Write', 'Exam texts with correction'], ['speak', 'studio-microphone', 'Speak', 'Repeat aloud, train sounds, have a conversation']])}`);
}
async function more(box) {
  await loadPics();
  box.innerHTML = String(html`${head('More')}${tiles([['library', 'books', 'Library', 'Tables, phrases and the best free resources'], ['progress', 'chart-increasing', 'Progress', 'What you know and how ready you are'], ['setup', 'gear', 'Settings', 'Exam, daily time, backup']])}<claude-share></claude-share>`);
}
