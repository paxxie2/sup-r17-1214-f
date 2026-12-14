import assert from 'node:assert/strict';
import test from 'node:test';
import { isNetCredit } from '../src/math.mjs';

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

const referenceIsNetCredit = (events) => referenceNetChange(events) > 0n;

test('isNetCredit is false for an empty event list', () => {
  assert.equal(isNetCredit([]), false);
  assert.equal(referenceIsNetCredit([]), false);
});

test('isNetCredit is false when the net change is negative', () => {
  const events = [
    { id: 'charge-1', cents: 50 },
    { id: 'refund-1', kind: 'refund', cents: 250 },
  ];
  assert.equal(isNetCredit(events), false);
  assert.equal(isNetCredit([{ id: 'only-refund', kind: 'refund', cents: 250 }]), false);
});

test('isNetCredit is false when the net change is exactly zero', () => {
  const events = [
    { id: 'charge-1', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 250 },
  ];
  assert.equal(referenceNetChange(events), 0n);
  assert.equal(isNetCredit(events), false);
  assert.equal(isNetCredit([{ id: 'zero', cents: 0 }]), false);
});

test('isNetCredit is true when the net change is positive', () => {
  const events = [
    { id: 'charge-1', kind: 'charge', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
  ];
  assert.equal(referenceNetChange(events), 200n);
  assert.equal(isNetCredit(events), true);
});

test('isNetCredit lets the first occurrence of a duplicate id decide the sign', () => {
  const staysPositive = [
    { id: 'x', cents: 250 },
    { id: 'x', kind: 'refund', cents: 250 },
    { id: 'x', kind: 'refund', cents: 250 },
  ];
  assert.equal(referenceNetChange(staysPositive), 250n);
  assert.equal(isNetCredit(staysPositive), true);

  const staysNegative = [
    { id: 'y', kind: 'refund', cents: 50 },
    { id: 'y', cents: 50 },
    { id: 'y', cents: 500 },
  ];
  assert.equal(referenceNetChange(staysNegative), -50n);
  assert.equal(isNetCredit(staysNegative), false);

  const duplicatesCancelToZero = [
    { id: 'z', cents: 250 },
    { id: 'z', cents: 250 },
    { id: 'w', kind: 'refund', cents: 250 },
    { id: 'w', kind: 'refund', cents: 250 },
  ];
  assert.equal(referenceNetChange(duplicatesCancelToZero), 0n);
  assert.equal(isNetCredit(duplicatesCancelToZero), false);
});

test('isNetCredit matches an exact BigInt reference for large magnitudes', () => {
  const positive = [
    { id: 'big-charge-1', cents: 4_000_000_000_000 },
    { id: 'big-charge-2', kind: 'charge', cents: 3_500_000_000_001 },
    { id: 'big-refund', kind: 'refund', cents: 1_250_000_000_000 },
    { id: 'big-charge-1', cents: 999_999_999_999 },
  ];
  const positiveExpected = 4_000_000_000_000n + 3_500_000_000_001n - 1_250_000_000_000n;
  assert.equal(referenceNetChange(positive), positiveExpected);
  assert.equal(positiveExpected, 6_250_000_000_001n);
  assert.ok(positiveExpected <= BigInt(Number.MAX_SAFE_INTEGER));
  assert.equal(isNetCredit(positive), true);
  assert.equal(isNetCredit(positive), referenceIsNetCredit(positive));

  const negative = [
    { id: 'big-refund', kind: 'refund', cents: 9_000_000_000_000 },
    { id: 'big-charge', cents: 1_000_000_000_001 },
    { id: 'big-refund', kind: 'refund', cents: 9_000_000_000_000 },
  ];
  const negativeExpected = -9_000_000_000_000n + 1_000_000_000_001n;
  assert.equal(referenceNetChange(negative), negativeExpected);
  assert.equal(negativeExpected, -7_999_999_999_999n);
  assert.ok(negativeExpected >= -BigInt(Number.MAX_SAFE_INTEGER));
  assert.equal(isNetCredit(negative), false);
  assert.equal(isNetCredit(negative), referenceIsNetCredit(negative));
});

test('isNetCredit does not mutate its input', () => {
  const events = [
    { id: 'charge-1', cents: 250 },
    { id: 'charge-1', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
  ];
  const snapshot = JSON.stringify(events);
  isNetCredit(events);
  assert.equal(JSON.stringify(events), snapshot);
});
