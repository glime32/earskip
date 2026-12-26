// Only in the trial made by tools/trial.sh, never in the published extension.
// A small panel says what Earskip saw and did. It keeps nothing and sends nothing; the copy button works when you press it.
(() => {
  const site = SITES.find((s) => s.host.test(location.hostname));
  if (!site) return;
  const fr = chrome.i18n.getUILanguage().startsWith('fr');
  const t = (en, french) => (fr ? french : en);
  let panel, verdict, details, copy;
  let seen = '', press = null;

  function draw() {
    panel = document.createElement('div');
    panel.style.cssText = 'all:initial;position:fixed;right:24px;top:24px;z-index:2147483647;width:300px;padding:14px 16px;box-sizing:border-box;background:#000;color:#ece9e1;font:15px/1.45 system-ui,sans-serif;border:1px solid #3a3a38';
    verdict = document.createElement('div');
    verdict.style.cssText = 'font:700 22px/1.3 system-ui,sans-serif;color:#f2d04b';
    details = document.createElement('div');
    details.style.cssText = 'margin:6px 0 12px;white-space:pre-line';
    copy = document.createElement('button');
    copy.style.cssText = 'all:unset;cursor:pointer;color:#f2d04b;text-decoration:underline;font:14px system-ui,sans-serif';
    copy.dataset.trial = '1';
    copy.textContent = t('The button is there and nothing happens: copy the report', 'Le bouton est là et rien ne se passe : copier le rapport');
    copy.addEventListener('click', (e) => { e.stopPropagation(); navigator.clipboard.writeText(report()).then(() => { copy.textContent = t('Copied. Paste it to me.', 'Copié. Colle-le-moi.'); }); });
    panel.append(verdict, details, copy);
  }

  // What the buttons on screen say, without the address, the account or the title of the page
  function report() {
    const roots = rootsOf(document);
    const video = playingVideo(roots) || all(roots, 'video')[0];
    const buttons = all(roots, 'button, [role="button"]').filter((b) => !b.dataset.trial && ready(b) && video && over(video, b))
      .map((b) => { const c = b.cloneNode(false); return `${labelOf(b).slice(0, 80)} | ${c.outerHTML.slice(0, 300)}`; });
    return [`Earskip ${chrome.runtime.getManifest().version}, ${site.name}`, `${t('last button seen', 'dernier bouton vu')}: ${seen || '-'}`, ...buttons].join('\n');
  }

  // The extension presses with a click of its own: the browser marks it as not coming from a person.
  document.addEventListener('click', (e) => {
    const button = e.composedPath()[0].closest?.('button, [role="button"]');
    const video = playingVideo(rootsOf(document));
    if (e.isTrusted || !button || !video) return;
    const marked = Object.values(site.buttons).some((mark) => button.matches(mark) || button.querySelector(mark));
    if (!marked && ['never', 'skip', null].includes(kindOf(labelOf(button)))) return;
    seen = labelOf(button).slice(0, 80) || '(?)';
    // Up to three presses for one button: the first one counts.
    if (!press || press.good || performance.now() - press.at > 10000) press = { from: video.currentTime, at: performance.now(), src: video.currentSrc };
  }, true);

  setInterval(() => {
    const roots = rootsOf(document);
    const video = playingVideo(roots);
    if (!video && !panel) return; // a frame without a player
    if (!panel) draw();
    const home = document.fullscreenElement || document.body;
    if (panel.parentNode !== home) home.append(panel);
    const found = video && findSkip(site, roots, video);
    if (found) seen = labelOf(found.button).slice(0, 80) || '(?)';
    if (press && !press.good && video) {
      const gain = video.currentTime - press.from - ((performance.now() - press.at) / 1000) * video.playbackRate;
      if (gain > 3) press.good = `${t('Pressed, jumped', 'Appuyé, avancé de')} ${Math.round(gain)} s`;
      else if (video.currentSrc !== press.src) press.good = t('Pressed, next episode', 'Appuyé, épisode suivant');
    }
    verdict.textContent = `${site.name} : ${press?.good ? t('YES', 'OUI') : press && performance.now() - press.at > 5000 ? t('NO', 'NON') : '…'}`;
    details.textContent = [
      video ? t('Video: playing', 'Vidéo : en lecture') : t('Video: paused, or not found', 'Vidéo : en pause, ou pas trouvée'),
      seen ? `${t('Button', 'Bouton')} : ${seen}` : t('Button: none yet', 'Bouton : aucun pour l’instant'),
      press ? press.good || t('Pressed, the video has not moved', 'Appuyé, la vidéo n’a pas bougé') : t('Not pressed yet', 'Pas encore appuyé'),
    ].join('\n');
  }, 300);
})();
