import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrafficMetrics, linePoints, smoothPath, areaPath, rollingRoutes} from './analytics.mjs';
const nodes = () => [{id:'ZRH', connections:0},{id:'FRA',connections:0},{id:'AMS',connections:0}];
test('routing and completion metrics match simulation state', () => {
  const n = nodes(), m = createTrafficMetrics(n.map(x=>x.id));
  m.reset(n); n[0].connections++; m.route('ZRH',n); n[0].connections++; m.route('ZRH',n); n[1].connections++; m.route('FRA',n);
  assert.equal(m.read().routed,3);
  assert.deepEqual(m.read().distribution.map(x=>x.value),[2,1,0]);
  n.forEach(x=>x.connections=Math.max(0,x.connections-1)); m.complete(2,n);
  assert.deepEqual(m.read().history.at(-1),{step:4,active:1,routed:3,completed:2});
});
test('history stays bounded and reset clears counters',()=>{
  const n=nodes(), m=createTrafficMetrics(n.map(x=>x.id),3);m.reset(n);
  for(let i=0;i<7;i++){n[0].connections++;m.route('ZRH',n)}
  assert.equal(m.read().history.length,3);n[0].connections=0;m.reset(n);
  assert.deepEqual(m.read().history,[{step:0,active:0,routed:0,completed:0}]);
  assert.equal(m.read().distribution[0].value,0);
});
test('snapshots and distributions are defensive copies',()=>{
 const n=nodes(),m=createTrafficMetrics(n.map(x=>x.id));m.reset(n);
 const read=m.read();read.history.length=0;read.distribution[0].value=999;
 assert.equal(m.read().history.length,1);assert.equal(m.read().distribution[0].value,0);
});
test('single chart point is valid and shows an endpoint',()=>{
 const points=linePoints([0]);assert.equal(points.length,1);assert.equal(points[0].x,588);assert.equal(points[0].y,148);
 assert.equal(smoothPath(points),'M588.00 148.00');assert.equal(areaPath(points),'M588.00 148.00 L588.00 160.00 L588.00 160.00 Z');
});
test('chart paths are smooth, bounded and have area baseline',()=>{
 const points=linePoints([0,5,2]);assert.equal(points.length,3);assert.equal(points[0].x,12);assert.equal(points[2].x,588);
 assert.equal(points[1].y,12);assert.match(smoothPath(points),/ C/);assert.match(areaPath(points),/ Z$/);
});
test('invalid metrics and chart inputs are rejected',()=>{
 assert.throws(()=>createTrafficMetrics(['ZRH','ZRH']),RangeError);
 assert.throws(()=>createTrafficMetrics(['ZRH'],1),RangeError);
 const n=nodes(),m=createTrafficMetrics(n.map(x=>x.id));
 assert.throws(()=>m.route('NOPE',n),RangeError);
 assert.throws(()=>m.complete(-2,n),RangeError);
 assert.throws(()=>linePoints([-1]),RangeError);
 assert.throws(()=>linePoints([0],20,10,6),RangeError);
});
test('rolling route count uses recorded history without treating totals as throughput',()=>{
 const samples=[0,1,2,2,3,4].map(routed=>({routed}));
 assert.deepEqual(rollingRoutes(samples,2),[0,1,2,1,1,2]);
 assert.deepEqual(rollingRoutes(samples,10),[0,1,2,2,3,4]);
 assert.throws(()=>rollingRoutes(samples,0),RangeError);
});
