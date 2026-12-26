# Crunchyroll

| | |
|---|---|
| Address | `www.crunchyroll.com`, and `static.crunchyroll.com` for the older player, in a frame |
| Marks | `data-testid="skip-intro-icon"` on the picture inside the button. The same picture is used for the intro, the recap, the credits and the preview: `aria-label` tells them apart. Older player: `data-testid="skipIntroText"`. |
| Seen by | Crunchyroll Auto Skip 2.3.0 (May 2026) and Skippr 0.6.0 (October 2026) |
| Tried | On a copy of the button, in Firefox 162 and Edge 159. Not on the real site: it needs an account. |

## What its terms say

[Terms of service](https://www.crunchyroll.com/tos/), as summed up by a search engine on December 26, 2026; we did not open the page with a tool. They forbid robots, scrapers, mods and similar automated tools that access, copy, monitor or interfere with the service.

## Good to know

- The player changed in March 2026, a few accounts at a time.
- "Skip preview" is left alone: a preview is not an intro, a recap or credits.
- Earskip does not read the skip times Crunchyroll sends to its player. It waits for the button.
