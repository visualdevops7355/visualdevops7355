import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {verifyBundle,files} from './verify.mjs';
import assert from 'node:assert/strict';

await verifyBundle('web');
const text=name=>readFile('web/'+name,'utf8');
const art={};
for(const name of files.filter(name=>/\.(webp|svg)$/.test(name))){
  const mime=name.endsWith('.svg')?'image/svg+xml':'image/webp';
  art[name]='data:'+mime+';base64,'+(await readFile('web/'+name)).toString('base64');
}

const css=(await text('style.css')).replace('url(sky.svg)','url('+art['sky.svg']+')');
let app=(await text('app.js')).replace("'url(\"wall-'+id+'.svg\")'","'url(\"'+window.wallAssets['wall-'+id+'.svg']+'\")'");
for(const name of ['sky.svg','wall-code.webp']){
  app=app.replace('url("'+name+'")','url("'+art[name]+'")');
}
const scripts=['window.wallAssets='+JSON.stringify(art)+';',await text('preview.js'),app];
const hashes=scripts.map(js=>"'sha256-"+createHash('sha256').update(js).digest('base64')+"'");
const tags=scripts.map(js=>'<script>'+js+'</script>').join('');
const notice=await text('NOTICE.txt');
const result=(await text('index.html'))
  .replace('<link rel="stylesheet" href="style.css?v=23">',()=>'<style>'+css+'</style>')
  .replace('<script src="preview.js?v=23"></script><script src="app.js?v=23"></script>',()=>tags)
  .replace("script-src 'self'","script-src "+hashes.join(' '))
  .replace('</body>',()=>'<!-- Notices\n'+notice.replaceAll('-->','-- >')+'\n--></body>');
assert(!result.includes('<script src=')&&!result.includes('url("wall-'));
await mkdir('dist',{recursive:true});
await writeFile('dist/Velora.html',result);
console.log('Created dist/Velora.html');
