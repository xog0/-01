import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('every button in the page has exactly one handler', () => {
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('const go = {'), src.indexOf('\n};', src.indexOf('const go = {')));
  const names = [...body.matchAll(/^ {2}([a-z]+)(?::|\()/gm)].map(m => m[1]), twice = names.filter((n, i) => names.indexOf(n) !== i);
  assert.deepEqual(twice, []); for (const [, a] of src.matchAll(/btn\('([a-z]+)'/g)) assert.ok(names.includes(a), a);
});
