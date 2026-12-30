// node tools/test_shuffle.mjs  (Node 22.6+)
import assert from 'node:assert/strict';
import { EMPTY, pick, markPlayed } from '../src/utils/shuffle.ts';
const ids = Array.from({ length: 15 }, (_, i) => 'd' + i);
let s = EMPTY, seen = [];
for (let i = 0; i < 150; i++) {
  const id = pick(ids, s, 'cycle'); assert.notEqual(id, s.last);
  s = markPlayed(ids, JSON.parse(JSON.stringify(s)), id); seen.push(id);       // survives a reload
}
for (let i = 0; i < 150; i += 15) assert.equal(new Set(seen.slice(i, i + 15)).size, 15, 'every meditation once per cycle');
for (const mode of ['smart', 'random']) {
  s = EMPTY; const got = [];
  for (let i = 0; i < 500; i++) { const id = pick(ids, s, mode); assert.notEqual(id, s.last); s = markPlayed(ids, s, id); got.push(id); }
  if (mode === 'smart') got.forEach((id, i) => assert(!got.slice(Math.max(0, i - 7), i).includes(id), 'smart avoids the last 7'));
  assert.equal(new Set(got).size, 15);
}
s = { ...EMPTY, excluded: ids.slice(2) };
for (let i = 0; i < 20; i++) { const id = pick(ids, s, 'cycle'); assert(['d0', 'd1'].includes(id)); s = markPlayed(ids, s, id); }
assert.equal(pick(['only'], EMPTY, 'smart'), 'only');
console.log('shuffle: all checks passed');
