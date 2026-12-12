import {segmentLayout} from './segments.mjs';
export function renderSegments(primary,replica){
 const root=document.getElementById('wal-segments'), summary=document.getElementById('segment-summary');
 root.replaceChildren();
 if(primary===undefined){summary.textContent='Calculate to display segments.';return;}
 const m=segmentLayout(primary,replica,BigInt(document.getElementById('segment-size').value));
 summary.textContent='Primary segment '+m.primarySegment+' · Replica segment '+m.replicaSegment+' · '+m.omitted+' omitted segments';
 for(const id of m.ids){
 const cell=document.createElement('div');cell.className='wal-segment';
 if(id===null){cell.textContent='… '+m.omitted+' segments';cell.classList.add('wal-gap');root.append(cell);continue;}
 const title=document.createElement('strong');title.textContent='Segment '+id;cell.append(title);
 for(const [name,segment,offset] of [['Primary',m.primarySegment,m.primaryOffset],['Replica',m.replicaSegment,m.replicaOffset]]){
 if(id!==segment)continue;
 const label=document.createElement('span');label.textContent=name+' · '+offset.toLocaleString('en-US')+' bytes';
 const track=document.createElement('div');track.className='wal-track';
 const marker=document.createElement('span');marker.className='wal-marker '+name.toLowerCase();marker.style.left=Number(offset*10000n/m.size)/100+'%';track.append(marker);cell.append(label,track);
 }
 root.append(cell);
 }
}
