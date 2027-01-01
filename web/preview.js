window.VeloraProfiles=(()=>{
 // Discard the previous build's app-only handoff data without touching website cookies.
 try{
  sessionStorage.removeItem('velora.startLogin');
  for(const key of Object.keys(sessionStorage)){
   if(/^velora[.]web[.]session[.](main|p[a-f0-9]{24})$/.test(key))sessionStorage.removeItem(key);
  }
 }catch{}
 const registry='velora.people.1',last='velora.active',bridge=window.AsterAlerts;
 const colors=['#c9b7ff','#90e2ff','#9bf3ce','#ffb4a2','#ffda89','#ffaddc'];
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
 const people=()=>read(registry,[{id:'main',name:read('aster-home-v2',{}).name||'Personal',color:0}]);
 const field=(key,id=active)=>id==='main'?key:key+':'+id;
 const store=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
 const url=new URL(location.href);
 let target=url.searchParams.get('profile');
 try{target=target||(!bridge&&sessionStorage.getItem(last))||localStorage.getItem(last)}catch{}
 const active=people().find(p=>p.id===target)?.id||'main';
 const current=()=>people().find(p=>p.id===active);
 try{
  if(!localStorage.getItem(registry))store(registry,people());
  if(!bridge){sessionStorage.setItem(last,active);if(url.searchParams.has('profile')){url.searchParams.delete('profile');history.replaceState(null,'',url)}}
 }catch{}
 bridge?.useProfile?.(active);
 function switchTo(id){
  try{localStorage.setItem(last,id);if(!bridge)sessionStorage.setItem(last,id)}
  catch{alert('Enable local storage to switch profiles.');return}
  location.reload()
 }
 function sync(){
  if(!bridge)return;
  const tasks=people().flatMap(p=>(read(field('aster-home-v2',p.id),{}).tasks||[]).filter(t=>!t.done&&t.at>Date.now()).map(t=>({...t,name:p.name+' · '+t.name})));
  bridge.schedule(JSON.stringify(tasks))
 }
 const trigger=document.querySelector('#people'),panel=document.createElement('dialog');
 panel.id='peoplePanel';panel.setAttribute('aria-label','Manage profiles');document.body.append(panel);
 function make(tag,txt,cl=''){const node=document.createElement(tag);node.textContent=txt;node.className=cl;return node}
 function btn(txt,handler,cl=''){const b=make('button',txt,cl);b.type='button';b.onclick=handler;return b}
 const pets=['Mochi · Panda','Maple · Fox','Miso · Cat','Coco · Bear','Pip · Bunny','Kiwi · Frog','Pebble · Penguin','Sunny · Chick','Boba · Koala','Taro · Puppy'];
 function petArt(index){
  const ink='#302339',milk='#fff8ef',pink='#ff93a5';
  const ellipse=(x,y,w,h,c,r=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'" transform="rotate('+r+' '+x+' '+y+')"/>';
  const path=(d,c)=>'<path fill="'+c+'" d="'+d+'"/>';
  const line=d=>'<path fill="none" stroke="'+ink+'" stroke-linecap="round" stroke-width="2.6" d="'+d+'"/>';
  const pair=shape=>shape+'<g transform="translate(100 0) scale(-1 1)">'+shape+'</g>';
  const eye=(x,y)=>ellipse(x,y,4.5,5.6,ink)+ellipse(x-1.3,y-2,1.55,1.65,'white');
  const blush=pair(ellipse(24,65,6.4,3.3,pink));
  const smile=line('M44 68 Q50 75 56 68');
  const nose=path('M45 61Q50 59 55 61Q56 64 50 67Q44 64 45 61',ink)+line('M50 66Q47 73 42 68M50 66Q53 73 58 68');
  const fur=['#fffefe','#ff9148','#ffcd85','#bd7548','#fff7f1','#86dd87','#394463','#ffdf60','#b1bfdc','#ffe5b4'][index];
  let ears='',details='',mouth=nose,eyes=eye(34,55)+eye(66,55),head=ellipse(50,57,37,32,'url(#fur)'),extra='';
  switch(index){
   case 0:
    ears=pair(ellipse(22,30,14,14,ink));
    details=pair(ellipse(33,54,11.5,13,'#47394c',32));
    extra=ellipse(55,24,10,4,'#478446',-30)+ellipse(43,24,8,4,'#88bc54',27);break;
   case 1:
    ears=pair(path('M13 46Q4 7 17 15L42 31Z',fur)+path('M18 37L16 22 31 34Z','#87384a'));
    details=pair(path('M50 67Q34 43 11 55Q15 85 50 90Z',milk));break;
   case 2:
    ears=pair(path('M12 51Q9 8 19 14L43 33Z',fur)+path('M19 38L18 22 32 34Z',pink));
    details=pair(path('M15 51L25 56 14 58Z','#dc893f')+path('M38 26Q40 44 44 27Z','#dc893f'))+path('M46 25Q51 52 54 25Z','#dc893f');
    extra=pair(line('M20 64L8 61M21 68L10 70'));break;
   case 3:
    ears=pair(ellipse(22,31,15,15,'#ac613a')+ellipse(22,31,8,8,'#ffbc95'));
    details=ellipse(50,67,15,12,'#ffdbb1');break;
   case 4:
    ears=pair(ellipse(32,27,11,24,milk,-12)+ellipse(32,25,5.5,16,'#ffb1be',-12));
    head=ellipse(50,60,36,30,'url(#fur)');
    extra=ellipse(71,32,7,5,'#fa5781',-30)+ellipse(60,32,7,5,'#fa5781',30)+ellipse(65,32,4,4,'#ffadc5');break;
   case 5:
    ears=pair(ellipse(29,37,16,16,fur));head=ellipse(50,60,39,28,'url(#fur)');
    details=ellipse(50,74,25,13,'#d4f5a9')+pair(ellipse(29,40,11,12,milk));
    eyes=eye(29,40)+eye(71,40);mouth=line('M37 58Q50 71 63 58');break;
   case 6:
    head=ellipse(50,55,37,37,'url(#fur)');
    details=pair(ellipse(37,58,20,24,milk))+ellipse(50,72,22,13,milk);
    mouth=path('M41 62Q50 54 59 62L50 70Z','#ff9835');break;
   case 7:
    ears=path('M42 32Q28 9 48 21Q59 3 58 27Z',fur);
    mouth=ellipse(50,64,9,6,'#ef872a')+path('M41 64Q50 53 59 64Z','#ffad30');
    eyes=eye(34,55)+line('M61 56Q66 49 71 56');break;
   case 8:
    ears=pair(ellipse(18,39,17,18,'#93a2c4')+ellipse(18,39,11,12,'#ffbec2'));
    head=ellipse(50,57,33,32,'url(#fur)');
    mouth=ellipse(50,60,7,10,ink)+ellipse(48,55,2,2,'#968a9b')+line('M46 71Q50 75 54 71');break;
   case 9:
    details=ellipse(34,50,13,15,'#ba753e')+ellipse(50,67,16,13,milk);
    extra=pair(ellipse(18,42,10,23,'#9a583e',16));
    mouth=ellipse(50,71,5,7,'#ff8498')+nose;break;
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="fur" cx=".43" cy=".3" r=".76"><stop stop-color="'+fur+'"/><stop offset=".72" stop-color="'+fur+'"/><stop offset="1" stop-color="'+fur+'" stop-opacity=".76"/></radialGradient></defs>'+ellipse(50,87,27,5,'#30233923')+ears+head+details+blush+eyes+mouth+extra+'</svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 }
 const petURIs=pets.map((_,i)=>petArt(i));
 const accents=['#cbb7ff','#a5f4dd','#ffc99e','#97d7ff','#ffc3e6','#ffe092'];
 function accentFor(person,prefs){
  const value=prefs.accent??person.accent;
  if(Number.isInteger(value)&&accents[value])return accents[value];
  if(value===undefined&&prefs.theme)return accents[prefs.theme];
  const auto={classic0:0,classic1:1,classic2:2,pine:1,jade:1,reef:1,aurora:1,sage:1,dawn:4,orbit:4,pearl:0,lilac:0,tide:3,code:3,grid:3,luna:3,sand:2};
  return accents[auto[prefs.wall]]||colors[person.color]||accents[0]
 }
 function avatar(person){
  const a=make('span',Array.from(person.name)[0].toUpperCase(),'portrait');
  if(Number.isInteger(person.pet)&&petURIs[person.pet]){
   const img=make('img','');img.src=petURIs[person.pet];img.alt=pets[person.pet];a.replaceChildren(img)
  }
  let bg=colors[person.color];
  if(person.pet==='logo'){
   a.classList.add('logoFace');
   const logo=document.querySelector('.mark svg').cloneNode(true);logo.querySelector('defs').remove();
   logo.querySelectorAll('path').forEach(n=>{if(n.getAttribute('fill').startsWith('url'))n.removeAttribute('fill')});
   a.replaceChildren(logo);
   if(person.id)bg=accentFor(person,read(field('aster-home-v2',person.id),{}))
  }
  a.style.setProperty('--tone',bg);return a
 }
 function paint(){
  const p=current();if(!p)return;
  trigger.replaceChildren(avatar(p));trigger.title='Profiles · '+p.name;trigger.setAttribute('aria-label',trigger.title);document.title='Velora · '+p.name;window.dispatchEvent(new Event('profilepaint'))
 }
 function heading(label){panel.classList.remove('compactProfile');
  panel.replaceChildren();
  const top=make('div','','peopleHead');top.append(make('h2',label),btn('×',()=>panel.close(),'closePeople'));
  top.lastChild.setAttribute('aria-label','Close profiles');panel.append(top)
 }
 function overview(){
  panel.classList.add('compactProfile');
  const me=current();if(!me)return;
  panel.replaceChildren();
  const glyph=k=>{const span=make('span','','pGlyph');span.innerHTML={"pencil": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-pencil\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />\n  <path d=\"m15 5 4 4\" />\n</svg>\n", "palette": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-palette\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z\" />\n  <circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\" />\n  <circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\" />\n  <circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\" />\n  <circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />\n</svg>\n", "settings": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-settings\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" />\n  <circle cx=\"12\" cy=\"12\" r=\"3\" />\n</svg>\n", "log-out": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-log-out\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m16 17 5-5-5-5\" />\n  <path d=\"M21 12H9\" />\n  <path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" />\n</svg>\n", "user-plus": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-user-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" />\n  <circle cx=\"9\" cy=\"7\" r=\"4\" />\n  <line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\" />\n  <line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\" />\n</svg>\n", "users": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-users\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M14 22v-1a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v1\" />\n  <path d=\"M22 16v-1a3 3 0 0 0-3-3h-4\" />\n  <circle cx=\"16\" cy=\"5\" r=\"3\" />\n  <circle cx=\"8\" cy=\"11\" r=\"3\" />\n</svg>\n", "hat-glasses": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-hat-glasses\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M14 18a2 2 0 0 0-4 0\" />\n  <path d=\"m19 11-2.11-6.657a2 2 0 0 0-2.752-1.148l-1.276.61A2 2 0 0 1 12 4H8.5a2 2 0 0 0-1.925 1.456L5 11\" />\n  <path d=\"M2 11h20\" />\n  <circle cx=\"17\" cy=\"18\" r=\"3\" />\n  <circle cx=\"7\" cy=\"18\" r=\"3\" />\n</svg>\n", "key-round": "<!-- @license lucide-static v1.97.0 - ISC -->\n<svg\n  class=\"lucide lucide-key-round\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" />\n  <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />\n</svg>\n"}[k];return span};
  function item(k,label,fn,cls='pAction'){
   const a=btn('',fn,cls);a.setAttribute('aria-label',label);a.append(glyph(k),make('span',label));return a
  }
  const card=make('div','','pCard'),entry=make('div','','pTop');
  entry.append(make('span','Current profile'),item('pencil','Edit profile',()=>editor(me),'pEdit'));
  entry.lastChild.title='Edit profile';
  const face=btn('',()=>editor(me),'pFace');face.setAttribute('aria-label','Change profile picture');face.append(avatar(me));
  card.append(entry,face);
  card.append(make('strong',me.name,'pDisplay'),make('small','Saved on this device','pStatus'));
  panel.append(card);
  panel.append(item('palette','Customize profile',()=>editor(me)));
  if(window.desktop)panel.append(item('key-round','Password manager',()=>{panel.close();window.VeloraMenu.passwords()}));
  const head=make('div','','pTop switchHead');head.append(make('span','Other profiles'),item('settings','Manage profiles',manage,'pEdit'));head.lastChild.title='Manage profiles';panel.append(head);
  for(const p of people().filter(x=>x.id!==active)){
   const a=btn('',()=>switchTo(p.id),'pAction');a.append(avatar(p),make('span',p.name));panel.append(a)
  }
  if(people().length<10)panel.append(item('user-plus','Add Velora profile',()=>editor(),'pAction newPerson'));
  if(window.desktop)panel.append(item('hat-glasses','Open guest window',()=>{panel.close();desktop.cmd('new-window')}));
  panel.append(item('users','Manage profiles',manage));
 }
 function manage(){
  heading('Manage profiles');
  panel.append(btn('‹ Back to profile',overview,'peopleBack'));
  const all=people().sort((a,b)=>Number(b.id===active)-Number(a.id===active));
  const area=make('div','','peopleList');
  for(const p of all){
   const isCurrent=p.id===active;
   const row=make('div','',isCurrent?'person selected':'person');
   const use=btn('',()=>isCurrent?panel.close():switchTo(p.id),'usePerson');
   const copy=make('span','','personName');copy.append(make('b',p.name));
   const count=read(field('velora.tabs',p.id),{})?.tabs?.length||1;
   copy.append(make('small',(isCurrent?'✓ Active · ':'')+count+(count===1?' tab':' tabs')));
   use.append(avatar(p),copy);row.append(use);
   if(!bridge&&!isCurrent){
    const link=make('a','↗','newWindow'),u=new URL(location.href);u.searchParams.set('profile',p.id);
    link.href=u.href;link.target='_blank';link.rel='noopener';link.title='Open '+p.name+' in a new browser tab';link.setAttribute('aria-label',link.title);row.append(link)
   }
   const edit=btn('Edit',()=>editor(p),'editPerson');edit.setAttribute('aria-label','Edit '+p.name);
   row.append(edit);area.append(row)
  }
  panel.append(area);
  if(all.length<10)panel.append(btn('+  Add profile',()=>editor(),'addPerson'));
  panel.append(make('p','Tabs, shortcuts, wallpaper, weather and reminders are saved separately on this device.'));
  const siteNote=!bridge?'Use ↗ to open two profiles side by side. External sites use the current browser’s cookies.':bridge.separateProfiles?.()?'Website cookies are separate on this WebView.':'This WebView shares website sign-ins across profiles.';
  panel.append(make('small',siteNote+' Anyone with access to this device can switch profiles.'))
 }
 function editor(p){
  heading(p?'Edit profile':'New profile');
  let tone=p?.color??people().length%colors.length;
  const form=make('form',''),label=make('label','Profile name'),input=make('input','');
  input.value=p?.name||'';input.placeholder='Work, College, Personal…';input.maxLength=28;input.required=true;input.autocomplete='off';label.append(input);
  const icon=make('div','','livePortrait'),palette=make('div','','tones');
  let pet=p?p.pet??null:'logo';
  const petGrid=make('div','','petGrid'),petHead=make('div','','petHead');
  const initial=btn('Use initial',()=>{pet=null;render()});
  const useLogo=btn('Logo',()=>{pet='logo';render()});
  petHead.append(make('span','Profile picture'),useLogo,initial);
  const render=()=>{
   useLogo.setAttribute('aria-pressed',String(pet==='logo'));initial.setAttribute('aria-pressed',String(pet===null));
   petGrid.querySelectorAll('button').forEach((b,i)=>{b.setAttribute('aria-pressed',String(pet===i));b.firstChild.style.setProperty('--tone',colors[tone])});
   icon.replaceChildren(avatar({name:input.value.trim()||'V',color:tone,pet,id:p?.id,accent:p?.accent}));Array.from(palette.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(tone===i)))};
  colors.forEach((c,i)=>{const b=btn('',()=>{tone=i;render()});b.style.setProperty('--tone',c);b.setAttribute('aria-label',['Lavender','Sky','Mint','Coral','Honey','Rose'][i]);palette.append(b)});
  pets.forEach((name,i)=>{
   const b=btn('',()=>{pet=i;render()});b.title=name;b.setAttribute('aria-label',name);
   b.append(avatar({name,pet:i,color:tone}));petGrid.append(b)
  });
  input.oninput=()=>{if(pet===null)render()};render();
  const error=make('small','','peopleError'),save=make('button',p?'Save changes':'Create and switch','addPerson');
  const old=p?read(field('aster-home-v2',p.id),{}):{};
  const greetLabel=make('label','Greeting name'),greet=make('input','');
  greet.maxLength=28;greet.autocomplete='off';greet.placeholder='Same as profile name';
  greet.value=p?.greeting??(old.name===p?.name?'':old.name||'');greetLabel.append(greet);
  save.type="submit";form.append(icon,petHead,petGrid,label,make("small","Avatar background"),palette,greetLabel,error,save,btn('Back to profiles',overview,'peopleBack'));
  if(!p)save.before(make('small','Your bookmarks, shortcuts and settings stay on this device.'));
  form.onsubmit=e=>{
   e.preventDefault();const name=input.value.trim(),list=people();
   if(!name){error.textContent='Enter a profile name.';return}
   if(list.some(x=>x.id!==p?.id&&x.name.toLowerCase()===name.toLowerCase())){error.textContent='Choose a different name.';return}
   if(!p&&list.length>=10){overview();return}
   const id=p?.id||'p'+Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
   const person={name,id,pet,color:tone,greeting:greet.value.trim(),accent:p?.accent};
   try{
    store(registry,p?list.map(x=>x.id===id?person:x):[...list,person]);
    sync();if(!p){switchTo(id);return}
    paint();overview()
   }catch{error.textContent='Could not save. Check device storage.'}
  };
  panel.append(form);
  if(p&&p.id!=='main')panel.append(btn('Remove profile',()=>remove(p),'removePerson'));
  input.focus()
 }
 function remove(p){
  heading('Remove profile?');
  panel.append(make('p','This removes “'+p.name+'” and its saved tabs, shortcuts, preferences and reminders from Velora on this device. This cannot be undone.'));
  panel.append(btn('Cancel',overview,'addPerson'),btn('Remove permanently',async()=>{
   store(registry,people().filter(x=>x.id!==p.id));
   for(const k of ['velora.library','velora.preferences','velora.tabs','aster-home-v2','aster-weather-v1'])localStorage.removeItem(field(k,p.id));
   await window.purgeVeloraPhotos?.(p.id);bridge?.removeProfile?.(p.id);sync();
   if(p.id===active)switchTo('main');else overview()
  },'removePerson'))
 }
 trigger.onclick=()=>{overview();panel.showModal()};
 panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}});
 window.addEventListener('storage',e=>{if(e.key===registry){if(!current())switchTo('main');else{paint();if(panel.open)overview()}}});
 paint();
 return {field,sync,current,read,store,accentFor,accents,paint,overview,editCurrent(){editor(current());if(!panel.open)panel.showModal()}}
})();
window.VeloraData=(()=>{
 const P=VeloraProfiles, key=P.field('velora.library'),native=window.AsterAlerts;
 const defaults={idle:'0',askSites:true,newLinks:true,engine:'Google',restore:true,history:true,closed:true,limit:'100',clock:true,weather:true,links:true,art:true,glow:true,motion:true,night:false,contrast:false,compact:false,font:'100',language:'hi',js:true,images:true,desktop:false,zoom:'100',media:false,storage:true,dark:false,tracker:true,online:true,home:'',vertical:false,dense:false,thirdParty:false,refresh:'15'};
 const endpoints={Google:'https://www.google.com/search?q=',Bing:'https://www.bing.com/search?q=',DuckDuckGo:'https://duckduckgo.com/?q=',Brave:'https://search.brave.com/search?q=',Yahoo:'https://search.yahoo.com/search?p=',Wikipedia:'https://en.wikipedia.org/wiki/Special:Search?search='};
 const settings=()=>({...defaults,...P.read(P.field('velora.preferences'),{})});
 const read=()=>({history:[],closed:[],bookmarks:[],reading:[],collections:[],offline:[],downloads:[],notes:[],...P.read(key,{})});
 const save=data=>{try{P.store(key,data);return true}catch{return false}};
 function clean(raw){try{let u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
 function record(list,url,title){
  const opt=settings();if(!opt[list]||!clean(url)||url.length>4096)return;
  const d=read();d[list]=[{url,title:title||new URL(url).hostname,at:Date.now()},...d[list].filter(r=>r.url!==url)].slice(0,list==='closed'?20:+opt.limit);save(d)
 }
 function apply(){
  const o=settings(),body=document.body;
  for(const k of ['clock','weather','links','art','glow','motion'])body.classList.toggle('no-'+k,!o[k]);
  for(const k of ['night','contrast','compact'])body.classList.toggle('v-'+k,o[k]);
  body.style.setProperty('--v-size',o.font+'%');
  const url=document.querySelector('#url');url.placeholder='Search '+o.engine+' or enter an HTTPS address';
  native?.configure?.(JSON.stringify(o))
 }
 function set(k,v){P.store(P.field('velora.preferences'),{...settings(),[k]:v});apply();window.dispatchEvent(new CustomEvent('velora-setting',{detail:k}))}
 apply();
 return {settings,endpoints,read,save,clean,record,apply,set,defaults,native}
})();
(()=>{
const on={},emit=(k,v)=>on[k]?.(v),get=s=>document.querySelector(s);
let tabs=[],selected,id=0;
function add(u='',quiet=false){selected={key:++id,h:[''],i:0,quiet};tabs.push(selected);if(u)go(u)}
function go(v){
 v=v.trim();if(!v)return;
 if(/^[\w.-]+\.[a-z]+(\/.*)?$/i.test(v))v='https://'+v;
 let url;try{url=new URL(v);if(url.protocol!=='https:'||url.username||url.password)throw Error()}catch{url=new URL(VeloraData.endpoints[VeloraData.settings().engine]+encodeURIComponent(v))}
 selected.h.splice(++selected.i,Infinity,url.href);
}
const tabKey=VeloraProfiles.field('velora.tabs');
function draw(){
 if(!by(pair)||pair===selected.key||!at(selected)||!at(by(pair)))pair=0;
 selected.sleep=false;
 const seenGroups=new Set();
 tabs=tabs.flatMap(t=>{if(!t.group)return [t];if(seenGroups.has(t.group))return [];seenGroups.add(t.group);return tabs.filter(x=>x.group===t.group)});
 tabs.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
 for(const t of tabs)if(t.prev!==at(t)){t.title='';t.prev=at(t)}
 
 const kept=tabs.filter(t=>!t.quiet);
 try{if(VeloraProfiles.current())VeloraProfiles.store(tabKey,{tabs:kept.map(t=>({url:t.h[t.i],pinned:!!t.pinned,group:t.group||'',name:t.name,mute:t.mute,fold:t.fold})),index:Math.max(0,kept.indexOf(selected))})}catch{}

 const list=tabs.map(t=>{let url=t.h[t.i];return {url,key:t.key,pinned:t.pinned,group:t.group,quiet:t.quiet,name:t.name,fold:t.fold,sleep:t.sleep,mute:t.mute,audio:t.audio,loading:t.loading,title:t.name||t.title||(url?new URL(url).hostname:'New tab'),back:t.i>0,forward:t.i+1<t.h.length}});
 emit('state',{list,current:selected.key,pair});
 const p=get('#page'),url=selected.h[selected.i];p.hidden=!url;
 if(url){
 const u=new URL(url);p.innerHTML='<h2></h2><p></p><a target="_blank" rel="noopener noreferrer">Open in browser ↗</a>';
 p.firstChild.textContent=u.hostname;p.querySelector('p').textContent=(u.searchParams.get('q')||u.pathname)+' · External pages open in a separate browser tab in this preview.';p.querySelector('a').href=url;
 }
}
const savedTabs=VeloraProfiles.read(tabKey,null);
if(VeloraData.settings().restore&&Array.isArray(savedTabs?.tabs)&&savedTabs.tabs.length){
 for(const row of savedTabs.tabs.slice(0,64)){add(VeloraData.clean(row.url));selected.pinned=!!row.pinned;Object.assign(selected,{group:row.group||'',name:row.name,fold:row.fold})}
 selected=tabs[savedTabs.index]||tabs[0];
}else add();
window.addEventListener('resize',draw);
let pair=0;
const at=t=>t.h[t.i],by=k=>tabs.find(x=>x.key===k);
function focusTab(t){
 if(!t)return;
 if(t.key===pair)pair=selected.key;else if(t!==selected)pair=0;
 selected=t;t.sleep=false;t.used=Date.now();
 if(t.group)tabs.filter(a=>a.group===t.group).forEach(a=>a.fold=false)
}
function removeMany(items){
 const pos=tabs.indexOf(selected);
 for(const t of items)if(!t.quiet)VeloraData.record('closed',at(t),t.name||t.title);
 tabs=tabs.filter(t=>!items.includes(t));
 if(!tabs.length)add();
 if(!tabs.includes(selected))focusTab(tabs[Math.min(pos,tabs.length-1)])
}
function perform(k,v){
 const t=by(v?.key)||selected,i=tabs.indexOf(t),ids=v?.ids||[t.key],batch=tabs.filter(x=>ids.includes(x.key));
 switch(k){
 case 'restoreSet':{
 if(!Array.isArray(v)||tabs.length+v.length>64)return;
 for(const x of v){if(!VeloraData.clean(x.url))continue;add(x.url);Object.assign(selected,{name:x.name,group:x.group,pinned:x.pinned})}
 pair=0;break}
 case 'select':focusTab(by(v));break;
 case 'close':if(by(v))removeMany([by(v)]);break;
 case 'remove':removeMany(batch.filter(a=>!a.pinned));break;
 case 'closeAll':case 'closeOthers':removeMany(tabs.filter(a=>!a.pinned&&(k==='closeAll'||a!==selected)));break;
 case 'pin':{const val=!t.pinned;for(const x of batch){x.pinned=val;x.group=''}break}
 case 'group':for(const x of batch){x.group=typeof v==='string'?v:v.name;x.fold=false;if(x.group)x.pinned=false}break;
 case 'fold':{let val=!t.fold;for(const x of tabs)if(x.group===t.group)x.fold=val;break}
 case 'move':{const dest=by(v.dest);if(!dest||t===dest||!!t.pinned!==!!dest.pinned)break;tabs.splice(i,1);tabs.splice(tabs.indexOf(dest)+(v.after?1:0),0,t);break}
 case 'rename':t.name=v.name;break;
 case 'mute':{const m=!t.mute;batch.forEach(a=>a.mute=m);break}
 case 'sleep':batch.filter(a=>a!==selected&&!a.pinned&&a.key!==pair&&at(a)&&!a.audio).forEach(a=>a.sleep=true);break;
 case 'split':pair=v.key||0;if(pair)by(pair).sleep=false;break;
 case 'reopen':{
 const d=VeloraData.read();if(!d.closed.length)return emit('notice','No recently closed pages');
 if(tabs.length>=64)return emit('notice','64 tabs open. Close a tab first.');
 add(d.closed.shift().url);VeloraData.save(d);pair=0;break}
 case 'add':case 'open':case 'quiet':case 'right':case 'dup':case 'background':{
 if(tabs.length>=64)return emit('notice','64 tabs open. Close a tab first.');
 const old=selected;
 add(k==='dup'?at(t):k==='right'?'':v,k==='quiet'||(['dup','right'].includes(k)&&t.quiet)||k==='background'&&old.quiet);
 if(['right','dup','background'].includes(k)){selected.group=t.group;tabs.splice(i+1,0,tabs.pop())}
 if(k==='background')selected=old;else pair=0;
 break}
 case 'go':go(v);break;
 case 'home':selected.h.splice(++selected.i,Infinity,'');break;
 case 'back':if(selected.i)selected.i--;break;
 case 'forward':if(selected.i+1<selected.h.length)selected.i++;break;
 case 'reload':if(at(t))window.open(at(t),'_blank','noopener,noreferrer');else get('#query').value='';break;
 case 'reloadMany':window.open(at(t),'_blank','noopener,noreferrer');break;
 }
 if(['go','open','back','forward','select','dup'].includes(k)&&!selected.quiet)VeloraData.record('history',at(selected));
 draw()
}
window.aster={listen:(k,f)=>on[k]=f,action:perform};
const d=document.createElement('dialog');d.innerHTML='<h2>What would you change?</h2><p>Copy your suggestion to share it. Nothing is sent automatically.</p><textarea placeholder="Example — make the tab titles larger."></textarea><div class="row"><button>Close</button><button>Copy feedback</button></div>';document.body.append(d);
get('#review').onclick=()=>d.showModal();d.querySelector('button').onclick=()=>d.close();
d.querySelector('button:last-child').onclick=async()=>{const a=d.querySelector('textarea');a.select();if(!a.value.trim())return;try{await navigator.clipboard.writeText('Velora preview — '+a.value);d.close();emit('notice','Feedback copied.')}catch{a.focus();a.select();d.querySelector('p').textContent='Press Ctrl+C, then paste in ChatGPT.'}};
})();
