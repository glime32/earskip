(() => {
  const site = SITES.find((s) => s.host.test(location.hostname));
  if (!site) return;

  const options = { on: true, intro: true, recap: true, credits: true, toast: true };
  chrome.storage.local.get(options).then((saved) => Object.assign(options, saved));
  chrome.storage.onChanged.addListener((changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) if (key in options) options[key] = newValue ?? true;
  });

  let episode = '';
  let presses = {}; // by kind, for this episode: { count, at, time, done }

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

  function look() {
    if (!options.on) return;
    const video = playingVideo(site, document);
    if (!video) return;

    // Prime Video keeps the same address from one episode to the next, hence the source and the duration.
    const now = `${location.pathname} ${video.currentSrc} ${Math.round(video.duration)}`;
    if (now !== episode) {
      episode = now;
      presses = {};
    }

    const found = findSkip(site, document);
    if (!found) {
      for (const p of Object.values(presses)) p.done = true;
      return;
    }
    if (!options[found.kind]) return;

    // One success per kind and per episode: whoever goes back to watch the opening gets to watch it.
    const p = (presses[found.kind] ??= { count: 0, at: 0, time: 0, done: false });
    if (p.done) return;
    if (p.count) {
      const elapsed = (performance.now() - p.at) / 1000;
      const jumped = Math.abs(video.currentTime - p.time - elapsed * video.playbackRate) > 3;
      if (jumped || p.count === 3) p.done = true;
      if (p.done || elapsed < 1.5) return;
    }
    p.count += 1;
    p.at = performance.now();
    p.time = video.currentTime;
    press(found.button, p.count > 1);
    if (p.count === 1) toast(found.kind);
  }

  setInterval(look, 400);
})();
