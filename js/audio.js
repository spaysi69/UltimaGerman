// Plays the bundled recordings (MP3 clips packed into one file per topic); falls back to the browser's German voice.
import { html, put, icon, mmss, clamp } from './ui.js';
import { S, keepAlive } from './store.js';
import { N, speak, hush, listen } from './phone.js';
let index = null; const packs = new Map(), urls = new Map();
const getIndex = () => index ??= fetch('audio/index.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
const getPack = p => { if (!packs.has(p)) packs.set(p, fetch(`audio/${p}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { packs.delete(p); return null; })); return packs.get(p); };
export async function clip(pack, id) {
  const k = pack + '/' + id; if (urls.has(k)) return urls.get(k);
  const ix = (await getIndex())[pack]?.[id]; if (!ix) return null;
  const buf = await getPack(pack); if (!buf) return null;
  const [off, len, dur, marks] = ix, u = { url: URL.createObjectURL(new Blob([buf.slice(off, off + len)], { type: 'audio/mpeg' })), dur, marks: marks || [0], buf: buf.slice(off, off + len) };
  urls.set(k, u); return u;
}
export const preload = pack => { getIndex().then(() => getPack(pack)); };
export async function hasClip(pack, id) { return !!(await getIndex())[pack]?.[id]; }
// One shared element, unlocked by the first tap, so phones allow later playback after a download.
const el = new Audio(); el.preload = 'auto'; let unlocked = false, seq = 0, endCb = null;
const SIL = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
addEventListener('pointerdown', () => { if (unlocked) return; unlocked = true; el.src = SIL; el.play().catch(() => { }); }, { once: true, capture: true });
const cap = {}; let voice;
const pickVoice = () => { const v = speechSynthesis.getVoices().filter(x => /^de/i.test(x.lang)); return v.find(x => /de.AT/i.test(x.lang)) || v.find(x => /natural|premium|enhanced|google/i.test(x.name)) || v[0]; };
export function tts(text, rate = 1) {
  if (N) return speak(text, clamp(rate, .5, 1.5) * .95);
  if ('speechSynthesis' in window) voice ??= pickVoice();
  // Without a German voice on the device, a claude.ai page can use a Claude voice.
  if (!voice && cap.tts) return cap.tts.speak(text.slice(0, 2000), { rate: clamp(rate, .7, 1.5), language: 'de-DE' }).then(() => true, () => false);
  return new Promise(res => {
    if (!('speechSynthesis' in window)) return res(false);
    const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = rate * .95; if (voice) u.voice = voice;
    u.onend = () => res(true); u.onerror = () => res(false); speechSynthesis.cancel(); speechSynthesis.speak(u);
  });
}
export function stop() { seq++; el.pause(); if (N) hush(); else if ('speechSynthesis' in window) speechSynthesis.cancel(); cap.tts?.stop?.(); endCb?.(); endCb = null; }
export async function play(pack, id, { text, rate, from = 0, to } = {}) {
  stop(); const me = ++seq, c = await clip(pack, id); if (me !== seq) return false;
  if (!c) return text ? tts(text, rate || S.set.rate) : false;
  return new Promise(res => {
    const fin = ok => { el.onended = el.onerror = el.ontimeupdate = null; endCb = null; res(ok); };
    endCb = () => fin(false);
    el.src = c.url; el.playbackRate = rate || S.set.rate; el.preservesPitch = true;
    el.onended = () => fin(true); el.onerror = () => { fin(false); if (text) tts(text); };
    el.ontimeupdate = () => { keepAlive(); if (to && el.currentTime >= to) { el.pause(); fin(true); } };
    const go = () => { if (from) el.currentTime = from; el.play().catch(() => fin(false)); };
    from ? el.onloadedmetadata = () => { el.onloadedmetadata = null; go(); } : go();
  });
}
export const spk = (pack, id, text, label = 'Listen') => html`<button class="spk" type="button" data-spk="${pack}|${id}" data-txt="${text || ''}" aria-label="${label}" title="${label}">${icon('play')}</button>`;
document.addEventListener('click', e => { const b = e.target.closest?.('[data-spk]'); if (!b) return; e.stopPropagation(); const [p, i] = b.dataset.spk.split('|'); play(p, i, { text: b.dataset.txt }); });
export const wordPack = x => 'w-' + String(x.u).padStart(2, '0');

// Full player: play, scrub, speed, highlighted lines. With `plays` it behaves like the exam: no pausing or rewinding.
export function player(host, { pack, id, lines, listEl, plays, onEnd, onPlay, label = 'Play' }) {
  let used = 0, c = null, me = 0, rate = S.set.rate, playing = false; const exam = plays > 0;
  const draw = () => {
    put(host, html`<div class="player"><button class="pbtn" type="button" aria-label="${playing ? 'Pause' : label}" ${exam && (playing || used >= plays) ? 'disabled' : ''}>${icon(playing ? 'stop' : 'play')}</button>
      ${exam ? html`<div style="flex:1"><b>${playing ? 'Playing' : used >= plays ? 'Finished' : used ? 'Play the second time' : 'Start the recording'}</b><div class="small mute num"><span data-t>${mmss(c?.dur || 0)}</span>, ${plays - used} of ${plays} left</div></div>`
        : html`<input type="range" min="0" max="${c?.dur || 1}" step="0.1" value="0" aria-label="Position"><span class="small num mute" data-t>0:00</span><select aria-label="Speed">${[.6, .75, .9, 1, 1.15, 1.3].map(r => html`<option ${r === rate ? 'selected' : ''} value="${r}">${r}×</option>`)}</select>`}</div>`);
    const b = host.querySelector('.pbtn'); b.onclick = toggle; if (exam && (playing || used >= plays)) b.disabled = true;
    const r = host.querySelector('input'), s = host.querySelector('select');
    if (r) r.oninput = () => { if (el.dataset.k === pack + id) el.currentTime = +r.value; }; if (s) s.onchange = () => { rate = +s.value; if (playing) el.playbackRate = rate; };
  };
  const mark = t => { if (!listEl) return; const m = c.marks; let k = -1; for (let i = 0; i < m.length; i++) if (t >= m[i] - .05) k = i; [...listEl.children].forEach((x, i) => x.classList.toggle('on', playing && i === k)); };
  async function start(from, to) {
    c = await clip(pack, id);
    if (!c) { put(host, html`<div class="note warn">The recording couldn't be loaded. ${lines ? 'Your browser’s German voice reads the text instead.' : 'Check your connection and reload the page.'}</div>`); if (lines) for (const l of lines) await tts(l, rate); return; }
    stop(); me = ++seq; playing = true; if (exam) used++; onPlay?.(used); draw();
    if (el.dataset.k !== pack + id || from != null || exam) { el.src = c.url; el.dataset.k = pack + id; }
    el.playbackRate = exam ? 1 : rate; el.preservesPitch = true;
    const over = () => { el.onended = el.ontimeupdate = null; endCb = null; const was = playing; playing = false; draw(); mark(-1); return was; };
    endCb = () => { over(); };
    el.onended = () => { over(); el.dataset.k = ''; onEnd?.(used); };
    el.ontimeupdate = () => { keepAlive(); const t = el.currentTime, q = host.querySelector('input'), d = host.querySelector('[data-t]'); if (q && document.activeElement !== q) q.value = t; if (d) d.textContent = mmss(exam ? c.dur - t : t); mark(t); if (to && t >= to) { el.pause(); over(); el.dataset.k = ''; } };
    if (from) { el.onloadedmetadata = () => { el.onloadedmetadata = null; el.currentTime = from; el.play(); }; } else el.play().catch(() => over());
  }
  function toggle() { if (playing) { if (!exam) { el.pause(); const e = endCb; endCb = null; e?.(); } } else start(el.dataset.k === pack + id && el.currentTime > 0 && !exam ? null : 0); }
  draw(); clip(pack, id).then(x => { if (x) { c = x; draw(); } });
  return { line: i => c && start(c.marks[i] || .001, c.marks[i + 1] ? c.marks[i + 1] - .1 : undefined), start, stop, used: () => used };
}

// Recording the learner. The claude.ai page functions are fetched early, because they must be called directly from a tap.
export const warm = () => { if (window.claude?.use) for (const k of ['microphone', 'dictation', 'tts']) window.claude.use(k).then(x => cap[k] = x).catch(() => { }); };
export async function recorder() {
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return null; }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(stream, type ? { mimeType: type } : {}), parts = [];
  r.ondataavailable = e => parts.push(e.data); r.start();
  const iv = setInterval(keepAlive, 5000);
  return { stop: () => new Promise(res => { r.onstop = () => { clearInterval(iv); stream.getTracks().forEach(t => t.stop()); res(URL.createObjectURL(new Blob(parts, { type: r.mimeType }))); }; r.stop(); }) };
}
// Speech to text: the page's own dictation on claude.ai, otherwise the browser's recogniser. Returns null when neither exists.
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canDictate = () => N ? N.canListen() : !!(cap.dictation || (Rec && !window.claude?.use));
let sink = null, wired = false, fin = '';
export function dictate(onText) {
  if (N) return listen(t => { keepAlive(); onText(t, true); });
  const d = cap.dictation;
  if (d) {
    fin = ''; sink = onText;
    if (!wired) { wired = true; d.onFinal(({ text }) => { fin += (fin ? ' ' : '') + text.trim(); sink?.(fin, true); }); d.onPartial(({ text }) => { keepAlive(); sink?.((fin ? fin + ' ' : '') + text, false); }); }
    return d.start().then(() => ({ stop: async () => { await d.stop(); } })).catch(() => null);
  }
  if (!Rec || window.claude?.use) return Promise.resolve(null);
  const r = new Rec(); r.lang = 'de-AT'; r.continuous = true; r.interimResults = true;
  r.onresult = e => { let t = ''; for (const x of e.results) t += x[0].transcript + ' '; keepAlive(); onText(t.trim(), e.results[e.results.length - 1].isFinal); };
  return new Promise(res => { r.onstart = () => res({ stop: async () => r.stop() }); r.onerror = () => res(null); try { r.start(); } catch { res(null); } });
}
