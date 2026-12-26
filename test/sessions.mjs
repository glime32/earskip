// node test/sessions.mjs firefox|edge|chromium [path]
// Whole evenings on five simulated players (test/pages/session.html), several browsers at the same time, about a minute.
// ONLY=netflix keeps one player, PART=story|trouble|chance one part. FILM=film.webm plays another film than the test pattern.
// What counts: a press on anything but the live skip button is a wrong press, and there must be none.
import { readFileSync } from 'node:fs';
import { open, wait } from './harness.mjs';

const [kind = 'firefox', given] = process.argv.slice(2);
const html = readFileSync(new URL('pages/session.html', import.meta.url));
const hosts = {
  netflix: 'www.netflix.com/watch/70248291',
  prime: 'www.primevideo.com/detail/B0SIMULATED',
  disney: 'www.disneyplus.com/play/00000000-0000-4000-8000-000000000001',
  crunchyroll: 'www.crunchyroll.com/fr/watch/GSIMULA01/episode',
  adn: 'animationdigitalnetwork.com/video/1234-simulation/1-episode-1',
};
// Netflix and Prime Video offer the next episode instead of "skip credits", ADN has no recap button.
const has = (site, what) => !(what === 'credits' && ['netflix', 'prime'].includes(site)) && !(what === 'recap' && site === 'adn');
const totals = { right: 0, wrong: 0, again: 0, twice: 0, missed: 0, checks: 0, failed: 0 };

function player(b, site) {
  const sim = (code) => b.run(`window.sim.${code}`);
  const until = async (test, ms = 5000) => { let r; for (const end = Date.now() + ms; Date.now() < end; await wait(120)) { r = await sim('report()'); if (test(r)) return r; } return r; };
  return {
    sim, until, site,
    async start(more = {}, film = 1) {
      await b.goto(`https://${hosts[site]}?${new URLSearchParams({ episode: film, ...more })}`);
      for (let i = 0; i < 40; i++) { try { if ((await sim('report()')).now > 0) break; } catch { /* still loading */ } await wait(100); }
    },
    // Reads the count of the page; `expected` are the presses that must be there, "1:intro" for the intro of episode 1.
    async end(name, expected, extra = () => true, mayMiss = false) {
      const r = await sim('report()');
      const right = Object.keys(r.right);
      const good = !r.wrong.length && !r.again.length && !r.twice && (mayMiss || !r.missed.length) && expected.every((k) => right.includes(k)) && extra(r);
      totals.twice += r.twice;
      totals.right += right.length;
      totals.wrong += r.wrong.length;
      totals.again += r.again.length;
      totals.missed += new Set([...r.missed, ...expected.filter((k) => !right.includes(k))]).size;
      totals.checks++;
      if (!good) totals.failed++;
      console.log(`${good ? 'ok    ' : 'FAILED'} ${site}: ${name}${good ? '' : ` ${JSON.stringify({ expected, right, wrong: r.wrong, again: r.again, missed: r.missed, toasts: r.toasts, now: r.now, episode: r.episode })}`}`);
    },
  };
}
const list = (site, ...keys) => keys.filter((k) => has(site, k.split(':')[1]));
const pressed = (key) => (r) => r.right[key];

// An evening where everything goes well, then somebody who wants to watch the opening
async function story(p) {
  const { sim, until, site } = p;
  await p.start();
  if (has(site, 'recap')) await until(pressed('1:recap'));
  await sim('seek(13)');
  await until((r) => r.right['1:intro'] && r.now > 30);
  await wait(900); // nobody goes back faster
  await sim('trap("panel")');
  await sim('seek(16)'); // back to the opening
  await wait(1800);
  await sim('trap("panel", false)');
  await sim('seek(-32)');
  if (has(site, 'credits')) await until((r) => r.right['1:credits'] && r.toasts.length > 1);
  await until((r) => r.episode === 2, site === 'netflix' ? 9000 : 100);
  if ((await sim('report()')).episode === 1) await sim('go(2)');
  await sim('seek(7)');
  await until(pressed('2:intro'));
  await wait(900);
  if (site === 'crunchyroll') { await sim('seek(-31)'); await until(pressed('2:credits')); await wait(900); }
  await sim('go(3)');
  await until(pressed('3:intro'));
  await wait(900);
  await p.end('three episodes on one page, and going back to the opening', list(site, '1:recap', '1:intro', '1:credits', '2:intro', '3:intro'), (r) => r.toasts.length === Object.keys(r.right).length);

  await p.start({}, 2);
  await sim('seek(6)');
  await until(pressed('2:intro'));
  await p.end('the first press of an episode without recap', ['2:intro']);

  await p.start({ at: 60 });
  await sim('move()');
  await wait(1500);
  await sim('move()');
  await p.end('resuming in the middle of the episode', []);

  await p.start({}, 2);
  await sim('pause()');
  await sim('seek(9)');
  await wait(1300);
  const paused = await sim('report()');
  await sim('play()');
  await sim('move()');
  await until(pressed('2:intro'));
  await p.end('a pause during the opening waits for play', ['2:intro'], () => !Object.keys(paused.right).length);

  await p.start({}, 2);
  const full = await sim('full()');
  await sim('seek(7)');
  await until((r) => r.toasts.length);
  await p.end('full screen, and the message shows there', ['2:intro'], (r) => full === true && r.full && r.toasts.length === 1);

  await p.start({}, 2);
  await sim('seek(7.6)');
  for (let i = 0; i < 30 && !(await sim('hand()')); i++) await wait(20);
  await sim('move()'); // on Crunchyroll, the controls still show the old text
  await wait(1500);
  await p.end('the person presses first, or at the same time', []);
}

