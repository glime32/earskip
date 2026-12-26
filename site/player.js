// The demo player. It only plays a video and shows a "Skip intro" button, like a streaming site does.
// What presses the button is the extension itself: src/sites.js, src/find.js and src/content.js, unchanged.
const player = document.querySelector('.player');
const $ = (selector) => player.querySelector(selector);
const video = $('video');
const skip = $('.skip');
const range = $('input');
const arc = $('.arc');
const button = (name) => $(`[data-do="${name}"]`);

const INTRO = { start: 8.75, button: 10.4, end: 19.5 };
const LENGTH = 28.66;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// What the extension expects from the browser.
const listeners = [];
window.chrome = {
  runtime: { id: 'demo' },
  storage: {
    local: { get: async (options) => ({ ...options, toast: false }) },
    onChanged: { addListener: (f) => listeners.push(f) },
  },
  i18n: { getMessage: () => '' },
};
// The page shows the list that the extension uses, so it is written in one place only.
document.querySelector('.names').textContent = SITES.map((s) => s.name.replaceAll(' ', '\u00a0')).join(', ');
SITES.push({ name: 'This page', host: /^/, buttons: { intro: '.skip' } });

let started = false;
let episode = 1;
let pressed = null; // this episode: null, 'earskip' or 'you'
let pressing = 0;
let pressedAt = -Infinity;
let goBack = false;
let touched = false;

const on = (name) => button(name).ariaChecked === 'true';
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function currentLine(t) {
  if (!started || t < 4.3) return 'title';
  if (t < INTRO.start) return 'episode';
  if (t < INTRO.end) {
    if (pressing) return pressed === 'you' ? 'you' : 'pressed';
    if (pressed) return 'back';
    return t > INTRO.button + 0.8 && !on('earskip') ? 'off' : 'opening';
  }
  if (performance.now() - pressedAt < 3200) return pressed === 'you' ? 'you' : 'pressed';
  return 'again';
}

function draw() {
  const t = video.currentTime;
  player.style.setProperty('--at', t / LENGTH);
  if (!range.matches(':active')) range.value = t;
  range.ariaValueText = clock(t);
  $('.time').textContent = `${clock(t)} / ${clock(LENGTH)}`;
  skip.hidden = !(t >= INTRO.button && t < INTRO.end);
  const line = currentLine(t);
  for (const el of player.querySelectorAll('.line')) el.classList.toggle('on', el.dataset.line === line);
  if (!video.paused) requestAnimationFrame(draw);
}

function seek(t) {
  clearTimeout(pressing);
  pressing = 0;
  skip.classList.remove('pressed');
  video.currentTime = Math.max(0, Math.min(LENGTH, t));
}

function play() {
  started = true;
  if (video.poster) {
    const shown = () => video.removeAttribute('poster');
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(shown);
    else video.addEventListener('playing', shown, { once: true });
  }
  video.play().catch(() => {});
}

// A new source is a new episode, for the extension as for a real site.
function newEpisode(at = 0) {
  seek(0);
  episode += 1;
  pressed = null;
  pressedAt = -Infinity;
  const file = video.currentSrc || $('source').src;
  video.src = `${file.split('#')[0]}#${episode}`;
  video.addEventListener('loadedmetadata', () => { video.currentTime = at; }, { once: true });
  play();
}

function togglePlay() {
  touched = true;
  if (!video.paused) video.pause();
  else if (video.ended) newEpisode();
  else play();
}

function flash(el, ms) {
  el.classList.remove('on');
  void el.getBoundingClientRect();
  el.classList.add('on');
  clearTimeout(el.timer);
  el.timer = setTimeout(() => el.classList.remove('on'), ms);
}

