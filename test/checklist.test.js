import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compare, note } from '../docs/evidence.js';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const { sections, sources } = JSON.parse(read('checklist.json'));
const tasks = sections.flatMap((s) => s.tasks.map((t) => ({ ...t, key: `${s.id}-${t.id}` })));

test('tasks are complete and unique', () => {
  assert.equal(new Set(tasks.map((t) => t.key)).size, tasks.length);
  for (const t of tasks) {
    assert.ok(t.task && t.done, t.key);
    if (t.source) assert.ok(sources[t.source], t.key);
    assert.equal(Boolean(t.for), Boolean(t.when), t.key);
  }
});
test('built files are up to date', () => {
  assert.equal(read('docs/index.html').match(/type="checkbox"/g).length, tasks.length);
  const readme = read('README.md');
  for (const t of tasks) assert.ok(readme.includes(t.task) && readme.includes(t.done), t.key);
});
test('one link to the guide per file', () => {
  for (const f of ['README.md', 'docs/index.html']) assert.equal(read(f).match(/kansascityseopros\.com/g).length, 1, f);
});
test('document comparison', () => {
  const is = (a, b) => compare(a, b).result;
  const profile = '1200 Main Street, Suite 200, Kansas City, MO 64105';
  assert.equal(is(profile, profile), 'same');
  assert.equal(is(profile, '1200 MAIN ST STE 200 KANSAS CITY MISSOURI 64105-1234'), 'style');
  assert.equal(is(profile, '1200 Main St #200, Kansas City, MO 64105, USA'), 'style');
  assert.deepEqual(compare(profile, '1210 Main St, Kansas City, MO 64105'), { result: 'different', missing: ['1200', 'ste', '200'], extra: ['1210'] });
  assert.equal(is('100 Main St, Kansas City, KS 66101', '100 Main St, Kansas City, MO 66101'), 'different');
  assert.equal(is('Joe’s Plumbing', "JOE'S PLUMBING"), 'style');
  assert.equal(is('Joe’s Plumbing', 'Joes Plumbing, L.L.C.'), 'legal');
  assert.equal(is('Joe’s Plumbing 24 Hour Repair', 'Joe’s Plumbing LLC'), 'different');
  assert.equal(is('Smith and Sons', 'Smith & Sons'), 'style');
  assert.equal(is('', 'x'), 'empty');
});
test('the note claims a match only when there is one', () => {
  const base = { name: 'Joe’s Plumbing', address: '1 Oak St, Olathe, KS 66061', wrong: 'The name had extra words' };
  const good = note({ ...base, docs: [{ type: 'Business license', name: 'Joe’s Plumbing', address: '1 Oak Street, Olathe, KS 66061' }] });
  assert.match(good, /What was wrong: The name had extra words\./);
  assert.match(good, /- Business license/);
  assert.match(good, /match the profile/);
  for (const d of [{ name: 'Other', address: base.address }, { name: base.name, address: '' }]) assert.doesNotMatch(note({ ...base, docs: [{ type: 'Bill', ...d }] }), /match the profile/);
  assert.equal(note({}), '');
});
