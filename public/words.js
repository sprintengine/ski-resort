// Puts the texts that stand on the page from the beginning into index.html, before anything else runs. `data-text` says which one of text.js
// belongs there, and a field that can be typed in shows it for as long as it is empty.
import * as TEXT from './text.js'

for (const o of document.querySelectorAll('[data-text]')) {
  const [part, name] = o.dataset.text.split('.'),
    text = TEXT[part][name]
  if (o.matches('input')) Object.assign(o, { placeholder: text, ariaLabel: text })
  else o.textContent = text
}