skip.addEventListener('click', (event) => {
  if (pressing) return;
  pressed = event.isTrusted ? 'you' : 'earskip';
  skip.classList.add('pressed');
  pressing = setTimeout(() => {
    const from = video.currentTime;
    arc.style.left = `${(from / LENGTH) * 100}%`;
    const w = ((INTRO.end - from) / LENGTH) * range.clientWidth;
    arc.firstElementChild.setAttribute('d', `M0 40C${w * 0.06} -6 ${w * 0.94} -6 ${w} 38`);
    arc.lastElementChild.setAttribute('d', `M${w - 17} 24L${w} 39L${w + 8} 18`);
    pressedAt = performance.now();
    seek(INTRO.end);
    flash(arc, 2600);
    if (pressed === 'earskip') flash($('.toast'), 2000);
    if (goBack) setTimeout(() => { goBack = false; seek(INTRO.start + 0.3); }, 1900);
  }, 450);
});

const actions = {
  play: togglePlay,
  sound: () => { video.muted = !video.muted; },
  lines: () => {
    button('lines').ariaChecked = !on('lines');
    player.classList.toggle('no-lines', !on('lines'));
  },
  earskip: () => setEarskip(!on('earskip')),
  full: () => (document.fullscreenElement ? document.exitFullscreen() : player.requestFullscreen()),
};

function setEarskip(value) {
  touched = true;
  button('earskip').ariaChecked = value;
  for (const f of listeners) f({ on: { newValue: value } });
  newEpisode(INTRO.start - 2);
}

function other(name, state) {
  const b = button(name);
  if (b.classList.toggle('other', state) !== (b.dataset.state === 'other')) {
    [b.ariaLabel, b.dataset.other] = [b.dataset.other, b.ariaLabel];
    b.dataset.state = state ? 'other' : '';
  }
}

player.addEventListener('click', ({ target }) => {
  const action = target.closest('[data-do]')?.dataset.do;
  if (action) actions[action]();
  else if (target === video) togglePlay();
});
range.addEventListener('input', () => {
  touched = started = true;
  seek(+range.value);
  draw();
});

const keys = { k: 'play', ' ': 'play', m: 'sound', c: 'lines', f: 'full' };
player.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  const step = { ArrowLeft: -5, ArrowRight: 5 }[event.key];
  if (step) {
    touched = started = true;
    seek(video.currentTime + step);
    draw();
  } else if (keys[event.key] && !(event.key === ' ' && event.target.matches('button'))) actions[keys[event.key]]();
  else return;
  event.preventDefault();
});

for (const type of ['play', 'pause', 'ended']) video.addEventListener(type, () => { other('play', !video.paused); draw(); });
video.addEventListener('seeked', draw);
video.addEventListener('volumechange', () => other('sound', !video.muted));
document.addEventListener('fullscreenchange', () => other('full', !!document.fullscreenElement));
video.addEventListener('ended', () => {
  if (!touched && episode < 2) return newEpisode();
  started = false;
  draw();
});

document.addEventListener('click', ({ target }) => {
  const demo = target.closest('[data-demo]')?.dataset.demo;
  if (!demo) return;
  touched = true;
  player.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  if (!on('earskip')) setEarskip(true);
  if (demo === 'back' && pressed && !pressing) {
    seek(INTRO.start + 0.3);
    return play();
  }
  goBack = demo === 'back';
  newEpisode(INTRO.start - 2);
});

$('.intro').style.cssText = `left:${(INTRO.start / LENGTH) * 100}%;width:${((INTRO.end - INTRO.start) / LENGTH) * 100}%`;
$('.bar').hidden = false;
video.controls = false;
button('full').hidden = !document.fullscreenEnabled;
draw();

if (!calm && !navigator.connection?.saveData) {
  addEventListener('load', () => setTimeout(() => { if (!touched && !started && scrollY < innerHeight / 2) play(); }, 1800));
}
let leftAlone = false;
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting && !video.paused) { leftAlone = true; video.pause(); }
  else if (entry.isIntersecting && leftAlone) { leftAlone = false; play(); }
}, { threshold: 0.15 }).observe(player);
