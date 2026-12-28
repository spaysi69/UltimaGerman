import { html, raw, badge, levelOf, LV, U, icon, head } from './ui.js';
import { S } from './store.js';
import { load } from './data.js';
import { isDone, current, partsDone, last } from './course.js';
// Station positions on an octilinear network
const PTS = (() => {
  const p = {}, put = (a, b, x, y, dx, dy) => { for (let n = a, i = 0; n <= b; n++, i++) p[n] = [x + dx * i, y + dy * i]; };
  put(1, 8, 50, 60, 84, 0);                 // U1 east
  put(9, 14, 722, 60, 0, 0); for (let i = 0; i < 10; i++) p[9 + i] = i < 3 ? [722, 60 + 66 * i] : [722 - 74 * (i - 2), 192]; // U2 south then west
  p[9] = [722, 126]; p[10] = [722, 192]; for (let i = 0; i < 8; i++) p[11 + i] = [722 - 74 * (i + 1), 192];
  for (let i = 0; i < 12; i++) p[19 + i] = i < 2 ? [130, 192 + 64 * (i + 1)] : [130 + 66 * (i - 1), 320]; // U3
  for (let i = 0; i < 12; i++) p[31 + i] = i < 2 ? [856, 320 + 64 * (i + 1)] : [856 - 66 * (i - 1), 448]; // U4
  return p;
})();
export async function render(box) {
  const L = await load('lessons'), cur = current(), G = { A1: [1, 8], A2: [9, 18], B1: [19, 30], B2: [31, 42] };
  const line = (lv, extra = []) => { const [a, b] = G[lv], pts = [...extra, ...Array.from({ length: b - a + 1 }, (_, i) => PTS[a + i])]; return raw(`<polyline points="${pts.map(p => p.join()).join(' ')}" fill="none" stroke="var(--${LV[lv]})" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>`); };
  const dot = n => { const [x, y] = PTS[n], l = LV[levelOf(n)], d = isDone(n), w = n === cur; return raw(`<a href="#station-${n}" class="${l}" aria-label="Station ${n}, ${L[n - 1].title.replace(/"/g, '')}${d ? ', done' : ''}"><circle cx="${x}" cy="${y}" r="24" fill="transparent"/>${w ? `<circle cx="${x}" cy="${y}" r="24" fill="none" class="cur" stroke-width="4"/>` : ''}<circle class="st ${d ? 'dn' : ''}" cx="${x}" cy="${y}" r="17" style="--c:var(--${l})"/><text x="${x}" y="${y + 6}" text-anchor="middle" class="${d ? 'dnt' : ''}">${n}</text></a>`); };
  const ex = (x, y, lv, id, tx, ty, an = 'start') => raw(`<a href="#mock-${id}" class="l6" aria-label="Exam ${lv}"><rect x="${x - 19}" y="${y - 19}" width="38" height="38" rx="5" fill="var(--l6)"/><text x="${x}" y="${y + 6}" text-anchor="middle" style="fill:#fff">${lv}</text></a>`);
  box.innerHTML = String(html`${head('Course map', S.set.target === 'B1' ? 'Three lines, 30 stations, and an exam at the end of each line.' : 'Four lines, 42 stations, and an exam at the end of each line.')}
  <div class="netwrap"><svg class="net" viewBox="0 0 960 500" role="group" aria-label="Network map">
  ${line('A1')}${line('A2', [PTS[8], [722, 60]])}${line('B1', [PTS[18]])}${line('B2', [PTS[30]])}
  <line x1="668" y1="60" x2="668" y2="112" stroke="var(--l6)" stroke-width="6"/><line x1="130" y1="192" x2="60" y2="192" stroke="var(--l6)" stroke-width="6"/><line x1="790" y1="320" x2="916" y2="320" stroke="var(--l6)" stroke-width="6"/><line x1="196" y1="448" x2="110" y2="448" stroke="var(--l6)" stroke-width="6"/>
  ${Array.from({ length: 42 }, (_, i) => dot(i + 1))}
  ${ex(668, 118, 'A1', 'a1-1')}${ex(56, 192, 'A2', 'a2-1')}${ex(920, 320, 'B1', 'b1-1')}${ex(104, 448, 'B2', 'b2-1')}
  <text x="50" y="26">Line U1 to A1</text><text x="560" y="166" >Line U2 to A2</text><text x="196" y="292">Line U3 to B1</text><text x="660" y="420">Line U4 to B2</text></svg></div>
  ${Object.entries(G).filter(([lv]) => lv !== 'B2' || last() > 30).map(([lv, [a, b]]) => html`<details class="lsec ${LV[lv]}" ${cur >= a && cur <= b ? 'open' : ''}><summary class="linehead">${badge(lv)}<h2>${{ A1: 'First conversations', A2: 'Everyday life', B1: 'Study, work, society', B2: 'Argue, analyse, nuance' }[lv]}</h2><span class="mute num">${(k => k === b - a + 1 ? 'done' : k ? `${k} of ${b - a + 1} done` : `${b - a + 1} stations`)(L.slice(a - 1, b).filter(l => isDone(l.n)).length)}</span>${icon('next')}</summary><ol class="stops">${L.slice(a - 1, b).map(l => html`<li class="${isDone(l.n) ? 'dn' : ''} ${l.n === cur ? 'cur' : ''}"><a href="#station-${l.n}"><span class="dot">${isDone(l.n) ? icon('check') : l.n}</span><img src="img/t${l.n}.jpg" alt="" loading="lazy" width="84" height="58"><span><b lang="de">${l.title}</b>${l.n === cur || partsDone(l.n) && !isDone(l.n) ? html`<br><span class="small mute">${[l.n === cur && 'You are here', partsDone(l.n) && `${partsDone(l.n)} of 5 parts done`].filter(Boolean).join(', ')}</span>` : ''}</span></a></li>`)}<li class="l6"><a href="#mock-${lv.toLowerCase()}-1"><span class="dot" style="border-radius:12px;background:var(--line);color:var(--online)">${icon('exam')}</span><span class="noimg" style="display:grid;place-items:center;font:700 22px var(--sign);background:var(--line);color:var(--online)">${lv}</span><b>${lv === 'A1' || lv === 'A2' ? `Checkpoint ${lv}` : `Mock exams ${lv}`}</b><span></span></a></li></ol></details>`)}
  <p class="mute small">Stations 1 to 30 follow the 30 lessons of DaF kompakt neu. The book ends at B1, so stations 31 to 42 are this course’s own B2 programme. Titles of stations 1, 2, 5, 8 and 11 couldn’t be checked against the publisher’s contents page.</p>`);
}
