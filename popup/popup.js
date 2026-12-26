const manifest = chrome.runtime.getManifest();
const form = document.querySelector('form');
const group = document.querySelector('fieldset');

document.documentElement.lang = chrome.i18n.getUILanguage();
document.querySelector('h1').textContent = manifest.name;
for (const el of document.querySelectorAll('[data-text]')) el.textContent = chrome.i18n.getMessage(el.dataset.text);
document.querySelector('#sites').textContent = SITES.map((s) => s.name).join(', ');
document.querySelector('#report').href = `${manifest.homepage_url}/issues/new?template=missed-button.yml`;

const names = [...form.querySelectorAll('input')].map((i) => i.name);
chrome.storage.local.get(Object.fromEntries(names.map((n) => [n, true]))).then((saved) => {
  for (const n of names) form.elements[n].checked = saved[n];
  group.disabled = !saved.on;
});
form.addEventListener('change', ({ target }) => {
  chrome.storage.local.set({ [target.name]: target.checked });
  group.disabled = !form.elements.on.checked;
});
