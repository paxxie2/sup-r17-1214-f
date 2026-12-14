import assert from 'node:assert/strict';
import test from 'node:test';
import { closingBalance } from '../src/math.mjs';

test('closingBalance returns the opening balance for an empty event array', () => {
  assert.equal(closingBalance(100, []), 100);
  assert.equal(closingBalance(0, []), 0);
  assert.equal(closingBalance(-250, []), -250);
});

test('closingBalance counts only the first occurrence of a duplicated event id', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance adds a payment and subtracts the refund that follows it', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('repeating the same refund id leaves the closing balance unchanged', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  const repeated = [
    ...events,
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
  assert.equal(closingBalance(100, repeated), 300);
});

test('closingBalance returns a negative result when refunds exceed the opening balance', () => {
  const events = [
    { id: 'r', kind: 'refund', cents: 250 },
  ];
  assert.equal(closingBalance(100, events), -150);
  assert.equal(
    closingBalance(0, [
      { id: 'a', kind: 'charge', cents: 40 },
      { id: 'b', kind: 'refund', cents: 90 },
    ]),
    -50,
  );
});

test('closingBalance matches an exact BigInt reference over a large mixed ledger', () => {
  const events = [];
  for (let i = 0; i < 500; i += 1) {
    events.push({
      id: `e${i}`,
      kind: i % 3 === 0 ? 'refund' : 'charge',
      cents: ((i * 37) % 1000) + 1,
    });
  }
  for (let i = 0; i < 250; i += 1) {
    events.push({ ...events[i] });
  }

  const openingCents = 1000000;

  // Exact reference computed with BigInt, independent of the implementation.
  const seen = new Set();
  let expected = BigInt(openingCents);
  for (const event of events) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    expected += event.kind === 'refund' ? -BigInt(event.cents) : BigInt(event.cents);
  }

  assert.ok(
    expected >= BigInt(Number.MIN_SAFE_INTEGER) && expected <= BigInt(Number.MAX_SAFE_INTEGER),
    'reference total must stay within the safe integer range',
  );
  assert.equal(closingBalance(openingCents, events), Number(expected));
});

test('closingBalance does not mutate its input events', () => {
  const events = [
    { id: 'c', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  const snapshot = JSON.stringify(events);
  closingBalance(100, events);
  assert.equal(JSON.stringify(events), snapshot);
});
