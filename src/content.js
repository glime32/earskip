(() => {
  const site = SITES.find((s) => s.host.test(location.hostname));
  if (!site) return;

  const options = { on: true, intro: true, recap: true, credits: true, toast: true };
  chrome.storage.local.get(options).then((saved) => Object.assign(options, saved));
  chrome.storage.onChanged.addListener((changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) if (key in options) options[key] = newValue ?? true;
  });

  let episode = {};
  let presses = {}; // by kind, for this episode: { count, at, time, done, told }

  function toast(kind) {
    if (!options.toast) return;
    const box = document.createElement('div');
    box.textContent = chrome.i18n.getMessage(`skipped_${kind}`);
    box.setAttribute('role', 'status');
    box.style.cssText = 'all:initial;position:fixed;left:32px;top:32px;z-index:2147483647;pointer-events:none;padding:10px 16px;background:#000;color:#fff;font:700 17px/1.4 system-ui,sans-serif';
    (document.fullscreenElement || document.body).append(box);
    setTimeout(() => box.remove(), 2000);
  }

  function press(button, again) {
    // Some players listen to the pointer and not to the click: only tried when the plain click did nothing.
    if (again) {
      for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup']) {
        button.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, cancelable: true }));
      }
    }
    button.click();
  }

  const since = (p) => (performance.now() - p.at) / 1000;

  function look() {
    // The extension was updated or removed: the new copy, if any, starts with the next page.
    if (!chrome.runtime?.id) return clearInterval(timer);
    if (!options.on) return;
    const roots = rootsOf(document);
    const video = playingVideo(roots);
    if (!video) return;

    // Prime Video keeps the same address from one episode to the next, hence the source and the duration.
    // The duration of a stream moves a little while it loads.
    const { pathname: path } = location;
    const { currentSrc: src, duration } = video;
    if (path !== episode.path || src !== episode.src || Math.abs(duration - episode.duration) > 5) {
      // Skipping the credits leads to the next episode. After an intro, another video is more likely an ad.
      const { credits } = presses;
      if (credits && !credits.told && since(credits) < 10) toast('credits');
      episode = { path, src, duration };
      presses = {};
    }

    const found = findSkip(site, roots, video);
    for (const [kind, p] of Object.entries(presses)) {
      if (found?.kind !== kind) p.done = true;
      if (p.told) continue;
      const moved = video.currentTime - p.time > since(p) * video.playbackRate + 3;
      if (moved) toast(kind);
      if (moved || since(p) > 10) p.told = p.done = true;
    }
    if (!found || !options[found.kind]) return;

    // One success per kind and per episode: whoever goes back to watch the opening gets to watch it.
    const p = (presses[found.kind] ??= { count: 0, at: 0, time: 0, done: false, told: false });
    if (p.done || p.count === 3 || (p.count && (since(p) < 3 || video.seeking || video.readyState < 3))) return;
    p.count += 1;
    p.at = performance.now();
    p.time = video.currentTime;
    press(found.button, p.count > 1);
  }

  const timer = setInterval(look, 400);
})();
