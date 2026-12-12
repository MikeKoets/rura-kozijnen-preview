const {webkit,chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8846/';
(async()=>{
for(const width of [375,1440,320]){
 const b=width<721?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width,height:820},reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(5800);
  const el=s=>p.locator(s);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.url())});
  async function check(name){
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/p'+width+'-'+name+'.png',fullPage:true});
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,name);
    assert.deepEqual(errors,[]);
  }
  await p.goto(base+'advies.html#kennisbank');
  assert.equal(await el('#kennisbank details').count(),7);
  await el('#kosten summary').click();await check('advice');
  await p.goto(base+'inspiratie.html');
  await el('.storyBand a[href*="product.html"]').first().click();
  await el('#openFacade').waitFor();
  assert.equal(await el('[name=prod_color_profile_exterior]').inputValue(),'Antraciet (Glad)');
  await p.goto(base+'assortiment.html?cat=kozijnen');
  await check('category');
  await p.goto(base+'product.html?id=487');
  await el('.forwardStep').click();
  await el('.forwardStep').click();
  await el('.stepRecap summary').click();
  assert.equal(await el('.stepRecap button').count(),2);
  await el('.samplePicker summary').click();
  for(let i=0;i<2;i++)await el('.samplePicker button[aria-pressed=false]').first().click();
  assert.equal(await el('.samplePicker button[aria-pressed=true]').count(),3);
  assert(await el('.samplePicker button:disabled').count()>0);
  assert.match(await el('.samplePicker a').getAttribute('href'),/^mailto:info@rurakozijnen.nl/);
  await check('colours');
  await p.goto(base+'index.html');
  await el('#resumeDesign').click();
  await el('.samplePicker summary').waitFor();
  assert.match(await el('.stepTop h2').innerText(),/Kleur/);
  for(let i=0;i<3;i++)await el('.forwardStep').click();
  await el('.deliveryContents summary').click();
  await el('.deliveryContents img').nth(1).waitFor();
  await check('contents');
  await el('#openFacade').click();
  await el('.finishComparison summary').click();
  await el('.finishComparison button').nth(2).waitFor();
  assert.equal(await el('.finishComparison button').count(),3);
  await el('.finishComparison button').nth(1).click();
  await el('.keepDesign').click();
  await el('.keepDesign+span a').waitFor();
  await check('finishes');
  await el('.houseHeading button').click();
  await el('#next').click();
  await p.waitForURL('**/winkelwagen.html');
  await el('.orderAdvice summary').click();
  assert.match(decodeURIComponent(await el('.orderAdvice a').getAttribute('href')),/#keuze=/);
  await check('review');
  await p.goto(base+'projecten.html');
  assert.match(await el('.savedProject h2').first().innerText(),/Antraciet/);
  console.log(width,'OK');
 }finally{await b.close()}
}
})()
