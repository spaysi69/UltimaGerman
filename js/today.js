// Home: today's ride, the week and the exam. Also the Practice and More menus.
import { html, icon, levelOf, LV, fmtDate, plural, head, dayKey } from './ui.js';
import { S, today as T, streak } from './store.js';
import { load } from './data.js';
import { plan, didToday, current, pace, daysTo, finished } from './course.js';
import { hero, loadPics, pic } from './pics.js';
import { HERE } from './ride.js';
const hello = () => { const h = new Date().getHours(); return h > 4 && h < 11 ? 'Guten Morgen!' : h > 4 && h < 18 ? 'Guten Tag!' : 'Guten Abend!'; };
export const lektion = l => l.own ? `Station ${l.n} of the B2 programme` : `Lektion ${l.n} in DaF kompakt neu`;
export async function render(box, name) {
  if (name === 'practice') return practice(box); if (name === 'more') return more(box);
  const l = (await load('lessons'))[current() - 1]; await plan(); const p = didToday(), open = p.items.filter(i => !p.did[i.k]), next = open[0], begun = open.length < p.items.length, left = open.reduce((a, i) => a + i.min, 0), d = T(), mins = Math.round(d.sec / 60);
  box.innerHTML = String(html`<div class="${LV[l.level]}">${await hero(l.n, html`<a href="#station-${l.n}" lang="de">${l.title}</a>`, finished() ? 'Every station done, exam practice from here' : lektion(l))}
  <div class="home"><div><div class="hello"><h2 lang="de">${next ? hello() : 'Geschafft für heute!'}</h2><p>${next ? `${begun ? 'Still to go' : 'Today’s ride'}: ${plural(open.length, 'stop')}, about ${plural(left, 'minute')}.` : `All ${p.items.length} stops done in ${plural(Math.max(1, mins), 'minute')}. A good place to stop. More new words today would only make tomorrow heavier.`}</p></div>
  ${next ? html`<a class="btn pri xl" href="#${next.href}">${begun ? 'Continue' : 'Start'}</a>` : html`<a class="btn" href="#input">Read or listen for fun</a>`}
  <ol class="ride" aria-label="Today’s ride">${p.items.map(i => { const ok = p.did[i.k]; return html`<li class="${ok ? 'ok' : i === next ? 'next' : ''}"><a href="#${i.href}"><span class="dot">${ok ? icon('check') : i === next ? HERE : ''}</span><span><b>${i.t}</b><span class="d">${i.s}</span></span><span class="t">${ok ? html`<span class="sr">done</span>` : `${i.min} min`}</span></a></li>`; })}</ol></div>
  <aside class="aside">${week()}${exam()}</aside></div></div>`);
}
function week() {
  const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - (now.getDay() + 6) % 7); const n = streak();
  const D = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((l, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); const k = dayKey(x), m = (S.days[k]?.sec || 0) / 60, full = m >= S.set.minutes * .8 || (k === dayKey() && S.plan?.items?.every(i => S.plan.did[i.k])); return [l, full ? 'on' : m >= 1 ? 'part' : '', k === dayKey(), Math.round(m)]; });
  return html`<section class="note"><h2 style="font-size:20px;margin:0">${n > 1 ? `${n} days in a row` : 'Your week'}</h2><ol class="week" lang="de">${D.map(([l, c, t, m]) => html`<li class="${c} ${t ? 'td' : ''}"><i>${c === 'on' ? icon('check') : ''}</i>${l}<span class="sr" lang="en">${m} minutes</span></li>`)}</ol></section>`;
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
  box.innerHTML = String(html`${head('Practice', 'Your daily ride already includes all of this. Come here when you want more of one thing.')}${tiles([['words', 'input-latin-letters', 'Words', 'Review, learn new ones, look one up'], ['grammar', 'puzzle-piece', 'Grammar', 'Every topic explained, with exercises'], ['genus', 'trio', 'der, die, das', 'Know the article of any noun, and why'], ['drills', 'high-voltage', 'Quick practice', 'Endings, cases and verbs until they’re automatic'], ['input', 'headphone', 'Read and listen', 'Articles, dialogues and dictation'], ['write', 'pencil', 'Write', 'Exam texts with correction'], ['speak', 'studio-microphone', 'Speak', 'Repeat aloud, train sounds, have a conversation']])}`);
}
async function more(box) {
  await loadPics();
  box.innerHTML = String(html`${head('More')}${tiles([['library', 'books', 'Library', 'Tables, phrases and the best free resources'], ['progress', 'chart-increasing', 'Progress', 'What you know and how ready you are'], ['setup', 'gear', 'Settings', 'Exam, daily time, backup']])}<claude-share></claude-share>`);
}
