import {searchCommands} from './search.mjs';
const root=new URL('../../',import.meta.url);
const dialog=document.createElement('dialog');
dialog.className='command-palette';
dialog.setAttribute('aria-labelledby','command-title');
dialog.innerHTML='<div class="palette-heading"><div><span class="palette-eyebrow">ALPINE / LABS</span><h2 id="command-title">Find a tool.</h2></div><button type="button" id="command-close" aria-label="Close search">Esc</button></div><label for="command-query">Search workspace</label><input id="command-query" autocomplete="off" placeholder="Search tools…"><p id="command-count" role="status"></p><div id="command-results"></div><div class="palette-footer"><span>↑ ↓ Navigate</span><span>Enter Open</span></div>';
document.body.append(dialog);
const input=dialog.querySelector('input'), results=dialog.querySelector('#command-results');
let previous;
function render(){
  const matches=searchCommands(input.value);
  results.replaceChildren(...matches.map(command=>{
    const a=document.createElement('a');
    a.href=new URL(command.path,root).href;
    const title=document.createElement('strong');title.textContent=command.title;const detail=document.createElement('small');detail.textContent=command.keywords;const copy=document.createElement('span');copy.append(title,detail);const arrow=document.createElement('span');arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');a.append(copy,arrow);
    return a;
  }));
  dialog.querySelector('#command-count').textContent=matches.length+' tools found';if(!matches.length){const empty=document.createElement('p');empty.className='palette-empty';empty.textContent='No matching tools. Try replication, WAL or routing.';results.append(empty);}
}
function open(){if(dialog.open)return;previous=document.activeElement;input.value='';render();dialog.showModal();input.focus();}
input.addEventListener('input',render);
dialog.addEventListener('keydown',event=>{
  const links=[...results.querySelectorAll('a')], index=links.indexOf(document.activeElement);
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    if(!links.length)return;
    event.preventDefault();
    links[index<0?(event.key==='ArrowDown'?0:links.length-1):(index+(event.key==='ArrowDown'?1:-1)+links.length)%links.length].focus();
  }else if(event.key==='Enter'&&document.activeElement===input&&links.length){event.preventDefault();links[0].click();}
});
dialog.querySelector('#command-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>previous?.focus());
document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&!event.altKey){event.preventDefault();open();}});
document.querySelectorAll('[data-command-open]').forEach(button=>button.addEventListener('click',open));
