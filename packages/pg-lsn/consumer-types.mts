import { compareLsn, diffLsn, formatLsn, parseLsn, type Lsn } from '@artemaleksv/pg-lsn';

// Exact type equality also catches accidental widening to any or number.
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends
  (<T>() => T extends B ? 1 : 2) ? true : false;
type Assert<T extends true> = T;

type Contract = [
  Assert<Equal<Lsn, string | bigint>>,
  Assert<Equal<typeof parseLsn, (text: string) => bigint>>,
  Assert<Equal<typeof formatLsn, (value: bigint) => string>>,
  Assert<Equal<typeof compareLsn, (left: Lsn, right: Lsn) => -1 | 0 | 1>>,
  Assert<Equal<typeof diffLsn, (left: Lsn, right: Lsn) => bigint>>,
];

const position: Lsn = parseLsn('1/0');
formatLsn(position);
compareLsn('0/FFFFFFFF', position);
diffLsn(position, '1/1');

// @ts-expect-error Numeric LSNs lose integer precision.
compareLsn(1, position);
// @ts-expect-error Formatting requires bigint.
formatLsn('1/0');
// @ts-expect-error Parsing requires text.
parseLsn(1n);
// @ts-expect-error Both operands must be LSNs.
diffLsn(position, null);
