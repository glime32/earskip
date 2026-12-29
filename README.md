# Earskip

Presses "Skip intro", "Skip recap" and "Skip credits" for you on streaming sites. For Firefox, Edge and Chrome.

[Version française](README.fr.md) · [Site with a working demo](https://glime32.github.io/earskip/)

![A demo player shows “Skip intro”, Earskip presses it, the video jumps to the end of the opening](docs/demo-en.webp)

There is nothing to set up. When the site shows its Skip button, Earskip presses it. If you go back to watch the opening, it lets it play.

- It never presses "Skip ad".
- It sends nothing: no account, no analytics, no server. [Privacy](PRIVACY.md)
- It asks for access to the listed sites only, not to every page you visit.
- Fewer than 300 lines of JavaScript, no dependency, nothing to build.

## Sites

| Site | Simulated player | Live site |
|---|---|---|
| Netflix | works, and on recorded pieces | not checked yet |
| Prime Video | works, and on recorded pages | not checked yet |
| Disney+ | works, and on recorded pieces | not checked yet |
| Crunchyroll | works | not checked yet |
| ADN | works | not checked yet |
| Canal+ | works | not checked yet |
| HBO Max | works | not checked yet |
| Apple TV | works | not checked yet |
| Paramount+ | works | not checked yet |
| Hulu | works | not checked yet |
| Peacock | works | not checked yet |
| Plex | works | not checked yet |

What was tried on each one, and what its terms say: [docs/players](docs/players/README.md). "Simulated player" is a test page that imitates the site's button, run in real Firefox and Edge, through [whole evenings](docs/players/simulation.md) for the five most detailed ones. Live sites need a subscription. If you have one, [tell us whether it works](CONTRIBUTING.md): it takes one episode.

Some streaming sites forbid tools like this one in their terms. Earskip only presses a button they already show, and it is up to you to use it there or not.

## Install

**Download:** [latest release](https://github.com/glime32/earskip/releases/latest), ready to use.

The stores will be linked here once the extension is published. Until then, [load it from the folder](CONTRIBUTING.md).

## How it works

Every 0.4 seconds, on the listed sites, Earskip looks for a visible button near a playing video. It knows the marks some sites put on their buttons, and what the buttons say in about 35 languages. It presses once per kind of button and per episode, then checks that the video moved. If the video did not move, it tries twice more, then stops.

## Next

Some players have no Skip button at all. We tried to recognise an opening by its music, on 29 episodes of five freely licensed series: 9 openings found out of 24, none before the fourth episode. That is not good enough, so it is not in Earskip. We will look at it again if we can find 8 out of 10 by the third episode.

## Thanks

[SkipIntro](https://addons.mozilla.org/firefox/addon/skipintro-adn-crunchyroll/), [Skippr](https://addons.mozilla.org/firefox/addon/skippr/) and [Intro Skipper](https://addons.mozilla.org/firefox/addon/introskipper/), open source too, helped us find how some sites name their buttons.

The code is under the MIT license. The pictures come from “Sol Levante” (2020) by Akira Saitoh, Production I.G, Netflix, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), re-edited: see [CREDITS](CREDITS.md). Not affiliated with any of the services above; their names belong to their owners.
