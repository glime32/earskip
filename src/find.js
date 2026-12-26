const SKIP = /\b(skip|passer|sauter|ignorer|überspringen|omitir|saltar|salta|pular|ignorar|overslaan|pomiń|hoppa över|atla)\b|スキップ|건너뛰기|跳过|跳過/i;
const AD = /\b(ads?|pubs?|publicités?|annonces?|werbung|anzeigen?|anuncios?|anúncios?|pubblicità|reclame|reklam[ay]?)\b|広告|광고|广告|廣告/i;
const KINDS = [
  ['recap', /recap|résumé|récap|resumen|rückblick|riepilogo|riassunto|resumo|samenvatting|streszczenie|あらすじ|줄거리|前情/i],
  ['credits', /credits|crédits|générique de fin|\bending\b|outro|abspann|créditos|titoli di coda|aftiteling|napisy|エンディング|크레딧|片尾/i],
  ['intro', /intro|opening|générique|vorspann|cabecera|\bsigla\b|abertura|czołówk|オープニング|イントロ|오프닝|片头|片頭/i],
];

// \b ignores accented letters, so "Überspringen" and "pomiń" are tested with spaces around.
const padded = (s) => ` ${s.toLowerCase()} `;

function labelOf(el) {
  return `${el.getAttribute('aria-label') || ''} ${el.textContent || ''}`.replace(/\s+/g, ' ').trim();
}

// "Skip intro" -> 'intro', "Skip ad" -> 'ad', "Settings" -> null
function kindOf(label) {
  const s = padded(label);
  if (AD.test(s)) return 'ad';
  if (!SKIP.test(s) && !/ (überspringen|pomiń) /.test(s)) return null;
  const kind = KINDS.find(([, words]) => words.test(s));
  return kind ? kind[0] : null;
}

function all(root, selector, shadow) {
  const found = [...root.querySelectorAll(selector)];
  if (shadow) {
    for (const el of root.querySelectorAll('*')) if (el.shadowRoot) found.push(...all(el.shadowRoot, selector, true));
  }
  return found;
}

const visible = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getClientRects().length > 0;

// The skip button on screen, or null: { button, kind }
function findSkip(site, root) {
  for (const [kind, selector] of Object.entries(site.buttons)) {
    for (const el of all(root, selector, site.shadow)) {
      const button = el.closest('button, [role="button"]') || el;
      const said = kindOf(labelOf(button));
      if (said !== 'ad' && visible(button)) return { button, kind: said || kind };
    }
  }
  for (const button of all(root, 'button, [role="button"]', site.shadow)) {
    const label = labelOf(button);
    if (!label || label.length > 80) continue;
    const kind = kindOf(label);
    if (kind && kind !== 'ad' && visible(button)) return { button, kind };
  }
  return null;
}

function playingVideo(site, root) {
  const size = (v) => v.clientWidth * v.clientHeight;
  return all(root, 'video', site.shadow).filter((v) => !v.paused && v.currentTime > 0).sort((a, b) => size(b) - size(a))[0];
}
