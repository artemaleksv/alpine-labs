export type Lsn = string | bigint;
export function parseLsn(text: string): bigint;
export function formatLsn(value: bigint): string;
export function compareLsn(left: Lsn, right: Lsn): -1 | 0 | 1;
export function diffLsn(left: Lsn, right: Lsn): bigint;
