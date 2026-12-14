import assert from 'node:assert/strict';
import test from 'node:test';
import { closingBalance } from '../src/math.mjs';

/**
 * Independent exact reference for the documented contract: opening balance plus
 * the first occurrence of each event id, with refunds subtracted.
 * Uses BigInt so large expectations are never derived from the implementation.
 */
function referenceBalance(openingCents, events) {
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

test('closingBalance returns the opening balance for an empty array', () => {
  assert.equal(closingBalance(100, []), 100);
  assert.equal(closingBalance(0, []), 0);
  assert.equal(closingBalance(-250, []), -250);
});

test('closingBalance adds a charge of 250 and subtracts a refund of 50 from an opening balance of 100', () => {
  const events = [
    { id: 'a', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance counts only the first occurrence of a duplicated event id', () => {
  const events = [
    { id: 'a', kind: 'charge', cents: 250 },
    { id: 'a', kind: 'charge', cents: 250 },
    { id: 'b', kind: 'charge', cents: 100 },
    { id: 'b', kind: 'charge', cents: 999 },
  ];
  assert.equal(closingBalance(100, events), 450);
});

test('closingBalance leaves the total unchanged when a refund id repeats', () => {
  const events = [
    { id: 'a', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance returns a negative result when a refund exceeds the opening balance plus payments', () => {
  const events = [
    { id: 'a', kind: 'charge', cents: 50 },
    { id: 'r', kind: 'refund', cents: 250 },
  ];
  assert.equal(closingBalance(0, events), -200);
});

test('closingBalance does not mutate its input', () => {
  const events = [
    { id: 'a', kind: 'charge', cents: 250 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  const snapshot = JSON.stringify(events);
  closingBalance(100, events);
  assert.equal(JSON.stringify(events), snapshot);
});

test('closingBalance matches an exact BigInt reference for large integer cents', () => {
  const events = [];
  for (let i = 0; i < 500; i += 1) {
    events.push({ id: `c${i}`, kind: 'charge', cents: 1000000007 });
  }
  for (let i = 0; i < 200; i += 1) {
    events.push({ id: `r${i}`, kind: 'refund', cents: 999999937 });
    events.push({ id: `r${i}`, kind: 'refund', cents: 999999937 });
  }
  const openingCents = 12345678901;
  const expected = referenceBalance(openingCents, events);
  // Sanity-check the reference itself with hand arithmetic in BigInt.
  const manual =
    BigInt(openingCents) + 500n * 1000000007n - 200n * 999999937n;
  assert.equal(BigInt(expected), manual);
  assert.ok(Number.isSafeInteger(expected));
  assert.equal(closingBalance(openingCents, events), expected);
});
