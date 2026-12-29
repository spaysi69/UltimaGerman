// The daily ride: arriving at a stop and leaving for the next one.
import { $, html, raw, put, plural, icon, LV, levelOf } from './ui.js';
import { S, today, streak } from './store.js';
import { current } from './course.js';
const TRAIN = raw('<svg viewBox="0 0 78 32" aria-hidden="true"><path d="M5 3h56c8 0 13 9 15 18 .7 4-1.500 6-4.500 6H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="light-dark(#dfe5ee,#c9d2df)"/><path d="M2 20h73.800c.8 4.800-1.300 7-4.300 7H5a3 3 0 0 1-3-3z" fill="var(--line)"/><path d="M7 7.500h10v8H7zM21 7.500h10v8H21zM35 7.500h10v8H35zM49 7.500h11c4.500 0 7.600 4 9.300 8H49z" fill="#1c2b45"/><circle cx="14" cy="28.500" r="3" fill="#1c2b45"/><circle cx="24" cy="28.500" r="3" fill="#1c2b45"/><circle cx="52" cy="28.500" r="3" fill="#1c2b45"/><circle cx="62" cy="28.500" r="3" fill="#1c2b45"/><circle cx="71.500" cy="22.500" r="1.600" fill="#fff"/></svg>');
export const HERE = raw('<svg viewBox="0 0 46 46" width="46" height="46" aria-hidden="true"><rect x="5" y="2" width="36" height="42" rx="11" fill="var(--line)"/><rect x="10" y="9" width="26" height="17" rx="5" fill="var(--online)"/><path d="M18 5.500h10" stroke="var(--online)" stroke-width="2.400" stroke-linecap="round"/><circle cx="14" cy="35" r="3.200" fill="var(--online)"/><circle cx="32" cy="35" r="3.200" fill="var(--online)"/></svg>');
export const hideArrival = () => { $('#arrive').hidden = true; };
function arrive() {
  const p = S.plan; if (!p?.items) return; const n = p.items.length, done = p.items.filter(i => p.did[i.k]).length, next = p.items.find(i => !p.did[i.k]), el = $('#arrive'), t = today(), min = Math.max(1, Math.round(t.sec / 60)), days = Math.max(1, streak());
  el.className = LV[levelOf(current())] + (next ? '' : ' fin');
  put(el, html`${next ? '' : html`<img src="img/s${current()}.jpg" alt="">`}<div class="track" style="--p:${(done - 1) / n}" aria-hidden="true"><span class="run"></span>${Array.from({ length: n + 1 }, (_, i) => html`<i class="${i < done ? 'ok' : ''}" style="left:${i / n * 100}%"></i>`)}${TRAIN}</div>
  <h2 lang="de">${next ? 'Geschafft!' : 'Endstation für heute!'}</h2><p>${next ? html`Next stop: ${next.t}, about ${plural(next.min, 'minute')}.` : html`You studied ${plural(min, 'minute')}${t.neu ? ` and met ${plural(t.neu, 'new word')}` : ''}.${days > 1 ? ` That makes ${days} days in a row.` : ''}`}</p>
  <div class="row">${next ? html`<a class="btn pri" href="#${next.href}">Continue</a><button class="btn quiet" type="button" data-x>Stay here</button>` : html`<a class="btn pri" href="#today">Finish for today</a><button class="btn quiet" type="button" data-x>Stay here</button>`}</div>`);
  el.hidden = false; $('[data-x]', el).onclick = hideArrival;
  requestAnimationFrame(() => requestAnimationFrame(() => { const tr = $('.track', el); tr?.style.setProperty('--p', done / n); tr?.children[done + 1]?.classList.add('ok'); }));
  if (!document.activeElement?.matches('input,textarea,select')) $('.btn.pri', el).focus({ preventScroll: true });
}
addEventListener('ug:arrive', arrive);
