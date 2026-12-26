# Disney+

| | |
|---|---|
| Address | `www.disneyplus.com` |
| Marks | `skip__button` with an `aria-label`, on the older player. The current one puts the button inside two shadow roots (`skip-overlay`, then `skip-button`): the text decides. |
| Seen by | Skippr 0.6.0 (October 2026), Theater Mode Everywhere (November 2026) and AutoSkip for Netflix & Disney+ (checked by its author on the live player in December 2026) for the shadow roots, Intro Skipper 4.1.0 for the older player |
| Tried | Simulated, whole evenings, in Firefox 162 and Edge 159 ([how](simulation.md)). Replayed on one recorded piece of the real player, to which we added the button. Never seen on the real site: it needs an account. |

## What its terms say

[Subscriber agreement](https://www.disneyplus.com/welcome/subscriber-agreement) of Disney+, ESPN and Hulu, updated October 17, 2025, read on December 26, 2026. Section 3(c) forbids to:

> ii. modify the Services […] viii. access, monitor, copy, or extract the Services using a robot, spider, script or other automated means

## Good to know

- The button without `aria-label` is "next episode": it is left alone.
