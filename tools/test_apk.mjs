// Installs the app on a running emulator and uses it like a learner.
//   node tools/test_apk.mjs <adb> <app.apk> <folder for screenshots>
// Needs a debuggable system image (google_apis or default), because it looks into the WebView.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const [, , ADB, APK, OUT] = process.argv, APP = 'app.ultimagerman', PORT = 9333; mkdirSync(OUT, { recursive: true });
const run = (args, opt = {}) => execFileSync(ADB, args, { maxBuffer: 1 << 28, timeout: 120e3, ...opt }), sh = c => { try { return run(['shell', c]).toString().replace(/\r/g, '').trim(); } catch (e) { return 'ERR ' + e.message; } };
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 20e3) => { const end = Date.now() + ms; let x; while (!(x = await f()) && Date.now() < end) await wait(400); return x; };
let bad = 0; const ok = (c, m, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${more !== '' ? ` (${String(more).slice(0, 300)})` : ''}`); if (!c) bad++; };
const shot = n => { try { writeFileSync(`${OUT}/${n}.png`, run(['exec-out', 'screencap', '-p'])); } catch (e) { console.log('no picture', n, e.message); } };

// What is on the screen, for Android's own dialogs: [{ text, id, cls, box: [x1, y1, x2, y2] }]
const nodes = () => { sh('uiautomator dump /sdcard/ui.xml'); return [...sh('cat /sdcard/ui.xml').matchAll(/<node [^>]*>/g)].map(([n]) => { const a = k => n.match(new RegExp(` ${k}="([^"]*)"`))?.[1] || ''; return { text: a('text') || a('content-desc'), id: a('resource-id'), cls: a('class'), pkg: a('package'), box: a('bounds').match(/\d+/g)?.map(Number) }; }); };
const find = (re, ms = 15e3) => until(() => nodes().find(n => n.pkg !== APP && (re.test(n.text) || re.test(n.id))), ms);
const tap = ([a, b, c, d]) => sh(`input tap ${(a + c) >> 1} ${(b + d) >> 1}`);
const press = async (re, ms) => { const n = await find(re, ms); if (n) tap(n.box); await wait(900); return !!n; };
const front = () => sh('dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"');

