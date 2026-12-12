import test from 'node:test';
import assert from 'node:assert/strict';
import { routePoints, routePath, packetPosition } from './traffic.mjs';

test('route paths follow exactly the topology link geometry', () => {
  assert.equal(routePath(0), 'M300 52 V76 H100 V110');
  assert.equal(routePath(1), 'M300 52 V76 H300 V110');
  assert.equal(routePath(2), 'M300 52 V76 H500 V110');
});
test('packets start at the balancer and finish at their chosen rack', () => {
  for (let i = 0; i < 3; i++) {
    assert.deepEqual(packetPosition(i, 0), { x: 300, y: 52 });
    assert.deepEqual(packetPosition(i, 1), { x: 100 + i * 200, y: 110 });
  }
});
test('movement follows route segments at constant speed', () => {
  assert.deepEqual(packetPosition(0, 24 / 258), { x: 300, y: 76 });
  assert.deepEqual(packetPosition(0, 224 / 258), { x: 100, y: 76 });
  assert.deepEqual(packetPosition(1, 24 / 58), { x: 300, y: 76 });
});
test('progress clamps to the valid interval', () => {
  assert.deepEqual(packetPosition(2, -1), { x: 300, y: 52 });
  assert.deepEqual(packetPosition(2, 2), { x: 500, y: 110 });
});
test('invalid route and progress values fail fast', () => {
  assert.throws(() => routePoints(-1), RangeError);
  assert.throws(() => routePoints(0.5), RangeError);
  assert.throws(() => packetPosition(0, NaN), RangeError);
});
