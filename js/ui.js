// Small rendering helpers. html`` escapes every value unless it is raw() or another html`` result.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(String(s ?? ''));
const val = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(val).join('') : v === false || v == null || v === true ? '' : esc(v);
export const html = (st, ...v) => new Raw(st.reduce((a, s, i) => a + s + (i < v.length ? val(v[i]) : ''), ''));
export const $ = (q, el = document) => el.querySelector(q);
export const $$ = (q, el = document) => [...el.querySelectorAll(q)];
export const put = (el, x) => { el.innerHTML = String(x); return el; };
export const on = (el, ev, sel, fn) => el.addEventListener(ev, e => { const t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); });

// Mini markdown for the authored texts: **bold**, *italic*, bullets, | tables |
const inl = s => esc(s).replace(/(^|[\s(*])-(?=[a-zäöü])/g, '$1-\u2060').replace(/\\\*/g, '&#42;').replace(/\*\*\*([^*]+)\*\*\*/g, '*<b>$1</b>*').replace(/(^|[\s(„])\*\*\*([^*]+)\*\*(?!\*)/g, '$1*<b>$2</b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(„])\*(?!\s)(.+?)\*/g, '$1<i lang="de">$2</i>');
export const inline = s => raw(inl(s ?? ''));
export function md(src) {
  const out = []; let list = [], tab = [];
  const fl = () => {
    if (list.length) { out.push('<ul>' + list.map(x => `<li>${inl(x)}</li>`).join('') + '</ul>'); list = []; }
    if (tab.length) {
      const grid = tab[0][0] === '~~', bare = tab[0].length === 1 && tab[0][0] === '~', [head, ...rest] = bare || grid ? [null, ...tab.slice(1)] : tab, G = { der: 'g-m', die: 'g-f', das: 'g-n' };
      out.push(`<div class="scroll"><table${bare && rest.every(r => r.length === 2) ? ' class="pairs"' : ''}>${head ? `<thead><tr>${head.map(c => !c ? '<td></td>' : `<th${G[c] ? ` class="${G[c]}" lang="de"` : ''}>${inl(c)}</th>`).join('')}</tr></thead>` : ''}<tbody>${rest.map(r => `<tr>${r.map((c, i) => bare && !i ? `<th scope="row">${inl(c)}</th>` : `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); tab = [];
    }
  };
  for (const l of String(src).split('\n')) {
    if (/^\s*- /.test(l)) { if (tab.length) fl(); list.push(l.replace(/^\s*- /, '')); }
    else if (/^\|.*\|\s*$/.test(l)) { if (list.length) fl(); const c = l.trim().slice(1, -1).split('|').map(x => x.trim()); if (!c.every(x => /^:?-+:?$/.test(x))) tab.push(c); }
    else if (l.startsWith('### ')) { fl(); out.push(`<h3>${inl(l.slice(4))}</h3>`); }
    else { fl(); if (l.trim()) out.push(`<p>${inl(l)}</p>`); }
  }
  fl(); return raw(out.join(''));
}
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const sample = (a, n) => shuffle(a).slice(0, n);
export const pick = a => a[Math.random() * a.length | 0];
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fmtDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
export const mmss = s => { s = Math.max(0, Math.round(s)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
export const hm = s => { const m = Math.round((s || 0) / 60); return m < 60 ? `${m} min` : `${m / 60 | 0} h${m % 60 ? ` ${m % 60} min` : ''}`; };
export const plural = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`;
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
export const wordCount = t => (t.match(/[\p{L}\d][\p{L}\d'’.-]*/gu) || []).length;

let toastT;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3200); }
// In-page dialog (the published page may not use alert or confirm)
export function ask(title, body, buttons) {
  return new Promise(res => {
    const d = $('#dlg'), back = document.activeElement;
    put(d, html`<h2>${title}</h2><p>${body}</p><div class="row">${buttons.map(([k, l, c]) => html`<button class="btn ${c || ''}" data-k="${k}">${l}</button>`)}</div>`);
    const done = k => { d.onclick = d.oncancel = null; d.close(); back?.focus?.(); res(k); };
    d.onclick = e => { const b = e.target.closest('[data-k]'); if (b) done(b.dataset.k); };
    d.oncancel = e => { e.preventDefault(); done(null); };
    d.showModal();
  });
}
const P = {
  search: 'M10.5 10.5m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M15.5 15.5L21 21',
  today: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4', map: 'M4 6h1M4 12h1M4 18h1M9 6h11M9 12h11M9 18h11', words: 'M4 4h11v13H4zM8 20h12V8', grammar: 'M5 19l5-14h1l5 14M7 14h7M17 9h4M19 7v4',
  drills: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0', input: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H4zM17 14h3v6h-3z', write: 'M4 20l1-4L16 5l3 3L8 19zM13 8l3 3', speak: 'M9 4h6v9a3 3 0 0 1-6 0zM5 12a7 7 0 0 0 14 0M12 19v3',
  exam: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', library: 'M4 4h4v16H4zM10 4h4v16h-4zM16.5 5l3.5-1 3 15-3.5 1z', progress: 'M4 20V10M10 20V4M16 20v-7M22 20H2', setup: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 7m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M8 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  play: 'M7 4l13 8-13 8z', stop: 'M6 6h12v12H6z', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', check: 'M4 12l5 6L20 6', cross: 'M5 5l14 14M19 5L5 19', more: 'M4 12h2M11 12h2M18 12h2', slow: 'M12 6v6l4 2M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0', mic: 'M9 4h6v9a3 3 0 0 1-6 0zM5 12a7 7 0 0 0 14 0M12 19v3', copy: 'M8 8h12v12H8zM16 8V4H4v12h4', ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', star: 'M12 3l2.8 6 6.2.7-4.6 4.3 1.3 6.3L12 17l-5.7 3.3 1.3-6.3L3 9.7 9.2 9z', practice: 'M12 3l2.800 6 6.200.700-4.600 4.300 1.300 6.300L12 17l-5.700 3.300 1.300-6.300L3 9.700 9.200 9z', swap: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7'
};
export const icon = (n, cls = '') => raw(`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`);
export const LV = { A1: 'l1', A2: 'l2', B1: 'l3', B2: 'l4', X: 'l6' };
export const U = { A1: 'U1', A2: 'U2', B1: 'U3', B2: 'U4', X: 'U6' };
export const badge = lv => html`<span class="badge ${LV[lv]}">${lv}</span>`;
export const levelOf = u => u < 9 ? 'A1' : u < 19 ? 'A2' : u < 31 ? 'B1' : 'B2';
export const head = (title, sub, back) => html`${back ? html`<a class="backlink" href="#${back[0]}">${icon('back')}${back[1]}</a>` : ''}<h1>${title}</h1>${sub ? html`<p class="lead">${sub}</p>` : ''}`;
export const genderOf = x => x.k === 'n' ? x.pl === 'pl' ? 'p' : { der: 'm', die: 'f', das: 'n' }[(x.art || '').split('/')[0]] || 'p' : '';
export const bar = (v, cls = '') => html`<span class="bar ${cls}" role="img" aria-label="${Math.round(v * 100)} per cent"><i style="width:${Math.round(clamp(v, 0, 1) * 100)}%"></i></span>`;
