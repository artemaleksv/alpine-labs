const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const markup=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const ctx={};
vm.runInNewContext(markup.match(/<script id="replica-model">([\s\S]*?)<\/script>/)[1],ctx);
const M=ctx.ReplicaModel;
const run=(s,n)=>{for(let i=0;i<n;i++)M.step(s);return s};
const pending=(s,r)=>s.lsn-r.applied;
test('steady flows stay bounded and account for every write',()=>{
  const s=run(M.create(),500);
  for(const r of s.replicas){
    assert.ok(r.applied>0 && r.lag<3000);
    assert.equal(pending(s,r),r.queue.reduce((a,b)=>a+b.left,0));
  }
  assert.equal(s.history.length,121);
});
test('a write surge builds a backlog and steady mode drains it',()=>{
  const s=run(M.create(),30);
  M.setMode(s,'surge');run(s,50);
  const r=s.replicas[2], before=pending(s,r);
  assert.ok(before>5000);assert.ok(r.lag>5000);
  M.setMode(s,'steady');run(s,420);
  assert.ok(pending(s,r)<300 && r.lag<3000);
});
test('only Amsterdam stops replaying during link outage and it recovers',()=>{
  const s=run(M.create(),24);
  const initial=Array.from(s.replicas,r=>r.applied);
  M.setMode(s,'outage');run(s,24);
  assert.equal(s.replicas[2].applied,initial[2]);
  assert.ok(s.replicas[0].applied>initial[0]);
  assert.ok(s.replicas[1].applied>initial[1]);
  assert.ok(s.replicas[2].lag>5000);
  M.setMode(s,'steady');run(s,90);
  assert.ok(s.replicas[2].applied>initial[2] && s.replicas[2].lag<3000);
});
test('jitter increases measured lag; reset reproduces the same seeded run',()=>{
  const a=M.create(), b=M.create(), baseline=run(M.create(),80);
  M.setMode(a,'jitter');M.setMode(b,'jitter');run(a,80);run(b,80);
  assert.ok(a.peak>baseline.peak);
  assert.equal(JSON.stringify(a),JSON.stringify(b));
});
