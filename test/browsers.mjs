// node test/browsers.mjs firefox|edge|chromium [path]
// Runs the extension in a real, invisible browser. Every address leads to test/pages: nothing goes out to the network.
// ONLY=sites, marks, rules or page (the demo of the site) runs one part of it; they can all run at the same time.
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:https';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const [kind = 'firefox', given] = process.argv.slice(2);
const root = join(import.meta.dirname, '..');
const work = mkdtempSync(join(tmpdir(), 'earskip-'));
const part = (name) => (process.env.ONLY ?? name) === name;
const home = 'glime32.github.io';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=test', '-keyout', `${work}/key`, '-out', `${work}/cert`], { stdio: 'ignore' });
const video = readFileSync(join(root, 'test/pages/video.webm'));
const site = createServer({ key: readFileSync(`${work}/key`), cert: readFileSync(`${work}/cert`) }, (req, res) => {
  if (req.headers.host === home) return sendPage(req, res);
  if (!req.url.startsWith('/video.webm')) return res.setHeader('content-type', 'text/html').end(readFileSync(join(root, 'test/pages/player.html')));
  send(req, res, video, 'video/webm');
}).listen(0, '127.0.0.1');
function send(req, res, data, type) {
  const [, a, b] = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '') || [0, 0, ''];
  const end = b ? +b : data.length - 1;
  res.writeHead(req.headers.range ? 206 : 200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': end - a + 1, ...(req.headers.range && { 'content-range': `bytes ${a}-${end}/${data.length}` }) });
  res.end(data.subarray(+a, end + 1));
}
function sendPage(req, res) {
  const path = normalize(new URL(req.url, `https://${home}`).pathname).replace('/earskip/', '/').replace(/\/$/, '/index.html');
  const type = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webm': 'video/webm', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' }[extname(path)] || 'application/octet-stream';
  try {
    send(req, res, readFileSync(join(root, path.startsWith('/src/') ? '' : 'site', path)), type);
  } catch {
    res.writeHead(404).end();
  }
}
const proxy = http.createServer((_, res) => res.writeHead(403).end()).on('connect', (_, socket) => {
  const up = net.connect(site.address().port, '127.0.0.1', () => { socket.write('HTTP/1.1 200 OK\r\n\r\n'); up.pipe(socket).pipe(up); });
  up.on('error', () => socket.destroy());
  socket.on('error', () => up.destroy());
}).listen(0, '127.0.0.1');
await wait(100);

function rpc(send) {
  const pending = new Map();
  let id = 0;
  return {
    call: (method, params = {}, extra = {}) => new Promise((ok, ko) => { pending.set(++id, [ok, ko]); send(JSON.stringify({ id, method, params, ...extra })); }),
    receive: (text) => {
      const m = JSON.parse(text);
      const p = pending.get(m.id);
      if (!p) return;
      pending.delete(m.id);
      m.error ? p[1](new Error(JSON.stringify(m.error) + (m.message || ''))) : p[0](m.result);
    },
  };
}

