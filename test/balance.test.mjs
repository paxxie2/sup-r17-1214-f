import assert from 'node:assert/strict';
import test from 'node:test';
import { closingBalance, sumEvents } from '../src/math.mjs';

test('closingBalance returns the opening balance for an empty event array', () => {
  assert.equal(closingBalance(500, []), 500);
});

test('closingBalance counts only the first occurrence of a duplicate event id', () => {
  const events = [
    { id: 'a', kind: 'charge', cents: 100 },
    { id: 'a', kind: 'charge', cents: 999 },
  ];
  assert.equal(closingBalance(0, events), 100);
});

test('closingBalance nets a payment followed by a refund', () => {
  const events = [
    { id: 'p', kind: 'charge', cents: 500 },
    { id: 'r', kind: 'refund', cents: 200 },
  ];
  assert.equal(closingBalance(1000, events), 1300);
});

test('closingBalance can return a negative result', () => {
  const events = [
    { id: 'p', kind: 'charge', cents: 50 },
    { id: 'r', kind: 'refund', cents: 300 },
  ];
  assert.equal(closingBalance(100, events), -150);
});

test('closingBalance equals opening cents plus sumEvents for a mixed list', () => {
  const openingCents = 250;
  const events = [
    { id: 'a', kind: 'charge', cents: 100 },
    { id: 'b', cents: 250 },
    { id: 'a', kind: 'charge', cents: 100 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(openingCents, events), openingCents + sumEvents(events));
  assert.equal(closingBalance(openingCents, events), 550);
});
