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
import { diffLsn, formatLsn, parseLsn } from '@artemaleksv/pg-lsn';
assert.equal(diffLsn('200000/1', '200000/0'), 1n);
assert.equal(formatLsn(parseLsn('FFFFFFFF/FFFFFFFF')), 'FFFFFFFF/FFFFFFFF');
console.log('Installed tarball: imports and exact 64-bit arithmetic passed.');
SMOKE
