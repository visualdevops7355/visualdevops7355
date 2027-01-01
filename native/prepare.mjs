// Keep the hosted demo intact. Assemble the native shell from the same UI.
import { cp, readFile, writeFile, mkdir } from 'node:fs/promises';
import { Script } from 'node:vm';
import { verifyBundle } from '../tools/verify.mjs';
import assert from 'node:assert/strict';
const platform=process.argv[2];
assert(['windows','android'].includes(platform));
await verifyBundle('web');
const root='build/'+platform+'/ui';
await mkdir(root,{recursive:true});
await cp('web',root,{recursive:true});
const read=name=>readFile('web/'+name,'utf8');
const write=(name,src)=>writeFile(root+'/'+name,src);
function patch(source,from,to){
  assert(source.includes(from),'Shell integration point changed: '+from.slice(0,60));
  return source.replace(from,()=>to);
}
let html=patch(await read('index.html'),'<script src="app.js?v=23">','<script src="host.js"></script><script src="app.js?v=23">');
html=patch(html,'<body>','<body data-platform="'+platform+'">');
html=patch(html,'<button id="back"', '<button id="toHome" title="Home" aria-label="Home"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 24 24"><path d="M3 10L12 3 21 10V21H15V14H9V21H3Z"/></svg></button><button id="back"');
await write('index.html',html);
await write('style.css',(await read('style.css'))+'\n#toHome{display:grid;place-items:center;padding:7px}#toHome:hover{background:#ffffff14} #page{padding:20px} #vMatches{z-index:10000} @media(max-width:480px){.nav{gap:2px;padding-inline:5px} #toHome{padding:5px}.nav #url{font-size:12px}}\n');
let preview=await read('preview.js');
preview=preview.replace(/if\(!bridge&&!isCurrent\)\{[^}]*?row\.append\(link\)\s*\}/,'');
preview=patch(preview,'Use ↗ to open two profiles side by side. External sites use the current browser’s cookies.',platform==='android'?'Profiles separate saved items. Website cookies are shared on this device.':'Profiles separate saved items. Website sessions last until you switch profiles or close Velora.');
preview=patch(preview,"const p=get('#page'),url=selected.h[selected.i];p.hidden=!url;"," const p=get('#page'),url=selected.h[selected.i];\n p.hidden=!url;\n if(window.VeloraHost){\n    p.textContent=selected.problem||'Opening website…';\n    window.VeloraHost.render(list,selected.key,pair,!!selected.problem);\n    return;\n }\n");

preview=patch(preview,"case 'reload':if(at(t))window.open(at(t),'_blank','noopener,noreferrer');else get('#query').value='';break;", "case 'reload':if(at(t)){t.problem='';window.VeloraHost.reload(t.key)}else get('#query').value='';break;");
preview=patch(preview,"case 'reloadMany':window.open(at(t),'_blank','noopener,noreferrer');break;","case 'reloadMany':batch.forEach(a=>window.VeloraHost.reload(a.key));break;");
preview=patch(preview,"t.title='';t.prev=at(t)","t.title='';t.problem='';t.prev=at(t)");
preview=patch(preview,'window.aster={listen:',(await readFile('native/navigation.js','utf8'))+'\nwindow.aster={listen:');
let app=await read('app.js');
app=patch(app,"else {row('external-link','Open in browser',()=>window.open(url(),'_blank','noopener,noreferrer'));info('External pages open in separate browser tabs. Use the browser’s own Find, Print and Site settings there.')}","else {row('search','Find in page',()=>{dlg.close();window.VeloraHost.find()});row('printer','Print or save PDF',()=>{dlg.close();window.VeloraHost.print()})}");
app=patch(app,app.split('\n').find(l=>l.includes('0.23 RC'))," screen('About Velora');sub('shield','Privacy & data',privacyNotice);section('Velora · 0.24 test build');info('"+(platform==='android'?'Android System WebView':'Windows · Electron and Chromium')+" · Use sample data for testing.');");
app=app.replace('Phone alerts are available in the Android app.','Keep the app open for reminders.').replace('Files are handled by your browser. Open its Downloads list to see them.',platform==='android'?'Use your system browser for file downloads.':'Choose a save location when a site starts a download.');
if(platform==='android'){
  app=patch(app,app.split('\n').find(l=>l.includes("a.download='Velora-bookmarks.'")),"  window.VeloraHost.exportFile(text,html);");
}
app=patch(app,"if(native){e.preventDefault();native.searchPhoto(canvas.toDataURL('image/jpeg',.86).split(',')[1])}","e.preventDefault();window.VeloraHost.lens(canvas.toDataURL('image/jpeg',.86).split(',')[1]);dialog.close();");
const host=await readFile('native/host.js','utf8');
for(const [name,src] of Object.entries({'host.js':host,'preview.js':preview,'app.js':app})){
  new Script(src,{filename:name});
  await write(name,src);
}
console.log('Prepared Velora for '+platform);
