const MASK = 0xffff_ffffn;
const MAX = (1n << 64n) - 1n;
const TEXT_LSN = /^([0-9a-f]{1,8})\/([0-9a-f]{1,8})(?![\s\S])/i;

function assertLsn(value) {
  if (typeof value !== 'bigint') throw new TypeError('Expected a bigint LSN');
  if (value < 0n || value > MAX) throw new RangeError('LSN is out of the unsigned 64-bit range');
  return value;
}

export function parseLsn(text) {
  if (typeof text !== 'string') throw new TypeError('Expected a string LSN');
  const match = TEXT_LSN.exec(text);
  if (!match) throw new SyntaxError('Expected two hexadecimal words separated by /');
  return (BigInt('0x' + match[1]) << 32n) | BigInt('0x' + match[2]);
}

export function formatLsn(value) {
  assertLsn(value);
  return ((value >> 32n).toString(16) + '/' + (value & MASK).toString(16)).toUpperCase();
}

function position(value) {
  return typeof value === 'string' ? parseLsn(value) : assertLsn(value);
}

export function compareLsn(left, right) {
  const a = position(left);
  const b = position(right);
  return a < b ? -1 : a > b ? 1 : 0;
}

export function diffLsn(left, right) {
  return position(left) - position(right);
}
