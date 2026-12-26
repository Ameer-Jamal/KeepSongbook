// Exercise the isolated handlers with synthetic text, without opening Keep.
const fs=require('fs'), assert=require('node:assert/strict'), vm=require('vm');
const s=fs.readFileSync(__dirname+'/reader.js','utf8');
const events={}, lines=['Alpha','one','---','___',' مرحبا','two','===','Alpha','one'];
const nodes=lines.map(data=>({data,length:data.length,parentElement:{getClientRects:()=>[1]}}));
let clicked=0;
const ctx={
  document:{createTreeWalker:()=>{let i=0;return {nextNode:()=>nodes[i++]}}},
  NodeFilter:{SHOW_TEXT:4},window:{addEventListener:(k,f)=>events[k]=f},
  panel:{open:false},launch:{click:()=>clicked++},keep:true,editing:null,
  location:{hash:'#NOTE/1'},editor:()=>true
};
const chunk=(start,end)=>s.slice(s.indexOf(start),s.indexOf(end));
vm.runInNewContext(chunk('  function songStart','  function beginEdit')+
  chunk('  function splitSongs','  launch.onclick=')+
  chunk('  let suppressSharpS','  new ResizeObserver'),ctx);
for(const [i,n] of [0,4,7].entries()){
  const [node,offset]=ctx.songStart({innerText:lines.join('\n\n')},i);
  assert.equal(node,nodes[n]);
  assert.equal(offset,i===1?1:0);
}
function check(type,args,want){
  let canceled=false;
  events[type]({...args,preventDefault(){canceled=true},stopImmediatePropagation(){}});
  assert.equal(canceled,want);
}
check('keydown',{altKey:true,code:'KeyS'},true);
check('beforeinput',{inputType:'insertText',data:'ß'},true);
events.keyup();
check('beforeinput',{inputType:'insertText',data:'ß'},false);
check('keydown',{ctrlKey:true,shiftKey:true,code:'KeyY'},true);
check('keydown',{code:'KeyS'},false);
assert.equal(clicked,2);
for(const f of require('./manifest.json').content_scripts.flatMap(x=>x.js.concat(x.css)))assert(fs.existsSync(__dirname+'/'+f));
console.log('Passed shortcut, beforeinput, song offset and manifest checks');
