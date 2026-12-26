// node test/browsers.mjs firefox|edge|chromium [path]
// Runs the extension in a real, invisible browser. Every address leads to test/pages: nothing goes out to the network.
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:https';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [kind = 'firefox', given] = process.argv.slice(2);
const root = join(import.meta.dirname, '..');
const work = mkdtempSync(join(tmpdir(), 'pastintro-'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=test', '-keyout', `${work}/key`, '-out', `${work}/cert`], { stdio: 'ignore' });
const video = readFileSync(join(root, 'test/pages/video.webm'));
const site = createServer({ key: readFileSync(`${work}/key`), cert: readFileSync(`${work}/cert`) }, (req, res) => {
  if (!req.url.startsWith('/video.webm')) return res.setHeader('content-type', 'text/html').end(readFileSync(join(root, 'test/pages/player.html')));
  const [, a, b] = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '') || [0, 0, ''];
  const end = b ? +b : video.length - 1;
  res.writeHead(req.headers.range ? 206 : 200, { 'content-type': 'video/webm', 'accept-ranges': 'bytes', 'content-length': end - a + 1, ...(req.headers.range && { 'content-range': `bytes ${a}-${end}/${video.length}` }) });
  res.end(video.subarray(+a, end + 1));
}).listen(0, '127.0.0.1');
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
const sites = {
  Netflix: player('www.netflix.com', '/watch/1', button('<span>Skip Intro</span>', 'data-uia="player-skip-intro"')),
  'Prime Video': player('www.primevideo.com', '/detail/1', button('Skip Intro', 'class="abc atvwebplayersdk-skipelement-button"')),
  'Amazon.fr': player('www.amazon.fr', '/gp/video/detail/1', button("Passer l'introduction")),
  'Disney+ (shadow)': player('www.disneyplus.com', '/play/1', button('', 'class="skip__button" aria-label="PASSER L\'INTRO"'), { shadow: 1 }),
  Crunchyroll: player('www.crunchyroll.com', '/watch/1', '<div role="button" tabindex="0"><span data-testid="skipIntroText">Skip Opening</span></div>'),
  ADN: player('animationdigitalnetwork.com', '/video/1', button('Passer', 'data-testid="skip-intro-button"')),
  Max: player('play.hbomax.com', '/video/watch/1', button('Skip Intro', 'data-testid="player-ux-skip-button"')),
  'Apple TV (shadow)': player('tv.apple.com', '/episode/1', button('Skip', 'data-testid="skip-button"'), { shadow: 1 }),
  'Paramount+': player('www.paramountplus.com', '/shows/1', button('Skip Intro', 'class="skip-button"')),
  Hulu: player('www.hulu.com', '/watch/1', button('Skip Intro', 'data-automationid="player-skip-button"')),
  Peacock: player('www.peacocktv.com', '/watch/1', button('Skip Recap')),
};

let failed = 0;
const check = (name, good, seen) => { if (!good) failed++; console.log(`${good ? 'ok    ' : 'FAILED'} ${name}${good ? '' : ` ${JSON.stringify(seen)}`}`); };
let b;
const state = () => b.run('({ ...log, now: document.querySelector("video").currentTime })');
const until = async (test, ms = 6000) => { let s; for (const end = Date.now() + ms; Date.now() < end; await wait(100)) { s = await state(); if (test(s)) break; } return s; };
try {
  b = await (kind === 'firefox' ? firefox() : chromium());
  console.log(b.version);
  for (const [name, url] of Object.entries(process.env.QUICK ? {} : sites)) {
    await b.goto(url);
    const s = await until((x) => x.presses);
    check(name, s.presses === 1 && s.now > 60, s);
  }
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

  await watch(button('Skip Intro'), { needs: 'pointer' });
  s = await until((x) => x.presses);
  check('a player that wants the pointer gets it', s.presses === 1 && s.clicks === 2, s);

  await watch(button('Skip Ad'));
  await wait(1800);
  s = await state();
  check('ads are left alone', !s.clicks, s);

  await watch(button('Skip Intro'), { hidden: 1 });
  await wait(1800);
  s = await state();
  check('an invisible button is left alone', !s.clicks, s);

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
  check('intros switched off in the popup', !s.clicks, s);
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
