import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export const files = [
  'index.html','style.css','preview.js','app.js','NOTICE.txt','sky.svg','wall-code.webp',
  ...['aurora','dawn','jade','luna','orbit','pearl','pine','reef','tide'].map(id=>'wall-'+id+'.svg')
];

export async function verifyBundle(root) {
  const data={};
  for(const file of files) {
    const bytes=await readFile(root+'/'+file);
    assert(bytes.length>100, file+' is truncated');
    if (file.endsWith('.webp')) {
      assert.equal(bytes.toString('ascii',8,12),'WEBP');
      continue;
    }
    const source=bytes.toString('utf8');
    data[file]=source;
    if(file.endsWith('.svg')){
      assert.match(source,/<svg\b/);
      assert.doesNotMatch(source,/<script\b|<foreignObject\b|\son[a-z]+\s*=/i);
    }
    if(file.endsWith('.js')) new Script(source,{filename:file});
  }
  const html=data['index.html'];
  assert.equal((html.match(/<script\b/gi)||[]).length,2,'unexpected embedded script');
  assert.doesNotMatch(html,/cdn-cgi|__CF\$|<iframe/i);
  for(const id of ['people','camera','search','query','url','galleryFile','shotFile','customize','agenda'])
    assert(html.includes('id="'+id+'"'),'Missing control '+id);
  assert.match(html,/Content-Security-Policy/i);
  assert.match(html,/script-src 'self'/);
  assert.match(html,/worker-src 'none'/);
  assert.deepEqual([...html.matchAll(/<script\b[^>]*?src="([^"]+)"/gi)].map(m=>m[1]),['preview.js?v=23','app.js?v=23']);
  assert.match(html,/style\.css\?v=23/);
  assert.match(data['preview.js'],/VeloraProfiles/);
  assert.match(data['app.js'],/Import & export bookmarks/);
  const client=[html,data['app.js'],data['preview.js']].join('\n');
  assert.doesNotMatch(client,/api\.openai\.com|\.supabase\.co|window\.VeloraAccount|<aside|id="side"|match\.min\.js|OPENAI_API_KEY/i);
  console.log('PASS: '+files.length+' static assets, local profiles, controls and privacy checks.');
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) await verifyBundle('web');
