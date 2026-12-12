import test from 'node:test';
import assert from 'node:assert/strict';
import {createIncidentLog, classifyCluster} from './incidents.mjs';

test('records offline and recovery transitions in order', () => {
  const log=createIncidentLog(['ZRH','FRA']);
  assert.deepEqual(log.record('ZRH',false),{sequence:1,id:'ZRH',type:'offline'});
  assert.deepEqual(log.record('ZRH',true),{sequence:2,id:'ZRH',type:'recovered'});
  assert.equal(log.read().length,2);
});
test('caps the history without losing monotonic event numbers',()=>{
  const log=createIncidentLog(['ZRH'],2);
  for(let i=0;i<4;i++)log.record('ZRH',i%2===1);
  assert.deepEqual(log.read().map(item=>item.sequence),[3,4]);
});
test('read returns a separate array and events are immutable',()=>{
  const log=createIncidentLog(['ZRH']);log.record('ZRH',false);
  const events=log.read();events.pop();assert.equal(log.read().length,1);assert.ok(Object.isFrozen(log.read()[0]));
});
test('clear resets history and sequence',()=>{
  const log=createIncidentLog(['ZRH']);log.record('ZRH',false);log.clear();assert.deepEqual(log.read(),[]);
  assert.equal(log.record('ZRH',true).sequence,1);
});
test('rejects unknown servers and malformed inputs',()=>{
  assert.throws(()=>createIncidentLog(['ZRH','ZRH']),RangeError);
  assert.throws(()=>createIncidentLog(['ZRH'],0),RangeError);
  const log=createIncidentLog(['ZRH']);assert.throws(()=>log.record('FRA',false),RangeError);
  assert.throws(()=>log.record('ZRH','false'),RangeError);
});
test('distinguishes healthy, degraded and unavailable clusters',()=>{
  const nodes=[{id:'ZRH',online:true},{id:'FRA',online:true}];
  assert.deepEqual(classifyCluster(nodes),{online:2,total:2,status:'healthy'});
  nodes[0].online=false;assert.deepEqual(classifyCluster(nodes),{online:1,total:2,status:'degraded'});
  nodes[1].online=false;assert.deepEqual(classifyCluster(nodes),{online:0,total:2,status:'unavailable'});
});
test('classification rejects empty and malformed nodes',()=>{
  assert.throws(()=>classifyCluster([]),RangeError);
  assert.throws(()=>classifyCluster([{id:'ZRH'}]),RangeError);
});
