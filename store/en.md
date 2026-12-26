# Store listing, English

## Name

Earskip

## Summary (132 characters at most, from `_locales/en/messages.json`)

Presses the “Skip intro”, “Skip recap” and “Skip credits” buttons for you on streaming sites. No account, no tracking.

## Description

You know this song. When a streaming site shows its own Skip button, Earskip presses it for you: intro, recap, end credits.

There is nothing to set up. If you go back to watch the opening, it lets it play. You can turn off each kind of button, or the small message that says what was skipped.

What it does not do
- It does not touch ads.
- It sends nothing: no account, no analytics, no server.
- It does not run on the other pages you visit, only on the sites listed below.
- When it is not sure, it does not press.

Sites: Netflix, Prime Video, Disney+, Crunchyroll, ADN, Canal+, HBO Max, Apple TV, Paramount+, Hulu, Peacock and Plex.

Each one passes our tests on a copy of its button. Not all of them have been checked on the real site, which takes a subscription. The list in the README says which ones were. If a button stays on screen, tell us what it says: https://github.com/glime32/earskip/issues

Some of these services forbid this kind of tool in their terms of use. Read yours, then decide.

The code is open, under the MIT license. Earskip is not affiliated with any of these services, and their names belong to their owners.

Pictures: “Sol Levante” (2020) by Akira Saitoh, Production I.G, Netflix. CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Excerpts re-edited, colours brightened. The player shown is the demo player of our site.

## Captions of the pictures

1. The site shows its button, Earskip presses it.
2. The episode goes on. A small message says what was skipped.
3. Go back to watch the opening: it lets it play.
4. Each kind of button can be turned off.

## Search terms (Edge: 7 at most, 21 words in total)

skip intro, skip opening, skip recap, skip credits, anime opening, autoplay episodes, streaming

## Note for the reviewer

The extension only acts on the sites listed in `manifest.json`, and all of them need a paid account. To see it work without one, open https://glime32.github.io/earskip/ : the player at the top of that page runs the same three files (`src/sites.js`, `src/find.js`, `src/content.js`). The page plays a clip, shows a “Skip intro” button and the code presses it. The switch named “Earskip” under the player turns it off, for comparison.

- Host access: one entry per supported site, to find the button and the playing video.
- `storage`: five on/off settings, kept on the device.
- No remote code, no network request, no minified file. The package is the repository without `site/`, `store/`, `docs/`, `test/` and `tools/`.
