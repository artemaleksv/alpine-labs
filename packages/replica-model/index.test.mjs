import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { createSimulation, scenarios, setScenario, STEP_MS, stepSimulation } from '@artemaleksv/replica-model';

const html = await readFile(new URL('../../replica-observatory/index.html', import.meta.url), 'utf8');
const context = {};
const block = html.match(/<script id="replica-model">([\s\S]*?)<\/script>/)?.[1];
assert.ok(block, 'browser model must exist');
runInNewContext(block, context);
const browser = context.ReplicaModel;
const advance = (state, ticks) => {
  for (let i = 0; i < ticks; i++) stepSimulation(state);
};

test('package exports match the browser contract without leaking globals', () => {
  assert.equal(STEP_MS, browser.STEP);
  assert.deepEqual(scenarios, Array.from(browser.modes));
  assert.ok(Object.isFrozen(scenarios));
  assert.equal(globalThis.ReplicaModel, undefined);
});

test('package and browser states match at every tick for multiple seeds', () => {
  const phases = [['steady', 24], ['surge', 50], ['jitter', 40], ['outage', 24], ['steady', 420]];
  for (const seed of [0, 81, 271, 0xffffffff]) {
    const actual = createSimulation(seed);
    const expected = browser.create(seed);
    for (const [mode, ticks] of phases) {
      setScenario(actual, mode);
      browser.setMode(expected, mode);
      assert.equal(JSON.stringify(actual), JSON.stringify(expected));
      for (let tick = 0; tick < ticks; tick++) {
        assert.strictEqual(stepSimulation(actual), actual);
        browser.step(expected);
        assert.equal(JSON.stringify(actual), JSON.stringify(expected), `${seed}/${mode}/${tick}`);
      }
    }
  }
});

test('Amsterdam stops during outage and recovers while other replicas advance', () => {
  const state = createSimulation(81);
  advance(state, 24);
  const initial = state.replicas.map((replica) => replica.applied);
  setScenario(state, 'outage');
  advance(state, 24);
  const [zurich, frankfurt, amsterdam] = state.replicas;
  assert.equal(amsterdam.applied, initial[2]);
  assert.equal(amsterdam.down, true);
  assert.equal(amsterdam.throughput, 0);
  assert.ok(amsterdam.lag >= 5000);
  assert.ok(zurich.applied > initial[0]);
  assert.ok(frankfurt.applied > initial[1]);
  setScenario(state, 'steady');
  advance(state, 90);
  assert.equal(amsterdam.down, false);
  assert.ok(amsterdam.applied > initial[2]);
  assert.ok(amsterdam.lag < 3000);
  for (const replica of state.replicas) {
    assert.equal(state.lsn - replica.applied, replica.queue.reduce((sum, batch) => sum + batch.left, 0));
  }
});

test('invalid scenarios leave state unchanged and simulations remain independent', () => {
  const active = createSimulation(81);
  const idle = createSimulation(81);
  const snapshot = structuredClone(idle);
  assert.throws(() => setScenario(active, 'unknown'), RangeError);
  assert.deepEqual(active, snapshot);
  setScenario(active, 'surge');
  advance(active, 10);
  assert.deepEqual(idle, snapshot);
  assert.notDeepEqual(active, idle);
});
