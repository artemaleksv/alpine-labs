import {routePath} from './traffic.mjs';
const NS='http://www.w3.org/2000/svg';
export function renderTopology(svg,nodes,incident=null){
  const make=(tag,attrs={},label)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(label!==undefined)e.textContent=label;svg.append(e);return e;};
  svg.replaceChildren();
  svg.setAttribute('aria-label',nodes.map(n=>n.id+': '+(n.online?'online':'offline')+', '+n.connections+' active').join('; '));
  const label=(x,y,value)=>make('text',{x,y,fill:'#FDFDFD','font-size':14,'text-anchor':'middle'},value);
  make('rect',{x:230,y:12,width:140,height:40,rx:8,fill:'#191919',stroke:'#484848'});label(300,37,'Load balancer');
  nodes.forEach((n,i)=>{
    const x=100+i*200,color=n.online?'#739cff':'#777777';
    if(incident?.id===n.id){
      const marker=make('circle',{cx:x,cy:156,r:64,fill:'none',stroke:incident.online?'#76c6ad':'#cb8484','stroke-width':2,'stroke-opacity':.7,class:'incident-ring'});
      marker.setAttribute('aria-hidden','true');
    }
    make('path',{d:routePath(i),fill:'none',stroke:color,'stroke-width':2,'stroke-dasharray':n.online?'none':'5 5'});
    make('path',{d:'M'+(x-54)+' 128 l54 -25 54 25 -54 25 Z',fill:'#353535',stroke:'#484848'});
    make('path',{d:'M'+(x-54)+' 128 v55 l54 25 v-55 Z',fill:'#191919',stroke:'#484848'});
    make('path',{d:'M'+x+' 153 l54 -25 v55 l-54 25 Z',fill:'#242424',stroke:'#484848'});
    for(let j=0;j<3;j++)make('path',{d:'M'+(x-43)+' '+(145+j*13)+' l32 15',stroke:color,'stroke-width':2});
    if(!n.online)make('rect',{x:x-49,y:177,width:98,height:14,rx:3,fill:'#3d2528',opacity:.92});
    label(x,226,n.id+' · '+(n.online?'Online':'Offline'));label(x,244,n.connections+' active');
  });
}
