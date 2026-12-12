import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateOutages} from './chaos.mjs';
test('same seed reproduces the experiment', () => {
  assert.deepEqual(simulateOutages(['A','B'], {seed: 42}), simulateOutages(['A','B'], {seed: 42}));
});
test('zero probability keeps the cluster available', () => {
  const result = simulateOutages(['A'], {steps: 4, failureProbability: 0});
  assert.equal(result.availability, 1);
  assert.ok(result.samples.every(s => s.online === 1 && !s.events.length));
});
test('forced failures recover at the configured step', () => {
  const result = simulateOutages(['A'], {steps: 5, failureProbability: 1, recoverySteps: 2});
  assert.deepEqual(result.samples.map(s => s.online), [0,0,1,0,0]);
  assert.equal(result.availability, 0.2);
  assert.deepEqual(result.samples[2].events, [{id:'A', type:'recovered'}]);
});
test('rejects invalid configuration and duplicate IDs', () => {
  for (const options of [{seed:-1},{steps:0},{steps:10001},{failureProbability:NaN},{recoverySteps:0}]) assert.throws(() => simulateOutages(['A'], options), RangeError);
  assert.throws(() => simulateOutages(['A','A']), RangeError);
});
