import assert from 'node:assert/strict';
import test from 'node:test';
import { builtinStampMaat, BUILTIN_STAMP_DEFAULT_WIDTH, BUILTIN_STAMP_DEFAULT_HEIGHT } from './stamp-defaults.js';

test('builtinStampMaat: een kwart van de paginabreedte, beeldverhouding van de standaardmaat', () => {
  assert.deepEqual(builtinStampMaat(595), { width: 149, height: 34 });
});

test('builtinStampMaat: begrensd door de vaste maat en een minimum', () => {
  assert.equal(builtinStampMaat(100000).width, BUILTIN_STAMP_DEFAULT_WIDTH);
  assert.equal(builtinStampMaat(100).width, 100);
});

test('builtinStampMaat: zonder paginamaat de vaste standaardmaat', () => {
  const standaard = { width: BUILTIN_STAMP_DEFAULT_WIDTH, height: BUILTIN_STAMP_DEFAULT_HEIGHT };
  assert.deepEqual(builtinStampMaat(null), standaard);
  assert.deepEqual(builtinStampMaat(undefined), standaard);
});
