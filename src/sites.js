// One entry per site. The text of the button is enough to press it; `buttons` holds the marks that help when the text is not known, by kind.
// `any` is a mark that says "skip" without saying what: the text decides, then the position in the episode.
// Only marks used for skipping go here, never one that an ad or a trailer shares. A new site also goes in manifest.json and in docs/players.
const SITES = [
  {
    name: 'Netflix',
    host: /(^|\.)netflix\.com$/,
    buttons: { intro: '[data-uia="player-skip-intro"]', recap: '[data-uia="player-skip-recap"]' },
  },
  {
    name: 'Prime Video',
    host: /(^|\.)(primevideo\.com|amazon\.(com|fr|co\.uk|de|es|it|co\.jp))$/,
    buttons: { any: '[class*="atvwebplayersdk-skipelement-button"]' },
  },
  {
    name: 'Disney+',
    host: /(^|\.)disneyplus\.com$/,
    buttons: { any: 'button.skip__button[aria-label]' },
  },
  {
    name: 'Crunchyroll',
    host: /(^|\.)crunchyroll\.com$/,
    buttons: { any: '[data-testid="skip-intro-icon"], [data-testid="skipIntroText"]' },
    lingers: true, // the button stays in the page when its time is over
  },
  {
    name: 'ADN',
    host: /(^|\.)animationdigitalnetwork\.com$/,
    buttons: { intro: '[data-testid="skip-intro-button"]', credits: '[data-testid="skip-ending-button"]' },
  },
  {
    name: 'Canal+',
    host: /(^|\.)canalplus\.com$/,
    buttons: {},
  },
  {
    name: 'HBO Max',
    host: /(^|\.)hbomax\.com$/,
    buttons: { any: '[data-testid="player-ux-skip-button"]', intro: '[data-testid="player-skip-intro-button"]', recap: '[data-testid="player-skip-recap-button"]' },
  },
  {
    name: 'Apple TV',
    host: /^tv\.apple\.com$/,
    buttons: { recap: '[data-testid="video-summary-overlay-skip-button"]' },
  },
  {
    name: 'Paramount+',
    host: /(^|\.)paramountplus\.com$/,
    buttons: {},
  },
  {
    name: 'Hulu',
    host: /(^|\.)hulu\.com$/,
    buttons: { any: '[data-automationid="player-skip-button"]' },
  },
  {
    name: 'Peacock',
    host: /(^|\.)peacocktv\.com$/,
    buttons: {},
  },
  {
    name: 'Plex',
    host: /^app\.plex\.tv$/,
    buttons: {},
  },
];
