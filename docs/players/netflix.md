# Netflix

| | |
|---|---|
| Address | `www.netflix.com` |
| Marks | `data-uia="player-skip-intro"`, `data-uia="player-skip-recap"` |
| Seen by | Netflix Auto Skipper 1.0.1, Better Netflix 1.12.2, Intro Skipper 4.1.0 and Theater Mode Everywhere, all of 2026 |
| Tried | Simulated, whole evenings, in Firefox 162 and Edge 159 ([how](simulation.md)). Replayed on two recorded pieces of the real player, to which we added the button. Never seen on the real site: it needs an account. |

## What its terms say

[Terms of use](https://help.netflix.com/legal/termsofuse), last updated April 10, 2026, read on December 26, 2026. Section 1.8, you agree not to:

> (iii) circumvent, remove, alter, deactivate, degrade, block, obscure or thwart any of the content protections or other elements of the Netflix service, including the graphical user interface […]; (iv) use any robot, spider, scraper or other automated means to access the Netflix service; […] (vi) insert any code or product or manipulate the content of the Netflix service in any way

Read to the letter, this covers any extension that acts on the page, this one included.

## Good to know

- The skip button leaves the page when the mouse rests, and comes back with the controls.
- Another mark, `player-skip-preplay`, is left out: nobody we read says what it skips.
- At the end of an episode Netflix offers the next one rather than "skip credits". Earskip does not press it.
