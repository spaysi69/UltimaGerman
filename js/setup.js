import { N } from './phone.js';
import { $, html, put, head, dayKey, fmtDate, ask, toast, shuffle, on, icon } from './ui.js';
import { S, save, exportAll, importAll, wipe, cloud, canStore } from './store.js';
import { load, vocab } from './data.js';
import { pace, replan, daysTo, isDone } from './course.js';
import { has, markKnown } from './srs.js';
import { run } from './exercise.js';
import { go } from './main.js';
import { download } from './ai.js';
export async function render(box, name, args) {
  if (name === 'placement') return placement(box);
  if (!S.set.ready) return first(box, +args[1] || 0);
  const L = await load('lessons'), s = S.set;
  const field = () => html`
  <label class="f">Which exam are you taking?<select data-s="target"><option value="B2" ${s.target === 'B2' ? 'selected' : ''}>ÖSD Zertifikat B2 (B1 on the way)</option><option value="B1" ${s.target === 'B1' ? 'selected' : ''}>ÖSD Zertifikat B1</option></select></label>
  <label class="f">Exam date<input type="date" data-s="date" value="${s.date}" min="${dayKey()}"><small>Leave empty if you haven’t registered.</small></label>
  <label class="f">Minutes per day<select data-s="minutes">${[20, 30, 45, 60, 90, 120, 180, 240].map(m => html`<option value="${m}" ${+s.minutes === m ? 'selected' : ''}>${m}</option>`)}</select></label>
  <label class="f">Where did you start?<select data-s="start">${L.map(l => html`<option value="${l.n}" ${+s.start === l.n ? 'selected' : ''}>${l.n > 30 ? `B2 programme, unit ${l.n}` : l.n === 1 ? 'Starting from zero (Lektion 1)' : `Lektion ${l.n}`}: ${l.title}</option>`)}</select><small>Everything before this unit counts as done. Not sure? <a href="#placement">Take the 10-minute placement test</a>.</small></label>`;
    put(box, html`${head('Settings')}<div class="note form">${field()}</div><div class="note" data-pace></div>
    <h2>How you learn</h2><div class="note form">
    <label class="f">New words per day<select data-s="newWords">${[5, 10, 15, 20, 25, 30, 40].map(m => html`<option ${+s.newWords === m ? 'selected' : ''}>${m}</option>`)}</select><small>Every new word causes about eight short reviews later. 15 is a pace most people can hold.</small></label>
    <label class="f">How often words come back<select data-s="retention">${[[.85, 'Less often, you forget a few more'], [.9, 'Balanced, recommended'], [.93, 'More often, you forget fewer']].map(([v, l]) => html`<option value="${v}" ${+s.retention === v ? 'selected' : ''}>${l}</option>`)}</select><small>Balanced means you should still know nine of ten words when they return.</small></label>
    <label class="f">Speed of recordings<select data-s="rate">${[.75, .9, 1, 1.15].map(v => html`<option value="${v}" ${+s.rate === v ? 'selected' : ''}>${v}×</option>`)}</select><small>Exam recordings always play at normal speed.</small></label></div>
    ${s.start > 1 ? html`<h2>Words from earlier units</h2><p>Mark which words you already know, so the course only teaches the gaps.</p><a class="btn" href="#words-sort-1">Sort earlier words</a>` : ''}
    <h2>Your data</h2><p>${N ? 'Progress is saved in this app. Deleting the app deletes it too, so download a backup now and then. The same file also moves your progress to another device.' : cloud.state === 'on' ? 'Progress is saved in this browser and in your private storage on claude.ai, so it follows you to other devices.' : cloud.state === 'loading' ? 'Loading your saved progress…' : cloud.state === 'error' ? 'Progress is saved in this browser. The online copy couldn’t be reached. It is tried again when you reload.' : canStore() ? 'Progress is saved in this browser only. Clearing the browser’s data deletes it, so download a backup now and then.' : 'This browser blocks storage. Download a backup before you close the page.'}</p>
    <div class="row"><button class="btn" type="button" data-exp>Download backup</button><button class="btn" type="button" data-imp>Restore backup</button><input type="file" accept=".json,application/json" hidden><button class="btn plain" type="button" data-wipe>Delete all progress</button></div>`);
    $('[data-exp]', box).onclick = () => download(`ultimagerman-${dayKey()}.json`, exportAll());
    $('[data-wipe]', box).onclick = async () => { if (await ask('Delete all progress?', 'Reviews, results and texts are removed for good. Download a backup first if you might want them.', [['y', 'Delete everything'], ['n', 'Keep my progress', 'pri']]) === 'y') { await wipe(); location.hash = 'setup'; location.reload(); } };
  const pc = () => { const p = pace(), el = $('[data-pace]', box), n = daysTo(p.finish); put(el, html`<p><b>About ${p.hours} hours to go.</b> At ${s.minutes} minutes a day you finish the programme and 30 hours of exam training around ${fmtDate(p.finish)}${n > 700 ? ', which is a long time. More minutes per day would help a lot' : ''}.${p.left > 0 && p.need ? p.need > 300 ? ` Your exam is in ${p.left} days, which would take ${p.need} minutes a day. A later date or a lower level is more realistic.` : p.need > s.minutes ? ` To be ready by ${fmtDate(s.date)} you need ${p.need} minutes a day.` : ` That is before your exam on ${fmtDate(s.date)}.` : ''}</p><p class="small mute">Based on the Goethe-Institut’s guide of 600–800 teaching units up to B2. People differ a lot.</p>`); }; pc();
  on(box, 'change', '[data-s]', t => { const k = t.dataset.s; s[k] = ['target', 'date'].includes(k) ? t.value : +t.value; s.ts = Date.now(); replan(); save(); pc(); toast('Saved'); });
  restore(box);
}
function restore(box) {
  const f = $('input[type=file]', box); $('[data-imp]', box).onclick = () => f.click();
  f.onchange = async () => { try { const n = importAll(await f.files[0].text()); toast(`Restored. ${n} cards updated.`); go('today'); } catch (e) { toast(e.message.startsWith('This file') ? e.message : 'This file couldn’t be read. Choose a backup made with this app.'); } };
}
// First visit: one question per screen, each with its own address so the browser's Back button works.
const NEW = { 20: 5, 45: 10, 60: 15, 90: 15, 120: 20, 180: 30 };
async function first(box, step) {
  const L = await load('lessons'), s = S.set, keep = o => { Object.assign(s, o, { ts: Date.now() }); replan(); save(); }, to = n => go(`setup-first-${n}`);
  const opt = (k, b, d) => html`<button class="opt" type="button" data-o="${k}"><span><b>${b}</b>${d ? html`<small>${d}</small>` : ''}</span></button>`;
  const ready = m => { const o = s.minutes; s.minutes = m; const f = pace().finish; s.minutes = o; return fmtDate(f).replace(/^\d+ /, ''); };
  const Q = [
    () => html`<h1>Your German course to the ÖSD exam</h1><p class="lead">42 units, from your first Grüß Gott to B2. Each one is taught like a private lesson: a dialogue explained line by line, the language step by step, a conversation, corrected mistakes, a test. Every day you get a plan for the time you have.</p><div class="row"><button class="btn pri xl" type="button" data-o="1">Plan my course</button></div><p class="mute" style="margin-top:28px">Been here before? <button class="btn plain" type="button" data-imp style="padding:0 4px;min-height:40px">Restore a backup</button><input type="file" accept=".json,application/json" hidden></p>`,
    () => html`<h1>Which exam do you want to pass?</h1><div class="opts">${opt('B2', 'ÖSD Zertifikat B2', 'All 42 units. You pass the B1 exam on the way.')}${opt('B1', 'ÖSD Zertifikat B1', '30 units. You can add B2 later.')}</div>`,
    () => html`<h1>How much German do you know?</h1><div class="opts">${opt('zero', 'I’m starting from zero')}${opt('book', 'I’m using DaF kompakt neu', 'Start at the lesson you’re on')}${opt('test', 'Some, but I’m not sure how much', 'A short test finds your unit, about 10 minutes')}</div><div data-book hidden><label class="f">Which lesson are you on?<select data-l>${L.filter(l => !l.own).map(l => html`<option value="${l.n}" ${+s.start === l.n ? 'selected' : ''}>${l.n}: ${l.title}</option>`)}</select></label><button class="btn pri" type="button" data-o="lesson">Start at this lesson</button></div>`,
    () => html`<h1>How much time do you have each day?</h1><p class="lead">Regular beats long. Pick what you can keep up on a busy day.</p><div class="opts">${[20, 45, 60, 90, 120].map(m => opt(m, `${m} minutes`, `Ready for ${s.target} around ${ready(m)}`))}</div>`,
    () => html`<h1>Do you already have an exam date?</h1><label class="f" style="margin-top:24px">Exam date<input type="date" data-d value="${s.date}" min="${dayKey()}"></label><div class="row"><button class="btn pri" type="button" data-o="date">Use this date</button><button class="btn" type="button" data-o="none">Not yet</button></div>`,
    () => { const p = pace(), l = L[s.start - 1]; return html`<h1>Your first unit: <span lang="de">${l.title}</span></h1><p class="lead">With ${s.minutes} minutes a day you’re ready for the ${s.target} exam around ${fmtDate(p.finish)}.${p.left > 0 ? p.need > s.minutes * 1.1 ? ` Your exam is earlier, on ${fmtDate(s.date)}. That would take about ${p.need} minutes a day, so plan more time or a later date.` : ` That is before your exam on ${fmtDate(s.date)}.` : ''}</p><p class="mute">People learn at different speeds, so the date moves with you. You can change everything in Settings.</p><div class="row"><button class="btn pri xl" type="button" data-o="go">Start the course</button></div>`; }];
  step = Math.min(step, Q.length - 1);
  put(box, html`<div class="ob ${step ? 'ask' : ''}"><img src="img/s15.jpg" alt=""><div>${step ? html`<div class="obtop"><a class="backlink" href="#setup-first-${step - 1}" aria-label="Back">${icon('back')}</a><ol class="dots" aria-label="Question ${Math.min(step, 4)} of 4">${[1, 2, 3, 4].map(i => html`<li class="${i <= step ? 'ok' : ''}"></li>`)}</ol></div>` : ''}${Q[step]()}</div></div>`);
  on(box, 'click', '[data-o]', b => {
    const k = b.dataset.o;
    if (step === 0) to(1); else if (step === 1) { keep({ target: k }); to(2); }
    else if (step === 2) { if (k === 'zero') { keep({ start: 1 }); to(3); } else if (k === 'test') go('placement'); else if (k === 'book') { b.classList.add('sel'); b.setAttribute('aria-expanded', true); $('[data-book]', box).hidden = false; $('[data-l]', box).focus(); } else { keep({ start: +$('[data-l]', box).value }); to(3); } }
    else if (step === 3) { keep({ minutes: +k, newWords: NEW[k] }); to(4); }
    else if (step === 4) { keep({ date: k === 'date' ? $('[data-d]', box).value : '' }); to(5); }
    else { keep({ ready: true }); save(true); go(s.start > 1 ? `words-sort-${s.start - 1}` : 'today'); }
  });
  if (!step) restore(box);
}
// Placement: up to four rounds of multiple choice, stops at the first level that isn't secure
async function placement(box) {
  const G = await load('grammar'), LVS = ['A1', 'A2', 'B1', 'B2'], res = {};
  put(box, html`${head('Placement test', 'Up to 48 short questions in four rounds. It stops when it finds your level. Don’t look anything up, and guess only if you have an idea.', S.set.ready ? ['setup', 'Settings'] : ['setup-first-2', 'Back'])}<div class="row"><button class="btn pri" data-go>Start the test</button></div><div data-q></div>`);
  $('[data-go]', box).onclick = e => { e.target.parentNode.hidden = true; round(0); };
  function round(i) {
    const lv = LVS[i], topics = shuffle(G.filter(t => t.level === lv && t.ex.some(x => x.t === 'm'))).slice(0, 12), qs = topics.map(t => ({ ...shuffle(t.ex.filter(x => x.t === 'm'))[0], e: undefined }));
    run($('[data-q]', box), qs, { title: `Placement test, ${lv}`, quit: S.set.ready ? 'setup' : 'setup-first-2', retry: false, onDone: r => { res[lv] = r.right / r.total; res[lv] >= .75 && i < 3 ? round(i + 1) : end(res[lv] >= .75 ? 4 : i); } });
  }
  function end(i) {
    const lv = LVS[Math.min(i, 3)], s0 = { A1: 1, A2: 9, B1: 19, B2: 31 }[lv], r = res[lv], half = r >= .5 ? { A1: 4, A2: 5, B1: 6, B2: 6 }[lv] : 0, start = Math.min(42, s0 + half);
    put($('[data-q]', box), html`<h2>Start at unit ${start}</h2><p>You got ${Object.entries(res).map(([k, v]) => `${Math.round(v * 100)} % at ${k}`).join(', ')}. ${i === 0 && !half ? 'Starting at the beginning gives you the strongest base.' : half ? `You know part of ${lv}, so you can start in the middle of this level.` : `Everything below ${lv} looks secure.`}</p><p class="mute">This checks grammar only. If the first dialogue feels too hard or too easy, change the unit in Settings.</p><div class="row"><button class="btn pri" data-use>Use unit ${start}</button><a class="btn" href="#${S.set.ready ? 'setup' : 'setup-first-2'}">Choose myself</a></div>`);
    $('[data-use]', box).onclick = () => { S.set.start = start; S.set.ts = Date.now(); replan(); save(); go(S.set.ready ? 'setup' : 'setup-first-3'); };
  }
}
