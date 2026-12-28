// Worker: offline spelling and grammar check. LanguageTool rules (through nlprule) plus our own checks.
import init, { Checker } from '../vendor/nlprule/nlpw.js';
import { langcheck, ownWords } from './langcheck.js';
let ready;
const get = async (f, json) => { const r = await fetch(new URL('../' + f, import.meta.url)); if (!r.ok) throw new Error(f); return json ? r.json() : new Uint8Array(await r.arrayBuffer()); };
const start = () => ready ??= (async () => { const [t, r, , f, x, ...v] = await Promise.all([get('vendor/nlprule/nlp_de_tokenizer.bin.gz'), get('vendor/nlprule/nlp_de_rules.bin.gz'), init(), get('data/forms.json', 1), get('data/known.json', 1), ...['a1', 'a2', 'b1', 'b2'].map(l => get(`data/vocab-${l}.json`, 1))]); const own = ownWords(v.flat(), f); for (const w of x) own.add(w.toLowerCase()); return { c: new Checker(t, r), own }; })();
export const merge = (a, b) => [...a, ...b.filter(x => !a.some(y => x.from < y.to && y.from < x.to))].sort((x, y) => x.from - y.from);
onmessage = async e => { const { id, text } = e.data; try { const { c, own } = await start(); postMessage({ id, ok: merge(langcheck(JSON.parse(c.tags(text)), w => c.known(w), own), JSON.parse(c.check(text))) }); } catch (x) { ready = null; postMessage({ id, err: String(x?.message || x) }); } };
