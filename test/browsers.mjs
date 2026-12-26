// node test/browsers.mjs firefox|edge|chromium [path]
// One button at a time, in a real, invisible browser. Whole evenings are in test/sessions.mjs.
// ONLY=sites, marks, rules or page (the demo of the site) runs one part of it; they can all run at the same time.
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { open, wait } from './harness.mjs';

const [kind = 'firefox', given] = process.argv.slice(2);
const part = (name) => (process.env.ONLY ?? name) === name;
const home = 'glime32.github.io';
const root = join(import.meta.dirname, '..');

function answer(req) {
  if (req.headers.host !== home) return [readFileSync(join(root, 'test/pages/player.html')), 'text/html'];
  const path = normalize(new URL(req.url, `https://${home}`).pathname).replace('/earskip/', '/').replace(/\/$/, '/index.html');
  const type = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webm': 'video/webm', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' }[extname(path)] || 'application/octet-stream';
  try {
    return [readFileSync(join(root, path.startsWith('/src/') ? '' : 'site', path)), type];
  } catch {
    return null;
  }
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

  await watch(button('Skip Credits'), { next: 1, from: 90, to: 110 });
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
    'the same card over the picture': [button('<h4>Skip Ahead, episode 3: Opening act</h4>')],
    'credits in the first half': [button('Skip Credits')],
    'an opening in the second half': [button('Skip Intro'), { from: 90, to: 110 }],
    'a bare "Skip"': [button('Skip')],
  };
  for (const [name, [html, more]] of Object.entries(alone)) {
    await watch(html, more);
    await wait(1800);
    s = await state();
    check(`left alone: ${name}`, !s.clicks && s.now > 2, s);
  }

  await watch(button('Skip Intro'), { broken: 1 });
  await wait(8000);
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
  b = await open(kind, given, answer);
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
await b?.close();
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
