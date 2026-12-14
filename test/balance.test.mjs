import assert from 'node:assert/strict';
import test from 'node:test';
import { closingBalance } from '../src/math.mjs';

test('closingBalance returns the opening balance for an empty event array', () => {
  assert.equal(closingBalance(100, []), 100);
  assert.equal(closingBalance(0, []), 0);
  assert.equal(closingBalance(-250, []), -250);
});

test('closingBalance counts a duplicated event id only once', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'c', kind: 'charge', cents: 250 },
  ];
  assert.equal(closingBalance(100, events), 350);
});

test('closingBalance applies a payment followed by a refund', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance leaves the total unchanged when a refund id repeats', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  const withoutDuplicate = closingBalance(100, events.slice(0, 2));
  assert.equal(withoutDuplicate, 300);
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance can return a negative result', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 100 },
    { id: 'r', kind: 'refund', cents: 250 },
  ];
  assert.equal(closingBalance(0, events), -150);
});

test('closingBalance stays exact for large integer cents', () => {
  const openingCents = 4000000000;
  const events = [
    { id: 'c1', kind: 'charge', cents: 3000000000 },
    { id: 'c1', kind: 'charge', cents: 3000000000 },
    { id: 'r1', kind: 'refund', cents: 1500000000 },
    { id: 'r1', kind: 'refund', cents: 1500000000 },
  ];
  const expected = Number(
    BigInt(openingCents) + BigInt(3000000000) - BigInt(1500000000),
  );
  assert.equal(closingBalance(openingCents, events), expected);
});
