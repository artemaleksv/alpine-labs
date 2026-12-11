#!/usr/bin/env bash
set -euo pipefail
out="${1:?Provide an output directory}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"
pack_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
tarball="$(cd "$pack_dir" && npm pack --silent --pack-destination "$out")"
consumer="$(mktemp -d)"
trap 'rm -rf "$consumer"' EXIT
cd "$consumer"
npm install --offline --ignore-scripts --no-audit --no-fund "$out/$tarball" >/dev/null
node --input-type=module <<'SMOKE'
import assert from 'node:assert/strict';
import { compareLsn, diffLsn, formatLsn, parseLsn } from '@artemaleksv/pg-lsn';
assert.equal(diffLsn('200000/1', '200000/0'), 1n);
assert.equal(formatLsn(parseLsn('FFFFFFFF/FFFFFFFF')), 'FFFFFFFF/FFFFFFFF');
assert.equal(compareLsn('0/FFFFFFFF', 0x100000000n), -1);
assert.equal(compareLsn('1/0', 0x100000000n), 0);
assert.equal(compareLsn(0x100000001n, '1/0'), 1);
assert.equal(diffLsn('0/FFFFFFFF', '1/0'), -1n);
assert.throws(() => parseLsn('1/0\n'), SyntaxError);
assert.throws(() => formatLsn(1n << 64n), RangeError);
console.log('Installed tarball: all public functions and boundary checks passed.');
SMOKE
