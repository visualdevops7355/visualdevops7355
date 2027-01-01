const $=s=>document.querySelector(s), {action,listen}=window.aster;
const el=(tag,text,cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const button=(text,fn,cls='')=>{const n=el('button',text,cls);n.onclick=fn;return n};
let state,timer;
function notice(msg){$('#toast').textContent=msg;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3500)}
listen('notice',notice);
listen('state',next=>{
  const previous=state?.current;state=next;
  const tab=state.list.find(t=>t.key===state.current);if(!tab)return;
  window.tabDesk?.paintTabs();window.refreshBar?.();
  if(previous!==state.current||document.activeElement!==$('#url'))$('#url').value=tab.url;
  $('#back').disabled=!tab.back;$('#forward').disabled=!tab.forward;
  $('#home').hidden=!!tab.url;$('#problem').hidden=!tab.error;$('#problem').textContent='Could not load page. '+(tab.error||'');
});
for(const key of ['add','back','forward','reload'])$('#'+key).onclick=()=>action(key);
for(const n of document.querySelectorAll('[data-url]'))n.onclick=()=>action('go',n.dataset.url);
let searching=false;
function radiate(){
 const form=$('#search');form.classList.remove('pulse');void form.offsetWidth;form.classList.add('pulse');
 setTimeout(()=>form.classList.remove('pulse'),800)
}
for(const key of ['location','search'])$('#'+key).onsubmit=e=>{
 e.preventDefault();const f=e.target.querySelector('input'),term=f.value.trim();
 if(!term){f.value='';f.focus();return}
 if(searching)return;
 f.blur();
 if(key==='location'){action('go',term);return}
 searching=true;radiate();
 setTimeout(()=>{searching=false;action('go',term)},matchMedia('(prefers-reduced-motion: reduce)').matches?0:460)
};
;(()=>{
 const dialog=$('#visual'),form=$('#lensForm'),photoStatus=$('#photoStatus'),canvas=$('#media canvas'),video=$('#media video'),camera=$('#fromCamera'),native=window.AsterAlerts;
 let stream,seq=0;
 function stop(){
  stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;camera.textContent='◉  Camera'
 }
 function reset(){
  seq++;stop();photoStatus.replaceChildren();
  form.hidden=true;form.reset();canvas.hidden=true;canvas.width=1;canvas.height=1;
  $('#media').classList.remove('filled');$('#galleryFile').value='';$('#shotFile').value='';
 }
 $('#camera').onclick=()=>{reset();dialog.showModal()};
 $('#dismiss').onclick=()=>dialog.close();
 dialog.onclose=()=>{reset();native?.clearShot()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)reset()});
 $('#fromDisk').onclick=()=>{reset();$('#galleryFile').click()};
 camera.onclick=async()=>{
  if(stream){if(video.videoWidth){show(video,video.videoWidth,video.videoHeight);stop()}return}
  reset();
  if(native||/Android|iPhone|iPad/i.test(navigator.userAgent)||!navigator.mediaDevices?.getUserMedia){$('#shotFile').click();return}
  const n=seq;
  try{
   const live=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   if(n!==seq){live.getTracks().forEach(t=>t.stop());return}
   stream=live;video.srcObject=live;video.hidden=false;$('#media').classList.add('filled');camera.textContent='Capture'
  }catch{if(n===seq)photoStatus.textContent='Camera unavailable. Allow camera access or upload an image.'}
 };
 for(const input of [$('#galleryFile'),$('#shotFile')])input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  if(file.size>25000000||!/^image\/(jpeg|jpg|png|webp|heic|heif|avif|gif|bmp)$/i.test(file.type)){
   photoStatus.textContent='Use a supported photo under 25 MB, such as JPEG or PNG.';native?.clearShot();return
  }
  const n=seq,src=URL.createObjectURL(file),img=new Image();
  try{img.src=src;await img.decode();if(n===seq)show(img,img.naturalWidth,img.naturalHeight)}
  catch{if(n===seq)photoStatus.textContent='Could not read this photo. Try a JPEG or PNG.'}
  finally{URL.revokeObjectURL(src);native?.clearShot()}
 };
 function show(src,w,h){
  const ratio=Math.min(1,1440/Math.max(w,h));
  canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(src,0,0,canvas.width,canvas.height);
  canvas.hidden=false;$('#media').classList.add('filled');
  const n=seq;
  if(native)form.hidden=false;
  else canvas.toBlob(blob=>{
   if(seq!==n)return;
   if(!blob){photoStatus.textContent='Could not prepare the photo. Choose another one.';return}
   const transfer=new DataTransfer();transfer.items.add(new File([blob],'search.jpg',{type:'image/jpeg'}));$('#uploadImage').files=transfer.files;form.hidden=false;
  },'image/jpeg',.86);
 }
 form.onsubmit=e=>{
  if(canvas.hidden){e.preventDefault();return}
  if(native){e.preventDefault();native.searchPhoto(canvas.toDataURL('image/jpeg',.86).split(',')[1])}
  form.classList.add('sending');setTimeout(()=>form.classList.remove('sending'),900)
 }
})();
$('#url').onfocus=e=>e.target.select();
action('ready');

