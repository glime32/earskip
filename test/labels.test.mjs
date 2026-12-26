import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const context = vm.createContext({});
vm.runInContext(readFileSync(new URL('../src/sites.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/find.js', import.meta.url), 'utf8') + ';this.api = { kindOf, SITES }', context);
const { kindOf, SITES } = context.api;
const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url)));

const labels = {
  intro: ['Skip Intro', 'SKIP INTRO', "Passer l'intro", "Passer l'introduction", 'Passer le générique', "Passer l'opening", 'Intro überspringen', 'Vorspann überspringen', 'Omitir intro', 'Saltar intro', 'Pular abertura', "Salta l'intro", 'Intro overslaan', 'Pomiń czołówkę', 'オープニングをスキップ', '오프닝 건너뛰기', '跳过片头'],
  recap: ['Skip Recap', 'Passer le résumé', 'Rückblick überspringen', 'Omitir resumen', 'Pular resumo', 'Salta riepilogo', 'あらすじをスキップ'],
  credits: ['Skip Credits', 'Passer le générique de fin', "Passer l'ending", 'Abspann überspringen', 'Omitir créditos', 'Skip Outro'],
  ad: ['Skip Ad', 'Skip Ads', "Passer l'annonce", 'Passer la pub', 'Werbung überspringen', 'Saltar anuncio', 'Skip ad and intro'],
};
for (const [kind, list] of Object.entries(labels)) {
  test(kind, () => list.forEach((l) => assert.equal(kindOf(l), kind, l)));
}
test('not a skip button', () => {
  ['Next episode', 'Épisode suivant', 'Skip forward 10 seconds', 'Avancer de 10 secondes', 'Intro', 'Résumé', 'Play', 'Settings', 'Introduction to skiing', ''].forEach((l) => assert.equal(kindOf(l), null, l));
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
