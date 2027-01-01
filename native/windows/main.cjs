'use strict';
const {app,BrowserWindow,WebContentsView,session,ipcMain,dialog}=require('electron');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {randomUUID}=require('node:crypto');
const shell=pathToFileURL(path.join(__dirname,'ui','index.html')).href;
const smoke=process.argv.includes('--smoke-test');
if(smoke)app.setPath('userData',fs.mkdtempSync(path.join(app.getPath('temp'),'Velora-QA-')));
const webPrefs={sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,
  allowRunningInsecureContent:false,webviewTag:false,devTools:false,plugins:false,disableDialogs:true};
const views=new Map();
let win,pageSession,profile,frame,current;
function allowed(s){
  if(typeof s!=='string'||s.length>65536)return false;
  try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}
  catch{return false}
}
function emit(message){
  if(win&&!win.isDestroyed()&&win.webContents.getURL()===shell)win.webContents.send('velora:event',message);
}
function command(name){emit({kind:'action',name})}
function shortcuts(wc){
  wc.on('before-input-event',(e,i)=>{
    if(i.type!=='keyDown'||i.isAutoRepeat)return;
    const key=i.key.toLowerCase();
    const action=i.control?(i.shift?(key==='t'?'reopen':null):
      ({l:'location',t:'add',w:'close',r:'reload',d:'bookmark',tab:'next',f:'find',p:'print'})[key]):
      i.alt?({arrowleft:'back',arrowright:'forward',home:'home',m:'menu'})[key]:key==='f5'?'reload':null;
    if(!action)return;
    e.preventDefault();
    if(action==='print'){current?.wc.print();return}
    win.webContents.focus();command(action);
  });
}
function destroy(key){
  const rec=views.get(key);if(!rec)return;
  views.delete(key);
  if(current===rec)current=null;
  win.contentView.removeChildView(rec.view);
  if(!rec.wc.isDestroyed())rec.wc.close({waitForBeforeUnload:false});
}
function reset(){
  for(const k of [...views.keys()])destroy(k);
  const prev=pageSession;pageSession=null;profile=null;frame=null;
  if(prev)prev.clearStorageData().catch(()=>{});
}
function permissions(ses,local=false){
  // Only the trusted start page can ask for video. Remote pages get no device permissions.
  ses.setPermissionCheckHandler((wc,p)=>local&&p==='media'&&wc===win?.webContents&&wc.getURL()===shell);
  ses.setPermissionRequestHandler(async(wc,p,reply,details)=>{
    if(!local||p!=='media'||wc!==win?.webContents||wc.getURL()!==shell||
       details.mediaTypes?.length!==1||details.mediaTypes[0]!=='video')return reply(false);
    try{const result=await dialog.showMessageBox(win,{type:'question',buttons:['Cancel','Use camera'],
      defaultId:0,cancelId:0,message:'Use your camera for this image search?'});
      reply(result.response===1&&wc.getURL()===shell);
    }catch{reply(false)}
  });
  ses.setDevicePermissionHandler(()=>false);
  ses.on('will-download',(e,item)=>{
    if(!allowed(item.getURL())&&!(local&&item.getURL().startsWith('blob:'))){e.preventDefault();return}
    item.setSaveDialogOptions({title:'Save file from Velora',buttonLabel:'Save'});
  });
}
function attach(tab){
  const view=new WebContentsView({webPreferences:{...webPrefs,session:pageSession}});
  win.contentView.addChildView(view);view.setVisible(false);
  const wc=view.webContents,key=tab.key;
  const rec={key,view,wc,url:'',pending:false,blocked:false};views.set(key,rec);
  const active=()=>views.get(key)===rec&&!wc.isDestroyed();
  wc.setWindowOpenHandler(({url})=>{
    if(current===rec&&allowed(url))emit({kind:'open',url});
    return {action:'deny'};
  });
  const guard=(e,url)=>{if(!allowed(url))e.preventDefault()};
  wc.on('will-navigate',guard);
  wc.on('will-redirect',guard);
  wc.on('will-attach-webview',e=>e.preventDefault());
  wc.on('will-prevent-unload',e=>e.preventDefault());
  wc.on('enter-html-full-screen',()=>{if(!win.isDestroyed())win.setFullScreen(false)});
  function committed(url,replace){
    if(!active()||!allowed(url))return;
    const from=rec.url;
    rec.url=url;rec.pending=false;rec.blocked=false;
    emit({kind:'page',key,url,from,title:wc.getTitle(),replace});
  }
  wc.on('did-navigate',(_,url)=>committed(url,rec.pending));
  wc.on('did-navigate-in-page',(_,url,top)=>{if(top)committed(url,false)});
  wc.on('page-title-updated',()=>{
    if(active()&&rec.url===wc.getURL()&&!rec.pending)committed(rec.url,true);
  });
  wc.on('did-fail-load',(_,code,_desc,_url,top)=>{
    if(!active()||!top||code===-3)return;
    rec.blocked=true;rec.pending=false;view.setVisible(false);
    emit({kind:'failure',key,from:rec.url});
  });
  wc.on('render-process-gone',()=>{if(active()){
    rec.blocked=true;view.setVisible(false);emit({kind:'failure',key,from:rec.url});
  }});
  shortcuts(wc);
  return rec;
}
function load(rec,url,lens){
  rec.url=url;rec.pending=true;rec.blocked=false;
  const options={};
  if(lens&&url==='https://lens.google.com/v3/upload?hl=en'&&/^[a-z0-9+/]+=*$/i.test(lens)&&lens.length<=6000000){
    const boundary='Velora'+randomUUID().replaceAll('-','');
    options.extraHeaders='Content-Type: multipart/form-data; boundary='+boundary+'\r\n';
    options.postData=[{type:'rawData',bytes:Buffer.concat([
      Buffer.from('--'+boundary+'\r\nContent-Disposition: form-data; name="encoded_image"; filename="search.jpg"\r\nContent-Type: image/jpeg\r\n\r\n'),
      Buffer.from(lens,'base64'),Buffer.from('\r\n--'+boundary+'--\r\n')
    ])}];
  }
  rec.wc.loadURL(url,options).catch(()=>{});
}
function paint(m){
  if(!Array.isArray(m.tabs)||m.tabs.length>64||!Array.isArray(m.bounds)||m.bounds.length!==4||
    !m.bounds.every(Number.isFinite)||!/^main$|^p[a-f0-9]{24}$/.test(m.profile))return;
  if(profile!==m.profile){
    reset();profile=m.profile;
    pageSession=session.fromPartition('velora-'+randomUUID(),{cache:false});
    permissions(pageSession);
  }
  const [w,h]=win.getContentSize();
  const x=Math.max(0,Math.floor(m.bounds[0]*w)),y=Math.max(65,Math.ceil(m.bounds[1]*h));
  const width=Math.max(1,w-x),height=Math.max(1,h-y);
  const live=m.tabs.filter(t=>allowed(t.url)&&!t.sleep);
  const visible=[m.key,m.pair].filter(k=>live.some(t=>t.key===k));
  for(const [key,rec] of views){
    const t=live.find(t=>t.key===key);
    if(!t){destroy(key);continue}
    if(!visible.includes(key)||!m.visible)rec.view.setVisible(false);
    rec.wc.setAudioMuted(!!t.muted);
  }
  current=null;
  visible.forEach((key,index)=>{
    const tab=live.find(t=>t.key===key);
    const rec=views.get(key)||attach(tab);
    if(!index)current=rec;
    if(tab.url!==rec.url)load(rec,tab.url,index?null:m.lens);
    const size=Math.floor(width/visible.length);
    rec.view.setBounds({x:x+size*index,y,width:size,height});
    rec.wc.setAudioMuted(!!tab.muted);
    rec.view.setVisible(!!m.visible&&!rec.blocked&&y<h);
    rec.used=Date.now();
  });
  const unused=[...views.values()].filter(r=>!visible.includes(r.key)).sort((a,b)=>a.used-b.used);
  while(views.size>8&&unused.length)destroy(unused.shift().key);
  frame={...m,lens:undefined};
}
ipcMain.on('velora:request',(ev,m)=>{
  if(!win||win.isDestroyed()||ev.sender!==win.webContents||ev.senderFrame!==win.webContents.mainFrame||
    ev.senderFrame.url!==shell||!m)return;
  if(m.kind==='draw')paint(m);
  if(m.kind==='reload'){
    const rec=views.get(m.key);
    if(rec)load(rec,rec.url);
  }
  if(m.kind==='find'&&m.text)current?.wc.findInPage(String(m.text).slice(0,250));
  if(m.kind==='print')current?.wc.print();
});
function create(){
  win=new BrowserWindow({width:1290,height:820,minWidth:470,minHeight:460,autoHideMenuBar:true,
    backgroundColor:'#171a35',title:'Velora',icon:path.join(__dirname,'velora.ico'),
    webPreferences:{...webPrefs,partition:'persist:velora-ui',preload:path.join(__dirname,'preload.cjs')}});
  win.removeMenu();
  const wc=win.webContents;
  permissions(wc.session,true);
  wc.setWindowOpenHandler(()=>({action:'deny'}));
  wc.on('will-navigate',e=>e.preventDefault());
  wc.on('will-redirect',e=>e.preventDefault());
  wc.on('did-start-navigation',(_,url,inPlace,top)=>{if(top&&!inPlace)reset()});
  win.on('resize',()=>{if(frame)paint(frame)});
  win.on('close',reset);
  win.on('closed',()=>{win=null});
  shortcuts(wc);
  wc.loadURL(shell).catch(()=>app.exit(1));
}
app.on('window-all-closed',()=>app.quit());
app.whenReady().then(()=>{
  app.setAppUserModelId('io.github.visualdevops7355.VeloraPreview');
  create();
  if(smoke)selfTest().catch(e=>{console.error(e);app.exit(1)});
});
async function selfTest(){
  const assert=require('node:assert/strict');
  const wait=async fn=>{
    for(let i=0;i<180;i++){if(await fn())return;await new Promise(r=>setTimeout(r,200))}
    throw Error('Velora smoke test timed out');
  };
  const evaluate=code=>win.webContents.executeJavaScript(code);
  await wait(()=>frame?.tabs.length===1);
  assert.equal(await evaluate('typeof require'),'undefined');
  assert.equal(await evaluate('!!document.querySelector("#query")'),true);
  emit({kind:'action',name:'go',url:'https://example.org/'});
  await wait(()=>current&&!current.pending&&!current.wc.isLoading()&&current.wc.getURL()==='https://example.org/');
  assert.equal(await current.wc.executeJavaScript("typeof window.veloraNative+':'+typeof require"),'undefined:undefined');
  assert.equal(await current.wc.executeJavaScript("document.title"),'Example Domain');
  command('add');await wait(()=>frame?.tabs.length===2&&!current);
  command('close');await wait(()=>frame?.tabs.length===1&&!!current);
  command('home');await wait(()=>frame?.tabs.length===1&&!current);
  console.log('PASS Windows, real HTTPS page, renderer isolation, switch and close, home');
  fs.writeFileSync(path.join(app.getPath('userData'),'velora-smoke.ok'),'passed');
  app.exit(0);
}
