// Pictures: small illustrations for words and menus, and the photo header of each station.
import { html, raw } from './ui.js';
import { load } from './data.js';
let P = { svg: {}, w: {} }, credits;
export const loadPics = () => load('pics').then(x => { P = x; }).catch(() => { });
export const pic = (name, size) => P.svg[name] ? raw(`<svg class="pic" viewBox="0 0 32 32" aria-hidden="true"${size ? ` style="--s:${size}px"` : ''}>${P.svg[name]}</svg>`) : '';
export const picOf = id => pic(P.w[id]);
const getCredits = () => credits ??= fetch('img/credits.json').then(r => r.json()).catch(() => ({}));
// The station's photo with its name plate. `title` and `sub` are html`` results or plain text.
export async function hero(n, title, sub, mark = n) {
  const c = (await getCredits())['s' + n];
  return html`<header class="hero"><img src="img/s${n}.jpg" alt="" width="1024" height="680" fetchpriority="high">${c ? html`<a class="credit" href="${c.src}" target="_blank" rel="noopener">Photo: ${c.author}</a>` : ''}<div class="plate"><span class="rnd" aria-hidden="true">${mark}</span><div><h1>${title}</h1>${sub ? html`<p>${sub}</p>` : ''}</div></div></header>`;
}
