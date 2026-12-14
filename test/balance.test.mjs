import assert from 'node:assert/strict';
import test from 'node:test';
import { closingBalance } from '../src/math.mjs';

test('closingBalance is exported as a function', () => {
  assert.equal(typeof closingBalance, 'function');
});

test('closingBalance returns the opening balance for an empty event list', () => {
  assert.equal(closingBalance(100, []), 100);
  assert.equal(closingBalance(0, []), 0);
  assert.equal(closingBalance(-500, []), -500);
});

test('closingBalance adds a charge of 250 and subtracts a refund of 50 on an opening balance of 100', () => {
  const events = [
    { id: 'c1', kind: 'charge', cents: 250 },
    { id: 'r1', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance ignores repeated event ids and keeps the first occurrence', () => {
  const events = [
    { id: 'c1', kind: 'charge', cents: 250 },
    { id: 'r1', kind: 'refund', cents: 50 },
    { id: 'r1', kind: 'refund', cents: 50 },
    { id: 'r1', kind: 'refund', cents: 999 },
    { id: 'c1', kind: 'charge', cents: 999 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance returns a negative result when a refund exceeds the payment', () => {
  const events = [
    { id: 'p1', kind: 'payment', cents: 100 },
    { id: 'r1', kind: 'refund', cents: 250 },
  ];
  assert.equal(closingBalance(0, events), -150);
});

test('closingBalance supports a negative opening balance', () => {
  assert.equal(closingBalance(-500, [{ id: 'c1', kind: 'charge', cents: 100 }]), -400);
  assert.equal(closingBalance(-500, [{ id: 'r1', kind: 'refund', cents: 100 }]), -600);
});

test('closingBalance leaves the opening balance unchanged for a zero-net event sequence', () => {
  const events = [
    { id: 'c1', kind: 'charge', cents: 200 },
    { id: 'r1', kind: 'refund', cents: 200 },
  ];
  assert.equal(closingBalance(0, events), 0);
  assert.equal(closingBalance(-75, events), -75);
  assert.equal(closingBalance(120, events), 120);
});

test('closingBalance does not mutate its input events', () => {
  const events = [
    { id: 'c1', kind: 'charge', cents: 250 },
    { id: 'r1', kind: 'refund', cents: 50 },
    { id: 'r1', kind: 'refund', cents: 50 },
  ];
  const snapshot = JSON.stringify(events);
  closingBalance(100, events);
  assert.equal(JSON.stringify(events), snapshot);
});
