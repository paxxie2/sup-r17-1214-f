import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { add, sumEvents } from '../src/math.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const sha256 = (relativePath) =>
  createHash('sha256').update(readFileSync(path.join(repoRoot, relativePath))).digest('hex');

test('sumEvents counts 100 and 250 plus a duplicate of the first event as 350', () => {
  const events = [
    { id: 'a', cents: 100 },
    { id: 'b', cents: 250 },
    { id: 'a', cents: 100 },
  ];
  assert.equal(sumEvents(events), 350);
});

test('sumEvents returns zero for empty input', () => {
  assert.equal(sumEvents([]), 0);
});

test('sumEvents counts only the first occurrence of each id', () => {
  const events = [
    { id: 'x', cents: 100 },
    { id: 'x', cents: 999 },
    { id: 'y', cents: 5 },
    { id: 'y', cents: 42 },
  ];
  assert.equal(sumEvents(events), 105);
});

test('sumEvents does not mutate its input', () => {
  const events = [
    { id: 'a', cents: 100 },
    { id: 'a', cents: 100 },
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
