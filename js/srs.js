// Spaced repetition: a thin layer over ts-fsrs (FSRS-6). Cards are stored as short arrays.
import { fsrs, createEmptyCard, Rating, State } from '../vendor/ts-fsrs.mjs';
import { S, C, touchCard, logReview } from './store.js';
export { Rating, State };
let engine, key;
const eng = () => { const k = S.set.retention; if (key !== k) { engine = fsrs({ request_retention: k, maximum_interval: 365, enable_fuzz: true }); key = k; } return engine; };
const T = s => new Date(s * 1000), sec = d => Math.round(+d / 1000);
export const unpack = a => ({ due: T(a[0]), stability: a[1], difficulty: a[2], elapsed_days: 0, scheduled_days: a[3], learning_steps: a[4], reps: a[5], lapses: a[6], state: a[7], last_review: a[8] ? T(a[8]) : undefined });
const packc = c => [sec(c.due), +c.stability.toFixed(3), +c.difficulty.toFixed(3), c.scheduled_days, c.learning_steps || 0, c.reps, c.lapses, c.state, c.last_review ? sec(c.last_review) : 0];
export const has = id => id in C;
export function grade(id, rating, now = new Date()) {
  const old = C[id] ? unpack(C[id]) : createEmptyCard(now);
  const { card } = eng().next(old, now, rating);
  touchCard(id, packc(card)); logReview(old.reps === 0, rating > 1);
  return card;
}
export function preview(id, now = new Date()) {
  const r = eng().repeat(C[id] ? unpack(C[id]) : createEmptyCard(now), now);
  return [1, 2, 3, 4].map(k => { const m = (+r[k].card.due - +now) / 6e4; return m < 60 ? Math.max(1, Math.round(m)) + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : m < 43200 ? Math.round(m / 1440) + ' d' : (m / 43200).toFixed(1) + ' mo'; });
}
export const endOfDay = () => { const d = new Date(); d.setHours(23, 59, 59, 0); return sec(d); };
export function due(prefix = '') { const now = sec(Date.now()), eod = endOfDay(), o = []; for (const id in C) if (id.startsWith(prefix)) { const a = C[id]; if (a[7] === 2 ? a[0] <= eod : a[0] <= now + 600) o.push(id); } return o.sort((a, b) => C[a][0] - C[b][0]); }
export const dueCount = p => due(p).length;
export const known = id => C[id] && C[id][7] === 2 && C[id][1] >= 21;
export const learning = id => C[id] && !known(id);
export const markKnown = id => touchCard(id, [sec(Date.now()) + 86400 * (20 + (Math.random() * 40 | 0)), 40, 5, 40, 0, 1, 0, 2, sec(Date.now())]);
export function retrievability(id) { const a = C[id]; return a && a[8] ? eng().get_retrievability(unpack(a), new Date(), false) : 0; }
