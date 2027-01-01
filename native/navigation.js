// Runs inside the tab model. The native side reports top-level HTTPS navigation.
window.veloraEvent = m=>{
  const t=by(m.key);
  if(m.kind==='open'){
    const url=VeloraData.clean(m.url);
    if(url)perform(selected.quiet?'quiet':'open',url);
    return;
  }
  if(m.kind==='action'){
    if(m.name==='location'){get('#url').focus();get('#url').select();return}
    if(m.name==='close'){perform('close',selected.key);return}
    if(m.name==='next'){perform('select',tabs[(tabs.indexOf(selected)+1)%tabs.length].key);return}
    if(m.name==='menu'){get('#more').click();return}
    if(m.name==='bookmark'){window.velShortcut?.('bookmark');return}
    if(m.name==='find'){window.VeloraHost.find();return}
    if(m.name==='dismiss'){
      const d=document.querySelector('dialog[open]');
      if(d)d.close();else if(selected.i)perform('back');else if(tabs.length>1)perform('close',selected.key);else window.VeloraHost.minimize();
      return;
    }
    if(['go','open','add','home','back','forward','reopen','reload'].includes(m.name))perform(m.name,m.url);
    return;
  }
  if(!t || !at(t) || (m.from&&at(t)!==m.from))return;
  if(m.kind==='failure'){
    t.problem='This page could not load. Check the address or connection, then reload.';
    draw();return;
  }
  if(m.kind==='page'){
    const url=VeloraData.clean(m.url);
    if(!url)return;
    if(at(t)!==url){
      if(m.replace)t.h[t.i]=url;
      else t.h.splice(++t.i,Infinity,url);
      if(!t.quiet)VeloraData.record('history',url);
    }
    t.prev=url;t.problem='';t.title=String(m.title||'').slice(0,140);
    draw();
  }
};