;(()=>{
const key=VeloraProfiles.field('aster-home-v2'),colors=['#cbb7ff','#a5f4dd','#ffc99e'],alarms=window.AsterAlerts;
let prefs={name:key==='aster-home-v2'?'':VeloraProfiles.current().name,theme:0,links:Array.from(document.querySelectorAll('[data-url]'),a=>({name:a.textContent.split(' ↗')[0],url:a.dataset.url})),tasks:[]};
try{prefs=JSON.parse(localStorage.getItem(key))||prefs}catch{}
const dialog=el('dialog');dialog.id='prefs';document.body.append(dialog);
const when=at=>new Date(at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const chronological=()=>prefs.tasks.slice().sort((a,b)=>Number(a.done)-Number(b.done)||a.at-b.at);
const localTime=at=>{const d=new Date(at);return new Date(at-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
function save(){
 try{localStorage.setItem(key,JSON.stringify(prefs))}catch{notice('Could not save on this device.')}
 VeloraProfiles.sync();home();
}
function row(item,kind,editing){
 const line=el('div','','item'+(item.done?' done':''));
 const task=kind===2;
 if(task){line.dataset.task=item.id;const mark=button(item.done?'✓':'◯',()=>{item.done=!item.done;save();if(editing){panel(2);if(item.done)dialog.querySelector('[data-task="'+item.id+'"]')?.classList.add('finished')}});mark.setAttribute('aria-label',item.done?'Reopen reminder':'Mark done');line.append(mark)}
 const name=el('span',item.name);
 name.append(el('small',task?when(item.at):new URL(item.url).host,task&&!item.done&&item.at<=Date.now()?'due':''));
 line.append(name);
 if(editing)line.append(button('Edit',()=>panel(kind,item)),button('Delete',()=>{
  const list=task?prefs.tasks:prefs.links;list.splice(list.indexOf(item),1);save();panel(kind)
 }));
 return line
}
const wallpaper=(()=>{
 const sky=$('.sky'),profile=VeloraProfiles.current().id;
 const art=(group,id,name)=>({group,id,name,bg:'url("wall-'+id+'.svg")'});
 const choices=[
  ...['Lavender','Mint','Peach'].map((name,i)=>({group:'Classics',id:'classic'+i,name,bg:'url("sky.svg")',filter:['none','hue-rotate(-65deg)','hue-rotate(38deg) saturate(1.3)'][i]})),
  ...[['pine','Pine Mist'],['dawn','Rose Valley'],['jade','Jade Hills']].map(t=>art('Nature',...t)),
  ...[['tide','Blue Hour'],['reef','Sea Glass'],['pearl','Pearl Bay']].map(t=>art('Ocean',...t)),
  ...[['luna','Moonlight'],['aurora','Northern Lights'],['orbit','Saturn']].map(t=>art('Night',...t)),
  {group:'Minimal',id:'lilac',name:'Soft Lilac',bg:'radial-gradient(ellipse at 10% 95%,#afa7da,transparent 62%),radial-gradient(ellipse at 95% 40%,#8c6d9d,transparent 60%),#21294a'},
  {group:'Minimal',id:'sage',name:'Eucalyptus',bg:'radial-gradient(ellipse at 15% 60%,#679c8f,transparent 65%),radial-gradient(ellipse at 100% 100%,#abc2a2,transparent 70%),#0c2735'},
  {group:'Minimal',id:'sand',name:'Soft Sand',bg:'radial-gradient(ellipse at 85% 90%,#e6bb98,transparent 67%),linear-gradient(140deg,#30273c,#97676f)'},
  {group:'Coding',id:'code',name:'Midnight Code',bg:'url("wall-code.webp")'},
  {group:'Coding',id:'grid',name:'Deep Grid',bg:'linear-gradient(#afdcff14 1px,transparent 1px),linear-gradient(90deg,#afdcff14 1px,transparent 1px),radial-gradient(ellipse at 60% 20%,#224d61,#080e20)',size:'42px 42px,42px 42px,cover'}
 ];
 let db,photos=[],ready=false;
 function openDB(){
  if(!db)db=new Promise((resolve,reject)=>{
   const r=indexedDB.open('velora-backgrounds',1);
   r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'}).createIndex('owner','owner');
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
  });return db
 }
 async function transact(fn,mode='readwrite'){
  const base=await openDB();
  return new Promise((resolve,reject)=>{
   const tx=base.transaction('photos',mode),r=fn(tx.objectStore('photos'));
   tx.oncomplete=()=>resolve(r?.result);tx.onabort=()=>reject(tx.error)
  })
 }
 const decorate=p=>({...p,group:'My photos',url:URL.createObjectURL(p.blob)});
 const init=transact(s=>s.index('owner').getAll(profile),'readonly').then(rows=>{photos=rows.map(decorate);ready=true;paint()}).catch(()=>{});
 window.purgeVeloraPhotos=async owner=>{
  try{const ids=await transact(s=>s.index('owner').getAllKeys(owner),'readonly');await transact(s=>{ids.forEach(id=>s.delete(id))})}catch{}
 };
 const all=()=>choices.concat(photos);
 const current=()=>all().find(a=>a.id===prefs.wall)||choices[prefs.theme]||choices[0];
 function fill(n,a){
  n.style.backgroundImage=a.url?'url("'+a.url+'")':a.bg;
  n.style.backgroundSize=a.size||'cover';n.style.backgroundPosition='center';
  n.style.filter=a.filter||'none'
 }
 function paint(){
  const a=current();if(sky.dataset.wall===a.id)return;
  fill(sky,a);sky.dataset.wall=a.id;sky.classList.toggle('dimmed',a.group==='My photos'||a.id==='code');
  if(sky.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)sky.animate([{opacity:.55},{opacity:1}],{duration:400})
 }
 function open(){
  dialog.querySelector('form').remove();
  const box=dialog.querySelector('section');box.className='walls';
  box.innerHTML='<div class="wallHero"><div></div><strong></strong></div><div class="wallTools"><button id="addWall">＋ Upload photo</button><input type="file" id="wallFile" accept="image/*" hidden><button class="primary" id="applyWall">Apply</button></div><small id="wallStatus" role="status">Personal photos stay in this profile on this device.</small><div class="wallChips"></div><div class="wallGrid"></div>';
  const status=$('#wallStatus'),input=$('#wallFile'),grid=$('.wallGrid'),chips=$('.wallChips');
  let group='All',pick=current(),tone=prefs.accent??VeloraProfiles.current().accent??(prefs.theme||'auto');
  const swatches=el('div','','accents'),caption=el('span','Accent colour','accentTitle');
  $('.wallTools').before(caption,swatches);
  const labels=['Lavender','Mint','Peach','Sky','Rose','Honey'];
  function tint(){
   const color=VeloraProfiles.accentFor(VeloraProfiles.current(),{wall:pick.id,accent:tone});
   box.style.setProperty('--accent',color);
   caption.textContent='Accent colour · '+(tone==='auto'?'Automatic':labels[tone]);
   Array.from(swatches.children).forEach((b,i)=>{
    const selected=tone===(i?i-1:'auto');b.setAttribute('aria-pressed',String(selected));if(i)b.textContent=selected?'✓':''
   })
  }
  ['Auto',...labels].forEach((name,i)=>{
   const b=button(i?'':'Auto',()=>{tone=i?i-1:'auto';tint()});b.title=name;b.setAttribute('aria-label',name);
   if(i)b.style.setProperty('--swatch',VeloraProfiles.accents[i-1]);swatches.append(b)
  });
  function render(){
   if(!box.isConnected)return;
   tint();fill($('.wallHero div'),pick);$('.wallHero strong').textContent=pick.name+(pick.id===current().id?'  ✓':'');
   chips.replaceChildren();grid.replaceChildren();
   for(const title of ['All','My photos','Coding','Nature','Ocean','Night','Minimal','Classics']){
    const b=button(title,()=>{group=title;render()},group===title?'primary':'');
    b.setAttribute('aria-pressed',String(group===title));chips.append(b)
   }
   const list=group==='All'?[choices[15],choices[3],choices[10],choices[7],...all().filter(a=>!['code','pine','aurora','reef'].includes(a.id))]:all().filter(a=>a.group===group);
   if(!list.length)grid.append(el('p','Use Upload photo to add your first background.'));
   for(const a of list){
    const tile=button('',()=>{pick=a;render();dialog.scrollTop=0},'wallTile');
    tile.setAttribute('aria-pressed',String(a.id===pick.id));
    const image=el('i','');fill(image,a);
    tile.append(image,el('span',(pick.id===a.id?'✓ ':'')+a.name));grid.append(tile)
   }
   box.querySelector('.discard')?.remove();
   if(pick.url){
    const remove=button('Remove photo',async()=>{
     if(remove.textContent==='Remove photo'){remove.textContent='Confirm removal';return}
     try{
      await transact(s=>s.delete(pick.id));
      if(pick.id===current().id){delete prefs.wall;save()}
      photos=photos.filter(x=>x.id!==pick.id);URL.revokeObjectURL(pick.url);pick=current();render()
     }catch{status.textContent='Could not remove this photo.'}
    },'discard');chips.before(remove)
   }
  }
  $('#applyWall').onclick=()=>{
   try{VeloraProfiles.store(key,{...prefs,wall:pick.id,accent:tone});prefs.wall=pick.id;prefs.accent=tone;VeloraProfiles.paint();dialog.close();notice('Wallpaper and accent applied')}
   catch{status.textContent='Could not save this selection.'}
  };
  $('#addWall').onclick=()=>input.click();
  input.onchange=async()=>{
   const f=input.files[0];if(!f)return;input.value='';
   if(f.size>25000000||!/^image\/(jpeg|jpg|webp|png|avif|heic|heif|gif|bmp)$/i.test(f.type)){status.textContent='Choose a photo under 25 MB, such as JPG, WebP or PNG.';return}
   await init;if(!ready){status.textContent='Enable browser storage to save photos.';return}
   const src=URL.createObjectURL(f),img=new Image();
   const add=box.querySelector('#addWall');add.disabled=true;status.textContent='Preparing photo…';
   try{
    img.src=src;await img.decode();
    const c=el('canvas',''),r=Math.min(1,2560/Math.max(img.naturalWidth,img.naturalHeight));
    c.width=Math.max(1,Math.round(img.naturalWidth*r));c.height=Math.max(1,Math.round(img.naturalHeight*r));
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/webp',.92));if(!blob)throw Error();
    const row={owner:profile,id:'photo-'+crypto.getRandomValues(new Uint32Array(3)).join('-'),name:f.name.replace(/\.[^.]+$/,'').slice(0,42)||'My photo',blob};
    await transact(s=>s.put(row));pick=decorate(row);photos.unshift(pick);group='My photos';
    status.textContent='Saved to My photos. Tap Apply to use it.';render();
   }catch{status.textContent='Photo unavailable. Check storage or try another JPG or PNG.'}
   finally{URL.revokeObjectURL(src);add.disabled=false}
  };
  render();init.then(()=>{if(ready&&box.isConnected&&pick.id.startsWith('classic')&&prefs.wall?.startsWith('photo-')){pick=current();render()}});
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0
 }
 return {paint,open}
})();

function home(){
 const hour=new Date().getHours(),person=VeloraProfiles.current();
 const greeting=person?.greeting===undefined?prefs.name:(person.greeting||person.name);
 $('#welcome').textContent=greeting?'Good '+(hour<12?'morning':hour<17?'afternoon':'evening')+', '+greeting:'';
 document.body.style.setProperty('--accent',VeloraProfiles.accentFor(person||{},prefs));
 wallpaper.paint();
 const links=$('.links');links.replaceChildren();
 prefs.links.forEach((a,i)=>{
 const b=button('',()=>action('go',a.url));b.style.animationDelay=(i*45)+'ms';
 b.append(el('i',Array.from(a.name)[0].toUpperCase()),el('span',a.name));links.append(b)
 });
 if(prefs.links.length<12){const plus=button('',()=>panel(1));plus.append(el('i','＋'),el('span','Add link'));links.append(plus)}
 renderAgenda();
}
let dueTimer,seenDue=new Set();
function renderAgenda(){
 clearTimeout(dueTimer);
 const agenda=$('#agenda'),active=chronological().filter(t=>!t.done),now=Date.now();
 const due=active.filter(t=>t.at<=now),next=active.find(t=>t.at>now);
 const fresh=due.some(t=>!seenDue.has(t.id+':'+t.at));
 if(!document.hidden)seenDue=new Set(due.map(t=>t.id+':'+t.at));
 if(next)dueTimer=setTimeout(renderAgenda,Math.min(2147483600,next.at-now+30));
 let open=agenda.querySelector('button');
 if(!open){
  open=button('',()=>panel(2));agenda.append(open);
  open.setAttribute('aria-describedby','taskPeek');
  open.setAttribute('aria-haspopup','dialog');
  agenda.append(el('div','','peekWrap'));
 }
 open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10a7 7 0 0 1 14 0v4l2 4H3l2-4zM10 21q2 2 4 0"/></svg>Reminders';
 if(active.length)open.append(el('span',String(active.length),'count'));
 const peek=el('div','','peekCard');peek.id='taskPeek';peek.setAttribute('role','tooltip');
 peek.append(el('strong',active.length?'Upcoming reminders':'No pending reminders'));
 if(!active.length)peek.append(el('small','Tap Reminders to add one.'));
 for(const task of active){
  const line=el('div','','peekLine'),late=task.at<=now;
  line.append(el('b',task.name),el('small',(late?'Due · ':'')+when(task.at),late?'due':''));
  peek.append(line)
 }
 agenda.querySelector('.peekWrap').replaceChildren(peek);
 agenda.classList.toggle('isDue',due.length>0);
 if(fresh&&!document.hidden){
  agenda.classList.remove('ringing');void agenda.offsetWidth;agenda.classList.add('ringing');
  if(dialog.open&&dialog.querySelector('input[type="datetime-local"]')){
   for(const task of due)dialog.querySelector('[data-task="'+task.id+'"]')?.classList.add('dueNow')
  }
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderAgenda()});
function panel(k=1,item=null){
 dialog.innerHTML='<div class="row"><h2>Customize home</h2><button aria-label="Close">✕</button></div><nav></nav><form><label><span></span><input name="title" autocomplete="off"></label><p class="warn" role="alert"></p><button class="primary" type="submit"></button></form><section></section>';
 dialog.querySelector('.row button').onclick=()=>dialog.close();
 if(k===2){
  dialog.querySelector('h2').textContent=item?'Edit reminder':'Reminders';
  dialog.querySelector('nav').remove();
 }else [['Links',1],['Wallpapers',3]].forEach(([label,id])=>dialog.querySelector('nav').append(button(label,()=>panel(id),id===k?'primary':'')));
 if(k===3)return wallpaper.open();
 const form=dialog.querySelector('form'),title=form.querySelector('input'),warn=form.querySelector('p'),submit=form.querySelector('button');
 title.maxLength=[28,24,80][k];title.required=true;title.value=item?.name||'';
 form.querySelector('span').textContent=['Your name','Shortcut name','Remind me to'][k];
 title.placeholder=['Vishal','College portal','Revise Java arrays'][k];
 const label=el('label',['Accent colour','Website address','Date and time'][k]);const field=el('input');
 if(k===1){field.type='text';field.inputMode='url';field.placeholder='example.com';field.value=item?.url||'';field.required=true}
 if(k===2){field.type='datetime-local';field.required=true;field.value=localTime(item?.at||Date.now()+3600000)}
 label.append(field);warn.before(label);
 submit.textContent=item?'Save changes':k===1?'Add link':'Set reminder';
 const section=dialog.querySelector('section');
 if(k===2){
 const info=el('p',alarms?.enabled()?'Notifications are on. Delivery may be delayed. Reopen Velora after restarting your phone.':'Reminders appear on Home in this browser. Phone alerts are available in the Android app.');
 section.append(info);
 if(alarms&&!alarms.enabled())section.append(button('Enable alerts',()=>alarms.enable()));
 }
 if(k)(k===1?prefs.links:chronological()).forEach(t=>section.append(row(t,k,true)));
 form.onsubmit=e=>{
  e.preventDefault();const name=title.value.trim();const fail=s=>warn.textContent=s;
  if(!name)return fail('Please enter a name.');
  const list=k===1?prefs.links:prefs.tasks;
  if(!item&&list.length>=(k===1?12:30))return fail('Remove an entry to add another.');
  const record={name};
  if(k===1){
   try{
    const raw=field.value.trim();if(!raw||/\s/.test(raw))throw Error();
    const url=new URL(/^[a-z][\w+.-]*:/i.test(raw)?raw:'https://'+raw);
    if(url.protocol!=='https:'||url.username||url.password||!url.hostname.includes('.'))throw Error();
    record.url=url.href;
   }catch{return fail('Enter a valid HTTPS website, such as github.com.')}
  }else{
   record.at=new Date(field.value).getTime();
   if(!(record.at>Date.now()))return fail('Choose a future date and time.');
   record.id=item?.id||Math.floor(Math.random()*2000000000)+1;record.done=false;
   if(!alarms?.enabled())alarms?.enable()
  }
  if(item)Object.assign(item,record);else list.push(record);
  save();dialog.close();notice(k===1?'Shortcut saved':'Reminder saved')
 };
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
const tray=$('#agenda');
tray.addEventListener('pointerenter',()=>tray.classList.remove('dismissPeek'));
tray.addEventListener('focusin',()=>{if(!dialog.open)tray.classList.remove('dismissPeek')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')tray.classList.add('dismissPeek')});
window.addEventListener('profilepaint',home);
$('#customize').onclick=()=>panel();
window.openWallpapers=()=>panel(3);
window.saveSpeedDial=(url,name)=>{
 if(prefs.links.some(x=>x.url===url))return 'Already on Home';
 if(prefs.links.length>=12)return 'Home has 12 shortcuts. Remove one first.';
 prefs.links.push({name:name.slice(0,24),url});save();return 'Added to Home'
};
home();VeloraProfiles.sync();
setInterval(()=>{if(!document.hidden&&!dialog.open)home()},60000);
})();

;(()=>{
const h=$('#hours'),m=$('#minutes'),s=$('#seconds'),digital=$('#digital');
let timerId;
function tick(){
 clearTimeout(timerId);
 const now=new Date(),sec=now.getSeconds()+now.getMilliseconds()/1000,min=now.getMinutes()+sec/60,hr=now.getHours()+min/60;
 for(const [hand,deg] of [[s,sec*6],[m,min*6],[h,hr*30]]){
 hand.style.transform='rotate('+deg+'deg)';
 if(hand.animate){
 hand.getAnimations().forEach(a=>a.cancel());
 hand.animate([{transform:hand.style.transform},{transform:'rotate('+(deg+(hand===s?360:hand===m?6:0.5))+'deg)'}],{duration:60000,fill:'forwards',easing:hand===s&&matchMedia('(prefers-reduced-motion: reduce)').matches?'steps(60)':'linear'})
 }}
 $('#clock').textContent=now.toLocaleDateString('en-GB',{weekday:'long'})+' · '+now.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
 digital.textContent=now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
 timerId=setTimeout(tick,60000-(now.getTime()%60000)+20)
}
tick();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
const storage=VeloraProfiles.field('aster-weather-v1'),places=[['Delhi',28.61,77.21],['Lucknow',26.85,80.95],['Mumbai',19.08,72.88],['Bengaluru',12.97,77.59]];
let city=places[0],serial=0,updated=0,queryId=0;
try{city=JSON.parse(localStorage.getItem(storage))||city}catch{}
const popup=el('dialog');popup.id='cities';document.body.append(popup);
popup.innerHTML='<div class="row"><h2>Weather</h2><button aria-label="Close">×</button></div><p id="stamp"></p><form><input required minlength="2" maxlength="80" placeholder="Search a city" aria-label="City"><button>Find</button></form><p id="cityHint">Choose a city or search worldwide.</p><div id="choices"></div><button id="refreshWx">Refresh weather</button><p>Open-Meteo receives your search or selected city coordinates. No GPS needed.</p>';
popup.querySelector('button').onclick=()=>popup.close();
function choose(c){
 city=c;try{localStorage.setItem(storage,JSON.stringify(c))}catch{}
 popup.close();refresh()
}
function choices(list){$('#choices').replaceChildren(...list.map(c=>button(c[3]||c[0],()=>choose(c),'choice')))}
$('#weatherCity').onclick=()=>{
 queryId++;choices(places);$('#cityHint').textContent='Choose a city or search worldwide.';popup.querySelector('input').value='';popup.showModal()
};
$('#refreshWx').onclick=()=>{popup.close();refresh()};
async function json(url){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
 try{const r=await fetch(url,{signal:ctrl.signal,credentials:'omit'});if(!r.ok)throw Error();return await r.json()}finally{clearTimeout(timer)}
}
popup.querySelector('form').onsubmit=async e=>{
 e.preventDefault();const id=++queryId,name=popup.querySelector('input').value.trim();
 const hint=$('#cityHint');hint.textContent='Finding cities…';choices([]);
 try{
 const data=await json('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(name)+'&count=5&language=en');
 if(id!==queryId)return;
 const rows=(data.results||[]).map(x=>[x.name,x.latitude,x.longitude,[x.name,x.admin1,x.country].filter(Boolean).join(', ')]);
 hint.textContent=rows.length?'Choose your city':'No matches. Try a nearby city.';choices(rows)
 }catch{if(id===queryId){hint.textContent='Search unavailable. Try again or choose below.';choices(places)}}
};
function conditions(c,day){
 if(c===0)return [day?'☀️':'🌙','Clear'];
 if(c<=2)return [day?'🌤️':'☁️','Partly cloudy'];
 if(c===3)return ['☁️','Overcast'];
 if(c<=48)return ['🌫️','Fog'];
 if(c<=57)return ['🌦️','Drizzle'];
 if(c>=95)return ['⛈️','Thunderstorms'];
 if(c>=71&&c<=77||c>=85)return ['❄️','Snow'];
 return ['🌧️','Rain']
}
async function refresh(){
 if(!VeloraData.settings().weather||!VeloraData.settings().online)return;
 const id=++serial,[name,lat,lon]=city;
 $('#place').textContent=name;$('#temp').textContent='…';$('#symbol').textContent='';$('#condition').textContent='Updating…';$('#stamp').textContent=name+' · Updating…';
 try{
 const {current:x}=await json('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,weather_code,is_day&timeformat=unixtime');
 if(id!==serial)return;
 if(!Number.isFinite(x.temperature_2m)||!Number.isFinite(x.weather_code)||!Number.isFinite(x.time))throw Error();
 const [icon,description]=conditions(x.weather_code,x.is_day);
 $('#temp').textContent=Math.round(x.temperature_2m)+'°C';$('#symbol').textContent=icon;
 $('#condition').textContent=description;updated=Date.now();$('#stamp').textContent=name+' · '+new Date(x.time*1000).toLocaleString();
 }catch{if(id===serial){$('#temp').textContent='—';$('#condition').textContent='Unavailable';$('#stamp').textContent=name+' · Check connection and retry.'}}
}
refresh();window.addEventListener('velora-setting',e=>{if(['weather','online','refresh'].includes(e.detail))refresh()});setInterval(()=>{if(!document.hidden&&Date.now()-updated>=+VeloraData.settings().refresh*60000)refresh()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-updated>+VeloraData.settings().refresh*60000)refresh()})
})();

;(()=>{
 const glow=document.createElement('div');
 glow.className='pointer-light';glow.setAttribute('aria-hidden','true');
 document.body.append(glow);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let active=null,frame=0,x=0,y=0,timer=0;
 const animations=new WeakMap();
 function scale(node,on){
  if(!node||!node.animate||!CSS.supports('scale','1'))return;
  const start=getComputedStyle(node).scale;
  animations.get(node)?.cancel();
  if(reduced?.matches)return;
  const size=node.matches('button,a')?'1.035':'1.018';
  const animation=node.animate([{scale:start==='none'?'1':start},{scale:on?size:'1'}],
   {duration:on?165:225,easing:'cubic-bezier(.2,.72,.3,1)',fill:on?'forwards':'none'});
  animations.set(node,animation);
 }
 function highlight(next){
  if(next===active)return;
  scale(active,false);active=next;scale(active,true);
 }
 function hide(){
  clearTimeout(timer);cancelAnimationFrame(frame);frame=0;
  glow.classList.remove('lit');highlight(null);
 }
 function track(e){
  if(e.isPrimary===false||reduced?.matches||document.body.classList.contains('no-glow')||document.body.classList.contains('no-motion'))return;
  clearTimeout(timer);
  x=e.clientX;y=e.clientY;
  highlight(e.target.closest?.('button,a,.watch,.weather,.brand,#search,#agenda,#url,#page')||null);
  if(!frame)frame=requestAnimationFrame(()=>{
   frame=0;glow.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';
   glow.classList.add('lit');
  });
 }
 for(const type of ['pointermove','pointerdown'])document.addEventListener(type,track,{passive:true});
 document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')timer=setTimeout(hide,130)},{passive:true});
 document.addEventListener('pointercancel',hide);
 document.documentElement.addEventListener('pointerleave',hide);
 document.addEventListener('scroll',hide,true);
 window.addEventListener('blur',hide);
 document.addEventListener('visibilitychange',hide);
 reduced?.addEventListener?.('change',hide);
})();

;(()=>{
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));


;(()=>{
const {settings,set,read,save,clean,defaults,endpoints,native}=VeloraData;
const icons={"monitor": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-monitor\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"20\" height=\"14\" x=\"2\" y=\"3\" rx=\"2\" />\n  <line x1=\"8\" x2=\"16\" y1=\"21\" y2=\"21\" />\n  <line x1=\"12\" x2=\"12\" y1=\"17\" y2=\"21\" />\n</svg>\n", "chevron-right": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-chevron-right\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m9 18 6-6-6-6\" />\n</svg>\n", "cloud-download": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-cloud-download\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 21v-8\" />\n  <path d=\"M5 16.748A7 7 0 1 1 15.71 9h1.79a4.5 4.5 0 0 1 1.5 8.742\" />\n  <path d=\"m9 18 3 3 3-3\" />\n</svg>\n", "scan-line": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-scan-line\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 7V5a2 2 0 0 1 2-2h2\" />\n  <path d=\"M17 3h2a2 2 0 0 1 2 2v2\" />\n  <path d=\"M21 17v2a2 2 0 0 1-2 2h-2\" />\n  <path d=\"M7 21H5a2 2 0 0 1-2-2v-2\" />\n  <path d=\"M7 12h10\" />\n</svg>\n", "share-2": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-share-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"18\" cy=\"5\" r=\"3\" />\n  <circle cx=\"6\" cy=\"12\" r=\"3\" />\n  <circle cx=\"18\" cy=\"19\" r=\"3\" />\n  <line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\" />\n  <line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\" />\n</svg>\n", "type": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-type\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 4v16\" />\n  <path d=\"M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2\" />\n  <path d=\"M9 20h6\" />\n</svg>\n", "circle-help": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-circle-help\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5\" />\n  <path d=\"M12 17h.01\" />\n</svg>\n", "eye-off": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-eye-off\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49\" />\n  <path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\" />\n  <path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\" />\n  <path d=\"m2 2 20 20\" />\n</svg>\n", "mouse-pointer": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-mouse-pointer\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12.79 14.52a3 3 0 0 1 1.73-1.73l4.98-1.92a1 1 0 0 0-.13-1.8l-15-6a1 1 0 0 0-1.3 1.3l6 15a1 1 0 0 0 1.86-.01z\" />\n  <path d=\"M13.47 13.47 21 21\" />\n</svg>\n", "pencil": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-pencil\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />\n  <path d=\"m15 5 4 4\" />\n</svg>\n", "x": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-x\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M18 6 6 18\" />\n  <path d=\"m6 6 12 12\" />\n</svg>\n", "users": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-users\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" />\n  <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" />\n  <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" />\n  <circle cx=\"9\" cy=\"7\" r=\"4\" />\n</svg>\n", "rotate-cw": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-rotate-cw\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8\" />\n  <path d=\"M21 3v5h-5\" />\n</svg>\n", "timer": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-timer\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\" />\n  <line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\" />\n  <circle cx=\"12\" cy=\"14\" r=\"8\" />\n</svg>\n", "trash-2": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-trash-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10 11v6\" />\n  <path d=\"M14 11v6\" />\n  <path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" />\n  <path d=\"M3 6h18\" />\n  <path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" />\n</svg>\n", "check": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-check\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 6 9 17l-5-5\" />\n</svg>\n", "folder": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-folder\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\" />\n</svg>\n", "download": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-download\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 15V3\" />\n  <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />\n  <path d=\"m7 10 5 5 5-5\" />\n</svg>\n", "image": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-image\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\" />\n  <circle cx=\"9\" cy=\"9\" r=\"2\" />\n  <path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\" />\n</svg>\n", "globe": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-globe\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" />\n  <path d=\"M2 12h20\" />\n</svg>\n", "maximize": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-maximize\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M8 3H5a2 2 0 0 0-2 2v3\" />\n  <path d=\"M21 8V5a2 2 0 0 0-2-2h-3\" />\n  <path d=\"M3 16v3a2 2 0 0 0 2 2h3\" />\n  <path d=\"M16 21h3a2 2 0 0 0 2-2v-3\" />\n</svg>\n", "code": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-code\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m16 18 6-6-6-6\" />\n  <path d=\"m8 6-6 6 6 6\" />\n</svg>\n", "circle-stop": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-circle-stop\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <rect x=\"9\" y=\"9\" width=\"6\" height=\"6\" rx=\"1\" />\n</svg>\n", "fullscreen": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-fullscreen\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 7V5a2 2 0 0 1 2-2h2\" />\n  <path d=\"M17 3h2a2 2 0 0 1 2 2v2\" />\n  <path d=\"M21 17v2a2 2 0 0 1-2 2h-2\" />\n  <path d=\"M7 21H5a2 2 0 0 1-2-2v-2\" />\n  <rect width=\"10\" height=\"8\" x=\"7\" y=\"8\" rx=\"1\" />\n</svg>\n", "cloud-sun": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-cloud-sun\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 2v2\" />\n  <path d=\"m4.93 4.93 1.41 1.41\" />\n  <path d=\"M20 12h2\" />\n  <path d=\"m19.07 4.93-1.41 1.41\" />\n  <path d=\"M15.947 12.65a4 4 0 0 0-5.925-4.128\" />\n  <path d=\"M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6\" />\n</svg>\n", "external-link": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-external-link\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M15 3h6v6\" />\n  <path d=\"M10 14 21 3\" />\n  <path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\" />\n</svg>\n", "house": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-house\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" />\n  <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />\n</svg>\n", "qr-code": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-qr-code\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"5\" height=\"5\" x=\"3\" y=\"3\" rx=\"1\" />\n  <rect width=\"5\" height=\"5\" x=\"16\" y=\"3\" rx=\"1\" />\n  <rect width=\"5\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />\n  <path d=\"M21 16h-3a2 2 0 0 0-2 2v3\" />\n  <path d=\"M21 21v.01\" />\n  <path d=\"M12 7v3a2 2 0 0 1-2 2H7\" />\n  <path d=\"M3 12h.01\" />\n  <path d=\"M12 3h.01\" />\n  <path d=\"M12 16v.01\" />\n  <path d=\"M16 12h1\" />\n  <path d=\"M21 12v.01\" />\n  <path d=\"M12 21v-1\" />\n</svg>\n", "shield-check": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-shield-check\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" />\n  <path d=\"m9 12 2 2 4-4\" />\n</svg>\n", "book-open": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-book-open\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 5v16\" />\n  <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />\n</svg>\n", "copy": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-copy\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" />\n  <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" />\n</svg>\n", "engine": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-engine\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10 3h6\" />\n  <path d=\"M13 3v4\" />\n  <path d=\"M2 10v6\" />\n  <path d=\"M2 13h4\" />\n  <path d=\"M6 16a2 2 0 0 0 2 2h1a2 2 0 0 1 1.6.8l.3.4a2 2 0 0 0 1.6.8h2.264a2 2 0 0 0 1.789-1.106l1.67-3.341a1 1 0 0 1 .895-.553H21a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1h-3.5a1 1 0 0 1-.8-.4l-.9-1.2A1 1 0 0 0 15 7h-4a1 1 0 0 0-.8.4l-.9 1.2a1 1 0 0 1-.8.4H7a1 1 0 0 0-1 1z\" />\n</svg>\n", "group": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-group\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 7V5c0-1.1.9-2 2-2h2\" />\n  <path d=\"M17 3h2c1.1 0 2 .9 2 2v2\" />\n  <path d=\"M21 17v2c0 1.1-.9 2-2 2h-2\" />\n  <path d=\"M7 21H5c-1.1 0-2-.9-2-2v-2\" />\n  <rect width=\"7\" height=\"5\" x=\"7\" y=\"7\" rx=\"1\" />\n  <rect width=\"7\" height=\"5\" x=\"10\" y=\"12\" rx=\"1\" />\n</svg>\n", "languages": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-languages\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m5 8 6 6\" />\n  <path d=\"m4 14 6-6 2-3\" />\n  <path d=\"M2 5h12\" />\n  <path d=\"M7 2h1\" />\n  <path d=\"m22 22-5-10-5 10\" />\n  <path d=\"M14 18h6\" />\n</svg>\n", "images": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-images\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16\" />\n  <path d=\"M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2\" />\n  <circle cx=\"13\" cy=\"7\" r=\"1\" fill=\"currentColor\" />\n  <rect x=\"8\" y=\"2\" width=\"14\" height=\"14\" rx=\"2\" />\n</svg>\n", "bookmark": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-bookmark\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\" />\n</svg>\n", "folders": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-folders\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2.5a1.5 1.5 0 0 1 1.2.6l.6.8a1.5 1.5 0 0 0 1.2.6z\" />\n  <path d=\"M3 8.268a2 2 0 0 0-1 1.738V19a2 2 0 0 0 2 2h11a2 2 0 0 0 1.732-1\" />\n</svg>\n", "volume-2": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-volume-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\" />\n  <path d=\"M16 9a5 5 0 0 1 0 6\" />\n  <path d=\"M19.364 18.364a9 9 0 0 0 0-12.728\" />\n</svg>\n", "cookie": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-cookie\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M11 17h.01\" />\n  <path d=\"M11.496 2c.324-.016.558.292.529.615a4 4 0 0 0 4.235 4.368.713.713 0 0 1 .758.757 4 4 0 0 0 4.366 4.237c.323-.03.63.204.614.527a10 10 0 0 1-2.915 6.566A1 1 0 1 1 4.93 4.918 10 10 0 0 1 11.496 2\" />\n  <path d=\"M12 12h.01\" />\n  <path d=\"M16 16h.01\" />\n  <path d=\"M16 3h.01\" />\n  <path d=\"M21 4h.01\" />\n  <path d=\"M21 8h.01\" />\n  <path d=\"M7 14h.01\" />\n  <path d=\"M9 8h.01\" />\n</svg>\n", "panels-top-left": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-panels-top-left\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />\n  <path d=\"M3 9h18\" />\n  <path d=\"M9 21V9\" />\n</svg>\n", "house-plus": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-house-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12.35 21H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v2.35\" />\n  <path d=\"M14.8 12.4a1 1 0 0 0-.8-.4h-4a1 1 0 0 0-1 1v8\" />\n  <path d=\"M15 18h6\" />\n  <path d=\"M18 15v6\" />\n</svg>\n", "cloud": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-cloud\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9\" />\n</svg>\n", "sparkles": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-sparkles\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" />\n  <path d=\"M20 2v4\" />\n  <path d=\"M22 4h-4\" />\n  <circle cx=\"4\" cy=\"20\" r=\"2\" />\n</svg>\n", "bell": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-bell\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10.268 21a2 2 0 0 0 3.464 0\" />\n  <path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" />\n</svg>\n", "database": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-database\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\" />\n  <path d=\"M3 5v14a9 3 0 0 0 18 0V5\" />\n  <path d=\"M3 12a9 3 0 0 0 18 0\" />\n</svg>\n", "home": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-home\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" />\n  <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />\n</svg>\n", "message-square": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-message-square\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z\" />\n</svg>\n", "arrow-right": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-arrow-right\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 12h14\" />\n  <path d=\"m12 5 7 7-7 7\" />\n</svg>\n", "bookmark-plus": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-bookmark-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 7v6\" />\n  <path d=\"M15 10H9\" />\n  <path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\" />\n</svg>\n", "moon": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-moon\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />\n</svg>\n", "rotate-ccw": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-rotate-ccw\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" />\n  <path d=\"M3 3v5h5\" />\n</svg>\n", "forward": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-forward\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m15 17 5-5-5-5\" />\n  <path d=\"M4 18v-2a4 4 0 0 1 4-4h12\" />\n</svg>\n", "layout-grid": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-layout-grid\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\" />\n  <rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\" />\n  <rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\" />\n  <rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\" />\n</svg>\n", "search": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-search\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m21 21-4.34-4.34\" />\n  <circle cx=\"11\" cy=\"11\" r=\"8\" />\n</svg>\n", "octagon": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-octagon\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z\" />\n</svg>\n", "arrow-left": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-arrow-left\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m12 19-7-7 7-7\" />\n  <path d=\"M19 12H5\" />\n</svg>\n", "share": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-share\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 2v13\" />\n  <path d=\"m16 6-4-4-4 4\" />\n  <path d=\"M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8\" />\n</svg>\n", "history": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-history\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" />\n  <path d=\"M3 3v5h5\" />\n  <path d=\"M12 7v5l4 2\" />\n</svg>\n", "sliders-horizontal": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-sliders-horizontal\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10 5H3\" />\n  <path d=\"M12 19H3\" />\n  <path d=\"M14 3v4\" />\n  <path d=\"M16 17v4\" />\n  <path d=\"M21 12h-9\" />\n  <path d=\"M21 19h-5\" />\n  <path d=\"M21 5h-7\" />\n  <path d=\"M8 10v4\" />\n  <path d=\"M8 12H3\" />\n</svg>\n", "info": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-info\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 16v-4\" />\n  <path d=\"M12 8h.01\" />\n</svg>\n", "eraser": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-eraser\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21\" />\n  <path d=\"m5.082 11.09 8.828 8.828\" />\n</svg>\n", "plus": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 12h14\" />\n  <path d=\"M12 5v14\" />\n</svg>\n", "folder-plus": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-folder-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 10v6\" />\n  <path d=\"M9 13h6\" />\n  <path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\" />\n</svg>\n", "contrast": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-contrast\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 18a6 6 0 0 0 0-12z\" />\n</svg>\n", "cloud-off": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-cloud-off\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057\" />\n  <path d=\"M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78\" />\n  <path d=\"m2 2 20 20\" />\n</svg>\n", "printer": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-printer\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\" />\n  <path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\" />\n  <rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\" />\n</svg>\n", "settings": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-settings\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" />\n  <circle cx=\"12\" cy=\"12\" r=\"3\" />\n</svg>\n", "square": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-square\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />\n</svg>\n", "list": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-list\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 5h.01\" />\n  <path d=\"M3 12h.01\" />\n  <path d=\"M3 19h.01\" />\n  <path d=\"M8 5h13\" />\n  <path d=\"M8 12h13\" />\n  <path d=\"M8 19h13\" />\n</svg>\n", "circle": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-circle\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n</svg>\n", "pin": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-pin\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 17v5\" />\n  <path d=\"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z\" />\n</svg>\n", "zoom-in": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-zoom-in\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"11\" cy=\"11\" r=\"8\" />\n  <line x1=\"21\" x2=\"16.65\" y1=\"21\" y2=\"16.65\" />\n  <line x1=\"11\" x2=\"11\" y1=\"8\" y2=\"14\" />\n  <line x1=\"8\" x2=\"14\" y1=\"11\" y2=\"11\" />\n</svg>\n", "notebook": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-notebook\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M2 6h4\" />\n  <path d=\"M2 10h4\" />\n  <path d=\"M2 14h4\" />\n  <path d=\"M2 18h4\" />\n  <rect width=\"16\" height=\"20\" x=\"4\" y=\"2\" rx=\"2\" />\n  <path d=\"M16 2v20\" />\n</svg>\n", "link": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-link\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13\" />\n  <path d=\"m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11\" />\n  <path d=\"m9 15 6-6\" />\n</svg>\n", "clock": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-clock\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 6v6l4 2\" />\n</svg>\n", "play": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-play\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\" />\n</svg>\n"};
const dlg=el('dialog','','vPanel');dlg.id='vMenu';dlg.setAttribute('aria-label','Velora menu');document.body.append(dlg);
let livePage=false,stack=[],lastTitle='',body,flashTimer;
const nativeCmd=(k,v='')=>native?.browserAction(k,v);
const tab=()=>state.list.find(t=>t.key===state.current);
const url=()=>tab()?.url||'';
const label=()=>(livePage&&lastTitle)||tab().title;
function icon(k){const i=el('span','','vIcon');i.innerHTML=icons[k]||icons.circle;return i}
function btn(k,title,fn,desc='',cls='vRow'){
 const b=button('',fn,cls);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.append(icon(k));
 const txt=el('span',title,'vTxt');if(desc)txt.append(el('small',desc));b.append(txt);return b
}
function flash(msg){
 if(!dlg.open)return notice(msg);
 const toast=$('#vFlash');toast.textContent=msg;toast.hidden=false;clearTimeout(flashTimer);flashTimer=setTimeout(()=>toast.hidden=true,3000);
}
function exit(discard=false){
 if(livePage){nativeCmd(discard?'dismiss':'resume');livePage=false}
 dlg.close()
}
dlg.onclose=()=>{if(livePage){nativeCmd('resume');livePage=false}stack=[];window.speechSynthesis?.cancel()};
dlg.onclick=e=>{if(e.target===dlg){const b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)exit()}};
dlg.oncancel=e=>{e.preventDefault();back()};
function back(){if(stack.length>1){stack.pop();stack.at(-1)()}else exit()}
function push(fn){stack.push(fn);fn()}
function screen(name){
 dlg.setAttribute('aria-label','Velora menu');
 const head=el('div','','vHead'),logo=$('.mark svg').cloneNode(true);
 logo.querySelector('defs')?.remove();
 const brand=el('div','','vBrand');brand.append(logo,el('strong','Velora'));
 if(stack.length>1)head.append(btn('arrow-left','Back',back,'','vSmall'),el('strong',name));else head.append(brand,el('small','BROWSER'));
 head.append(btn('x','Close menu',()=>exit(),'','vSmall'));
 body=el('div','','vBody');const flashBox=el('div','','vFlash');flashBox.id='vFlash';flashBox.hidden=true;flashBox.setAttribute('role','status');
 dlg.replaceChildren(head,body,flashBox);dlg.scrollTop=0;
}
const section=t=>body.append(el('h4',t)),info=t=>body.append(el('p',t));
function row(...args){const b=btn(...args);body.append(b);return b}
function sub(k,title,fn,desc){const b=row(k,title,()=>push(fn),desc);b.append(icon('chevron-right'));return b}
function run(k,v){exit(true);action(k,v)}
function jump(id){exit(true);$(id).click()}
function confirmPage(title,message,fn){
 push(()=>{screen(title);info(message);row('check','Confirm',fn);row('x','Cancel',back)})
}
function inputPage(title,placeholder,value,fn,multi=false){
 push(()=>{screen(title);const x=el(multi?'textarea':'input');x.className='vInput';x.placeholder=placeholder;x.value=value;x.maxLength=multi?5000:160;x.setAttribute('aria-label',title);
 body.append(x);row('check','Save',()=>fn(x.value.trim()));if(!multi)x.onkeydown=e=>{if(e.key==='Enter')fn(x.value.trim())};x.focus()})
}
function swap(k,v){try{set(k,v);return true}catch{flash('Storage full. Clear some saved data.');return false}}
function toggle(k,title,id,desc=''){
 const b=row(k,title,()=>{const value=!settings()[id];if(swap(id,value))b.setAttribute('aria-checked',String(value))},desc);
 b.setAttribute('role','switch');b.setAttribute('aria-checked',String(settings()[id]));b.append(el('i','','vSwitch'))
}
function select(k,title,id,choices){
 const line=el('label','','vRow');line.append(icon(k),el('span',title,'vTxt'));
 const list=el('select');list.setAttribute('aria-label',title);
 for(const choice of choices){const [v,t]=Array.isArray(choice)?choice:[choice,choice];list.add(new Option(t,v))}
 list.value=settings()[id];list.onchange=()=>swap(id,list.value);line.append(list);body.append(line)
}
function filter(placeholder){
 const q=el('input','','vInput');q.type='search';q.placeholder=placeholder;q.setAttribute('aria-label',placeholder);
 body.append(q);const empty=el('p','No matches');empty.hidden=true;body.append(empty);
 q.oninput=()=>{let count=0;for(const b of body.querySelectorAll('.vRow,.vPair')){if(b.closest('.vPair')&&b.classList.contains('vRow'))continue;
 b.hidden=!b.textContent.toLowerCase().includes(q.value.trim().toLowerCase());if(!b.hidden)count++}
 for(const h of body.querySelectorAll('h4')){let e=h.nextElementSibling;h.hidden=true;while(e&&e.tagName!=='H4'){if(!e.hidden&&e.matches('.vRow,.vPair')){h.hidden=false;break}e=e.nextElementSibling}}
 empty.hidden=count!==0}
}
function saveItem(key,entry){
 const d=read();if(entry.url&&!clean(entry.url))return false;
 if(key!=='notes')d[key]=d[key].filter(x=>x.url!==entry.url||x.folder!==entry.folder);
 d[key].unshift({...entry,at:Date.now()});
 if(!save(d)){flash('Storage full. Remove old items.');return false}return true
}
function addCurrent(k,folder=''){
 if(!url())return flash('Open a website first.');
 if(saveItem(k,{title:label(),url:url(),folder}))flash('Saved to '+(folder||titles[k]))
}
const titles={bookmarks:'Bookmarks',history:'History',reading:'Reading list',closed:'Recently closed',collections:'Collections',offline:'Offline pages',notes:'Notes',downloads:'Downloads'};
const glyph={bookmarks:'bookmark',history:'history',reading:'book-open',closed:'rotate-ccw',collections:'folders',offline:'cloud-off',notes:'notebook',downloads:'download'};
function note(entry){
 inputPage('Note','Write a note',entry?.text||'',txt=>{
  if(!txt)return flash('Enter a note first.');
  const d=read();const n={text:txt,title:txt.split('\n')[0].slice(0,65),at:Date.now()};
  if(entry)d.notes=d.notes.map(x=>x.at===entry.at?n:x);else d.notes.unshift(n);
  if(save(d))back();else flash('Storage full')
 },true)
}
function library(k){
 screen(titles[k]);const d=read(),items=d[k];
 if(k==='notes')row('plus','New note',()=>note());
 if(k==='downloads'){
  if(native)row('download','Open Android Downloads',()=>nativeCmd('downloads'));
  info(native?'Requests sent to Android. Check Android Downloads for completion.':'Files are handled by your browser. Open its Downloads list to see them.')
 }
 if(k==='offline')info('Saved page text is available offline on this device.');
 if(k==='bookmarks'){
  row('link','Add a web address',()=>inputPage('Add bookmark','https://example.com','',v=>{
   const address=clean(v)||clean('https://'+v);if(!address)return flash('Enter an HTTPS address');
   if(saveItem('bookmarks',{url:address,title:new URL(address).hostname}))back()
  }));
  if(items.length)row('copy','Copy bookmark links',()=>copy(items.map(i=>i.url).join('\n')))
 }
 if(k==='bookmarks'&&url())row('bookmark-plus','Bookmark current page',()=>{addCurrent(k);library(k)});
 if(k==='collections'&&url())row('folder-plus','Add page to collection',()=>collection());
 if(!items.length){info('No saved items here yet.');return}
 filter('Search '+titles[k].toLowerCase());
 for(const item of items){
  const line=el('div','','vPair');
  const meta=[item.folder,item.url,new Date(item.at).toLocaleString()].filter(Boolean).join(' · ');
  const visit=()=>{if(k==='offline')push(()=>reader(item.text,item.title));else if(k==='notes')note(item);else if(k==='downloads')nativeCmd('downloads');else if(clean(item.url))run('open',item.url)};
  line.append(btn(glyph[k],item.title,visit,meta));
  if(['reading','bookmarks','collections'].includes(k))line.append(btn(k==='reading'?'check':'pencil',k==='reading'?'Mark read':'Rename',()=>{
   if(k==='reading'){item.done=!item.done;item.title=(item.done?'✓ ':'')+item.title.replace(/^✓ /,'');if(save(d))library(k)}
   else inputPage('Rename','Title',item.title,t=>{if(t){item.title=t;if(save(d))back()}})
  },'','vSmall'));
  line.append(btn('trash-2','Remove',()=>confirmPage('Remove item','Remove “'+item.title+'” from this list?',()=>{d[k]=items.filter(x=>x!==item);if(save(d))back()}),'','vSmall'));body.append(line)
 }
 row('trash-2','Clear this list',()=>confirmPage('Clear list','Remove all entries from '+titles[k]+' on this profile?',()=>{d[k]=[];if(save(d))back()}))
}
function collection(){inputPage('Add to collection','Collection name','Saved links',name=>{if(name){back();addCurrent('collections',name)}})}
Object.assign(icons,{"columns-2": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-columns-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />\n  <path d=\"M12 3v18\" />\n</svg>\n", "arrow-right": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-arrow-right\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 12h14\" />\n  <path d=\"m12 5 7 7-7 7\" />\n</svg>\n", "split": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-split\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M16 3h5v5\" />\n  <path d=\"M8 3H3v5\" />\n  <path d=\"M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3\" />\n  <path d=\"m15 9 6-6\" />\n</svg>\n", "moon": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-moon\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />\n</svg>\n", "volume-2": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-volume-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\" />\n  <path d=\"M16 9a5 5 0 0 1 0 6\" />\n  <path d=\"M19.364 18.364a9 9 0 0 0 0-12.728\" />\n</svg>\n", "rotate-ccw": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-rotate-ccw\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" />\n  <path d=\"M3 3v5h5\" />\n</svg>\n", "pencil": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-pencil\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />\n  <path d=\"m15 5 4 4\" />\n</svg>\n", "eye-off": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-eye-off\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49\" />\n  <path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\" />\n  <path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\" />\n  <path d=\"m2 2 20 20\" />\n</svg>\n", "minus": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-minus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 12h14\" />\n</svg>\n", "folder": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-folder\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\" />\n</svg>\n", "arrow-left": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-arrow-left\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m12 19-7-7 7-7\" />\n  <path d=\"M19 12H5\" />\n</svg>\n", "chevrons-up-down": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-chevrons-up-down\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m7 15 5 5 5-5\" />\n  <path d=\"m7 9 5-5 5 5\" />\n</svg>\n", "x": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-x\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M18 6 6 18\" />\n  <path d=\"m6 6 12 12\" />\n</svg>\n", "copy": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-copy\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" />\n  <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" />\n</svg>\n", "check": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-check\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 6 9 17l-5-5\" />\n</svg>\n", "square": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-square\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />\n</svg>\n", "bookmark": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-bookmark\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\" />\n</svg>\n", "history": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-history\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" />\n  <path d=\"M3 3v5h5\" />\n  <path d=\"M12 7v5l4 2\" />\n</svg>\n", "loader-circle": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-loader-circle\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21 12a9 9 0 1 1-6.219-8.56\" />\n</svg>\n", "ellipsis": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-ellipsis\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"1\" />\n  <circle cx=\"19\" cy=\"12\" r=\"1\" />\n  <circle cx=\"5\" cy=\"12\" r=\"1\" />\n</svg>\n", "panel-left": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-panel-left\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />\n  <path d=\"M9 3v18\" />\n</svg>\n", "move": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-move\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 2v20\" />\n  <path d=\"m15 19-3 3-3-3\" />\n  <path d=\"m19 9 3 3-3 3\" />\n  <path d=\"M2 12h20\" />\n  <path d=\"m5 9-3 3 3 3\" />\n  <path d=\"m9 5 3-3 3 3\" />\n</svg>\n", "pin": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-pin\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 17v5\" />\n  <path d=\"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z\" />\n</svg>\n", "plus": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 12h14\" />\n  <path d=\"M12 5v14\" />\n</svg>\n", "globe": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-globe\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" />\n  <path d=\"M2 12h20\" />\n</svg>\n", "sparkles": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-sparkles\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" />\n  <path d=\"M20 2v4\" />\n  <path d=\"M22 4h-4\" />\n  <circle cx=\"4\" cy=\"20\" r=\"2\" />\n</svg>\n", "folder-plus": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-folder-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 10v6\" />\n  <path d=\"M9 13h6\" />\n  <path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\" />\n</svg>\n", "volume-x": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-volume-x\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z\" />\n  <path d=\"m16.5 14.5 5-5\" />\n  <path d=\"m16.5 9.5 5 5\" />\n</svg>\n", "folders": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-folders\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2.5a1.5 1.5 0 0 1 1.2.6l.6.8a1.5 1.5 0 0 0 1.2.6z\" />\n  <path d=\"M3 8.268a2 2 0 0 0-1 1.738V19a2 2 0 0 0 2 2h11a2 2 0 0 0 1.732-1\" />\n</svg>\n", "rotate-cw": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-rotate-cw\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8\" />\n  <path d=\"M21 3v5h-5\" />\n</svg>\n", "list-filter": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-list-filter\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M2 5h20\" />\n  <path d=\"M6 12h12\" />\n  <path d=\"M9 19h6\" />\n</svg>\n", "link": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-link\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13\" />\n  <path d=\"m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11\" />\n  <path d=\"m9 15 6-6\" />\n</svg>\n", "group": "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-group\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 7V5c0-1.1.9-2 2-2h2\" />\n  <path d=\"M17 3h2c1.1 0 2 .9 2 2v2\" />\n  <path d=\"M21 17v2c0 1.1-.9 2-2 2h-2\" />\n  <path d=\"M7 21H5c-1.1 0-2-.9-2-2v-2\" />\n  <rect width=\"7\" height=\"5\" x=\"7\" y=\"7\" rx=\"1\" />\n  <rect width=\"7\" height=\"5\" x=\"10\" y=\"12\" rx=\"1\" />\n</svg>\n"});
const marked=new Set(),rail=$('#tabs'),colors=['#a99ffd','#7ddaf5','#ffba8e','#8cdec2','#ff9ec1','#efdb88'];
const groupColor=g=>colors[Array.from(g).reduce((n,c)=>n+c.codePointAt(0),0)%colors.length];
let drag=0,lastKey=0;
function tool(k,title,fn){const b=btn(k,title,fn,'','vSmall');b.classList.add('tabTool');return b}
const finder=tool('list-filter','Search tabs',()=>show(tabs)),layoutBtn=tool('panel-left','Vertical tabs',layout);
rail.before(layoutBtn);$('#more').before(finder);
const splitBar=el('div','','splitBar');$('header').append(splitBar);
function layout(){set('vertical',!settings().vertical);action('refresh')}
function show(fn){stack=[mainMenu,fn];fn();if(!dlg.open)dlg.showModal()}
function saveAll(list=state.list){
 const d=read(),old=d.bookmarks.length;
 for(const t of list)if(t.url&&!t.quiet&&!d.bookmarks.some(x=>x.url===t.url))d.bookmarks.unshift({url:t.url,title:t.title,at:Date.now()});
 flash(save(d)?(d.bookmarks.length-old)+' bookmarks added · No-history pages skipped':'Storage full')
}
function undo(){if(!read().closed.length)return flash('No recently closed pages');run('reopen')}
function multi(t){return marked.has(t.key)?state.list.filter(a=>marked.has(a.key)):[t]}
function options(t){
 const list=multi(t),ids=list.map(x=>x.key),n=list.length,count=n>1?' ('+n+')':'',idx=state.list.indexOf(t);
 const op=(k,more={})=>{marked.clear();run(k,{key:t.key,ids,...more})};
 screen(n>1?n+' tabs':t.title);
 row('plus','New tab to the right',()=>op('right'));
 row('copy','Duplicate tab',()=>op('dup'));
 row('pin', (t.pinned?'Unpin':'Pin')+count,()=>op('pin'));
 row('pencil','Rename tab',()=>inputPage('Tab name','Leave blank to reset',t.name||'',name=>op('rename',{name:name.slice(0,60)})));
 sub('folders','Add to group'+count,()=>{
 screen('Tab groups');row('folder-plus','New group',()=>inputPage('New group','Study, Work, Travel…','',name=>{if(name)op('group',{name:name.slice(0,32)})}));
 for(const name of new Set(state.list.map(a=>a.group).filter(Boolean)))row('folder',name,()=>op('group',{name}));
 row('minus','Remove from group',()=>op('group',{name:''}))
 });
 if(t.group)row('chevrons-up-down',t.fold?'Expand group':'Collapse group',()=>op('fold'));
 if(t.url){
 row('link','Copy address'+count,()=>copy(list.map(x=>x.url).filter(Boolean).join('\n')));
 row('bookmark','Bookmark'+count,()=>saveAll(list));
 }
 if(idx>0&&!!state.list[idx-1].pinned===!!t.pinned)row('arrow-left','Move earlier',()=>op('move',{dest:state.list[idx-1].key}));
 if(idx<state.list.length-1&&!!state.list[idx+1].pinned===!!t.pinned)row('arrow-right','Move later',()=>op('move',{dest:state.list[idx+1].key,after:true}));
 section('Close & restore');
 const close=(name,a)=>{const targets=a.filter(x=>!x.pinned);if(targets.length)row('x',name+' · '+targets.length,()=>confirmPage(name,'Close '+targets.length+' tabs? Pinned tabs stay open. Unsaved changes may be lost.',()=>op('remove',{ids:targets.map(x=>x.key)})))};
 if(n===1)row('x','Close tab',()=>run('close',t.key));else close('Close selected',list);
 close('Close other tabs',state.list.filter(a=>!ids.includes(a.key)));
 close('Close to the right',state.list.slice(idx+1));close('Close to the left',state.list.slice(0,idx));
 if(t.group)close('Close group',state.list.filter(a=>a.group===t.group));
 row('rotate-ccw','Reopen closed tab',undo)
}
function sleepTabs(items){confirmPage('Sleep '+items.length+' tabs','This frees memory by unloading background pages. Unsaved form data may be lost. Select a sleeping tab to reload it.',()=>run('sleep',{ids:items.map(a=>a.key)}))}
function splitPick(t){
 screen('Split screen');
 if(state.pair)row('x','Exit split view',()=>run('split',{key:0}));
 if(!tab().url){info('Open a website in the active tab first.');return}
 const others=state.list.filter(x=>x.url&&x.key!==state.current);
 if(!others.length)info('Open a second website in another tab first.');
 for(const a of others)row('columns-2',a.title,()=>run('split',{key:a.key}),a.url)
}
function tabs(){
 screen('Tabs · '+state.list.length+' / 64');filter('Search tabs');
 for(const t of state.list){
 const line=el('div','','vPair');line.append(btn(t.sleep?'moon':t.pinned?'pin':t.key===state.current?'check':'square',t.title,()=>run('select',t.key),[t.group,t.url].filter(Boolean).join(' · ')),btn('ellipsis','Tab options',()=>push(()=>options(t)),'','vSmall'),btn('x','Close tab',()=>{action('close',t.key);tabs()},'','vSmall'));body.append(line)
 }
 section('Organize');
 if(innerWidth>=740)row('panel-left',settings().vertical?'Horizontal tabs':'Vertical tabs',()=>{exit();layout()});
 row('plus','New tab',()=>run('add'));
 row('eye-off','New no-history tab',()=>run('quiet'),'Website cookies can remain');
 row('rotate-ccw','Reopen closed tab',undo);
 sub('history','Recently closed',()=>library('closed'));
 row('bookmark','Bookmark all tabs',()=>saveAll());
 const seen=new Set(),duplicates=[];
 for(const a of [tab(),...state.list.filter(a=>a.key!==state.current).sort((a,b)=>+!!b.pinned- +!!a.pinned)]){
 if(!a.url||a.quiet)continue;
 if(seen.has(a.url)&&!a.pinned)duplicates.push(a.key);seen.add(a.url)
 }
 if(duplicates.length)row('copy','Close duplicate tabs',()=>confirmPage('Close duplicates','Close '+duplicates.length+' duplicate tabs? Unsaved changes may be lost.',()=>run('remove',{ids:duplicates})));
 for(const [k,name] of [['closeOthers','Close other tabs'],['closeAll','Close all unpinned tabs']])row('x',name,()=>confirmPage(name,'Pinned tabs will stay open. Unsaved changes may be lost.',()=>run(k)));
 info('Use the three dots beside each tab for options. Ctrl+click to select multiple tabs. Shift+click selects a range. Right-click for actions. Middle-click closes a tab. Drag tabs to reorder.');
 requestAnimationFrame(()=>body.querySelector('.vInput')?.focus())
}
function paintTabs(){
 const vertical=settings().vertical&&innerWidth>=740;layoutBtn.hidden=innerWidth<740;
 document.body.classList.toggle('railMode',vertical);document.body.classList.toggle('denseTabs',!!settings().dense);
 layoutBtn.classList.toggle('lit',!!vertical);
 finder.title='Search '+state.list.length+' tabs';
 for(const id of marked)if(!state.list.some(x=>x.key===id))marked.delete(id);
 const groups=new Set(),nodes=[];
 for(const t of state.list){
 const active=t.key===state.current;
 if(t.group&&!groups.has(t.group)){
 groups.add(t.group);const group=button((t.fold?'▸ ':'▾ ')+t.group+' · '+state.list.filter(x=>x.group===t.group).length,()=>action('fold',{key:t.key}),'tabGroup');
 group.style.setProperty('--tag',groupColor(t.group));group.title=t.group;group.oncontextmenu=e=>{e.preventDefault();show(()=>options(t))};nodes.push(group)
 }
 if(t.group&&t.fold&&!active&&t.key!==state.pair)continue;
 const b=el('div','','tab'+(active?' active':'')+(t.pinned?' pinned':'')+(marked.has(t.key)?' marked':'')+(t.key===state.pair?' paired':''));
 if(t.group)b.style.setProperty('--tag',groupColor(t.group));
 b.dataset.key=t.key;b.draggable=true;
 const label=button('',e=>{
 if(e.ctrlKey||e.shiftKey){
 if(e.shiftKey){const i=state.list.findIndex(x=>x.key===state.current),j=state.list.indexOf(t);state.list.slice(Math.min(i,j),Math.max(i,j)+1).forEach(x=>marked.add(x.key))}
 else if(marked.has(t.key))marked.delete(t.key);else marked.add(t.key);
 paintTabs();return}
 marked.clear();action('select',t.key)
 },'tabLabel');
 label.title=[t.title,t.url,t.quiet?'No-history tab':'','Right-click for tab options'].filter(Boolean).join('\n');
 label.setAttribute('aria-label',t.title);label.setAttribute('aria-pressed',active);
 const mark=icon(t.sleep?'moon':t.loading?'loader-circle':t.quiet?'eye-off':t.pinned?'pin':t.url?'globe':'sparkles');
 if(t.loading)mark.classList.add('busy');label.append(mark);if(t.pinned)label.append(el('span',t.title.charAt(0).toUpperCase(),'pinLetter'));label.append(el('span',t.title,'tabTitle'));b.append(label);
 if(t.mute||t.audio)b.append(tool(t.mute?'volume-x':'volume-2',t.mute?'Unmute':'Mute',()=>action('mute',{key:t.key})));
 if(!t.pinned)b.append(tool('x','Close tab',()=>action('close',t.key)));
 b.ondblclick=()=>show(()=>options(t));b.oncontextmenu=e=>{e.preventDefault();show(()=>options(t))};
 b.onauxclick=e=>{if(e.button===1){e.preventDefault();action('close',t.key)}};
 b.ondragstart=e=>{drag=t.key;e.dataTransfer.setData('text/plain',String(t.key));e.dataTransfer.effectAllowed='move'};
 b.ondragover=e=>{if(drag){e.preventDefault();b.classList.add('drop')}};
 b.ondragleave=b.ondragend=()=>b.classList.remove('drop');
 b.ondrop=e=>{e.preventDefault();const r=b.getBoundingClientRect();action('move',{key:drag,dest:t.key,after:vertical?e.clientY>r.top+r.height/2:e.clientX>r.left+r.width/2});drag=0};
 nodes.push(b)
 }
 rail.replaceChildren(...nodes);
 if(lastKey!==state.current||rail.dataset.mode!==String(vertical)){
 const cur=rail.querySelector('.active');
 if(cur){if(vertical)rail.scrollTop=cur.offsetTop-rail.clientHeight/2;else rail.scrollLeft=cur.offsetLeft-rail.offsetLeft+cur.offsetWidth-rail.clientWidth+4}
 }lastKey=state.current;rail.dataset.mode=String(vertical);
 splitBar.hidden=!state.pair;splitBar.replaceChildren();
 if(state.pair){
 for(const t of [tab(),state.list.find(x=>x.key===state.pair)])splitBar.append(button(new URL(t.url).origin,()=>action('select',t.key)));
 splitBar.append(button('Exit split ×',()=>action('split',{key:0})))
 }
 document.body.classList.toggle('pairedView',!!state.pair)
}
rail.onwheel=e=>{if(!settings().vertical&&e.deltaY){rail.scrollLeft+=e.deltaY;e.preventDefault()}};
document.addEventListener('dragend',()=>{drag=0});
window.tabDesk={paintTabs,layout,search:()=>show(tabs),saveAll:()=>saveAll()};
window.addEventListener('velora-setting',e=>{if(['vertical','dense','online'].includes(e.detail))action('refresh')});
paintTabs();
async function copy(text){
 try{await navigator.clipboard.writeText(text);flash('Copied')}catch{
  push(()=>{screen('Copy link');const box=el('textarea','','vInput');box.value=text;body.append(box);box.focus();box.select();info('Use the system Copy command.')})
 }
}
function share(){
 screen('Share');const page=url();info(page);
 row('copy','Copy link',()=>copy(page));
 if(native||navigator.share)row('share-2','Share via…',async()=>{if(native)nativeCmd('share',page);else try{await navigator.share({url:page})}catch(e){if(e.name!=='AbortError')flash('Share unavailable')}});
 sub('qr-code','QR code',()=>{screen('QR code');try{const qr=qrcode(0,'M');qr.addData(page);qr.make();const block=el('div','','vQR');block.innerHTML=qr.createSvgTag(4,16);body.append(block);info(page)}catch{info('This URL is too long for a QR code.')}})
}
function reader(text,title){
 screen('Reader');section(title);
 if(window.speechSynthesis&&window.SpeechSynthesisUtterance){
  row('volume-2','Read aloud',()=>{speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(text))});
  row('circle-stop','Stop reading',()=>speechSynthesis.cancel())
 }
 row('copy','Copy text',()=>copy(text));const article=el('article',text,'vArticle');body.append(article)
}
function pageTools(){
 screen('Page tools');
 if(!url()){info('Visit a website to bookmark, share or translate it.');return}
 info(url());row('bookmark-plus','Add bookmark',()=>addCurrent('bookmarks'));
 row('book-open','Add to reading list',()=>addCurrent('reading'));row('folders','Save to collection',collection);
 row('house-plus','Add to Speed Dial',()=>flash(window.saveSpeedDial(url(),new URL(url()).hostname)));
 sub('share-2','Share & QR code',share);
 row('languages','Translate page',()=>confirmPage('Translate page','Send this URL to Google Translate? Avoid private or signed-in pages.',()=>run('open','https://translate.google.com/translate?sl=auto&tl='+settings().language+'&u='+encodeURIComponent(url()))));
 if(native)row('external-link','Open in another app',()=>nativeCmd('external',url()));
 else {row('external-link','Open in browser',()=>window.open(url(),'_blank','noopener,noreferrer'));info('External pages open in separate browser tabs. Use the browser’s own Find, Print and Site settings there.')}
 if(livePage)nativeTools();
}
function command(k){nativeCmd(k);livePage=false;dlg.close()}
function nativeTools(){
 row('search','Find in page',()=>command('find'));
 row('book-open','Reader view',()=>nativeCmd('read'));
 row('cloud-download','Save offline text',()=>nativeCmd('offline'));
 row('maximize','Hide page toolbar',()=>command('fullscreen'),'Tap the corner arrow to restore');
 row('printer','Print / Save as PDF',()=>command('print'));
 toggle('monitor','Desktop site','desktop','Applied when you return to the page.');
 select('zoom-in','Page text zoom','zoom',sizes);
 row('octagon','Stop loading',()=>command('stop'))
}
const sizes=['75','90','100','110','125','150','175','200'].map(v=>[v,v+'%']);
const libraryLinks=['bookmarks','history','downloads','reading','collections','offline','notes'];
function libraryMenu(){screen('Library');for(const k of libraryLinks.concat('closed'))sub(glyph[k],titles[k],()=>library(k),read()[k].length+' items')}
function clearData(){
 screen('Clear browsing data');info('Choose what to remove. History and saved items belong to the active profile.');
 const chosen=new Set();
 for(const k of ['history','closed','downloads','offline','reading','notes','bookmarks','collections']){
 const b=row(glyph[k],titles[k]+' · '+read()[k].length,()=>{if(chosen.has(k))chosen.delete(k);else chosen.add(k);b.setAttribute('aria-checked',String(chosen.has(k)))});
 b.setAttribute('role','switch');b.setAttribute('aria-checked','false');b.append(el('i','','vSwitch'))
 }
 row('trash-2','Clear selected data',()=>{if(!chosen.size)return flash('Select a category first');confirmPage('Clear selected data','Permanently clear '+[...chosen].map(k=>titles[k]).join(', ')+'? Current tabs and downloaded files will remain.',()=>{const d=read();chosen.forEach(k=>d[k]=[]);if(save(d)){back();flash('Cleared')}})});
 if(native){
  row('cookie','Clear cookies',()=>confirmPage('Clear cookies','This may sign you out of websites. On WebViews without separate profiles this affects all profiles.',()=>{nativeCmd('cookies');back()}));
  row('eraser','Clear WebView cache',()=>confirmPage('Clear cache','Clear cached web resources across Velora profiles?',()=>{nativeCmd('cache');back()}))
 }
}
function preferences(){
 screen('Velora Settings');filter('Search settings');
 section('Tab bar');toggle('bookmark','Show bookmarks bar','barVisible','Hidden in no-history tabs');
 if(innerWidth>=740)toggle('panel-left','Vertical tabs','vertical');
 toggle('list','Compact tabs','dense');
 sub('panels-top-left','Search & organize tabs',tabs);
 section('Profile & search');sub('upload','Import & export bookmarks',moveData);
 row('users','Manage profiles',()=>jump('#people'),'Switch profiles, edit names and avatars');
 select('search','Search engine','engine',Object.keys(endpoints));
 select('languages','Translate pages to','language',[['hi','Hindi'],['en','English'],['bn','Bengali'],['mr','Marathi'],['ta','Tamil'],['te','Telugu'],['ur','Urdu'],['fr','French'],['es','Spanish'],['de','German'],['ja','Japanese']]);
 row('house','Home button',()=>inputPage('Home button','https://example.com or blank',settings().home,v=>{
  if(v&&!clean(v))return flash('Enter a valid HTTPS address');
  if(swap('home',clean(v)))back()
 }),settings().home||'Velora start page');
 toggle('panels-top-left','Restore tabs on startup','restore','Reopen saved addresses, excluding no-history tabs');
 section('Appearance & accessibility');
 row('image','Wallpapers & accent color',()=>{exit(true);window.openWallpapers()});
 row('sliders-horizontal','Customize home',()=>jump('#customize'));
 select('type','Menu text size','font',sizes);
 for(const [k,n,id] of [['moon','Dim start page','night'],['contrast','High contrast menu','contrast'],['list','Compact menu','compact'],['sparkles','Motion effects','motion'],['mouse-pointer','Pointer glow','glow'],['clock','Analog clock','clock'],['cloud-sun','Weather widget','weather'],['layout-grid','Speed Dial shortcuts','links'],['image','Show wallpaper','art']])toggle(k,n,id);
 section('Privacy & security');
 toggle('history','Save browsing history','history');
 select('list','Max recent visits','limit',['25','50','100','250','500']);
 toggle('rotate-ccw','Remember closed tabs','closed');
 sub('trash-2','Clear browsing data',clearData,'History, saved pages'+(native?', cookies and cache':''));
 if(native){
  toggle('shield-check','Limit known trackers','tracker','Blocks a short list of third-party domains');
  row('bell','Permissions & notifications',()=>nativeCmd('device'),'Open Android app settings');
  section('Site settings');
  info('Applies to websites in this profile. Reload the website to apply all changes.');
  toggle('monitor','Desktop site','desktop');select('zoom-in','Website text zoom','zoom',sizes);
  toggle('moon','Darken compatible sites','dark','Android 13 or newer');
  toggle('cookie','Allow third-party cookies','thirdParty','Off by default. Turning this on allows cross-site cookies.');
  toggle('code','JavaScript','js','Turning this off may break websites');
  toggle('database','Site storage','storage','Allow websites to use DOM storage');
  toggle('play','Media autoplay','media','Allow playback without a tap');
  toggle('images','Load website images','images','Turn off to reduce data use');
 }
 section('Data usage');
 toggle('cloud','Automatic weather updates','online');
 select('timer','Weather interval','refresh',['15','30','60','120'].map(n=>[n,n+' min']));
 section('Support');
 sub('shield','Privacy & data',privacyNotice);sub('circle-help','About Velora',about);
 row('rotate-ccw','Reset settings',()=>confirmPage('Reset settings','Restore the defaults on this screen? Your library, profiles and wallpaper will stay.',()=>{
 VeloraProfiles.store(VeloraProfiles.field('velora.preferences'),{});VeloraData.apply();window.dispatchEvent(new CustomEvent('velora-setting',{detail:'online'}));back()
 }))
}
function about(){
 screen('About Velora');sub('shield','Privacy & data',privacyNotice);section('Velora · 0.23 RC');info(native?'Android preview · Websites run in Android System WebView.':'Web preview · Websites open separately. Find, print, reader and site controls are in the Android app.');
 section('Quick tips');info('Press Alt + M for this menu. Use Page tools after visiting a site. Your library is stored locally per profile.');
 section('Privacy');info('No-history tabs skip Velora history, tab restore and recently closed lists. Websites can still store cookies. Saved items and downloaded files remain.');
 info('Bookmarks are saved on this device. Desktop-only tools are available in the Windows app.');
 row('message-square','Send feedback',()=>jump('#review'),'Copy feedback to share in chat');
 info('Icons by Lucide · QR Code Generator by Kazuhiko Arase')
}
Object.assign(icons,{"command": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-command\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3\" />\n</svg>\n", "pencil": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-pencil\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />\n  <path d=\"m15 5 4 4\" />\n</svg>\n", "layers": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-layers\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\" />\n  <path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\" />\n  <path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\" />\n</svg>\n", "trash-2": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-trash-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10 11v6\" />\n  <path d=\"M14 11v6\" />\n  <path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" />\n  <path d=\"M3 6h18\" />\n  <path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" />\n</svg>\n", "log-in": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-log-in\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m10 17 5-5-5-5\" />\n  <path d=\"M15 12H3\" />\n  <path d=\"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4\" />\n</svg>\n", "file": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-file\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" />\n  <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" />\n</svg>\n", "text": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-text\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21 5H3\" />\n  <path d=\"M15 12H3\" />\n  <path d=\"M17 19H3\" />\n</svg>\n", "log-out": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-log-out\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m16 17 5-5-5-5\" />\n  <path d=\"M21 12H9\" />\n  <path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" />\n</svg>\n", "settings": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-settings\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" />\n  <circle cx=\"12\" cy=\"12\" r=\"3\" />\n</svg>\n", "download": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-download\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 15V3\" />\n  <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />\n  <path d=\"m7 10 5 5 5-5\" />\n</svg>\n", "user-plus": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-user-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" />\n  <circle cx=\"9\" cy=\"7\" r=\"4\" />\n  <line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\" />\n  <line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\" />\n</svg>\n", "keyboard": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-keyboard\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10 8h.01\" />\n  <path d=\"M12 12h.01\" />\n  <path d=\"M14 8h.01\" />\n  <path d=\"M16 12h.01\" />\n  <path d=\"M18 8h.01\" />\n  <path d=\"M6 8h.01\" />\n  <path d=\"M7 16h10\" />\n  <path d=\"M8 12h.01\" />\n  <rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\" />\n</svg>\n", "history": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-history\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" />\n  <path d=\"M3 3v5h5\" />\n  <path d=\"M12 7v5l4 2\" />\n</svg>\n", "merge": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-merge\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m8 6 4-4 4 4\" />\n  <path d=\"M12 2v10.3a4 4 0 0 1-1.172 2.872L4 22\" />\n  <path d=\"m20 22-5-5\" />\n</svg>\n", "bookmark": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-bookmark\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\" />\n</svg>\n", "image": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-image\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\" />\n  <circle cx=\"9\" cy=\"9\" r=\"2\" />\n  <path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\" />\n</svg>\n", "refresh-cw": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-refresh-cw\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" />\n  <path d=\"M21 3v5h-5\" />\n  <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" />\n  <path d=\"M8 16H3v5\" />\n</svg>\n", "globe": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-globe\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" />\n  <path d=\"M2 12h20\" />\n</svg>\n", "upload": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-upload\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 3v12\" />\n  <path d=\"m17 8-5-5-5 5\" />\n  <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />\n</svg>\n", "menu": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-menu\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M4 5h16\" />\n  <path d=\"M4 12h16\" />\n  <path d=\"M4 19h16\" />\n</svg>\n", "folder-plus": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-folder-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 10v6\" />\n  <path d=\"M9 13h6\" />\n  <path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\" />\n</svg>\n", "file-json": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-file-json\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" />\n  <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" />\n  <path d=\"M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1\" />\n  <path d=\"M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1\" />\n</svg>\n", "panels-top-left": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-panels-top-left\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />\n  <path d=\"M3 9h18\" />\n  <path d=\"M9 21V9\" />\n</svg>\n", "plus": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 12h14\" />\n  <path d=\"M12 5v14\" />\n</svg>\n", "cloud": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-cloud\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9\" />\n</svg>\n"});
const isPC=!!window.desktop;
const spaceList=()=>read().spaces||[];
function spaces(){
 screen('Workspaces');
 const list=spaceList(),pages=state.list.filter(t=>!t.quiet&&clean(t.url)).map(t=>({url:t.url,title:t.title,group:t.group,pinned:t.pinned,name:t.name}));
 info('Save a set of tabs for later. Private and blank tabs are skipped.');
 row('folder-plus','Save open tabs',()=>{if(!pages.length)return flash('Open a regular website first');inputPage('Save workspace','Workspace name','',name=>{
 if(!name)return flash('Enter a name');
 const d=read();d.spaces=[{name,pages,at:Date.now()},...(d.spaces||[])];if(save(d))back();else flash('Storage full')
 })},pages.length+' pages ready');
 if(!list.length)return;
 section('On this device');
 for(const item of list)sub('layers',item.name,()=>{
 screen(item.name);
 row('panels-top-left','Open workspace',()=>{if(state.list.length+item.pages.length>64)return flash('Close some tabs first');run('restoreSet',item.pages)},'Adds regular tabs to this window');
 row('pencil','Rename workspace',()=>inputPage('Rename workspace','Name',item.name,name=>{if(name){const d=read();d.spaces.find(x=>x.at===item.at).name=name;if(save(d)){stack.splice(-2);spaces()}}}));
 row('trash-2','Delete workspace',()=>confirmPage('Delete workspace','Your open tabs will remain.',()=>{const d=read();d.spaces=d.spaces.filter(x=>x.at!==item.at);if(save(d)){stack.splice(-2);spaces()}}));
 section('Saved pages');for(const x of item.pages)row('globe',x.title,()=>run('open',x.url),x.url)
 },item.pages.length+' pages · '+new Date(item.at).toLocaleDateString())
}
function normalize(items){
 const map=new Map();
 for(const item of items){
 const url=clean(item?.url);if(!url||url.length>4096||map.has(url))continue;
 map.set(url,{url,title:String(item.title||new URL(url).hostname).slice(0,256),at:Date.now()})
 }
 return [...map.values()]
}
function moveData(){
 screen('Bookmarks');info('Import bookmarks from a browser HTML export or a Velora JSON file. Only HTTPS links are accepted. Existing links are kept.');
 const picker=el('input');picker.type='file';picker.accept='.html,.htm,.json';picker.hidden=true;body.append(picker);
 row('upload','Import bookmarks',()=>picker.click());
 picker.onchange=async()=>{
 const f=picker.files[0];if(!f)return;if(f.size>5000000)return flash('Maximum file size is 5 MB');
 try{
 const raw=await f.text();let items=[];
 if(/\.json$/i.test(f.name))items=JSON.parse(raw);
 else{
 const tpl=el('template');tpl.innerHTML=raw;
 items=[...tpl.content.querySelectorAll('a[href]')].map(a=>({url:a.getAttribute('href'),title:a.textContent.trim()}))
 }
 if(!Array.isArray(items))throw Error();
 const cleanItems=normalize(items);if(!cleanItems.length)return flash('No HTTPS bookmarks found');
 confirmPage('Import bookmarks','Merge '+cleanItems.length+' unique links into this profile?',()=>{
 const d=read(),before=d.bookmarks.length;d.bookmarks=normalize([...d.bookmarks,...cleanItems]);
 if(save(d)){back();flash((d.bookmarks.length-before)+' links added')}else flash('Storage full')
 })
 }catch{flash('Invalid bookmarks file')}finally{picker.value=''}
 };
 function exportFile(html){
 const items=normalize(read().bookmarks);if(!items.length)return flash('No bookmarks yet');
 const text=html?'<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Velora</TITLE><H1>Bookmarks</H1><DL><p>\n'+items.map(x=>{const a=el('a',x.title);a.href=x.url;return '<DT>'+a.outerHTML}).join('\n')+'\n</DL><p>':JSON.stringify(items,null,2);
 const a=el('a');a.download='Velora-bookmarks.'+(html?'html':'json');a.href=URL.createObjectURL(new Blob([text],{type:html?'text/html':'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 row('download','Export browser HTML',()=>exportFile(true));
 row('file-json','Export Velora JSON',()=>exportFile(false));
 sub('bookmark','Manage bookmarks',()=>library('bookmarks'));
}
function shortcuts(){
 screen('Keyboard shortcuts');
 for(const [name,keys] of [['Quick actions','Alt + K'],['Velora menu','Alt + M'],['Select multiple tabs','Ctrl + click'],['Select range','Shift + click'],['Close tab','Middle click'],['Tab options','Right click'],...(isPC?[['New tab','Ctrl + T'],['Private tab','Ctrl + Shift + N'],['Search tabs','Ctrl + Shift + A'],['New window','Ctrl + N'],['Next tab','Ctrl + Tab'],['Reopen closed tab','Ctrl + Shift + T'],['Address bar','Ctrl + L'],['Toggle vertical tabs','Ctrl + Alt + V'],['Save bookmark','Ctrl + D'],['Find','Ctrl + F'],['Print','Ctrl + P'],['Downloads','Ctrl + J'],['History','Ctrl + H'],['Full screen','F11']]:[])]){
 const r=el('div','','shortLine');r.append(el('span',name),el('kbd',keys));body.append(r)
 }
}
function quickActions(){
 screen('Quick actions');filter('Search actions, tabs and saved links');
 section('Browser');
 sub('layers','Workspaces',spaces);row('users','Profiles',()=>jump('#people'),VeloraProfiles.current().name);
 dashboard();sub('settings','Settings',preferences);sub('panels-top-left','Manage tabs',tabs);
 sub('bookmark','Import & export',moveData);sub('history','History',()=>library('history'));
 row('plus','New tab',()=>run('add'));row('image','Wallpapers',()=>{exit();window.openWallpapers()});
 if(isPC)pcRows();
 section('Open tabs');
 for(const x of state.list)row('globe',x.title,()=>run('select',x.key),x.url);
 if(read().bookmarks.length)section('Bookmarks');
 for(const x of read().bookmarks.slice(0,500))row('bookmark',x.title,()=>run('open',x.url),x.url);
 const input=body.querySelector('input');input.onkeydown=e=>{if(e.key==='Enter')body.querySelector('button.vRow:not([hidden])')?.click()};requestAnimationFrame(()=>input.focus())
}
const quickBtn=tool('command','Quick actions · Alt+K',()=>show(quickActions));quickBtn.classList.add('quickAction');$('#more').before(quickBtn);
window.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='k'&&!$('dialog[open]')){e.preventDefault();show(quickActions)}});
window.velShortcut=k=>{if(k==='bar')toggleStrip();else if(k==='bookmark'){addCurrent('bookmarks');bookmarksBar()}else if(k==='quick')show(quickActions);else if(k==='menu')openMenu();else if(k==='settings')show(preferences)};
function dashboard(){
 const wrap=el('div','','hubGrid');
 for(const [i,n,f] of [['layers','Workspaces',spaces],['bookmark','Bookmarks',()=>library('bookmarks')],['command','Actions',quickActions],['keyboard','Shortcuts',shortcuts]])wrap.append(btn(i,n,()=>push(f),'','hubTile'));
 body.append(wrap)
}
function introBox(title,text){const wrap=el('div','','featureIntro');wrap.append(el('b',title),el('span',text));body.append(wrap)}
function field(label,type='text',value=''){
 const x=el('input','','vInput');x.placeholder=label;x.setAttribute('aria-label',label);x.type=type;x.value=value;x.autocomplete='off';body.append(x);return x
}
Object.assign(icons,{"eye": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-eye\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\" />\n  <circle cx=\"12\" cy=\"12\" r=\"3\" />\n</svg>\n", "eye-off": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-eye-off\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49\" />\n  <path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\" />\n  <path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\" />\n  <path d=\"m2 2 20 20\" />\n</svg>\n", "star": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-star\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z\" />\n</svg>\n", "user": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-user\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" />\n  <circle cx=\"12\" cy=\"7\" r=\"4\" />\n</svg>\n"});
function privacyNotice(){
 screen('Privacy & data');
 section('Local profiles');
 info('Browsing history, tab addresses, notes, reminders, profile details, bookmarks and wallpapers live on this device. They can be accessed by people who share this device. A no-history tab skips Velora history, recently closed and saved tabs. Sites, downloads and system logs can still store data.');
 section('Search & services');
 info('Search terms go to your selected search engine. Weather requests send the selected location to Open-Meteo. Visual search uploads your chosen photo to Google Lens only when you submit it. Websites receive normal browsing requests.');
 section('Moving bookmarks');
 info('Use Import & export bookmarks in Settings to transfer a copy between devices. Keep the exported file private.');
 row('upload','Import & export bookmarks',()=>push(moveData));
 row('trash-2','Clear browsing data',()=>push(clearData));
}
const strip=el('div','','bookmarkStrip');
$('header').append(strip);
function bookmarksBar(){
 const on=settings().barVisible&&!tab().quiet;
 strip.hidden=!on;document.body.classList.toggle('hasStrip',on);strip.replaceChildren();
 if(!on)return;
 strip.append(tool('bookmark','Bookmarks',()=>show(()=>library('bookmarks'))));
 for(const x of read().bookmarks.slice(0,100)){
 const link=button(x.title,()=>action('go',x.url));link.title=x.url;strip.append(link)
 }
 strip.append(button('+ Save page',()=>{addCurrent('bookmarks');bookmarksBar()}))
}
function toggleStrip(){swap('barVisible',!settings().barVisible)}
window.addEventListener('velora-setting',()=>{bookmarksBar();action('refresh')});
dlg.addEventListener('close',()=>{bookmarksBar();action('refresh')});
window.refreshBar=bookmarksBar;bookmarksBar();action('refresh');

function mainMenu(){
 screen('Velora');
 const quick=el('div','','vQuick');body.append(quick);
 const navigate=k=>livePage?command(k==='forward'?'next':k):run(k);
 for(const [i,name,fn,disabled] of [
 ['arrow-left','Go back',()=>navigate('back'),!livePage&&!tab().back],
 ['arrow-right','Go forward',()=>navigate('forward'),!livePage&&!tab().forward],
 ['rotate-cw','Reload',()=>navigate('reload')],
 ['house','Home',()=>settings().home?run('go',settings().home):run('home')],
 ['bookmark-plus','Bookmark page',()=>addCurrent('bookmarks'),!url()]
 ]){const b=btn(i,name,fn,'','vSmall');b.disabled=!!disabled;quick.append(b)}
 if(url())sub('globe','Page tools',pageTools,new URL(url()).hostname+' · Share, translate & more');
 if(livePage){row('search','Find in page',()=>command('find'));toggle('monitor','Desktop site','desktop')}
 dashboard();sub('settings','Settings',preferences,settings().engine+' · Appearance, privacy & more');
 row('plus','New tab',()=>run('add'));
 row('eye-off','New no-history tab',()=>run('quiet'),'Cookies and downloads can remain');
 sub('panels-top-left','Manage tabs',tabs,state.list.length+' open · Groups & recently closed');
 section('Library');
 for(const k of libraryLinks){if(!native&&['offline','downloads'].includes(k))continue;sub(glyph[k],titles[k],()=>library(k))}
 sub('trash-2','Clear browsing data',clearData);
 section('Velora tools');sub('upload','Import & export bookmarks',moveData);
 row('users','Profiles',()=>jump('#people'));
 row('scan-line','Image search',()=>{exit(true);if(url())action('home');$('#camera').click()});
 row('sliders-horizontal','Customize home',()=>jump('#customize'));
 sub('info','Help & feedback',about)
}
function openMenu(){stack=[mainMenu];mainMenu();if(!dlg.open)dlg.showModal()}
$('#more').onclick=openMenu;
document.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='m'){e.preventDefault();if(dlg.open)exit();else if(!$('dialog[open]'))openMenu()}});
window.VeloraMenu={back,
 visited(u,t){if(clean(u))action('pageURL',{url:u,title:t})},
 page(u,t){if(!clean(u))return nativeCmd('resume');action('pageURL',{url:u,title:t});livePage=true;lastTitle=t;openMenu()},
 download(u,t){if(clean(u)&&!tab().quiet)saveItem('downloads',{url:u,title:t})},
 text(txt,save){if(!livePage||!dlg.open)return;if(!txt)return flash('No readable text found. Check JavaScript settings.');
 if(save){if(saveItem('offline',{title:label(),url:url(),text:txt}))flash('Saved to Offline pages')}else push(()=>reader(txt,label()))}
};
})();

})();

