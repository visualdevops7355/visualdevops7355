// Retrieve the public, static Velora demo. No tokens or visitor data are used.
import assert from 'node:assert/strict';
import {writeFile, access, rename, rm, mkdtemp} from 'node:fs/promises';
import {verifyBundle, files} from './verify.mjs';

const origin = 'https://velora-visualdevops7355.insightfulcherry128.chatgpt.site';
const output = 'web';
try {
  await access(output);
  throw new Error('The web folder already exists. Keep it or move it before importing.');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

async function download(file) {
  let last;
  for (let attempt=0; attempt<3; attempt++) {
    try {
      const path = file==='index.html' ? '/' : '/'+file;
      const res=await fetch(origin+path, {
        signal:AbortSignal.timeout(18000), redirect:'manual',
        headers:{'User-Agent':'Velora-public-preview/0.23'}
      });
      assert.equal(res.status,200,file+' returned HTTP '+res.status);
      const bytes = Buffer.from(await res.arrayBuffer());
      assert(bytes.length > 100 && bytes.length < 1600000, 'Unexpected size for '+file);
      if (file==='index.html') assert(bytes.toString().includes('Velora Browser'), 'Unexpected home page');
      console.log(file,bytes.length);
      return bytes;
    } catch(e) { last=e; console.warn(e.message, e.cause?.code??''); }
  }
  throw last;
}

const temp=await mkdtemp('.velora-');
try {
  for(const file of files) await writeFile(temp+'/'+file,await download(file),{flag:'wx'});
  await verifyBundle(temp);
  await rename(temp,output);
  console.log('Verified and saved web/');
} finally { await rm(temp,{force:true,recursive:true}); }
