// A real, invisible browser with the extension in it. Every address leads to `page`: nothing goes out to the network.
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:https';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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
    fail: (error) => { for (const [, ko] of pending.values()) ko(error); pending.clear(); },
  };
}

async function firefox(path, work, port) {
  const uuid = '5b0c3a52-6c1e-4d0c-9d2f-7a1f5e0c9a11';
  const id = JSON.parse(readFileSync(join(root, 'manifest.json'))).browser_specific_settings.gecko.id;
  const prefs = {
    'network.proxy.type': 1, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': port, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': port,
    'media.autoplay.default': 0, 'media.volume_scale': '0.0','extensions.webextensions.uuids': JSON.stringify({ [id]: uuid }), 'datareporting.policy.dataSubmissionEnabled': false, 'app.update.enabled': false,
  };
  writeFileSync(`${work}/user.js`, Object.entries(prefs).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});\n`).join(''));
  const child = spawn(path || 'firefox', ['--headless', '--no-remote', '--profile', work, '--remote-debugging-port', '0'], { env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: 'disabled:', MOZ_HEADLESS: '1', MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' } });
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
  const tab = async () => {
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
      front: () => call('browsingContext.activate', { context }),
      goto: (url) => {
        if (url.startsWith('moz-extension:')) return openPopup(url);
        context = first;
        return call('browsingContext.activate', { context }).then(() => call('browsingContext.navigate', { context, url, wait: 'interactive' }));
      },
      run: async (code) => {
        const r = await call('script.evaluate', { expression: `(async () => JSON.stringify(await (${code})))()`, target: { context }, awaitPromise: true, userActivation: true });
        if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
        return r.result.value === undefined ? undefined : JSON.parse(r.result.value);
      },
      shot: async (file) => writeFileSync(file, Buffer.from((await call('browsingContext.captureScreenshot', { context })).data, 'base64')),
    };
  };
  return { child, tab, version: `Firefox ${session.capabilities.browserVersion}`, popup: `moz-extension://${uuid}/popup/popup.html` };
}

async function chromium(path, work, port) {
  const child = spawn(path, ['--headless=new', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${work}/profile`, `--proxy-server=127.0.0.1:${port}`,
    '--ignore-certificate-errors', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
    // GitHub's machines may refuse the sandbox, and the browser stops at once. Only our own pages are opened here.
    ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], env: { ...process.env, DBUS_SESSION_BUS_ADDRESS: 'disabled:' } });
  const { call, receive, fail } = rpc((t) => child.stdio[3].write(`${t}\0`));
  let said = '';
  child.stderr.on('data', (d) => { said = (said + d).slice(-2000); });
  for (const pipe of [child.stdio[3], child.stdio[4]]) pipe.on('error', () => {}); // the end of the browser says more
  child.on('error', fail);
  child.on('close', (code, signal) => fail(new Error(`the browser stopped (${signal || code}): ${said}`)));
  let rest = '';
  child.stdio[4].on('data', (d) => { const parts = (rest + d).split('\0'); rest = parts.pop(); parts.forEach(receive); });
  const { product } = await call('Browser.getVersion');
  const { id } = await call('Extensions.loadUnpacked', { path: root });
  const tab = async () => {
    const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
    const page = (method, params) => call(method, params, { sessionId });
    return {
      front: () => page('Page.bringToFront'),
      goto: async (url) => {
        const { errorText } = await page('Page.navigate', { url });
        if (errorText) throw new Error(`${url}: ${errorText}`);
        // Until the scripts of the page have run, as with Firefox: a slow machine takes its time.
        await page('Runtime.evaluate', { expression: 'new Promise((ok) => document.readyState === "loading" ? addEventListener("DOMContentLoaded", ok) : ok())', awaitPromise: true });
      },
      run: async (code) => {
        const r = await page('Runtime.evaluate', { expression: `(async () => await (${code}))()`, awaitPromise: true, returnByValue: true, userGesture: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
        return r.result.value;
      },
      shot: async (file) => writeFileSync(file, Buffer.from((await page('Page.captureScreenshot')).data, 'base64')),
    };
  };
  return { child, tab, version: product, popup: `chrome-extension://${id}/popup/popup.html` };
}

function send(req, res, data, type) {
  const [, a, b] = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '') || [0, 0, ''];
  const end = b ? +b : data.length - 1;
  res.writeHead(req.headers.range ? 206 : 200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': end - a + 1, ...(req.headers.range && { 'content-range': `bytes ${a}-${end}/${data.length}` }) });
  res.end(data.subarray(+a, end + 1));
}

// kind: firefox, edge or chromium. `path` is the program when it is not installed in the usual place.
// `page(request)` gives the answer to everything but /video.webm: [data, type], or nothing for a 404.
export async function open(kind, path, page, film = join(root, 'test/pages/video.webm')) {
  const work = mkdtempSync(join(tmpdir(), 'earskip-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=test', '-keyout', `${work}/key`, '-out', `${work}/cert`], { stdio: 'ignore' });
  const video = readFileSync(film);
  const site = createServer({ key: readFileSync(`${work}/key`), cert: readFileSync(`${work}/cert`) }, async (req, res) => {
    if (req.url.startsWith('/video.webm')) {
      if (req.url.includes('slow')) await wait(700);
      return send(req, res, video, 'video/webm');
    }
    const [data, type] = page(req) || [];
    data ? send(req, res, data, type) : res.writeHead(404).end();
  }).listen(0, '127.0.0.1');
  const proxy = http.createServer((_, res) => res.writeHead(403).end()).on('connect', (_, socket) => {
    const up = net.connect(site.address().port, '127.0.0.1', () => { socket.write('HTTP/1.1 200 OK\r\n\r\n'); up.pipe(socket).pipe(up); });
    up.on('error', () => socket.destroy());
    socket.on('error', () => up.destroy());
  }).listen(0, '127.0.0.1');
  await wait(100);
  const port = proxy.address().port;
  const { child, ...b } = await (kind === 'firefox' ? firefox(path, work, port) : chromium(path || (kind === 'edge' ? 'microsoft-edge' : 'chromium'), work, port));
  return {
    ...b,
    ...(await b.tab()),
    close: async () => {
      child.kill();
      site.close();
      proxy.close();
      await wait(800);
      rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
