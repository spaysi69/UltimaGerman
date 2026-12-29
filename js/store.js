// All personal data lives here: settings, progress, scheduled cards. Saved in the browser and,
// where the page runs on claude.ai, mirrored to the learner's private storage.
import { dayKey, hash } from './ui.js';
const KEY = 'ug.state', CK = 'ug.cards', SHARDS = 24;
const fresh = () => ({
  v: 3, ts: 0,
  set: { ready: false, target: 'B2', date: '', minutes: 60, newWords: 15, start: 1, retention: .9, rate: 1, ts: 0 },
  st: {},      // station -> {talk, lesson, words, grammar, real, write, speak, rl, ls, lt}
  gr: {},      // grammar topic -> {best, n, last}
  days: {},    // day -> {sec, rev, neu, ok, all, in, out, stu, flu}
  dr: {},      // drill -> [ok, all]
  ex: [],      // finished exam modules
  tx: [],      // saved texts
  rd: {},      // read articles
  drafts: {}, run: null, plan: null
});
export let S = fresh(), C = {};
// Version 2 added a sixth part to each unit, version 3 the taught lesson. Units finished before that stay finished.
function v2(s) { if (s && (s.v || 1) < 2) { for (const k in s.st || {}) { const a = s.st[k]; if (a.talk && a.words && a.grammar && a.write && a.speak) a.real = 1; } s.v = 2; }
  if (s && s.v < 3) { for (const k in s.st || {}) { const a = s.st[k]; if (a.talk && a.words && a.grammar && a.real && a.write && a.speak) a.lesson = 1; } s.v = 3; } return s; }
// Words that were listed twice: progress on the second entry moves to the one that stayed.
const MOVED = { 'v:ausruhen': 'v:sich ausruhen', 'v:ansiedeln (sich)': 'v:ansiedeln', 'v:auseinandersetzen': 'v:sich auseinandersetzen', 'v:beschweren': 'v:sich beschweren' };
for (const w of ['jeder', 'dieser', 'nächster', 'letzter', 'besonderer', 'mittlerer', 'eigener', 'solcher']) MOVED['x:' + w] = `x:${w}, ${w.slice(0, -1)}, ${w.slice(0, -1)}s`;
MOVED['x:derselbe'] = 'x:derselbe, dieselbe, dasselbe';
const current = id => MOVED[id.slice(2)] ? id.slice(0, 2) + MOVED[id.slice(2)] : id;
let mem = null, storageOk = true;
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); storageOk = true; } catch { storageOk = false; } };
export const canStore = () => storageOk;
function adopt(s) { v2(s); const f = fresh(); S = { ...f, ...s, set: { ...f.set, ...(s?.set || {}) } }; }
export function boot(hot) {
  const s = hot?.s || read(KEY), c = hot?.c || read(CK);
  if (s) adopt(s); if (c) { C = {}; mergeCards(c); }
  if (!s) write(KEY, S);
}
let t1, t2, dirty = new Set(), listeners = new Set();
export const onChange = f => { listeners.add(f); return () => listeners.delete(f); };
export function save(now) {
  S.ts = Date.now(); clearTimeout(t1);
  const go = () => { write(KEY, S); cloudLater(); };
  now ? go() : t1 = setTimeout(go, 250); listeners.forEach(f => f());
}
const shard = id => parseInt(hash(id), 36) % SHARDS;
export function touchCard(id, a) { C[id] = a; dirty.add(shard(id)); clearTimeout(t2); t2 = setTimeout(() => write(CK, C), 400); cloudLater(); }
export function flush() { clearTimeout(t1); clearTimeout(t2); write(KEY, S); write(CK, C); }
addEventListener('pagehide', flush); addEventListener('visibilitychange', () => { if (document.hidden) { flush(); if (ready) push(); } });

export const today = () => S.days[dayKey()] ??= { sec: 0, rev: 0, neu: 0, ok: 0, all: 0, in: 0, out: 0, stu: 0, flu: 0 };
export function logReview(isNew, ok) { const d = today(); d.rev++; if (isNew) d.neu++; d.all++; if (ok) d.ok++; save(); }
export function logDrill(k, ok) { const a = S.dr[k] ??= [0, 0]; a[1]++; if (ok) a[0]++; const d = today(); d.all++; if (ok) d.ok++; save(); }
// Time on task, by strand (in = listening and reading, out = speaking and writing, stu = study, flu = fluency)
let strand = 'stu', last = Date.now();
export const setStrand = s => { tick(); strand = s; };
let active = Date.now();
for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, () => active = Date.now(), { passive: true, capture: true });
export const keepAlive = () => active = Date.now();
export function tick() { const n = Date.now(), dt = Math.min(20, (n - last) / 1000); last = n; if (!document.hidden && n - active < 9e4 && S.set.ready) { const d = today(); d.sec += dt; d[strand] += dt; } }
setInterval(() => { tick(); if (S.set.ready) save(); }, 15000);
export function streak() { let n = 0; const d = new Date(); if (!(S.days[dayKey(d)]?.sec > 60)) d.setDate(d.getDate() - 1); while (S.days[dayKey(d)]?.sec > 60) { n++; d.setDate(d.getDate() - 1); } return n; }

