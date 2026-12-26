(() => {
  const keep = location.hostname === 'keep.google.com';
  const host = document.createElement('div');
  // Keep hides body siblings from assistive technology while a note is open.
  document.documentElement.append(host);
  const root = host.attachShadow({mode:'open'});
  const add = (parent, tag, text='') => {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  };
  add(root,'style',`
    :host{all:initial;direction:ltr}
    button,select,input{font:600 14px system-ui;color:inherit;background:#ffffff12;border:1px solid #8886;border-radius:9px;padding:8px 12px;cursor:pointer}
    button:hover,select:hover{border-color:#e3a947}
    #launch{position:fixed;right:22px;bottom:22px;z-index:2147483647;background:#ffcf71;color:#221b10;padding:12px 20px;border-radius:30px;box-shadow:0 3px 18px #0004}
    dialog{color-scheme:dark;--accent:#ffd07a;color:#f5f3ed;background:#121519;box-sizing:border-box;max-width:none;max-height:none;width:100vw;height:100dvh;border:none;margin:0;padding:12px 2vw 16px;font:14px system-ui}
    dialog[open]{display:flex;flex-direction:column}
    dialog.light{color-scheme:light;background:#fffbef;color:#242122;--accent:#934500}
    header{display:flex;gap:7px;flex-wrap:wrap;align-items:center;border-bottom:1px solid #8885;padding-bottom:10px;margin-bottom:14px}
    #songs{flex:1;min-width:155px;max-width:100%;font-size:17px;color:var(--accent)}
    input{width:130px;cursor:text}
    output{font-size:13px;opacity:.8}
    main{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}
    article{column-gap:2.2vw;column-rule:1px solid #8884;font:500 20px/1.27 system-ui;white-space:pre-wrap;overflow-wrap:anywhere}
    section{break-inside:avoid;padding-bottom:.53em}
    section:last-child{padding-bottom:0}
    section div{break-inside:avoid;text-align:start}
    .cue{color:var(--accent);font-weight:700}
  `);
  const launch = add(root,'button','♫  Songbook');
  launch.id='launch';
  if(keep) launch.textContent='♫ Open Songbook   ⌥S';
  const panel = add(root,'dialog');
  panel.setAttribute('aria-label','Songbook');
  const bar = add(panel,'header');
  const search = add(bar,'input');
  search.placeholder='Find lyrics…';
  search.type='search';
  const picker = add(bar,'select');
  picker.id='songs';
  picker.setAttribute('aria-label','Choose song');
  const button = (label,fn) => {
    const b=add(bar,'button',label);
    b.onclick=fn;
    return b;
  };
  button('←',()=>step(-1)).title='Previous song';
  button('→',()=>step(1)).title='Next song';
  const cols=add(bar,'select');
  cols.setAttribute('aria-label','Columns');
  ['Auto columns','1 column','2 columns','3 columns','4 columns','5 columns','6 columns'].forEach(s=>add(cols,'option',s));
  button('A−',()=>zoom(-1));
  button('A+',()=>zoom(1));
  button('Fit',()=>{manual=0;layout()});
  const stats=add(bar,'output');
  button('Light',e=>{e.target.textContent=panel.classList.toggle('light')?'Dark':'Light'});
  const full=button('Full screen',async()=>{
    try {
      if(document.fullscreenElement===host) await document.exitFullscreen();
      else await host.requestFullscreen();
    } catch {full.textContent='Use ⌃⌘F'}
  });
  document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement===host?'Window':'Full screen');
  button(keep?'Back to Keep  ·  ⌥S':'Close',()=>panel.close());
  const view=add(panel,'main');
  const sheet=add(view,'article');
  let songs=[],manual=0,size=20,last=0,route='';
  function layout(){
    if(!panel.open || !sheet.childElementCount)return;
    const height=view.clientHeight;
    const choices=cols.selectedIndex?[cols.selectedIndex]:Array.from({length:Math.min(6,Math.max(1,Math.floor(view.clientWidth/225)))},(_,i)=>i+1);
    let best=0,count=choices[0];
    sheet.style.height='auto';
    for(const n of choices){
      sheet.style.columnCount=n;
      let lo=9,hi=48;
      while(lo<hi){
        const mid=Math.ceil((lo+hi)/2);
        sheet.style.fontSize=mid+'px';
        if(sheet.scrollHeight<=height && sheet.scrollWidth<=view.clientWidth)lo=mid;
        else hi=mid-1;
      }
      if(lo>best){best=lo;count=n}
    }
    size=manual||Math.max(10,best);
    sheet.style.columnCount=count;
    sheet.style.fontSize=size+'px';
    stats.textContent=count+' col · '+size+'px'+(sheet.scrollHeight>height?' · scroll ↓':'');
  }
  function zoom(delta){manual=Math.max(10,Math.min(72,size+delta));layout()}
  function render(){
    sheet.replaceChildren();
    view.scrollTop=0;
    if(!picker.value){stats.textContent='No matches';return}
    last=Number(picker.value)-1;
    const song=songs[last];
    // Keep often puts a blank line between every pair of lyrics.
    const gaps=song.match(/\n+/g)||[];
    const doubled=gaps.length && gaps.filter(g=>g.length>1).length>gaps.length*.75;
    for(const verse of song.split(doubled?/\n{3,}/:/\n{2,}/)){
      const group=add(sheet,'section');
      for(const line of verse.split(/\n+/)){
        const row=add(group,'div',line);
        row.dir='auto';
        if(/^(?:\[?(?:verse|chorus|bridge|intro|outro|pre[- ]?chorus)\b|.*\b(?:capo|strum|fret|finger pick)\b|(?:[a-g][#b]?(?:min|maj|m|sus|dim|add)?\d*(?:\/[a-g])?[, |]*)+$)/i.test(line.trim()))row.className='cue';
      }
    }
    layout();
  }
  function filter(){
    picker.replaceChildren();
    songs.forEach((s,i)=>{
      if(!s.toLowerCase().includes(search.value.trim().toLowerCase()))return;
      const opt=add(picker,'option',(i+1)+'  ·  '+s.split('\n')[0].slice(0,60));
      opt.value=i+1;
      opt.selected=i===last;
    });
    if(picker.selectedIndex<0 && picker.length)picker.selectedIndex=0;
    render();
  }
  function step(d){
    if(!picker.length)return;
    picker.selectedIndex=(picker.selectedIndex+d+picker.length)%picker.length;
    render();
  }
  function editor(){
    if(!keep)return document.querySelector('textarea');
    // Clicking the launcher blurs the editor. Keep sets contenteditable=false
    // before click fires, but the rendered note body is still readable.
    return [...document.querySelectorAll('[role=combobox][contenteditable]')].filter(e=>e.offsetWidth && e.offsetHeight).at(-1);
  }
  function update(){
    if(route!==location.href){route=location.href;last=0;panel.close()}
    launch.hidden=keep && (!location.hash.includes('NOTE/') || !editor());
  }
  launch.onclick=()=>{
    const el=editor();
    if(!el)return;
    const raw=keep?el.innerText:el.value;
    songs=raw.replace(/\r/g,'').replace(/\u00a0/g,' ').replace(/^[ \t]+$/gm,'')
      .split(/^[ \t]*[-—–_=]{3,}[ \t]*$/m).map(s=>s.trim()).filter(Boolean);
    if(!songs.length){el.focus();return}
    search.value='';
    manual=0;
    panel.showModal();
    filter();
    picker.focus();
  };
  search.oninput=filter;
  picker.onchange=render;
  cols.onchange=layout;
  panel.onclose=()=>{if(document.fullscreenElement===host)document.exitFullscreen()};
  window.addEventListener('keydown',e=>{
    if(keep && e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey &&
       e.code==='KeyS' && !e.isComposing && (panel.open || !launch.hidden)){
      e.preventDefault();
      e.stopImmediatePropagation();
      if(!e.repeat){
        if(panel.open) panel.close();
        else launch.click();
      }
      return;
    }
    if(!panel.open)return;
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();panel.close()}
    else if(root.activeElement!==search && root.activeElement!==cols && ['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();step(e.key==='ArrowLeft'?-1:1);
    }
  },true);
  new ResizeObserver(layout).observe(view);
  update();
  if(keep)setInterval(update,600);
})();
