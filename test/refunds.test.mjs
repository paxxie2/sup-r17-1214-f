import assert from 'node:assert/strict';
import test from 'node:test';
import { add, sumEvents } from '../src/math.mjs';

test('sumEvents still totals 100 and 250 plus a duplicate of the first event as 350', () => {
  const events = [
    { id: 'a', cents: 100 },
    { id: 'b', cents: 250 },
    { id: 'a', cents: 100 },
  ];
  assert.equal(sumEvents(events), 350);
});

test('sumEvents subtracts one 50-cent refund and ignores its duplicate, yielding 300', () => {
  const events = [
    { id: 'a', cents: 100 },
    { id: 'b', cents: 250 },
    { id: 'a', cents: 100 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  assert.equal(sumEvents(events), 300);
});

test('sumEvents subtracts a refund-only event', () => {
  assert.equal(sumEvents([{ id: 'r', kind: 'refund', cents: 50 }]), -50);
});

test('sumEvents treats any kind other than refund as an additive charge', () => {
  const events = [
    { id: 'a', kind: 'charge', cents: 100 },
    { id: 'b', cents: 250 },
  ];
  assert.equal(sumEvents(events), 350);
});

test('sumEvents dedupes by id across all event kinds', () => {
  assert.equal(
    sumEvents([
      { id: 'a', cents: 100 },
      { id: 'a', kind: 'refund', cents: 40 },
    ]),
    100,
  );
  assert.equal(
    sumEvents([
      { id: 'r', kind: 'refund', cents: 50 },
      { id: 'r', cents: 10 },
    ]),
    -50,
  );
});

test('sumEvents returns zero for empty input', () => {
  assert.equal(sumEvents([]), 0);
});

test('sumEvents does not mutate its input', () => {
  const events = [
    { id: 'a', cents: 100 },
    { id: 'a', cents: 100 },
    { id: 'r', kind: 'refund', cents: 50 },
    { id: 'r', kind: 'refund', cents: 50 },
  ];
  const snapshot = JSON.stringify(events);
  sumEvents(events);
  assert.equal(JSON.stringify(events), snapshot);
});

test('existing add export still works', () => {
  assert.equal(add(-3, 2), -1);
  assert.equal(add(0, 7), 7);
  assert.equal(add(2, 3), 5);
});
