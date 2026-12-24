'use strict';
const byId = id => document.getElementById(id);
const form = document.querySelector('form');
const dialog = document.querySelector('dialog');
const result = byId('result');
document.querySelector('.actions').hidden = byId('check').hidden = false;
byId('print').onclick = () => window.print();
byId('clear').onclick = () => dialog.showModal();
byId('keep').onclick = () => dialog.close();
byId('erase').onclick = () => {
  clearSheet();
  dialog.close();
  byId('request_id').focus();
  result.textContent = 'Entries cleared.';
};

function clearErrors() {
  form.querySelectorAll('.error').forEach(node => node.remove());
  for (const field of form.querySelectorAll('[aria-invalid]')) {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-errormessage');
  }
  result.textContent = '';
}
function clearSheet() {
  form.reset();
  clearErrors();
}
window.addEventListener('pagehide', clearSheet);
window.addEventListener('pageshow', clearSheet);
form.oninput = clearErrors;
form.onsubmit = event => event.preventDefault();
byId('check').onclick = () => {
  clearErrors();
  function issue(field, message) {
    const note = document.createElement('div');
    note.className = 'error';
    note.id = field.id + '-error';
    note.textContent = message;
    field.after(note);
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-errormessage', note.id);
  }
  for (const field of form.querySelectorAll('[name*="_utc"]')) {
    const value = field.value;
    if (!value) continue;
    const date = new Date(value);
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{3})?Z$/.test(value) ||
        !Number.isFinite(+date) || date.toISOString() !== (value.includes('.') ? value : value.replace('Z', '.000Z'))) {
      issue(field, 'Enter a valid UTC date and time ending in Z.');
    }
  }
  const start = byId('utf8_start_byte_inclusive');
  const end = byId('utf8_end_byte_exclusive');
  if (start.value || end.value || byId('exact_quote').value) {
    for (const field of [start, end]) {
      if (!/^\d+$/.test(field.value) || !Number.isSafeInteger(Number(field.value))) {
        issue(field, 'Enter a nonnegative safe integer.');
      }
    }
    if (!start.hasAttribute('aria-invalid') && !end.hasAttribute('aria-invalid') && +end.value <= +start.value) {
      issue(end, 'End must be greater than start.');
    }
  }
  const first = form.querySelector('[aria-invalid]');
  if (first) {
    first.focus();
    result.textContent = 'Check the marked fields.';
  } else {
    result.textContent = 'No format errors in supplied times or offsets. Completeness and evidence were not checked.';
  }
};
