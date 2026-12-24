'use strict';
const el = id => document.getElementById(id);
const dialog = document.querySelector('dialog');
const initial = el('note').textContent;
function display(state, note, result) {
  document.body.classList.toggle('hold', state === 'Hold');
  el('state').textContent = state;
  el('note').textContent = note;
  el('count').textContent = result?.records ?? '—';
  el('size').textContent = result?.size?.toLocaleString('en-US') ?? '—';
}
el('run').onclick = async () => {
  el('run').disabled = el('reset').disabled = true;
  display('Checking', 'Reading the local public inputs.');
  try {
    const response = await fetch('/result', {headers:{'X-Rehearsal':'1'}, cache:'no-store'});
    if (!response.ok) throw Error();
    const result = await response.json();
    if (result.ok) display('Passed', 'Matches the rehearsal pin. Human checks are still required.', result);
    else display('Hold', 'Check the following issue — ' + result.issue + '. Correct the public input and run again.');
  } catch {
    display('Hold', 'Local checker unavailable. Restart the operator command and open its new address.');
  } finally {
    el('run').disabled = el('reset').disabled = false;
    el('run').focus();
  }
};
el('reset').onclick = () => dialog.showModal();
el('keep').onclick = () => dialog.close();
el('clear').onclick = () => {
  dialog.close();
  display('Ready', initial);
  el('reset').disabled = true;
  el('run').focus();
};
