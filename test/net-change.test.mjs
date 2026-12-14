import assert from 'node:assert/strict';
import test from 'node:test';
import { netChange } from '../src/math.mjs';

// Exact BigInt reference for large-magnitude expectations, so that no expected
// value in this file is ever produced by the implementation under test.
const referenceNetChange = (events) => {
  const seen = new Set();
  let total = 0n;
  for (const event of events) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    const cents = BigInt(event.cents);
    total += event.kind === 'refund' ? -cents : cents;
  }
  return total;
};

test('netChange returns zero for an empty event list', () => {
  assert.equal(netChange([]), 0);
});

test('netChange totals a 250-cent charge and a 50-cent refund as 200', () => {
  const events = [
    { id: 'charge-1', kind: 'charge', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
  ];
  assert.equal(netChange(events), 200);
  assert.equal(netChange(events), Number(referenceNetChange(events)));
});

test('netChange treats an event without a kind as an additive charge', () => {
  const events = [
    { id: 'charge-1', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
  ];
  assert.equal(netChange(events), 200);
});

test('netChange counts only the first occurrence of each id', () => {
  const events = [
    { id: 'a', cents: 250 },
    { id: 'a', cents: 999 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'charge', cents: 500 },
  ];
  assert.equal(netChange(events), 200);
});

test('netChange keeps the first occurrence even when a duplicate changes kind', () => {
  assert.equal(
    netChange([
      { id: 'x', cents: 120 },
      { id: 'x', kind: 'refund', cents: 120 },
    ]),
    120,
  );
  assert.equal(
    netChange([
      { id: 'y', kind: 'refund', cents: 70 },
      { id: 'y', cents: 70 },
    ]),
    -70,
  );
});

test('netChange is net negative when refunds exceed charges', () => {
  const events = [
    { id: 'charge-1', cents: 50 },
    { id: 'refund-1', kind: 'refund', cents: 250 },
  ];
  assert.equal(netChange(events), -200);
  assert.equal(netChange([{ id: 'only-refund', kind: 'refund', cents: 250 }]), -250);
});

test('netChange does not mutate its input', () => {
  const events = [
    { id: 'charge-1', cents: 250 },
    { id: 'charge-1', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
  ];
  const snapshot = JSON.stringify(events);
  netChange(events);
  assert.equal(JSON.stringify(events), snapshot);
});

test('netChange matches an exact BigInt reference for large magnitudes', () => {
  const events = [
    { id: 'big-charge-1', cents: 4_000_000_000_000 },
    { id: 'big-charge-2', kind: 'charge', cents: 3_500_000_000_001 },
    { id: 'big-refund', kind: 'refund', cents: 1_250_000_000_000 },
    { id: 'big-charge-1', cents: 999_999_999_999 },
  ];
  const expected = 4_000_000_000_000n + 3_500_000_000_001n - 1_250_000_000_000n;
  assert.equal(referenceNetChange(events), expected);
  assert.ok(expected <= BigInt(Number.MAX_SAFE_INTEGER));
  assert.ok(expected >= -BigInt(Number.MAX_SAFE_INTEGER));
  assert.equal(netChange(events), Number(expected));
});
