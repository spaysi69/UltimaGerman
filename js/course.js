// Course logic: units, progress, pace and the daily plan.
import { S, C, save, today } from './store.js';
import { load, vocab } from './data.js';
import { due, has } from './srs.js';
import { dayKey, levelOf } from './ui.js';
import { tutor, steps, stepsLeft } from './tutor.js';
export const PARTS = [['talk', 'Dialogue'], ['lesson', 'Lesson'], ['words', 'Words'], ['grammar', 'Grammar'], ['real', 'Real life'], ['write', 'Writing'], ['speak', 'Speaking']];
export const last = () => S.set.target === 'B1' ? 30 : 42;
export const isDone = n => n < S.set.start || !!S.st[n]?.skip || PARTS.every(([k]) => S.st[n]?.[k]);
export const partsDone = n => PARTS.filter(([k]) => S.st[n]?.[k]).length;
export function current() { for (let n = S.set.start; n <= last(); n++) if (!isDone(n)) return n; return last(); }
export const finished = () => { for (let n = S.set.start; n <= last(); n++) if (!isDone(n)) return false; return true; };
export function setPart(n, k) { const a = S.st[n] ??= {}; if (!a[k]) { a[k] = 1; save(); } mark('st'); }
export const HOURS = { A1: 9, A2: 11, B1: 14, B2: 19 };
export function pace() {
  let h = 0; for (let n = S.set.start; n <= last(); n++) if (!isDone(n)) h += HOURS[levelOf(n)] * (1 - partsDone(n) / PARTS.length);
  h += 30; const days = Math.ceil(h * 60 / S.set.minutes), f = new Date(); f.setDate(f.getDate() + days);
  let left = null, need = null; if (S.set.date) { left = daysTo(S.set.date); need = left > 0 ? Math.ceil(h * 60 / left / 5) * 5 : null; }
  return { hours: Math.round(h), days, finish: dayKey(f), left, need };
}
export function daysTo(k) { const [y, m, d] = k.split('-').map(Number), n = new Date(); return Math.round((new Date(y, m - 1, d) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); }

export async function newWords() { // unseen words from the start unit up to the current one
  const { unit } = await vocab(), cur = current(), o = [];
  for (let u = S.set.start; u <= cur; u++) for (const w of unit[u] || []) if (!has('r:' + w.id)) o.push(w);
  return [...o.filter(w => !w.m), ...o.filter(w => w.m)]; // words only one textbook lists come last
}
export async function unitWords(n) { const l = (await vocab()).unit[n] || [], w = l.filter(x => !x.m); return { all: w.length, seen: w.filter(x => has('r:' + x.id)).length, more: l.length - w.length, rest: l.filter(x => x.m && !has('r:' + x.id)).length }; } // a unit needs its core words
export function producible(limit = 10) { // recognition is stable, so ask for active recall
  const o = []; for (const id in C) if (id.startsWith('r:') && C[id][7] === 2 && C[id][1] >= 5 && C[id][5] > 1 && !has('p:' + id.slice(2))) { o.push(id.slice(2)); if (o.length >= limit) break; } return o;
}
export function mark(k) { plan0(); if (!S.plan.did[k]) { S.plan.did[k] = 1; save(); if (S.plan.items?.some(i => i.k === k)) dispatchEvent(new CustomEvent('ug:done', { detail: k })); } }
const plan0 = () => { const d = dayKey(); if (S.plan?.day !== d) S.plan = { day: d, items: null, did: {} }; return S.plan; };
// A lesson is spread over days: today's share counts as done after a few steps
export function stepDone() { const p = plan0(); p.les = (p.les || 0) + 1; if (p.les >= (p.goal || 3)) mark('st'); else save(); }
export const replan = () => { if (S.plan) S.plan.items = null; };

const DR = { A1: ['plurals', 'present', 'cases', 'numbers'], A2: ['perfect', 'cases', 'endings', 'numbers', 'dictation', 'stress'], B1: ['endings', 'verbprep', 'preterite', 'connectors', 'gaps', 'dictation', 'relative', 'stress'], B2: ['cut', 'gaps', 'nvv', 'verbprep', 'subjunctive', 'endings', 'adjprep', 'connectors'] };
export function weakestDrill(lv) { const l = DR[lv]; return [...l].sort((a, b) => sc(a) - sc(b))[0]; function sc(k) { const a = S.dr[k]; return a ? a[0] / a[1] * .6 + Math.min(1, a[1] / 120) * .4 : (l.indexOf(k)) * .01; } }
export const DRILL_NAME = { articles: 'der, die, das', plurals: 'Plurals', present: 'Present tense', preterite: 'Präteritum', perfect: 'Perfekt', subjunctive: 'Konjunktiv II', cases: 'Prepositions and cases', endings: 'Adjective endings', verbprep: 'Verbs with prepositions', adjprep: 'Adjectives with prepositions', nvv: 'Fixed verb phrases', connectors: 'Connectors', relative: 'Relative pronouns', cut: 'Cut-off text (B2 reading 3)', gaps: 'Missing words (B2 reading 4)', numbers: 'Numbers by ear', dictation: 'Dictation', stress: 'Word stress', sounds: 'Sound pairs', translate: 'Say it in German' };

export async function plan() {
  const p = plan0(); if (p.items) return p;
  const M = S.set.minutes, n = current(), lv = levelOf(n), L = (await load('lessons'))[n - 1], items = [], d = due().length, fresh = (await newWords()).length;
  const left = S.set.date ? daysTo(S.set.date) : 999, exam = finished() || (left <= 42 && left >= 0), dayNo = Math.floor(Date.now() / 864e5);
  const add = (k, line, t, s, min, href) => items.push({ k, line, t, s, min, href });
  const revMin = Math.max(3, Math.min(Math.round(M * .4), Math.round(d * .16)));
  if (d) add('rev', lv, 'Review', `${d} ${d === 1 ? 'card' : 'cards'} from earlier days`, revMin, 'words-review');
  if (fresh && !exam) add('new', lv, 'New words', `${Math.min(S.set.newWords, fresh)} from unit ${n}`, Math.round(Math.min(S.set.newWords, fresh) * .6) + 1, 'words-new');
  if (!exam) { const np = PARTS.find(([k]) => !S.st[n]?.[k] && k !== 'words') || PARTS.find(([k]) => !S.st[n]?.[k]) || PARTS[0]; const T = np[0] === 'lesson' && await tutor(n), min = Math.max(10, Math.round(M * .36)); p.goal = T ? Math.min(stepsLeft(n, T), Math.max(2, Math.round(min * steps(T).length / T.min))) : 0; add('st', lv, np[1], { lesson: T && `${T.t}: ${p.goal === 1 ? 'the last step' : `the next ${p.goal} steps`}`, talk: 'Listen, read and answer four questions', words: 'Learn the rest of the word list', grammar: 'Read the explanation, then try it out', real: 'Texts and talks from everyday life', write: 'Write a short text and get feedback', speak: 'Record yourself for one or two minutes' }[np[0]], min, `station-${n}-${np[0]}`); }
  const X = S.set.target.toLowerCase(), mods = ['lesen', 'hoeren', 'schreiben', 'sprechen'], MN = { lesen: 'Lesen', hoeren: 'Hören', schreiben: 'Schreiben', sprechen: 'Sprechen' };
  if (exam || (M >= 60 && dayNo % 7 === 6 && n >= 24)) {
    const cnt = m => S.ex.filter(e => e.exam.startsWith(X) && e.mod === m).length, m = [...mods].sort((a, b) => cnt(a) - cnt(b) || mods.indexOf(a) - mods.indexOf(b))[0], e = Math.min(3, cnt(m) + 1);
    add('exam', 'X', `Mock exam: ${MN[m]}`, `${S.set.target}, paper ${e}, under exam conditions`, { lesen: X === 'b2' ? 90 : 65, hoeren: 40, schreiben: X === 'b2' ? 90 : 60, sprechen: 30 }[m], `mock-${X}-${e}-${m}`);
  }
  const early = lv === 'A1' || lv === 'A2';
  if (M >= 25 && !exam && (early || dayNo % 2)) { const [k, s] = [['pics', 'Eight nouns that stick with a picture'], ['mix', 'Twenty nouns and the rule behind each'], ['hear', 'Hear the article, choose the noun'], ['sent', 'den, dem, er, es: articles in sentences']][(early ? dayNo : dayNo >> 1) % 4]; add('gen', lv, 'der, die, das', s, 4, 'genus-' + k); }
  if (M >= 25) { const k = weakestDrill(exam ? S.set.target : lv); add('drill', lv, DRILL_NAME[k], S.dr[k] ? 'Quick practice on your weak spot' : 'Quick practice until it’s automatic', Math.max(4, Math.round(M * .1)), `drill-${k}`); }
  if (M >= 45) { dayNo % 2 ? add('input', lv, 'Read an article', 'Real text at your level, tap any word', Math.round(M * .16), 'input-next') : add('input', lv, 'Echo a dialogue', 'Listen, repeat aloud, compare your voice', Math.round(M * .16), `speak-shadow-${Math.max(1, n - (dayNo % 5))}`); }
  if (M >= 75) dayNo % 2 ? add('out', lv, 'Speak freely', 'Two minutes on a topic, then again in 90 seconds', Math.round(M * .14), 'speak-free') : add('out', lv, 'Write', 'One exam-type text with correction', Math.round(M * .18), 'write-next');
  p.items = items; save(); return p;
}
export function didToday() { const p = plan0(), t = today(); if (p.items) { if (!due().length && p.items.some(i => i.k === 'rev')) p.did.rev = 1; if (t.neu >= S.set.newWords) p.did.new = 1; } return p; }
