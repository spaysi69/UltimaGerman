// Exam centre: facts, eight papers, timed runner, scoring by ÖSD rules, review.
import { $, $$, html, raw, put, head, icon, badge, LV, md, inline, on, mmss, esc, plural, hash, fmtDate, dayKey, wordCount, toast, ask, bar } from './ui.js';
import { S, save } from './store.js';
import { load } from './data.js';
import { player, stop } from './audio.js';
import { judge, keysRow, norm } from './exercise.js';
import { editor } from './write.js';
import { talkBox } from './speak.js';
import { mark, finished } from './course.js';
import { onLeave, go } from './main.js';
import { loadPics, pic } from './pics.js';
const MODS = ['lesen', 'hoeren', 'schreiben', 'sprechen'], MN = { lesen: 'Lesen', hoeren: 'Hören', schreiben: 'Schreiben', sprechen: 'Sprechen' };
const MAX = { A1: { lesen: 30, hoeren: 30, schreiben: 15, sprechen: 25 }, A2: { lesen: 25, hoeren: 30, schreiben: 15, sprechen: 20 }, B1: { lesen: 100, hoeren: 100, schreiben: 100, sprechen: 100 }, B2: { lesen: 20, hoeren: 20, schreiben: 30, sprechen: 30 } };
const MIN = { A1: { lesen: 6, hoeren: 6, schreiben: 4, sprechen: 12 }, A2: { lesen: 5, hoeren: 6, schreiben: 3, sprechen: 10 }, B1: { lesen: 60, hoeren: 60, schreiben: 60, sprechen: 60 }, B2: { lesen: 10, hoeren: 10, schreiben: 15, sprechen: 18 } };
const MPIC = { lesen: 'open-book', hoeren: 'headphone', schreiben: 'pencil', sprechen: 'studio-microphone' };
const WRIT = { A1: 38, A2: 35, B2: 42 };
const best = (id, m) => S.ex.filter(e => e.exam === id && e.mod === m).at(-1);
export function verdict(id, lv) { // combined result once every module has a score
  const r = Object.fromEntries(MODS.map(m => [m, best(id, m)?.pts])), all = MODS.every(m => r[m] != null); if (!all) return { all };
  if (lv === 'B1') return { all, pass: MODS.every(m => r[m] >= 60), total: null, r };
  const w = r.lesen + r.hoeren + r.schreiben, pass = w >= WRIT[lv] && MODS.every(m => r[m] >= (MIN[lv][m] || 0)) && (lv !== 'A2' || w + r.sprechen >= 45);
  return { all, pass, w, total: w + r.sprechen, r };
}
const f1 = x => Number.isInteger(x) ? String(x) : x.toFixed(1);
const wk = l => { const i = ['Lesen', 'Hören', 'Schreiben', 'Sprechen'].findIndex(m => l.xw[1].includes(m)); return i < 0 ? 9 : i; };
export async function render(box, name, a) {
  if (name === 'mock') { const e = await load('exam-' + a.slice(0, 2).join('-')).catch(() => null); if (!e) return go('exam'); if (a[2] && MODS.includes(a[2])) return module(box, e, a[2]); return paper(box, e); }
  await loadPics(); const I = (await load('guide')).info, ix = await load('exams'), lv = ['a1', 'a2', 'b1', 'b2'].includes(a[0]) ? a[0] : S.set.target.toLowerCase(), f = I[lv], LVU = lv.toUpperCase(), W = (await load('lessons')).filter(l => l.xw && l.level === LVU).sort((a, b) => wk(a) - wk(b) || a.xw[1].localeCompare(b.xw[1]));
  put(box, html`${head('Exam', 'Know the format before the day, so nothing surprises you.')}<div class="seg" role="group" aria-label="Exam level">${['a1', 'a2', 'b1', 'b2'].map(l => html`<a href="#exam-${l}" ${l === lv ? raw('aria-current="true"') : ''}>${l.toUpperCase()}</a>`)}</div>
  <h2>${lv < 'b' ? 'Checkpoint' : 'Mock exams'}</h2><p class="mute">${lv < 'b' ? 'One paper in exam format. Take it when you reach the end of the level.' : 'Three papers. Take the first one early, to learn the format. Keep the third for the last two weeks.'}</p><ul class="list ${LV[LVU]}">${ix.filter(e => e.level === LVU).map(e => { const v = verdict(e.id, LVU), n = MODS.filter(m => best(e.id, m)).length; return html`<li><a href="#mock-${e.id}">${badge(LVU)}<span class="grow"><b lang="de">${e.title}</b><span>${v.all ? (v.pass ? 'Passed' : 'Not passed yet') : n ? `${n} of 4 parts done` : 'Not started'}</span></span>${icon('next')}</a></li>`; })}</ul>
  <h2>Exam workshops</h2><p class="mute">Each one teaches one task: how it works, how to use the minutes, a worked example, the traps. They are steps of the lessons, and you can open them here at any time.</p><ul class="list">${W.map(l => html`<li><a href="#station-${l.n}-lesson-${l.xw[0]}"><span class="grow"><b>${inline(l.xw[1])}</b><span>Unit ${l.n}</span></span>${(S.st[l.n]?.ls || 0) >> l.xw[0] & 1 ? html`<span class="done-i">${icon('check')}<span class="sr">done</span></span>` : icon('next')}</a></li>`)}</ul>
  <h2>${f.name}</h2><p>${inline(f.who)}</p><ul class="tilesc parts">${f.rows.map((r, i) => html`<li><section class="tilec">${pic(MPIC[MODS[i]])}<div><h3 lang="de">${r[0]}</h3><p>${r[1]}, ${r[2]} points</p></div><ul>${r[3].map(x => html`<li>${inline(x)}</li>`)}</ul></section></li>`)}</ul><div class="note"><p><b>To pass:</b> ${inline(f.pass)}</p><p>${inline(f.dict)}</p></div>
  ${f.tips ? html`<h2>How to work through each part</h2>${Object.entries(f.tips).map(([k, t]) => html`<details class="note"><summary><b lang="de">${k}</b></summary><div class="md" style="margin-top:10px">${md(t)}</div></details>`)}` : ''}
  <h2>Rules on the day</h2>${I.rules.map(r => html`<details class="note"><summary><b>${r.title}</b></summary><ul style="margin-top:10px">${r.items.map(x => html`<li>${inline(x)}</li>`)}</ul></details>`)}
  <h2>Official material</h2><p>This course’s papers are original and follow the published format. Also do the free official papers, because nothing replaces the real thing.</p><ul>${I.sources.map(([t, u]) => html`<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`)}</ul><p class="small mute">Exam rules change. Check osd.at and your exam centre before you register.</p>`);
}
async function paper(box, e) {
  await loadPics();
  const lv = e.level, v = verdict(e.id, lv), T = { lesen: e.time[0], hoeren: e.time[1], schreiben: e.time[2], sprechen: e.sprechen.reduce((a, t) => a + t.time, 0) };
  put(box, html`${head(e.title, 'Do the parts in any order. For the full experience, take all written parts in one sitting.', ['exam-' + lv.toLowerCase(), 'Exam'])}<ul class="tilesc four ${LV[lv]}">${MODS.map(m => { const b = best(e.id, m), run = S.run?.key === e.id + ':' + m; return html`<li><a class="tilec" href="#mock-${e.id}-${m}">${pic(MPIC[m])}<span style="color:inherit"><b lang="de">${MN[m]}</b><span>${run ? 'In progress' : b ? `${f1(b.pts)} of ${MAX[lv][m]} points on ${fmtDate(dayKey(new Date(b.ts)))}` : `${T[m]} minutes, ${MAX[lv][m]} points`}</span></span>${b ? bar(b.pts / MAX[lv][m]) : ''}</a></li>`; })}</ul>
  ${v.all ? html`<div class="note ${v.pass ? 'ok' : 'warn'}"><p><b>${v.pass ? 'Passed under exam rules.' : 'Not passed yet.'}</b> ${v.total != null ? `${f1(v.total)} of ${lv === 'B2' || lv === 'A1' ? 100 : 90} points, ${f1(v.w)} of them written.` : 'Each module needs 60 points.'} Writing and speaking scores are estimates.</p></div>` : html`<p class="mute">You’ll see an overall result once all four parts have a score.</p>`}`);
}
// ---------- one module
const seeded = (arr, s) => [...arr].map(x => [parseInt(hash(s + x), 36), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
async function module(box, e, mod) {
  const key = e.id + ':' + mod, secs = e[mod], lv = e.level, mins = mod === 'sprechen' ? 0 : e.time[MODS.indexOf(mod)];
  if (S.run?.key === key && mod !== 'sprechen') return work(box, e, mod, secs);
  const b = best(e.id, mod);
  put(box, html`${head(MN[mod], e.title, ['mock-' + e.id, e.title])}<ul>${{ lesen: ['Work through all tasks in one go. You can jump between them.', 'There are no hints until you hand in.'], hoeren: ['Each recording plays as often as in the real exam: once or twice.', 'You can’t pause or rewind in exam mode. Read the questions first.'], schreiben: ['Write all texts within the time.', 'No dictionary at B1. At B2 a paper dictionary is allowed.'], sprechen: ['In the real exam you have 15 minutes to prepare all tasks.', 'Record yourself, then score each task.'] }[mod].map(x => html`<li>${x}</li>`)}</ul>
  <div class="row"><button class="btn pri" data-m="exam">${mod === 'sprechen' ? 'Start' : `Start exam mode, ${mins} minutes`}</button>${mod === 'sprechen' || mod === 'schreiben' ? '' : html`<button class="btn" data-m="practice">Practise without a clock</button>`}</div>${b ? html`<p class="mute">Last result: ${f1(b.pts)} of ${MAX[lv][mod]} points.</p>` : ''}`);
  on(box, 'click', '[data-m]', t => { if (mod === 'sprechen') return oral(box, e); S.run = { key, mode: t.dataset.m, left: mins * 60, ans: {}, used: {} }; save(true); work(box, e, mod, secs); });
}
const lab = (s, v) => s.rflabels ? s.rflabels[v === 'R' ? 0 : 1] : v === 'R' ? 'Richtig' : 'Falsch';
// Flatten a section to answerable items: [{id, kind, ...}]
function radios(id, opts, val, rev, right) { return html`<div role="radiogroup">${opts.map(([v, l]) => html`<label class="rad ${rev ? v === right ? 'right' : v === val ? 'wrong' : '' : ''}"><input type="radio" name="${id}" value="${v}" ${v === val ? raw('checked') : ''} ${rev ? raw('disabled') : ''}><span lang="de">${l}</span>${rev && v === right ? html`<span class="sr">correct answer</span>` : ''}</label>`)}</div>`; }
const expl = (x, rev) => rev && x.e ? html`<p class="small mute" lang="de">${inline(x.e)}</p>` : '';
function item(kind, x, id, s, ans, rev, no) {
  const v = ans[id], q = html`<p lang="de">${no ? html`<span class="mute num">${no}. </span>` : ''}${x.who && kind === 'jn' ? html`<b>${x.who}</b><br>` : ''}${inline(x.q)}</p>`;
  if (kind === 'rf') return html`<div class="item" data-i="${id}">${q}${radios(id, [['R', lab(s, 'R')], ['F', lab(s, 'F')]], v, rev, x.a)}${expl(x, rev)}</div>`;
  if (kind === 'jn') return html`<div class="item" data-i="${id}">${q}${radios(id, [['J', 'Ja'], ['N', 'Nein']], v, rev, x.a)}${expl(x, rev)}</div>`;
  if (kind === 'mc') return html`<div class="item" data-i="${id}">${q}${radios(id, seeded([x.a, ...x.w], id).map(o => [o, o]), v, rev, x.a)}${expl(x, rev)}</div>`;
  if (kind === 'who') return html`<div class="item" data-i="${id}">${q}${radios(id, s.who.map((w, i) => ['abc'[i], w]), v, rev, x.a)}${expl(x, rev)}</div>`;
  if (kind === 'sel') { const o = s.ads ? [...s.ads.map(a => a[0]), ...(s.items.some(i => i.a === '0') ? ['0'] : [])] : s.heads.map(h => h[0]); return html`<div class="item" data-i="${id}">${q}<label class="sr" for="${id}">Answer</label><select id="${id}" name="${id}" ${rev ? raw('disabled') : ''}><option value="">–</option>${o.map(k => html`<option value="${k}" ${k === v ? raw('selected') : ''}>${k === '0' ? '0 (keine)' : k}</option>`)}</select>${rev ? v === x.a ? html` <b style="color:var(--ok)">Richtig</b>` : html` <b style="color:var(--bad)">Richtig ist ${x.a}</b>` : ''}${expl(x, rev)}</div>`; }
  if (kind === 'note') { const j = rev && okText(v, x.a); return html`<div class="item" data-i="${id}"><label><span lang="de"><b>${x.q}</b></span><br><input name="${id}" value="${v || ''}" lang="de" autocomplete="off" ${rev ? raw('disabled') : ''} class="${rev ? j ? 'right' : 'wrong' : ''}" style="margin-top:6px"></label>${rev && !j ? html` <b style="color:var(--bad)" lang="de">${x.a[0]}</b>` : ''}</div>`; }
}
const okText = (v, alts) => { const j = judge(String(v || ''), alts.map(String)); return j === 'ok' || j === 'case' || alts.some(a => String(a).replace(/[\s.:,]/g, '').toLowerCase() === String(v || '').replace(/[\s.:,]/g, '').toLowerCase()); };
const KIND = { rf: 'rf', jn: 'jn', who: 'who', match: 'sel', head: 'sel', notes: 'note' };
// Returns [html, items[[id, isRight(ans) -> 0..1, weight]]]
function section(s, si, ans, rev, listen) {
  const its = [], push = (x, id, kind) => its.push([id, a => kind === 'note' ? +okText(a[id], x.a) : +(a[id] === x.a), 1]); let no = 0;
  const one = (x, id, kind) => { push(x, id, kind); return item(kind, x, id, s, ans, rev, ++no); };
  const intro = html`<h2 lang="de">Aufgabe ${si + 1}${s.title && s.type !== 'gaps' && s.type !== 'cut' ? '' : ''}</h2><p lang="de">${inline(s.intro)}</p>${s.lead ? html`<p lang="de">${inline(s.lead)}</p>` : ''}`;
  const aud = (k) => html`<div data-aud="${k}"></div>`; const text = t => html`<div class="txt paper" lang="de">${md(t)}</div>`;
  let body = '';
  if (s.type === 'h1') body = s.texts.map((t, k) => html`<h3 lang="de">Text ${k + 1}</h3>${aud(`${si + 1}-${k + 1}`)}${t.items.map((x, i) => one(x, `q${si}-${k}-${i}`, x.k))}`);
  else if (s.type === 'mc' && s.parts) body = s.parts.map((p, k) => html`${p.title ? html`<h3 lang="de">${p.title}</h3>` : ''}${text(p.text)}${p.items.map((x, i) => one(x, `q${si}-${k}-${i}`, 'mc'))}`);
  else if (s.type === 'mc' || KIND[s.type] && !['match', 'head'].includes(s.type)) body = html`${s.title ? html`<h3 lang="de">${s.title}</h3>` : ''}${s.text ? text(s.text) : ''}${listen ? aud(si + 1) : ''}${s.question ? html`<p lang="de"><b>${s.question}</b></p>` : ''}${s.items.map((x, i) => one(x, `q${si}-${i}`, KIND[s.type] || 'mc'))}`;
  else if (s.type === 'match') body = html`<div class="ads" lang="de">${s.ads.map(([k, t, x]) => html`<div class="ad"><b>${k}) ${t}</b>${inline(x)}</div>`)}</div>${s.items.map((x, i) => one(x, `q${si}-${i}`, 'sel'))}`;
  else if (s.type === 'head') body = html`<ul style="list-style:none;padding:0" lang="de">${s.heads.map(([k, t]) => html`<li><b>${k}</b> ${t}</li>`)}</ul>${s.items.map((x, i) => one(x, `q${si}-${i}`, 'sel'))}`;
  else if (s.type === 'cut') { let k = 0; body = html`<div class="cut" lang="de">${s.lines.map(l => { if (l.length < 2) return html`<div><span>${inline(l[0])}</span></div>`; const id = `q${si}-${k++}`, r = okText(ans[id], [l[1], ...(l[3] || [])]); its.push([id, a => +okText(a[id], [l[1], ...(l[3] || [])]), 1]); return html`<div><span>${inline(l[0])}</span><span style="white-space:nowrap"><input class="gap ${rev ? r ? 'right' : 'wrong' : ''}" name="${id}" value="${ans[id] || ''}" aria-label="Missing part, line ${k}" autocomplete="off" autocapitalize="off" spellcheck="false" ${rev ? raw('disabled') : ''}>${rev && !r ? html`<b style="color:var(--bad)">${l[1]}</b>` : ''}${l[2]}</span></div>`; })}</div>`; }
  else if (s.type === 'gaps') { let k = 0; const p = s.text.split('{}'); body = html`<div class="txt paper" lang="de" style="white-space:pre-line;line-height:2.3">${p.map((t, i) => { if (i === p.length - 1) return html`<span>${inline(t)}</span>`; const id = `q${si}-${k}`, al = s.a[k], r = okText(ans[id], al); k++; its.push([id, a => +okText(a[id], al), 1]); return html`<span>${inline(t)}</span><input class="gap ${rev ? r ? 'right' : 'wrong' : ''}" name="${id}" value="${ans[id] || ''}" aria-label="Gap ${k}" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:13ch" ${rev ? raw('disabled') : ''}>${rev && !r ? html`<b style="color:var(--bad)">${al.join(' / ')}</b>` : ''}`; })}</div>`; }
  else if (s.type === 'table') body = html`${aud(si + 1)}<div class="scroll"><table lang="de"><thead><tr><th></th>${s.cols.map(c => html`<th>${c}</th>`)}</tr></thead><tbody>${s.rows.map((r, i) => html`<tr><th style="font-weight:500">${r.q}</th>${s.cols.map((c, j) => { if (!r.opt) { const id = `q${si}-${i}-${j}`, ok = okText(ans[id], [String(r.a[j])]); its.push([id, a => +okText(a[id], [String(r.a[j])]), 1]); return html`<td><input name="${id}" inputmode="decimal" value="${ans[id] || ''}" aria-label="${r.q}, ${c}" autocomplete="off" style="width:84px" class="${rev ? ok ? 'right' : 'wrong' : ''}" ${rev ? raw('disabled') : ''}>${rev && !ok ? html` <b style="color:var(--bad)">${r.a[j]}</b>` : ''}</td>`; } return html`<td>${r.opt.map((o, q) => { const id = `q${si}-${i}-${j}-${q}`, on_ = !!ans[id], ok = on_ === !!r.a[j][q]; its.push([id, a => +(!!a[id] === !!r.a[j][q]), 1]); return html`<label class="rad ${rev ? ok ? 'right' : 'wrong' : ''}" style="padding:4px 0"><input type="checkbox" name="${id}" ${on_ ? raw('checked') : ''} ${rev ? raw('disabled') : ''}><span>${o}${rev && !ok ? r.a[j][q] ? ' (ja)' : ' (nein)' : ''}</span></label>`; })}</td>`; })}</tr>`)}</tbody></table></div>`;
  return [html`<section data-s="${si}">${intro}${body}</section>`, its];
}
function wireAudio(box, e, s, si, free, used, onUse) {
  $$('[data-aud]', box).forEach(h => {
    const k = h.dataset.aud; if (!(k === String(si + 1) || k.startsWith(si + 1 + '-'))) return; const lines = (s.audio || s.texts[+k.split('-')[1] - 1].audio), left = (s.plays || 1) - (used[k] || 0);
    if (free) { const d = document.createElement('details'); d.innerHTML = String(html`<summary>Transcript</summary><ol class="lines" lang="de">${lines.map(([w, , t]) => html`<li style="display:block"><span class="who">${w}</span>${t}</li>`)}</ol>`); player(h, { pack: 'x-' + e.id, id: k, lines: lines.map(l => l[2]), listEl: $('ol', d) }); h.after(d); }
    else if (left > 0) player(h, { pack: 'x-' + e.id, id: k, plays: left, lines: lines.map(l => l[2]), onPlay: () => onUse(k) }); else put(h, html`<div class="note">This recording has been played.</div>`);
  });
}
export const scoreOf = (lv, mod, secs, ans) => {
  const parts = secs.map((s, i) => { const [, its] = section(s, i, ans, true, mod === 'hoeren'); const r = its.reduce((a, [, f, w]) => a + f(ans) * w, 0), n = its.reduce((a, x) => a + x[2], 0); return { r, n, w: s.pts || 0 }; });
  const R = parts.reduce((a, p) => a + p.r, 0), N = parts.reduce((a, p) => a + p.n, 0), pts = lv === 'B1' ? Math.round(R / N * 100) : Math.round(parts.reduce((a, p) => a + p.r / p.n * p.w, 0) * 2) / 2;
  return { parts, pts, R, N };
};
function work(box, e, mod, secs) {
  document.body.classList.add('focus'); const run = S.run, lv = e.level, isExam = run.mode === 'exam', listen = mod === 'hoeren'; let iv = 0;
  const bar_ = html`<div class="exbar l6"><h1 lang="de">${MN[mod]}<span class="hide-s">, ${e.title}</span></h1>${isExam ? html`<span class="clock" role="timer">${mmss(run.left)}</span>` : html`<span style="margin-left:auto">Practice</span>`}<button class="btn" data-end>Hand in</button></div>`;
  if (mod === 'schreiben') return writing(box, e, secs, bar_, run);
  put(box, html`${bar_}<p class="sr"><a href="#mock-${e.id}">Exam</a></p><form autocomplete="off">${secs.map((s, i) => section(s, i, run.ans, false, listen)[0])}</form>${mod === 'lesen' && lv === 'B2' ? keysRow() : ''}<div class="row"><button class="btn pri" data-end>Hand in</button><button class="btn plain" data-quit>Stop without a result</button></div>`);
  const form = $('form', box); form.onsubmit = x => x.preventDefault();
  form.addEventListener('input', x => { const t = x.target; if (!t.name) return; run.ans[t.name] = t.type === 'checkbox' ? t.checked ? 1 : 0 : t.value; save(); });
  if (listen) secs.forEach((s, i) => wireAudio(box, e, s, i, !isExam, run.used, k => { run.used[k] = (run.used[k] || 0) + 1; save(); }));
  const end = async force => {
    if (!force) { const blank = secs.flatMap((s, i) => section(s, i, run.ans, false, listen)[1]).filter(([id]) => !/-\d+-\d+-\d+$/.test(id) && !run.ans[id]).length; if (blank && await ask('Hand in now?', `${plural(blank, 'answer')} still empty. Wrong answers cost nothing, so guess.`, [['n', 'Keep working', 'pri'], ['y', 'Hand in']]) !== 'y') return; }
    clearInterval(iv); stop(); const r = scoreOf(lv, mod, secs, run.ans); S.ex.push({ id: `${e.id}:${mod}:${Date.now()}`, exam: e.id, mod, ts: Date.now(), pts: r.pts, max: MAX[lv][mod], mode: run.mode }); S.run = null; save(true); mark('exam'); document.body.classList.remove('focus'); review(box, e, mod, secs, run.ans, r);
  };
  iv = clock(box, run, isExam, () => { toast('Time is up.'); end(true); }); onLeave(() => { clearInterval(iv); save(true); });
  on(box, 'click', '[data-end]', () => end(false)); on(box, 'click', '[data-quit]', async () => { if (await ask('Stop this part?', 'Your answers are discarded.', [['n', 'Keep working', 'pri'], ['y', 'Stop']]) === 'y') { clearInterval(iv); S.run = null; save(true); go('mock-' + e.id); } });
}
function clock(box, run, on_, up) { if (!on_) return 0; let last = Date.now(); return setInterval(() => { const n = Date.now(); run.left -= (n - last) / 1000; last = n; const c = $('.clock', box); if (c) c.textContent = mmss(run.left); if (Math.round(run.left) % 10 === 0) save(); if (run.left <= 0) up(); }, 1000); }
function review(box, e, mod, secs, ans, r) {
  const lv = e.level, max = MAX[lv][mod], min = MIN[lv][mod], ok = min ? r.pts >= min : r.pts / max >= .5; scrollTo(0, 0);
  put(box, html`${head(`${MN[mod]}: ${f1(r.pts)} of ${max} points`, `${ok ? 'Enough to pass this part.' : 'Below the minimum for this part.'} ${r.R} of ${r.N} answers right.`, ['mock-' + e.id, e.title])}<div class="scroll"><table class="num" style="width:100%"><tbody>${r.parts.map((p, i) => html`<tr><td lang="de">Aufgabe ${i + 1}</td><td style="width:50%">${bar(p.r / p.n)}</td><td class="r">${p.r} / ${p.n}</td></tr>`)}</tbody></table></div>
  ${lv === 'B2' && mod === 'lesen' && (r.parts[2].r + r.parts[3].r) / 20 < .7 ? html`<div class="note warn"><p><b>Tasks 3 and 4 are half of the reading score.</b> Train them daily: <a href="#drill-cut">cut-off text</a> and <a href="#drill-gaps">missing words</a>.</p></div>` : ''}
  <h2>Review</h2><p>For every mistake, find the sentence in the text${mod === 'hoeren' ? ' or recording' : ''} that proves the right answer.</p><form>${secs.map((s, i) => section(s, i, ans, true, mod === 'hoeren')[0])}</form><div class="row"><a class="btn pri" href="#mock-${e.id}">Back to the paper</a></div>`);
  if (mod === 'hoeren') secs.forEach((s, i) => wireAudio(box, e, s, i, true, {}, () => { }));
}
function writing(box, e, secs, bar_, run) {
  const lv = e.level; let iv = 0;
  put(box, html`${bar_}${secs.map((t, i) => html`<section><h2 lang="de">${t.title}</h2>${t.form ? html`<div class="txt" lang="de">${md(t.form)}</div>${t.items.map((x, k) => item('note', x, `f${i}-${k}`, t, run.ans, false))}` : html`<div class="txt" lang="de">${md(t.prompt)}<ul>${(t.points || []).map(p => html`<li>${inline(p)}</li>`)}</ul>${t.hint ? html`<p class="small mute">${t.hint}</p>` : ''}</div><label class="sr" for="w${i}">Your text</label><textarea id="w${i}" name="w${i}" rows="10" lang="de" spellcheck="false">${run.ans['w' + i] || ''}</textarea><p class="num mute" data-c="${i}"></p>`}</section>`)}${keysRow()}<div class="row"><button class="btn pri" data-end>Hand in</button></div>`);
  const cnt = () => secs.forEach((t, i) => { const p = $(`[data-c="${i}"]`, box); if (p) p.textContent = `${wordCount(run.ans['w' + i] || '')} of about ${t.words} words`; }); cnt();
  box.oninput = x => { if (x.target.name) { run.ans[x.target.name] = x.target.value; save(); cnt(); } };
  const end = async force => {
    if (!box.isConnected) return; if (!force && await ask('Hand in now?', 'You can’t change the texts afterwards.', [['n', 'Keep writing', 'pri'], ['y', 'Hand in']]) !== 'y') return;
    clearInterval(iv); box.oninput = null; document.body.classList.remove('focus'); S.run = null; secs.forEach((t, i) => { if (!t.form) S.drafts[`ex-${e.id}-${i}`] = run.ans['w' + i] || ''; }); save(true); mark('exam'); scrollTo(0, 0);
    const sc = secs.map((t, i) => t.form ? t.items.filter((x, k) => okText(run.ans[`f${i}-${k}`], x.a)).length / t.items.length : null);
    put(box, html`${head('Schreiben: score your texts', 'Get examiner feedback or assess each text yourself. The result counts once every text has a score.', ['mock-' + e.id, e.title])}<div class="note" data-tot></div>${secs.map((t, i) => html`<section><h2 lang="de">${t.title}</h2>${t.form ? html`${t.items.map((x, k) => item('note', x, `f${i}-${k}`, t, run.ans, true))}` : html`<div data-e="${i}"></div>`}</section>`)}`);
    const id = `${e.id}:schreiben:${Date.now()}`, tot = () => { const open = sc.filter(x => x == null).length, fail = lv === 'B2' ? secs.filter((t, i) => wordCount(run.ans['w' + i] || '') < t.words / 2).length : 0, pts = Math.round(secs.reduce((a, t, i) => a + (lv === 'B2' && wordCount(run.ans['w' + i] || '') < t.words / 2 ? 0 : (sc[i] || 0) * t.pts), 0) * 2) / 2; put($('[data-tot]', box), html`<p>${open ? `${plural(open, 'text')} still to score.` : html`<b>${f1(pts)} of ${MAX[lv].schreiben} points.</b> An estimate.`}${fail ? ` ${plural(fail, 'text')} under half the length, which scores zero.` : ''}</p>`); if (!open) { const o = { id, exam: e.id, mod: 'schreiben', ts: Date.now(), pts, max: MAX[lv].schreiben, mode: 'exam' }, k = S.ex.findIndex(x => x.id === id); k < 0 ? S.ex.push(o) : S.ex[k] = o; save(); } }; tot();
    for (const [i, t] of secs.entries()) if (!t.form) { const h = $(`[data-e="${i}"]`, box); if (h) await editor(h, { ...t, id: `ex-${e.id}-${i}`, level: lv, title: `${e.title}, ${t.title}`, onDone: p => { if (p != null) { sc[i] = p / 100; tot(); } } }); }
  };
  iv = clock(box, run, true, () => { toast('Time is up.'); end(true); }); onLeave(() => { clearInterval(iv); }); on(box, 'click', '[data-end]', () => end(false));
}
async function oral(box, e) {
  const lv = e.level, T = e.sprechen, sc = T.map(() => null), id = `${e.id}:sprechen:${Date.now()}`, scale = MAX[lv].sprechen / T.reduce((a, t) => a + t.pts, 0);
  put(box, html`${head('Sprechen', e.title, ['mock-' + e.id, e.title])}<div class="note" data-tot></div><div data-prep></div>${T.map((t, i) => html`<section><h2 lang="de">${t.title}</h2><div data-e="${i}"></div></section>`)}`);
  let left = 900, iv = 0; const p = $('[data-prep]', box); put(p, html`<div class="row"><button class="btn">Start 15 minutes of preparation</button><span class="num" style="font-size:22px;font-weight:600"></span></div>`); $('button', p).onclick = b => { if (iv) { clearInterval(iv); iv = 0; b.target.textContent = 'Continue preparation'; return; } b.target.textContent = 'Stop preparation'; iv = setInterval(() => { left--; $('span', p).textContent = mmss(left); if (left <= 0) { clearInterval(iv); toast('Preparation is over. Start with task 1.'); } }, 1000); }; onLeave(() => clearInterval(iv));
  const tot = () => { const open = sc.filter(x => x == null).length, pts = Math.round(sc.reduce((a, x, i) => a + (x || 0) * T[i].pts * scale, 0) * 2) / 2; put($('[data-tot]', box), html`<p>${open ? `Record each task, then assess it. ${plural(open, 'task')} still to score.` : html`<b>${f1(pts)} of ${MAX[lv].sprechen} points.</b> An estimate from your own or Claude’s assessment.`}</p>`); if (!open) { const o = { id, exam: e.id, mod: 'sprechen', ts: Date.now(), pts, max: MAX[lv].sprechen, mode: 'exam' }, k = S.ex.findIndex(x => x.id === id); k < 0 ? S.ex.push(o) : S.ex[k] = o; save(); mark('exam'); } }; tot();
  for (const [i, t] of T.entries()) { const h = $(`[data-e="${i}"]`, box); if (h) await talkBox(h, { ...t, id: `${e.id}-${i}`, level: lv, seconds: t.time * 60, onScore: x => { sc[i] = x; tot(); } }); }
}
