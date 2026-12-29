// Loads the JSON packs once and keeps them.
const cache = new Map();
export function load(name) {
  if (!cache.has(name)) cache.set(name, fetch(`data/${name}.json`).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json(); }).catch(e => { cache.delete(name); throw e; }));
  return cache.get(name);
}
let V;
export async function vocab() {
  if (V) return V;
  const parts = await Promise.all(['a1', 'a2', 'b1', 'b2'].map(l => load('vocab-' + l)));
  const all = parts.flat(), by = new Map(all.map(x => [x.id, x])), unit = {};
  for (const x of all) (unit[x.u] ??= []).push(x);
  return V = { all, by, unit };
}
let F; const F2 = {};
// Other entries for the same word: treffen / sich treffen, laut (loud) / laut (according to)
export const others = x => F2[x.id] || [];
export async function lookup() {
  if (F) return F;
  const [v, forms] = await Promise.all([vocab(), load('forms')]);
  const N = new Map(), O = new Map(); // "Teile" (parts) and "teile" (I share) differ only in the capital letter
  for (const x of v.all) { const w = x.de.split(',')[0].split('|')[0].replace(/ \(.*/, '').trim().replace(/^sich /, '').toLowerCase(), m = x.k === 'n' ? N : O; if (!m.has(w)) m.set(w, x); else if (m.get(w).en !== x.en) (F2[m.get(w).id] ??= []).push(x); }
  return F = t => { const l = t.toLowerCase(), f = k => v.by.get(forms[k]); return (t[0] === l[0] ? O.get(l) || f(l) || N.get(l) : N.get(l) || f(l[0].toUpperCase() + l.slice(1)) || O.get(l) || f(l)) || null; };
}
export const shown = x => (x.k === 'n' && x.art ? x.art + ' ' : '') + x.de;
export const pluralOf = x => x.pl === 'pl' ? 'nur Plural' : x.pl && !x.pl.startsWith('-') ? 'die ' + x.pl : '';
