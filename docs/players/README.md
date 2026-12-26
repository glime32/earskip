# The players

One page per player: its button, what its terms say, and what has been tried.

| Player | Tried on | Terms about automated tools |
|---|---|---|
| [Netflix](netflix.md) | a copy | forbidden, broadly |
| [Prime Video](prime-video.md) | real pages, saved and replayed | nothing found |
| [Disney+](disney-plus.md) | a copy | forbidden |
| [Crunchyroll](crunchyroll.md) | a copy | forbidden |
| [ADN](adn.md) | a copy | nothing found |
| [Canal+](canal-plus.md) | a copy | not read |
| [HBO Max](hbo-max.md) | a copy | forbidden, in an old version |
| [Apple TV](apple-tv.md) | a copy | copying and measuring only |
| [Paramount+](paramount-plus.md) | a copy | altering the player is forbidden |
| [Hulu](hulu.md) | a copy | forbidden |
| [Peacock](peacock.md) | a copy | not read |
| [Plex](plex.md) | a copy | allowed, at your own risk |

"A copy" is a page we wrote, with the button as other extensions and their bug reports show it. It proves that Earskip finds and presses that button. It does not prove that the site still has it.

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
