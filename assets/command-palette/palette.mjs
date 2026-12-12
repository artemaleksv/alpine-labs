import {searchCommands} from './search.mjs';
const root=new URL('../../',import.meta.url);
const dialog=document.createElement('dialog');
dialog.className='command-palette';
dialog.setAttribute('aria-labelledby','command-title');
dialog.innerHTML='<h2 id="command-title">Find a tool</h2><label for="command-query">Search workspace</label><input id="command-query" autocomplete="off" placeholder="Search tools…"><p id="command-count" role="status"></p><div id="command-results"></div><button type="button" id="command-close">Close · Esc</button>';
document.body.append(dialog);
const input=dialog.querySelector('input'), results=dialog.querySelector('#command-results');
let previous;
function render(){
  const matches=searchCommands(input.value);
  results.replaceChildren(...matches.map(command=>{
    const a=document.createElement('a');
    a.href=new URL(command.path,root).href;
    a.textContent=command.title;
    return a;
  }));
  dialog.querySelector('#command-count').textContent=matches.length+' tools found';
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
