import {linePoints, smoothPath, areaPath, rollingRoutes} from './analytics.mjs';

const NS = 'http://www.w3.org/2000/svg';
const COLORS = {active:'#739cff',routes:'#b49ae8'};

function element(tag, attributes={}, text) {
  const node=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attributes))node.setAttribute(key,String(value));
  if(text!==undefined)node.textContent=text;
  return node;
}

export function drawMetric(svg, values, title, color, gradientId) {
  svg.replaceChildren();
  svg.setAttribute('viewBox','0 0 600 160');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label',title+': '+values.at(-1)+' latest; '+values.length+' recorded samples');
  const defs=element('defs');
  const gradient=element('linearGradient',{id:gradientId,x1:0,y1:0,x2:0,y2:1});
  gradient.append(element('stop',{offset:'0%','stop-color':color,'stop-opacity':'.18'}),element('stop',{offset:'100%','stop-color':color,'stop-opacity':'0'}));
  defs.append(gradient);svg.append(defs);
  for(const y of [12,80,148])svg.append(element('line',{x1:12,y1:y,x2:588,y2:y,stroke:'#383838','stroke-width':1}));
  const points=linePoints(values);
  if(!points.length)return;
  svg.append(element('path',{d:areaPath(points,148),fill:'url(#'+gradientId+')'}));
  svg.append(element('path',{d:smoothPath(points),fill:'none',stroke:color,'stroke-width':3.5,'stroke-linecap':'round','stroke-linejoin':'round'}));
  const last=points.at(-1);
  svg.append(element('circle',{cx:last.x,cy:last.y,r:5.5,fill:color,stroke:'#090909','stroke-width':2}));
}

export function renderAnalytics(metrics){
  const history=metrics.history;
  const active=history.map(x=>x.active);
  const recent=rollingRoutes(history);
  drawMetric(document.getElementById('connections-chart'),active,'Active connections',COLORS.active,'active-fill');
  drawMetric(document.getElementById('routes-chart'),recent,'Routes per last ten recorded actions',COLORS.routes,'routes-fill');
  const last=history.at(-1);
  document.getElementById('active-caption').textContent=last.active+' active connections';
  document.getElementById('routes-caption').textContent=recent.at(-1)+' successful routes in the last ten recorded actions';
  document.getElementById('routed-total').textContent=metrics.routed+' routed';
  document.getElementById('completed-total').textContent=metrics.completed+' completed';
  const list=document.getElementById('distribution');
  list.replaceChildren();
  const max=Math.max(1,...metrics.distribution.map(x=>x.value));
  for(const item of metrics.distribution){
    const row=document.createElement('li');
    const label=document.createElement('span');
    label.textContent=item.id+' · '+item.value+' routed';
    const meter=document.createElement('progress');
    meter.max=max;meter.value=item.value;
    meter.setAttribute('aria-label',item.id+': '+item.value+' of '+metrics.routed+' total routes');
    row.append(label,meter);list.append(row);
  }
}