;(()=>{
 const list=el('div','','vMatches');
 list.id='vMatches';list.hidden=true;list.setAttribute('role','listbox');document.body.append(list);
 let index=-1,owner;
 function hide(){list.hidden=true;index=-1;owner?.setAttribute('aria-expanded','false');owner?.removeAttribute('aria-activedescendant');list.replaceChildren()}
 function show(input){
  hide();owner=input;const term=input.value.trim().toLowerCase();
  const tab=state?.list.find(x=>x.key===state.current);
  if(!term||!tab||tab.quiet)return;
  const saved=VeloraData.read(),seen=new Set();
  for(const [kind,rows] of [['Switch to tab',state.list.filter(t=>!t.quiet&&t.key!==tab.key)],['Bookmark',saved.bookmarks],['History',VeloraData.settings().history?saved.history:[]]]){
   for(const x of rows){
    const url=VeloraData.clean(x.url);
    if(!url||seen.has(url)||!(url+' '+x.title+' '+(x.name||'')).toLowerCase().includes(term))continue;
    seen.add(url);
    const b=button('',()=>{hide();input.blur();kind==='Switch to tab'?action('select',x.key):action('go',url)});
    b.type='button';b.tabIndex=-1;b.id='match'+seen.size;b.setAttribute('role','option');
    b.append(el('small',kind),el('strong',x.name||x.title||new URL(url).hostname),el('span',url));
    b.onmousedown=e=>e.preventDefault();list.append(b);
    if(seen.size===6)break
   }
   if(seen.size===6)break
  }
  if(!seen.size)return;
  const r=input.closest('form').getBoundingClientRect(),width=Math.min(innerWidth-20,Math.max(300,r.width));
  const bottom=window.visualViewport?.height||innerHeight,up=bottom-r.bottom<150&&r.top>bottom-r.bottom;
  Object.assign(list.style,{left:Math.max(10,Math.min(r.left,innerWidth-width-10))+'px',width:width+'px',top:up?'auto':r.bottom+6+'px',bottom:up?innerHeight-r.top+6+'px':'auto',maxHeight:Math.min(330,Math.max(70,(up?r.top:bottom-r.bottom)-18))+'px'});
  list.hidden=false;input.setAttribute('aria-expanded','true')
 }
 for(const x of [$('#query'),$('#url')]){
  x.setAttribute('role','combobox');x.setAttribute('aria-controls',list.id);x.setAttribute('aria-autocomplete','list');x.setAttribute('aria-expanded','false');
  x.addEventListener('input',()=>show(x));x.addEventListener('blur',()=>setTimeout(()=>{if(owner===x&&document.activeElement!==x)hide()},180));x.form.addEventListener('submit',hide);
  x.addEventListener('keydown',e=>{
   if(list.hidden||e.isComposing)return;
   if(e.key==='Escape'){e.preventDefault();hide();return}
   if(e.key==='Enter'&&index>=0){e.preventDefault();list.children[index].click();return}
   if(!['ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();const n=list.children.length;
   index=e.key==='ArrowUp'?(index<=0?n-1:index-1):(index+1)%n;
   Array.from(list.children).forEach((b,i)=>b.setAttribute('aria-selected',i===index));
   const chosen=list.children[index];x.setAttribute('aria-activedescendant',chosen.id);chosen.scrollIntoView({block:'nearest'})
  })
 }
 window.addEventListener('resize',hide);
 document.addEventListener('pointerdown',e=>{if(e.target!==owner&&!list.contains(e.target))hide()})
})();
