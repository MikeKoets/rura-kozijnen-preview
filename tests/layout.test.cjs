// Start the static preview on port 8846 or pass the Pages URL as the first argument.
const {chromium,webkit}=require('playwright-core');
const assert=require('node:assert/strict');
const base=new URL(process.argv[2]||'http://127.0.0.1:8846/');
async function check(width){
  const mobile=width<=720;
  const browser=mobile?await webkit.launch():await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'});
    p.setDefaultTimeout(9000);
    const errors=[];
    const el=s=>p.locator(s);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>{
      if(r.resourceType()==='script')errors.push([r.url(),r.failure()?.errorText]);
    });
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    async function fits(label){
      await p.evaluate(()=>document.fonts.ready);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,label);
      if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/p'+width+'-'+label+'.png',fullPage:true});
    }
    await p.goto(base.href);
    if(mobile){
      await el('#openMenu').click();
      await el('#mobileMenu').waitFor();
      await fits('menu');
      await el('#openMenu').click();
      await el('.mobileSearchToggle').click();
      await el('.head .search input').fill('kozijn');
      await el('.searchSuggestions a').first().waitFor();
      await fits('search');
      await el('.mobileSearchToggle').click();
    }
    await el('#cards a').first().click();
    await el('#toggleSize').click();
    await el('#sizeOptions [name=breedte]').fill('1000');
    await el('#sizeOptions [name=hoogte]').fill('1000');
    await fits('filter');
    await el('#sizeOptions button[type=submit]').click();
    await p.waitForURL(/breedte=1000/);
    await el('.catalogItem a.model[href*="id=487"]').first().click();
    for(let i=1;i<=6;i++){
      await el('#orderForm .stepTop').waitFor();
      if(i===1)await el('#orderForm .choiceGuide').first().waitFor({state:'attached'});
      await fits('step'+i);
      assert.deepEqual(await p.evaluate(()=>Array.from(document.querySelectorAll('#orderForm .optionDelta')).filter(e=>e.clientWidth&&(e.scrollWidth>e.clientWidth+1||e.offsetHeight>20)).map(e=>e.textContent)),[]);
      if(i<6)await el('.forwardStep').click();
    }
    await el('#next').click();
    await p.waitForURL('**/winkelwagen.html');
    await el('[data-qty]').fill('2');
    await el('[data-qty]').press('Tab');
    await p.reload();
    assert.equal(await el('[data-qty]').inputValue(),'2');
    await fits('basket');
    await el('a[href="afrekenen.html"]').click();
    await el('#checkout').waitFor();
    await fits('checkout');
    await el('#checkout button').click();
    await p.waitForURL('**/bevestiging.html');
    assert.match(await el('main h1').innerText(),/afgerond/);
    await fits('receipt');
    assert.deepEqual(errors,[]);
    console.log(width,'OK');
  }finally{await browser.close()}
}
(async()=>{for(const width of [320,375,768,1024,1440])await check(width)})()
