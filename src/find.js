// Letters only, without accents: "Überspringen", "Pomiń" and "l’İntro" are found whatever the site writes.
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').normalize('NFC')
  .replace(/ı/g, 'i').replace(/[^\p{L}\p{M}\d]+/gu, ' ');

// Write the words as they are on screen, between commas. "intro*" also finds "introduction", "spring…over" allows words in between.
// Alphabets that put spaces between words match whole words, the others match anywhere.
function words(list) {
  const spaced = /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u;
  return new RegExp(list.trim().split(/\s*,\s*/).map((w) => {
    const body = w.split('…').map((part) => part.split('*').map(plain).join('[^ ]*')).join(' .*');
    return spaced.test(w) ? `(?<= )${body}(?= )` : body;
  }).join('|'));
}

const SKIP = words(`skip, passer, sauter, ignorer, überspring*, omitir, saltar, salta, salteu, omet, pular, ignorar, overslaan, slaan…oor,
  pomiń, hoppa över, hopp over, spring over, spring…over, ohita, atla, přeskoč*, preskoč*, preskak*, átugr*, kihagy*, sari, omite, praleisti,
  jäta…vahele, sleppa, bỏ qua, lewati, langkau, παράλειψη, παράβλεψη, пропус*, прескач*,
  スキップ, 飛ばす, 건너뛰기, 跳过, 跳過, 略過, ข้าม, تخط, דלג, דילוג, छोड़ें, स्किप`);

// Never pressed, even next to "skip intro": ads, trailers, previews, and the switches that turn a site's own skipping on
const NEVER = words(`ad, ads, advert*, commercial*, comercial*, sponsor*, pub, pubs, publicit*, annonce*, annonse*, werbung, anzeige*, anunci*,
  pubblicit*, reclam*, reklam*, mainos*, hirdet*, διαφήμιση*, реклам*, quảng cáo, iklan, 広告, 광고, 广告, 廣告, إعلان, اعلان, פרסומ, โฆษณา, विज्ञापन,
  trailer*, teaser*, promo*, preview*, prévisualisation, aperçu, vorschau, adelanto, anteprima, prévia, zapowiedź, zajawk*, tanıtım*, 予告, 예고, 预告, 預告,
  auto*, 自动, 自動, 자동, skip beat, skip and loafer, skip to loafer`); // the last three are series

// Other buttons that share a mark with "skip" on some sites
const OTHER = words(`next, suivant*, nächst*, siguiente, próxim*, prossim*, volgende, neste, nästa, sonraki, następn*, следующ*, 次, 다음, 下一,
  forward, backward, rewind, second*, sekund*, segund*, secondi, 秒, 초`);

// In this order: "Skip opening credits" is an intro, "Générique de fin" is not.
const KINDS = [
  ['recap', words(`recap*, le résumé, passer résumé, resumen, resumo, rückblick, zusammenfassung, riepilogo, riassunto, samenvatting, terugblik, streszczenie,
    podsumowanie, sammanfattning, sammendrag*, opsummering, kertaus, rekap*, összefoglaló*, rezumat*, özet*, ringkasan, tóm tắt, tóm lại, sažetak, povzetek,
    santrauk*, περίληψη*, σύνοψη*, резюме, пересказ*, краткое содержание, в предыдущих, підсумок, короткий зміст,
    あらすじ, これまで, 줄거리, 요약, 前情, 回顾, 回顧, ملخص, סיכום, תקציר, สรุป, रीकैप, सारांश`)],
  ['intro', words(`opening credits, crédits d'ouverture, générique d'ouverture, générique de début, générique d'intro*, créditos iniciales, créditos de apertura`)],
  ['credits', words(`credit*, générique de fin, générique final, ending, outro, endroll, abspann, titoli di coda, sigla finale, aftiteling, eindkrediet*,
    napisy, eftertext*, rulletekst*, lopputekst*, titulky, odjavn*, napise, stáblist*, végefőcím*, genericul de final, kapanış*, subtitrus, titrai, kredi*,
    τέλους, титр*, エンディング, クレジット, エンドロール, 엔딩, 크레딧, 片尾, 名單, نهاية, סיום, קרדיט, เครดิต, क्रेडिट, đoạn kết, phần kết`)],
  ['intro', words(`intro*, opening, vorspann, cabecera, apertura, abertura, czołówk*, wstęp*, inledning*, forspann, åpning*, åbning*, alku*, úvod*, uvod*, znělk*,
    bevezet*, főcím*, giriş*, açılış*, inleiding, inngangi, predstavitev, įžang*, εισαγωγή*, προλόγου, заставк*, вступ*, интро*, інтро*, въведение*,
    giới thiệu, mở đầu, pembuka*, pengenalan, pengantar, オープニング, イントロ, 오프닝, 인트로, 片头, 片頭, 介紹, مقدم, פתיח, הקדמה,
    อินโทร, บทนำ, ตอนต้น, इंट्रो, परिचय`)],
  // The same word for the opening and for the end credits: the position in the episode decides.
  ['theme', words('générique, sigla, jeneri*, genericul, špic*')],
];

