# Simulated, replayed, seen

Three words, used the same way everywhere:

- **Simulated**: a page we wrote plays the part of the site. It proves how Earskip behaves, not that the site still works like that.
- **Replayed**: a page or a piece of page that somebody saved from the real player, opened offline with Earskip in the browser.
- **Seen on the real site**: somebody watched it work there. Today, **no player has been seen on the real site**.

## Whole evenings

`node test/sessions.mjs firefox` (or `edge`) plays whole evenings on five simulated players: Netflix, Prime Video, Disney+, Crunchyroll and ADN. A real film plays, and the page counts every press Earskip makes.

- Three episodes without loading the page again: recap, opening, credits, next episode.
- Going back to watch the opening, pausing on it, starting in the middle, full screen, pressing the button yourself at the same time.
- A slow network, the language changing on the way, two tabs.
- The day the site renames everything, or moves its player into a frame.
- Ads in a video of their own or in place of the episode, trailers, the preview of the next episode, "Skip" on a profile page or a survey, the site's own "auto-skip" switches, and lists with episodes of "Skip Beat!".
- Somebody who touches everything, at random. `SEED=7` changes what they do, and the same number repeats the same evening.

A press on anything but the live skip button is a wrong press. The goal is zero.

## Where the behaviour comes from

Simulated after notes published in October and November 2026 by [Theater Mode Everywhere](https://github.com/TomaszJanusz/Theater-Mode-Everywhere), by Tomasz Janusz (MIT), and in December 2026 by [AutoSkip for Netflix & Disney+](https://github.com/BBQWarrior/streaming-autoskip) (MIT). We used what they describe and the names of the buttons, not their code.

| Player | Observed by them | Guessed by us |
|---|---|---|
| Netflix | the skip button leaves the page when the mouse rests; "watch credits" and "next episode" come together at the end, and the next episode starts after about five seconds; Polish texts | how long the button stays, and the texts in other languages |
| Prime Video | two players, one with random class names; "Next episode in 5" at the end (from saved pages) | which episode gets which player |
| Disney+ | one button for the three kinds, inside two shadow roots, taken away when its time is over; a hidden first video | the moments |
| Crunchyroll | the button never leaves the page: it fades with the controls, keeps its last text, and ignores a press while faded; Polish texts | what a late press does: here, it goes back to the end of the opening |
| ADN | the names of the two buttons (from Skippr) | the rest |

## What it changed

The first run found 17 wrong presses in 91 evenings, on titles such as "Skip Beat!" and on old text left by Crunchyroll. So Earskip now leaves alone:

- a label that says more than "skip" and the name of the part, a button inside a list, a button with a title in it;
- credits in the first half of an episode, and an opening in the second half;
- on Crunchyroll, a text that has been there for more than 30 seconds, or since before the video jumped or changed;
- a button that the person has just pressed, and any button while the video is jumping.

On December 26, 2026, after these changes: 184 evenings in Firefox 162 and Edge 159, 194 right presses, none wrong. None missed, or one per browser on a busy computer, on Crunchyroll when somebody jumps around. The film was "Sol Levante" in Edge, a test pattern in Firefox.

The rule for Crunchyroll has a price: leave an episode before its credits, and Earskip may miss the next opening there. Missing a button is better than going back in time.

## Replayed pages

These pages belong to the sites, so they are not in this repository. Replayed offline in Firefox and Edge on December 26, 2026:

- Three pages of Prime Video and two of JioHotstar, saved by users of another extension (JioHotstar is not in the list: its pages were served under the address of Prime Video): the right button was pressed four times out of four, and the page that offers only the next episode was left alone.
- Two pieces of the Netflix player and one of Disney+, recorded in November 2026 by Theater Mode Everywhere, without a skip button. Earskip pressed none of the controls. We then added the button where they describe it, and it was pressed.

No official site shows an episode with a skip button without an account, as far as we know, and the terms of several of them refuse automated visits. So we did not try.
