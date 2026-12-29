// One runner for every kind of exercise: choice, gaps, word order, transformation, typed answers.
import { $, html, raw, put, inline, esc, shuffle, icon, bar } from './ui.js';
import { go } from './main.js';
import { picOf } from './pics.js';
export const norm = s => String(s).toLowerCase().replace(/[’'`]/g, "'").replace(/[.,;:!?„“”"»«()–—-]/g, ' ').replace(/\s+/g, ' ').trim();
export const loose = s => norm(s).replace(/ß/g, 'ss');
export const fold = s => loose(s).replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/(a|o|u)e/g, '$1');
export function near(a, b) { // edit distance at most 1, for "typo" hints
  a = loose(a); b = loose(b); if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++; return Math.max(a.length, b.length) - i - j <= 1;
}
// 'ok' | 'case' (only capital letters differ) | 'near' | 'no'
export function judge(given, alts) {
  const g = given.trim(); if (!g) return 'no';
  const strip = s => s.replace(/[.,;:!?„“”"»«]/g, '').replace(/\s+/g, ' ').replace(/ß/g, 'ss').trim();
  if (alts.some(a => strip(a) === strip(g))) return 'ok';
  if (alts.some(a => loose(a) === loose(g))) return 'case';
  return alts.some(a => near(a, g) || fold(a) === fold(g)) ? 'near' : 'no';
}
export const keysRow = () => html`<div class="keys" aria-label="Special letters">${['ä', 'ö', 'ü', 'ß'].map(k => html`<button type="button" data-key="${k}">${k}</button>`)}</div>`;
let lastInput = null;
document.addEventListener('focusin', e => { if (e.target.matches?.('input:not([type=checkbox],[type=radio],[type=range]),textarea')) lastInput = e.target; });
document.addEventListener('pointerdown', e => { if (e.target.closest?.('[data-key]')) e.preventDefault(); });
document.addEventListener('click', e => { const b = e.target.closest?.('[data-key]'), i = lastInput; if (!b || !i?.isConnected || i.disabled) return; i.focus(); const a = i.selectionStart, z = i.selectionEnd; i.value = i.value.slice(0, a) + b.dataset.key + i.value.slice(z); i.setSelectionRange(a + 1, a + 1); i.dispatchEvent(new Event('input', { bubbles: true })); });

// Exercise: {t:'m',q,a,w[],big?,html?} choice | {t:'g',q:'… {} …',a:[[alts]]} gaps | {t:'o',q:[variants]} order | {t:'x',q,a[]} rewrite | {t:'t',q,a[],hint} type
// done(correct, given) is called once when answered; the returned object has next() bound by the runner.
export function mount(host, ex, done) {
  let over = false;
  const finish = (ok, given, note) => {
    if (over) return; over = true;
    const sol = ex.sol ? ex.sol : ex.t === 'm' ? !ex.html && ex.q?.includes('___') ? ex.q.replace('___', `**${ex.a}**`) : ex.a : ex.t === 'g' ? ex.q.replace(/\{\}/g, (() => { let i = 0; return () => `**${ex.a[i++][0]}**`; })()) : ex.t === 'o' ? ex.q[0] : ex.a[0];
    const alt = ex.t === 'x' || ex.t === 't' ? ex.a.slice(1) : ex.t === 'o' ? ex.q.slice(1) : [];
    put($('[data-fb]', host), html`<div class="fb ${ok ? 'ok' : 'no'}" role="status">${icon(ok ? 'check' : 'cross')}<strong lang="${ok ? 'de' : 'en'}">${ok ? 'Richtig!' : 'Not quite'}</strong>${note ? html`<span>${note}</span>` : ''}${!ok || ex.sol || ex.t !== 'm' ? html`<p lang="de">${inline(sol)}</p>` : ''}${alt.length ? html`<p class="small">Also correct: <span lang="de">${alt.slice(0, 3).join(' / ')}</span></p>` : ''}${ex.e ? html`<p class="small">${inline(ex.e)}</p>` : ''}</div>`);
    done(ok, given);
  };
  if (ex.t === 'm') {
    const o = ex.keep ? [ex.a, ...ex.w].sort((a, b) => ex.keep.indexOf(a) - ex.keep.indexOf(b)) : shuffle([ex.a, ...ex.w]);
    put(host, html`<div class="qcard mid ${ex.big || ex.pic ? 'ctr' : ''}">${ex.pic ? picOf(ex.pic) : ''}<p class="q ${ex.big ? 'big' : ''}" lang="de">${ex.html ? raw(ex.html) : inline(ex.q)}</p>${ex.sub ? html`<p class="sub">${ex.sub}</p>` : ''}<div data-fb></div></div><div class="opts ${o.length === 3 && o.every(x => x.length < 8) ? 'three' : o.every(x => x.length < 16) ? 'two' : ''}" lang="de">${o.map((x, i) => html`<button type="button" class="opt" data-i="${i}"><kbd>${i + 1}</kbd><span>${x}</span></button>`)}</div>`);
    const bs = [...host.querySelectorAll('.opt')], go = i => { if (over || !bs[i]) return; bs.forEach((b, j) => { b.disabled = true; if (o[j] === ex.a) b.classList.add('right'); else if (j === i) b.classList.add('wrong'); }); finish(o[i] === ex.a, o[i]); };
    bs.forEach((b, i) => b.onclick = () => go(i)); return { key: k => { if (/^[1-9]$/.test(k)) go(+k - 1); }, check: null };
  }
  if (ex.t === 'p') { // hear a sentence with the noun missing, choose the picture that fits
    const o = shuffle([ex.a, ...ex.w]);
    put(host, html`<div class="qcard mid ctr hear"><button class="hearb" type="button" data-play aria-label="Play again">${icon('play')}</button><p class="q" lang="de" data-cue>${ex.show ? ex.cue : ''}</p>${ex.show ? '' : html`<button class="btn plain" type="button" data-txt2>Show the text</button>`}<div data-fb></div></div><div class="opts pics" lang="de">${o.map((x, i) => html`<button type="button" class="opt" data-i="${i}">${picOf(x.id)}<span>${x.de}</span><kbd>${i + 1}</kbd></button>`)}</div>`);
    const tx = $('[data-txt2]', host), say = () => { $('[data-cue]', host).textContent = ex.cue; tx?.remove(); }; if (tx) tx.onclick = say; $('[data-play]', host).onclick = ex.play;
    const bs = [...host.querySelectorAll('.opt')], go = i => { if (over || !bs[i]) return; say(); bs.forEach((b, j) => { b.disabled = true; if (o[j] === ex.a) b.classList.add('right'); else if (j === i) b.classList.add('wrong'); }); finish(o[i] === ex.a, o[i].de); };
    bs.forEach((b, i) => b.onclick = () => go(i)); return { key: k => { if (/^[1-3]$/.test(k)) go(+k - 1); else if (k === ' ') ex.play(); }, check: null };
  }
  if (ex.t === 'o') {
    const words = shuffle(ex.q[0].replace(/[.!?]$/, '').split(/\s+/).map(w => w.replace(/,$/, ''))), end = ex.q[0].match(/[.!?]$/)?.[0] || '.'; let ans = [];
    const draw = () => { put(host, html`<div class="qcard"><p class="q">${ex.p || 'Put the words in the right order.'}</p><div class="tiles ans" role="group" lang="de" aria-label="Your sentence">${ans.map((i, k) => html`<button type="button" class="tile" data-r="${k}">${words[i]}</button>`)}</div><div data-fb></div></div><div class="tiles" lang="de">${words.map((w, i) => ans.includes(i) ? '' : html`<button type="button" class="tile" data-a="${i}">${w}</button>`)}</div>`); };
    draw(); host.onclick = e => { if (over) return; const a = e.target.closest('[data-a]'), r = e.target.closest('[data-r]'); if (a) ans.push(+a.dataset.a); else if (r) ans.splice(+r.dataset.r, 1); else return; const w = a ? 'a' : 'r'; draw(); (host.querySelector(w === 'a' ? '[data-a]' : '[data-r]') || host.querySelector('.tile'))?.focus({ preventScroll: true }); };
    return { check: () => { const g = ans.map(i => words[i]).join(' '); finish(ex.q.some(v => norm(v) === norm(g)), g + end); } };
  }
  if (ex.t === 'g') {
    let k = 0; const parts = esc(ex.q).split('{}'), w = i => Math.max(4, ...ex.a[i].map(x => x.length)) + 3;
    put(host, html`<div class="qcard"><p class="q" lang="de">${raw(parts.map((p, i) => inline0(p) + (i < parts.length - 1 ? `<input class="gap" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Gap ${i + 1}" style="width:${w(k++)}ch">` : '')).join(''))}</p>${ex.sub ? html`<p class="sub">${ex.sub}</p>` : ''}<div data-fb></div></div>${keysRow()}`);
    const ins = [...host.querySelectorAll('input')]; ins[0]?.focus({ preventScroll: true });
    return { check: () => { let ok = true, note = ''; ins.forEach((n, i) => { const j = judge(n.value, ex.a[i]); n.disabled = true; n.classList.add(j === 'ok' ? 'right' : 'wrong'); if (j !== 'ok') ok = false; if (j === 'case') note = 'Check the capital letter.'; if (j === 'near') note = 'Very close. Check the spelling.'; }); finish(ok, ins.map(n => n.value).join(' / '), note); } };
  }
  put(host, html`<div class="qcard"><p class="q" lang="${ex.lang || 'de'}">${ex.html ? raw(ex.html) : inline(ex.q)}</p>${ex.hint ? html`<p class="mute small">${ex.hint}</p>` : ''}<label class="sr" for="xin">Your answer</label><input id="xin" lang="de" style="width:100%;max-width:560px" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><div data-fb></div></div>${ex.a.every(x => /^[\d.,:\s]+$/.test(x)) ? '' : keysRow()}`);
  const inp = $('#xin', host); inp.focus({ preventScroll: true });
  return { check: () => { const j = judge(inp.value, ex.a); inp.disabled = true; inp.classList.add(j === 'ok' ? 'right' : 'wrong'); finish(j === 'ok', inp.value, j === 'case' ? 'Check the capital letters.' : j === 'near' ? 'Very close. Check the spelling.' : ''); } };
}
const inline0 = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(?!\s)(.+?)\*/g, '<i lang="de">$1</i>');

// Runs a list. onItem(ex, ok, given, index); onDone({right,total,wrong[]}). With `quit` (an address) it takes the whole screen.
export function run(host, list, { onItem, onDone, onFix, retry = true, before, quit, title } = {}) {
  let i = 0, right = 0, wrong = [], q = list.map((ex, k) => [ex, k]), first = q.length, cur, answered = false, dead = false;
  const focus = on => { if (!quit) return; document.body.classList.toggle('focus', on); document.body.classList.toggle('narrow', on); for (const c of host.parentElement?.children || []) if (c !== host) c.hidden = on; }; focus(true); if (quit) scrollTo(0, 0);
  const finishAll = () => { dead = true; focus(false); removeEventListener('keydown', key); onDone?.({ right, total: first, wrong }); };
  function show() {
    if (i >= q.length) return finishAll();
    answered = false; const [ex, k] = q[i];
    put(host, html`<div class="stage"><div class="top">${quit ? html`<button class="btn plain sq" type="button" data-quit aria-label="Stop">${icon('cross')}</button>` : ''}${bar(i / q.length)}<span class="num small mute">${i + 1} of ${q.length}</span></div>${title ? html`<h1 class="fh">${title}</h1>` : ''}<div data-ex></div><div class="row act"><button class="btn pri" type="button" data-go>Check answer</button></div></div>`);
    if (quit) $('[data-quit]', host).onclick = () => go(quit);
    const b = $('[data-go]', host), slot = $('[data-ex]', host);
    before?.(ex, slot);
    cur = mount(slot, ex, (ok, given) => { answered = true; if (i < first) { ok ? right++ : wrong.push(k); } if (!ok && retry && q.length < first * 2) q.push([ex, k]); onItem?.(ex, ok, given, k, i < first); b.hidden = false;
      if (!ok && ex.soft) { const o = document.createElement('button'); o.type = 'button'; o.className = 'btn plain'; o.textContent = 'My answer fits too'; b.after(o); const at = i; o.onclick = () => { o.remove(); if (at < first) { right++; wrong = wrong.filter(x => x !== k); } if (retry && q.at(-1)[1] === k && q.length > first) q.pop(); onFix?.(ex, k); b.textContent = i + 1 < q.length ? 'Next' : 'Finish'; b.focus(); }; } b.textContent = i + 1 < q.length ? 'Next' : 'Finish'; b.focus({ preventScroll: true }); });
    b.hidden = !cur.check; b.onclick = () => answered ? (i++, show()) : cur.check();
  }
  function key(e) {
    if (dead || !host.isConnected) return removeEventListener('keydown', key);
    if (e.key === 'Enter' && !e.target.matches('button,a,textarea')) { e.preventDefault(); answered ? (i++, show()) : cur.check?.(); }
    else if (!e.target.matches('input,textarea,select') && cur.key && !answered) cur.key(e.key);
  }
  addEventListener('keydown', key); show(); if (!quit) host.scrollIntoView({ block: 'center' }); return { stop: () => { dead = true; removeEventListener('keydown', key); } };
}
export const result = (r, again, nextHref, nextLabel) => html`<p class="score">${r.right} of ${r.total}</p><p class="lead">${r.right === r.total ? 'Everything right. Perfekt!' : r.right / r.total >= .8 ? 'Well done. The ones you missed come back in your reviews.' : 'Read the explanation again, then repeat. The ones you missed come back in your reviews.'}</p><div class="row">${nextHref ? html`<a class="btn pri" href="${nextHref}">${nextLabel}</a>` : ''}<button class="btn" type="button" data-again>${again}</button></div>`;