function labelOf(el) {
  return `${el.getAttribute('aria-label') || ''} ${el.textContent || ''}`.replace(/\s+/g, ' ').trim();
}

// What a label says besides "skip" and the names of the parts: "Skip the intro" -> ['the']
const KNOWN = new RegExp([SKIP, ...KINDS.map(([, list]) => list)].map((list) => list.source).join('|'), 'g');
const rest = (label) => ` ${plain(label)} `.replace(KNOWN, '').split(' ').filter((w) => /\p{L}/u.test(w));

// "Skip intro" -> 'intro', "Passer le générique" -> 'theme', "Skip" -> 'skip', "Skip this step" -> 'unknown', "Skip ad" -> 'never', "Settings" -> null
function kindOf(label) {
  const s = ` ${plain(label)} `;
  if (NEVER.test(s)) return 'never';
  const skip = SKIP.test(s);
  const kind = skip && KINDS.find(([, list]) => list.test(s));
  if (kind) return kind[0];
  if (OTHER.test(s)) return 'never';
  if (!skip) return null;
  return rest(label).some((w) => w.length > 1) ? 'unknown' : 'skip';
}

// The page, and the shadow roots inside it: Disney+ puts its button in there.
function rootsOf(root) {
  const roots = [root];
  for (const el of root.querySelectorAll('*')) if (el.shadowRoot) roots.push(...rootsOf(el.shadowRoot));
  return roots;
}

const all = (roots, selector) => roots.flatMap((root) => [...root.querySelectorAll(selector)]);

// A menu entry or a switch can say "skip intro" too, but it is a setting.
const SETTING = '[role]:not([role="button"]), [aria-checked], [aria-pressed], [aria-haspopup], [aria-hidden="true"], [aria-disabled="true"], :disabled';
const ready = (el) => !el.matches(SETTING) && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getClientRects().length > 0;

// An episode in a list has a title of its own, and more to say than "skip the intro".
function card(button, label) {
  const words = rest(label);
  return words.length > 3 || words.filter((w) => w.length > 3).length > 1
    || !!button.closest('li, article, [role="listitem"], [role="menu"], [role="listbox"]') || !!button.querySelector('h1, h2, h3, h4, h5, h6');
}

// Crunchyroll leaves its button in the page with its last text, and shows it again with the controls. That old text offers nothing:
// it must have appeared in this episode, less than 30 seconds ago, and the video must not have jumped since.
const written = new WeakMap();
function fresh(video, button, said) {
  const { currentSrc: src, currentTime: at } = video;
  const text = written.get(button);
  if (text?.said !== said) return !!written.set(button, { said, src, last: at, until: at + 30 });
  if (text.src !== src || Math.abs(at - text.last) > 3) text.until = 0;
  text.last = at;
  return at < text.until;
}

// Players draw the button over the picture, or on the black bars around it.
function over(video, el) {
  const v = video.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  const x = (b.left + b.right) / 2;
  const y = (b.top + b.bottom) / 2;
  return x > v.left - v.width / 5 && x < v.right + v.width / 5 && y > v.top - v.height / 5 && y < v.bottom + v.height / 5;
}

// The skip button on screen, or null: { button, kind }
function findSkip(site, roots, video) {
  const late = video.currentTime > video.duration / 2;
  const guess = late ? 'credits' : 'intro';
  // Credits in the first half, or an opening in the second, are a leftover or a trap.
  const inTime = (kind) => kind && (kind === 'credits') === late;
  for (const [mark, selector] of Object.entries(site.buttons)) {
    for (const el of all(roots, selector)) {
      const button = el.closest('button, [role="button"]') || el;
      const said = kindOf(labelOf(button));
      const kind = {
        intro: 'intro', recap: 'recap', credits: 'credits', never: null,
        theme: mark === 'any' ? guess : mark, skip: mark === 'any' ? guess : mark,
        unknown: mark === 'any' ? null : mark, null: mark !== 'any' ? mark : late ? null : 'intro',
      }[said];
      if ((site.lingers && !fresh(video, button, said)) || !inTime(kind) || !button.click || !ready(button)) continue;
      return { button, kind };
    }
  }
  for (const button of all(roots, 'button, [role="button"]')) {
    const label = labelOf(button);
    if (!label || label.length > 80) continue;
    const said = kindOf(label);
    if (['never', 'unknown', 'skip', null].includes(said)) continue;
    const kind = said === 'theme' ? guess : said;
    if ((site.lingers && !fresh(video, button, said)) || !inTime(kind) || card(button, label) || !ready(button) || !over(video, button)) continue;
    return { button, kind };
  }
  return null;
}

function playingVideo(roots) {
  const size = (v) => v.clientWidth * v.clientHeight;
  return all(roots, 'video').filter((v) => !v.paused && v.currentTime > 0).sort((a, b) => size(b) - size(a))[0];
}