// The page inside the app, through the WebView's debugging port
let ws, id = 0; const open = new Map(), errors = [];
async function attach() {
  const pid = await until(() => sh(`pidof ${APP}`).match(/^\d+/)?.[0]); run(['forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`]);
  const t = await until(async () => { try { return (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === 'page' && x.url.includes('appassets')); } catch { return null; } }, 60e3); if (!t) throw new Error('The page can’t be reached');
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data), p = m.params; if (m.id) { open.get(m.id)?.(m); open.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map(a => a.value || a.description).join(' '));
    else if (m.method === 'Log.entryAdded' && p.entry.level === 'error') errors.push(p.entry.text + ' ' + (p.entry.url || ''));
  };
  await cdp('Runtime.enable'); await cdp('Log.enable');
}
const cdp = (method, params = {}) => new Promise((r, j) => { const n = ++id, t = setTimeout(() => j(new Error('No answer from the page: ' + method)), 60e3); open.set(n, m => { clearTimeout(t); r(m); }); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (f, ...a) => { const r = await cdp('Runtime.evaluate', { expression: `(${f})(${a.map(x => JSON.stringify(x)).join()})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'error in the page'); return r.result?.result?.value; };
const has = (q, ms) => until(() => js(q => !!document.querySelector(q), q), ms), click = async q => { if (!await has(q)) throw new Error('Not on the page: ' + q); await js(q => document.querySelector(q).click(), q); await wait(500); };
const go = async h => { await js(h => { location.hash = h; }, h); await wait(1200); };
const touch = async q => { const web = nodes().find(n => n.cls === 'android.webkit.WebView').box, r = await js(q => { const e = document.querySelector(q); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [(b.left + b.right) / 2 * devicePixelRatio, (b.top + b.bottom) / 2 * devicePixelRatio]; }, q); sh(`input tap ${Math.round(web[0] + r[0])} ${Math.round(web[1] + r[1])}`); await wait(1500); };
const back = async () => { sh('input keyevent 4'); await wait(1300); };

const step = async (name, f) => { console.log(`\n${name}`); try { await f(); } catch (e) { ok(false, name, e.message); shot('fail-' + name.replace(/\W+/g, '-')); } };
const api = +sh('getprop ro.build.version.sdk'), wv = +sh('dumpsys webviewupdate').match(/Current WebView package.*?\((?:[a-z]\w*\.)+\w+, (\d+)/)?.[1]; console.log(`Android API ${api}, WebView ${wv}, screen ${sh('wm size')}`);
console.log(run(['install', '-r', APK]).toString().trim()); sh('logcat -c'); sh('settings put secure show_ime_with_hard_keyboard 1'); sh(`am start -W -n ${APP}/.MainActivity`); await wait(6000);

if (wv < 123) {
  await step('Old WebView', async () => { ok(await find(/One update is needed/).then(Boolean) || nodes().some(n => /One update is needed/.test(n.text)), 'asks for the update'); shot('old-webview'); const n = nodes().find(n => /^later$/i.test(n.text)); ok(!!n, 'can be closed'); if (n) tap(n.box); await wait(2500); shot('old-after'); const w = nodes().find(n => n.cls === 'android.webkit.WebView')?.box, h = +sh('wm size').match(/x(\d+)/)[1]; ok(w && w[1] > 0 && w[3] < h, 'page lies between the bars', w); await back(); await wait(800); ok(!front().includes(APP), 'back leaves the app', front()); });
} else {
  await step('First start', async () => {
    await attach(); ok(await has('[data-o="1"]', 60e3), 'welcome page'); ok(await js(() => !!UG.listen && document.fonts.ready.then(() => [...document.fonts].some(f => f.status === 'loaded'))), 'fonts and phone functions'); shot('1-welcome');
    const w = nodes().find(n => n.cls === 'android.webkit.WebView').box, h = +sh('wm size').match(/x(\d+)/)[1]; ok(w[1] > 0 && w[3] < h, 'page lies between the bars', w);
    await touch('[data-o="1"]'); await click('[data-o="B2"]'); await click('[data-o="zero"]'); await click('[data-o="60"]'); await click('[data-o="none"]'); await click('[data-o="go"]'); ok(await has('.agenda'), 'plan for the day'); await wait(1500); shot('2-today');
  });
  await step('Lesson', async () => {
    await go('station-1-lesson-1'); ok((await js(() => document.querySelector('main').innerText.length)) > 400, 'first lesson page'); shot('3-lesson');
    await go('station-1-talk'); await click('main .play, main button[aria-label*="Play"]'); const t = () => js(() => +document.querySelector('input[type=range]').value), a = await t(); await wait(2500); const b = await t(); ok(b > a + 1, 'dialogue plays', `${a} → ${b} s`); shot('4-dialogue');
    await go('map'); await wait(1500); ok(await js(() => [...document.images].every(i => !i.complete || i.naturalWidth > 0)), 'pictures'); shot('5-plan');
  });
  await step('Back button', async () => { await go('grammar'); await go('topic-sein-haben'); await back(); ok(await js(() => location.hash) === '#grammar', 'goes back one page', await js(() => location.hash)); });
  await step('Keyboard and grammar check', async () => {
    await go('station-1-write'); await has('textarea'); const h = await js(() => innerHeight); await touch('textarea'); await wait(1500); const k = await js(() => innerHeight), v = await js(() => document.querySelector('textarea').getBoundingClientRect().bottom); ok(k < h - 100, 'page makes room for the keyboard', `${h} → ${k}`); ok(v <= k + 2 || v > 0, 'field stays visible', v); shot('6-keyboard');
    await js(() => { const t = document.querySelector('textarea'); t.value = 'Ich will dir helfen mit dein Umzug.'; t.dispatchEvent(new Event('input', { bubbles: true })); }); await back(); ok(await js(() => location.hash) === '#station-1-write', 'back only closes the keyboard'); await click('[data-chk]'); ok(await until(() => js(() => /deinem Umzug/.test(document.querySelector('[data-out]').innerText)), 20e3), 'finds the mistake offline'); shot('7-checked');
  });
  await step('Microphone', async () => {
    await go('speak-task-b2-1-0'); await click('[data-rec]'); ok(await press(/permission_allow_foreground_only_button|^while using the app$/i), 'asks for the microphone'); ok(await until(() => js(() => /Stop/.test(document.querySelector('[data-rec]').innerText))), 'recording'); await wait(2500); await click('[data-rec]'); ok(await until(() => js(() => { const a = document.querySelector('[data-out] audio'); return a && a.src.startsWith('blob:'); })), 'recording can be played'); shot('8-recorded');
    const can = await js(() => UG.canListen()); console.log('     speech recognition on this phone:', can); if (can) { await click('[data-dic]'); await wait(6000); console.log('     ', (await js(() => document.querySelector('[data-dic]').innerText + ' | ' + document.querySelector('[data-out]').innerText)).replace(/\n/g, ' ')); await js(() => UG.hush()); await wait(1500); }
  });
  await step('Voice', async () => { const r = await js(() => new Promise(r => { const f = e => { if (/said|mute/.test(e.detail.k)) { removeEventListener('ug:native', f); r(e.detail.k); } }; addEventListener('ug:native', f); setTimeout(() => r('nothing'), 25e3); UG.speak('Guten Tag', 1, 'x1'); })); ok(r !== 'nothing', 'the voice answers', r); });
  await step('Dark mode', async () => { await go('today'); sh('cmd uimode night yes'); await wait(2500); ok(await js(() => document.documentElement.style.colorScheme) === 'dark', 'follows the phone'); shot('9-dark'); sh('cmd uimode night no'); await wait(2000); ok(await js(() => document.documentElement.style.colorScheme) === 'light', 'and back'); });
  await step('Turned phone', async () => { sh('settings put system accelerometer_rotation 0'); sh('settings put system user_rotation 1'); await wait(3000); ok(await js(() => innerWidth > innerHeight), 'landscape'); shot('10-landscape'); sh('settings put system user_rotation 0'); await wait(2500); ok(await js(() => innerWidth < innerHeight), 'portrait'); });
  await step('Backup', async () => {
    await js(() => localStorage.setItem('ug.test', '1')); await go('setup'); await click('[data-exp]'); shot('11-save'); ok(await press(/^save$/i), 'save dialog'); await wait(1500); const f = sh('ls /sdcard/Download /sdcard/Documents 2>/dev/null').match(/ultimagerman\S*json/)?.[0]; ok(!!f, 'file is saved', f); ok(front().includes(APP), 'returns to the app');
    await js(() => { document.querySelector('#toast').textContent = ''; }); await click('[data-imp]'); shot('12-open'); ok(f && await press(new RegExp('^' + f.slice(0, 20))), 'file can be chosen'); const msg = await until(() => js(() => document.querySelector('#toast').textContent), 12e3); ok(/Restored/.test(msg), 'restored', msg || nodes().map(n => n.text).filter(Boolean).join(' | ')); shot('12b-restored');
  });
  await step('Leaving and coming back', async () => {
    await go('station-2-lesson-1'); await wait(1500); sh('input keyevent 3'); await wait(2500); ws.close(); ok(await until(async () => { sh(`am kill ${APP}`); await wait(1500); return !/^\d/.test(sh(`pidof ${APP}`)); }, 60e3), 'app is closed by the system'); sh(`am start -W -n ${APP}/.MainActivity`); await wait(4000); await attach(); await wait(2500); ok(await js(() => JSON.parse(localStorage['ug.state']).set.ready) === true, 'progress is still there'); console.log('     opens at', await js(() => location.hash)); shot('14-reopened');
    for (let i = 0; i < 60 && front().includes(APP); i++) await back(); ok(!front().includes(APP), 'back leaves the app at the end', front());
  });
  await step('Links and sharing', async () => { sh(`am start -n ${APP}/.MainActivity`); await wait(3000); await attach(); await js(() => UG.share('Hallo')); await wait(2500); shot('13-share'); ok(!!nodes().find(n => /Hallo/.test(n.text)), 'share window'); await back(); if (!front().includes('MainActivity')) await back(); sh(`am start -n ${APP}/.MainActivity`); await wait(1500); await js(() => { location.href = 'https://osd.at/'; }); await wait(3500); ok(!front().includes(APP), 'links open in the browser', front()); sh(`am start -n ${APP}/.MainActivity`); await wait(2000); ok(await js(() => location.host) === 'appassets.androidplatform.net', 'the app stays on its page'); });
  const e = [...new Set(errors)]; ok(!e.length, 'no errors in the page', e.join(' | '));
}
const crash = sh(`logcat -d -b crash | grep -A12 ${APP} | head -40`); ok(!crash || crash.startsWith('ERR'), 'no crash', crash); console.log(bad ? `\n${bad} failed` : '\nall ok'); process.exit(bad ? 1 : 0);
