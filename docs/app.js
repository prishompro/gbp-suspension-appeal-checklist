import { compare, note } from './evidence.js';

const KEY = 'gbp-appeal';
const $ = (id) => document.getElementById(id);
const FIELDS = ['p-name', 'p-address', 'n-about', 'n-wrong', 'n-changed'];
const boxes = [...document.querySelectorAll('.tasks input')];
const stages = [...document.querySelectorAll('main > section[data-stage]')];
const kinds = document.querySelector('#kind');

// Storage can be blocked, for example in some private windows.
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* start empty */ }
let docs = Array.isArray(saved.docs) ? saved.docs : [];

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      kind: kinds.elements.kind.value,
      done: boxes.filter((b) => b.checked).map((b) => b.id),
      fields: Object.fromEntries(FIELDS.map((f) => [f, $(f).value])),
      docs,
    }));
  } catch {
    $('said').textContent = 'Your browser is blocking saved progress.';
  }
}

function progress() {
  const kind = kinds.elements.kind.value;
  for (const li of document.querySelectorAll('li[data-for]')) li.hidden = !li.dataset.for.split(' ').includes(kind);
  for (const s of stages) {
    const shown = [...s.querySelectorAll('.tasks li:not([hidden]) input')];
    const done = shown.filter((b) => b.checked).length;
    const n = document.querySelector(`[data-count="${s.id}"]`);
    n.textContent = `${done} of ${shown.length}`;
    n.closest('a').classList.toggle('all', done === shown.length);
  }
}

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text) n.textContent = text;
  return n;
}

function verdict(what, r) {
  if (r.result === 'empty') return null;
  const li = el('li', r.result);
  const both = [
    r.missing.length ? `missing from the document: ${r.missing.join(', ')}` : '',
    r.extra.length ? `only on the document: ${r.extra.join(', ')}` : '',
  ].filter(Boolean).join('; ');
  const text = {
    same: 'Matches exactly.',
    style: 'Matches apart from spelling, order or punctuation.',
    legal: 'Only the legal ending differs, such as LLC. Google asks you to leave that out of a profile name unless your sign and invoices show it, so this is common.',
    different: `Different (${both}).`,
  }[r.result];
  li.append(el('b', '', `${what}: `), text);
  return li;
}

function drawDocs() {
  const name = $('p-name').value;
  const address = $('p-address').value;
  $('docs').replaceChildren(...docs.map((d, i) => {
    const li = el('li');
    const head = el('div', 'doc-head');
    const remove = el('button', 'link', 'Remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove ${d.type}`);
    remove.addEventListener('click', () => {
      docs.splice(i, 1);
      drawDocs();
      save();
      $('d-type').focus();
    });
    head.append(el('h4', '', d.type), remove);
    const n = compare(name, d.name);
    const a = compare(address, d.address);
    const ul = el('ul', 'verdicts');
    ul.append(...[verdict('Name', n), verdict('Address', a)].filter(Boolean));
    if (!ul.children.length) ul.append(el('li', '', 'Fill in your profile’s name and address above to compare.'));
    li.append(head, ul);
    if (n.result === 'different') li.append(el('p', 'help', 'If one is your legal name and the other is the name you trade under, add a document that shows both, such as an assumed name (DBA) registration.'));
    if (a.result === 'different') li.append(el('p', 'help', 'If you moved, use a newer document. If the profile is wrong, correct the profile.'));
    return li;
  }));
  drawNote();
}

function drawNote() {
  $('note').value = note({ name: $('p-name').value, address: $('p-address').value, about: $('n-about').value, wrong: $('n-wrong').value, changed: $('n-changed').value, docs });
}

for (const b of boxes) b.checked = Array.isArray(saved.done) && saved.done.includes(b.id);
for (const f of FIELDS) if (typeof saved.fields?.[f] === 'string') $(f).value = saved.fields[f];
if (['storefront', 'travel', 'both'].includes(saved.kind)) kinds.elements.kind.value = saved.kind;

for (const b of boxes) b.addEventListener('change', () => { progress(); save(); });
kinds.addEventListener('change', () => { progress(); save(); });
for (const f of FIELDS) $(f).addEventListener('input', () => { drawDocs(); save(); });
$('add').addEventListener('submit', (e) => {
  e.preventDefault();
  const d = { type: $('d-type').value, name: $('d-name').value.trim(), address: $('d-address').value.trim() };
  if (!d.name && !d.address) {
    $('d-error').textContent = 'Type the name or address printed on the document.';
    $('d-name').focus();
    return;
  }
  $('d-error').textContent = '';
  docs.push(d);
  $('d-name').value = '';
  $('d-address').value = '';
  drawDocs();
  save();
  $('d-added').textContent = `${d.type} added.`;
  $('d-type').focus();
});
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('note').value);
    $('copied').textContent = 'Copied.';
  } catch {
    $('note').select();
    $('copied').textContent = 'Selected. Press Ctrl+C or Command+C to copy.';
  }
});
$('print').addEventListener('click', () => window.print());
$('clear').addEventListener('click', () => {
  if (!confirm('Clear every tick, document and note on this page?')) return;
  for (const b of boxes) b.checked = false;
  for (const f of FIELDS) $(f).value = '';
  docs = [];
  try { localStorage.removeItem(KEY); } catch { /* nothing saved */ }
  progress();
  drawDocs();
  $('said').textContent = 'Everything is cleared.';
});
document.body.classList.add('ready');
progress();
drawDocs();
