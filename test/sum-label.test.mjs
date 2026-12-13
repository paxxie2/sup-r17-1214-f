import assert from 'node:assert/strict';
import test from 'node:test';
import { sumLabel } from '../src/math.mjs';

test('sumLabel sums signed integer cents before formatting', () => {
  assert.equal(sumLabel([100, -125]), '-0.25');
});

test('sumLabel renders an empty array as zero cents', () => {
  assert.equal(sumLabel([]), '0.00');
});

test('sumLabel does not mutate the input array', () => {
  const cents = [100, -125];
  sumLabel(cents);
  assert.deepEqual(cents, [100, -125]);
});
