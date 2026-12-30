import { $, html, put, icon, esc, levelOf } from './ui.js';
import { S, C, boot, connect, onChange, setStrand } from './store.js';
import { stop, warm } from './audio.js';
import { closeGloss } from './gloss.js';
import { current } from './course.js';
import { hideDone } from './agenda.js';
import { N } from './phone.js';
const NAV = [['today', 'Today'], ['map', 'Course plan'], ['practice', 'Practice'], ['exam', 'Exam'], ['library', 'Library'], ['progress', 'Progress'], ['setup', 'Settings']];
const TABS = [['today', 'Today'], ['map', 'Course'], ['practice', 'Practice'], ['exam', 'Exam'], ['more', 'More']];
const MOD = { today: 'today', map: 'map', station: 'lesson', words: 'words', grammar: 'grammar', topic: 'grammar', genus: 'gender', drills: 'drills', drill: 'drills', input: 'input', text: 'input', write: 'write', speak: 'speak', exam: 'exam', mock: 'exam', library: 'library', ref: 'library', progress: 'progress', setup: 'setup', placement: 'setup', practice: 'today', more: 'today' };
const TAB = { station: 'map', words: 'practice', grammar: 'practice', topic: 'practice', genus: 'practice', drills: 'practice', drill: 'practice', input: 'practice', text: 'practice', write: 'practice', speak: 'practice', mock: 'exam', library: 'more', ref: 'more', progress: 'more', setup: 'more', placement: 'more' };
const STRAND = { input: 'in', text: 'in', write: 'out', speak: 'out', mock: 'in', drill: 'flu', genus: 'flu' };
let leave = [];
export const onLeave = f => leave.push(f);
export const go = h => { if (location.hash.slice(1) === h) route(); else location.hash = h; };
function nav(name) {
  const t = TAB[name] || name, cur = t === 'more' ? { ref: 'library', placement: 'setup' }[name] || name : t;
  put($('#side'), html`<a class="brand" href="#today"><img src="icon.svg" alt="" width="32" height="32">UltimaGerman</a>${NAV.map(([k, l]) => html`<a class="nv ${k === 'setup' ? 'low' : ''}" href="#${k}" ${cur === k ? 'aria-current=page' : ''}>${icon(k)}<span>${l}</span></a>`)}<claude-share></claude-share>`);
   put($('#tabs'), html`${TABS.map(([k, l]) => html`<a href="#${k}" ${t === k ? 'aria-current=page' : ''}>${icon(k)}${l}</a>`)}`);
}
let run = 0, shown = false; const LVC = { A1: 'l1', A2: 'l2', B1: 'l3', B2: 'l4' };
export async function route() {
  let h = decodeURIComponent(location.hash.slice(1)) || 'today'; if (h === 'main') return;
  let [name, ...rest] = h.split('-'); if (!MOD[name]) { name = 'today'; rest = []; }
  if (!S.set.ready && name !== 'placement') { if (name !== 'setup' || rest[0] !== 'first') rest = ['first']; name = 'setup'; }
  const me = ++run; shown = S.set.ready; leave.forEach(f => { try { f(); } catch (e) { console.error(e); } }); leave = []; stop(); closeGloss(); hideDone(); setStrand(STRAND[name] || 'stu'); document.body.className = S.set.ready ? LVC[levelOf(current())] : name === 'setup' ? 'l1 focus intro' : 'l1 focus'; nav(name);
  const m = $('#main');
  try {
    const mod = await import(`./${MOD[name]}.js`); if (me !== run) return;
    const box = document.createElement('div'); await mod.render(box, name, rest); if (me !== run) return;
    m.replaceChildren(box); mod.after?.(box); scrollTo(0, 0); for (const x of box.querySelectorAll('.scroll')) if (x.scrollWidth > x.clientWidth) x.tabIndex = 0; if (S.set.ready) m.focus({ preventScroll: true });
    document.title = (name === 'today' ? 'Today' : $('h1', box)?.textContent || 'Course') + ' | UltimaGerman';
  } catch (e) { console.error(e); if (me === run) put(m, html`<h1>This page didn’t load</h1><p class="lead">Part of the course couldn’t be fetched. Your progress is safe.</p><p class="small mute">${esc(e.message || e)}</p><div class="row"><button class="btn pri" data-retry>Try again</button><a class="btn" href="#today">Go to Today</a></div>`); $('[data-retry]', m)?.addEventListener('click', route); }
}
document.addEventListener('click', e => { if (e.target.closest('[data-skip]')) { e.preventDefault(); $('#main').focus(); } });
const start = d => {
  boot(d); route(); addEventListener('hashchange', route); connect(); warm();
  onChange(synced => { const n = location.hash.slice(1).split('-')[0] || 'today'; nav(MOD[n] ? n : 'today'); if (synced === true && S.set.ready && (!shown || /^(today|map|progress|setup)$/.test(n))) route(); });
};
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ s: S, c: C }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
window.ugBack = () => { const d = $('#dlg'), q = $('[data-quit]'); if (d.open) d.close(); else if (!$('#gloss').hidden) closeGloss(); else if (q) q.click(); else return false; return true; }; // back button of the phone
if (!window.claude && !N && 'serviceWorker' in navigator && /^https:|localhost|127\.0/.test(location.origin)) navigator.serviceWorker.register('sw.js').catch(() => { });
