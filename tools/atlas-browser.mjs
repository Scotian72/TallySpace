// Run after build-offline and atlas-practice. Requires Playwright on the test
// machine only. Uses a fresh browser context for every practice save.
import {createRequire} from 'node:module';
import {readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(process.argv[2]),folder=resolve(root,'Practice saves');
const samples=readdirSync(folder).filter(n=>n.endsWith('.save')).sort();
assert.equal(samples.length,8);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,timeout:120000});
async function test(width,n){
 const p=await browser.newPage({viewport:{width,height:844}});
 p.setDefaultTimeout(60000);
 const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.on('dialog',dialog=>dialog.accept());
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tallyspace.save.v3')));
 const open=async tab=>{
   const button=p.locator('[data-tab="'+tab+'"]').first();
   if(!await button.isVisible())await p.click('#nav-more');
   await button.click();
 };
 const dismiss=async()=>{
   for(const k of ['dismiss-result','free-play','dismiss-report','dismiss-result']){
     const b=p.locator('[data-action="'+k+'"]').first();
     if(await b.isVisible())await b.click();
   }
 };
 const reveal=locator=>locator.evaluate(el=>{
   for(let node=el;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
 });
 const act=async selector=>{
   const loc=p.locator(selector).first();await reveal(loc);await loc.click();await dismiss();
 };
 try{
   await p.goto(pathToFileURL(resolve(root,'Play TallySpace.html')).href);
   if(n){
     const pending=p.waitForEvent('filechooser');
     await p.click('#setup-import');await (await pending).setFiles(resolve(folder,samples[n-1]));
   }else{
     await p.selectOption('[name=captainSpecies]','mubb');
     await p.selectOption('[name=friendSpecies]','proti');
     await p.fill('[name=captainName]','Pimi Rook');
     await p.fill('[name=friendName]','Oro Moss');
     await p.click('form button[type=submit]');
   }
   await p.locator('#command-room').waitFor();await dismiss();
   const start=await read();
   if(n===8){
     await open('shipyard');
     const card=p.locator('.yard-card').filter({hasText:'Old Courage'}).first();
     const role=card.locator('.spx-role[data-role="mining"]');
     await reveal(role);
     const buy=role.locator('[data-action="staff-specialist"]');
     await buy.waitFor();
     assert.match(await buy.innerText(),/96,367/);
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     if(process.env.WATCH_SHOTS)await role.screenshot({path:resolve(process.env.WATCH_SHOTS,'watch-'+width+'.png')});
     await buy.click();
     await dismiss();
     const record=await read();
     assert.equal(start.company.cash-record.company.cash,96367);
     assert.equal(record.fleet[0].orders.focus,'Mining');
     assert.equal(record.fleet[0].crew.length,2);
     assert.ok(record.fleet[0].ship.modules.includes('mining-rig'));
   }else if(n===1){
     await open('derelict');
     const input=p.locator('#first-registry');await reveal(input);
     await input.fill('Copper Sky');await act('[data-action=derelict-rescue]');
     assert.equal((await read()).ships[0].name,'Copper Sky');
   }else{
     await open('reach');await p.click('[data-action=reach-view][data-arg=atlas]');
     const tab=id=>p.click('.atlas nav [data-arg="'+id+'|"]');
     if(!n){
       await p.click('.chart-imports [data-arg="map|reach:vyxe"]');
       assert.equal(await p.locator('.supply-stop').count(),5);
       await tab('governments');assert.equal(await p.locator('.atlas-states button').count(),15);
       await tab('companies');assert.equal(await p.locator('.atlas-firms button').count(),30);
       await open('market');await act('[data-action="trade-buy"][data-arg="food|10"]');
       await open('reach');await tab('treaties');
       await act('[data-action="treaty-supply"][data-arg="ark-brador"]');
       await act('[data-action="treaty-patrol"][data-arg="ark-brador"]');
       const r=await read();
       assert.equal(r.market.hold.food.qty,2);
       assert.equal(r.atlas.deals['ark-brador'].cover,85);
       assert.equal(r.atlas.offices.ark.cash,52000-448);
     }else if(n===7){
       await tab('treaties');await p.click('.arrival-note summary');
       assert.match(await p.locator('.arrival-note').innerText(),/12 shipped.*6 received/);
       await p.click('.arrival-note [data-arg="companies|ghost-new"]');
       assert.match(await p.locator('.atlas-company').innerText(),/Pale Wake/i);
     }else{
       await tab('research');
       const action=[null,null,width===390?'sell-survey-sealed':'sell-survey-open',
         'search-evacuation','search-evacuation',width===390?'survey-pass':'survey-match','charter-deliver'][n];
       await act('[data-action="'+action+'"]');
       const r=await read(),delta=r.company.cash-start.company.cash;
       if(n===2)assert.equal(delta,width===390?942:554);
       if(n===3||n===4)assert.equal(r.atlas.wrecks['veil-pivot|moon'].outcome,n===3?'cut':'lost');
       if(n===5)assert.equal(r.atlas.commissions.job.owner,width===390?'outside':'player');
       if(n===6)assert.equal(delta,16692);
     }
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const after=await read();
   await p.reload();await p.click('#continue-session');await p.locator('#command-room').waitFor();
   const loaded=await read();
   if(n===8){
     assert.equal(loaded.fleet[0].totals.initialOutlay,96000);
     await open('fleet');
     assert.match(await p.locator('.spx-return').innerText(),/96,367/);
     assert.deepEqual(loaded.fleet[0].orders,after.fleet[0].orders);
     assert.equal(loaded.fleet[0].crew[0].name,after.fleet[0].crew[0].name);
   }
   assert.deepEqual(loaded.atlas,after.atlas);
   assert.equal(loaded.ships[0].name,after.ships[0].name);
   assert.deepEqual(errors,[]);
   console.log(width,n||'new','OK');
 }finally{await p.close()}
}
try{
 for(const width of [1280,390])for(let n=process.argv[3]==='watch'?8:0;n<=8;n++)await test(width,n);
}finally{await browser.close()}
