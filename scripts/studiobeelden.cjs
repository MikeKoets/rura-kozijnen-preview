// Vanuit de projectmap: node scripts/studiobeelden.cjs http://127.0.0.1:8846/
// Vereist playwright-core, Chrome en cwebp. Start eerst de lokale webshop.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const root=path.resolve(__dirname,'..'),base=process.argv[2]||'http://127.0.0.1:8846/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:940},reducedMotion:'reduce'});
    await p.route('**/atelier-collectie.js*',r=>r.fulfill({contentType:'text/javascript',body:'const atelierDefaults={};'}));
    await p.goto(new URL('index.html',base).href);
    const all=await p.evaluate(()=>products.filter(collectionRender).map(p=>p.id));
    const requested=process.argv.slice(3).map(Number),ids=requested.length?requested:all;
    if(ids.some(id=>!all.includes(id)))throw Error('Onbekend modelnummer');
    const manifest=path.join(root,'atelier-collectie.js');
    const defaults=requested.length?JSON.parse(fs.readFileSync(manifest,'utf8').replace(/^const atelierDefaults=/,'').replace(/;\s*$/,'')):{};
    const dir=path.join(root,'assets','atelier');fs.mkdirSync(dir,{recursive:true});
    for(const id of ids){
      await p.goto(new URL('product.html?id='+id,base).href);
      const drawing=p.locator('[data-studio=ready]');await drawing.waitFor();
      defaults[id]=await drawing.getAttribute('data-signature');
      for(const [key,file] of Object.entries({exterior:'studio',facade:'gevel',interior:'binnen',source:'detail'})){
        const encoded=await p.locator('[data-shot="'+key+'"] .studioRender').evaluate(async img=>{
          if(!img.src.startsWith('blob:'))throw Error('Geen nieuwe render');
          const blob=await(await fetch(img.src)).blob();
          return new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob)});
        });
        const out=path.join(dir,id+'-'+file+'.webp');fs.writeFileSync(out,Buffer.from(encoded,'base64'));
        if(key==='exterior')execFileSync('cwebp',['-quiet','-q','86','-resize','420','420',out,'-o',path.join(dir,id+'-kaart.webp')]);
      }
    }
    fs.writeFileSync(path.join(root,'atelier-collectie.js'),'const atelierDefaults='+JSON.stringify(defaults)+';\n');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
