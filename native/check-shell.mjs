import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try{
 for (const [target,width] of [['windows',1320],['android',390]]){
  const p=await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8090/')?r.continue():r.abort());
  await p.addInitScript(()=>{
    window.framesSent=[];
    window.veloraNative={send:m=>framesSent.push(m),listen:f=>window.inject=f};
  });
  await p.goto('http://127.0.0.1:8090/'+target+'/ui/');
  if(target==='android')await p.evaluate(()=>{
    const {port1,port2}=new MessageChannel();
    port1.onmessage=e=>framesSent.push(JSON.parse(e.data));
    window.inject=m=>port1.postMessage(JSON.stringify(m));
    window.dispatchEvent(new MessageEvent('message',{data:'velora-channel',ports:[port2]}));
  });
  p.setDefaultTimeout(5500);
  await p.waitForFunction(()=>framesSent.length&&framesSent.at(-1).tabs.length===1);
  await p.fill('#query','example.org');
  await p.press('#query','Enter');
  await p.waitForFunction(()=>framesSent.at(-1).tabs[0].url==='https://example.org/');
  await p.evaluate(()=>inject({kind:'page',key:1,url:'https://example.org/notes',from:'https://example.org/',title:'Notes'}));
  await p.waitForFunction(()=>document.querySelector('#url').value.endsWith('/notes'));
  await p.click('#more');
  await p.waitForFunction(()=>!framesSent.at(-1).visible);
  await p.click('#vMenu [aria-label="Close menu"]');
  await p.waitForFunction(()=>framesSent.at(-1).visible);
  await p.click('#back');
  await p.waitForFunction(()=>framesSent.at(-1).tabs[0].url==='https://example.org/');
  await p.click('#toHome');
  await p.locator('#query').waitFor();
  await p.click('#add');
  await p.waitForFunction(()=>framesSent.at(-1).tabs.length===2);
  assert.deepEqual(errors,[]);
  console.log('PASS shell',target,'navigation, overlay visibility, history, home and new tab');
  await p.close();
 }
}finally{await browser.close()}
