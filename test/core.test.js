import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, formatNumber } from '../src/math.js';
import { extraTools } from '../src/converters.js';

test('arithmetic respects precedence and parentheses', () => {
  assert.equal(evaluate('2 + 3 * 4', true, false), 14);
  assert.equal(evaluate('(2 + 3) * 4', true, false), 20);
  assert.equal(evaluate('50%', true, false), .5);
});
test('scientific functions and powers', () => {
  assert.equal(evaluate('2^3^2'), 512);
  assert.equal(evaluate('-2^2'), -4);
  assert.equal(evaluate('5!'), 120);
  assert.ok(Math.abs(evaluate('sin(30)') - .5) < 1e-12);
  assert.ok(Math.abs(evaluate('sin(pi/2)', false) - 1) < 1e-12);
  assert.equal(formatNumber(evaluate('0.1 + 0.2')), '0.3');
});
test('invalid calculations report errors', () => {
  for (const expr of ['1/0', 'sqrt(-1)', '(-1)!', '2+', 'hello', '1;2']) {
    assert.throws(() => evaluate(expr));
  }
});
test('converter catalog has unique IDs and input formats', () => {
  assert.equal(new Set(extraTools.map(t => t.id)).size, extraTools.length);
  assert.ok(extraTools.every(t => t.accept && t.from && t.to && t.name));
  assert.ok(extraTools.some(t => t.id === 'extra-docx-pdf'));
  assert.ok(extraTools.some(t => t.id === 'extra-xlsx-csv'));
});
