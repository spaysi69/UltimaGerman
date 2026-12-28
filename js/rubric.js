// Criteria for writing and speaking, following the published ÖSD descriptions in short form.
export const WRITE = {
  A1: [['Task', 'All points answered', 4], ['Clarity', 'A reader understands everything', 3], ['Language', 'Simple sentences, verb in second position', 3]],
  A2: [['Task', 'All points answered, right length', 5], ['Text', 'Greeting, linked sentences, closing', 5], ['Language', 'Basic structures mostly correct', 5]],
  B1: [['Erfüllung', 'All points covered, right length, du or Sie fits', 25], ['Kohärenz', 'Clear structure, sentences linked', 25], ['Wortschatz', 'Varied and precise words', 25], ['Strukturen', 'Correct forms, word order, spelling', 25]],
  B2: [['Aufgabenerfüllung', 'All points covered in detail, right length', 3], ['Angemessenheit', 'Register, form of address, text type', 3], ['Textaufbau', 'Introduction, logical order, connectors, conclusion', 3], ['Ausdruck', 'Range and precision of vocabulary and structures', 3], ['Korrektheit', 'Grammar, spelling, punctuation', 3]]
};
export const SPEAK = {
  A1: [['Task', 'You said something on every point', 5], ['Clarity', 'Easy to understand', 4], ['Language', 'Simple sentences are correct', 3]],
  A2: [['Task', 'You covered every point', 4], ['Interaction', 'You asked and reacted', 3], ['Language', 'Basic structures mostly correct', 3]],
  B1: [['Erfüllung', 'All points, enough to say', 4], ['Interaktion / Kohärenz', 'You react, link ideas, keep going', 4], ['Wortschatz', 'Varied and precise words', 4], ['Strukturen', 'Correct forms and word order', 4], ['Aussprache', 'Clear sounds, stress and melody', 4]],
  B2: [['Aufgabenerfüllung', 'All points, detailed and convincing', 3], ['Interaktion', 'You ask, react, argue, summarise', 2], ['Ausdruck', 'Range and precision', 2], ['Korrektheit', 'Few mistakes that disturb. Zero here fails the oral exam.', 2], ['Aussprache', 'Clear and fluent', 1]]
};
const STEP = [[1, 'Fully'], [.75, 'Mostly'], [.5, 'Partly'], [.25, 'Hardly'], [0, 'Not']];
import { html, put, $$ } from './ui.js';
export function rubric(host, crit, onScore) {
  put(host, html`<p>Read or listen again as if it were someone else’s. Be strict.</p>${crit.map(([t, d], i) => html`<fieldset style="border:0;padding:0;margin:0 0 14px"><legend style="padding:0"><b lang="de">${t}</b> <span class="mute">${d}</span></legend><div class="seg" style="margin-top:6px">${STEP.map(([v, l]) => html`<button type="button" data-c="${i}" data-v="${v}" aria-pressed="false">${l}</button>`)}</div></fieldset>`)}`);
  const val = Array(crit.length).fill(null);
  host.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; val[b.dataset.c] = +b.dataset.v; $$(`[data-c="${b.dataset.c}"]`, host).forEach(x => x.setAttribute('aria-pressed', x === b)); if (val.every(v => v != null)) onScore(crit.reduce((a, c, i) => a + c[2] * val[i], 0) / crit.reduce((a, c) => a + c[2], 0)); };
}
export const FB = `Answer with JSON only: {"scores":[{"name":string,"pct":0|25|50|75|100,"why":string}],"errors":[{"quote":string,"fix":string,"why":string}],"better":string,"next":string}`;
