// Tap any German word: dictionary entry, sound, and one tap to start learning it.
import { $, html, put, icon, genderOf, esc, raw } from './ui.js';
import { load, lookup, others, shown, pluralOf } from './data.js';
import { spk, wordPack } from './audio.js';
import { has, grade, known } from './srs.js';
import { loadWhy, whyLine } from './why.js';
export const closeGloss = () => { $('#gloss').hidden = true; document.querySelectorAll('.w.on').forEach(x => x.classList.remove('on')); };
const tok = s => esc(s).replace(/[\p{L}][\p{L}'’-]*/gu, m => /^(quot|amp|lt|gt)$/.test(m) ? m : `<span class="w">${m}</span>`);
export const words = s => raw(tok(s)); // plain text -> tappable words
export const wordsMd = s => raw(tok(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'));
const U = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'], Z = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
// German number words up to 999,999 -> value, or null
export function number(s) {
  let i, m; if (s === 'eins') return 1; if ((i = U.indexOf(s)) >= 0) return i; if ((i = Z.indexOf(s)) > 1) return i * 10; if (s === 'sechzehn') return 16; if (s === 'siebzehn') return 17;
  if ((m = s.match(/^(.*)tausend(?:und)?(.*)$/)) || (m = s.match(/^(.*)hundert(?:und)?(.*)$/))) { const a = m[1] ? number(m[1]) : 1, b = m[2] ? number(m[2]) : 0; return a && b != null ? a * (/tausend/.test(s) ? 1000 : 100) + b : null; }
  if ((m = s.match(/^(.+)und(.+)$/))) { const a = U.indexOf(m[1]), b = Z.indexOf(m[2]); return a > 0 && a < 10 && b > 1 ? b * 10 + a : null; }
  if ((m = s.match(/^(.+)zehn$/)) && (i = U.indexOf(m[1])) > 2) return i + 10; return null;
}
const ORD = { er: 1, drit: 3, sieb: 7, ach: 8 }, th = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// Function words, names, numbers and rare forms: [meaning, grammar topic]. An entry with a second part comes before the course word.
export function small(t, d) {
  const l = t.toLowerCase(); if (d.w[l]) return d.w[l];
  let n = number(l), m; if (n != null) return [n.toLocaleString('en'), 'zahlen-datum'];
  if ((m = l.match(/^(.+?)s?te[nrsm]?$/)) && (n = ORD[m[1]] ?? number(m[1])) != null) return [th(n), 'zahlen-datum'];
  if ((m = l.match(/^(.+)mal$/)) && (n = number(m[1])) != null) return [n + ' times'];
  return (' ' + d.names + ' ').includes(' ' + t + ' ') || /s$/.test(t) && (' ' + d.names + ' ').includes(' ' + t.slice(0, -1) + ' ') ? ['A name'] : null;
}
document.addEventListener('click', async e => {
  const g = $('#gloss'), w = e.target.closest?.('.w');
  if (!w) { if (!g.hidden && !e.target.closest('#gloss')) closeGloss(); return; }
  document.querySelectorAll('.w.on').forEach(x => x.classList.remove('on')); w.classList.add('on');
  const t = w.textContent.replace(/[-’']+$/, ''), [f, d, T] = await Promise.all([lookup(), load('gloss'), load('grammar'), loadWhy()]), l0 = t.toLowerCase(), b = f(t), ov = d.w[l0], both = ov?.[1] === '!' && b?.k === 'n' && t[0] !== l0[0]; let x = !both && (ov?.[1] || number(l0) != null) ? null : b, part = ''; const y = x ? null : small(t, d), tp = y?.[1] && T.find(z => z.id === y[1]);
  if (!x && !y && t[0] !== l0[0]) { const l = t.toLowerCase(); for (let i = 3; i < l.length - 2 && !x; i++) { const s = l.slice(i), y = (s.length > 3 || /^(see|tag|hof|ort|rat|tee|rad|bus|app|uni|tür|zug|eis|art|amt|weg)$/.test(s)) && f(s); if (y && y.k === 'n') { x = y; part = l.slice(0, i); } } }
  if (y) put(g, html`<div style="display:flex;gap:12px;align-items:flex-start">${b?.de.toLowerCase() === l0 ? spk(wordPack(b), b.id, t) : spk('', '', t)}<div style="flex:1"><p style="font-size:21px"><b lang="de">${t}</b></p><p>${y[0]}</p>${tp ? html`<p style="margin-top:8px"><a href="#topic-${tp.id}">Lesson: ${tp.title}</a></p>` : ''}</div><button class="btn plain sq" type="button" data-x aria-label="Close">${icon('cross')}</button></div>`);
  else if (!x) put(g, html`<p><b lang="de">${t}</b></p><p class="mute">Not in this course’s dictionary.</p><p><a href="https://www.dwds.de/wb/${encodeURIComponent(t)}" target="_blank" rel="noopener">Look it up in DWDS</a> or <a href="https://dict.leo.org/german-english/${encodeURIComponent(t)}" target="_blank" rel="noopener">LEO</a></p>`);
  else {
    const id = 'r:' + x.id, st = known(id) ? 'You know this word.' : has(id) ? 'In your reviews.' : '';
    put(g, html`<div style="display:flex;gap:12px;align-items:flex-start">${spk(wordPack(x), x.id, shown(x))}<div style="flex:1"><p style="font-size:21px"><b lang="de" class="g-${genderOf(x)}">${shown(x)}</b>${pluralOf(x) ? html` <span class="mute" lang="de">${pluralOf(x)}</span>` : ''}</p>${part ? html`<p class="small mute">Main part of <span lang="de">${t}</span></p>` : ''}${x.ipa ? html`<p class="ipa small">[${x.ipa}]</p>` : ''}<p>${x.en}</p>${others(x).map(o => html`<p class="small"><b lang="de">${shown(o)}</b> ${o.en}</p>`)}${both ? html`<p class="small mute">This form can also mean: ${ov[0].split('; ').filter(s => !/^\p{Lu}\p{L}*: /u.test(s)).join('; ')}</p>` : ''}${x.f ? html`<p class="small mute" lang="de">${x.f[0]}, ${x.f[1]}, ${x.f[3]} ${x.f[2]}</p>` : ''}${whyLine(x)}${st ? html`<p class="small mute">${st}</p>` : html`<button class="btn quiet" type="button" data-add style="margin-top:8px">Add to my reviews</button>`}</div><button class="btn plain sq" type="button" data-x aria-label="Close">${icon('cross')}</button></div>`);
    const a = $('[data-add]', g); if (a) a.onclick = () => { grade(id, 1); a.outerHTML = '<p class="small mute">Added. It comes up in your next review.</p>'; };
  }
  g.hidden = false; const c = $('[data-x]', g); if (c) c.onclick = closeGloss;
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGloss(); });
