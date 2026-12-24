'use strict';
const find = selector => document.querySelector(selector);
const rows = find('#rows');
const blank = rows.firstElementChild.cloneNode(true);
const form = find('form');
const announce = message => {
  find('#empty').hidden = rows.childElementCount !== 0;
  find('[role=status]').textContent = message;
};
function clearSheet() {
  form.reset();
  rows.replaceChildren(blank.cloneNode(true));
  document.querySelectorAll('.paper').forEach(span => span.textContent = '');
  announce('');
}
window.addEventListener('pagehide', clearSheet);
window.addEventListener('pageshow', clearSheet);
form.addEventListener('submit', event => event.preventDefault());
find('#reset').onclick = () => {
  if (!confirm('Clear all entries and return to one blank event?')) return;
  clearSheet();
  find('input').focus();
  announce('Worksheet reset.');
};
find('#add').onclick = () => {
  const row = blank.cloneNode(true);
  const title = 'Event ' + (rows.childElementCount + 1);
  row.querySelector('legend').textContent = title;
  rows.append(row);
  row.querySelector('input').focus();
  announce(title + ' added.');
};
rows.onclick = event => {
  if (!event.target.matches('.remove')) return;
  const row = event.target.closest('fieldset');
  if (!confirm('Remove ' + row.querySelector('legend').textContent + ' and its entries?')) return;
  const next = row.nextElementSibling;
  row.remove();
  rows.querySelectorAll('legend').forEach((legend, i) => legend.textContent = 'Event ' + (i + 1));
  (next?.querySelector('input') || find('#add')).focus();
  announce('Event removed.');
};
find('#print').onclick = () => window.print();
window.addEventListener('beforeprint', () => {
  for (const control of form.querySelectorAll('input,textarea')) {
    control.nextElementSibling.textContent = control.value;
  }
  form.classList.add('printing');
});
window.addEventListener('afterprint', () => {
  form.classList.remove('printing');
  document.querySelectorAll('.paper').forEach(span => span.textContent = '');
});
