import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome', headless:true});
const capture=process.env.CAPTURE==='1';
await mkdir('docs',{recursive:true});
const live=process.argv.includes('--live');
const base=live?'https://velora-visualdevops7355.insightfulcherry128.chatgpt.site/':'http://127.0.0.1:8080/';
const shot=async(page,name)=>{
  if(!capture||live)return;
  await page.mouse.move(0,0);
  await page.waitForTimeout(350);
  await page.screenshot({path:'docs/'+name+'.png',animations:'disabled'});
};

async function run(width,height,portable=false){
  const context=await browser.newContext({viewport:{width,height},timezoneId:'Asia/Kolkata',locale:'en-IN',reducedMotion:'reduce'});
  const page=await context.newPage();
  const errors=[],unplanned=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  await context.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(base)||url.startsWith('file:')||url.startsWith('data:'))return route.continue();
    if(url.startsWith('https://api.open-meteo.com/v1/forecast?'))return route.fulfill({
      json:{current:{temperature_2m:23,weather_code:0,is_day:1,time:1767243900}}
    });
    unplanned.push(new URL(url).origin);
    return route.abort();
  });
  await page.clock.setFixedTime(new Date('2026-12-29T04:05:00Z'));
  await page.goto(portable?pathToFileURL(resolve('dist/Velora.html')).href:live?base+'?v=23':base);
  if(live)assert.equal(new URL(page.url()).origin,new URL(base).origin);
  const clickMenu=label=>page.locator('#vMenu [aria-label="'+label+'"]').first().click();
  const click=s=>page.locator(s).first().click();
  await page.locator('#query').waitFor();
  await page.locator('#temp').filter({hasText:'23'}).waitFor();
  assert.equal(await page.locator('aside, #prompt, #side, input[type=email]').count(),0);
  assert.equal(await page.evaluate(()=>typeof window.aster?.ask),'undefined');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(!portable)await shot(page,width>700?'home':'mobile');
  await click('#camera');
  const png=await page.screenshot();
  await page.locator('#galleryFile').setInputFiles({name:'test.png',mimeType:'image/png',buffer:png});
  await page.locator('#lensForm').waitFor();
  assert.equal(await page.locator('#uploadImage').evaluate(n=>n.files.length),1);
  await click('#dismiss');
  await click('#more');
  await clickMenu('Bookmarks');
  await clickMenu('Add a web address');
  await page.locator('#vMenu input').first().fill('https://example.org/');
  await clickMenu('Save');
  await clickMenu('Close menu');
  assert.equal(await page.evaluate(()=>VeloraData.read().bookmarks.length),1);
  await click('#people');
  await click('.newPerson');
  assert.equal(await page.locator('.petGrid button').count(),10);
  await page.locator('#peoplePanel input').first().fill('College');
  await page.locator('.petGrid button').nth(2).click();
  await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'Create and switch'}).click()]);
  assert.equal(await page.evaluate(()=>VeloraProfiles.current().name),'College');
  assert.equal(await page.evaluate(()=>VeloraData.read().bookmarks.length),0);
  await click('#people');
  if(!portable&&width<700)await shot(page,'profiles');
  await Promise.all([page.waitForEvent('load'),page.locator('.pAction').filter({hasText:'Personal'}).first().click()]);
  assert.equal(await page.evaluate(()=>VeloraData.read().bookmarks.length),1);
  await page.fill('#query','campus study');
  await page.locator('#query').press('Enter');
  await page.locator('#page a').waitFor();
  const url=new URL(await page.locator('#page a').getAttribute('href'));
  assert.equal(url.searchParams.get('q'),'campus study');
  await click('#back');
  await page.locator('#query').waitFor();
  await click('#customize');
  await page.locator('#prefs input[name=title]').fill('Course notes');
  await page.locator('#prefs input[placeholder="example.com"]').fill('example.org/notes');
  await click('#prefs button[type=submit]');
  await click('#agenda button');
  await page.locator('#prefs input[name=title]').fill('Review Java');
  await click('#prefs button[type=submit]');
  await click('#customize');
  await page.locator('#prefs nav button').filter({hasText:'Wallpapers'}).click();
  await page.locator('#prefs .wallTile').filter({hasText:'Midnight Code'}).click();
  await click('#prefs .accents [aria-label=Mint]');
  await click('#applyWall');
  await page.reload();
  await page.locator('.links button').filter({hasText:'Course notes'}).waitFor();
  assert.equal(await page.locator('#agenda .count').innerText(),'1');
  assert.deepEqual(await page.evaluate(()=>{
    const prefs=VeloraProfiles.read(VeloraProfiles.field('aster-home-v2'),{});
    return [prefs.wall,prefs.accent,prefs.tasks[0].name];
  }),['code',1,'Review Java']);
  await click('#add');
  assert.equal(await page.locator('#tabs .tab').count(),2);
  assert.deepEqual(errors,[]);
  assert.deepEqual(unplanned,[]);
  console.log('PASS',portable?'portable':live?'public demo':'web',width,'search, navigation, image preview, profile switching, bookmark isolation, shortcuts, reminders, wallpaper, accent and new tabs');
  await context.close();
}
try {
  await run(1360,850);
  await run(390,844);
  if(!live)await run(1180,780,true);
}finally{await browser.close();}
