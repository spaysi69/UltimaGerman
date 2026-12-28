import { $, html, put, head, dayKey, fmtDate, ask, toast, shuffle, on, levelOf } from './ui.js';
import { S, save, exportAll, importAll, wipe, cloud, canStore } from './store.js';
import { load, vocab } from './data.js';
import { pace, replan, daysTo, isDone } from './course.js';
import { has, markKnown } from './srs.js';
import { run } from './exercise.js';
import { go } from './main.js';
import { download } from './ai.js';
export async function render(box, name, args) {
  if (name === 'placement') return placement(box);
  const first = !S.set.ready, L = await load('lessons'), s = S.set;
  const field = () => html`
  <label class="f">Which exam are you taking?<select data-s="target"><option value="B2" ${s.target === 'B2' ? 'selected' : ''}>ÖSD Zertifikat B2 (B1 on the way)</option><option value="B1" ${s.target === 'B1' ? 'selected' : ''}>ÖSD Zertifikat B1</option></select></label>
  <label class="f">Exam date<input type="date" data-s="date" value="${s.date}" min="${dayKey()}"><small>Leave empty if you haven’t registered.</small></label>
  <label class="f">Minutes per day<select data-s="minutes">${[20, 30, 45, 60, 90, 120, 180, 240].map(m => html`<option value="${m}" ${+s.minutes === m ? 'selected' : ''}>${m}</option>`)}</select></label>
  <label class="f">Where are you in DaF kompakt neu?<select data-s="start">${L.map(l => html`<option value="${l.n}" ${+s.start === l.n ? 'selected' : ''}>${l.n > 30 ? `B2 programme, station ${l.n}` : l.n === 1 ? 'Starting from zero (Lektion 1)' : `Lektion ${l.n}`}: ${l.title}</option>`)}</select><small>Pick the lesson you’re working on now. Not sure? <a href="#placement">Take the 10-minute placement test</a>.</small></label>`;
  if (first) {
    put(box, html`<h1>Get to the ÖSD exam, one station at a time</h1><p class="lead">Answer four questions and the course builds your daily plan. You can change everything later.</p><form>${field()}<div class="note" data-pace></div><button class="btn pri" type="submit">Start the course</button></form><p class="small mute" style="margin-top:20px">Already have a backup file? <button class="btn plain" type="button" data-imp style="padding:0 4px;min-height:32px">Restore it</button><input type="file" accept=".json,application/json" hidden></p>`);
    $('form', box).onsubmit = e => { e.preventDefault(); s.ready = true; s.ts = Date.now(); replan(); save(true); go(s.start > 1 ? `words-sort-${Math.max(1, s.start - 1)}` : 'today'); };
  } else {
    put(box, html`${head('Set-up')}<div style="margin-top:20px">${field()}</div><div class="note" data-pace></div>
    <h2>Learning settings</h2>
    <label class="f">New words per day<select data-s="newWords">${[5, 10, 15, 20, 25, 30, 40].map(m => html`<option ${+s.newWords === m ? 'selected' : ''}>${m}</option>`)}</select><small>Every new word causes about eight short reviews later. 15 is a pace most people can hold.</small></label>
    <label class="f">Target recall<select data-s="retention">${[[.85, '85 %, fewer reviews'], [.9, '90 %, recommended'], [.93, '93 %, more reviews']].map(([v, l]) => html`<option value="${v}" ${+s.retention === v ? 'selected' : ''}>${l}</option>`)}</select><small>How likely you should be to remember a word when it comes up.</small></label>
    <label class="f">Speed of recordings<select data-s="rate">${[.75, .9, 1, 1.15].map(v => html`<option value="${v}" ${+s.rate === v ? 'selected' : ''}>${v}×</option>`)}</select><small>Exam recordings always play at normal speed.</small></label>
    ${s.start > 1 ? html`<h2>Words from earlier stations</h2><p>Mark which words you already know, so the course only teaches the gaps.</p><a class="btn" href="#words-sort-1">Sort earlier words</a>` : ''}
    <h2>Your data</h2><p>${cloud.state === 'on' ? 'Progress is saved in this browser and in your private storage on claude.ai, so it follows you to other devices.' : cloud.state === 'loading' ? 'Loading your saved progress…' : cloud.state === 'error' ? 'Progress is saved in this browser. The online copy couldn’t be reached. It is tried again when you reload.' : canStore() ? 'Progress is saved in this browser only. Clearing the browser’s data deletes it, so download a backup now and then.' : 'This browser blocks storage. Download a backup before you close the page.'}</p>
    <div class="row"><button class="btn" type="button" data-exp>Download backup</button><button class="btn" type="button" data-imp>Restore backup</button><input type="file" accept=".json,application/json" hidden><button class="btn plain" type="button" data-wipe>Delete all progress</button></div>`);
    $('[data-exp]', box).onclick = () => download(`ultimagerman-${dayKey()}.json`, exportAll());
    $('[data-wipe]', box).onclick = async () => { if (await ask('Delete all progress?', 'Reviews, results and texts are removed for good. Download a backup first if you might want them.', [['y', 'Delete everything'], ['n', 'Keep my progress', 'pri']]) === 'y') { await wipe(); location.hash = 'setup'; location.reload(); } };
  }
  const pc = () => { const p = pace(), el = $('[data-pace]', box), n = daysTo(p.finish); put(el, html`<p><b>About ${p.hours} hours to go.</b> At ${s.minutes} minutes a day you finish the programme and 30 hours of exam training around ${fmtDate(p.finish)}${n > 700 ? ', which is a long time. More minutes per day would help a lot' : ''}.${p.left > 0 && p.need ? p.need > 300 ? ` Your exam is in ${p.left} days, which would take ${p.need} minutes a day. A later date or a lower level is more realistic.` : p.need > s.minutes ? ` To be ready by ${fmtDate(s.date)} you need ${p.need} minutes a day.` : ` That is before your exam on ${fmtDate(s.date)}.` : ''}</p><p class="small mute">Based on the Goethe-Institut’s guide of 600–800 teaching units up to B2. People differ a lot.</p>`); }; pc();
  on(box, 'change', '[data-s]', t => { const k = t.dataset.s; s[k] = ['target', 'date'].includes(k) ? t.value : +t.value; s.ts = Date.now(); replan(); save(); pc(); if (!first) toast('Saved'); });
  const f = $('input[type=file]', box); $('[data-imp]', box).onclick = () => f.click();
  f.onchange = async () => { try { const n = importAll(await f.files[0].text()); toast(`Restored. ${n} cards updated.`); go('today'); } catch (e) { toast(e.message.startsWith('This file') ? e.message : 'This file couldn’t be read. Choose a backup made with this app.'); } };
}
// Placement: up to four rounds of multiple choice, stops at the first level that isn't secure
async function placement(box) {
  const G = await load('grammar'), LVS = ['A1', 'A2', 'B1', 'B2'], res = {};
  put(box, html`${head('Placement test', 'Up to 48 short questions in four rounds. It stops when it finds your level. Don’t look anything up, and guess only if you have an idea.', ['setup', 'Set-up'])}<div class="row"><button class="btn pri" data-go>Start the test</button></div><div data-q></div>`);
  $('[data-go]', box).onclick = e => { e.target.parentNode.hidden = true; round(0); };
  function round(i) {
    const lv = LVS[i], topics = shuffle(G.filter(t => t.level === lv && t.ex.some(x => x.t === 'm'))).slice(0, 12), qs = topics.map(t => ({ ...shuffle(t.ex.filter(x => x.t === 'm'))[0], e: undefined }));
    run($('[data-q]', box), qs, { retry: false, onDone: r => { res[lv] = r.right / r.total; res[lv] >= .75 && i < 3 ? round(i + 1) : end(res[lv] >= .75 ? 4 : i); } });
  }
  function end(i) {
    const lv = LVS[Math.min(i, 3)], s0 = { A1: 1, A2: 9, B1: 19, B2: 31 }[lv], r = res[lv], half = r >= .5 ? { A1: 4, A2: 5, B1: 6, B2: 6 }[lv] : 0, start = Math.min(42, s0 + half);
    put($('[data-q]', box), html`<h2>Start at station ${start}</h2><p>${Object.entries(res).map(([k, v]) => `${k}: ${Math.round(v * 100)} %`).join(' · ')}. ${i === 0 && !half ? 'Starting at the beginning gives you the strongest base.' : half ? `You know part of ${lv}, so you can enter in the middle of the line.` : `Everything below ${lv} looks secure.`}</p><p class="mute">This checks grammar only. If the first dialogue feels too hard or too easy, change the station in the set-up.</p><div class="row"><button class="btn pri" data-use>Use station ${start}</button><a class="btn" href="#setup">Choose myself</a></div>`);
    $('[data-use]', box).onclick = () => { S.set.start = start; S.set.ts = Date.now(); replan(); save(); go('setup'); };
  }
}
