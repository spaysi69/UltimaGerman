// Vocabulary: review sessions, new words, sorting known words, search.
import { $, html, put, head, icon, badge, bar, genderOf, levelOf, LV, inline, on, shuffle, plural, toast, raw } from './ui.js';
import { tutor, exOf } from './tutor.js';
import { S, C, today } from './store.js';
import { load, vocab, shown, pluralOf } from './data.js';
import { due, grade, preview, has, known, markKnown } from './srs.js';
import { spk, play, wordPack, preload } from './audio.js';
import { judge, mount, keysRow, norm } from './exercise.js';
import { newWords, producible, mark, setPart, unitWords, current } from './course.js';
import { words as tap } from './gloss.js';
import { onLeave, go } from './main.js';
import { loadPics, picOf } from './pics.js';
import { loadWhy, whyLine, why, G1, ARTS } from './why.js';
export async function render(box, name, a) {
  const [k, x] = a;
  if (k === 'review') return session(box, 'rev'); if (k === 'new') return session(box, 'new'); if (k === 'unit') return session(box, 'new', +x);
  if (k === 'sort') return sort(box, +x || 1); if (k === 'list') return list(box, x);
  const v = await vocab(), d = due().length, nw = (await newWords()).length, left = Math.max(0, Math.min(nw, S.set.newWords - today().neu));
  const by = ['A1', 'A2', 'B1', 'B2'].map(l => { const w = v.all.filter(y => levelOf(y.u) === l); return [l, w.length, w.filter(y => known('r:' + y.id)).length, w.filter(y => has('r:' + y.id) && !known('r:' + y.id)).length]; });
  put(box, html`${head('Words', `${v.all.length.toLocaleString('en')} words and phrases, sorted by station. Reviews come back just before you would forget them.`)}
  <div class="row">${d ? html`<a class="btn pri" href="#words-review">Review ${plural(d, 'card')}</a>` : ''}<a class="btn ${d ? '' : 'pri'}" href="#words-new">${left ? `Learn ${left} new words` : 'Learn extra words'}</a></div>
  <form class="find" data-find role="search"><label class="sr" for="find">Search in German or English</label><input id="find" type="search" autocomplete="off" placeholder="Look up a word, German or English"><button class="btn sq" aria-label="Search">${icon('search')}</button></form>
  <h2>What you know</h2><ul class="list lv">${by.map(([l, n, kn, le]) => html`<li class="${LV[l]}">${badge(l)}<span class="grow"><b>${kn || le ? [kn && `${kn.toLocaleString('en')} known`, le && `${le.toLocaleString('en')} on the way`].filter(Boolean).join(', ') : 'Not started yet'}</b><span class="bar two" role="img" aria-label="${Math.round(kn / n * 100)} per cent known"><i style="width:${kn / n * 100}%"></i><i style="width:${le / n * 100}%"></i></span></span><span class="num small mute">of ${n.toLocaleString('en')}</span></li>`)}</ul>
  <p class="small mute">A word counts as known once you’re expected to remember it for at least three weeks. <a href="#words-sort-1">Mark words you already know</a></p>`);
  $('[data-find]', box).onsubmit = e => { e.preventDefault(); finding = $('#find', box).value; go('words-list'); };
}
let finding = '';
const exs = x => x.ex?.[0];
const face = x => { const g = genderOf(x), a = x.k === 'n' && x.art; return html`<div class="de ${g ? 'g-' + g : ''}" lang="de">${a ? html`<span class="art">${a}</span>` : ''}${x.de}</div>`; };
const wordFace = x => html`<div class="face"><div>${face(x)}</div>${spk(wordPack(x), x.id, shown(x))}</div>`;
function wordBack(x) { const e = exs(x); return html`${pluralOf(x) ? html`<p class="mute" lang="de" style="margin:0">${pluralOf(x)}</p>` : ''}${x.f ? html`<p class="mute" lang="de" style="margin:0">${x.f[0]}, ${x.f[1]}, ${x.f[3]} ${x.f[2]}</p>` : ''}${x.en ? html`<div class="face" style="align-items:center"><p class="en" style="margin:0"><b>${x.en}</b></p>${picOf(x.id)}</div>` : ''}${whyLine(x)}${x.at ? html`<p class="small mute" style="margin:0">Austrian German</p>` : ''}${e ? html`<div class="ex"><p lang="de">${tap(e[0])}</p><p class="mute small">${e[1]}</p></div>` : ''}`; }

