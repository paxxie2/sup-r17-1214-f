import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { closingBalance } from '../src/math.mjs';
import { balanceRange } from '../src/range.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const sha256 = (relativePath) =>
  createHash('sha256').update(readFileSync(path.join(repoRoot, relativePath))).digest('hex');

const paymentThenRefund = [
  { id: 'p1', kind: 'charge', cents: 250 },
  { id: 'r1', kind: 'refund', cents: 50 },
];

// ---- Exact BigInt reference (independent of the implementation) ----

const OPENING_BIG = 4_000_000_000_000n;

const buildSpec = () => {
  const spec = [];
  for (let i = 0; i < 200; i += 1) {
    spec.push({
      id: `evt-${i}`,
      kind: i % 3 === 0 ? 'refund' : 'charge',
      cents: BigInt(i) * 1_000_000_000n + 7n,
    });
  }
  // Later duplicates carrying different amounts must be ignored entirely.
  spec.push({ id: 'evt-0', kind: 'charge', cents: 999_999_999_999n });
  spec.push({ id: 'evt-7', kind: 'refund', cents: 888_888_888_888n });
  return spec;
};

const referenceClosing = (opening, list) => {
  const seen = new Set();
  let total = opening;
  for (const event of list) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    total += event.kind === 'refund' ? -event.cents : event.cents;
  }
  return total;
};

const referenceRange = (opening, list) => {
  let minimum = opening;
  let maximum = opening;
  for (let i = 0; i <= list.length; i += 1) {
    const balance = referenceClosing(opening, list.slice(0, i));
    if (balance < minimum) minimum = balance;
    if (balance > maximum) maximum = balance;
  }
  return { minimum, maximum };
};

const toNumberEvents = (list) =>
  list.map((event) => ({ id: event.id, kind: event.kind, cents: Number(event.cents) }));

const withinSafeRange = (value) =>
  value <= BigInt(Number.MAX_SAFE_INTEGER) && value >= -BigInt(Number.MAX_SAFE_INTEGER);

// ---- closingBalance ----

test('closingBalance returns the opening balance for an empty event array', () => {
  assert.equal(closingBalance(100, []), 100);
  assert.equal(closingBalance(-250, []), -250);
});

test('closingBalance adds a payment followed by a refund to the opening balance', () => {
  assert.equal(closingBalance(100, paymentThenRefund), 300);
});

test('closingBalance ignores repeated event ids', () => {
  const events = [
    ...paymentThenRefund,
    { id: 'r1', kind: 'refund', cents: 50 },
    { id: 'p1', kind: 'charge', cents: 250 },
    { id: 'r1', kind: 'refund', cents: 9999 },
  ];
  assert.equal(closingBalance(100, events), 300);
  assert.equal(closingBalance(100, paymentThenRefund), 300);
});

test('closingBalance returns a negative result when refunds exceed the opening balance', () => {
  assert.equal(closingBalance(100, [{ id: 'r1', kind: 'refund', cents: 250 }]), -150);
});

test('closingBalance does not mutate its input', () => {
  const events = [...paymentThenRefund, { id: 'r1', kind: 'refund', cents: 50 }];
  const snapshot = JSON.stringify(events);
  closingBalance(100, events);
  assert.equal(JSON.stringify(events), snapshot);
});

test('closingBalance matches an exact BigInt reference on large integer cents', () => {
  const spec = buildSpec();
  const expected = referenceClosing(OPENING_BIG, spec);
  assert.ok(withinSafeRange(expected));
  assert.equal(closingBalance(Number(OPENING_BIG), toNumberEvents(spec)), Number(expected));
});

// ---- balanceRange ----

test('balanceRange collapses to the opening balance for an empty event array', () => {
  assert.deepEqual(balanceRange(100, []), { minimum: 100, maximum: 100 });
});

test('balanceRange covers the opening balance and every prefix closing balance', () => {
  const range = balanceRange(100, paymentThenRefund);
  // prefixes: 100 (opening), 350 (after charge), 300 (after refund)
  assert.deepEqual(range, { minimum: 100, maximum: 350 });
  const closing = closingBalance(100, paymentThenRefund);
  assert.equal(closing, 300);
  assert.ok(closing >= range.minimum && closing <= range.maximum);
  assert.deepEqual(Object.keys(range).sort(), ['maximum', 'minimum']);
});

test('balanceRange is unchanged by repeated event ids', () => {
  const events = [
    ...paymentThenRefund,
    { id: 'r1', kind: 'refund', cents: 50 },
    { id: 'r1', kind: 'refund', cents: 5000 },
  ];
  assert.deepEqual(balanceRange(100, events), { minimum: 100, maximum: 350 });
});

test('balanceRange tracks a negative intermediate prefix', () => {
  const events = [
    { id: 'r1', kind: 'refund', cents: 250 },
    { id: 'p1', kind: 'charge', cents: 400 },
  ];
  // prefixes: 100, -150, 250
  assert.deepEqual(balanceRange(100, events), { minimum: -150, maximum: 250 });
});

test('balanceRange on a rising sequence ends at the closing balance', () => {
  const events = [
    { id: 'p1', kind: 'charge', cents: 10 },
    { id: 'p2', kind: 'charge', cents: 20 },
    { id: 'p3', kind: 'charge', cents: 30 },
  ];
  // prefixes: 5, 15, 35, 65
  assert.deepEqual(balanceRange(5, events), { minimum: 5, maximum: 65 });
});

test('balanceRange matches an exact BigInt reference on large integer cents', () => {
  const spec = buildSpec();
  const expected = referenceRange(OPENING_BIG, spec);
  assert.ok(withinSafeRange(expected.minimum));
  assert.ok(withinSafeRange(expected.maximum));
  const range = balanceRange(Number(OPENING_BIG), toNumberEvents(spec));
  assert.deepEqual(range, {
    minimum: Number(expected.minimum),
    maximum: Number(expected.maximum),
  });
  for (let i = 0; i <= spec.length; i += 1) {
    const balance = Number(referenceClosing(OPENING_BIG, spec.slice(0, i)));
    assert.ok(balance >= range.minimum && balance <= range.maximum);
  }
});

// ---- Preserved files ----

test('package.json is unchanged', () => {
  assert.equal(
    sha256('package.json'),
    'ae47811639db0a88573e72c3275490707d893bee7692100f298a57a732332245',
  );
});

test('.github/workflows/ci.yml is unchanged', () => {
  assert.equal(
    sha256(path.join('.github', 'workflows', 'ci.yml')),
    '910bf1ebdb3567016ea227496214d21825f90e66e671385fa1158e1aacd2a136',
  );
});
