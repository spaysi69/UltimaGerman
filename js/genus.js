// Gender of German nouns: rules, reasons and guesses. No DOM here, so the build script can use it too.
export const ART = { m: 'der', f: 'die', n: 'das' };
// [ending, gender, shortest stem in front of it, strong?]. The longest matching ending wins.
export const ENDS = [
  ['heit', 'f', 2, 1], ['keit', 'f', 2, 1], ['ung', 'f', 2, 1], ['schaft', 'f', 2, 1], ['tät', 'f', 2, 1], ['ion', 'f', 2, 1], ['enz', 'f', 3, 1], ['anz', 'f', 4, 1], ['ik', 'f', 2, 1], ['ur', 'f', 3, 1], ['ei', 'f', 3, 1], ['ie', 'f', 2, 1],
  ['ade', 'f', 2, 1], ['age', 'f', 2, 1], ['ette', 'f', 2, 1], ['ine', 'f', 3, 1], ['ose', 'f', 2, 1], ['itis', 'f', 2, 1], ['thek', 'f', 2, 1], ['e', 'f', 2, 0],
  ['chen', 'n', 2, 1], ['lein', 'n', 2, 1], ['ment', 'n', 2, 1], ['tum', 'n', 3, 1], ['um', 'n', 3, 1], ['ett', 'n', 3, 1], ['ma', 'n', 2, 1], ['gramm', 'n', 2, 1], ['fon', 'n', 2, 1], ['skop', 'n', 2, 1], ['em', 'n', 3, 1], ['nis', 'n', 3, 0], ['o', 'n', 2, 0], ['ing', 'n', 3, 0],
  ['ling', 'm', 3, 1], ['ismus', 'm', 2, 1], ['ist', 'm', 3, 1], ['ant', 'm', 3, 1], ['ent', 'm', 3, 0], ['or', 'm', 3, 1], ['eur', 'm', 3, 1], ['är', 'm', 3, 1], ['ig', 'm', 2, 1], ['ich', 'm', 2, 1], ['us', 'm', 3, 1], ['er', 'm', 2, 0], ['en', 'm', 2, 0]
].sort((a, b) => b[0].length - a[0].length);
export const ending = w => { const l = w.toLowerCase(); return ENDS.find(([s, , n]) => l.endsWith(s) && l.length - s.length >= n && !(s === 'us' && l.endsWith('aus')) && !(s === 'um' && l.endsWith('aum')) && /[aeiouäöüy]/.test(l.slice(0, -s.length))) || null; };
const link = p => { const o = [p]; for (const s of ['ens', 'es', 'en', 'er', 'n', 's', 'e']) if (p.length - s.length > 2 && p.endsWith(s)) o.push(p.slice(0, -s.length)); return o; };
/** Last word of a compound: tail must be a known noun, the rest a known word (or be long enough). */
export function tail(w, noun, known) {
  const l = w.toLowerCase();
  if (w.includes('-')) { const t = w.slice(w.lastIndexOf('-') + 1); return /^[A-ZÄÖÜ][a-zäöüß]{2}/.test(t) && noun(t) ? t : ''; }
  for (let i = 2; i <= l.length - 3; i++) {
    const t = l[i].toUpperCase() + l.slice(i + 1), p = l.slice(0, i); if (!noun(t)) continue;
    if (link(p).some(known)) return t;
  }
  return '';
}
/** Female form in -in: the noun without -in is a known der-word. */
export function fem(w, gen) {
  if (!/in$/.test(w)) return ''; const b = w.slice(0, -2), u = b.replace(/ä(?=[^äöü]*$)/, 'a').replace(/ö(?=[^äöü]*$)/, 'o').replace(/ü(?=[^äöü]*$)/, 'u').replace(/^Ä/, 'A');
  return [b, b + 'e', u, u + 'e', b + 'er'].find(x => (gen(x) || '').includes('m')) || '';
}
export const cap = w => w ? w[0].toUpperCase() + w.slice(1) : w;
const PRE = 'haupt neben vor nach über unter ein aus ab an auf mit zu rück wieder selbst sonder gegen ober innen außen erd fach mittel zwischen durch um bei hoch nah fern kern groß klein alt neu jung frei halb voll welt lebens arbeits not schnell rot blau grün weiß schwarz warm kalt heiß kurz lang end grund ur un mega super mini anti ex bio öko tele auto mikro makro video multi inter hyper schau spiel fahr wohn schlaf ess trink schreib lese bade wasch koch back brat bügel näh stand sitz park tank reise wander kletter schwimm tanz sing lern lehr prüf mess rechen zähl misch rühr spül putz kehr müll heiz kühl brenn leucht blink dreh steck klapp roll rutsch schiebe zieh trag hänge lauf spring wurf schieß schlag'.split(' ');
/** Dictionary lookup with explanations. d = data/genus.json */
export class Genus {
  constructor(d) {
    this.g = new Map(); this.low = new Set(PRE);
    for (const k of 'mfn') for (const w of d[k].split(' ')) this.add(w, k);
    for (const x of d.b.split(' ').filter(Boolean)) { const [w, g] = x.split(':'); this.add(w, g); }
  }
  add(w, g) { this.g.set(w, g); this.low.add(w.toLowerCase()); if (/e$/.test(w)) this.low.add(w.slice(0, -1).toLowerCase()); }
  gen(w) { return this.g.get(w) || ''; }
  /** {g: 'm'|'mf'|'', how: 'list'|'fem'|'tail'|'end'|'ge'|'', x} */
  guess(w, skip) {
    const own = !skip && this.gen(w); if (own) return { g: own, how: 'list' };
    const e = ending(w); if (e && e[3] && e[0].length > 3) return { g: e[1], how: 'end', x: e[0] };
    const f = fem(w, x => x === w ? '' : this.gen(x)); if (f) return { g: 'f', how: 'fem', x: f };
    const t = tail(w, x => x !== w && x.length > 2 && !!this.gen(x), p => this.low.has(p)); if (t) return { g: this.gen(t), how: 'tail', x: t };
    if (e) return { g: e[1], how: 'end', x: e[0] };
    if (/^Ge[a-zäöü]{3,}$/.test(w)) return { g: 'n', how: 'ge' };
    return { g: '', how: '' };
  }
}
