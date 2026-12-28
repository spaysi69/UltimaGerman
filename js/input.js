import { $, html, put, head, icon, badge, LV, on, levelOf, plural, wordCount, shuffle, toast } from './ui.js';
import { S, save, today } from './store.js';
import { load } from './data.js';
import { words as tap } from './gloss.js';
import { tts, stop } from './audio.js';
import { current, mark } from './course.js';
import { cutItems, } from './drills.js';
import { run, result } from './exercise.js';
import { onLeave, go } from './main.js';
export async function render(box, name, a) {
  const R = await load('reading');
  if (name === 'text') return article(box, R.find(r => r.id === a.join('-')) || R[0]);
  const lv = levelOf(current()), want = { A1: ['A2'], A2: ['A2', 'B1'], B1: ['B1', 'A2'], B2: ['B2', 'B1'] }[lv];
  if (a[0] === 'next') { const p = R.filter(r => !S.rd[r.id]), t = want.map(w => p.filter(r => r.lv === w)).find(x => x.length) || p; return article(box, (t.length ? t : R)[Math.random() * (t.length || R.length) | 0]); }
  const L = await load('lessons'), cur = current(), topics = [...new Set(R.map(r => r.topic))];
  put(box, html`${head('Read and listen', 'You need a lot of German that you mostly understand. Tap any word to see its meaning and add it to your reviews.')}
  <div class="row"><a class="btn pri" href="#input-next">Open an article at my level</a><a class="btn" href="#drill-dictation">Dictation</a></div>
  <h2>Listen</h2><ul class="list">${L.slice(Math.max(0, cur - 3), cur).reverse().map(l => html`<li><a href="#station-${l.n}-talk">${badge(l.level)}<span class="grow"><b lang="de">${l.title}</b><span>Dialogue, station ${l.n}</span></span>${icon('next')}</a></li>`)}<li><a href="#exam"><span class="badge l6">Ö</span><span class="grow"><b>Exam recordings</b><span>Eight papers with full listening parts</span></span>${icon('next')}</a></li></ul>
  <p>For real Austrian voices, use <a href="https://oe1.orf.at/podcast" target="_blank" rel="noopener">Ö1 podcasts</a> and <a href="https://orf.at/einfach/" target="_blank" rel="noopener">ORF news in simple language</a>. The recordings in this course are computer voices.</p>
  <h2>Read</h2><div class="row"><label class="f" style="margin:0">Level<select data-l><option value="">All</option>${['A2', 'B1', 'B2'].map(l => html`<option>${l}</option>`)}</select></label><label class="f" style="margin:0">Topic<select data-t><option value="">All</option>${topics.map(t => html`<option>${t}</option>`)}</select></label></div><ul class="list" data-a></ul>`);
  const sl = $('[data-l]', box), st = $('[data-t]', box), draw = () => put($('[data-a]', box), html`${R.filter(r => (!sl.value || r.lv === sl.value) && (!st.value || r.topic === st.value)).map(r => html`<li><a href="#text-${r.id}">${badge(r.lv)}<span class="grow"><b lang="de">${r.t}</b><span>${r.topic}, ${r.n} words</span></span>${S.rd[r.id] ? html`<span class="done-i">${icon('check')}<span class="sr">Read</span></span>` : icon('next')}</a></li>`)}`);
  sl.onchange = st.onchange = draw; draw();
}
function article(box, r) {
  let reading = false; const t0 = Date.now();
  put(box, html`${head(r.t, '', ['input', 'Read and listen'])}<p class="mute">${badge(r.lv)} ${r.n} words, about ${Math.max(1, Math.round(r.n / 110))} min</p><div class="row"><button class="btn" data-say>${icon('play')}<span>Read aloud</span></button></div><article class="txt" lang="de">${r.x.split('\n').map(p => /^=+ /.test(p) ? html`<h2>${tap(p.replace(/^=+ |\s*=+$/g, ''))}</h2>` : html`<p>${tap(p)}</p>`)}</article>
  <p class="small mute">Text: <a href="${r.url}" target="_blank" rel="noopener">Klexikon</a>, CC BY-SA 4.0, shortened. Levels are estimated from word frequency and sentence length.</p>
  <h2>Now use it</h2><ol><li>Close your eyes and say in three German sentences what the text was about.</li><li>Rebuild part of the text below. This is the format of ÖSD B2, reading task 3.</li></ol><div class="row"><button class="btn pri" data-go>Rebuild the text</button><button class="btn" data-done>I’ve read it</button></div><div data-q></div>`);
  const fin = () => { if (!S.rd[r.id]) { S.rd[r.id] = 1; save(); } mark('input'); };
  const b = $('[data-say]', box); b.onclick = async () => { if (reading) { reading = false; stop(); b.lastElementChild.textContent = 'Read aloud'; return; } reading = true; b.lastElementChild.textContent = 'Stop'; for (const s of r.x.replace(/\n/g, ' ').match(/[^.!?]+[.!?]+/g) || [r.x]) { if (!reading) break; if (!await tts(s, S.set.rate)) { if (reading) toast('No German voice was found on this device.'); break; } } reading = false; if (b.isConnected) b.lastElementChild.textContent = 'Read aloud'; }; onLeave(() => reading = false);
  $('[data-done]', box).onclick = () => { fin(); go('input'); };
  $('[data-go]', box).onclick = e => { fin(); const ps = r.x.split('\n').filter(p => p.length > 200), p = ps[Math.random() * ps.length | 0] || r.x, q = $('[data-q]', box); run(q, cutItems(p).map(([v, a, tail, nx]) => ({ t: 'g', q: `${v}{}${tail}\n${nx}`, a: [[a]], soft: 1 })), { onDone: x => { put(q, result(x, 'Another part', '#input-next', 'Next article')); $('[data-again]', q).onclick = () => $('[data-go]', box).click(); } }); };
}
