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

test('jitter never allows a later batch to overtake the head of the queue',()=>{
  const s=M.create();
  M.setMode(s,'jitter');
  M.step(s);
  const r=s.replicas[2], head=r.queue[0];
  M.setMode(s,'steady');
  while(s.t+M.STEP<head.ready) M.step(s);
  assert.ok(r.queue.slice(1).some(batch=>batch.ready<=s.t),
    'fixture needs at least one later batch that is already deliverable');
  assert.equal(r.applied,0);
  assert.strictEqual(r.queue[0],head);
  assert.equal(r.lag,s.t-head.authored);
  M.step(s);
  assert.ok(r.applied>0);
});
test('an isolated replica logs one warning and one recovery per 5-second crossing',()=>{
  const s=run(M.create(),24);
  const r=s.replicas[2];
  M.setMode(s,'outage');
  while(r.lag<5000) M.step(s);
  assert.equal(r.lag,5000);
  const warning='Amsterdam exceeded 5s lag', recovery='Amsterdam back under 5s';
  assert.equal(s.events.filter(e=>e.title===warning).length,1);
  run(s,12);
  assert.equal(s.events.filter(e=>e.title===warning).length,1);
  M.setMode(s,'steady');
  run(s,90);
  assert.ok(r.lag<5000);
  assert.equal(s.events.filter(e=>e.title===recovery).length,1);
});
test('replay conserves writes and never moves backward through scenario changes',()=>{
  const s=M.create(271);
  for(const [mode,steps] of [['steady',32],['surge',42],['jitter',38],['outage',45],['steady',420]]){
    M.setMode(s,mode);
    for(let n=0;n<steps;n++){
      const previous=s.replicas.map(r=>r.applied);
      M.step(s);
      for(const [i,r] of s.replicas.entries()){
        assert.ok(r.applied>=previous[i]);
        assert.ok(r.applied<=s.lsn);
        assert.equal(pending(s,r),r.queue.reduce((total,batch)=>total+batch.left,0));
        assert.ok(r.applied-previous[i]<=Math.floor(r.cap*M.STEP/1000));
        assert.ok(r.queue.every((q,j)=>!j||r.queue[j-1].authored<q.authored));
      }
    }
  }
});

function mountDashboard(search=''){
  const elements=new Map();
  const el=id=>{
    if(!elements.has(id))elements.set(id,{
      dataset:{},clientWidth:700,clientHeight:180,disabled:false,
      listeners:{},setAttribute(){},
      addEventListener(name,callback){this.listeners[name]=callback},
      click(){if(!this.disabled)this.listeners.click()}
    });
    return elements.get(id);
  };
  const outage=el('outage'), steady=el('steady');
  outage.dataset.mode='outage';
  steady.dataset.mode='steady';
  let tick;
  const dashboard=vm.createContext({
    document:{getElementById:el,querySelectorAll:()=>[outage,steady]},
    window:{location:{search},addEventListener(){}},
    URLSearchParams,
    setInterval(fn){tick=fn}
  });
  for(const [,script] of markup.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)){
    vm.runInContext(script,dashboard);
  }
  return {el,outage,steady,tick:()=>tick()};
}

test('advance moves time five seconds at a time only while paused',()=>{
  const {el,outage,steady,tick}=mountDashboard();
  assert.equal(el('advance').disabled,true);
  assert.equal(el('elapsed').textContent,'T+00:00');
  el('pause').click();
  assert.equal(el('advance').disabled,false);
  outage.click();
  assert.match(el('nodes').innerHTML,/Offline/);
  el('advance').click();
  el('advance').click();
  assert.equal(el('elapsed').textContent,'T+00:10');
  tick();
  tick();
  assert.equal(el('elapsed').textContent,'T+00:10');
  assert.equal(el('run-state').textContent,'Paused');
  steady.click();
  assert.doesNotMatch(el('nodes').innerHTML,/Offline/);
  el('advance').click();
  assert.equal(el('elapsed').textContent,'T+00:15');
  el('pause').click();
  assert.equal(el('advance').disabled,true);
  tick();
  tick();
  assert.equal(el('elapsed').textContent,'T+00:16');
  el('reset').click();
  assert.equal(el('elapsed').textContent,'T+00:00');
  assert.equal(el('run-state').textContent,'Running');
  assert.equal(el('advance').disabled,true);
});

test('the Amsterdam replay link loads a paused, reproducible 45-second run',()=>{
  const {el,tick}=mountDashboard('?replay=amsterdam-outage');
  assert.equal(el('elapsed').textContent,'T+00:45');
  assert.equal(el('run-state').textContent,'Paused');
  assert.equal(el('peak').textContent,'11.5 s');
  assert.equal(el('worst').textContent,'1.5 s');
  assert.match(el('events').innerHTML,/T\+00:32[\s\S]*Amsterdam back under 5s/);
  assert.equal(el('advance').disabled,false);
  tick();
  tick();
  assert.equal(el('elapsed').textContent,'T+00:45');
  el('advance').click();
  assert.equal(el('elapsed').textContent,'T+00:50');
  el('replay').click();
  assert.equal(el('elapsed').textContent,'T+00:45');
  assert.equal(el('peak').textContent,'11.5 s');
});

test('unrecognized replay values leave the ordinary simulation running',()=>{
  const {el,tick}=mountDashboard('?replay=unknown');
  assert.equal(el('run-state').textContent,'Running');
  assert.equal(el('elapsed').textContent,'T+00:00');
  tick();
  tick();
  assert.equal(el('elapsed').textContent,'T+00:01');
  el('replay').click();
  assert.equal(el('run-state').textContent,'Paused');
  assert.equal(el('elapsed').textContent,'T+00:45');
});
