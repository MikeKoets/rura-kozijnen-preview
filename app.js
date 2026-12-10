const groups = {
  kozijnen:'Kunststof kozijnen', deuren:'Kunststof deuren', schuifpuien:'Kunststof schuifpuien',
  aluminium:'Aluminium kozijnen', glas:'Glas', zaagbladen:'Zaagbladen'
};
const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const page = document.body.dataset.page;
const money = cents => (cents / 100).toLocaleString('nl-NL',{style:'currency',currency:'EUR'});
const escapeText = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const itemUrl = id => 'product.html?id='+id;
const catUrl = cat => 'assortiment.html?cat='+cat;
const byId = id => products.find(p=>p.id===Number(id));
const cartKey = 'rura-winkelwagen-v1';
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key)) ?? fallback;}catch{return fallback;}
}
function basket(){
  const rows=read(cartKey,[]);
  return Array.isArray(rows)?rows.filter(row=>row && byId(row.id) && Number.isInteger(row.qty) && row.qty>0):[];
}
function writeCart(rows){
  localStorage.setItem(cartKey,JSON.stringify(rows));
  $('count').textContent=rows.reduce((n,row)=>n+row.qty,0);
}
function configText(row){
  return [row.width && row.height ? row.width+' × '+row.height+' mm':'',row.color,row.glass].filter(Boolean).map(escapeText).join(' · ');
}
function total(rows){return rows.reduce((n,row)=>n+byId(row.id).price*row.qty,0);}
function crumbs(name,cat){
  return '<div class="crumb"><a href="index.html">Home</a> / '+(cat?'<a href="'+catUrl(cat)+'">'+groups[cat]+'</a> / ':'')+escapeText(name)+'</div>';
}
const categoryLinks=Object.entries(groups).map(([key,title])=>'<a href="'+catUrl(key)+'">'+title+'</a>').join('');
$('desktopNav').innerHTML='<a href="assortiment.html">Assortiment</a>'+categoryLinks+'<a href="advies.html">Contact</a>';
$('mobileCats').innerHTML=categoryLinks;
$('openMenu').onclick=()=>{
  const menu=$('mobileMenu');
  menu.hidden=!menu.hidden;
  $('openMenu').setAttribute('aria-expanded',String(!menu.hidden));
  $('openMenu').setAttribute('aria-label',menu.hidden?'Menu openen':'Menu sluiten');
};
$('count').textContent=basket().reduce((n,row)=>n+row.qty,0);
const screen=$('shop');
function card(p){
  return '<a class="model" href="'+itemUrl(p.id)+'"><img loading="lazy" src="'+p.img+'" alt=""><div><small>'+groups[p.cat]+'</small><h3>'+escapeText(p.name)+'</h3><span>Vanaf <b>'+money(p.price)+'</b></span><i aria-hidden="true">→</i></div></a>';
}
function assortment(){
  const cat=query.get('cat');
  const current=Object.hasOwn(groups,cat)?cat:'';
  const term=(query.get('q')||'').trim();
  $('query').value=term;
  const title=term?'Zoekresultaten voor “'+term+'”':groups[current]||'Alle producten';
  let matches=products.filter(p=>(!current||p.cat===current)&&
    (p.name+' '+groups[p.cat]+' '+p.tags.join(' ')).toLowerCase().includes(term.toLowerCase()));
  if(query.get('sort')==='laag')matches.sort((a,b)=>a.price-b.price);
  else if(query.get('sort')==='hoog')matches.sort((a,b)=>b.price-a.price);
  screen.innerHTML=crumbs('Assortiment')+'<h1>'+escapeText(title)+'</h1><div class="chips"><a href="assortiment.html">Alles</a>'+categoryLinks+'</div><div class="listingHead"><b>'+matches.length+' producten</b><label>Sorteer op<select id="sort"><option value="">Standaard</option><option value="laag">Prijs oplopend</option><option value="hoog">Prijs aflopend</option></select></label></div><div class="grid">'+matches.map(card).join('')+'</div>'+(!matches.length?'<p>Geen producten gevonden. <a href="assortiment.html">Bekijk het assortiment</a>.</p>':'');
  if(current)screen.querySelector('.chips a[href="'+catUrl(current)+'"]').setAttribute('aria-current','page');
  $('sort').value=query.get('sort')||'';
  $('sort').onchange=()=>{query.set('sort',$('sort').value);location.search=query;};
}
function product(){
  const p=byId(query.get('id'));
  if(!p){screen.innerHTML='<h1>Product niet gevonden</h1><a href="assortiment.html">Naar alle producten →</a>';return;}
  document.title=p.name+' | Rura Kozijnen';
  const sized=p.cat!=='zaagbladen',profile=sized && p.cat!=='glas';
  screen.innerHTML=crumbs(p.name,p.cat)+'<div class="productLayout"><div class="productPhoto"><img src="'+p.img+'" alt="'+escapeText(p.name)+'"></div><section><small>'+groups[p.cat]+'</small><h1>'+escapeText(p.name)+'</h1><p class="price">Vanaf '+money(p.price)+'</p><form id="orderForm">'+(sized?'<fieldset><legend>Afmetingen</legend><div class="pair"><label>Breedte (mm)<input type="number" min="1" max="99999" name="width" placeholder="Breedte" required></label><label>Hoogte (mm)<input type="number" min="1" max="99999" name="height" placeholder="Hoogte" required></label></div></fieldset>':'')+(profile?'<div class="pair"><label>Profielkleur<select name="color"><option>Wit</option><option>Antraciet</option><option>Crème</option></select></label><label>Beglazing<select name="glass"><option>HR++ dubbelglas</option><option>HR+++ triple glas</option></select></label></div>':'')+'<label class="qty">Aantal<input type="number" name="qty" value="1" min="1" max="99" required></label><button class="cta">In winkelwagen →</button><p class="hint">De preview rekent met de basisprijs. Bekijk de definitieve prijs en beschikbare uitvoeringen bij Rura.</p><a class="textLink" href="'+escapeText(p.url)+'">Configureer en bestel bij Rura ↗</a></form></section></div><h2>Meer uit deze categorie</h2><div class="grid">'+products.filter(i=>i.cat===p.cat&&i.id!==p.id).slice(0,3).map(card).join('')+'</div>';
  $('orderForm').onsubmit=e=>{
    e.preventDefault();
    const f=new FormData(e.target);
    const row={id:p.id,width:f.get('width'),height:f.get('height'),color:f.get('color'),glass:f.get('glass'),qty:Number(f.get('qty'))};
    const rows=basket();rows.push(row);
    writeCart(rows);location.href='winkelwagen.html';
  };
}
function empty(){return '<p>Uw winkelwagen is leeg.</p><a class="cta" href="assortiment.html">Bekijk het assortiment →</a>';}
function summary(rows){
  return '<aside class="summary"><h3>Besteloverzicht</h3><p>'+rows.reduce((n,r)=>n+r.qty,0)+' artikel(en)</p><div class="sum"><strong>Voorbeeldtotaal</strong><b>'+money(total(rows))+'</b></div><p class="hint">Op basis van catalogusprijzen. Maatwerktoeslagen en verzending zijn buiten dit voorbeeld gehouden.</p>';
}
function cart(){
  const rows=basket();
  screen.innerHTML=crumbs('Winkelwagen')+'<h1>Uw winkelwagen</h1>'+(rows.length?'<div class="checkoutLayout"><div>'+rows.map((row,i)=>{
    const p=byId(row.id);
    return '<article class="cartLine"><img src="'+p.img+'" alt=""><div><a href="'+itemUrl(p.id)+'"><strong>'+escapeText(p.name)+'</strong></a><p>'+configText(row)+'</p><label>Aantal<input aria-label="Aantal '+escapeText(p.name)+'" data-qty="'+i+'" type="number" min="1" max="99" value="'+row.qty+'"></label><button data-remove="'+i+'">Verwijderen</button></div><b>'+money(row.qty*p.price)+'</b></article>';
  }).join('')+'<a class="textLink" href="assortiment.html">← Verder winkelen</a></div>'+summary(rows)+'<a class="cta" href="afrekenen.html">Naar afrekenen →</a></aside></div>':empty());
}
function checkout(){
  const rows=basket();
  screen.innerHTML=crumbs('Afrekenen')+'<h1>Afrekenen</h1>'+(rows.length?'<div class="checkoutLayout"><form id="checkout"><h3>Voorbeeldbestelling</h3><p>Probeer de bestelroute met fictieve gegevens. Er wordt niets verzonden of afgeschreven.</p><label>Naam<input required value="Sam Voorbeeld" autocomplete="off"></label><label>E-mailadres<input type="email" required value="sam@example.com" autocomplete="off"></label><label>Straat en huisnummer<input required value="Voorbeeldstraat 1" autocomplete="off"></label><div class="pair"><label>Postcode<input required value="1234 AB"></label><label>Plaats<input required value="Voorbeeldstad"></label></div><button class="cta">Plaats testbestelling →</button></form>'+summary(rows)+rows.map(r=>'<p>'+r.qty+' × '+escapeText(byId(r.id).name)+'</p>').join('')+'</aside></div>':empty());
  if($('checkout'))$('checkout').onsubmit=e=>{
    e.preventDefault();const current=basket();
    if(JSON.stringify(current)!==JSON.stringify(rows)){location.href='winkelwagen.html';return;}
    localStorage.setItem('rura-testorder',JSON.stringify({number:'R-'+Date.now().toString(36).toUpperCase(),rows}));
    writeCart([]);location.replace('bevestiging.html');
  };
}
function receipt(){
  const order=read('rura-testorder',null);
  screen.innerHTML=crumbs('Bevestiging')+(order?'<h1>Uw testbestelling is afgerond</h1><p>Bestelnummer '+escapeText(order.number)+'</p>'+summary(order.rows)+order.rows.map(r=>'<p>'+r.qty+' × '+escapeText(byId(r.id).name)+'<br>'+configText(r)+'</p>').join('')+'</aside>':'<h1>Geen testbestelling gevonden</h1>')+'<a class="textLink" href="assortiment.html">Terug naar de webshop →</a>';
}
if(page==='index'){
  const pictures={kozijnen:'assets/raamkozijnen.jpg',deuren:'assets/deurkozijnen.jpg',schuifpuien:'assets/schuifpuien.jpg'};
  $('cards').innerHTML=Object.entries(groups).map(([cat,title])=>'<a class="card" href="'+catUrl(cat)+'"><img loading="lazy" src="'+(pictures[cat]||products.find(p=>p.cat===cat).img)+'" alt=""><div>'+title+'<span>↗</span></div></a>').join('');
}
if(page==='assortiment')assortment();
if(page==='product')product();
if(page==='winkelwagen'){
  cart();
  screen.onchange=e=>{if(e.target.matches('[data-qty]')){if(!e.target.reportValidity())return;const rows=basket();rows[e.target.dataset.qty].qty=e.target.valueAsNumber;writeCart(rows);cart();}};
  screen.onclick=e=>{if(e.target.matches('[data-remove]')){const rows=basket();rows.splice(Number(e.target.dataset.remove),1);writeCart(rows);cart();}};
}
if(page==='afrekenen')checkout();
if(page==='bevestiging')receipt();
if(page==='advies')screen.innerHTML=crumbs('Advies & contact')+'<h1>Advies & contact</h1><div class="summary"><h3>Hulp bij uw maatwerk?</h3><p>Houd de breedte, hoogte en het gewenste model bij de hand. Bespreek de uitvoering en de montagematen met Rura voordat u bestelt.</p><a class="cta" href="tel:0103030005">Bel 010 303 00 05 ↗</a></div>';
window.addEventListener('pageshow',event=>{if(event.persisted){if(page==='winkelwagen')cart();if(page==='afrekenen')checkout();$('count').textContent=basket().reduce((n,r)=>n+r.qty,0);}});
