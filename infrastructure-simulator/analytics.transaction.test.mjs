import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrafficMetrics} from './analytics.mjs';

const nodes = () => [{id: 'ZRH', connections: 0}, {id: 'FRA', connections: 0}];
const clone = value => structuredClone(value);

test('invalid route snapshots cannot increment counters or history', () => {
  const n = nodes(), metrics = createTrafficMetrics(n.map(node => node.id));
  metrics.reset(n);
  n[0].connections = 1;
  const before = clone(metrics.read());
  assert.throws(() => metrics.route('ZRH', [n[0], {...n[0]}]), RangeError);
  assert.deepEqual(metrics.read(), before);
  assert.deepEqual(metrics.route('ZRH', n), {step: 1, active: 1, routed: 1, completed: 0});
});

test('failed completion preserves counters, sequence, and history', () => {
  const n = nodes(), metrics = createTrafficMetrics(n.map(node => node.id));
  metrics.reset(n);
  const before = clone(metrics.read());
  assert.throws(() => metrics.complete(1, [{id: 'ZRH', connections: -1}, n[1]]), RangeError);
  assert.deepEqual(metrics.read(), before);
  assert.equal(metrics.complete(0, n).step, 1);
});

test('failed reset preserves previous routing metrics', () => {
  const n = nodes(), metrics = createTrafficMetrics(n.map(node => node.id));
  metrics.reset(n);
  n[0].connections = 1;
  metrics.route('ZRH', n);
  const before = clone(metrics.read());
  assert.throws(() => metrics.reset([{id: 'ZRH', connections: 0}]), RangeError);
  assert.deepEqual(metrics.read(), before);
  n[0].connections = 0;
  assert.deepEqual(metrics.reset(n), {step: 0, active: 0, routed: 0, completed: 0});
});

test('rejects malformed, missing, extra, duplicate, and unsafe nodes without mutation', () => {
  const n = nodes(), metrics = createTrafficMetrics(n.map(node => node.id));
  metrics.reset(n);
  const invalid = [null, {}, [n[0]], [n[0], n[0]], [n[0], {id: 'UNKNOWN', connections: 0}],
    [n[0], {id: 'FRA', connections: NaN}], [n[0], {id: 'FRA', connections: -1}],
    [{id: 'ZRH', connections: Number.MAX_SAFE_INTEGER}, {id: 'FRA', connections: 1}]];
  for (const input of invalid) {
    const before = clone(metrics.read());
    assert.throws(() => metrics.route('ZRH', input), RangeError);
    assert.deepEqual(metrics.read(), before);
  }
});

test('server IDs matching object prototype keys remain distinct', () => {
  const n = [{id: '__proto__', connections: 1}, {id: 'constructor', connections: 0}];
  const metrics = createTrafficMetrics(n.map(node => node.id));
  metrics.reset(n);
  metrics.route('__proto__', n);
  assert.deepEqual(metrics.read().distribution, [
    {id: '__proto__', value: 1}, {id: 'constructor', value: 0}
  ]);
  assert.throws(() => metrics.route('toString', n), RangeError);
});
