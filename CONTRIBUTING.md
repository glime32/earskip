# Contributing

There is nothing to build. Clone the repository and load it:

- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose *Load Temporary Add-on*, pick `manifest.json`.
- **Edge or Chrome:** open `edge://extensions` or `chrome://extensions`, turn on *Developer mode*, choose *Load unpacked*, pick the folder.

## Good first contributions

**Check a site you subscribe to.** Most sites need a paid account, so nobody can test them all. Watch one episode, then open an issue that says what happened. "It works on Hulu, version 0.1.0" is useful. `tools/trial.sh` makes a copy of the extension with a small panel that says YES or NO: [two minutes](docs/players/README.md).

**Add the words of your language.** They are in `src/find.js`: one list for "skip", one for each kind of button, one for ads. Add the exact text you see on screen to `test/labels.test.mjs` as well.

**Translate the popup.** Copy `_locales/en/messages.json` to `_locales/<your language>/` and translate the `message` values. There are eleven short lines.

**Add a site.** One entry in `src/sites.js`, its address in `manifest.json`, a line in the `sites` list of `test/browsers.mjs`, and a page in `docs/players`.

**Improve the site.** It is in `site/`: two hand-written pages, one style sheet, one script. `sh tools/site.sh && node tools/serve.mjs` shows it on your computer. The demo player runs the real files of `src/`, so a change there shows up on the page, and `ONLY=page node test/browsers.mjs firefox` checks that it still presses.

**Translate the site.** Copy `site/fr/` to `site/<your language>/`, translate the texts, and add a link to it in the header of each page.

## What we accept

- Only services that hold the rights to what they stream. Unlicensed sites are refused, in the code as well as in the issues.
- The extension presses a button that the site already shows. It does not skip ads, unlock anything or touch copy protection.
- No account, no analytics, no request to any server.
- A doubt means no press. Missing a button is better than skipping a scene.

## Tests

```sh
node --test test/*.test.mjs        # button texts, half a second
node test/browsers.mjs firefox     # real Firefox, invisible, under two minutes
node test/browsers.mjs edge        # same with Edge; a path can follow
node test/sessions.mjs firefox     # whole simulated evenings, about two minutes
```

You need Node 24 or later and `openssl`. The browser tests never reach the real sites: every address leads to the simulated players in `test/pages`. `ONLY=sites`, `marks`, `rules` or `page` runs one part of `browsers.mjs`. What the evenings cover: [docs/players/simulation.md](docs/players/simulation.md).
