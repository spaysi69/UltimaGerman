// Feedback from Claude when the page runs on claude.ai; elsewhere a prompt to paste into any assistant.
import { toast } from './ui.js';
import { N } from './phone.js';
export const COPY = N ? 'Send' : 'Copy'; // the phone app opens the list of apps, so the text can go straight to Claude
let fn;
export async function available() { if (fn !== undefined) return !!fn; try { fn = window.claude?.use ? await window.claude.use('sample') : null; } catch { fn = null; } return !!fn; }
export async function askAI(prompt, { json, onText, signal } = {}) {
  if (!await available()) return { error: 'none' };
  try {
    if (json) return { data: await fn.json(prompt, { cache: false, signal }) };
    const r = await fn(prompt, { cache: false, onText: onText && (o => onText(o.text)), signal }); return { text: r.text };
  } catch (e) { return { error: e?.code || 'failed' }; }
}
export const errText = c => ({ not_granted: 'You haven’t allowed this page to ask Claude yet. Press the button again and choose Allow.', rate_limited: 'Your Claude usage limit is reached for now. Your text is saved, so try again later.', none: 'Automatic feedback works when you open the course on claude.ai. Here you get a ready-made question for Claude or another assistant.' }[c] || 'The feedback didn’t arrive. Your text is saved. Try again in a moment.');
export async function copy(t) { if (N) { N.share(t); return true; } try { await navigator.clipboard.writeText(t); toast('Copied. Paste it into Claude or another assistant.'); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); toast(ok ? 'Copied. Paste it into Claude or another assistant.' : 'Copying is blocked here.'); return ok; } }
export async function download(name, data) {
  if (N) return N.save(name, data);
  const d = window.claude?.use ? await window.claude.use('downloads').catch(() => null) : null;
  if (d) { try { await d.save({ filename: name, data }); return; } catch { /* user cancelled or not allowed */ return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
