// A numbered plan of work, used for the day and for a unit, and the short note when a step of today's plan is done.
import { $, html, put, plural, icon, hm } from './ui.js';
import { S, today } from './store.js';
// items: { href, t, s, side, ok }; the first open one is the next one
export function agenda(items, label) {
  const nx = items.findIndex(i => !i.ok);
  return html`<ol class="agenda" aria-label="${label}">${items.map((i, j) => html`<li class="${i.ok ? 'ok' : j === nx ? 'next' : ''}"><a href="#${i.href}"><span class="no">${i.ok ? icon('check') : j + 1}</span><span><b>${i.t}</b><span class="d">${i.s}</span></span><span class="t">${i.ok ? html`<span class="sr">done</span>` : i.side || ''}</span></a></li>`)}</ol>`;
}
export const hideDone = () => { $('#done').hidden = true; };
addEventListener('ug:done', e => {
  const p = S.plan; if (!p?.items) return; const it = p.items.find(i => i.k === e.detail), next = p.items.find(i => !p.did[i.k]), el = $('#done'), t = today();
  put(el, html`<p><b>${next ? `Done: ${it.t}.` : 'That was the last step for today.'}</b> ${next ? `Next: ${next.t}, about ${plural(next.min, 'minute')}.` : `You studied ${hm(Math.max(60, t.sec))}${t.neu ? ` and started ${plural(t.neu, 'new word')}` : ''}.`}</p>
  <div class="row"><a class="btn pri" href="#${next ? next.href : 'today'}">${next ? 'Continue' : 'Finish for today'}</a><button class="btn quiet" type="button" data-x>Stay here</button></div>`);
  el.hidden = false; $('[data-x]', el).onclick = hideDone;
  if (!document.activeElement?.matches('input,textarea,select')) $('.btn.pri', el).focus({ preventScroll: true });
});
