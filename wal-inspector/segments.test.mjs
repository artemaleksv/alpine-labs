import test from 'node:test';import assert from 'node:assert/strict';import {segmentLayout} from './segments.mjs';
test('equal positions',()=>assert.equal(segmentLayout(0n,0n).ids.length,1));
test('boundary',()=>assert.equal(segmentLayout(16777216n,0n).primarySegment,1n));
test('replica ahead',()=>assert.equal(segmentLayout(0n,16777216n).replicaSegment,1n));
test('bounded uint64 range',()=>assert.equal(segmentLayout((1n<<64n)-1n,0n).ids.length,5));
test('offset',()=>assert.equal(segmentLayout(16777217n,0n).primaryOffset,1n));
test('custom size',()=>assert.equal(segmentLayout(1048576n,0n,1048576n).primarySegment,1n));