async function firefox() {
  const uuid = '5b0c3a52-6c1e-4d0c-9d2f-7a1f5e0c9a11';
  const id = JSON.parse(readFileSync(join(root, 'manifest.json'))).browser_specific_settings.gecko.id;
  const prefs = {
    'network.proxy.type': 1, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': proxy.address().port, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': proxy.address().port,
    'media.autoplay.default': 0, 'extensions.webextensions.uuids': JSON.stringify({ [id]: uuid }), 'datareporting.policy.dataSubmissionEnabled': false, 'app.update.enabled': false,
  };
  writeFileSync(`${work}/user.js`, Object.entries(prefs).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});\n`).join(''));
  const child = spawn(given || 'firefox', ['--headless', '--no-remote', '--profile', work, '--remote-debugging-port', '0'], { env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: 'disabled:', MOZ_HEADLESS: '1', MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' } });
  const address = await new Promise((ok, ko) => {
    child.stderr.on('data', (d) => { const m = /listening on (ws:\/\/\S+)/.exec(d); if (m) ok(m[1]); });
    setTimeout(() => ko(new Error('Firefox did not answer')), 20000);
  });
  const socket = new WebSocket(`${address}/session`);
  await new Promise((ok, ko) => { socket.onopen = ok; socket.onerror = ko; });
  const { call, receive } = rpc((t) => socket.send(t));
  socket.onmessage = (e) => receive(e.data);
  const session = await call('session.new', { capabilities: { alwaysMatch: { acceptInsecureCerts: true } } });
  await call('webExtension.install', { extensionData: { type: 'path', path: root } });
  const tabs = async () => (await call('browsingContext.getTree')).contexts;
  const first = (await call('browsingContext.create', { type: 'tab' })).context;
  let context = first;
  // BiDi refuses to navigate to an extension page: the browser window itself opens it.
  async function openPopup(url) {
    const window = (await call('browsingContext.getTree', { 'moz:scope': 'chrome' })).contexts[0].context;
    const r = await call('script.evaluate', { expression: `void (gBrowser.selectedTab = gBrowser.addTrustedTab(${JSON.stringify(url)}))`, target: { context: window }, awaitPromise: false });
    if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
    await wait(700);
    context = (await tabs()).find((t) => t.url === url).context;
  }
  return {
    child, version: `Firefox ${session.capabilities.browserVersion}`, popup: `moz-extension://${uuid}/popup/popup.html`,
    goto: (url) => {
      if (url.startsWith('moz-extension:')) return openPopup(url);
      context = first;
      return call('browsingContext.activate', { context }).then(() => call('browsingContext.navigate', { context, url, wait: 'interactive' }));
    },
    run: async (code) => {
      const r = await call('script.evaluate', { expression: `(async () => JSON.stringify(await (${code})))()`, target: { context }, awaitPromise: true });
      if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
      return r.result.value === undefined ? undefined : JSON.parse(r.result.value);
    },
    shot: async (file) => writeFileSync(file, Buffer.from((await call('browsingContext.captureScreenshot', { context })).data, 'base64')),
  };
}