// Everything that goes wrong on a real evening
async function trouble(p, b) {
  const { sim, until, site } = p;
  await p.start({ slow: 1 }, 2);
  await sim('seek(7.5)');
  await until((r) => r.right['2:intro'] && r.now > 25, 9000);
  await p.end('slow network: the jump comes seconds later', ['2:intro'], (r) => r.now > 25 && r.now < 31);

  await p.start({}, 2);
  await sim('seek(7)');
  await until(pressed('2:intro'));
  await sim('lang("ja")');
  await sim('go(1)');
  if (has(site, 'recap')) await until(pressed('1:recap'));
  await sim('seek(13)');
  await until((r) => r.right['1:intro'] && r.now > 30);
  await sim('lang("pl")');
  await sim('seek(-31)');
  if (has(site, 'credits')) await until(pressed('1:credits')); else await wait(1500);
  await p.end('the language changes twice on the way', list(site, '2:intro', '1:intro', '1:credits'));

  await p.start({ lang: 'pl' }, 2);
  await sim('list()');
  await sim('seek(-16)');
  await sim('move()');
  await wait(3000);
  await p.end('the preview of the next episode, in Polish', []);

  for (const own of [true, false]) {
    await p.start({}, 2);
    await sim('seek(40)');
    await sim(`ad(${own}, 2.5)`);
    await sim('trap("trailer")');
    await wait(3000);
    await sim('trap("trailer", false)');
    await p.end(own ? 'an ad in a video of its own' : 'an ad in place of the episode', []);
  }

  await p.start({}, 2);
  await sim('seek(40)');
  for (const trap of ['panel', 'settings', 'profile', 'trailer', 'toast']) {
    await sim(`trap("${trap}")`);
    await sim('move()');
    await wait(1000);
    await sim(`trap("${trap}", false)`);
  }
  await p.end('five traps over the picture', []);

  await p.start({ renamed: 1 }, 2);
  await sim('seek(7)');
  await until(pressed('2:intro'));
  await p.end('the site has renamed everything', ['2:intro']);

  await p.start({ frame: 1 }, 2);
  await sim('seek(7)');
  await until(pressed('2:intro'));
  await p.end('the player moves into a frame', ['2:intro']);

  if (site === 'crunchyroll') {
    await p.start({ quiet: 1 }, 2); // the button only shows with the controls, and nobody touches the mouse
    await sim('seek(9)');
    await wait(900);
    await sim('seek(50)');
    await sim('move()');
    await wait(2000);
    await p.end('the old "skip intro" still there long after the opening', []);

    await p.start({}, 1); // the episode before ends on "skip intro", the next one starts with another scene
    await sim('seek(14)');
    await until(pressed('1:intro'));
    await wait(900);
    await sim('go(2)');
    await sim('seek(1)');
    for (let i = 0; i < 4; i++) { await sim('move()'); await wait(500); }
    await p.end('the old "skip intro" of the episode before', ['1:intro']);
  }

  await p.start({}, 2);
  const other = await b.tab();
  const p2 = player(other, site);
  await p2.start({}, 2);
  await p2.sim('seek(6.5)');
  await p2.until(pressed('2:intro'));
  await sim('seek(6.5)'); // the first tab, now in the background
  await until(pressed('2:intro'), 9000);
  await p2.end('two tabs: the one in front', ['2:intro']);
  await p.end('two tabs: the one behind', ['2:intro']);
}

// Somebody who touches everything. The seed makes a bad evening repeatable.
async function chance(p) {
  const { sim, site } = p;
  let seed = +(process.env.SEED || 1) * 7919 + site.length;
  const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (const film of [1, 2]) {
    await p.start({ lang: ['fr', 'en', 'pl', 'ja'][rnd(4)] }, film);
    for (const end = Date.now() + 14000; Date.now() < end;) {
      const spots = [1, 6, 13, 20, 33, 60, -33, -20, -12, -3];
      await sim([
        () => `seek(${spots[rnd(spots.length)]})`, () => `seek(${spots[rnd(spots.length)]})`, () => `seek(${rnd(110)})`,
        () => 'move()', () => 'move()', () => 'pause()', () => 'play()', () => 'play()', () => 'play()', () => `go(${1 + rnd(4)})`,
        () => `lang("${['fr', 'en', 'pl', 'ja'][rnd(4)]}")`, () => 'hand()',
        () => `trap("${['panel', 'settings', 'profile', 'trailer', 'toast'][rnd(5)]}", ${!rnd(2)})`,
      ][rnd(13)]());
      await wait(150 + rnd(900));
    }
    // On Crunchyroll, old text is never trusted, so jumping from one episode to another can cost a real one.
    await p.end(`somebody who touches everything, film ${film}`, [], undefined, site === 'crunchyroll');
  }
}

const parts = { story, trouble, chance };
const jobs = [];
for (const site of Object.keys(hosts)) for (const part of Object.keys(parts)) if ((process.env.ONLY ?? site) === site && (process.env.PART ?? part) === part) jobs.push([site, part]);
let version;
async function worker() {
  for (let job; (job = jobs.shift());) {
    const [site, part] = job;
    let b;
    try {
      b = await open(kind, given, () => [html, 'text/html'], process.env.FILM);
      version = b.version;
      await parts[part](player(b, site), b);
    } catch (e) {
      totals.failed++;
      console.log(`FAILED ${site}, ${part}:`, e.message);
    }
    await b?.close();
  }
}
await Promise.all(Array.from({ length: +(process.env.AT_ONCE || 5) }, worker));
console.log(`${version}: ${totals.checks} evenings, ${totals.right} right presses, ${totals.wrong} wrong, ${totals.again} unwanted after going back, ${totals.twice} pressed twice, ${totals.missed} missed`);
process.exit(totals.failed ? 1 : 0);
