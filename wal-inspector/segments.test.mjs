import test from 'node:test';import assert from 'node:assert/strict';import {segmentLayout} from './segments.mjs';
test('equal positions',()=>assert.equal(segmentLayout(0n,0n).ids.length,1));
test('boundary',()=>assert.equal(segmentLayout(16777216n,0n).primarySegment,1n));
test('replica ahead',()=>assert.equal(segmentLayout(0n,16777216n).replicaSegment,1n));
test('bounded uint64 range',()=>assert.equal(segmentLayout((1n<<64n)-1n,0n).ids.length,5));
test('offset',()=>assert.equal(segmentLayout(16777217n,0n).primaryOffset,1n));
test('custom size',()=>assert.equal(segmentLayout(1048576n,0n,1048576n).primarySegment,1n));

test('omitted count matches hidden segments in either direction',()=>{
 const size=16777216n;
 for(let gap=0n;gap<100n;gap++){
  for(const [a,b] of [[0n,gap*size],[gap*size,0n]]){
   const m=segmentLayout(a,b);
   assert.equal(BigInt(m.ids.filter(id=>id!==null).length)+m.omitted,gap+1n);
   assert.ok(m.ids.length<=7);
  }
 }
});
test('rejects invalid positions and segment sizes',()=>{
 for(const value of [-1n,1n<<64n,0])assert.throws(()=>segmentLayout(value,0n),RangeError);
 for(const size of [0n,3n*1048576n,2147483648n,16777216])assert.throws(()=>segmentLayout(0n,0n,size),RangeError);
});
test('maximum LSN retains exact segment and offset',()=>{
 const max=(1n<<64n)-1n;
 const m=segmentLayout(max,max);
 assert.equal(m.primarySegment*m.size+m.primaryOffset,max);
 assert.equal(m.replicaOffset,m.size-1n);
});