// ---- private storage on claude.ai
let db = null, base = '', busy = false, timer, ready = false;
export const cloud = { state: 'off', at: 0 };
const mergeDays = (a, b) => { const o = { ...a }; for (const k in b) { if (!o[k]) o[k] = b[k]; else { o[k] = { ...o[k] }; for (const f in b[k]) o[k][f] = Math.max(o[k][f] || 0, b[k][f] || 0); } } return o; };
const byId = (a, b) => { const m = new Map(); for (const x of [...(a || []), ...(b || [])]) { const y = m.get(x.id); if (!y || (x.ts || 0) >= (y.ts || 0)) m.set(x.id, x); } return [...m.values()].sort((x, y) => x.ts - y.ts); };
export function mergeState(o) {
  if (!v2(o)) return;
  if ((o.set?.ts || 0) > (S.set.ts || 0)) S.set = { ...S.set, ...o.set };
  for (const k in o.st || {}) { const a = S.st[k] ??= {}; for (const f in o.st[k]) a[f] = /^(rl|ls|lc)$/.test(f) ? a[f] | o.st[k][f] : Math.max(a[f] || 0, o.st[k][f] || 0); }
  for (const k in o.gr || {}) { const a = S.gr[k], b = o.gr[k]; S.gr[k] = !a ? b : { best: Math.max(a.best, b.best), n: Math.max(a.n, b.n), last: Math.max(a.last, b.last) }; }
  for (const k in o.dr || {}) { const a = S.dr[k], b = o.dr[k]; if (!a || b[1] > a[1]) S.dr[k] = b; }
  S.days = mergeDays(S.days, o.days || {}); S.ex = byId(S.ex, o.ex); S.tx = byId(S.tx, o.tx); S.rd = { ...o.rd, ...S.rd };
}
export function mergeCards(o) { let n = 0; for (const old in o || {}) { const id = current(old); if (!C[id] || o[old][8] > C[id][8]) { C[id] = o[old]; n++; if (id !== old) dirty.add(shard(id)); } } return n; }
export async function connect() {
  const cl = window.claude; if (!cl?.use) return;
  try {
    const [d, u] = await Promise.all([cl.use('db'), cl.use('user')]); if (!d || !u) return;
    const id = await u.id(); if (!id) return;
    db = d; base = `data/users/${id}/`; cloud.state = 'loading'; listeners.forEach(f => f());
    const snaps = await Promise.all(['main', ...Array.from({ length: SHARDS }, (_, i) => 'cards' + i)].map(get));
    const m = snaps[0]; if (m) mergeState(m);
    snaps.slice(1).forEach(s => { if (s) mergeCards(s); });
    for (const cid in C) dirty.add(shard(cid));
    ready = true; cloud.state = 'on'; flush(); cloudLater(); listeners.forEach(f => f(true));
  } catch (e) { cloud.state = 'error'; listeners.forEach(f => f()); }
}
// Reads one document; only an answer from the server counts, never the offline cache.
async function get(p) {
  for (let i = 0; i < 3; i++) {
    const s = await Promise.race([db.doc(base + p).get(), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 10000))]);
    if (!s.metadata?.fromCache) return s.exists ? JSON.parse(s.data().json) : null;
    await new Promise(r => setTimeout(r, 1500));
  }
  throw new Error('offline');
}
// At most six seconds behind, also while the learner answers without a pause.
function cloudLater() { if (ready && !timer) timer = setTimeout(push, 6000); }
let lastMain = '';
async function push() {
  clearTimeout(timer); timer = 0; if (busy) return cloudLater(); busy = true;
  try {
    const pack = () => { const { drafts, run, plan, ...rest } = S; return JSON.stringify(rest); };
    if (pack() !== lastMain) { mergeState(await get('main')); lastMain = pack(); await db.doc(base + 'main').set({ json: lastMain }); }
    for (const i of [...dirty]) {
      dirty.delete(i);
      try { mergeCards(await get('cards' + i)); const o = {}; for (const id in C) if (shard(id) === i) o[id] = C[id]; await db.doc(base + 'cards' + i).set({ json: JSON.stringify(o) }); } catch (e) { dirty.add(i); throw e; }
    }
    cloud.state = 'on'; cloud.at = Date.now();
  } catch { cloud.state = 'error'; } finally { busy = false; }
}
export const exportAll = () => JSON.stringify({ app: 'UltimaGerman', v: 1, at: new Date().toISOString(), s: S, c: C });
export function importAll(txt) { const o = JSON.parse(txt); if (o.app !== 'UltimaGerman' || !o.s) throw new Error('This file is not a backup from this app.'); mergeState(o.s); if (!S.set.ready) S.set = { ...S.set, ...o.s.set }; const n = mergeCards(o.c); for (const id in C) dirty.add(shard(id)); flush(); save(); return n; }
export async function wipe() {
  Object.assign(S, fresh()); for (const k in C) delete C[k]; clearTimeout(timer); timer = 0; flush();
  if (ready) { ready = false; await Promise.allSettled(['main', ...Array.from({ length: SHARDS }, (_, i) => 'cards' + i)].map(p => db.doc(base + p).delete())); }
}
