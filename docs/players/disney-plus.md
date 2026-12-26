# Disney+

| | |
|---|---|
| Address | `www.disneyplus.com` |
| Marks | `skip__button` with an `aria-label`, on the older player. The current one puts the button inside two shadow roots (`skip-overlay`, then `skip-button`): the text decides. |
| Seen by | Skippr 0.6.0 (October 2026) for the shadow roots, Intro Skipper 4.1.0 for the older player |
| Tried | On a copy of the button, in Firefox 162 and Edge 159. Not on the real site: it needs an account. |

## What its terms say

[Subscriber agreement](https://www.disneyplus.com/welcome/subscriber-agreement) of Disney+, ESPN and Hulu, updated October 17, 2025, read on December 26, 2026. Section 3(c) forbids to:

> ii. modify the Services […] viii. access, monitor, copy, or extract the Services using a robot, spider, script or other automated means

## Good to know

- The button without `aria-label` is "next episode": it is left alone.
