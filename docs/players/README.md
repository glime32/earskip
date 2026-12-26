# The players

One page per player: its button, what its terms say, and what has been tried.

| Player | Tried | Terms about automated tools |
|---|---|---|
| [Netflix](netflix.md) | simulated evenings, replayed pieces | forbidden, broadly |
| [Prime Video](prime-video.md) | simulated evenings, replayed pages | nothing found |
| [Disney+](disney-plus.md) | simulated evenings, replayed piece | forbidden |
| [Crunchyroll](crunchyroll.md) | simulated evenings | forbidden |
| [ADN](adn.md) | simulated evenings | nothing found |
| [Canal+](canal-plus.md) | simulated button | not read |
| [HBO Max](hbo-max.md) | simulated button | forbidden, in an old version |
| [Apple TV](apple-tv.md) | simulated button | copying and measuring only |
| [Paramount+](paramount-plus.md) | simulated button | altering the player is forbidden |
| [Hulu](hulu.md) | simulated button | forbidden |
| [Peacock](peacock.md) | simulated button | not read |
| [Plex](plex.md) | simulated button | allowed, at your own risk |

**No player has been seen working on the real site yet.** "Simulated" is a page we wrote after what others observed, "replayed" is a page saved from the real player: [how, and what it proves](simulation.md).

Some streaming sites forbid tools like this one in their terms. Earskip only presses a button they already show, and it is up to you to use it there or not.

## Check a real one, in two minutes

`tools/trial.sh` makes a copy of the extension with a small panel. Load the folder it prints ([how](../../CONTRIBUTING.md)), open an episode, and go to the opening. The panel ends up saying YES or NO. It keeps nothing and sends nothing. If it says NO, its link copies what the buttons say, for the bug report.

## When a site changes

1. The text still says "Skip intro", in any of about 35 languages: nothing to do. The tests check this with all marks removed.
2. The text is new: add it in `src/find.js` and in `test/labels.test.mjs`.
3. The button has no text any more: add its mark in `src/sites.js`, and a copy of the button in `test/browsers.mjs`.

## Known limit

Some sites play an ad in place of the episode, in the same player. Earskip then forgets what it did in that episode: go back to the opening after the ad, and it is skipped again.

## Not in the list

- **YouTube** has no "Skip intro" button. A chapter called "Intro" would be a guess.
- **Jellyfin** already does it: Settings, Playback, Media Segment Actions, then "Skip". Every server also has its own address, so Earskip would have to ask for access to it.
- **JioHotstar**: a real page, saved and replayed, works with the text alone. It can be added when somebody there wants to check it.
- **Tubi** is not available in Europe. **TF1+, M6+ and france.tv**: we found no trace of a skip button on the web.
