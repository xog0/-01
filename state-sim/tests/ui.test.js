import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';


test('every button in the page has exactly one handler', () => {
  const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('const go = {'), src.indexOf('\n};', src.indexOf('const go = {')));
  const names = [...body.matchAll(/^ {2}([a-z]+)(?::|\()/gm)].map(m => m[1]), twice = names.filter((n, i) => names.indexOf(n) !== i);
  assert.deepEqual(twice, []); for (const [, a] of src.matchAll(/btn\('([a-z]+)'/g)) assert.ok(names.includes(a), a);
});

test('no presidential action is defined twice', () => {
  const src = readFileSync(new URL('../engine.js', import.meta.url), 'utf8'), at = src.indexOf('export const ACTIONS = {'), names = [...src.slice(at, src.indexOf('\n};', at)).matchAll(/^ {2}([a-z]+): \{/gm)].map(m => m[1]);
  assert.ok(names.length > 30); assert.equal(new Set(names).size, names.length);
});
