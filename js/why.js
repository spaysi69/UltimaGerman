// Why a noun is der, die or das: one short sentence for word cards, exercises and the article course.
import { html, inline, hash } from './ui.js';
import { load } from './data.js';
import { ART } from './genus.js';
export const G1 = { der: 'm', die: 'f', das: 'n' }, ARTS = ['der', 'die', 'das'];
let W = null;
export const loadWhy = () => load('why').then(d => W = d, () => null);
const RED = new Set('Person Schweiz Hand Haut Stadt Welt Brust Stirn Nation Fakultät'.split(' '));
const SCENE = {
  m: ['Picture it **under water**: fish swim all around it.', 'Picture it **under water**, at the bottom of the sea.', 'Picture it **under water**, full of air bubbles.'],
  f: ['Picture it **on fire**: flames on every side.', 'Picture it **on fire**, bright in the dark.', 'Picture it **on fire**, too hot to touch.'],
  n: ['Picture it **overgrown**: leaves cover all of it.', 'Picture it **overgrown**, deep in a green jungle.', 'Picture it **overgrown**, with roots and flowers.']
};
export const trick = x => { const g = G1[x.art]; return g === 'f' && RED.has(x.de) ? 'Picture it in the red light **of a fire**.' : SCENE[g][parseInt(hash(x.de), 36) % 3]; };
const share = e => { const [a, b] = e.a || e.n; return b ? a / b : 1; };
export const sure = r => r >= .985 ? 'always' : r >= .93 ? 'almost always' : r >= .78 ? 'usually' : 'often';
const ENDT = { chen: 'Everything made small with **-chen** is *das*, always.', lein: 'Everything made small with **-lein** is *das*, always.', in: 'Women and girls in **-in** are always *die*.', er: 'Nouns in **-er** are usually *der*, above all people and tools.', en: 'Nouns in **-en** are often *der*, unless they come from a verb.' };
export const endText = s => { const e = W?.ends.find(x => x.s === s); return ENDT[s] || (e ? `Nouns in **-${s}** are ${sure(share(e))} *${ART[e.g]}*.` : ''); };
export const GT = {
  male: 'A man or a boy is *der*.', female: 'A woman or a girl is *die*.', adj: 'It works like an adjective: *der* for a man, *die* for a woman.', time: 'Days, months, seasons and most parts of the day are *der*.', weather: 'Rain, snow, wind and storms are *der*.',
  drink: 'Wine, spirits and hot drinks are *der*.', compass: 'The points of the compass are *der*.', money: 'Most currencies are *der*.', stone: 'Rocks and mountains are *der*.', plant: 'Most trees and flowers are *die*.', lang: 'Languages are *das*.', mat: 'Metals and many materials are *das*.',
  young: 'Children and young animals are *das*.', venue: 'Places to eat, sleep and go out are often *das*.', part: 'Fractions and many measures are *das*.', erl: 'Small things in **-erl** and **-l** are always *das*.', ge: 'A group or a result with **Ge-** in front is mostly *das*.', animal: 'Wild animals, dogs, fish and birds are mostly *der*.',
  farm: 'Farm animals as a species are mostly *das*.', general: 'The word for a whole category is often *das*.', at: 'Foreign words in **-at** for things are usually *das*.', al: 'Foreign words in **-al** for things are usually *das*.'
};
/** {g, k: kind, id: rule id or '', t: markdown} for a course noun, or null */
export function why(x) {
  if (!W || x?.k !== 'n' || !G1[x.art] || x.pl === 'pl') return null; const c = W.w[x.de]; if (!c) return null;
  const k = c[0], v = c.slice(2), a = x.art, g = G1[a], w = (id, t) => ({ g, k, id, t });
  if (k === 'e') return w(c, endText(v)); if (k === 'g') return w(c, GT[v] || '');
  if (k === 's') return w('g:stem', `It comes from the verb *${v}*, with no ending: *der*.`); if (k === 't') return w('g:tverb', `It comes from the verb *${v}* and ends in **-t**: *die*.`);
  if (k === 'c') return w('', `The last part decides: *${a} ${v}*.`); if (k === 'i') return w('g:inf', 'A verb used as a noun is always *das*.');
  if (k === 'l') return w('g:loan', `It copies the German word for the same thing: *${a} ${v}*.`);
  if (k === 'x' && v === 'chen') return w('', `An exception. This **-chen** doesn’t make anything small, so it’s *${a} ${x.de}*. ${trick(x)}`);
  if (k === 'x') return w('', `An exception. ${endText(v).replace(/\.$/, '')}, but this one is *${a}*. ${trick(x)}`);
  return w('', `No rule helps here. ${trick(x)}`);
}
/** The same for any noun, from a Genus guess */
export const whyGuess = q => q.how === 'fem' ? ENDT.in : q.how === 'tail' ? `The last part decides: *${ART[q.g]} ${q.x}*.` : q.how === 'end' ? endText(q.x) : q.how === 'ge' ? GT.ge : '';
export const whyLine = x => { const w = why(x), t = twoText(x?.de); return w ? html`<p class="why g-${w.g}">${inline(w.t)}</p>${t && x.k === 'n' ? html`<p class="small twoart">${inline(t)}</p>` : ''}` : ''; };
/** "der See" and "die See": nouns with two articles */
export const twoText = w => { const t = W?.two[w]; if (!t) return ''; const [k, ...L] = t, p = L.map(([a, m]) => `*${a} ${w}* ${k === '=' ? `(${m})` : m}`); return k === '=' ? `Careful, the article changes the meaning: ${p.join(', ')}.` : L.every(([, m]) => m === L[0][1]) ? `Both are right: *${L.map(([a]) => a).join('* or *')} ${w}*.` : `Both are right: ${p.join(', ')}.`; };
export const whyData = () => W;