async function chromium() {
  const child = spawn(given || (kind === 'edge' ? 'microsoft-edge' : 'chromium'), ['--headless=new', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${work}/profile`, `--proxy-server=127.0.0.1:${proxy.address().port}`,
    '--ignore-certificate-errors', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: 'disabled:' } });
  const { call, receive } = rpc((t) => child.stdio[3].write(`${t}\0`));
  let rest = '';
  child.stdio[4].on('data', (d) => { const parts = (rest + d).split('\0'); rest = parts.pop(); parts.forEach(receive); });
  const { product } = await call('Browser.getVersion');
  const { id } = await call('Extensions.loadUnpacked', { path: root });
  const { targetInfos } = await call('Target.getTargets');
  const { sessionId } = await call('Target.attachToTarget', { targetId: targetInfos.find((t) => t.type === 'page').targetId, flatten: true });
  const page = (method, params) => call(method, params, { sessionId });
  return {
    child, version: product, popup: `chrome-extension://${id}/popup/popup.html`,
    goto: async (url) => { await page('Page.navigate', { url }); await wait(300); },
    run: async (code) => {
      const r = await page('Runtime.evaluate', { expression: `(async () => await (${code}))()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    shot: async (file) => writeFileSync(file, Buffer.from((await page('Page.captureScreenshot')).data, 'base64')),
  };
}

const player = (host, path, html, more = {}) => `https://${host}${path}?${new URLSearchParams({ html, ...more })}`;
const button = (text, attributes = '') => `<button ${attributes}>${text}</button>`;
// Copies of the real buttons, as published by other free extensions and in their bug reports: docs/players says where each one comes from.
const icon = '<svg width="20" height="20" data-testid="skip-intro-icon"></svg>';
const sites = {
  Netflix: ['www.netflix.com', '/watch/1', '<button class="color-primary" data-uia="player-skip-intro"><span class="ltr-18i00qw">Skip Intro</span></button>'],
  'Prime Video': ['www.primevideo.com', '/detail/1', '<button class="fqye4e3 f1ly7q5u atvwebplayersdk-skipelement-button">Passer le résumé</button>', 'recap'],
  'Prime Video, June 2026 player': ['www.primevideo.com', '/detail/1', '<button class="f13imzm1 fg4c0o1 fxdt570" aria-label="Skip Recap">Skip Recap<div></div><img alt></button>', 'recap'],
  'Amazon.fr': ['www.amazon.fr', '/gp/video/detail/1', button("Passer l'introduction")],
  'Disney+': ['www.disneyplus.com', '/play/1', button("PASSER L'INTRO"), 'intro', { shadow: 1 }],
  'Disney+, older player': ['www.disneyplus.com', '/play/1', '<button class="skip__button" aria-label="ÜBERSPRINGEN"></button>'],
  Crunchyroll: ['www.crunchyroll.com', '/watch/1', `<button data-variant="primary" aria-label="Skip Intro">${icon}</button>`],
  'Crunchyroll, credits': ['www.crunchyroll.com', '/watch/1', `<button data-variant="primary" aria-label="Skip Credits">${icon}</button>`, 'credits', { from: 90, to: 110 }],
  'Crunchyroll, older player': ['static.crunchyroll.com', '/player.html', '<div role="button" tabindex="0"><span data-testid="skipIntroText">Skip Opening</span></div>'],
  ADN: ['animationdigitalnetwork.com', '/video/1', '<div class="vjs-time-code-skip-buttons"><button data-testid="skip-intro-button">Passer</button></div>'],
  'ADN, ending': ['animationdigitalnetwork.com', '/video/1', '<div class="vjs-time-code-skip-buttons"><button data-testid="skip-ending-button">Passer</button></div>', 'credits', { from: 90, to: 110 }],
  'Canal+': ['www.canalplus.com', '/series/1', '<button id="binder-skip-buttons-0" data-testid="introPopinPressed">Passer l’intro</button>'],
  'HBO Max': ['play.hbomax.com', '/video/watch/1', '<button data-testid="player-ux-skip-button" aria-label="Passer le générique"></button>'],
  'HBO Max, credits': ['play.hbomax.com', '/video/watch/1', '<button data-testid="player-ux-skip-button" aria-label="Passer le générique"></button>', 'credits', { from: 90, to: 110 }],
  'Apple TV': ['tv.apple.com', '/episode/1', '<div data-testid="video-player-skip-overlay"><button data-testid="skip-overlay-button-skip-button">Skip Intro</button></div>'],
  'Paramount+': ['www.paramountplus.com', '/shows/1', '<button class="skip-button">Skip Intro</button>'],
  Hulu: ['www.hulu.com', '/watch/1', '<button data-automationid="player-skip-button">Skip Recap</button>', 'recap'],
  Peacock: ['www.peacocktv.com', '/watch/1', button('Skip Recap'), 'recap'],
  Plex: ['app.plex.tv', '/desktop/', '<button class="AudioVideoFullPlayer-overlayButton-D2xSex">Passer le générique</button>', 'credits', { from: 90, to: 110 }],
};
const said = { intro: /Intro (skipped|passée)/, recap: /Recap skipped|Résumé passé/, credits: /Credits skipped|Générique passé/ };

let failed = 0;
const check = (name, good, seen) => { if (!good) failed++; console.log(`${good ? 'ok    ' : 'FAILED'} ${name}${good ? '' : ` ${JSON.stringify(seen)}`}`); };
let b;
const state = () => b.run('({ ...log, now: document.querySelector("video").currentTime })');
const until = async (test, ms = 6000) => { let s; for (const end = Date.now() + ms; Date.now() < end; await wait(100)) { s = await state(); if (test(s)) break; } return s; };
async function rules() {
  const watch = (html, more) => b.goto(player('www.netflix.com', '/watch/2', html, more));

  await watch(button('Skip Intro'));
  await until((x) => x.presses);
  await b.run('document.querySelector("video").currentTime = 10');
  await wait(1800);
  let s = await state();
  check('going back leaves the intro alone', s.presses === 1 && s.now < 15, s);
  await b.run('(() => { const v = document.querySelector("video"); v.src = "/video.webm?2"; v.currentTime = 2; return v.play() })()');
  s = await until((x) => x.presses === 2);
  check('next episode is skipped again', s.presses === 2, s);

  await watch(button('Skip Credits'), { next: 1 });
  s = await until((x) => x.toasts.length);
  check('credits that lead to the next episode are announced there', s.presses === 1 && s.toasts.length === 1 && said.credits.test(s.toasts[0]), s);

  await watch(button('Skip Intro'), { broken: 1 });
  await until((x) => x.presses);
  await b.run('(() => { const v = document.querySelector("video"); v.src = "/video.webm?ad"; v.currentTime = 70; return v.play() })()');
  await wait(1500);
  s = await state();
  check('an ad after a button that does nothing: no "skipped"', s.presses && s.now > 70 && !s.toasts.length, s);

  await watch(button('Skip Intro'), { needs: 'pointer' });
  s = await until((x) => x.presses);
  check('a player that wants the pointer gets it', s.presses === 1 && s.clicks === 2, s);

  const alone = {
    'an ad': [button('Skip Ad')],
    'an ad under the mark of the intro': [button("Passer l'annonce", 'data-uia="player-skip-intro"')],
    'a trailer': [button('Skip Trailer')],
    'a switch in the settings': [button('Skip Intro', 'role="switch" aria-checked="false"')],
    'an invisible button': [button('Skip Intro'), { hidden: 1 }],
    'a series called "Skip Beat!" in the list': [button('Skip Beat! E1 - Opening act'), { below: 1 }],
    'a bare "Skip"': [button('Skip')],
  };
  for (const [name, [html, more]] of Object.entries(alone)) {
    await watch(html, more);
    await wait(1800);
    s = await state();
    check(`left alone: ${name}`, !s.clicks && s.now > 2, s);
  }

  await watch(button('Skip Intro'), { broken: 1 });
  await wait(6500);
  s = await state();
  check('a button that does nothing: three tries, and no "skipped"', s.presses === 3 && !s.toasts.length, s);

  await b.goto(b.popup);
  await wait(300);
  const popup = await b.run('({ title: document.querySelector("h1").textContent, on: document.querySelector("[name=on]").checked, texts: [...document.querySelectorAll("[data-text]")].every((e) => e.textContent), sites: document.querySelector("#sites").textContent })');
  check('popup', popup.on && popup.texts && popup.sites.includes('ADN'), popup);
  if (process.env.SHOT) await b.shot(process.env.SHOT);
  await b.run('document.querySelector("[name=intro]").click()');
  await wait(200);
  await watch(button('Skip Intro'));
  await wait(1800);
  s = await state();
  check('intros switched off in the popup', !s.clicks && s.now > 2, s);
}

// The demo of the site, played by the extension's own files.
async function page() {
  const see = () => b.run('({ now: document.querySelector("video").currentTime, line: document.querySelector(".line.on")?.dataset.line, sites: document.querySelector(".names").textContent, stores: document.querySelectorAll("#get li").length })');
  const wantPage = async (test, ms) => { let s; for (const end = Date.now() + ms; Date.now() < end; await wait(100)) { s = await see(); if (test(s)) break; } return s; };
  for (const path of ['/earskip/', '/earskip/fr/']) {
    await b.goto(`https://${home}${path}`);
    await wait(500);
    await b.run('document.querySelector("[data-demo=opening]").click()');
    const s = await wantPage((x) => x.now >= 19.5, 12000);
    check(`${path}: the demo presses`, s.now >= 19.5 && s.now < 22 && s.line === 'pressed' && s.sites.includes('ADN') && s.stores === 3, s);
  }
  await b.run('document.querySelector("[data-demo=back]").click()');
  await wantPage((x) => x.now < 10, 3000);
  let s = await wantPage((x) => x.now > 12.5, 6000);
  check('the demo lets the opening play after going back', s.now > 12.5 && s.now < 15 && s.line === 'back', s);
  await b.run('document.querySelector("[data-do=earskip]").click()');
  await wantPage((x) => x.now < 9, 3000);
  s = await wantPage((x) => x.now > 12.5, 9000);
  check('the demo waits when switched off', s.now > 12.5 && s.now < 15 && s.line === 'off', s);
  if (process.env.SHOT) await b.shot(process.env.SHOT);
}

try {
  b = await (kind === 'firefox' ? firefox() : chromium());
  console.log(b.version);
  for (const [name, [host, path, html, what = 'intro', more = {}]] of Object.entries(part('sites') ? sites : {})) {
    await b.goto(player(host, path, html, more));
    const s = await until((x) => x.toasts.length);
    check(name, s.presses === 1 && s.now > (more.to ?? 60) && s.toasts.length === 1 && said[what].test(s.toasts[0]), s);
  }
  // The day a site renames everything, the text has to be enough.
  for (const [name, [host, path, , , more = {}]] of Object.entries(part('marks') ? sites : {}).filter(([n]) => !n.includes(','))) {
    await b.goto(player(host, path, '<button class="x9f27ab">Intro überspringen</button>', { shadow: more.shadow ?? '' }));
    const s = await until((x) => x.presses);
    check(`${name}, all marks gone`, s.presses === 1 && s.now > 60, s);
  }
  if (part('rules')) await rules();
  if (part('page')) await page();
} catch (e) {
  failed++;
  console.log('FAILED', e);
}
b?.child.kill();
site.close(); proxy.close();
await wait(800);
rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
