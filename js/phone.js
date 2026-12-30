// The Android app (folder android/) shows these pages and lends them the phone's voice, ear, files and colours through window.UG.
import { $, toast } from './ui.js';
export const N = window.UG?.listen ? window.UG : null;
const hub = new EventTarget(), once = (k, f) => { const g = e => f(e.detail) && hub.removeEventListener(k, g); hub.addEventListener(k, g); return () => hub.removeEventListener(k, g); };
if (N) {
  addEventListener('ug:native', e => hub.dispatchEvent(new CustomEvent(e.detail.k, { detail: e.detail.v })));
  const R = document.documentElement, hex = c => '#' + c.match(/[\d.]+/g).slice(0, 3).map(x => Math.round(+x).toString(16).padStart(2, '0')).join('');
  const bars = () => { const t = $('#tabs'), bg = hex(getComputedStyle(document.body).backgroundColor); N.bars(bg, t && getComputedStyle(t).display !== 'none' ? hex(getComputedStyle(t).backgroundColor) : bg, R.style.colorScheme === 'dark'); };
  const dark = on => { R.style.colorScheme = on ? 'dark' : 'light'; bars(); };
  hub.addEventListener('dark', e => dark(e.detail)); hub.addEventListener('toast', e => toast(e.detail)); dark(N.dark());
  new MutationObserver(bars).observe(document.body, { attributes: true, attributeFilter: ['class'] }); addEventListener('resize', bars);
}
let n = 0, off = null;
// Reads aloud. The promise says whether the text was read to the end.
export const speak = (text, rate) => new Promise(res => { off?.(); const id = 's' + ++n, end = ok => { a(); b(); off = null; res(ok); return true; }, a = once('said', x => x === id && end(true)), b = once('mute', x => x === id && end(false)); off = () => end(false); N.speak(text, rate, id); });
export const hush = () => { if (!off) return; off(); N.hush(); };
// Speech to text: onText gets everything said so far.
export function listen(onText) {
  let fin = ''; const add = t => (fin ? fin + ' ' : '') + t, a = once('part', t => { onText(add(t), false); }), b = once('text', t => { fin = add(t); onText(fin, true); }), end = () => { a(); b(); };
  return new Promise(res => { once('ear', s => { if (s === 'on') { res({ stop: async () => { N.hush(); setTimeout(end, 1500); } }); return false; } end(); res(null); return true; }); N.listen(); });
}
