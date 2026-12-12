export function createBalancer(strategy='round-robin') {
  if (!['round-robin','least-connections','weighted-round-robin'].includes(strategy)) throw new RangeError('Unknown strategy');
  let cursor=0;
  return function select(nodes) {
    const available=nodes.filter(n=>n.online!==false);
    if (!available.length) return null;
    for(const n of available) {
      if(typeof n.id!=='string'||!Number.isSafeInteger(n.connections)||n.connections<0||!Number.isSafeInteger(n.weight)||n.weight<1||n.weight>1000) throw new RangeError('Invalid node');
    }
    if(strategy==='least-connections') return available.reduce((a,b)=>a.connections<=b.connections?a:b).id;
    const total=available.reduce((sum,n)=>sum+(strategy==='round-robin'?1:n.weight),0);
    let slot=cursor%total; cursor=(slot+1)%total;
    for(const n of available){slot-=strategy==='round-robin'?1:n.weight;if(slot<0)return n.id;}
  };
}
