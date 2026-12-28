import { $, html, put, icon, esc, levelOf } from './ui.js';
import { S, C, boot, connect, onChange, setStrand } from './store.js';
import { stop, warm } from './audio.js';
import { due } from './srs.js';
import { closeGloss } from './gloss.js';
import { current } from './course.js';
const NAV = [['today', 'Today'], ['map', 'Course map'], ['words', 'Words'], ['grammar', 'Grammar'], ['drills', 'Drills'], ['input', 'Read and listen'], ['write', 'Write'], ['speak', 'Speak'], ['exam', 'Exam'], ['library', 'Library'], ['progress', 'Progress'], ['setup', 'Set-up']];
const TABS = [['today', 'Today'], ['map', 'Map'], ['practice', 'Practice'], ['exam', 'Exam'], ['more', 'More']];
const MOD = { today: 'today', map: 'map', station: 'lesson', words: 'words', grammar: 'grammar', topic: 'grammar', drills: 'drills', drill: 'drills', input: 'input', text: 'input', write: 'write', speak: 'speak', exam: 'exam', mock: 'exam', library: 'library', ref: 'library', progress: 'progress', setup: 'setup', placement: 'setup', practice: 'today', more: 'today' };
const PARENT = { station: 'map', topic: 'grammar', drill: 'drills', text: 'input', mock: 'exam', ref: 'library', placement: 'setup' };
const TAB = { station: 'map', words: 'practice', grammar: 'practice', topic: 'practice', drills: 'practice', drill: 'practice', input: 'practice', text: 'practice', write: 'practice', speak: 'practice', mock: 'exam', library: 'more', ref: 'more', progress: 'more', setup: 'more', placement: 'more' };
const STRAND = { input: 'in', text: 'in', write: 'out', speak: 'out', mock: 'in', drill: 'flu' };
let leave = [];
export const onLeave = f => leave.push(f);
export const go = h => { if (location.hash.slice(1) === h) route(); else location.hash = h; };
function nav(name) {
  const cur = PARENT[name] || name, d = S.set.ready ? due().length : 0;
  put($('#side'), html`<a class="brand" href="#today">UltimaGerman</a>${NAV.map(([k, l]) => html`<a class="nv" href="#${k}" ${cur === k ? 'aria-current=page' : ''}>${icon(k)}<span>${l}</span>${k === 'words' && d ? html`<span class="cnt">${d}</span>` : ''}</a>`)}`);
  const t = TAB[name] || name; put($('#tabs'), html`${TABS.map(([k, l]) => html`<a href="#${k}" ${t === k ? 'aria-current=page' : ''}>${icon(k)}${l}</a>`)}`);
}
let run = 0; const LVC = { A1: 'l1', A2: 'l2', B1: 'l3', B2: 'l4' };
export async function route() {
  let h = decodeURIComponent(location.hash.slice(1)) || 'today'; if (h === 'main') return;
  let [name, ...rest] = h.split('-'); if (!MOD[name]) { name = 'today'; rest = []; }
  if (!S.set.ready && name !== 'placement') { name = 'setup'; rest = ['first']; }
  const me = ++run; leave.forEach(f => { try { f(); } catch (e) { console.error(e); } }); leave = []; stop(); closeGloss(); setStrand(STRAND[name] || 'stu'); document.body.className = S.set.ready ? LVC[levelOf(current())] : 'l1'; nav(name);
  const m = $('#main');
  try {
    const mod = await import(`./${MOD[name]}.js`); if (me !== run) return;
    const box = document.createElement('div'); await mod.render(box, name, rest); if (me !== run) return;
    m.replaceChildren(box); mod.after?.(box); scrollTo(0, 0); if (S.set.ready) m.focus({ preventScroll: true });
    document.title = ($('h1', box)?.textContent || 'UltimaGerman') + ' · UltimaGerman';
  } catch (e) { console.error(e); if (me === run) put(m, html`<h1>This page didn’t load</h1><p class="lead">Part of the course couldn’t be fetched. Your progress is safe.</p><p class="small mute">${esc(e.message || e)}</p><div class="row"><button class="btn pri" data-retry>Try again</button><a class="btn" href="#today">Go to Today</a></div>`); $('[data-retry]', m)?.addEventListener('click', route); }
}
document.addEventListener('click', e => { if (e.target.closest('[data-skip]')) { e.preventDefault(); $('#main').focus(); } });
const start = d => {
  boot(d); route(); addEventListener('hashchange', route); connect(); warm();
  onChange(synced => { const n = location.hash.slice(1).split('-')[0] || 'today'; nav(MOD[n] ? n : 'today'); if (synced === true && /^(today|map|progress|setup)$/.test(n)) route(); });
};
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ s: S, c: C }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
if (!window.claude && 'serviceWorker' in navigator && /^https:|localhost|127\.0/.test(location.origin)) navigator.serviceWorker.register('sw.js').catch(() => { });
