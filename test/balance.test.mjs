import assert from 'node:assert/strict';
import test from 'node:test';
import { add, closingBalance } from '../src/math.mjs';

// Independent exact reference (BigInt) used to derive expectations for the
// large fixture below. This never calls the implementation.
function referenceClosingBalance(openingCents, events) {
  const seen = new Set();
  let total = BigInt(openingCents);
  for (const event of events) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    const cents = BigInt(event.cents);
    total += event.kind === 'refund' ? -cents : cents;
  }
  return Number(total);
}

test('closingBalance returns the opening balance for an empty event array', () => {
  assert.equal(closingBalance(100, []), 100);
  assert.equal(closingBalance(0, []), 0);
  assert.equal(closingBalance(-250, []), -250);
});

test('closingBalance adds a payment and subtracts a later refund', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance ignores duplicate event ids', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'c', kind: 'charge', cents: 250 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('repeating the same refund id leaves the total unchanged', () => {
  const base = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  const withRepeats = [
    ...base,
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, withRepeats), closingBalance(100, base));
  assert.equal(closingBalance(100, withRepeats), 300);
});

test('closingBalance dedupes by id across kinds, keeping the first occurrence', () => {
  assert.equal(
    closingBalance(0, [
      { id: 'a', kind: 'charge', cents: 100 },
      { id: 'a', kind: 'refund', cents: 40 },
    ]),
    100,
  );
  assert.equal(
    closingBalance(0, [
      { id: 'r', kind: 'refund', cents: 50 },
      { id: 'r', kind: 'charge', cents: 10 },
    ]),
    -50,
  );
});

test('closingBalance can return a negative result', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 50 },
    { id: 'r', kind: 'refund', cents: 200 },
  ];
  assert.equal(closingBalance(100, events), -50);
  assert.equal(closingBalance(0, [{ id: 'r', kind: 'refund', cents: 1 }]), -1);
});

test('closingBalance treats any kind other than refund as an additive charge', () => {
  const events = [
    { id: 'a', kind: 'charge', cents: 100 },
    { id: 'b', kind: 'adjustment', cents: 250 },
  ];
  assert.equal(closingBalance(10, events), 360);
});

test('closingBalance does not mutate its input', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  const snapshot = JSON.stringify(events);
  closingBalance(100, events);
  assert.equal(JSON.stringify(events), snapshot);
});

test('closingBalance matches an exact BigInt reference on a large fixture', () => {
  const openingCents = 5_000_000;
  const events = [];
  for (let i = 0; i < 500; i += 1) {
    events.push({
      id: `evt-${i % 250}`,
      kind: i % 5 === 0 ? 'refund' : 'charge',
      cents: 1000 + i,
    });
  }
  const expected = referenceClosingBalance(openingCents, events);
  assert.equal(Number.isSafeInteger(expected), true);
  assert.equal(closingBalance(openingCents, events), expected);
});

test('existing add export still works', () => {
  assert.equal(add(-3, 2), -1);
  assert.equal(add(0, 7), 7);
  assert.equal(add(2, 3), 5);
});
