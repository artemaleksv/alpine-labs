import assert from 'node:assert/strict';
import test from 'node:test';
import { compareLsn, diffLsn, formatLsn, parseLsn } from './index.js';

test('parses both hexadecimal words and formats without zero padding', () => {
  assert.equal(parseLsn('16/B374D848'), 0x16b374d848n);
  assert.equal(formatLsn(parseLsn('0000a/0000b')), 'A/B');
});
test('round trips the minimum and maximum PostgreSQL LSNs', () => {
  assert.equal(formatLsn(0n), '0/0');
  assert.equal(parseLsn('FFFFFFFF/FFFFFFFF'), 2n ** 64n - 1n);
  assert.equal(formatLsn(2n ** 64n - 1n), 'FFFFFFFF/FFFFFFFF');
});
test('keeps byte deltas exact across a 32-bit word boundary', () => {
  assert.equal(diffLsn('1/0', '0/FFFFFFFF'), 1n);
  assert.equal(diffLsn('0/FFFFFFFF', '1/0'), -1n);
});
test('does not round adjacent positions beyond Number.MAX_SAFE_INTEGER', () => {
  assert.equal(diffLsn('200000/1', '200000/0'), 1n);
  assert.equal(compareLsn('200000/1', parseLsn('200000/0')), 1);
  assert.equal(compareLsn('200000/0', '200000/1'), -1);
  assert.equal(compareLsn('000a/000F', 'A/f'), 0);
});
test('rejects malformed text and unsafe input types', () => {
  for (const x of ['0x1/2','1','/1','1/','+1/1','123456789/1','0/100000000','1/2\n','1/2\r\n',' 1/2','1/2 ']) {
    assert.throws(() => parseLsn(x), SyntaxError);
  }
  assert.throws(() => parseLsn(1), TypeError);
  assert.throws(() => compareLsn('0/0', 1), TypeError);
});
test('rejects bigint values outside the unsigned range', () => {
  assert.throws(() => formatLsn(-1n), RangeError);
  assert.throws(() => diffLsn(2n ** 64n, 0n), RangeError);
});
