import test from 'node:test';import assert from 'node:assert/strict';import {serverMetrics} from './server-metrics.mjs';
test('derives completed requests and traffic share',()=>{const m=serverMetrics([{id:'A',connections:2,online:true,weight:3},{id:'B',connections:1,online:false,weight:1}],[{id:'A',value:4},{id:'B',value:1}]);assert.equal(m[0].completed,2);assert.equal(m[0].share,80);assert.equal(m[1].online,false);assert.equal(m[1].completed,0);});
test('zero traffic has zero share',()=>assert.equal(serverMetrics([{id:'A',connections:0}],[])[0].share,0));
