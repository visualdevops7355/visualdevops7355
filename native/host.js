// This script is bundled only into the local, trusted Velora interface.
window.VeloraHost=(()=>{
  const android=document.body.dataset.platform==='android';
  const $=s=>document.querySelector(s);
  let port,current=null,last='',serial=0,ready=!android,queuedLens;
  const send=data=>{
    if(!ready)return;
    if(android)port.postMessage(JSON.stringify(data));
    else window.veloraNative.send(data);
  };
  function flush(){
    if(!current||!ready)return;
    const main=$('main').getBoundingClientRect();
    const matches=$('#vMatches');
    const hide=!!$('dialog[open]')||!!(matches&&!matches.hidden)||current.problem;
    const prefs=VeloraData.settings();
    const message={
      kind:'draw',serial,profile:VeloraProfiles.current().id,
      tabs:current.list.map(t=>({key:t.key,url:t.url,muted:!!t.mute,sleep:!!t.sleep})),
      key:current.key,pair:current.pair,visible:!hide,
      bounds:[main.left/innerWidth,main.top/innerHeight,main.right/innerWidth,main.bottom/innerHeight],
      zoom:Math.max(70,Math.min(180,Number(prefs.zoom)||100))
    };
    const key=JSON.stringify(message);
    if(key===last&&!queuedLens)return;
    last=key;
    if(queuedLens){message.lens=queuedLens;queuedLens=undefined}
    send(message);
  }
  function receive(m){if(m&&typeof m.kind==='string')window.veloraEvent(m)}
  if(android){
    window.addEventListener('message',e=>{
      if(e.source!==null||e.data!=='velora-channel'||port||!e.ports[0])return;
      port=e.ports[0];
      port.onmessage=m=>receive(JSON.parse(m.data));
      ready=true;flush();
    });
  }else window.veloraNative.listen(receive);
  $('#toHome').onclick=()=>window.aster.action('home');
  const observe=new MutationObserver(flush);
  observe.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden','class']});
  new ResizeObserver(flush).observe($('main'));
  window.addEventListener('resize',flush);
  function find(){
    if(!current?.list.some(t=>t.key===current.key&&t.url))return;
    const dialog=document.createElement('dialog');
    dialog.innerHTML='<form><h2>Find in page</h2><input aria-label="Text to find" required maxlength="250" autofocus><button>Find next</button><button type="button">Close</button></form>';
    document.body.append(dialog);
    dialog.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const text=dialog.querySelector('input').value;
      dialog.close();flush();send({kind:'find',text});
    };
    dialog.querySelector('[type=button]').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    dialog.showModal();
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href]');
    if(link&&link.protocol==='https:'){
      e.preventDefault();
      link.closest('dialog')?.close();
      window.aster.action('open',link.href);
    }
  });
  return {
    render(list,key,pair,problem){current={list,key,pair,problem};flush()},
    reload(key){serial++;send({kind:'reload',key})},
    print(){flush();send({kind:'print'})},
    find,
    minimize(){send({kind:'minimize'})},
    exportFile(text,html){send({kind:'export',text,html})},
    lens(data){
      if(!data||data.length>6000000||current.list.length>=64)return;
      queuedLens=data;
      window.aster.action('open','https://lens.google.com/v3/upload?hl=en');
    }
  };
})();
