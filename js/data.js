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
let F;
export async function lookup() {
  if (F) return F;
  const [v, forms] = await Promise.all([vocab(), load('forms')]);
  const base = new Map();
  for (const x of v.all) { const w = x.de.split(',')[0].split('|')[0].trim().replace(/^sich /, '').toLowerCase(); if (!base.has(w)) base.set(w, x); }
  return F = t => { const l = t.toLowerCase(); return base.get(l) || v.by.get(forms[l]) || null; };
}
export const shown = x => (x.k === 'n' && x.art ? x.art + ' ' : '') + x.de;
export const pluralOf = x => x.pl === 'pl' ? 'nur Plural' : x.pl && !x.pl.startsWith('-') ? 'die ' + x.pl : '';