// "der, die or das?" for one noun, with the reason as feedback
export const artItem = x => ({ t: 'm', q: x.de, big: 1, a: x.art, w: ARTS.filter(y => y !== x.art), keep: ARTS, sol: `**${x.art}** ${x.de}`, pic: x.id, sub: x.en, e: why(x)?.t || '', x, card: 'a:' + x.id, after: () => play(wordPack(x), x.id, { text: shown(x) }) });
// Builds the card behind any scheduled id
export async function cardOf(id) {
  const i = id.indexOf(':'), k = id.slice(0, i), r = id.slice(i + 1);
  if (k === 'r' || k === 'p') { const x = (await vocab()).by.get(r); return x && { k, x }; }
  if (k === 'a') { const x = (await vocab()).by.get(r); await loadWhy(); return x && { k, a: x, ex: artItem(x) }; }
  if (k === 'g') { const [t, j] = r.split(':'), T = (await load('grammar')).find(y => y.id === t); return T?.ex[j] && { k, T, ex: T.ex[j] }; }
  if (k === 't') { const p = r.indexOf(':'), T = await tutor(+r.slice(0, p)), ex = T && exOf(T, r.slice(p + 1)); return ex && { k, T, ex }; }
  const ref = await load('ref'), src = { vp: 'verbprep', ap: 'adjprep', nv: 'nvv', dt: 'dict' }[k], y = ref[src]?.[+r]; if (!y) return null;
  const cas = { A: 'accusative', D: 'dative' };
  if (k === 'vp' || k === 'ap') return { k, src, i: +r, ex: { t: 't', q: `**${y[0]}** ___ + ${cas[y[2]] || y[2]} (${y[3]})`, a: [y[1]], hint: 'Type the preposition.', e: y[4] }, txt: y[4] };
  if (k === 'nv') return { k, src, i: +r, ex: { t: 't', lang: 'en', q: `${y[2]} (*${y[1]}*)`, a: [y[0]], hint: 'Type the whole phrase in the infinitive, for example: eine Frage stellen.', e: y[3] }, txt: y[3] };
  return null;
}
async function session(box, mode, unit) {
  await Promise.all([loadPics(), loadWhy()]);
  document.body.classList.add('focus', 'narrow');
  let queue = [], done = 0, right = 0, miss = new Map(), cur = null, dead = false, seen = new Set(), t0 = Date.now(); onLeave(() => { dead = true; removeEventListener('keydown', key); });
  if (mode === 'rev') queue = due();
  else {
    const V = await vocab(), n = unit ? V.unit[unit].filter(w => !has('r:' + w.id)).sort((a, b) => (a.m || 0) - (b.m || 0)) : await newWords(), lim = unit ? 12 : Math.max(5, S.set.newWords - today().neu);
    queue = n.slice(0, lim).map(w => 'r:' + w.id); if (!unit) queue.push(...producible(Math.ceil(S.set.newWords / 2)).map(i => 'p:' + i));
  }
  const back = unit ? `station-${unit}-words` : 'today';
  if (!queue.length) { document.body.classList.remove('focus', 'narrow'); put(box, html`${head(mode === 'rev' ? 'Nothing to review' : 'No new words left here', mode === 'rev' ? 'Every word is safely scheduled. Reviews come back when they are due.' : 'You’ve started every word up to your current station. Finish the station to open the next list.', ['words', 'Words'])}<div class="row"><a class="btn pri" href="#today">Back to Today</a></div>`); if (mode === 'rev') mark('rev'); return; }
  const start = queue.length; let rated = 0;
  async function next() {
    if (dead) return; if (!queue.length) { // cards that need a second look within the session
      const again = due().filter(i => seen.has(i)); if (again.length) queue = again; else return end();
    }
    const id = queue.shift(), c = await cardOf(id); if (dead) return; if (!c) return next(); cur = { id, c, open: false };
    const total = Math.max(start, done + queue.length + 1), top = html`<div class="top"><a class="btn plain sq" href="#${back}" aria-label="Stop the session">${icon('cross')}</a>${bar(done / total)}<span class="num small mute">${queue.length + 1} left</span></div>`;
    if (c.k === 'r' && !has(id)) { // first meeting: show everything
      put(box, html`${top}<div class="cardbox"><h1 class="fh">New word from station ${c.x.u}</h1><div class="wcard">${wordFace(c.x)}${wordBack(c.x)}</div><div class="grades"><button class="btn" data-g="k">I know it<small>Skip it for now</small></button><button class="btn pri" data-g="1">Learn it<small>Say it aloud first</small></button></div></div>`);
      cur.open = 'new'; play(wordPack(c.x), c.x.id, { text: shown(c.x) });
    } else if (c.k === 'r') {
      put(box, html`${top}<div class="cardbox"><h1 class="fh">What does it mean?</h1><div class="wcard">${wordFace(c.x)}<div data-b></div></div><div data-c class="row"><button class="btn pri xl" style="flex:1" data-show>Show the meaning</button></div></div>`);
      play(wordPack(c.x), c.x.id, { text: shown(c.x) });
    } else if (c.k === 'p') {
      const x = c.x, e = exs(x); put(box, html`${top}<div class="cardbox"><h1 class="fh">${x.k === 'n' ? 'In German, with article' : 'In German'}</h1><div class="wcard"><div class="face" style="align-items:center"><div class="en"><b>${x.en}</b></div>${picOf(x.id)}</div>${e ? html`<p class="mute" style="margin:0">${e[1]}</p>` : ''}<form data-f><label class="sr" for="ans">Your answer</label><input id="ans" lang="de" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" style="width:100%;font-size:20px">${keysRow()}</form><div data-b></div></div><div data-c class="row"><button class="btn pri xl" style="flex:1" data-show>Check</button></div></div>`);
      const i = $('#ans', box); i.focus(); $('[data-f]', box).onsubmit = ev => { ev.preventDefault(); if (!cur.open) reveal(); };
    } else {
      put(box, html`${top}<div class="cardbox"><h1 class="fh">${c.k === 't' ? c.T.t : c.k === 'g' ? c.T.title : { vp: 'Verb with preposition', ap: 'Adjective with preposition', nv: 'Fixed verb phrase', a: 'der, die or das?' }[c.k]}</h1><div data-e></div><div class="row"><button class="btn pri" data-chk>Check answer</button></div></div>`);
      const b = $('[data-chk]', box), m = mount($('[data-e]', box), c.ex, ok => { cur.open = 'ex'; b.hidden = false; b.textContent = 'Next'; b.focus({ preventScroll: true }); if (c.src) play('r-' + c.src, c.src + c.i, { text: c.txt }); if (c.a) play(wordPack(c.a), c.a.id, { text: shown(c.a) }); cur.ok = ok; });
      b.hidden = !m.check; cur.mount = m; b.onclick = () => cur.open ? rate(cur.ok ? 3 : 1) : m.check();
    }
  }
  function reveal() {
    const { c, id } = cur, x = c.x; let sug = 3; cur.open = true;
    if (c.k === 'p') { const v = $('#ans', box).value, alts = [shown(x), ...shown(x).split(/\s*[,/|]\s*/)].concat(x.k === 'n' && x.art?.includes('/') ? x.art.split('/').map(a => a + ' ' + x.de) : []), j = judge(v, alts); $('#ans', box).disabled = true; $('#ans', box).classList.add(j === 'ok' ? 'right' : 'wrong'); sug = j === 'ok' ? 3 : j === 'case' || j === 'near' ? 2 : 1; const noArt = x.k === 'n' && norm(v) === norm(x.de), swap = x.k === 'n' && G1[x.art] && ARTS.some(a => a !== x.art && norm(v) === norm(a + ' ' + x.de)); if (swap || noArt) grade('a:' + x.id, 1); put($('[data-b]', box), html`<p style="margin:0" role="status"><b>${j === 'ok' ? 'Richtig!' : noArt ? 'The article is missing' : swap ? 'Right word, wrong article' : sug === 2 ? 'Almost. Check the spelling.' : 'The answer is:'}</b></p>${wordFace(x)}${wordBack({ ...x, en: '' })}`); play(wordPack(x), x.id, { text: shown(x) }); }
    else put($('[data-b]', box), wordBack(x));
    const p = preview(id); put($('[data-c]', box), html``).className = 'grades'; put($('[data-c]', box), html`${[['Didn’t know', 1], ['Got it', 3], ['Barely knew it', 2], ['Too easy', 4]].map(([l, r]) => html`<button class="btn ${r === sug ? 'pri' : r % 2 ? '' : 'sm'}" data-r="${r}" title="Comes back in ${p[r - 1]}">${l}<small>back in ${p[r - 1]}</small></button>`)}`); $(`[data-r="${sug}"]`, box).focus({ preventScroll: true });
  }
  function rate(r) { if (r === 1 && cur.c.x && cur.open !== 'new') miss.set(cur.c.x.id, cur.c.x); grade(cur.id, r); seen.add(cur.id); rated++; done++; if (r > 1) right++; cur = null; next(); }
  on(box, 'click', '[data-show]', () => reveal()); on(box, 'click', '[data-r]', b => rate(+b.dataset.r));
  on(box, 'click', '[data-g]', b => { if (b.dataset.g === 'k') { markKnown(cur.id); done++; cur = null; next(); } else rate(1); });
  function key(e) {
    if (!cur || e.ctrlKey || e.metaKey || e.altKey) return; const inp = e.target.matches('input');
    if (cur.open === true && /^[1-4]$/.test(e.key)) { e.preventDefault(); rate(+e.key); }
    else if (cur.mount && !cur.open && !inp && cur.mount.key) cur.mount.key(e.key);
    else if (e.key === 'Enter' && cur.mount && inp) { e.preventDefault(); cur.mount.check?.(); }
    else if ((e.key === ' ' || e.key === 'Enter') && !inp && !e.target.matches('button,a')) { e.preventDefault(); if (cur.open === 'new') rate(1); else if (!cur.open && !cur.mount) reveal(); }
  }
  addEventListener('keydown', key);
  async function end() {
    dead = true; document.body.classList.remove('focus', 'narrow'); if (mode === 'rev') mark('rev'); else if (!unit) mark('new');
    if (mode === 'new') { const u = unit || current(), w = await unitWords(u); if (w.seen === w.all) setPart(u, 'words'); }
    const more = unit ? (await unitWords(unit)) : null, m = Math.max(1, Math.round((Date.now() - t0) / 6e4));
    put(box, html`${head('Session done')}<p class="lead">${mode === 'rev' ? html`${plural(done, 'card')} in ${plural(m, 'minute')}.${rated ? html` You remembered ${Math.round(right / rated * 100)} %.` : ''}` : html`${plural(done, 'card')} in ${plural(m, 'minute')}. They come back tomorrow, just before you’d forget them.`}</p>
    ${miss.size ? html`<h2>Have another look at these</h2><ul class="list">${[...miss.values()].slice(0, 12).map(row)}</ul>` : ''}<div class="row">${more && more.seen < more.all ? html`<a class="btn pri" href="#words-unit-${unit}" data-more>Learn ${Math.min(12, more.all - more.seen)} more</a><a class="btn" href="#station-${unit}">Back to the station</a>` : html`<a class="btn" href="#${unit ? 'station-' + unit : 'today'}">${unit ? 'Back to the station' : 'Back to Today'}</a>`}</div>`);
    const mb = $('[data-more]', box); if (mb) mb.onclick = e => { e.preventDefault(); go(`words-unit-${unit}`); };
  }
  if (mode !== 'rev') preload('w-' + String(unit || current()).padStart(2, '0'));
  await next();
}
const row = x => html`<li class="wrow">${spk(wordPack(x), x.id, shown(x))}<span class="grow"><b lang="de" class="g-${genderOf(x)}">${shown(x)}</b><span>${x.en}</span></span>${picOf(x.id)}<span class="small mute hide-s" lang="de">${pluralOf(x) || (x.f ? `${x.f[3]} ${x.f[2]}` : '')}</span>${known('r:' + x.id) ? html`<span class="done-i">${icon('check')}<span class="sr">known</span></span>` : has('r:' + x.id) ? html`<span class="tag">learning</span>` : ''}</li>`;
async function sort(box, n) {
  const v = await vocab(), L = await load('lessons'), w = v.unit[n], max = 42;
  put(box, html`${head('Tap the words you don’t know', 'You’ll learn those first. The others count as known and only come back for a quick check in a few weeks.', ['words', 'Words'])}
  <div class="row"><label class="f" style="margin:0">Station<select data-n>${L.map(l => html`<option value="${l.n}" ${l.n === n ? 'selected' : ''}>${l.n}: ${l.title}</option>`)}</select></label></div>
  <div class="tiles" lang="de" style="max-width:none">${w.map(x => html`<button type="button" class="tile ${has('r:' + x.id) ? 'sel' : ''}" data-w="${x.id}" aria-pressed="false" title="${x.en}">${shown(x)}</button>`)}</div>
  <p class="small mute" data-c></p><div class="row"><button class="btn pri" data-save>Save and continue</button><a class="btn quiet" href="#today">Finish later</a></div>`);
  const un = new Set(), c = () => put($('[data-c]', box), html`${un.size} to learn, ${w.length - un.size} known.`); c();
  on(box, 'click', '[data-w]', b => { const i = b.dataset.w, o = !un.has(i); o ? un.add(i) : un.delete(i); b.setAttribute('aria-pressed', o); c(); });
  $('[data-n]', box).onchange = e => go('words-sort-' + e.target.value);
  $('[data-save]', box).onclick = () => { let k = 0; for (const x of w) if (!un.has(x.id) && !has('r:' + x.id)) { markKnown('r:' + x.id); k++; } toast(`${plural(k, 'word')} marked as known`); const nx = n + 1; go(nx < Math.max(S.set.start, 2) && nx <= max ? `words-sort-${nx}` : n + 1 <= max && n >= S.set.start ? `words-sort-${nx}` : 'today'); };
}
async function list(box, u) {
  await loadPics();
  const v = await vocab(), L = await load('lessons');
  put(box, html`${head('All words', '', ['words', 'Words'])}<div class="row"><label class="f" style="margin:0;flex:1;min-width:220px">Search in German or English<input type="search" data-q autocomplete="off"></label><label class="f" style="margin:0">Station<select data-u><option value="">All</option>${L.map(l => html`<option value="${l.n}" ${+u === l.n ? 'selected' : ''}>${l.n}: ${l.title}</option>`)}</select></label></div><p class="small mute" data-c></p><ul class="list" data-l></ul>`);
  const q = $('[data-q]', box), s = $('[data-u]', box), draw = () => {
    const t = q.value.trim().toLowerCase(), n = +s.value; let r = v.all.filter(x => (!n || x.u === n) && (!t || x.de.toLowerCase().includes(t) || x.en.toLowerCase().includes(t) || x.pl?.toLowerCase().includes(t)));
    if (t) r.sort((a, b) => (b.de.toLowerCase().startsWith(t) - a.de.toLowerCase().startsWith(t)) || a.de.length - b.de.length);
    put($('[data-c]', box), html`${r.length ? plural(r.length, 'word') + (r.length > 120 ? ', first 120 shown' : '') : 'No word matches. Try a shorter part of it, or the English meaning.'}`);
    put($('[data-l]', box), html`${r.slice(0, 120).map(row)}`);
  }; q.oninput = draw; s.onchange = draw; q.value = finding; finding = ''; draw();
}
