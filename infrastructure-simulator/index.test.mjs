import test from 'node:test';
import assert from 'node:assert/strict';
import {createBalancer} from './index.mjs';
const nodes=[{id:'a',connections:4,weight:2},{id:'b',connections:1,weight:1}];
test('round robin cycles',()=>{const pick=createBalancer();assert.deepEqual(Array.from({length:4},()=>pick(nodes)),['a','b','a','b']);});
test('weighted allocation',()=>{const pick=createBalancer('weighted-round-robin');assert.deepEqual(Array.from({length:6},()=>pick(nodes)),['a','a','b','a','a','b']);});
test('least connections',()=>assert.equal(createBalancer('least-connections')(nodes),'b'));
test('offline and empty',()=>{const pick=createBalancer();assert.equal(pick([]),null);assert.equal(pick([{...nodes[0],online:false},nodes[1]]),'b');});
test('invalid input',()=>{assert.throws(()=>createBalancer('bad'));assert.throws(()=>createBalancer()([{...nodes[0],weight:0}]));});
