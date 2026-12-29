// Tap any German word: dictionary entry, sound, and one tap to start learning it.
import { $, html, put, icon, genderOf, esc, raw } from './ui.js';
import { lookup, shown, pluralOf } from './data.js';
import { spk, wordPack } from './audio.js';
import { has, grade, known } from './srs.js';
import { loadWhy, whyLine } from './why.js';
export const closeGloss = () => { $('#gloss').hidden = true; document.querySelectorAll('.w.on').forEach(x => x.classList.remove('on')); };
const tok = s => esc(s).replace(/[\p{L}][\p{L}'’-]*/gu, m => /^(quot|amp|lt|gt)$/.test(m) ? m : `<span class="w">${m}</span>`);
export const words = s => raw(tok(s)); // plain text -> tappable words
export const wordsMd = s => raw(tok(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'));
document.addEventListener('click', async e => {
  const g = $('#gloss'), w = e.target.closest?.('.w');
  if (!w) { if (!g.hidden && !e.target.closest('#gloss')) closeGloss(); return; }
  document.querySelectorAll('.w.on').forEach(x => x.classList.remove('on')); w.classList.add('on');
  const t = w.textContent, [f] = await Promise.all([lookup(), loadWhy()]); let x = f(t), part = '';
  if (!x) { const l = t.toLowerCase(); for (let i = 3; i < l.length - 2 && !x; i++) { const y = f(l.slice(i)); if (y && y.k === 'n') { x = y; part = l.slice(0, i); } } }
  if (!x) put(g, html`<p><b lang="de">${t}</b></p><p class="mute">Not in this course’s dictionary.</p><p><a href="https://www.dwds.de/wb/${encodeURIComponent(t)}" target="_blank" rel="noopener">Look it up in DWDS</a> or <a href="https://dict.leo.org/german-english/${encodeURIComponent(t)}" target="_blank" rel="noopener">LEO</a></p>`);
  else {
    const id = 'r:' + x.id, st = known(id) ? 'You know this word.' : has(id) ? 'In your reviews.' : '';
    put(g, html`<div style="display:flex;gap:12px;align-items:flex-start">${spk(wordPack(x), x.id, shown(x))}<div style="flex:1"><p style="font-size:21px"><b lang="de" class="g-${genderOf(x)}">${shown(x)}</b>${pluralOf(x) ? html` <span class="mute" lang="de">${pluralOf(x)}</span>` : ''}</p>${part ? html`<p class="small mute">Main part of <span lang="de">${t}</span></p>` : ''}${x.ipa ? html`<p class="ipa small">[${x.ipa}]</p>` : ''}<p>${x.en}</p>${x.f ? html`<p class="small mute" lang="de">${x.f[0]}, ${x.f[1]}, ${x.f[3]} ${x.f[2]}</p>` : ''}${whyLine(x)}${st ? html`<p class="small mute">${st}</p>` : html`<button class="btn quiet" type="button" data-add style="margin-top:8px">Add to my reviews</button>`}</div><button class="btn plain sq" type="button" data-x aria-label="Close">${icon('cross')}</button></div>`);
    const a = $('[data-add]', g); if (a) a.onclick = () => { grade(id, 1); a.outerHTML = '<p class="small mute">Added. It comes up in your next review.</p>'; };
  }
  g.hidden = false; const c = $('[data-x]', g); if (c) c.onclick = closeGloss;
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGloss(); });
