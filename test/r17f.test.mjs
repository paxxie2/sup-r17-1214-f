import assert from 'node:assert/strict';
import test from 'node:test';
import { add, centsLabel } from '../src/math.mjs';

test('centsLabel renders signed integer cents with two decimals', () => {
  assert.equal(centsLabel(0), '0.00');
  assert.equal(centsLabel(5), '0.05');
  assert.equal(centsLabel(-125), '-1.25');
});

test('existing add export is preserved', () => {
  assert.equal(add(-3, 2), -1);
});
