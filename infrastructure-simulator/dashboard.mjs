import {serverMetrics} from './server-metrics.mjs';
import {renderTopology} from './topology.mjs';
import {createTrafficAnimator} from './traffic.mjs';
import {createBalancer} from './index.mjs';
import {createTrafficMetrics} from './analytics.mjs';
import {renderAnalytics} from './charts.mjs';
import {createIncidentLog, classifyCluster} from './incidents.mjs';
const $=id=>document.getElementById(id);
const nodes=['ZRH','FRA','AMS'].map((id,i)=>({id,weight:3-i,connections:0,online:true}));
let pick=createBalancer();
const traffic=createTrafficAnimator($('topology'));
let highlightIncident=null;
const metrics=createTrafficMetrics(nodes.map(n=>n.id));
metrics.reset(nodes);
const incidents=createIncidentLog(nodes.map(n=>n.id));
const views=nodes.map(n=>{const card=document.createElement('article');card.className='panel server';const title=document.createElement('h2');title.textContent=n.id;const count=document.createElement('output');const meter=document.createElement('progress');meter.max=1;meter.setAttribute('aria-label',n.id+' active connections');const toggle=document.createElement('button');toggle.addEventListener('click',()=>{n.online=!n.online;highlightIncident={id:n.id,online:n.online};incidents.record(n.id,n.online);$('status').textContent=n.id+(n.online?' recovered; routing restored':' offline; routing excludes this server');render()});const detail=document.createElement('dl');detail.className='server-detail';const fields={};for(const [key,label] of [['state','Availability'],['routed','Routed'],['completed','Completed'],['share','Traffic share'],['weight','Routing weight']]){const dt=document.createElement('dt');dt.textContent=label;const dd=document.createElement('dd');fields[key]=dd;detail.append(dt,dd);}card.append(title,count,meter,detail,toggle);$('servers').append(card);return {count,meter,toggle,fields}});
function render(){traffic.cancel();renderTopology($('topology'),nodes,highlightIncident);highlightIncident=null;const max=Math.max(1,...nodes.map(n=>n.connections));nodes.forEach((n,i)=>{const v=views[i];v.count.textContent=n.connections+' active';v.meter.max=max;v.meter.value=n.connections;v.toggle.textContent=n.online?'Take offline':'Restore';v.toggle.setAttribute('aria-label',v.toggle.textContent+' '+n.id);});const snapshot=metrics.read();serverMetrics(nodes,snapshot.distribution).forEach((m,i)=>{const f=views[i].fields;f.state.textContent=m.online?'Online':'Offline';f.state.dataset.online=String(m.online);f.routed.textContent=String(m.routed);f.completed.textContent=String(m.completed);f.share.textContent=m.share.toFixed(1)+'%';f.weight.textContent=String(m.weight);});renderAnalytics(snapshot);renderIncidents();}
$('strategy').addEventListener('change',()=>{pick=createBalancer($('strategy').value);$('status').textContent='Routing strategy changed';});
$('send').addEventListener('click',()=>{const id=pick(nodes);if(id===null){$('status').textContent='No available server';return;}nodes.find(n=>n.id===id).connections++;metrics.route(id,nodes);$('status').textContent='Request routed to '+id;render();traffic.play(nodes.findIndex(n=>n.id===id))});
$('complete').addEventListener('click',()=>{const before=nodes.reduce((sum,n)=>sum+n.connections,0);nodes.forEach(n=>n.connections=Math.max(0,n.connections-1));const after=nodes.reduce((sum,n)=>sum+n.connections,0);metrics.complete(before-after,nodes);render()});
$('reset').addEventListener('click',()=>{nodes.forEach(n=>{n.connections=0;n.online=true});pick=createBalancer($('strategy').value);metrics.reset(nodes);incidents.clear();highlightIncident=null;$('status').textContent='Simulation reset';render()});render();

function renderIncidents(){
  const state=classifyCluster(nodes);
  const badge=$('cluster-health');
  badge.dataset.state=state.status;
  badge.textContent=state.status.toUpperCase()+' · '+state.online+'/'+state.total+' servers online';
  const feed=$('incident-feed');
  feed.replaceChildren();
  const events=incidents.read().slice().reverse();
  if(!events.length){const empty=document.createElement('li');empty.textContent='No simulated incidents recorded';feed.append(empty);return;}
  for(const event of events){
    const item=document.createElement('li');
    const status=document.createElement('span');
    status.className=event.type==='offline'?'incident-offline':'incident-recovered';
    status.textContent=event.type==='offline'?'OFFLINE':'RECOVERED';
    const detail=document.createElement('span');
    detail.textContent='Event '+event.sequence+' · '+event.id;
    item.append(status,detail);
    feed.append(item);
  }
}
