import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const context = vm.createContext({});
vm.runInContext(readFileSync(new URL('../src/sites.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/find.js', import.meta.url), 'utf8') + ';this.api = { kindOf, SITES }', context);
const { kindOf, SITES } = context.api;
const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url)));

const labels = {
  intro: ['Skip Intro', 'SKIP INTRO', "Passer l'intro", 'Passer l’introduction', "Passer l'opening", "Passer le générique d'ouverture", 'Intro überspringen', 'Vorspann überspringen', 'Omitir intro', 'Saltar intro', 'Pular abertura', "Salta l'intro", 'Intro overslaan', 'Pomiń czołówkę', 'İntroyu Atla', 'AÇILIŞI ATLA', 'オープニングをスキップ', '오프닝 건너뛰기', '跳过片头', 'Skip opening credits', 'Skip Intro Skip Intro'],
  recap: ['Skip Recap', 'Passer le résumé', 'Passer le récap', 'Rückblick überspringen', 'Omitir resumen', 'Pular resumo', 'Salta riepilogo', 'あらすじをスキップ', 'Пропустить краткое содержание'],
  credits: ['Skip Credits', 'Passer le générique de fin', "Passer l'ending", 'Abspann überspringen', 'Omitir créditos', 'Skip Outro', 'Pomiń napisy'],
  theme: ['Passer le générique', 'Sauter le générique', 'Salta sigla', 'Jeneriği Atla'],
  skip: ['Skip', 'Passer', 'スキップ'],
  never: ['Skip Ad', 'Skip Ads', "Passer l'annonce", 'Passer la pub', 'Werbung überspringen', 'Saltar anuncio', 'Skip ad and intro', 'Пропустить рекламу', '広告をスキップ', 'Skip Trailer', 'Passer la bande-annonce', 'Skip Preview', '次回予告をスキップ', 'Auto-skip intro', 'Automatically skip intros', 'Next episode', 'Épisode suivant', 'Nächste Folge in 5', 'Skip forward 10 seconds', 'Skip to next episode', 'Pomiń zajawkę', 'Skip Beat! E1 - Opening act', 'Skip and Loafer: Intro'],
  unknown: ['Passer cette étape', 'Skip survey', 'Skip to content', 'Ignorer ce message'],
};
for (const [kind, list] of Object.entries(labels)) {
  test(kind, () => list.forEach((l) => assert.equal(kindOf(l), kind, l)));
}

// What the Plex web player writes, language by language
const plex = {
  intro: ['Slaan inleiding oor', 'Прескачане на интродукцията', 'Salteu la Introducció', 'Přeskočit úvod', 'Spring over intro', 'Überspringe Intro', 'Παράλειψη Προλόγου', 'Skip Intro', 'Omitir Opening', 'Saltar intro', 'Jäta intro vahele', 'Ohita intro', "Passer l'intro", 'דלג על הפתיח', 'Preskakanje uvoda', 'Intro átugrása', 'Sleppa inngangi', 'Salta Intro', 'イントロをスキップ', '인트로 건너뛰기', 'Praleisti intro', 'Intro overslaan', 'Hopp over intro', 'Pomiń wstęp', 'Pular Intro', 'Saltar introdução', 'Sari peste introducere', 'Пропустить интро', 'Preskočiť intro', 'Preskoči predstavitev', 'Hoppa över intro', 'ข้ามตอนต้น', 'Пропустити вступ', '略過介紹', '跳过片头'],
  credits: ['Slaan eindkrediete oor', 'Přeskočit titulky', 'Spring rulletekster over', 'Abspann überspringen', 'Παράλειψη των τίτλων τέλους', 'Skip Credits', 'Saltar créditos', 'Ohita lopputekstit', 'דלג על כותרות סיום', 'Preskoči odjavnu špicu', 'Stáblista Átugrása', 'Salta Crediti', 'クレジットをスキップ', '크레딧 건너뛰기', 'Praleisti subtitrus', 'Credits overslaan', 'Hopp over rulleteksten', 'Pomiń napisy końcowe', 'Pular créditos', 'Sari peste credite', 'Пропустить титры', 'Preskočiť titulky', 'Preskoči napise', 'Hoppa över eftertexter', 'Kredileri Atla', 'Пропустити титри', '跳過名單', '跳过片尾'],
};
for (const [kind, list] of Object.entries(plex)) {
  test(`${kind} in ${list.length} languages`, () => list.forEach((l) => assert.equal(kindOf(l), kind, l)));
}

test('not a skip button', () => {
  ['Avancer rapidement', 'Intro', 'Résumé', 'Resume', 'Play', 'Settings', 'Introduction to skiing', 'Skipper: the opening', 'Spring break: the opening', ''].forEach((l) => assert.equal(kindOf(l), null, l));
});
test('every address of the manifest has its site, and the other way round', () => {
  const hosts = manifest.content_scripts[0].matches.map((m) => m.split('/')[2].replace('*.', 'www.'));
  hosts.forEach((h) => assert.equal(SITES.filter((s) => s.host.test(h)).length, 1, h));
  SITES.forEach((s) => assert.ok(hosts.some((h) => s.host.test(h)), s.name));
});
test('same messages in every language', () => {
  const keys = (l) => Object.keys(JSON.parse(readFileSync(new URL(`../_locales/${l}/messages.json`, import.meta.url)))).sort();
  assert.deepEqual(keys('fr'), keys('en'));
});
test('Chrome refuses a summary longer than 132 characters', () => {
  for (const l of ['en', 'fr']) {
    const { description } = JSON.parse(readFileSync(new URL(`../_locales/${l}/messages.json`, import.meta.url)));
    assert.ok(description.message.length <= 132, `${l}: ${description.message.length}`);
  }
});
