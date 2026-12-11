const {webkit,chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8846/';
(async()=>{for(const width of [375,1440,320]){
 const b=width===1440?await chromium.launch({channel:'chrome'}):await webkit.launch();
 try{
 const p=await b.newPage({viewport:{width,height:830},reducedMotion:'reduce'}),errors=[];
 p.setDefaultTimeout(5200);const l=s=>p.locator(s);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
 const fits=async label=>{const sw=await p.evaluate(()=>document.documentElement.scrollWidth);assert(sw<=width,label+' '+sw)};
 for(const id of [487,1181]){
 await p.goto(base+'product.html?id='+id+'&v=85');
 if(id===487){
 await l('.measureHelp summary').click();await l('.measureBox button').last().click();await l('.measureReadings:visible input').last().fill('1010');
 assert.equal(await l('.measureSketch span').textContent(),'Rechts');await fits('measure');await l('.measureHelp summary').click();
 await l('.stepRail button').nth(3).click();await l('.glassEstimate summary').click();
 await l('.gasCalc input').first().fill('8');await l('.gasCalc input').last().fill('1,25');
 console.log(width,await l('.gasCalc output').textContent());
 await fits('gas');
 await l('.stepRail button').nth(1).click();
 const opts=l('.visualOptions[data-choices=prod_profile_types] button');console.log('price',await opts.allTextContents());
 await opts.nth(1).click();console.log(await l('.lastChange').textContent());await opts.first().click();
 }
 await l('button[aria-controls=saveChoices]').click();
 if(id===487)await l('#saveChoices input').first().fill('Voorgevel');else await l('[data-destination]').selectOption({index:1});
 await l('.saveRoom summary').click();
 await l('.saveRoom select').selectOption({label:id===487?'Begane grond':'1e verdieping'});
 await l('.saveRoom input').fill(id===487?'Woonkamer':'Slaapkamer');
 await fits('save');await l('#saveChoices [data-save]').click();
 console.log(await l('.projectTools [role=status]').textContent());
 }
 await p.goto(base+'projecten.html?v=85');await fits('plan');
 assert.equal(await l('.savedProject').count(),1);assert.equal(await l('.roomName').count(),2);
 console.log('plan',await l('.planTotal').textContent());
 await l('.roomEditor summary').click();await l('.roomEditor input[type=number]').first().fill('2');
 await l('.roomEditor button').click();
 await p.reload();assert((await l('.planTotal').textContent()).includes('3 stuks'));
 await l('.savedComparison summary').click();await l('.compareViews img').first().waitFor();await fits('comparison');

 await l('.savedComparison summary').click();

 await l('[data-customer=zakelijk]').click();await l('.savedProject .projectTools summary').click();
 await l('[data-quote]').click();
 await l('input[name=company]').fill('Klant');await l('input[name=contact]').fill('010 303 00 05');
 for(const el of await l('.bizCost input').all())await el.fill('80');
 await l('.bizPanel .coverField input').setInputFiles('assets/vast/gevel.webp');
 await l('.bizCheck input').check();await fits('quote');
 assert((await l('form.bizPanel output').textContent()).includes('300,00'));
 const dl=p.waitForEvent('download');await l('form.bizPanel button').click();assert.equal(await (await dl).failure(), null);
 await l('.savedProject > .cta').click();await p.waitForURL('**/winkelwagen.html');await fits('cart');
 assert.equal(await l('.cartLine').count(),2);await p.evaluate(()=>{
   const rows=JSON.parse(localStorage.getItem('rura-winkelwagen-v1'));
   localStorage.setItem('rura-bestellingen-v1',JSON.stringify([{number:'Test',rows}]));
   localStorage.removeItem('rura-winkelwagen-v1');
 });
 await p.goto(base+'projecten.html');
 await l('.previousOrders summary').click();
 await p.getByRole('button',{name:'Nabestellen'}).click();
 await p.waitForURL('**/winkelwagen.html');
 assert.equal(await l('.cartLine').count(),2);
 assert.deepEqual(errors,[]);console.log(width,'passed')
 }finally{await b.close()}
}})()
