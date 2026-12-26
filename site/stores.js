// Where to install Earskip. Leave the address empty until the store has accepted it: the page then says "soon".
const STORES = {
  Firefox: '', // https://addons.mozilla.org/firefox/addon/earskip/
  Edge: '',
  Chrome: '',
};

for (const list of document.querySelectorAll('.get')) {
  for (const [name, address] of Object.entries(STORES)) {
    const el = document.createElement(address ? 'a' : 'span');
    if (address) el.href = address;
    el.textContent = list.dataset[address ? 'add' : 'soon'].replace('*', name);
    const item = document.createElement('li');
    item.append(el);
    list.append(item);
  }
}
