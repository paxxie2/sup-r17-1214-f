import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { closingBalance } from '../src/math.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('closingBalance returns the opening balance for an empty event array', () => {
  assert.equal(closingBalance(100, []), 100);
  assert.equal(closingBalance(0, []), 0);
});

test('closingBalance counts only the first occurrence of a duplicate event id', () => {
  const events = [
    { id: 'charge-1', kind: 'charge', cents: 250 },
    { id: 'charge-1', kind: 'charge', cents: 999 },
  ];
  assert.equal(closingBalance(100, events), 350);
});

test('closingBalance adds a payment and then subtracts a refund', () => {
  const events = [
    { id: 'charge-1', kind: 'charge', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance is unchanged when the same refund id is repeated', () => {
  const events = [
    { id: 'charge-1', kind: 'charge', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
  ];
  assert.equal(closingBalance(100, events), 300);
});

test('closingBalance returns a negative result when the refund exceeds the balance', () => {
  const events = [
    { id: 'charge-1', kind: 'charge', cents: 50 },
    { id: 'refund-1', kind: 'refund', cents: 300 },
  ];
  assert.equal(closingBalance(100, events), -150);
});

test('closingBalance does not mutate its input', () => {
  const events = [
    { id: 'charge-1', kind: 'charge', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
  ];
  const snapshot = JSON.stringify(events);
  closingBalance(100, events);
  assert.equal(JSON.stringify(events), snapshot);
});

test('closingBalance matches an exact BigInt reference for a large opening balance', () => {
  const openingCents = 9007199254740000;
  const events = [
    { id: 'charge-1', kind: 'charge', cents: 250 },
    { id: 'refund-1', kind: 'refund', cents: 50 },
  ];
  const expected = Number(BigInt(openingCents) + 250n - 50n);
  assert.ok(Number.isSafeInteger(expected));
  assert.equal(closingBalance(openingCents, events), expected);
});

test('closingBalance delegates to sumEvents in src/math.mjs', () => {
  const source = readFileSync(path.join(repoRoot, 'src', 'math.mjs'), 'utf8');
  assert.ok(
    source.includes('return openingCents + sumEvents(events);'),
    'expected src/math.mjs to delegate closingBalance to sumEvents',
  );
});
