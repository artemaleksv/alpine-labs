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
import { createSimulation, scenarios, setScenario, STEP_MS, stepSimulation } from '@artemaleksv/replica-model';

const first = createSimulation(81);
const second = createSimulation(81);
for (const simulation of [first, second]) {
  setScenario(simulation, 'outage');
  for (let i = 0; i < 24; i++) stepSimulation(simulation);
}
assert.deepEqual(first, second);
assert.equal(typeof globalThis.ReplicaModel, 'undefined');
assert.equal(first.t, 24 * STEP_MS);
assert.deepEqual(scenarios, ['steady', 'surge', 'jitter', 'outage']);
assert.equal(first.replicas.find((r) => r.id === 'AMS').applied, 0);
assert.ok(first.replicas.find((r) => r.id === 'ZRH').applied > 0);
console.log('Installed tarball: exports and deterministic outage passed.');
SMOKE
