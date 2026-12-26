// One entry per site. `buttons` holds selectors that are more reliable than the text of the button, by kind.
// `shadow: true` when the player lives inside shadow roots. A new site also goes in manifest.json ("matches").
const SITES = [
  {
    name: 'Netflix',
    host: /(^|\.)netflix\.com$/,
    buttons: {
      intro: '[data-uia="player-skip-intro"]',
      recap: '[data-uia="player-skip-recap"], [data-uia="player-skip-preplay"]',
    },
  },
  {
    name: 'Prime Video',
    host: /(^|\.)(primevideo\.com|amazon\.(com|fr|co\.uk|de|es|it|co\.jp))$/,
    buttons: { intro: '[class*="atvwebplayersdk-skipelement-button"]' },
  },
  {
    name: 'Disney+',
    host: /(^|\.)disneyplus\.com$/,
    shadow: true,
    buttons: { intro: 'button.skip__button[aria-label]' },
  },
  {
    name: 'Crunchyroll',
    host: /(^|\.)crunchyroll\.com$/,
    buttons: { intro: '[data-testid="skipIntroText"], [data-testid="skip-intro-icon"]' },
  },
  {
    name: 'ADN',
    host: /(^|\.)animationdigitalnetwork\.com$/,
    buttons: { intro: '[data-testid="skip-intro-button"]', credits: '[data-testid="skip-ending-button"]' },
  },
  {
    name: 'Max',
    host: /(^|\.)(max|hbomax)\.com$/,
    buttons: { intro: '[data-testid="player-ux-skip-button"], [data-testid="player-skip-intro-button"]', recap: '[data-testid="player-skip-recap-button"]' },
  },
  {
    name: 'Apple TV',
    host: /^tv\.apple\.com$/,
    shadow: true,
    buttons: { intro: '[data-testid="skip-button"], [data-testid="skip-overlay-button-skip-button"]' },
  },
  {
    name: 'Paramount+',
    host: /(^|\.)paramountplus\.com$/,
    buttons: { intro: 'button.skip-button' },
  },
  {
    name: 'Hulu',
    host: /(^|\.)hulu\.com$/,
    buttons: { intro: '[data-automationid="player-skip-button"]' },
  },
  {
    name: 'Peacock',
    host: /(^|\.)peacocktv\.com$/,
    buttons: {},
  },
];
