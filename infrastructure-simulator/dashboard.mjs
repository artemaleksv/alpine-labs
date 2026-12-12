import {renderTopology} from './topology.mjs';
import {createTrafficAnimator} from './traffic.mjs';
import {createBalancer} from './index.mjs';
const $=id=>document.getElementById(id);
const nodes=['ZRH','FRA','AMS'].map((id,i)=>({id,weight:3-i,connections:0,online:true}));
let pick=createBalancer();
const traffic=createTrafficAnimator($('topology'))
const views=nodes.map(n=>{const card=document.createElement('article');card.className='panel server';const title=document.createElement('h2');title.textContent=n.id;const count=document.createElement('output');const meter=document.createElement('progress');meter.max=1;meter.setAttribute('aria-label',n.id+' active connections');const toggle=document.createElement('button');toggle.addEventListener('click',()=>{n.online=!n.online;render()});card.append(title,count,meter,toggle);$('servers').append(card);return {count,meter,toggle}});
function render(){traffic.cancel();renderTopology($('topology'),nodes);const max=Math.max(1,...nodes.map(n=>n.connections));nodes.forEach((n,i)=>{const v=views[i];v.count.textContent=n.connections+' active';v.meter.max=max;v.meter.value=n.connections;v.toggle.textContent=n.online?'Take offline':'Restore';v.toggle.setAttribute('aria-label',v.toggle.textContent+' '+n.id);});}
$('strategy').addEventListener('change',()=>{pick=createBalancer($('strategy').value);$('status').textContent='Routing strategy changed';});
$('send').addEventListener('click',()=>{const id=pick(nodes);if(id===null){$('status').textContent='No available server';return;}nodes.find(n=>n.id===id).connections++;$('status').textContent='Request routed to '+id;render();traffic.play(nodes.findIndex(n=>n.id===id))});
$('complete').addEventListener('click',()=>{nodes.forEach(n=>n.connections=Math.max(0,n.connections-1));render()});
$('reset').addEventListener('click',()=>{nodes.forEach(n=>{n.connections=0;n.online=true});pick=createBalancer($('strategy').value);$('status').textContent='Simulation reset';render()});render();
