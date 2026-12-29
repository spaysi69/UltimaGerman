// Makes a copy of the course that opens with a double-click: no server, no internet, no installation.
// Browsers don't let a page on your disk fetch files or load modules, so the code becomes one script
// and every data or audio file becomes a small script that hands its content over.
// Needs esbuild:  npm i esbuild  then  node tools/build_offline.mjs <output folder>
import { readFileSync as rd, writeFileSync, mkdirSync, cpSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const esbuild = createRequire(join(process.cwd(), 'x.js'))('esbuild');
const R = new URL('..', import.meta.url).pathname, OUT = process.argv[2];
if (!OUT) throw new Error('Name the output folder');
if (existsSync(OUT)) { if (!existsSync(join(OUT, 'app', 'app.js'))) throw new Error(`${OUT} exists and isn’t an earlier build`); rmSync(OUT, { recursive: true }); }
const A = join(OUT, 'app'), wr = (f, s) => { mkdirSync(dirname(join(A, f)), { recursive: true }); writeFileSync(join(A, f), s); };
const patch = subs => ({ name: 'patch', setup: b => b.onLoad({ filter: /\/js\/[a-z]+\.js$/ }, ({ path }) => { let c = rd(path, 'utf8'); for (const [a, z] of subs) c = c.replace(a, z); return { contents: c, loader: 'js' }; }) });
const pack = (f, bin) => wr(`files/${f}.js`, bin ? `__f(${JSON.stringify(f)},"${rd(R + f).toString('base64')}",1)` : `__f(${JSON.stringify(f)},${JSON.stringify(rd(R + f, 'utf8')).replace(/\u2028|\u2029/g, '')})`);
const opt = { bundle: true, format: 'iife', minify: true, write: false, charset: 'utf8', logLevel: 'error', target: 'es2022' };
// The worker gets its files from the page.
const worker = (await esbuild.build({ ...opt, entryPoints: [R + 'js/checker.js'], define: { 'import.meta.url': '"file:///x/js/checker.js"' },
  banner: { js: `const __F={};self.fetch=async u=>{const f=String(u.url||u).split('/x/').pop().replace(/^js\\//,'vendor/nlprule/');return new Response(__F[f],{headers:{'content-type':/wasm$/.test(f)?'application/wasm':'application/json'}})};` },
  footer: { js: `{const h=self.onmessage;self.onmessage=e=>e.data.files?void Object.assign(__F,e.data.files):h(e)}` } })).outputFiles[0].text;
const need = ['vendor/nlprule/nlpw_bg.wasm', 'data/forms.json', 'data/known.json', 'data/vocab-a1.json', 'data/vocab-a2.json', 'data/vocab-b1.json', 'data/vocab-b2.json'];
const shim = `(()=>{const P=new Map(),W=new Map();
window.__f=(f,s,b)=>W.get(f)?.(b?Uint8Array.from(atob(s),c=>c.charCodeAt(0)):s);
const file=f=>{if(!P.has(f))P.set(f,new Promise((ok,no)=>{W.set(f,ok);const s=document.createElement('script');s.src='files/'+f+'.js';s.onload=()=>s.remove();s.onerror=()=>{P.delete(f);no(new Error(f))};document.head.append(s)}));return P.get(f)};
window.fetch=async u=>{const f=String(u),d=await file(f);if(/mp3$/.test(f))P.delete(f);return new Response(d)};
window.__worker=()=>{const w={postMessage:m=>go.then(x=>x.postMessage(m)),onmessage:null,onerror:null};
const go=Promise.all([file('checker'),...${JSON.stringify(need)}.map(file)]).then(([src,...d])=>{const x=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));x.onmessage=e=>w.onmessage?.(e);x.onerror=e=>w.onerror?.(e);x.postMessage({files:Object.fromEntries(${JSON.stringify(need)}.map((k,i)=>[k,d[i]]))});return x});go.catch(()=>w.onerror?.());return w}})();`;
const app = (await esbuild.build({ ...opt, entryPoints: [R + 'js/main.js'], plugins: [patch([["new Worker(new URL('./checker.js', import.meta.url), { type: 'module' })", '__worker()']])] })).outputFiles[0].text;
if (!app.includes('__worker()')) throw new Error('The worker line in js/write.js has changed');
wr('app.js', shim + app); wr('files/checker.js', `__f("checker",${JSON.stringify(worker)})`);
// Firefox blocks font files next to a page on disk, so they go into the stylesheet.
wr('css/app.css', rd(R + 'css/app.css', 'utf8').replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${rd(R + f).toString('base64')})`));
wr('index.html', rd(R + 'index.html', 'utf8').replace(/<link rel="manifest"[^>]*>\n/, '').replace(/<meta name="claude:search"[^>]*>\n/, '').replace('<script type="module" src="js/main.js"></script>', '<script src="app.js"></script>'));
cpSync(R + 'img', join(A, 'img'), { recursive: true }); cpSync(R + 'icon.svg', join(A, 'icon.svg'));
for (const f of readdirSync(R + 'data')) pack('data/' + f); for (const f of readdirSync(R + 'audio')) pack('audio/' + f, f.endsWith('.mp3')); pack('img/credits.json'); pack(need[0], 1);
writeFileSync(join(OUT, 'Open UltimaGerman.html'), `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>UltimaGerman</title><meta http-equiv="refresh" content="0;url=app/index.html"></head><body><p><a href="app/index.html">Open UltimaGerman</a></p></body></html>\n`);
writeFileSync(join(OUT, 'READ ME.txt'), [`UltimaGerman`, ``, `1. Unpack the whole ZIP file first. Don't open the course from inside the ZIP.`, `2. Double-click "Open UltimaGerman". Chrome, Edge or Firefox work best.`, ``, `It works without internet. Keep the "app" folder next to the file you open.`, ``, `Your progress is saved in the browser you use. To move it to another browser, computer or`, `to the online version, use Settings > Download backup there and Restore here.`, ``].join('\r\n'));
console.log('ok', OUT);
